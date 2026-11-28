import { graphemes } from './console-graphics.js';
import { RADAR_SPEED } from './magi-radar-motion.js';

export const MAGI_PALETTE = {
  bg: '#06090e', ink: '#00e5ff', secondary: '#71acef', accent: '#ff1744',
  grid: '#004466', white: '#d4fbff', edge: '#006582', chassis: '#121517',
  warm: '#ffb86c', aux: '#8ca6ff', hotDim: '#9b1232',
  speedColors: ['#d4fbff', '#ffb86c', '#71acef'],
  speedNeedle: '#79d08a',
  speedIdle: '#ff1744',
  radarMarks: {sub: '#bd9afe', follow: '#ff8293', viewer: '#ffa18c', mod: '#ffad57', bits: '#f6dd73'},
};

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const chain = (length, point) => Array.from({length}, (_, i) => point(i));
const percent = value => Number.isFinite(value) ? Math.round(value) + '%' : '—';
const tempLabel = value => Number.isFinite(value) ? Math.round(value) + '°C' : '—';

const hexColor = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
function mix(a, b, fraction) {
  const target = rgb(b);
  return '#' + rgb(a).map((channel, i) =>
    Math.round((channel + (target[i] - channel) * fraction) * 255).toString(16).padStart(2, '0'),
  ).join('');
}
function luminance(hex) {
  const [r, g, b] = rgb(hex).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
function contrast(a, b) {
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

export function magiTheme(theme) {
  if (!theme) return MAGI_PALETTE;
  const ansi = theme.palette || {}, defaults = MAGI_PALETTE;
  const bg = hexColor(theme.ink, defaults.bg), light = luminance(bg);
  const extreme = contrast(light, 1) > contrast(light, 0) ? '#ffffff' : '#000000';
  function readable(color, floor = 4.5) {
    if (contrast(light, luminance(color)) >= floor) return color;
    for (const fraction of [.2, .4, .6, .8, 1]) {
      const candidate = mix(color, extreme, fraction);
      if (contrast(light, luminance(candidate)) >= floor) return candidate;
    }
    return extreme;
  }
  const fg = hexColor(theme.teal, defaults.white);
  const ink = readable(hexColor(ansi.cyan, fg));
  const white = readable(fg), secondary = readable(hexColor(theme.white, fg));
  const warm = [theme.amber, ansi.yellow, ansi.magenta, ansi['ansi-13'], fg]
    .filter(color => hexColor(color, null))
    .map(color => readable(color))
    .find(color => color.toLowerCase() !== ink.toLowerCase())
    ?? readable(mix(ink, bg, .24));
  const aux = readable(hexColor(ansi.green, hexColor(ansi.blue, ink)));
  const accent = readable(hexColor(ansi.red, warm));
  const speedColors = [
    white,
    readable(hexColor(ansi['ansi-6'], warm)),
    readable(hexColor(ansi.blue, hexColor(ansi['ansi-4'], accent))),
  ];
  return {
    bg, ink, white, secondary, warm, aux, accent,
    speedColors, speedNeedle: readable(hexColor(ansi['ansi-2'], aux)), speedIdle: readable(hexColor(ansi['ansi-1'], accent)),
    grid: mix(bg, ink, .29),
    edge: mix(bg, hexColor(theme.border, ink), .66),
    chassis: mix(bg, hexColor(theme.surface, bg), .52),
    hotDim: mix(bg, accent, .52),
    radarMarks: {
      sub: readable(hexColor(ansi['ansi-5'], secondary)),
      follow: readable(hexColor(ansi['ansi-1'], accent)),
      viewer: readable(hexColor(ansi['ansi-11'], warm)),
      mod: readable(hexColor(theme.amber, warm)),
      bits: readable(hexColor(ansi['ansi-14'], hexColor(ansi.yellow, warm))),
    },
  };
}

export function magiSurface(ctx, width, height) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width, height);
  const canvas = ctx.canvas?.ownerDocument?.createElement('canvas');
  return canvas && Object.assign(canvas, {width, height});
}

const patterns = new WeakMap();
function honeycomb(ctx, color) {
  const cached = patterns.get(ctx);
  if (cached?.color === color) return cached.pattern;
  const tile = magiSurface(ctx, 54, 46);
  if (!tile) return null;
  const p = tile.getContext('2d');
  p.strokeStyle = color;
  p.globalAlpha = .22;
  for (let row = -1; row <= 2; row++) {
    for (let col = -1; col <= 2; col++) {
      const x = col * 27 + (row % 2 ? 13 : 0), y = row * 23;
      p.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = i * TAU / 6;
        p.lineTo(x + 15 * Math.cos(a), y + 15 * Math.sin(a));
      }
      p.stroke();
    }
  }
  const pattern = ctx.createPattern(tile, 'repeat');
  patterns.set(ctx, {color, pattern});
  return pattern;
}

const textMetrics = new WeakMap();
function measure(p, value, size, bold, maxWidth = Infinity) {
  let cache = textMetrics.get(p);
  if (!cache) textMetrics.set(p, cache = new Map());
  const key = JSON.stringify([value, size, bold, maxWidth]);
  const cached = cache.get(key);
  if (cached) return cached;
  p.font = `${bold ? 700 : 400} ${size}px monospace`;
  const width = p.measureText(value).width;
  let text = value;
  if (width > maxWidth) {
    const chars = graphemes(value);
    let low = 0, high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (p.measureText(chars.slice(0, mid).join('') + '…').width <= maxWidth) low = mid;
      else high = mid - 1;
    }
    text = chars.slice(0, low).join('') + '…';
  }
  const result = {text, width};
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}

