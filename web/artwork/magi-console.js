import { travelTime } from '../ally-radar.js';
import { radarRole } from '../radar-contacts.js';
import { createSpeedometerMotion } from '../speedometer.js';
import { createRadarMotion } from './magi-radar-motion.js';
import { batteryFlow, clamp, valid } from './console-model.js';
import { clean } from './console-graphics.js';
import {
  MAGI_PALETTE, magiTheme, magiInstrument,
  magiPower, magiCompute, magiMemory, magiVehicleSpeed, magiAudio, magiTactical,
} from './magi-instruments.js';

const WIDTH = 1920;
const BAYS = [[7, 310], [324, 362], [693, 310], [1010, 400], [1417, 496]];
const GIB = 2 ** 30;
const TAU = Math.PI * 2;
const clockFormat = new Intl.DateTimeFormat('en-GB', {hour: '2-digit', minute: '2-digit', second: '2-digit'});

function instruments(state) {
  const live = state.status === 'ok';
  const reading = key => state.readings?.find(r => r.key === key);
  const value = r => live && valid(r) ? r.value : null;
  const devices = reading('gpu')?.devices ?? [];
  const gpus = ['gpu-amd', 'gpu-nvidia'].map(key => devices.find(d => d.key === key));
  const gpuTemp = live ? gpus.findLast(gpu => valid(gpu) && Number.isFinite(gpu.temperature_c))?.temperature_c : null;
  const cpuTemp = value(reading('temperature'));
  const power = reading('power'), watts = live ? batteryFlow(power) : null;
  const disk = state.storage?.capacity, probe = state.network?.probe;
  const ram = live ? state.ram : null;
  return {
    power: {
      batteryPct: value(reading('battery')), powerWatts: watts,
      powerState: state.status === 'stale' ? 'STALE' : live && state.external_power === true ? 'EXT-PWR' : watts < 0 ? 'BATT-DRAIN' : '',
    },
    compute: {
      gpus: gpus.map((gpu, i) => ({
        name: i ? gpu?.detail?.match(/(?:RTX|GTX)\s+\d+[\w-]*/)?.[0] || 'NVIDIA' : 'AMD',
        load: value(gpu),
        status: live && gpu?.status === 'asleep' ? 'ASLEEP' : '',
      })),
      cpuLoad: value(reading('cpu')), threads: live ? state.cpu_cores ?? [] : [],
      gpuTemp, cpuTemp, hot: gpuTemp >= 85 || cpuTemp >= 95 || value(gpus[1]) >= 95,
    },
    memory: {
      ramUsed: ram ? ram.used / GIB : null, ramTotal: ram ? ram.total / GIB : null, ramUnit: ' GiB',
      storagePct: live && disk?.total > 0 ? 100 * disk.used / disk.total : null,
      netPing: live && probe?.status === 'ok' && Number.isFinite(probe.rtt_ms) ? probe.rtt_ms : null,
      netStatus: live && probe?.status === 'checking' ? 'WAIT' : '',
    },
  };
}

function contacts(items = []) {
  return items.map(contact => ({
    ...contact,
    tier: radarRole(contact.roles).toUpperCase(),
  }));
}

