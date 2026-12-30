import { QUOTES, DEMO_QUOTE } from './quote-catalog.js';
import { mount } from 'ascii.rest';
import { drawGoal } from './goal-panel.js';
import { sceneForVisit } from './artwork/scene-ink.js';
import { scenes } from './art-scenes.js';
import { drawTimedLyric, layoutTimedLyric, LYRIC_CREDIT_Y, timedLyric } from './timed-lyrics.js';
import { createPromoRotation, PROMO_MS } from './promo-banners.js';
import { alertSound } from './alert-sound.js';
import { marqueeForVisit, dashboardForVisit, HARDWARE_SKINS, isConsoleSkin, isHardwareSkin } from './panel-content.js';
import { PANEL_CADENCE } from './panel-cadence.js';
import { messageColumns } from './artwork/marquee.js';
import { ART_VIEW, PANEL_FRAME, PANEL_EXTRA, spectrumGrid } from './panel-layout.js';
import { createSpectrum, spectrumTrackKey } from './spectrum.js';
import { spectrumOptions } from './spectrum-options.js';
import { normalizeConsoleTelemetry, localConsoleActivity } from './console-adapters.js';
import { mountScenic } from './scenic-renderer.js';
import { createSystemMonitor } from './system-monitor.js';
import { viewerSnapshot } from './ally-radar.js';
import { createRadarContacts, radarRole } from './radar-contacts.js';
import { magiInstrument, magiTheme, magiRadarCloseup, radarMark, radarPulsePlan, giftTunnelPlan, RADAR_ROLE_BEAT_MS, RADAR_CHEER_FADE_MS } from './artwork/magi-instruments.js';
import { createActivityFeed } from './activity-feed.js';
export { mountFaceoff } from './emote-faceoff.js';
export { mountChat } from './chat-renderer.js';
const MODES = ['dashboard', 'spectrum', 'quote', 'art', 'goal', 'background', 'clock'];


function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function quoteRotation() {
  return shuffled(QUOTES);
}