export function magiInstrument(p, w, h, colors = MAGI_PALETTE) {
  const {bg, ink, secondary, accent, grid, white, warm, aux} = colors;

  function rect(x, y, w, h, color) {
    p.fillStyle = color;
    p.fillRect(x, y, w, h);
  }

  function path(points, color, width = 1, fill = false) {
    if (!points.length) return;
    p.beginPath();
    p.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) p.lineTo(...points[i]);
    if (fill) {
      p.closePath();
      p.fillStyle = color;
      p.fill();
    } else {
      p.strokeStyle = color;
      p.lineWidth = width;
      p.stroke();
    }
  }

  function circle(x, y, radius, color, fill = false) {
    p.beginPath();
    p.arc(x, y, radius, 0, TAU);
    if (fill) {
      p.fillStyle = color;
      p.fill();
    } else {
      p.strokeStyle = color;
      p.lineWidth = 1;
      p.stroke();
    }
  }

  function label(value, x, y, size = 14, color = white, bold = false, align = 'left', maxWidth) {
    p.font = `${bold ? 700 : 400} ${size}px monospace`;
    p.fillStyle = color;
    p.textAlign = align;
    if (maxWidth) p.fillText(String(value), x, y, maxWidth);
    else p.fillText(String(value), x, y);
  }

  function bar(x, y, width, height, ratio, count) {
    const step = width / count;
    for (let i = 0; i < count; i++) rect(x + i * step, y, step - 2, height, i < count * ratio ? ink : grid);
  }

  function clip(x, y, width, height, draw) {
    p.save();
    p.beginPath();
    p.rect(x, y, width, height);
    p.clip();
    draw();
    p.restore();
  }

  function glow(color, blur, draw) {
    p.save();
    p.shadowColor = color;
    p.shadowBlur = blur;
    draw();
    p.restore();
  }

  function background() {
    rect(0, 0, w, h, bg);
    const pattern = honeycomb(p, grid);
    if (pattern) rect(0, 0, w, h, pattern);
  }

  return {p, w, h, ...colors, rect, path, circle, label, bar, clip, glow, background};
}

export function magiPower(d, data) {
  const {w, h, ink, white, warm, secondary, grid, path, label, rect} = d;
  const {batteryPct, powerWatts, powerState} = data;
  const flow = Number.isFinite(powerWatts) ? `${powerWatts > 0 ? '+' : ''}${powerWatts.toFixed(1)} W` : '— W';
  label('BATTERY', 10, 21, 15, secondary, true);
  label(powerState, w - 10, 21, 15, ink, true, 'right');
  label(percent(batteryPct), 10, 72, 44, ink, true);
  label(flow, w - 10, 71, 30, powerWatts < 0 ? warm : white, true, 'right', w - 128);
  const cellRadius = h < 205 ? 10 : 12;
  const corners = chain(6, i => [
    Math.cos(i * TAU / 6) * cellRadius, Math.sin(i * TAU / 6) * cellRadius,
  ]);
  for (let i = 0; i < 20; i++) {
    const x = 22 + (i % 10) * (w - 46) / 9, y = 92 + Math.floor(i / 10) * (cellRadius * 1.76);
    const lit = i < batteryPct / 5;
    path([...corners, corners[0]].map(([dx, dy]) => [x + dx, y + dy]), lit ? ink : grid, 1, lit);
  }

  // A centered scale keeps charge and drain visible without repeating the wattage.
  const x = 12, width = w - 24, mid = w / 2, y = h - 46;
  rect(x, y, width, 13, grid);
  const flowWidth = Number.isFinite(powerWatts) ? clamp(powerWatts / 60, -1, 1) * width / 2 : 0;
  if (flowWidth) rect(mid + Math.min(0, flowWidth), y, Math.abs(flowWidth), 13, flowWidth < 0 ? warm : ink);
  rect(mid - .5, y - 4, 1, 20, white);
  label('−60', x, h - 15, 14, secondary);
  label('0', mid, h - 15, 14, secondary, false, 'center');
  label('+60 W', w - x, h - 15, 14, secondary, false, 'right');
}

// Switch on the scene's visible clock, falling back to whichever sensor is present.
function magiTemperature(d, {gpuTemp, cpuTemp, hot}, t) {
  const {w, ink, warm, accent, grid, path, label, rect} = d;
  const gpu = Number.isFinite(gpuTemp), cpu = Number.isFinite(cpuTemp);
  const showCpu = cpu && (!gpu || Math.floor(t / 6) % 2 === 1);
  const temp = showCpu ? cpuTemp : gpuTemp;
  const color = showCpu ? warm : ink;
  const left = 10, right = w - 10, base = 81;
  rect(left, 44, right - left, 1, grid);
  label(showCpu ? 'CPU TEMP' : 'GPU TEMP', left, 65, 16, color, true);
  label(tempLabel(temp), right, 67, 26, color, true, 'right');
  if (hot) label('THERMAL LIMIT', w / 2, 65, 13, accent, true, 'center');
  rect(left, base, right - left, 1, grid);
  if (Number.isFinite(temp)) {
    const x = left + 7 + clamp((temp - 40) / 60, 0, 1) * (right - left - 14);
    path([[left, base], [x - 6, base], [x, base - 10], [x + 6, base], [right, base]], color, 2);
  }
  [40, 60, 80, 100].forEach((degrees, i, ticks) => {
    const x = left + (right - left) * (degrees - 40) / 60;
    rect(x, base + 3, 1, 3, color);
    label(degrees + '°', x, 99, 12, color, false, i === 0 ? 'left' : i === ticks.length - 1 ? 'right' : 'center');
  });
}