export default function magiConsole({transport = 'disc', theme} = {}) {
  const frame = () => '     ';
  let state = {status: 'warming'}, data = instruments(state);
  let colors = theme ? magiTheme(theme) : MAGI_PALETTE, themeKey = JSON.stringify(theme);
  let log = {contacts: [], events: [], eventsWaiting: true};
  let track = {}, phase = 0, trackTime = 0, previous = 0, idleSince = null, idleMix = 0;
  let audioAt = -Infinity, audioPending = false;
  let received = null, transmission = null, flashUntil = -Infinity, rxUntil = -Infinity;
  const radarMotion = createRadarMotion();
  const speedMotion = createSpeedometerMotion();
  let speedIdleSince, speedPeakSince;
  let radarSnapshot;
  frame.radarSnapshot = () => radarSnapshot;
  let lastWidth, lastHeight;
  let graphics, wallTime = 0, lastClock = '';
  let stats, changedDigits, cornerPulseUntil = -Infinity;
  const levels = new Float32Array(16), spectrum = new Float32Array(16);

  frame.media = message => {
    if (message.transport === 'disc' || message.transport === 'tape') transport = message.transport;
    if (message.track) {
      const next = message.track;
      const artist = clean(next.artist, 128), title = clean(next.title, 256);
      if (artist !== track.artist || title !== track.title) trackTime = 0;
      track = {artist, title, status: next.status};
    }
    if (message.bands?.length !== 48) return;
    for (let i = 0; i < levels.length; i++) {
      const offset = i * 3;
      levels[i] = clamp((message.bands[offset] + message.bands[offset + 1] + message.bands[offset + 2]) / 3);
    }
    audioPending = true;
  };

  frame.update = next => {
    speedMotion.update(next.vehicleSpeed, previous, next.reduced);
    state = next;
    data = instruments(state);
    const key = JSON.stringify(state.theme);
    if (key !== themeKey) {
      themeKey = key;
      colors = magiTheme(state.theme);
      graphics = null;
    }
    const radar = state.stream?.radar, activity = state.activity;
    const nextStats = state.stream?.stats;
    if (next.radarChanged && nextStats) {
      changedDigits = Object.fromEntries(Object.entries(nextStats).map(([key, slots]) =>
        [key, slots.map((value, i) => value > (stats?.[key]?.[i] ?? 0))],
      ));
      cornerPulseUntil = previous + .9;
    }
    stats = nextStats;
    radarMotion.update(contacts(state.stream?.contacts), previous, Date.now(), state.reduced, state.stream?.started_at, next.settledRadarKeys);
    const events = (activity?.rows ?? []).map(row => ({
      type: row.tag, time: row.time, user: row.actor ?? row.text, detail: row.detail ?? '',
    }));
    const newest = activity?.rows?.[0];
    if (activity?.status !== log.status || !newest) received = null;
    if (activity?.received && newest && newest.sequence !== received) {
      received = newest.sequence;
      rxUntil = previous + 1.2;
      if (newest.tag === 'SUB' || newest.tag === 'RAID') {
        transmission = events[0];
        flashUntil = previous + 3.5;
      }
    }
    log = {
      status: activity?.status, preview: activity?.status === 'preview',
      events, eventsWaiting: !activity || activity.status === 'waiting',
      radarStatus: radar?.status === 'ok' ? '' : radar?.status === 'offline' ? 'OFFLINE' : 'NO SIGNAL',
    };
    if (next.deck) frame.media(next.deck);
  };

  function prepare(ctx, width, height) {
    const scale = width / WIDTH;
    const logicalHeight = height / scale, bayHeight = logicalHeight - 20;
    if (ctx !== graphics?.ctx || width !== lastWidth || height !== lastHeight) {
      lastWidth = width;
      lastHeight = height;
      graphics = {
        ctx, scale, logicalHeight, bayHeight,
        instruments: BAYS.map(([, w]) => magiInstrument(ctx, w - 6, bayHeight, colors)),
      };
    }
  }

  frame.paint = (ctx, width, height, time = 0) => {
    prepare(ctx, width, height);
    const reduced = Boolean(state.reduced), elapsed = Math.max(0, Math.min(.1, time - previous));
    previous = time;
    const t = reduced ? 0 : time;
    if (state.vehicleSpeed?.speed === 0 && !reduced) speedIdleSince ??= time;
    else speedIdleSince = undefined;
    const shownSpeedFill = speedMotion.fillAt(time);
    if (shownSpeedFill === 1 && !reduced) speedPeakSince ??= time;
    else speedPeakSince = undefined;
    const playing = track.status === 'playing', idle = track.status === 'paused' || track.status === 'stopped';
    const now = state.stream?.now_ms ?? Date.now();
    if (idle) idleSince ??= now;
    else idleSince = null;
    if (playing && !reduced) {
      phase = (phase + elapsed * 2.2) % TAU;
      trackTime += elapsed;
    }
    if (audioPending) { audioAt = time; audioPending = false; }
    const smoothing = 1 - Math.exp(-elapsed * 20);
    for (let i = 0; i < spectrum.length; i++) {
      const target = playing && !reduced && time - audioAt < 1.5 ? levels[i] : 0;
      spectrum[i] = reduced ? 0 : spectrum[i] + (target - spectrum[i]) * smoothing;
    }
    const asleep = idleSince !== null && now - idleSince >= 10000;
    idleMix = reduced ? Number(asleep) : clamp(idleMix + (asleep ? 1 : -1) * elapsed * 3);
    if (idleMix && now >= wallTime) {
      lastClock = clockFormat.format(now);
      wallTime = now + 1000;
    }

    const {scale, logicalHeight, bayHeight, instruments: graphicsBays} = graphics;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = colors.chassis;
    ctx.fillRect(0, 0, WIDTH, logicalHeight);
    ctx.fillStyle = colors.ink;
    ctx.fillRect(0, 0, WIDTH, 3);
    const painters = [
      d => magiPower(d, data.power),
      d => magiCompute(d, data.compute, t),
      d => state.vehicleSpeed
        ? magiVehicleSpeed(d, state.vehicleSpeed, shownSpeedFill,
          speedIdleSince === undefined ? null : time - speedIdleSince,
          speedPeakSince === undefined ? null : time - speedPeakSince)
        : magiMemory(d, data.memory, t),
      d => magiAudio(d, {
        ...track, transport, artist: track.artist || '', playing, spectrum, phase, trackTime, reduced, idleMix,
        uptime: state.stream ? travelTime(state.stream, now) : '—', clock: lastClock,
        flash: !reduced && time < flashUntil ? transmission : null,
      }, t),
      d => {
        const radarNow = Date.now();
        const contacts = radarMotion.sample(time, radarNow, reduced);
        radarSnapshot = {time: t, contacts};
        magiTactical(d, {
          ...log, stats, now: radarNow, reduced, rx: !reduced && time < rxUntil,
          contacts,
          changed: !reduced && time < cornerPulseUntil ? changedDigits : undefined,
        }, t);
      },
    ];
    BAYS.forEach(([x, w], i) => {
      ctx.fillStyle = colors.edge;
      if (i === 1 && data.compute.hot) {
        ctx.fillStyle = reduced || Math.sin(t * 5) >= 0 ? colors.accent : colors.hotDim;
      }
      ctx.fillRect(x, 10, w, bayHeight + 4);
      ctx.fillStyle = colors.bg;
      ctx.fillRect(x + 1, 11, w - 2, bayHeight + 2);
      ctx.save();
      ctx.translate(x + 3, 12);
      const d = graphicsBays[i];
      d.clip(0, 0, d.w, d.h, () => {
        d.background();
        painters[i](d);
      });
      ctx.restore();
    });
    ctx.restore();
  };

  return frame;
}