export function mountPanel(canvas) {
  canvas.width = 1920;
  canvas.height = 264;
  const ctx = canvas.getContext('2d');
  const goalViewport = { ...ART_VIEW, y: ART_VIEW.y - PANEL_EXTRA / 2 };
  const params = new URLSearchParams(location.search);
  const requested = params.get('panel');
  const legacyMarquee = requested === 'marquee' || requested === 'art' && params.get('scene') === 'marquee';
  const message = params.get('message');
  const quotePreview = params.get('preview') === 'quote' && (!requested || requested === 'quote');
  const inkPool = ['fg', 'color1', 'color3', 'color4', 'color5', 'color6',
    'color10', 'color11', 'color12', 'color14'];
  const inkPin = inkPool.find(key => key === params.get('quoteInk'));
  const reviewSeconds = Math.min(30, Math.max(2, Number(params.get('seconds')) || 6));
  const pinned = quotePreview ? 'quote' : legacyMarquee && message === 'listening' ? 'spectrum'
    : legacyMarquee && ['category', 'title'].includes(message) ? 'dashboard'
    : legacyMarquee ? 'marquee' : [...MODES, 'bits', 'gift'].includes(requested) ? requested : null;
  const pinnedScene = pinned === 'art' && scenes.find(scene =>
    scene.meta.name.toLowerCase().replace(/\s+/g, '-') === params.get('scene')
      || scene.meta.aliases?.includes(params.get('scene')));
  const marqueeScene = scenes.find(scene => scene.meta.name === 'marquee');
  const systemScene = scenes.find(scene => scene.meta.telemetry);
  let marqueeVisit = 0;
  let nowPlaying = {};
  const bands = new Float32Array(48);
  const smooth = new Float32Array(48);
  let started = performance.now();
  let spectrumStarted = started;
  let backgroundGrid = null;
  const floatingSpectrum = createSpectrum(() => document.createElement('canvas'), spectrumOptions(params));
  let lastAudio = -Infinity;
  let frame = null;
  let timer = null;
  let wakeAt = Infinity;
  let nextPaint = Infinity;
  let currentMode;
  let previous = started;
  let stopped = false;
  let sourceVisible = true;
  let realtime = false;
  let suspended = false;
  let suspendedAt = 0;
  function requestDraw(at = 0) {
    if (!Number.isFinite(at) || stopped || suspended || frame !== null || (timer !== null && at >= wakeAt)) return;
    clearTimeout(timer);
    timer = null;
    wakeAt = at;
    const delay = at - performance.now();
    if (delay > 0) timer = setTimeout(() => { timer = null; requestDraw(); }, delay);
    else frame = requestAnimationFrame(draw);
  }
  function advanceAudio(now) {
    const dt = Math.max(0, Math.min((now - previous) / 1000, 0.1));
    previous = now;
    const fresh = now - lastAudio < 1500;
    for (let i = 0; i < 48; i++) {
      const target = fresh ? bands[i] : 0;
      smooth[i] += (target - smooth[i]) * (1 - Math.exp(-dt * (target > smooth[i] ? 40 : 10)));
    }
    return dt;
  }
  // Bound caches because usernames and stream metadata can change throughout a stream.
  const widths = new Map();
  function measure(value) {
    const key = ctx.font + '\0' + value;
    if (!widths.has(key)) {
      if (widths.size >= 1024) widths.clear();
      widths.set(key, ctx.measureText(value).width);
    }
    return widths.get(key);
  }
  let info = { status: 'loading' };
  let infoReceived = performance.now();
  let scrollStarted = performance.now();
  const previewSong = pinned === 'quote' && [...QUOTES, DEMO_QUOTE].find(q => q.wordStarts && q.source === params.get('song'));
  const quotes = previewSong ? [previewSong] : quoteRotation();
  const studies = quotePreview && quotes.filter(q => q.text && q.author && !q.wordStarts &&
    !q.pages && !q.lyric && q.source?.length <= 82 && q.text.length <= 155 && !q.text.includes('\n'));
  if (quotePreview) {
    // Open with the passage used for the color comparison.
    const first = studies.findIndex(q => q.author === 'Zhuangzi' && q.text.includes('mirror'));
    if (first >= 0) {
      const [opening] = studies.splice(first, 1);
      studies.unshift({ ...opening, text: opening.text.replace('mirror. ', 'mirror.\n') });
    }
  }
  const lyricShape = params.get('lyricMarker');
  const lyricPlans = new WeakMap();
  function lyricFor(quote) {
    if (!lyricPlans.has(quote)) {
      const lyric = timedLyric(quote);
      const layout = layoutTimedLyric(lyric, (line, size) => {
        ctx.font = `600 ${size}px monospace`;
        return measure(line);
      });
      lyricPlans.set(quote, { ...lyric, layout });
    }
    return lyricPlans.get(quote);
  }
  const quoteLayouts = new WeakMap();
  function quoteLayout(entry, width, height) {
    if (quoteLayouts.has(entry)) return quoteLayouts.get(entry);
    for (let size = entry.text ? Math.min(54, height - 4) : height - 4; size >= 20; size -= 2) {
      ctx.font = (size >= 30 ? '600 ' : '400 ') + size + 'px monospace';
      const lines = entry.lines ?? entry.voices?.map(voice => voice.text) ?? [''];
      if (entry.text) {
        for (const word of entry.text.match(/\n|\S+/g) || []) {
          if (word === '\n') { lines.push(''); continue; }
          const i = lines.length - 1;
          const next = lines[i] ? lines[i] + ' ' + word : word;
          if (lines[i] && ctx.measureText(next).width > width) lines.push(word);
          else lines[i] = next;
        }
      }
      const rows = Math.floor(height / (size + 4));
      if (size === 20 || (lines.length <= rows && lines.every(line => ctx.measureText(line).width <= width))) {
        const source = lines.join(' ');
        const spans = [];
        for (const [phrase, color] of Object.entries(entry.accents ?? {})) {
          let start = source.indexOf(phrase);
          while (start >= 0) {
            spans.push({ start, end: start + phrase.length, color });
            start = source.indexOf(phrase, start + phrase.length);
          }
        }
        spans.sort((a, b) => a.start - b.start);
        let offset = 0;
        const accents = lines.map(line => {
          const start = offset;
          offset += line.length + 1;
          return spans.filter(span => span.start < offset - 1 && span.end > start)
            .map(span => ({ start: Math.max(0, span.start - start), end: span.end - start, color: span.color }));
        });
        const layout = { size, lines, rows, accents };
        quoteLayouts.set(entry, layout);
        return layout;
      }
    }
  }

  let art;
  let worker;
  let artPlayer;
  let prepared = false;
  let artSlot = -1;
  let remainingScenes = [];
  let lastScene;
  let sceneOptions = {};
  let magiVisit = 0;
  const pinnedDeck = params.get('deck');
  const magiTransport = () => pinnedDeck === 'tape' || pinnedDeck === 'disc'
    ? pinnedDeck : (magiVisit % 2 ? 'tape' : 'disc');
  let stopScene;
  let systemState;
  let heldViewers=null;
  let heldContacts=null;
  let radarStats=null, radarPulsePending=false;
  const giftRecipients = new Map();
  const settledRadarKeys = new Set();
  let radarRequest = 0;
  const radarContacts=createRadarContacts({now:()=>Date.now()});
  const activityFeed=createActivityFeed();
  let manualTelemetry=null,manualActivity=null;
  let telemetryDashboard=false;
  const artMoves=()=>!lastScene?.meta.static||isConsoleSkin(sceneOptions.skin);
  const consoleVisible=()=>isConsoleSkin(sceneOptions.skin)&&art?.isConnected&&!suspended&&!active;
  function consoleMedia(media){
    if(!consoleVisible())return;
    if(media.track&&manualTelemetry?.deck?.track||media.bands&&manualTelemetry?.deck?.bands)return;
    if(worker)worker.postMessage({media});else artPlayer?.media?.(media);
  }
  const deckState=()=>({track:nowPlaying,bands:Array.from(bands,v=>performance.now()-lastAudio<1500?v:0)});
  function streamTelemetry() {
    const stale=info.status!=='ok'||performance.now()-infoReceived>90000;
    const snapshot=viewerSnapshot(info,stale);
    const magi=sceneOptions.skin==='cockpit';
    const live=!stale&&info.live;
    let contacts=[];
    if(magi) {
      if(live)contacts=radarContacts.scope(info.started_at);
    } else {
      if(snapshot.status==='offline'){heldViewers=null;heldContacts=null;}
      if(snapshot.status==='ok'&&(!heldViewers||heldViewers.started_at!==info.started_at))heldViewers={...snapshot,started_at:info.started_at};
      if(live&&(!heldContacts||heldContacts.started_at!==info.started_at))heldContacts={started_at:info.started_at,items:radarContacts.snapshot()};
      if(live)contacts=heldContacts.items;
    }
    return {status:stale?'unavailable':info.status,live:info.live,started_at:info.started_at,
      radar:!magi&&snapshot.status==='ok'?heldViewers:snapshot,contacts,stats:radarStats,now_ms:Date.now()};
  }
  function updateSystemState(state = manualTelemetry||systemState,received=false) {
    if (!state) return;
    const radarChanged=sceneOptions.skin==='cockpit'&&radarPulsePending&&!suspended&&!active;
    if(radarChanged)radarPulsePending=false;
    const settled = sceneOptions.skin === 'cockpit' && !active ? [...settledRadarKeys] : [];
    const themed = { ...state, theme: colors, stream: streamTelemetry(), radarChanged, settledRadarKeys: settled, activity: {...(manualActivity||activityFeed).snapshot(),received}, reduced: reducedMotion.matches,
      ...(isConsoleSkin(sceneOptions.skin)?{deck:{...deckState(),...manualTelemetry?.deck,transport:sceneOptions.transport}}: {}) };
    if (worker) worker.postMessage({ state: themed }); else artPlayer?.update?.(themed);
    if (settled.length) settledRadarKeys.clear();
  }
  function observeRadarContact(data) {
    if(radarContacts.event(data)&&sceneOptions.skin==='cockpit'&&consoleVisible())updateSystemState();
  }
  const systemMonitor = createSystemMonitor(state => { systemState = state; updateSystemState(state); });
  function monitorInterest() {
    systemMonitor.setActive(Boolean(!manualTelemetry&&lastScene?.meta.telemetry && art?.isConnected && (currentMode === 'art'||telemetryDashboard) && !suspended && !active));
    if(manualTelemetry&&lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();
  }
  function hideArt(returnPrepared = false) {
    systemMonitor.setActive(false);
    // An occasional sign can intervene after quote-time prewarming. Keep that
    // unseen card in the bag rather than silently consuming its art visit.
    if (returnPrepared && prepared && !art?.isConnected && lastScene !== marqueeScene && !lastScene.meta.telemetry && !pinnedScene) {
      remainingScenes.push(lastScene);
    }
    worker?.terminate();
    worker = null;
    stopScene?.();
    stopScene = null;
    artPlayer = null;
    art?.remove();
    art = null;
    prepared = false;
    artSlot = -1;
    radarPulsePending=false;
    settledRadarKeys.clear();
  }
  function mountArtFallback(element, recover = false) {
    const visit = sceneForVisit(lastScene, sceneOptions);
    if (!visit.meta.halftone) {
      // ascii.rest pauses for document visibility, but OBS visibility and our
      // takeovers are separate signals. Keep one seeded simulation while its
      // mount sleeps, preserving scene time across each explicit pause.
      const source = visit.default({ ...visit.meta.options, ...sceneOptions });
      let elapsed = 0;
      const scene = { ...visit, default: () => {
        const offset = elapsed;
        return (time, environment) => { elapsed = offset + time; return source(elapsed, environment); };
      } };
      let playing = !suspended && !active && !reducedMotion.matches;
      let dispose = mount(element, scene, { ...sceneOptions, fps: playing ? 12 : 0 });
      const player = {
        setPlaying(value) {
          if (playing === value) return;
          playing = value;
          dispose?.();
          dispose = value ? mount(element, scene, { ...sceneOptions, fps: 12 }) : null;
        },
        destroy() { dispose?.(); },
      };
      artPlayer = player;
      return () => { player.destroy(); if (artPlayer === player) artPlayer = null; };
    }
    const player = mountScenic(element, visit, { ...ART_VIEW, scale: devicePixelRatio, options: sceneOptions, fps:isConsoleSkin(sceneOptions.skin)?30:12,
      time: 0 });
    artPlayer = player;
    player.setPlaying(!suspended && !active && !reducedMotion.matches && artMoves());
    return () => { player.destroy(); if (artPlayer === player) artPlayer = null; };
  }
  function artInks() {
    return [colors.gameReply, colors.amber, colors.palette.magenta,
      colors.palette.blue, colors.palette.green, colors.palette.orange];
  }
  function prepareArt(selection, options = {}) {
    if (prepared) return;
    prepared = true;
    if (!remainingScenes.length) {
      remainingScenes = shuffled(scenes.filter(scene => scene !== marqueeScene && !scene.meta.telemetry));
      const end = remainingScenes.length - 1;
      if (remainingScenes[end] === lastScene) {
        [remainingScenes[0], remainingScenes[end]] = [remainingScenes[end], remainingScenes[0]];
      }
    }
    lastScene = selection || pinnedScene || remainingScenes.pop();
    const seed = options.seed ?? (params.has('artSeed') ? Number(params.get('artSeed')) >>> 0
      : Math.floor(Math.random() * 4294967296));
    sceneOptions = { ...options, seed, inks: artInks() };
    if (lastScene.meta.telemetry) sceneOptions.skin = 'cockpit';
    if (sceneOptions.skin === 'cockpit') {
      sceneOptions.theme = colors;
      sceneOptions.transport = magiTransport();
    }
    const { width, height, x, y } = ART_VIEW;
    function makeCanvas() {
      const element = document.createElement('canvas');
      element.className = 'panel-art';
      element.style.backgroundColor = sceneForVisit(lastScene, sceneOptions).meta.backing || '';
      element.style.width = width + 'px';
      element.style.height = height + 'px';
      element.style.left = x + 'px';
      element.style.top = `calc(${y}px + var(--panel-offset))`;
      return element;
    }
    art = makeCanvas();
    if (!art.transferControlToOffscreen || !window.Worker) return;
    try {
      worker = new Worker('ascii-art-worker.js');
      const created=worker;
      worker.onmessage=({data})=>{
        if(worker!==created)return;
        if(data.radarRequest&&data.radarRequest===active?.radarRequest)active.radarSnapshot=data.snapshot;
      };
      const surface = art.transferControlToOffscreen();
      worker.onerror = () => {
        if (worker!==created) return;
        worker.terminate();
        worker = null;
        const replacement = makeCanvas();
        if (art.isConnected) {
          art.replaceWith(replacement);
          stopScene = mountArtFallback(replacement, true);
        }
        art = replacement;
        if(lastScene?.meta.telemetry&&art.isConnected&&!suspended&&!active)updateSystemState();
      };
      worker.postMessage({ surface, width, height, index: scenes.indexOf(lastScene), scale: devicePixelRatio, options: sceneOptions, fps:isConsoleSkin(sceneOptions.skin)?30:12 }, [surface]);
    } catch {
      worker?.terminate();
      worker = null;
      art = makeCanvas();
    }
  }
  let slot = 0;
  const goalSeconds = 15;
  let goals = null;
  // Ignore event replays covered by the initial snapshot or an explicit reset.
  let goalFloor = -1;
  const goalPreview = params.get('preview') === 'goals' && ['gift', 'bits', 'goal'].includes(pinned);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionChanged = () => {
    const playing = !suspended && !active && !reducedMotion.matches && artMoves();
    worker?.postMessage({ play: playing });
    artPlayer?.setPlaying(playing);
    if(lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();
    requestDraw();
  };
  reducedMotion.addEventListener('change', motionChanged);
  function updateGoals(data) {
    if (goals && data.revision <= goals.revision) return;
    goalFloor = goals ? Math.max(goalFloor, data.resetRevision ?? -1) : data.revision;
    goals = data;
    if (currentMode !== 'background' || active?.kind === 'payoff') requestDraw();
  }

  function goalView(kind, elapsed, arrival) {
    let board = goals?.[kind];
    if (goalPreview && !active) {
      const subs = kind === 'gift';
      const number = (key, fallback, min, max) => {
        const value = Number(params.get(key));
        return params.has(key) && Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback;
      };
      const target = number('target', subs ? 10 : 1000, 1, subs ? 50 : 25000);
      const before = number('before', Math.floor(target * 0.3), 0, target);
      const total = before + number('amount', subs ? 1 : 75, 1, 100000);
      board = {target, total};
      arrival = {before, total, name: 'NovaSignal'};
    }
    if (!board) {
      text('Waiting for stream goals…', 60, 114, 34, colors.teal);
      return;
    }
    drawGoal(ctx, kind, board, elapsed, arrival, reducedMotion.matches, active ? ART_VIEW : goalViewport);
  }

  // A burst can share a board reveal without dropping any alerts, rosters or
  // closeups. Bound the group so a busy stream cannot postpone it indefinitely.
  function queueGoal(alert) {
    const event = alert.goal;
    if (!event) {
      if (alert.goalReached && goals?.[alert.kind]) pending.unshift({kind:'payoff', category:alert.kind});
      return;
    }
    if (!goals || event.revision <= goalFloor) return;
    goalFloor = event.revision;
    const {category, before, total} = event;
    const next = pending.find(item => item.goal?.category === category && item.goal.revision > event.revision);
    const count = alert.goalCount ?? 1;
    if (next && count < 5 && next.goal.before === total) {
      next.goal = {...next.goal, before};
      next.goalCount = count + 1;
      return;
    }
    const name = count > 1 ? 'SQUAD ×' + count : alert.channel || 'Anonymous';
    const target = goals[category].target;
    const crossing = before < target && total >= target;
    const duration = crossing ? goalSeconds : category === 'gift' ? 5 : 8;
    pending.unshift({kind:'payoff', category, duration, arrival:{...event, name}});
  }
  const clockInterval = PANEL_CADENCE.clock;
  let nextClock = started + clockInterval;
  let clockVisit = -1;
  let dashboardVisit = 0;
  const dashboardInterval = PANEL_CADENCE.dashboard;
  let nextDashboard = started + dashboardInterval;
  const hardwareInterval=systemScene?(PANEL_CADENCE.hardware??Infinity):Infinity;
  // Hardware resets the regular Twitch deadline. A separate fairness deadline
  // keeps the category and title signs in rotation.
  const legacyInterval=Number.isFinite(hardwareInterval)?(PANEL_CADENCE.legacyDashboard??Infinity):Infinity;
  let nextHardware=started+hardwareInterval,nextLegacy=started+legacyInterval;
  let hardwareVisit=1;
  let occasionalDashboard=!pinned&&Number.isFinite(hardwareInterval)?HARDWARE_SKINS[0]:null;
  let nextMarquee = started + PANEL_CADENCE.cta;
  let occasionalMarquee = false;
  function pauseCadence(elapsed) {
    nextClock += elapsed;
    nextDashboard += elapsed;
    nextHardware += elapsed;
    nextLegacy += elapsed;
    nextMarquee += elapsed;
    spectrumStarted += elapsed;
  }
  const panelSeconds = 15;
  const dashboardSeconds = 20;
  const transitionMs = 320;
  let gap = null;
  let entry = null;
  function panelClip(amount, kind = 0) {
    const p = Math.min(1, Math.max(0, Math.floor(amount * 8) / 8));
    const { x, y, width, height } = PANEL_FRAME;
    const right = kind === 1 ? x + width * (1 - p) : canvas.width;
    const top = kind === 2 ? y + height * p / 2 : 0;
    const bottom = kind === 1 ? canvas.height : y + height * (1 - (kind === 2 ? p / 2 : p));
    function clip(element, ox, oy, w, h) {
      if (!element) return;
      element.style.clipPath = p ? `inset(${Math.max(0, top - oy)}px ${Math.max(0, ox + w - right)}px ${Math.max(0, oy + h - bottom)}px 0)` : '';
    }
    clip(canvas, 0, 0, canvas.width, canvas.height);
    clip(art, ART_VIEW.x, ART_VIEW.y, ART_VIEW.width, ART_VIEW.height);
  }
  function beginGap(visit) {
    // Flatten the last frame once, then destroy the worker/fallback immediately.
    // Retain this small snapshot only during the exit so a takeover can restore it.
    const exitMs = reducedMotion.matches || pinned ? 0 : transitionMs;
    let snapshot = null;
    if (exitMs) {
      if (art?.isConnected) ctx.drawImage(art, ART_VIEW.x, ART_VIEW.y, ART_VIEW.width, ART_VIEW.height);
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d').drawImage(canvas, 0, 0);
    }
    hideArt();
    gap = { snapshot, kind: visit % 3, exitMs, cleared: false, dirty: false };
  }
  function drawBackground(now, elapsed) {
    if (elapsed < gap.exitMs) {
      if (gap.dirty) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(gap.snapshot, 0, 0);
        gap.dirty = false;
      }
      panelClip(elapsed / gap.exitMs, gap.kind);
      requestDraw(Math.min(nextPaint, now + transitionMs / 8));
    } else {
      if (!gap.cleared || gap.dirty) {
        if (!gap.cleared) {
          // Give the fully clear state its complete 15 seconds, even when the
          // first frame after the exit lands slightly beyond the deadline.
          started = now - gap.exitMs;
          nextPaint = now + panelSeconds * 1000;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.visibility = 'hidden';
        panelClip(0);
        gap.snapshot = null;
        gap.cleared = true;
        gap.dirty = false;
      }
      requestDraw(pinned ? Infinity : nextPaint);
    }
  }
  const scrollPauseSeconds = 2;
  const weekdays = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.toUpperCase().split(' ');
  const months = 'January February March April May June July August September October November December'.toUpperCase().split(' ');
  let colors;
  // An input change while covered starts its reading time on resume.
  const panelTime = () => active?.start ?? (suspended ? suspendedAt : performance.now());
  function updateTheme() {
    const css = getComputedStyle(document.documentElement);
    const value = (name) => css.getPropertyValue(name).trim();
    colors = { gameReply: value('--cyan') || '#77d6c8', ink: value('--bg-darker'), muted: value('--muted'), teal: value('--fg'),
      amber: value('--accent'), white: value('--fg-light'), surface: value('--bg-lighter'),
      border: value('--border') || value('--muted'),
      palette: Object.fromEntries(['red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'orange',
        ...Array.from({ length: 16 }, (_, i) => 'ansi-' + i)].map(name => [name, value('--' + name)])) };
    // A pinned preview can mount before the server sends its initial theme.
    // Recreate only that pin with its original seed and the new cached inks.
    // Regular rotation keeps the same colors until the next visit.
    if (prepared && pinnedScene && pinnedScene === lastScene && !lastScene.meta.telemetry
        && artInks().some((ink, i) => ink !== sceneOptions.inks[i])
        && (lastScene.meta.name === 'tokyo rain' || sceneForVisit(lastScene, sceneOptions) !== lastScene)) {
      hideArt();
      prepareArt(pinnedScene, sceneOptions);
    }
    if (lastScene?.meta.telemetry && art?.isConnected && !suspended && !active) updateSystemState();
    if (currentMode !== 'background') requestDraw();
  }
  updateTheme();

  let haloText = false;
  function text(value, x, y, size = 18, color = colors.muted) {
    ctx.fillStyle = color;
    ctx.font = `${size >= 30 ? 600 : 400} ${size}px monospace`;
    if (haloText) {
      ctx.lineWidth = size >= 30 ? 5 : 3;
      ctx.strokeText(value, x, y);
    }
    ctx.fillText(value, x, y);
  }
  function quoteLine(visible, x, y, size, baseColor, accents) {
    let cursor = 0;
    function paint(end, color) {
      const part = visible.slice(cursor, end);
      text(part, x, y, size, color);
      x += measure(part);
      cursor = end;
    }
    for (const span of accents) {
      if (span.start >= visible.length) break;
      if (cursor < span.start) paint(span.start, baseColor);
      paint(Math.min(span.end, visible.length), colors[span.color]);
    }
    if (cursor < visible.length) text(visible.slice(cursor), x, y, size, baseColor);
  }
  function fitText(value, x, y, width, size, color, outline) {
    value = String(value);
    ctx.font = `${size >= 30 ? 600 : 400} ${size}px monospace`;
    if (measure(value) > width) {
      const chars = Array.from(value);
      while (chars.length && measure(chars.join('') + '…') > width) chars.pop();
      value = chars.join('') + '…';
    }
    if (outline) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = outline;
      ctx.strokeText(value, x, y);
    }
    text(value, x, y, size, color);
  }
  function scrollingText(value, now, x, y, width, size, color) {
    ctx.font = `${size >= 30 ? 600 : 400} ${size}px monospace`;
    const measured = measure(value);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y - size * 1.3, width, size * 1.7);
    ctx.clip();
    if (measured <= width) {
      text(value, x, y, size, color);
    } else {
      nextPaint = Math.min(nextPaint, now < scrollStarted + scrollPauseSeconds * 1000
        ? scrollStarted + scrollPauseSeconds * 1000 : 0);
      // Move left, repeating the whole field. Complete a pass within one
      // dashboard turn, with a short pause on the opening words first.
      const period = measured + 96;
      const speed = Math.max(55, period / (dashboardSeconds - scrollPauseSeconds));
      const offset = (Math.max(0, (now - scrollStarted) / 1000 - scrollPauseSeconds) * speed) % period;
      text(value, x - offset, y, size, color);
      text(value, x - offset + period, y, size, color);
    }
    ctx.restore();
  }
  function box(x, y, width, height, fill, border = colors.border) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  }
  // Keep shuffled slots through repaints, but resolve their current Omarchy
  // values again after a theme change. Aliased slots count as one color.
  let inkSlot = -1, order = [], remainingBodies = [];
  function quoteInks(quote) {
    if (inkSlot !== slot) {
      if (!remainingBodies.length) {
        remainingBodies = shuffled([...inkPool]);
        if (remainingBodies.at(-1) === order[0]) remainingBodies.unshift(remainingBodies.pop());
      }
      const first = inkPin || remainingBodies.pop();
      order = [first, ...shuffled(inkPool.filter(key => key !== first))];
      inkSlot = slot;
    }
    const reserved = new Set();
    function reserve(key) {
      if (colors[key]) reserved.add(colors[key].toLowerCase());
    }
    for (const part of [quote, ...(quote.pages || [])]) {
      for (const key of Object.values(part.accents || {})) reserve(key);
      for (const voice of part.voices || []) reserve(voice.color);
      reserve(part.replyColor);
      if (part.choices || part.replyFrom != null || part.coptic || part.chinese) reserve('gameReply');
    }
    if (quote.wordStarts) { reserve('white'); reserve('amber'); }
    const used = new Set([colors.ink.toLowerCase()]);
    const candidates = [];
    for (const key of [...order, 'light', 'accent', 'cyan']) {
      const ink = key === 'fg' ? colors.teal : key === 'light' ? colors.white
        : key === 'accent' ? colors.amber : colors.palette[key.replace('color', 'ansi-')];
      if (!ink || used.has(ink.toLowerCase())) continue;
      used.add(ink.toLowerCase());
      candidates.push({ key, ink, reserved: reserved.has(ink.toLowerCase()) });
    }
    // Preserve authored accents even when they share a palette slot.
    candidates.sort((a, b) => Number(a.reserved) - Number(b.reserved));
    const [body, author, source] = [0, 1, 2].map(i => candidates[i]?.ink || colors.teal);
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 11;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.86)';
    return { body, author, source, accent: author, label: candidates[0]?.key || 'fg' };
  }

  function quoteCredit(author, work, x, y, width, style) {
    // Some dialogue cards store a complete credit instead of separate fields.
    const split = !author && work ? work.indexOf(' · ') : -1;
    const name = author ? '— ' + author : split > 0 ? work.slice(0, split) : '';
    if (split > 0) work = work.slice(split + 3);
    const title = work ? (name ? '   ·   ' : '') + work : '';
    let size = 24;
    const font = () => { ctx.font = '600 ' + size + 'px monospace'; };
    font();
    while (size > 18 && measure(name + title) > width) { size--; font(); }
    const nameWidth = Math.min(measure(name), title ? width * .55 : width);
    const part = (value, left, limit, color) => {
      if (!value) return;
      ctx.lineWidth = 3;
      ctx.strokeText(value, left, y, limit);
      ctx.fillStyle = color;
      ctx.fillText(value, left, y, limit);
    };
    part(name, x, nameWidth, style.author);
    part(title, x + nameWidth, width - nameWidth, style.source);
  }

  function contentBox(x, width) {
    // Keep type at its native proportions while each backing reaches the frame.
    const left = Math.round(ART_VIEW.x + (x - 56) * ART_VIEW.width / 1808);
    const right = Math.round(ART_VIEW.x + (x + width - 56) * ART_VIEW.width / 1808);
    box(left, ART_VIEW.y - PANEL_EXTRA / 2, right - left, ART_VIEW.height, colors.surface);
  }
  const sound = alertSound();
  let active = null;
  const pending = [];
  const takeoverDuration = 8000;
  const waveColors = ['#f0ff65', '#ffb102', '#31a0d4', '#ffb102', '#f0ff65'];
  const rotatePromo = createPromoRotation();
  let promo, hiddenAt;
  // A real-time host calls this on its existing paint clock. While finishing,
  // allow the last banner to settle, leaving unshown alerts in the normal queue.
  function promoFrame(finishing = false) {
    if (!realtime || !sourceVisible || stopped) return;
    const now = performance.now();
    if (promo && now - promo.start >= PROMO_MS) promo = undefined;
    if (!promo && !finishing) {
      const index = pending.findIndex(item => !item.followupOnly && item.kind !== 'payoff');
      if (index >= 0) {
        const data = pending[index];
        const banner = promo = {...rotatePromo(data), start: now};
        sound.play(data.kind, {compact: true, isCurrent: () => sourceVisible && promo === banner});
        // Leave the original order intact for late gift rosters and goal payoffs.
        if (data.contact || data.radar_delta || data.radar_gift || data.goalReached || data.goal) {
          pending[index] = {...data, followupOnly: true};
        } else pending.splice(index, 1);
      }
    }
    return promo;
  }
  function showAlert(data) {
    if (realtime || active || !sourceVisible) { pending.push(data); return; }
    active = { ...data, start: performance.now() };
    syncVisibility();
    systemMonitor.setActive(false);
    if (gap) gap.dirty = true;
    canvas.style.visibility = '';
    panelClip(0);
    worker?.postMessage({ play: false });
    artPlayer?.setPlaying(false);
    if (data.kind === 'payoff') canvas.parentElement.classList.add('goal-reveal');
    canvas.parentElement.classList.add('raiding');
    if (data.contact || data.radar_delta || data.radar_gift) {
      if (sceneOptions.skin === 'cockpit' && worker) {
        active.radarRequest = ++radarRequest;
        worker.postMessage({radarSnapshot: active.radarRequest});
      } else {
        active.radarSnapshot = artPlayer?.radarSnapshot?.();
      }
    }
    sound.stop();
    if (data.kind !== 'payoff' && !data.followupOnly) {
      const alert = active;
      sound.play(data.kind, {
        maxDelayMs: takeoverDuration - 1200,
        isCurrent: () => active === alert && !alert.followup && !suspended,
      });
    }
    requestDraw();
  }
  function radarFollowup(alert) {
    const {kind, contact, radar_delta: delta, radar_gift: gift, radarSnapshot} = alert;
    const isSingleGift = kind === 'gift' && alert.amount === 1;
    const roster = giftRecipients.get(gift) ?? [];
    const focus = isSingleGift ? roster[0] : contact;
    const before = focus && radarContacts.contact(focus.id);
    if (gift) giftRecipients.delete(gift);
    function record(evidence) {
      const marker = evidence && radarContacts.event({contact: evidence});
      if (marker && sceneOptions.skin === 'cockpit') {
        if (settledRadarKeys.size >= 48) settledRadarKeys.delete(settledRadarKeys.values().next().value);
        settledRadarKeys.add(marker.key);
      }
      return marker;
    }
    const original = record(contact);
    const actor = alert.channel ? {name: alert.channel, color: supporterColor(alert)} : undefined;
    if (kind === 'gift' && Number.isSafeInteger(alert.amount) && alert.amount > 1) {
      const batch = giftTunnelPlan(alert.amount);
      batch.recipients = roster.slice(0, batch.steps).map(recipient => {
        const previous = radarContacts.contact(recipient.id);
        record(recipient);
        return {name: recipient.name, color: recipient.color, before: radarRole(previous?.roles)};
      });
      return {kind, delta, batch, person: actor, cue: 'radar-gift', duration: batch.duration};
    }
    const after = focus === contact ? original : record(focus);
    if (!after && !delta) return null;
    let target;
    if (after) {
      const point = radarSnapshot?.contacts.find(item => item.key === after.key)
        ?? radarContacts.scope(info.started_at).find(item => item.key === after.key);
      target = {
        x: point?.x ?? 0, y: point?.y ?? 0,
        before: radarRole(before?.roles),
        after: kind === 'sub' || kind === 'resub' || isSingleGift ? 'sub'
          : kind === 'follow' ? 'follow' : radarRole(after.roles),
      };
    }
    const cue = kind === 'gift' ? 'radar-gift'
      : kind === 'bits' && target ? 'radar-cheer'
      : target?.before === 'viewer' && target.after === 'follow' ? 'radar-follow'
      : target?.after === 'sub' && ['viewer', 'follow'].includes(target.before) ? 'radar-sub'
      : undefined;
    const person = isSingleGift ? focus?.name && focus : actor;
    const sender = isSingleGift && person ? actor : undefined;
    const detail = isSingleGift && !person && actor ? 'Gift from ' + actor.name
      : kind === 'resub' && Number.isSafeInteger(alert.amount) ? alert.amount + (alert.amount === 1 ? ' month' : ' months')
      : kind === 'bits' && Number.isSafeInteger(alert.amount) ? '+' + alert.amount.toLocaleString() + (alert.amount === 1 ? ' Bit' : ' Bits')
      : undefined;
    const pulse = radarPulsePlan(kind === 'resub' ? alert.amount : 1);
    return {kind, delta, target, cue, person, sender, detail, time: radarSnapshot?.time ?? 0, pulse, duration: pulse.duration};
  }
  function drawRadarFollowup(page, age, duration) {
    const beat = page.batch ? 0 : page.cue === 'radar-cheer' ? RADAR_CHEER_FADE_MS : RADAR_ROLE_BEAT_MS;
    function play(cue) {
      const alert = active;
      const remaining = duration - age - 380;
      if (remaining > 0) sound.play(cue, {maxDelayMs: Math.min(800, remaining), isCurrent: () => active === alert && !suspended});
    }
    if (page.cue && (reducedMotion.matches || age >= beat)) {
      if (page.batch && reducedMotion.matches) page.complete = true;
      play(page.complete ? 'radar-gift-done' : page.cue);
      page.cue = undefined;
    }
    if (page.batch && !page.complete && !reducedMotion.matches && age >= page.batch.finish) {
      page.complete = true;
      play('radar-gift-done');
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(ART_VIEW.x, ART_VIEW.y);
    if (page.theme !== colors) {
      page.theme = colors;
      page.instrument = magiInstrument(ctx, ART_VIEW.width, ART_VIEW.height, magiTheme(colors));
    }
    magiRadarCloseup(page.instrument, page, age, reducedMotion.matches);
    ctx.restore();
  }
  function setVisible(visible) {
    if (visible === sourceVisible) return;
    sourceVisible = visible;
    if (!visible) {
      hiddenAt = performance.now();
      sound.stop();
    } else if (promo) promo.start += performance.now() - hiddenAt;
    resumePanel();
  }
  function setRealtime(enabled) {
    if (realtime === enabled) return;
    realtime = enabled;
    if (!enabled) {
      promo = undefined;
      sound.stop();
    }
    // An already running full alert or radar closeup keeps its remaining time.
    if (active) {
      // Full takeovers extend beyond the real-time artwork on both sides.
      if (enabled) ctx.clearRect(0, 0, canvas.width, canvas.height);
      const classes = canvas.parentElement.classList;
      classes.toggle('raiding', !enabled);
      classes.toggle('radar-closeup', !enabled && !!active.followup);
      classes.toggle('goal-reveal', !enabled && active.kind === 'payoff');
    }
    resumePanel();
  }
  function resumePanel() {
    if (sourceVisible && !realtime && !active && pending.length) showAlert(pending.shift());
    else syncVisibility();
  }
  function syncVisibility() {
    const visible = sourceVisible && !realtime;
    if (suspended === !visible) return;
    const now = performance.now();
    suspended = !visible;
    if (suspended) {
      sound.stop();
      suspendedAt = now;
      clearTimeout(timer);
      timer = null;
      cancelAnimationFrame(frame);
      frame = null;
    } else {
      const elapsed = now - suspendedAt;
      started += elapsed;
      scrollStarted += elapsed;
      pauseCadence(elapsed);
      if (entry) entry.start += elapsed;
      // Queued alerts start on resume. Existing alerts keep their visible time.
      if (active) active.start += now - Math.max(suspendedAt, active.start);
      previous = now;
    }
    worker?.postMessage({ play: visible && !active && !reducedMotion.matches && artMoves() });
    artPlayer?.setPlaying(visible && !active && !reducedMotion.matches && artMoves());
    monitorInterest();
    if (visible) requestDraw();
  }
  function tierFor(total, tiers) {
    const ceiling = tiers.find(tier => tier >= total);
    if (ceiling) return ceiling;
    const largest = tiers[tiers.length - 1];
    return largest * Math.ceil(total / largest);
  }
  function score(total, age) {
    return Math.floor(total * Math.min(1, age / 2400));
  }
  function giftTiming(age) {
    const spacing = Math.min(180, 2400 / active.amount);
    const landed = Math.min(active.amount, Math.max(0, Math.floor((age - 300) / spacing) + 1));
    return { spacing, landed };
  }
  // Reserve the right side for a small terminal-style instrument.
  function instrument(kind, age) {
    ctx.save();
    ctx.translate(1590, 132);
    ctx.strokeStyle = colors.teal;
    ctx.fillStyle = colors.amber;
    ctx.lineWidth = 4;
    const t = age / 1000;
    function line(points) {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
    }
    if (kind === 'follow') {
      for (let i = 0; i < 3; i++) {
        const x = -100 + i * 74 + 12 * Math.sin(t * 3 - i);
        line([[x, -46], [x + 44, 0], [x, 46]]);
      }
    } else if (kind === 'sub' || kind === 'resub') {
      const rings = kind === 'resub' ? 3 : 2;
      for (let i = 0; i < rings; i++) {
        ctx.save();
        ctx.rotate((i % 2 ? -1 : 1) * (t * 0.28 + Math.PI / 4));
        const r = 57 - i * 17;
        ctx.strokeRect(-r, -r, 2 * r, 2 * r);
        ctx.restore();
      }
      ctx.fillRect(-7, -7, 14, 14);
    } else if (kind === 'gift') {
      const { landed, spacing } = giftTiming(age);
      if (active.giftTheme !== colors) {
        active.giftTheme = colors;
        active.giftInstrument = magiInstrument(ctx, 400, 165, magiTheme(colors));
      }
      // A tray holds 100 gifts. Completed trays roll into the headline total.
      const first = Math.floor(Math.min(landed, active.amount - 1) / 100) * 100;
      const capacity = Math.min(active.amount, 100);
      const columns = Math.ceil(Math.sqrt(capacity * 2));
      const rows = Math.ceil(capacity / columns);
      const cell = Math.min(54, 400 / columns, 165 / rows);
      const end = Math.min(active.amount, first + 100, Math.floor(age / spacing) + 1);
      for (let i = first; i < end; i++) {
        const slot = i - first;
        const progress = Math.min(1, (age - i * spacing) / 300);
        const x = (slot % columns - (columns - 1) / 2) * cell;
        const y = ((rows - 1) / 2 - Math.floor(slot / columns)) * cell - 68 * (1 - progress) ** 2;
        radarMark(active.giftInstrument, 'sub', x, y, cell * .43);
      }
    } else if (kind === 'bits') {
      const tier = tierFor(active.amount, [100, 500, 1000, 5000, 10000]);
      const value = score(active.amount, age);
      for (let i = 0; i < 25; i++) {
        const x = -200 + i * 16;
        const h = 28 + i * 2;
        ctx.fillStyle = colors.surface;
        ctx.fillRect(x, 20 - h, 13, h);
        ctx.fillStyle = colors.amber;
        const fraction = Math.min(1, Math.max(0, value / tier * 25 - i));
        ctx.fillRect(x, 20 - h, 13 * fraction, h);
      }
      text(value.toLocaleString() + ' / ' + tier.toLocaleString(), -200, 65, 30, colors.teal);
    } else if (kind === 'redemption') {
      ctx.strokeRect(-75, -64, 150, 128);
      line([[-48, -26], [-25, -9], [-48, 8]]);
      if (Math.floor(t * 2) % 2 === 0) ctx.fillRect(-12, 5, 45, 6);
    } else if (kind === 'raid') {
      const tier = tierFor(active.viewers, [5, 10, 25, 50, 100, 250, 500, 1000]);
      const arrived = score(active.viewers, age);
      // A radar sweep lights formation markers as groups arrive.
      const markers = Math.min(50, tier);
      for (let i = 0; i < markers; i++) {
        const x = -190 + (i % 10) * 40;
        const y = -76 + Math.floor(i / 10) * 22;
        ctx.strokeStyle = colors.border;
        ctx.strokeRect(x, y, 17, 12);
        if (i < Math.ceil(arrived / tier * markers)) {
          ctx.fillStyle = waveColors[i % waveColors.length];
          ctx.fillRect(x, y, 17, 12);
        }
      }
      if (age < 2400) {
        ctx.fillStyle = colors.teal;
        ctx.fillRect(-200 + (age % 800) / 800 * 400, -84, 2, 115);
      }
      text(arrived.toLocaleString() + ' / ' + tier.toLocaleString(), -194, 76, 30, colors.teal);
    }
    ctx.restore();
  }
  function drawRaid(age) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    box(32, 12, 1856, 240, colors.ink);
    ctx.fillStyle = colors.amber;
    ctx.fillRect(32, 12, 5, 240);
    const progress = Math.min(1, age / 1500);
    const sweep = progress * 2360;
    ctx.save();
    ctx.beginPath();
    ctx.rect(54, 24, Math.min(1808, sweep), 215);
    ctx.clip();
    text(active.viewers === 1 ? '1 RAIDER FROM' : active.viewers.toLocaleString() + ' RAIDERS FROM', 78, 90, 30, colors.teal);
    let size = 76;
    ctx.font = '600 76px monospace';
    size = Math.min(size, Math.floor(size * 1240 / Math.max(1, ctx.measureText(active.channel).width)));
    const color = supporterColor(active);
    fitText(active.channel, 76, 187, 1240, size, color ?? colors.white, color && colors.white);
    ctx.restore();
    instrument('raid', age);
    if (progress < 1) {
      for (let x = 56; x < 1860; x += 22) {
        const phase = (sweep - x) / 420;
        if (phase < 0 || phase > 1) continue;
        const height = 150 * Math.sin(phase * Math.PI);
        ctx.fillStyle = waveColors[Math.min(4, Math.floor(phase * 5))];
        ctx.fillRect(x, 132 - height / 2, 15, height);
      }
    }
  }
  function supporterColor(alert) {
    return /^#[0-9a-f]{6}$/i.test(alert.name_color) ? alert.name_color : null;
  }
  function drawAlert(age) {
    const { kind, channel, amount, reward } = active;
    const entry = Math.min(1, age / 850);
    const slide = 1 - (1 - entry) ** 3;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    box(32, 12, 1856, 240, colors.ink);
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 24, 1824, 216);
    ctx.clip();
    let label, suffix;
    let headline = channel;
    if (kind === 'follow') {
      ctx.translate(-1824 * (1 - slide), 0);
      ctx.fillStyle = colors.amber;
      ctx.fillRect(54, 44, 7, 174);
      label = 'NEW FOLLOWER';
    } else if (kind === 'sub' || kind === 'resub') {
      ctx.fillStyle = colors.amber;
      const length = 1800 * slide;
      ctx.fillRect(60, 34, length, 4);
      ctx.fillRect(1860 - length, 222, length, 4);
      label = kind === 'sub' ? 'NEW SUBSCRIBER' : 'RESUB · ' + amount + (amount === 1 ? ' MONTH' : ' MONTHS');
    } else if (kind === 'gift') {
      const count = giftTiming(age).landed;
      headline = '×' + count.toLocaleString();
      suffix = amount === 1 ? ' GIFTED A SUB' : ' GIFTED SUBS';
    } else if (kind === 'bits') {
      suffix = ' CHEERED';
      headline = score(amount, age).toLocaleString() + (amount === 1 ? ' BIT' : ' BITS');
    } else {
      suffix = ' REDEEMED';
      const chars = Array.from(reward);
      const printed = Math.floor(age / Math.min(55, 1600 / chars.length));
      headline = chars.slice(0, printed).join('') + (printed < chars.length ? '▌' : '');
    }
    instrument(kind, age);
    const color = supporterColor(active);
    if (suffix) {
      ctx.font = '600 32px monospace';
      const width = 1250 - measure(suffix);
      const nameWidth = Math.min(width, measure(channel));
      fitText(channel, 82, 90, width, 32, color ?? colors.teal, color && colors.white);
      fitText(suffix, 82 + nameWidth, 90, 1250 - nameWidth, 32, colors.teal);
    } else {
      fitText(label, 82, 90, 1250, 32, colors.teal);
    }
    fitText(headline, 82, 188, 1250, 74, suffix ? colors.white : color ?? colors.white, !suffix && color && colors.white);
    ctx.restore();
  }
  function draw(now) {
    frame = null;
    wakeAt = Infinity;
    if (stopped || suspended) return;
    if (active) {
      const age = Math.max(0, now - active.start);
      const payoff = active.kind === 'payoff';
      const expired = payoff && active.arrival && active.arrival.revision <= (goals?.resetRevision ?? -1);
      const regular = active.followupOnly || expired ? 0 : payoff ? (active.duration ?? goalSeconds) * 1000 : takeoverDuration;
      if (age < regular) {
        if (active.kind === 'payoff') {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          goalView(active.category, age / 1000, active.arrival);
          if (reducedMotion.matches) {
            requestDraw(active.start + regular);
            return;
          }
        } else if (active.kind === 'raid') drawRaid(age);
        else drawAlert(age);
        requestDraw();
        return;
      }
      if (active.followup === undefined) {
        active.followup = radarFollowup(active);
        if (active.followup) canvas.parentElement.classList.add('radar-closeup');
      }
      const followup = active.followup;
      const reduced = reducedMotion.matches;
      let pageAge = age - regular;
      if (followup?.batch) {
        const {finish, step} = followup.batch;
        if (followup.completedAt === undefined) {
          // Keep the roster in order even when the browser misses frames.
          const frameLimit = Math.max(50, step / 2);
          const elapsed = Math.max(0, Math.min(frameLimit, pageAge - (followup.lastAge ?? pageAge)));
          followup.animationAge = (followup.animationAge ?? 0) + elapsed;
          followup.lastAge = pageAge;
          if (reduced || followup.animationAge >= finish) followup.completedAt = pageAge;
        }
        pageAge = followup.completedAt === undefined
          ? followup.animationAge
          : finish + (pageAge - followup.completedAt);
      }
      const duration = followup?.duration;
      if (followup && pageAge < duration) {
        drawRadarFollowup(followup, pageAge, duration);
        requestDraw(reduced || followup.completedAt !== undefined ? now + duration - pageAge : 0);
        return;
      }
      canvas.parentElement.classList.remove('radar-closeup');
      canvas.parentElement.classList.remove('goal-reveal');
      started += age;
      scrollStarted += age;
      pauseCadence(age);
      if (entry) entry.start += age;
      previous = now;
      queueGoal(active);
      active = null;
      if (pending.length) {
        showAlert(pending.shift());
        requestDraw();
        return;
      }
      canvas.parentElement.classList.remove('raiding');
      if(sceneOptions.skin==='cockpit'&&settledRadarKeys.size)updateSystemState();
      worker?.postMessage({ play: !reducedMotion.matches && artMoves() });
      artPlayer?.setPlaying(!reducedMotion.matches && artMoves());
    }
    // The first animation timestamp can precede mount within the same browser frame.
    const dt = advanceAudio(now);
    const visit = pinned ? slot : Math.floor(slot / MODES.length);
    const scheduled = pinned || (occasionalDashboard ? 'dashboard' : occasionalMarquee ? 'marquee' : MODES[slot % MODES.length]);
    const mode = scheduled === 'goal' ? (visit % 2 ? 'gift' : 'bits') : scheduled;
    currentMode = mode;
    if (mode === 'art' && !prepared) prepareArt();
    if (mode === 'background' && !gap) beginGap(visit);
    const elapsed = Math.max(0, now - started) / 1000;
    if (gap && reducedMotion.matches && !gap.cleared) gap.exitMs = Math.min(gap.exitMs, elapsed * 1000);
    const staleInfo = info.status !== 'ok' || now - infoReceived > 90000;
    const dashboard = mode === 'dashboard' ? dashboardForVisit(pinned ? visit : dashboardVisit,
      staleInfo ? {} : info, pinned ? message : occasionalDashboard) : null;
    telemetryDashboard=Boolean(dashboard?.hardware);
    const marquee = mode === 'marquee' ? marqueeForVisit(pinned ? visit : marqueeVisit)
      : dashboard?.text ? dashboard : null;
    const floating = mode === 'spectrum';
    const readingSeconds = floating ? floatingSpectrum.configure(nowPlaying, backgroundGrid, colors, visit, reducedMotion.matches) : 0;
    const quote = studies?.length ? studies[visit % studies.length]
      : quotes[visit % quotes.length];
    const lyric = mode === 'quote' && quote.wordStarts ? lyricFor(quote) : null;
    const duration = quotePreview ? reviewSeconds : mode === 'quote'
      ? (lyric?.seconds ?? quote.pages?.reduce((total, page) => total + page.seconds, 0) ?? Math.max(panelSeconds, 4 + Math.ceil(quote.text.trim().split(/\s+/).length / 3)))
      : marquee ? Math.max(mode === 'dashboard' ? dashboardSeconds : panelSeconds, messageColumns(marquee.text) / 16 + 2)
      : mode === 'dashboard' ? dashboardSeconds
      : mode === 'background' ? panelSeconds + gap.exitMs / 1000
      // A pinned drive owns its loop. Remounting at 15s would shorten every third leg.
      : pinnedScene && pinnedScene.meta.loop ? Infinity
      : mode === 'art' ? Math.max(panelSeconds, lastScene.meta.seconds ?? panelSeconds)
      : floating ? Math.max(panelSeconds, (spectrumStarted - started) / 1000 + readingSeconds)
      : ['gift', 'bits'].includes(mode) ? goalSeconds : panelSeconds;
    nextPaint = started + duration * 1000;
    if (elapsed >= duration && !(pinned && mode === 'background')) {
      const keepMagi = pinned && sceneOptions.skin === 'cockpit' && art?.isConnected
        && (mode === 'art' || dashboard?.kind === 'cockpit');
      if (!keepMagi && (mode === 'art' || marquee || telemetryDashboard)) hideArt();
      if (mode === 'marquee') marqueeVisit++;
      if (!pinned && occasionalDashboard) occasionalDashboard = null;
      else if (!pinned && occasionalMarquee) occasionalMarquee = false;
      else {
        slot++;
      }
      if (keepMagi) {
        // Rotate the audio transport without resetting the radar's sweep or tracks.
        artSlot = slot;
        const transport = magiTransport();
        magiVisit++;
        if (transport !== sceneOptions.transport) {
          sceneOptions = { ...sceneOptions, transport };
          updateSystemState(manualTelemetry || systemState || {status:'warming'});
        }
      }
      if (!pinned && mode !== 'marquee') {
        if (MODES[slot % MODES.length] === 'clock') {
          if (now < nextClock) slot++;
          else {
            clockVisit++;
            nextClock = now + clockInterval;
          }
        }
        if (MODES[slot % MODES.length] === 'dashboard') {
          if (now < nextDashboard) slot++;
          else {
            nextDashboard = now + dashboardInterval;
            nextLegacy = now + legacyInterval;
          }
        }
      }
      if(!pinned){
        if(now>=nextHardware){
          occasionalDashboard=HARDWARE_SKINS[hardwareVisit++%HARDWARE_SKINS.length];
          nextHardware=now+hardwareInterval;
          nextDashboard=now+dashboardInterval;
        }else if(now>=nextMarquee){
          occasionalMarquee=true;nextMarquee=now+PANEL_CADENCE.cta;
        }else if(now>=nextLegacy){
          occasionalDashboard = dashboardVisit++ % 2 ? 'title' : 'category';
          nextLegacy=now+legacyInterval;nextDashboard=now+dashboardInterval;
        }
      }
      started = scrollStarted = spectrumStarted = now;
      heldViewers=null;
      heldContacts=null;
      if (mode === 'background') {
        entry = reducedMotion.matches ? null : { start: now, kind: gap.kind };
        gap = null;
        canvas.style.visibility = '';
      }
      requestDraw();
      return;
    }
    if (mode === 'background') {
      drawBackground(now, elapsed * 1000);
      return;
    }
    ctx.clearRect(0, 0, 1920, 264);
    if (!floating && !['art', 'quote', 'gift', 'bits'].includes(mode) && !telemetryDashboard) {
      box(PANEL_FRAME.x, PANEL_FRAME.y, PANEL_FRAME.width, PANEL_FRAME.height, colors.ink);
      ctx.fillStyle = colors.amber;
      ctx.fillRect(PANEL_FRAME.x, PANEL_FRAME.y, 3, PANEL_FRAME.height);
    }
    ctx.save();
    ctx.translate(0, PANEL_EXTRA / 2);
    if (mode === 'art' || marquee || telemetryDashboard) {
      if (slot !== artSlot) {
        if (art?.isConnected || marquee && lastScene !== marqueeScene || telemetryDashboard && lastScene !== systemScene) hideArt(Boolean(marquee)||telemetryDashboard);
        prepareArt(telemetryDashboard?systemScene:marquee ? marqueeScene : undefined, telemetryDashboard?{skin:dashboard.kind}:marquee ? { text: marquee.text, speed: 16 } : {});
        canvas.after(art);
        if (sceneOptions.skin === 'cockpit') magiVisit++;
        if (worker) worker.postMessage({ play: !reducedMotion.matches && artMoves() });
        else stopScene = mountArtFallback(art);
        artSlot = slot;
      } else if (marquee && marquee.text !== sceneOptions.text) {
        sceneOptions = { ...sceneOptions, text: marquee.text, speed: 16 };
        if (worker) worker.postMessage({ options: sceneOptions });
        else { stopScene?.(); stopScene = mountArtFallback(art); }
      }
    } else if (!pinned && MODES[(slot + 1) % MODES.length] === 'art') {
      prepareArt();
    } else if (prepared) hideArt();
    monitorInterest();
    if (mode === 'gift' || mode === 'bits') {
      goalView(mode, elapsed, null);
      if (!reducedMotion.matches) nextPaint = 0;
    } else if (mode === 'spectrum') {
      if (!reducedMotion.matches && backgroundGrid) nextPaint = 0;
      const pageDeadline = floatingSpectrum.draw(ctx, smooth, dt, Math.max(0, now - spectrumStarted) / 1000, reducedMotion.matches, params.get('grid') === '1');
      nextPaint = Math.min(nextPaint, spectrumStarted + pageDeadline * 1000);

    } else if (mode === 'clock') {
      nextPaint = Math.min(nextPaint, now + 1000 - Date.now() % 1000);
      const clockLayout = (pinned ? visit : clockVisit) % 3;
      const date = new Date();
      const time = date.toTimeString().slice(0, 8);
      const dayName = weekdays[date.getDay()];
      const monthName = months[date.getMonth()] + ' ' + date.getFullYear();
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
      const today = date.getDate();
      if (clockLayout === 2) {
        contentBox(56, 1808);
        ctx.save();
        ctx.translate(178, 107);
        function radial(turn, inner, outer, width, color) {
          const angle = turn * Math.PI * 2;
          const x = Math.sin(angle), y = -Math.cos(angle);
          ctx.beginPath();
          ctx.moveTo(inner * x, inner * y);
          ctx.lineTo(outer * x, outer * y);
          ctx.lineWidth = width;
          ctx.strokeStyle = color;
          ctx.stroke();
        }
        for (let i = 0; i < 60; i++)
          radial(i / 60, i % 5 ? 63 : 56, 66, i % 5 ? 1 : 3, colors.teal);
        const minutes = date.getMinutes() + date.getSeconds() / 60;
        radial((date.getHours() + minutes / 60) / 12, 0, 36, 6, colors.white);
        radial(minutes / 60, 0, 50, 4, colors.white);
        radial(date.getSeconds() / 60, -8, 54, 2, colors.amber);
        ctx.restore();
        text(dayName, 292, 85, 30, colors.amber);
        text(months[date.getMonth()] + ' ' + today + ', ' + date.getFullYear(), 290, 151, 50, colors.white);
      } else {
        contentBox(56, 910);
        text(dayName + '  ·  ' + monthName, 82, 65, 21, colors.amber);
        text(time, 78, 153, 84, colors.white);
        for (let tick = 0; tick < 60; tick++) {
          ctx.fillStyle = tick <= date.getSeconds() ? colors.amber : colors.border;
          ctx.fillRect(82 + tick * 14, 171, 9, tick % 5 === 0 ? 7 : 3);
        }
        contentBox(982, 882);
        if (clockLayout === 1) {
          const mondayOffset = (date.getDay() + 6) % 7;
          for (let i = 0; i < 7; i++) {
            const day = new Date(date.getFullYear(), date.getMonth(), today - mondayOffset + i);
            const x = 1006 + i * 121;
            const current = i === mondayOffset;
            text(weekdays[day.getDay()].slice(0, 3), x, 76, 20, current ? colors.amber : colors.teal);
            text(String(day.getDate()), x, 140, 42, current ? colors.amber : colors.white);
          }
        } else {
          const cols = 7, cellW = 116, cellH = 21, startX = 1005, startY = 36;
          ['MO','TU','WE','TH','FR','SA','SU'].forEach((d, i) => text(d, startX + i * cellW, startY + 15, 14, colors.teal));
          const offset = (monthStart.getDay() + 6) % 7;
          for (let day = 1; day <= days; day++) {
            const cell = offset + day - 1, col = cell % cols, row = Math.floor(cell / cols);
            const x = startX + col * cellW, y = startY + 34 + row * cellH;
            if (day === today) {
              ctx.fillStyle = colors.amber;
              ctx.fillRect(x - 5, y - 16, 34, 20);
              text(String(day).padStart(2, '0'), x, y, 17, colors.ink);
            } else text(String(day).padStart(2, '0'), x, y, 17, colors.white);
          }
        }
      }
    } else if (mode === 'quote') {
      const style = quoteInks(quote);
      haloText = true;
      if (quotePreview) text('HALO / ' + style.label.toUpperCase(), 1650, 175, 20, style.author);
      if (quote.pages) {
        let age = elapsed;
        const page = quote.pages.find(({ seconds }, i) => {
          if (age < seconds || i === quote.pages.length - 1) return true;
          age -= seconds;
          return false;
        });
        nextPaint = Math.min(nextPaint, now + (page.seconds - age) * 1000);
        if (page.choices) {
          if (age < page.question.length / 28) nextPaint = 0;
          else if (age < page.question.length / 28 + 1)
            nextPaint = Math.min(nextPaint, now + (page.question.length / 28 + 1 - age) * 1000);
          ctx.save();
          ctx.textAlign = 'center';
          text(page.question.slice(0, Math.floor(age * 28)), 960, 80, 46, style.body);
          if (age >= page.question.length / 28 + 1) {
            const rows = [page.choices.slice(0, 6), page.choices.slice(6)];
            rows.forEach((row, r) => row.forEach((choice, i) => {
              text(choice, 88 + (i + 0.5) * 1744 / row.length, 126 + 44 * r, 34, colors.gameReply);
            }));
          }
          ctx.restore();
        } else {
          const source = page.source ?? (quote.author ? '— ' + quote.author + '   ·   ' + quote.source : quote.source);
          const height = page.voices ? 120 : (source || page.speaker ? 100 : 128);
          const { size, lines, accents } = quoteLayout(page, 1712, height);
          const top = page.voices ? 32 : 40;
          const baseline = top + (height - lines.length * (size + 4)) / 2 + size * 0.85;
          let onset = 0;
          lines.forEach((line, i) => {
            if (i === page.replyFrom && i > 0) onset += 1;
            const reply = i >= page.replyFrom;
            const rate = i === 0 ? (page.firstLineRate ?? 28) : 28;
            if (page.voices) {
              const { cues, color } = page.voices[i];
              const next = cues.findIndex(tick => tick > age * 100);
              if (next >= 0) nextPaint = Math.min(nextPaint, now + (cues[next] / 100 - age) * 1000);
              const visible = next < 0 ? line : line.slice(0, next);
              text(visible, 104, baseline + i * (size + 4), size, colors[color]);
            } else if (page.coptic || page.chinese) {
              const progress = Math.max(0, Math.min(1, (age - 3 - i * 1.15) / 0.8));
              if (progress === 0) nextPaint = Math.min(nextPaint, now + (3 + i * 1.15 - age) * 1000);
              else if (progress < 1) nextPaint = 0;
              const y = baseline + i * (size + 4);
              ctx.save();
              if (progress < 1) {
                ctx.font = size + (page.chinese ? 'px "Noto Sans CJK SC", sans-serif' : 'px "Noto Sans Coptic", sans-serif');
                ctx.fillStyle = colors.white;
                ctx.globalAlpha = 1 - progress;
                ctx.fillText((page.coptic ?? page.chinese)[i], 104, y, 1712);
              }
              if (progress > 0) {
                ctx.globalAlpha = progress;
                text(line, 104, y, size, colors.gameReply);
              }
              if (progress > 0 && progress < 1) {
                ctx.fillRect(104 + progress * ctx.measureText(line).width, y + 3, 12, 2);
              }
              ctx.restore();
            } else if (age >= onset) {
              const visible = line.slice(0, Math.floor((age - onset) * rate));
              if (visible.length < line.length) nextPaint = 0;
              const y = baseline + i * (size + 4);
              const baseColor = colors[page.replyColor] ?? (reply ? colors.gameReply : style.body);
              quoteLine(visible, 104, y, size, baseColor, accents[i]);
            } else {
              nextPaint = Math.min(nextPaint, now + (onset - age) * 1000);
            }
            onset += line.length / rate;
          });
          const creditY = page.voices ? 175 : 165;
          if (source) quoteCredit(page.source == null ? quote.author : null, page.source ?? quote.source,
            104, creditY, page.speaker ? 1250 : 1650, style);
          if (page.speaker) {
            ctx.save();
            ctx.textAlign = 'right';
            text(page.speaker, 1832, creditY + 1, 23, colors[page.replyColor]);
            ctx.restore();
          }
        }
      } else if (lyric) {
        const next = drawTimedLyric(ctx, lyric.layout, elapsed, reducedMotion.matches, visit, lyricShape, colors, text, quoteLine);
        nextPaint = next === 0 ? 0 : Math.min(nextPaint, started + next * 1000);
        quoteCredit(quote.author, quote.source, 100, LYRIC_CREDIT_Y, 1650, style);
      } else {
        const x = quote.lyric ? 100 : 158;
        const top = quote.lyric ? 32 : 40;
        const height = quote.lyric ? 122 : 100;
        if (!quote.lyric) text('“', 104, 96, 46, style.accent);
        const { size, lines, rows, accents } = quoteLayout(quote, 1822 - x, height);
        const pages = Math.ceil(lines.length / rows);
        const pageAge = elapsed / (duration / pages);
        const page = Math.floor(pageAge);
        const visible = lines.slice(page * rows, (page + 1) * rows);
        let typingTime = (pageAge - page) * duration / pages;
        // Leave at least half of each page for reading the completed text.
        const pageLength = visible.join('').length;
        const rate = Math.max(25, 2 * pageLength * pages / duration);
        if (quote.commaPause) {
          const pageText = visible.join('');
          for (let i = 0; i < pageText.length; i++) {
            const arrival = (i + 1) / rate;
            if (arrival > typingTime) break;
            if (pageText[i] === ',') typingTime = Math.max(arrival, typingTime - quote.commaPause);
          }
        }
        let count = reducedMotion.matches ? pageLength : Math.floor(typingTime * rate);
        if (count < visible.reduce((total, line) => total + line.length, 0)) nextPaint = 0;
        nextPaint = Math.min(nextPaint, started + (page + 1) * duration / pages * 1000);
        visible.forEach((line, i) => {
          quoteLine(line.slice(0, Math.max(0, count)), x, top + (height - visible.length * (size + 4)) / 2 + size * 0.85 + i * (size + 4), size, style.body, accents[page * rows + i]);
          count -= line.length;
        });
        quoteCredit(quote.author, quote.source, x, 175, quotePreview ? 1460 : 1650, style);
      }
      haloText = false;
    }
    ctx.restore();
    if (entry) {
      const age = now - entry.start;
      if (reducedMotion.matches || age >= transitionMs) {
        panelClip(0);
        entry = null;
      } else {
        panelClip(1 - age / transitionMs, entry.kind);
        nextPaint = Math.min(nextPaint, now + transitionMs / 8);
      }
    }
    requestDraw(nextPaint);
  }
  requestDraw();
  return {
    updateActivity(data){
      if(activityFeed.update(data)&&(isConsoleSkin(sceneOptions.skin)||sceneOptions.skin==='cockpit-classic')&&art?.isConnected&&!suspended&&!active)updateSystemState(undefined,!manualActivity&&Boolean(data.event));
    },
    resetActivity(){activityFeed.reset();},
    updateRadarStats(data, received = false) {
      const safe = triplet => Array.from({length:3},(_,i)=>Number.isSafeInteger(triplet?.[i])&&triplet[i]>0?triplet[i]:0);
      radarStats = data ? Object.fromEntries(['subs','follows','bits','viewers'].map(key=>[key,safe(data[key])])) : null;
      if(sceneOptions.skin==='cockpit'&&art?.isConnected&&!suspended){
        radarPulsePending ||= received;
        if(consoleVisible())updateSystemState();
      }
    },
    updateTelemetry(data){
      if(data===null){manualTelemetry=null;monitorInterest();return true;}
      const next=normalizeConsoleTelemetry(data);if(!next)return false;
      manualTelemetry=next;systemMonitor.setActive(false);
      if(lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();return true;
    },
    pushTwitchEvent(event){
      if(event===null){manualActivity=null;}else{
        const feed=manualActivity||localConsoleActivity();if(!feed.push(event))return false;manualActivity=feed;
      }
      if((isConsoleSkin(sceneOptions.skin)||sceneOptions.skin==='cockpit-classic')&&art?.isConnected&&!suspended&&!active)updateSystemState(undefined,event!==null);return true;
    },
    observeChat(message){radarContacts.chat(message);},
    observeContact: observeRadarContact,
    updateGiftRecipient({id, contact, recipients}) {
      if (typeof id !== 'string') return;
      const list = Array.isArray(recipients) ? recipients : contact?.role === 'subscriber' ? [contact] : [];
      const seen = new Set(), roster = [];
      for (const recipient of list.slice(0, 256)) {
        if (typeof recipient?.id !== 'string' || seen.has(recipient.id)) continue;
        seen.add(recipient.id);
        roster.push({id: recipient.id, role: 'subscriber',
          name: typeof recipient.name === 'string' ? recipient.name.slice(0, 128) : undefined,
          color: recipient.color});
      }
      if (!roster.length) return;
      if (giftRecipients.size >= 32) giftRecipients.delete(giftRecipients.keys().next().value);
      giftRecipients.set(id, roster);
    },
    removeContact(id){
      const key=radarContacts.remove(id);
      if(heldContacts&&key!==undefined)heldContacts.items=heldContacts.items.filter(item=>item.key!==key);
      if(lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();
    },
    clearContacts(){radarContacts.clear();if(heldContacts)heldContacts.items=[];if(lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();},
    setVisible,
    setRealtime,
    promoFrame,
    showAlert,
    updateTheme,
    updateGoals,
    resetGoals() { goals = null; if (currentMode !== 'background') requestDraw(); },
    updateSpectrumGrid(metrics) {
      const next = spectrumGrid(metrics);
      if (!next || backgroundGrid && next.count === backgroundGrid.count
        && Math.abs(next.left - backgroundGrid.left) < 0.001 && Math.abs(next.pitch - backgroundGrid.pitch) < 0.001
        && next.rowPitch === backgroundGrid.rowPitch && next.dotFont === backgroundGrid.dotFont) return;
      backgroundGrid = next;
      if (currentMode === 'spectrum') { spectrumStarted = panelTime(); requestDraw(); }
    },
    updateNowPlaying(data) {
      if (JSON.stringify(data) === JSON.stringify(nowPlaying)) return;
      const changed = spectrumTrackKey(data) !== spectrumTrackKey(nowPlaying);
      nowPlaying = data;
      consoleMedia({track:nowPlaying});
      if (currentMode === 'spectrum') {
        scrollStarted = panelTime();
        if (changed) spectrumStarted = panelTime();
        requestDraw();
      }
    },
    updateInfo(data) {
      if (data.title !== info.title || data.category !== info.category || JSON.stringify(data.tags) !== JSON.stringify(info.tags)) scrollStarted = panelTime();
      info = data;
      infoReceived = performance.now();
      if(lastScene?.meta.telemetry&&art?.isConnected&&!suspended&&!active)updateSystemState();
      if (currentMode !== 'background') requestDraw();
    },
    updateAudio(data) {
      if (!Array.isArray(data?.bands)) return;
      // Keep the filter warm without repainting unrelated static panel modes.
      if (currentMode !== 'spectrum') advanceAudio(performance.now());
      lastAudio = performance.now();
      for (let i = 0; i < 48; i++) {
        const value = Number(data.bands[i]);
        bands[i] = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
      }
      if(!reducedMotion.matches)consoleMedia({bands:Array.from(bands)});
    },
    destroy() { hideArt(); floatingSpectrum.destroy(); sound.destroy(); stopped = true; reducedMotion.removeEventListener('change', motionChanged); clearTimeout(timer); cancelAnimationFrame(frame); },
  };
}