export function magiCompute(d, data, t) {
  const {w, h, bg, ink, white, warm, secondary, rect, label, path} = d;
  data.gpus.forEach(({name, load, status}, i) => {
    const x = 10 + i * w / 2, width = w / 2 - 20, color = i ? warm : ink;
    label(name, x, 21, 16, color, true, 'left', width - 67);
    label(status || percent(load), x + width, 21, status ? 14 : 21, white, true, 'right');
    const filled = Number.isFinite(load) ? Math.floor(clamp(load, 0, 100) / 10) : 0;
    const step = width / 10, size = Math.min(11, step - 3);
    const outline = mix(bg, color, .55);
    for (let square = 0; square < 10; square++) {
      const xCell = x + square * step;
      if (square < filled) rect(xCell, 27, size, size, color);
      else {
        d.p.strokeStyle = outline;
        d.p.lineWidth = 1;
        d.p.strokeRect(xCell + .5, 27.5, size - 1, size - 1);
      }
    }
  });
  magiTemperature(d, data, t);
  label('CPU ' + percent(data.cpuLoad), 10, 125, 26, white, true);
  const threads = data.threads;
  if (threads.length) label(threads.length + ' THREADS', w - 10, 123, 15, secondary, false, 'right');

  const top = 132, bottom = h - 9, depth = 5, chartHeight = bottom - top;
  data.gpus.forEach(({load}, i) => {
    if (!Number.isFinite(load)) return;
    path(chain(65, p => {
      const a = p * TAU / 64;
      return [66 + Math.sin(a * (i + 2) + t * .5) * 48,
        (top + bottom) / 2 + Math.sin(a * (i + 1)) * (.25 + load / 135) * chartHeight * .46];
    }), i ? warm : ink);
  });

  // Plot actual logical threads. Break a trace wherever no sample is available.
  const mesh = chain(depth, row => threads.map((value, i) => [
    136 + i * (w - 177) / Math.max(1, threads.length - 1) + row * 8,
    bottom - row * 9 - (Number.isFinite(value) ? value / 100 : 0) * Math.max(4, chartHeight - 38),
  ]));
  for (const row of mesh) {
    let run = [];
    row.forEach((point, i) => {
      if (Number.isFinite(threads[i])) run.push(point);
      else { path(run, ink); run = []; }
    });
    path(run, ink);
  }
  threads.forEach((value, i) => {
    if (Number.isFinite(value)) path(mesh.map(row => row[i]), secondary);
  });
}

function speedDot(d, x, y, color, strength = 1) {
  y = Math.max(4, y);
  d.circle(x, y, 7 + 4 * (strength - 1), mix(d.bg, color, .20 * strength), true);
  d.circle(x, y, 4.5 + 2 * (strength - 1), mix(d.bg, color, .50 * strength), true);
  d.circle(x, y, 2.6, color, true);
}

function movingSpeedTrail(d, head, left, top, color) {
  const length = 66;
  const start = Math.max(left, head - length);
  for (let i = 1; i <= 12; i++) {
    const x0 = start + (head - start) * (i - 1) / 12;
    const x1 = start + (head - start) * i / 12;
    const level = 1 - (head - (x0 + x1) / 2) / length;
    const segment = [[x0, top(x0)], [x1, top(x1)]];
    const opacity = Math.round(180 * level).toString(16).padStart(2, '0');
    const halo = Math.round(53 * level).toString(16).padStart(2, '0');
    d.path(segment, color + halo, 5);
    d.path(segment, color + opacity, 1.5);
  }
}

function idleSpeedSweep(d, age, left, right, bottom, top, count, step) {
  const travel = 1.65, trail = .39, pause = .72;
  const elapsed = age % (travel + trail + pause);
  if (elapsed >= travel + trail) return;
  const {bg, speedIdle: color, path} = d;
  const width = right - left;
  const tailLength = width * trail / travel;
  const head = left + width * elapsed / travel;
  const start = Math.max(left, head - tailLength), end = Math.min(head, right);
  for (let i = 0; i < count; i++) {
    const x = Math.round(left + i * step);
    for (const side of [x, Math.round(left + (i + 1) * step) - 3]) {
      const approach = 1 - (side - head) / 31;
      if (approach <= 0 || approach >= 1) continue;
      const y = bottom + (top(side) - bottom) * approach;
      path([[side, Math.min(bottom, y + 9)], [side, y]], mix(bg, color, .25 + .45 * approach));
    }
  }
  for (let i = 1; i <= 12; i++) {
    const x0 = start + (end - start) * (i - 1) / 12, x1 = start + (end - start) * i / 12;
    const level = 1 - (head - (x0 + x1) / 2) / tailLength;
    path([[x0, top(x0)], [x1, top(x1)]], mix(bg, color, .78 * level), 2);
  }
  if (head <= right) speedDot(d, head, top(head), color);
}

export function magiVehicleSpeed(d, reading, shownFill = reading.fill, idleAge = null, peakAge = null) {
  const {w, h, bg, secondary, speedColors: colors, speedNeedle, path, label, glow} = d;
  const count = 24;
  const progress = shownFill * count;
  const lit = Math.floor(progress);
  const left = 13, right = w - 13;
  const step = (right - left) / count;
  const fills = colors.map(color => mix(bg, color, .68));
  const needleFill = mix(bg, speedNeedle, .85);
  const band = index => index === count - 1 ? 2 : index >= 18 ? 1 : 0;
  const bottom = h - 13;
  const top = x => {
    const phase = clamp(((x - left) / (right - left) - .35) / .57, 0, 1);
    return bottom - 7 - (bottom - 9) * phase * phase * (3 - 2 * phase);
  };

  if (reading.atLimit) glow(colors[2] + 'b3', 9,
    () => label('TOTALLY NOT OVER', left, 31, 17, colors[2], true));
  label(reading.limit ?? '—', 187, 31, 21, secondary, true);

  const speedColor = colors[band(Math.floor(reading.fill * count) - 1)];
  const speedText = String(reading.speed);
  label(speedText, left - 3, h - 56, 112, speedColor, true, 'left', 145);
  label(reading.unit, left, h - 29, 21, speedColor, true);
  if (idleAge !== null) {
    idleSpeedSweep(d, idleAge, left, right, bottom, top, count, step);
    return;
  }

  let previousTip, dot;
  const last = Math.ceil(progress) - 1;
  for (let i = 0; i <= last; i++) {
    const x = Math.round(left + i * step), end = Math.round(left + (i + 1) * step) - 3;
    const startTop = top(x), endTop = top(end);
    const tier = band(i);
    const fraction = clamp(progress - i, 0, 1);
    const needle = i === lit - 1;
    const startTip = [x, bottom - (bottom - startTop) * fraction];
    const endTip = [end, bottom - (bottom - endTop) * fraction];
    path([startTip, endTip, [end, bottom], [x, bottom]], needle ? needleFill : fills[tier], 1, true);
    path([startTip, endTip], needle ? speedNeedle : colors[tier], 2);
    if (fraction === 1) {
      if (previousTip) path([previousTip, startTip], mix(bg, colors[tier], .58));
      previousTip = endTip;
    }
    if (needle) dot = [(x + end) / 2, (startTip[1] + endTip[1]) / 2, colors[tier]];
  }
  if (dot) {
    const [x, y, color] = dot;
    movingSpeedTrail(d, x, left, top, color);
    const strength = lit === count ? 1.55 + (peakAge === null ? 0 : .4 * Math.max(0, 1 - peakAge / .35)) : 1;
    speedDot(d, x, y, color, strength);
  }
}

export function magiMemory(d, data, t) {
  const {w, h, white, ink, secondary, grid, accent, aux, warm, bg, rect, label, path, circle} = d;
  const {ramUsed, ramTotal, storagePct, netPing} = data;
  const ram = Number.isFinite(ramUsed) && ramTotal > 0 ? clamp(ramUsed / ramTotal, 0, 1) : 0;
  const bottom = h - 99, width = w / 2 - 25;
  for (const [i, fraction] of [ram, clamp(storagePct / 100, 0, 1)].entries()) {
    const x = 12 + i * w / 2, tank = x + 2, color = i ? aux : ink;
    const labelText = i ? 'STORAGE' : ramTotal > 0 ? 'RAM / ' + Number(ramTotal.toFixed(1)) + 'G' : 'RAM';
    label(labelText, x, 24, 17, white, true, 'left', width);
    path([[tank, 35], [tank, bottom], [tank + width, bottom], [tank + width, 35]], secondary, 2);
    const level = (bottom - 37) * fraction;
    if (level > 0) {
      rect(tank + 2, bottom - level, width - 4, level, mix(bg, color, .24));
      rect(tank + 2, bottom - level, width - 4, 2, color);
    }
    for (let j = 0; j <= 5; j++) rect(tank + 1, 38 + j * (bottom - 40) / 5, 12, 1, secondary);
    const value = i ? percent(storagePct) : Number.isFinite(ramUsed) ? ramUsed.toFixed(1) + (data.ramUnit || ' GB') : '—';
    label(value, x, h - 65, 30, white, true, 'left', width + 4);
  }

  rect(10, h - 53, w - 20, 1, grid);
  const ping = Number.isFinite(netPing) ? String(Math.round(netPing)).padStart(3, '0') : data.netStatus || '—';
  label(ping + (Number.isFinite(netPing) ? ' ms' : ''), w / 2, h - 22, 27, netPing >= 100 ? accent : white, true, 'center');
  const left = 69, right = w - 56, y = h - 12;
  label('LOCAL', 12, h - 8, 14, secondary, true);
  label('NET', w - 12, h - 8, 14, secondary, true, 'right');
  path([[left, y], [right, y]], secondary);
  circle(left, y, 4, warm);
  circle(right, y, 4, warm);
  if (Number.isFinite(netPing)) circle(left + (right - left) * (netPing >= 100 ? .5 : (t * .7) % 1), y, 4, netPing >= 100 ? accent : warm, true);
}

function tapeTransport(d, y, phase) {
  const {bg, grid, white, ink, secondary, warm, rect, path, circle} = d;
  const top = y - 39, bottom = y + 39;
  path([[13, top], [163, top], [163, bottom - 9], [154, bottom],
    [22, bottom], [13, bottom - 9]], grid, 1, true);
  path([[13, top], [163, top], [163, bottom - 9], [154, bottom],
    [22, bottom], [13, bottom - 9], [13, top]], secondary);
  rect(23, y - 23, 130, 46, bg);
  path([[46, y - 20], [130, y - 20], [130, y + 20], [46, y + 20]], warm);
  for (const [i, x] of [46, 130].entries()) {
    circle(x, y, 21, secondary, true);
    circle(x, y, 17, grid, true);
    for (let spoke = 0; spoke < 6; spoke++) {
      const a = phase * (i ? 1.18 : .84) + spoke * TAU / 6;
      path([[x + Math.cos(a) * 8, y + Math.sin(a) * 8],
        [x + Math.cos(a) * 15, y + Math.sin(a) * 15]], white, 2);
    }
    circle(x, y, 5, ink, true);
  }
}

export function magiAudio(d, data, t) {
  const {w, h, ink, secondary, white, accent, warm, grid, bg, rect, label, path, circle, p, clip} = d;
  const {artist, title, playing, spectrum, phase, trackTime, idleMix, uptime, clock, flash} = data;
  label(playing ? '▶' : 'Ⅱ', 12, 28, 21, ink, true);
  label(measure(p, artist, 21, true, w - 53).text, 43, 29, 21, secondary, true, 'left', w - 53);
  const track = title || 'NO TRACK';
  const measured = measure(p, track, 30, true, data.reduced ? w - 24 : Infinity);
  const overflow = Math.max(0, measured.width - (w - 24));
  clip(12, 36, w - 24, 33, () => {
    const offset = overflow && !data.reduced ? clamp((trackTime * 37) % (overflow + 140) - 56, 0, overflow) : 0;
    label(measured.text, 12 - offset, 61, 30, white, true);
  });

  const top = 76, y = (h + top) / 2, r = Math.min(70, (h - top - 16) / 2), x = 88;
  if (data.transport === 'tape') tapeTransport(d, y, phase);
  else {
    rect(x - r - 7, y - r - 6, 2 * r + 14, 2 * r + 12, grid);
    rect(x - r - 4, y - r - 3, 2 * r + 8, 2 * r + 6, bg);
    circle(x, y, r, secondary, true);
    circle(x, y, r - 6, grid, true);
    for (let i = 0; i < 5; i++) {
      const a = phase + i * TAU / 5;
      path([[x + Math.cos(a) * 21, y + Math.sin(a) * 21],
        [x + Math.cos(a + .4) * (r - 8), y + Math.sin(a + .4) * (r - 8)]], i % 2 ? secondary : ink, 3);
    }
    circle(x, y, 17, bg, true);
    circle(x, y, 9, white);
  }
  const left = 175, base = h - 15, step = (w - left - 10) / spectrum.length;
  spectrum.forEach((value, i) => {
    const x = left + i * step, y = base - (playing ? value : 0) * (base - top);
    rect(x, y, 3, base - y + 1, data.transport === 'tape' ? warm : ink);
    rect(x - 2, y, 7, 2, white);
  });

  if (idleMix > 0) {
    p.save();
    p.globalAlpha = idleMix;
    rect(0, top, w, h - top, bg);
    for (let i = -4; i <= 4; i++) path([[w / 2 + i * 13, 115], [w / 2 + i * 66, h]], grid);
    for (let i = 0; i < 5; i++) rect(0, 115 + ((i + t * .25) % 5) ** 2 * 4, w, 1, grid);
    label('STREAM UPTIME', 12, 102, 16, secondary, true);
    label(uptime, 12, 139, 32, white, true);
    label(clock, w - 12, h - 12, 23, ink, true, 'right');
    p.restore();
  }
  if (flash) {
    rect(0, 0, w, h, bg);
    for (let i = 0; i < 8; i++) rect((i * 37 + Math.floor(t * 12) * 17) % w, 12 + i * 24, 32 + i * 3, 2, grid);
    rect(10, 31, w - 20, 4, accent);
    label('INCOMING TRANSMISSION', 14, 79, 23, white, true);
    label('// ' + flash.type, 14, 136, 42, ink, true);
    label(measure(p, flash.user, 19, false, w - 28).text, 15, 173, 19, secondary);
  }
}

export function magiRadarBounds(h, w) {
  const side = Math.min(h, Math.floor(w / 2));
  return {left: w - side, top: (h - side) / 2, side, radius: side / 2};
}

// Filled counterparts of ✰, ◇, ⧍ and ⎔. The cheer additions are painted
// separately so the role color remains visible throughout the glyph.
const RADAR_SHAPES = {
  sub: Array.from({length:10},(_,i)=>{
    const angle=i*TAU/10-Math.PI/2, radius=i%2?3:7;
    return [Math.cos(angle)*radius,Math.sin(angle)*radius];
  }),
  follow: [[0,-7],[6.2,0],[0,7],[-6.2,0]],
  viewer: [[0,-6.8],[6.7,5.7],[-6.7,5.7]],
  mod: Array.from({length:6},(_,i)=>{
    const angle=i*TAU/6;
    return [Math.cos(angle)*6.9,Math.sin(angle)*6.9];
  }),
};

export function radarMark(d, role, x, y, size, cheering = false) {
  const {p, radarMarks, path, circle, label} = d;
  if (role === 'bits') {
    label('✧', x, y + 4, 11, radarMarks.bits, true, 'center');
    return;
  }
  p.save();
  p.translate(x,y);
  p.scale(size/7,size/7);
  path(RADAR_SHAPES[role] ?? RADAR_SHAPES.viewer, radarMarks[role] ?? radarMarks.viewer, 1, true);
  if (cheering) {
    p.globalAlpha *= Number(cheering);
    const yellow = radarMarks.bits;
    switch(role) {
      case 'sub':    // ✪, a separate ring outside the star tips
        circle(0,0,9.2,yellow);
        break;
      case 'viewer': // ⎊, the enclosing circle is the added detail
        circle(0,0,9.6,yellow);
        break;
      case 'mod':    // ⏣, an inset ring inside the filled hexagon
        circle(0,0,3.4,yellow);
        break;
      default:       // ◈, a small inset diamond in the same filled silhouette
        path([[0,-3.2],[2.8,0],[0,3.2],[-2.8,0]],yellow,1,true);
    }
  }
  p.restore();
}
const dial = new WeakMap();
function radarGrid(d, scope) {
  const {p, grid, edge, secondary} = d, {side, radius} = scope;
  const cached = dial.get(p);
  const key = [side, grid, edge, secondary].join('|');
  if (cached?.key === key) return cached.surface;
  const surface = magiSurface(p, Math.ceil(side), Math.ceil(side));
  if (!surface) return null;
  const face = surface.getContext('2d'), center = radius;
  face.strokeStyle = grid;
  face.beginPath();
  for (const ratio of [.25, .5, .75, 1, 1.17, 1.37]) {
    face.moveTo(center + radius * ratio, center);
    face.arc(center, center, radius * ratio, 0, TAU);
  }
  face.moveTo(0, center);
  face.lineTo(side, center);
  face.moveTo(center, 0);
  face.lineTo(center, side);
  face.stroke();
  face.strokeStyle = edge;
  face.strokeRect(.5, .5, side - 1, side - 1);
  face.strokeStyle = secondary;
  face.globalAlpha = .55;
  face.beginPath();
  for (let i = 0; i < 32; i++) {
    const angle = i * TAU / 32, x = Math.cos(angle), y = Math.sin(angle);
    const boundary = (radius - 1) / Math.max(Math.abs(x), Math.abs(y));
    const length = i % 4 ? 3 : 6;
    face.moveTo(center + x * (boundary - length), center + y * (boundary - length));
    face.lineTo(center + x * boundary, center + y * boundary);
  }
  face.stroke();
  dial.set(p, {key, surface});
  return surface;
}

function compactRadarNumber(value) {
  if (value < 1000) return String(value);
  for (const [threshold, suffix] of [[1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']]) {
    if (value >= threshold) {
      const units = value / threshold;
      return (units < 10 ? Number(units.toFixed(1)) : Math.floor(units)) + suffix;
    }
  }
  return '';
}

const CORNERS = [
  ['subs', 'sub', false, false], ['follows', 'follow', true, false],
  ['bits', 'bits', false, true], ['viewers', 'viewer', true, true],
];

function radarCorners(d, data, scope) {
  const {bg, secondary, white, rect, label, radarMarks} = d;
  for (const [key, role, right, bottom] of CORNERS) {
    const slots = data.stats?.[key] ?? [];
    if (!slots.some(value => value > 0)) continue;
    const x = scope.left + (right ? scope.side - 88 : 4);
    const y = scope.top + (bottom ? scope.side - 5 : 15);
    rect(x, y - 11, 84, 13, bg);
    radarMark(d, role, x + 6, y - 4, 4);
    for (let i = 0; i < 3; i++) {
      const at = x + 14 + i * 23;
      if (i) {
        rect(at - 1, y - 6, 1, 1, secondary);
        rect(at - 1, y - 3, 1, 1, secondary);
      }
      if (slots[i] > 0) {
        const changed = data.changed?.[key]?.[i];
        label(compactRadarNumber(slots[i]), at + 19, y, 11, changed ? white : radarMarks[role], true, 'right', 17);
        if (changed) rect(at + 3, y + 1, 16, 1, radarMarks.bits);
      }
    }
  }
}

const SPAWN_MARKS = ['·', '+', '✧'];
const MORPH_MARKS = ['+', '⊹', '✧'];

export const RADAR_ROLE_BEAT_MS = 420, RADAR_CHEER_FADE_MS = 250;
const PULSE_SPACING = 235;
const counterFormat = new Intl.NumberFormat('en-US');
const GIFT_ENTRY = 220, GIFT_TAIL = 4000;

export function giftTunnelPlan(count) {
  const steps = Math.min(count, 256);
  const step = clamp(4800 / steps, 70, 390);
  const finish = GIFT_ENTRY + steps * step;
  return {count, steps, step, finish, duration: finish + GIFT_TAIL};
}

export function giftTunnelProgress(plan, age, reduced) {
  if (reduced || age >= plan.finish) return {landed: plan.steps, fraction: 0, count: plan.count};
  const walk = clamp((age - GIFT_ENTRY) / plan.step, 0, plan.steps);
  const landed = Math.floor(walk);
  return {landed, fraction: walk - landed, count: Math.floor(landed * plan.count / plan.steps)};
}
export function radarPulsePlan(months) {
  const count = Number.isSafeInteger(months) && months > 0 ? months : 1;
  const group = Math.ceil(count / 12);
  const pulses = Math.ceil(count / group);
  return {count, group, pulses, duration: Math.max(2000, RADAR_ROLE_BEAT_MS + pulses * PULSE_SPACING + 380)};
}

function closeupCorner(d, delta, progress) {
  const corner = CORNERS.find(([key]) => key === delta?.corner);
  if (!corner || !Array.isArray(delta.before) || !Array.isArray(delta.after)) return;
  const {w, h, bg, edge, white, rect, label, radarMarks} = d;
  const [, role, right, bottom] = corner;
  const x = right ? w - 423 : 22, y = bottom ? h - 48 : 12;
  rect(x, y, 401, 36, bg);
  rect(x, y + (bottom ? 0 : 35), 401, 1, edge);
  radarMark(d, role, x + 16, y + 18, 7);
  for (let i = 0; i < 3; i++) {
    const after = delta.after[i], before = delta.before[i] ?? 0;
    const start = x + 34 + 121 * i;
    if (i) label(':', start - 5, y + 25, 21, d.secondary, true, 'center');
    if (!Number.isSafeInteger(after) || after <= 0) continue;
    const changed = Number.isSafeInteger(before) && after > before;
    const count = changed && progress < 1 ? before + Math.floor((after - before) * progress + 1e-8) : after;
    if (count > 0) label(counterFormat.format(count), start + 112, y + 27, 28,
      changed && progress > 0 ? white : radarMarks[role], true, 'right', 108);
    if (changed && progress > 0) rect(start + 7, y + 30, 105, 2, radarMarks.bits);
  }
}

function promotionName(d, value, x, y, size, width, color, align = 'center') {
  if (!value) return;
  const {p, white, label} = d;
  const {text} = measure(p, value, size, true, width);
  if (hexColor(color, null)) {
    p.save();
    p.lineWidth = 1.5;
    p.strokeStyle = white;
    p.font = `700 ${size}px monospace`;
    p.textAlign = align;
    p.strokeText(text, x, y);
    p.restore();
  }
  label(text, x, y, size, hexColor(color, white), true, align, width);
}

const TUNNEL_SIDES = Array.from({length: 8}, (_, i) => {
  const a = (i + .5) * TAU / 8;
  return [Math.cos(a), Math.sin(a)];
});

function tunnel(d, age, reduced) {
  const {p, w, h, bg, edge, ink, grid, rect} = d;
  const cx = w / 2, cy = 77;
  rect(0, 0, w, h, bg);
  p.strokeStyle = edge;
  p.lineWidth = 1;
  p.strokeRect(.5, .5, w - 1, h - 1);
  d.clip(1, 1, w - 2, h - 2, () => {
    p.strokeStyle = grid;
    p.beginPath();
    for (const [x, y] of TUNNEL_SIDES) {
      p.moveTo(cx + x * 30, cy + y * 7);
      p.lineTo(cx + x * w, cy + y * h);
    }
    p.stroke();
    const offset = reduced ? .5 : (age / 420) % 1;
    for (let i = 0; i < 13; i++) {
      const depth = (i + offset) / 13;
      const spread = .038 + depth ** 3 * 1.28;
      p.globalAlpha = .22 + depth * .48;
      d.path(TUNNEL_SIDES.map(([x, y]) => [cx + x * w * spread, cy + y * h * spread])
        .concat([[cx + TUNNEL_SIDES[0][0] * w * spread, cy + TUNNEL_SIDES[0][1] * h * spread]]),
      i % 4 === 0 ? ink : grid);
    }
  });
}

function giftRoster(d, page, landed, wide) {
  const {w, h, bg, edge, rect, label, secondary} = d;
  const size = wide ? 100 : 5;
  const start = wide ? 0 : Math.max(0, landed - size);
  const end = Math.min(wide ? size : landed, landed);
  if (!end) return;
  const left = wide ? 24 : w - 680;
  const top = wide ? 66 : h - 92;
  const rosterRows = end <= 6 ? 1 : Math.ceil(Math.sqrt(end / 3));
  const cols = wide ? Math.min(14, Math.ceil(end / rosterRows)) : size;
  const rows = Math.ceil((end - start) / cols);
  const cell = (w - left - 24) / cols, height = wide ? (h - top - 12) / rows : 55;
  for (let i = start; i < end; i++) {
    const x = left + ((i - start) % cols + .5) * cell;
    const y = top + Math.floor((i - start) / cols) * height;
    const person = page.batch.recipients[i];
    if (wide) {
      const font = Math.min(22, Math.max(11, height - 6));
      rect(x - cell / 2 + 3, y, cell - 6, height - 2, bg);
      radarMark(d, 'sub', x - cell / 2 + 13, y + height / 2 - 1, 5);
      promotionName(d, person?.name || 'Gift', x - cell / 2 + 24,
        y + height / 2 + font * .32, font, cell - 30, person?.color, 'left');
    } else {
      rect(x - cell / 2 + 3, y, cell - 6, height, bg);
      rect(x - cell / 2 + 3, y, cell - 6, 1, edge);
      radarMark(d, 'sub', x, y + 18, 8);
      promotionName(d, person?.name || 'Gift', x, y + 43, 14, cell - 15, person?.color);
    }
  }
  if (wide && landed > end) label('+' + counterFormat.format(landed - end) + ' more', w - 24, 58, 16, secondary, true, 'right');
}

function magiGiftTunnel(d, page, age, reduced) {
  const {w, h, bg, white, secondary, edge, rect, label, path} = d;
  const {batch, delta} = page;
  const {count, landed, fraction} = giftTunnelProgress(batch, age, reduced);
  const completed = landed >= batch.steps;
  tunnel(d, age, completed);
  closeupCorner(d, delta, count / batch.count);
  rect(w - 363, 12, 339, 40, bg);
  label(counterFormat.format(count) + ' / ' + counterFormat.format(batch.count), w - 31, 41, 31, white, true, 'right', 321);
  const gifter = page.person?.name;
  if (gifter) {
    const y = completed ? 46 : 87, x = completed ? 450 : 25;
    rect(x, y - 24, 380, 30, bg);
    label('Gifts from', x + 4, y, 18, secondary);
    promotionName(d, gifter, x + 126, y, 21, 246, page.person.color, 'left');
  }
  giftRoster(d, page, landed, completed);
  if (completed) return;
  const person = batch.recipients[landed];
  const morph = clamp((fraction - .14) / .37, 0, 1);
  const exit = clamp((fraction - .66) / .34, 0, 1);
  const x = w / 2, y = 80;
  const nextSlot = Math.min(landed, 4);
  const slotX = w - 680 + (nextSlot + .5) * 656 / 5;
  const reach = exit ** 2;
  rect(x - 245, h - 61, 490, 46, bg);
  rect(x - 245, h - 61, 490, 1, edge);
  promotionName(d, person?.name || 'Gift', x, h - 26, 32, 470, person?.color);
  const source = person?.before || 'viewer';
  if (morph > 0 && morph < 1 && source !== 'sub') {
    label(MORPH_MARKS[Math.floor(morph * 3)], x, y + 17, 48, white, true, 'center');
  } else {
    const pulse = source === 'sub' ? 6 * Math.sin(morph * Math.PI) : 0;
    radarMark(d, morph === 1 ? 'sub' : source, x + (slotX - x) * reach,
      y + (h - 74 - y) * reach, 31 - 23 * reach + pulse);
  }
  path([[x - 68, y], [x - 50, y]], edge);
  path([[x + 50, y], [x + 68, y]], edge);
}

export function magiRadarCloseup(d, page, age, reduced) {
  if (page.batch) {
    magiGiftTunnel(d, page, age, reduced);
    return;
  }
  const {w, h, p, rect, path, circle, label, grid, edge, ink, secondary, bg, radarMarks} = d;
  const {target, time, delta, pulse, kind} = page;
  const zoom = 510, x = w / 2, y = h / 2 - (page.person || page.detail ? 21 : 0);
  const originX = x - (target?.x ?? 0) * zoom, originY = y - (target?.y ?? 0) * zoom;
  rect(0, 0, w, h, bg);
  p.strokeStyle = edge;
  p.lineWidth = 1;
  p.strokeRect(.5, .5, w - 1, h - 1);
  d.clip(1, 1, w - 2, h - 2, () => {
    p.globalAlpha = .75;
    for (const ratio of [.25, .5, .75, 1, 1.17, 1.37, 1.75, 2.15]) {
      circle(originX, originY, zoom * ratio, grid);
    }
    path([[0, originY], [w, originY]], grid);
    path([[originX, 0], [originX, h]], grid);
    const angle = time * RADAR_SPEED + (reduced ? 0 : age * .00015);
    path([[originX, originY], [originX + Math.cos(angle) * w * 2, originY + Math.sin(angle) * w * 2]], ink, 1.4);
    p.globalAlpha = .8;
    p.strokeStyle = edge;
    p.lineWidth = 1;
    p.beginPath();
    for (let i = 0; i <= 72; i++) {
      const tick = Math.round(i * w / 72);
      const size = i % 6 ? 4 : 9;
      p.moveTo(tick, 1);
      p.lineTo(tick, 1 + size);
      p.moveTo(tick, h - 1);
      p.lineTo(tick, h - 1 - size);
    }
    p.stroke();
    if (target) {
      const phase = (age - RADAR_ROLE_BEAT_MS) / PULSE_SPACING;
      const group = Math.floor(phase);
      const weight = Math.min(pulse.group, pulse.count - group * pulse.group) / pulse.group;
      const beat = !reduced && group >= 0 && group < pulse.pulses ? Math.sin(Math.PI * (phase % 1)) ** 2 * weight : 0;
      const armed = reduced || age >= RADAR_ROLE_BEAT_MS;
      const changing = target.before !== target.after;
      const role = changing && !armed ? target.before : target.after;
      const rim = 58 + 6 * beat;
      rect(x - 46, y - 46, 92, 92, bg);
      p.globalAlpha = .65 + .35 * beat;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          path([[x + sx * rim, y + sy * (rim - 14)], [x + sx * rim, y + sy * rim], [x + sx * (rim - 14), y + sy * rim]], secondary, 2);
        }
      }
      p.globalAlpha = 1;
      if (changing && !reduced && age >= 140 && !armed) {
        label(MORPH_MARKS[Math.floor((age - 140) * 3 / (RADAR_ROLE_BEAT_MS - 140))], x, y + 22, 65, radarMarks[role], true, 'center');
      } else {
        const cheer = kind === 'bits' ? reduced ? 1 : clamp((age - RADAR_CHEER_FADE_MS) / 560, 0, 1) : 0;
        radarMark(d, role, x, y, 31 + 8 * beat, cheer);
      }
    }
    p.globalAlpha = 1;
    if (page.person || page.detail) {
      rect(x - 340, h - 48, 680, 35, bg);
      if (page.sender && page.person) {
        promotionName(d, page.sender.name, x - 26, h - 22, 26, 292, page.sender.color, 'right');
        label('→', x, h - 22, 26, secondary, true, 'center');
        promotionName(d, page.person.name, x + 26, h - 22, 32, 290, page.person.color, 'left');
      } else if (page.person) {
        promotionName(d, page.person.name, x, h - (page.detail ? 28 : 20), page.detail ? 30 : 34, 650, page.person.color);
        if (page.detail) label(page.detail, x, h - 9, 16, secondary, true, 'center', 650);
      } else {
        label(page.detail, x, h - 22, 24, secondary, true, 'center', 650);
      }
    }
    const step = reduced ? 1 : clamp((age - 570) / 680, 0, 1);
    closeupCorner(d, delta, 1 - (1 - step) ** 2);
  });
}

function drawContact(d, data, contact, cx, cy, radius) {
  const {p, path, label, radarMarks, white} = d;
  const now = data.now ?? Date.now();
  const {reduced} = data;
  const role = contact.tier.toLowerCase(), color = radarMarks[role] || radarMarks.viewer;
  const cheering = contact.cheerUntil > now, ping = contact.ping ?? 0;
  const x = cx + contact.x * radius, y = cy + contact.y * radius;
  const spawn = contact.spawn ?? 1, morph = contact.morph ?? 1;
  const quiet = clamp((contact.quietFor ?? 0) / 48_000,0,1);
  const expiry = contact.expiresAt === undefined ? 1 : clamp((contact.expiresAt - now) / 45_000,0,1);
  const clarity = reduced ? 1 : (1 - .66 * quiet) * expiry;

  p.save();
  if (!reduced && contact.trail) {
    const gap = cheering ? 10 : 7;
    for (const {from, to, alpha} of contact.trail) {
      const startX = cx + from.x * radius, startY = cy + from.y * radius;
      const dx = (to.x - from.x) * radius, dy = (to.y - from.y) * radius;
      const length = Math.hypot(dx, dy);
      const visible = Math.min(length, Math.hypot(x - startX, y - startY) - gap);
      if (visible > 0) {
        p.globalAlpha = .68 * alpha * clarity;
        path([[startX, startY], [startX + dx * visible / length, startY + dy * visible / length]], white, 1.3);
      }
    }
  }
  const acknowledgement = reduced ? 0 : clamp(1 - (now - (contact.acknowledgedAt ?? -Infinity)) / 1800,0,1);
  p.globalAlpha = reduced || cheering ? 1 : clarity * (.7 + .3 * Math.max(ping,acknowledgement));
  if (!reduced && spawn < 1) {
    label(SPAWN_MARKS[Math.floor(spawn * 3)],x,y+5,17,spawn < .65 ? d.white : color,true,'center');
  } else if (!reduced && morph < 1) {
    const transition = morph < .5 ? radarMarks[contact.oldRole?.toLowerCase()] || color : color;
    label(MORPH_MARKS[Math.floor(morph*3)],x,y+4,15,transition,true,'center');
  } else {
    radarMark(d,role,x,y,6.6,cheering);
  }
  p.restore();
}

export function magiTactical(d, data, t) {
  const {w, h, ink, secondary, grid, white, path, circle, rect, label, p} = d;
  const scope = magiRadarBounds(h, w);
  const {left, top, side, radius} = scope, cx = left + radius, cy = top + radius;
  d.clip(left, top, side, side, () => {
    const face = radarGrid(d, scope);
    if (face) p.drawImage(face, left, top, side, side);
    const angle = t * RADAR_SPEED, dx = Math.cos(angle), dy = Math.sin(angle);
    const sweep = radius / Math.max(Math.abs(dx), Math.abs(dy));
    path([[cx, cy], [cx + dx * sweep, cy + dy * sweep]], ink, 1.4);
    for (const contact of data.contacts) drawContact(d, data, contact, cx, cy, radius);
    radarCorners(d, data, scope);
    const status = [data.preview ? 'DEMO' : '', data.radarStatus].filter(Boolean).join(' · ');
    if (status) label(status, cx, cy + 16, 12, secondary, true, 'center', side - 16);
  });

  const inset = 12, end = left - 12, rowHeight = (h - 10) / 3;
  if (!data.events.length) label(data.eventsWaiting ? 'Waiting for events' : 'No recent activity', inset, 30, 16, secondary);
  data.events.forEach((row, i) => {
    const y = 7 + i * rowHeight, detailY = y + Math.min(62, rowHeight - 6);
    if (i) rect(inset, y - 3, end - inset, 1, grid);
    label(row.type, inset, y + 16, 18, secondary, true);
    label(row.time, end, y + 16, 16, secondary, false, 'right');
    if (!i && data.rx) circle(end - 55, y + 10, 3, d.accent, true);
    label(measure(p, row.user, 24, true, end - inset).text, inset, detailY - 19, 24, white, true, 'left', end - inset);
    label(measure(p, row.detail, 16, false, end - inset).text, inset, detailY, 16, secondary);
  });
}
