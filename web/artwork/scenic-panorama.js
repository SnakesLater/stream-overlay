import { ART_ASPECT } from '../panel-layout.js';

const DOTS = ' ·•●', COVER = [0, 0.3, 0.6, 1];
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const hash = (x, y = 0) => {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
};
const noise = (x, seed = 0) => {
  const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
};
// The original animation stays prominent within scene-specific ends that
// follow its live edge colors, with one source simulation per frame.
export function panorama(piece, { kind, top, rows, horizon = 64,
  capColumns = Math.max(1, Math.round(piece.meta.cols * 0.4)),
  leftColumns = capColumns, rightColumns = capColumns, makeEnds }) {
  const cols = piece.meta.cols + leftColumns + rightColumns;
  const left = leftColumns, right = left + piece.meta.cols;
  const capWidths = [leftColumns, rightColumns];
  const palette = piece.meta.palette.map(rgb), ground = rgb(piece.meta.ground);
  // Match the actual displayed colors, including each coverage level. This
  // avoids bright sparse dots turning the extensions into a separate texture.
  const tones = COVER.flatMap((coverage, dot) => palette.map((ink, index) => ({
    packed: dot * 256 + index,
    color: ground.map((value, c) => value + (ink[c] - value) * coverage),
  })));
  return {
    meta: { ...piece.meta, cols, rows, cell: cols / (ART_ASPECT * rows), halftone: true,
      sourceColumns: { left, width: piece.meta.cols },
      note: piece.meta.note + '; detailed panoramic framing and animated end pieces' },
    default(options) {
      const frame = piece.default(options);
      const sourceColor = new Uint8Array(piece.meta.cols * piece.meta.rows);
      const endPixels = [];
      let custom;
      const capChars = Array.from({ length: rows }, () => [Array(left), Array(cols - right)]);
      const trainHistory = [];
      const trainHistoryLimit = Math.ceil(left / 7 * 12) + 3;
      const colors = new Int16Array(32 ** 3).fill(-1);
      // Reuse channel distances when a live edge introduces a new color.
      const distances = [0.3, 0.5, 0.2].map((weight, channel) => {
        const values = new Float64Array(32 * tones.length);
        for (let level = 0; level < 32; level++) for (let i = 0; i < tones.length; i++)
          values[level * tones.length + i] = weight * (tones[i].color[channel] - level / 31) ** 2;
        return values;
      });
      function encode(red, green, blue) {
        const r = Math.round(clamp(red) * 31), g = Math.round(clamp(green) * 31), b = Math.round(clamp(blue) * 31);
        const key = r * 1024 + g * 32 + b;
        if (colors[key] !== -1) return colors[key];
        let index = 0, best = Infinity;
        const redAt = r * tones.length, greenAt = g * tones.length, blueAt = b * tones.length;
        for (let i = 0; i < tones.length; i++) {
          const error = distances[0][redAt + i] + distances[1][greenAt + i] + distances[2][blueAt + i];
          if (error < best) { index = tones[i].packed; best = error; }
        }
        colors[key] = index;
        return index;
      }
      const shelves = [[9, 0.85], [30, 1], [50.5, 1.15], [74, 1.3]];
      const lampHues = [[0.9, 0.23, 0.07], [0.12, 0.6, 0.55], [0.65, 0.13, 0.5], [0.9, 0.6, 0.12]];
      function lavaMaterial(worldX, worldY) {
        const wall = [0.045, 0.032, 0.04];
        const row = shelves.findIndex(([y, s]) => worldY >= y && worldY < y + 18.3 * s);
        if (row < 0) return { color: wall };
        const [lampTop, scale] = shelves[row], shelf = lampTop + 16 * scale;
        if (worldY >= shelf) return { color: [0.2, 0.16, 0.14] };
        const spacing = 10.5 * scale, lane = Math.round((worldX - 100) / spacing - (row % 2) * 0.5 + 0.25);
        const center = 100 + (lane + (row % 2) * 0.5 - 0.25) * spacing;
        const dx = Math.abs(worldX - center) / scale, dy = (shelf - worldY) / scale;
        const width = dy < 4 ? 2.3 : 3.3 - (dy - 4) * 0.13;
        if (dx >= width) return { color: wall };
        return { color: lampHues[((lane % 4) + 4) % 4], shade: 1 - dx / (width + 2),
          xPhase: worldX * 0.28 + worldY * 0.43 + lane, yPhase: worldY * 0.55 - lane };
      }
      function sideColor(x, y) {
        const worldX = x - left, worldY = y + top;
        const grain = hash(worldX, worldY), cloud = noise(worldX / 29, 13 + Math.floor(worldY / 9));
        const warm = ['desert', 'storm', 'river', 'highway'].includes(kind);
        const sky = mix(ground, warm ? [0.18, 0.09, 0.17] : [0.045, 0.09, 0.18], clamp(worldY / horizon) * 0.8);
        if (kind === 'orbit') {
          const dx = worldX + 0.5 - 100;
          const limb = Math.abs(dx) < 196 ? 244 - Math.sqrt(196 ** 2 - dx ** 2) : Infinity;
          const dawn = Math.exp(-((worldX - 190) ** 2 + (worldY - 69) ** 2) / 1500);
          if (worldY >= limb) {
            const rim = Math.exp(-(worldY - limb) / 2.5);
            const light = clamp((worldX - 50) / 170);
            let value = mix([0.025, 0.055, 0.14], [0.12, 0.07, 0.035], light);
            value = value.map((v, i) => v * (0.65 + grain * 0.6) + rim * [0.14 + light * 0.45, 0.23, 0.4 - light * 0.31][i]);
            if (grain > 0.988 && worldY > limb + 4) value = [0.8, 0.48, 0.15];
            return value;
          }
          const star = grain > 0.992 ? (grain > 0.998 ? 0.9 : 0.35) : 0;
          return sky.map((v, i) => v * 0.25 + dawn * [0.32, 0.14, 0.04][i] + star);
        }
        if (kind === 'prism' || kind === 'river') {
          const bank = horizon;
          const lane = Math.floor(worldX / 15), local = (worldX % 15 + 15) % 15;
          const roof = bank - 10 - Math.floor(hash(lane, 71) * (kind === 'river' ? 25 : 40));
          if (worldY >= bank) {
            const ripple = Math.sin(worldX * 0.4 + worldY * 1.8);
            const gleam = local > 3 && local < 9 && ripple > 0.3;
            return gleam ? (kind === 'river' ? [0.48, 0.25, 0.075] : [0.13, 0.22, 0.35])
              : [0.04 + grain * 0.035, 0.05 + grain * 0.04, 0.09 + grain * 0.05];
          }
          if (worldY > roof && local < 13) {
            const window = local % 4 === 1 && (worldY - roof) % 4 === 1 && hash(lane, worldY >> 2) > 0.35;
            if (window) return hash(lane, 54) > 0.5 ? [0.85, 0.52, 0.18] : [0.12, 0.5, 0.66];
            if (kind === 'river' && worldY < roof + 3) return [0.28, 0.17, 0.22];
            return [0.035 + grain * 0.04, 0.045 + grain * 0.035, 0.08 + grain * 0.07];
          }
          return sky;
        }
        if (kind === 'fjord') {
          const peaks = worldX < 0 ? [[6, 29, 0.9]] : [[194, 24, 0.85], [212, 22, 0.6]];
          const ridge = 62 - Math.max(0, ...peaks.map(([x, h, slope]) => h - Math.abs(worldX - x) * slope));
          if (worldY < ridge) return sky;
          if (worldY < 62) {
            const snow = worldY < ridge + 2.5 || grain > 0.78;
            const value = snow ? 0.35 + grain * 0.17 : 0.08 + grain * 0.09;
            return [value * 0.72, value * 0.9, value * 1.2];
          }
          const ripple = Math.sin(worldX * 0.25 + worldY * 2);
          return [0.025, 0.065 + grain * 0.025, 0.11 + Math.max(0, ripple) * 0.07];
        }
        const ridge = horizon - 5 + 5 * Math.sin(worldX * 0.026) + 2.5 * noise(worldX / 14, 3);
        if (kind === 'highway') {
          const poleX = Math.floor(worldX / 47) * 47 + 23;
          if ((Math.abs(worldX - poleX) < 0.6 && worldY > ridge - 10 && worldY < ridge + 7)
            || (Math.abs(worldX - poleX) < 4 && Math.abs(worldY - ridge + 8) < 0.7)) return [0.025, 0.02, 0.035];
        }
        if (worldY < ridge) {
          if (kind === 'storm') {
            const bank = clamp(1 - Math.abs(worldY - (22 + cloud * 13)) / 16);
            return mix(sky, [0.2, 0.15, 0.25], bank * 0.85);
          }
          if (grain > 0.994) return grain > 0.998 ? [0.85, 0.88, 0.95] : [0.3, 0.39, 0.55];
          if (kind === 'desert') {
            const band = Math.exp(-(((worldY - (30 + 10 * Math.sin(worldX * 0.01))) / 7) ** 2));
            return sky.map((v, i) => v + band * [0.065, 0.07, 0.11][i] * grain);
          }
          return sky;
        }
        if (kind === 'storm') {
          const furrow = Math.sin(worldX * (0.07 + (worldY - horizon) * 0.003) + worldY * 0.13);
          return [0.16 + grain * 0.1 + furrow * 0.035, 0.11 + grain * 0.075, 0.045 + grain * 0.04];
        }
        if (kind === 'highway') {
          return [0.055 + grain * 0.055, 0.045 + grain * 0.035, 0.08 + grain * 0.05];
        }
        const dune = Math.sin(worldX * 0.04 + worldY * 0.19) + 0.4 * Math.sin(worldX * 0.11 - worldY * 0.24);
        return [0.16 + grain * 0.09 + dune * 0.04, 0.11 + grain * 0.065 + dune * 0.025, 0.14 + grain * 0.075 + dune * 0.02];
      }
      function prepareEnds(source) {
        custom = makeEnds?.({ source, sourceColor, palette, ground, top, rows, cols, left, right, options, frame });
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          if (x >= left && x < right) continue;
          const side = x < left ? 0 : 1, distance = side ? x - right : left - 1 - x;
          const span = capWidths[side];
          const u = clamp(distance / Math.min(custom ? (custom.seam ?? 3) : 10, span - 1 || 1));
          const blend = u * u * (3 - 2 * u), cross = clamp(distance / 4);
          // Fade isolated edge stars into a six-cell average before the
          // authored sky takes over. Keep the first column exact.
          const soften = custom && (kind === 'desert' || kind === 'orbit') ? cross : 0;
          const carry = 0.06 + 0.29 * (1 - distance / Math.max(1, span - 1)) ** 2;
          const lava = kind === 'lava' ? lavaMaterial(x - left, y + top) : null;
          const base = custom?.sample(x - left, y + top) ?? lava?.color ?? sideColor(x, y);
          endPixels.push({ x, y, side, distance, lava, base,
            dither: (hash(x - left, y + top) - 0.5) / 24,
            nativeWeight: custom ? (1 - blend) * (1 - soften) : (1 - blend) * (1 - cross),
            edgeWeight: custom ? (1 - blend) * soften : (1 - blend) * cross + blend * carry,
            baseWeight: custom ? blend : blend * (1 - carry) });
        }
      }
      const particles = ['snow', 'city', 'storm'].includes(kind)
        ? Array.from({ length: Math.max(2, Math.round(Math.max(...capWidths) / (kind === 'city' || kind === 'storm' ? 2 : 4))) }, (_, i) => ({
          side: i % 2, x: hash(i, 47) * capWidths[i % 2], y: hash(i, 83) * rows,
          speed: kind === 'snow' ? 3 + hash(i, 13) * 5 : 17 + hash(i, 13) * 8,
        })) : [];
      const mod = (value, span) => (value % span + span) % span;
      const render = (time, { color } = {}) => {
        const source = frame(time, { color: sourceColor }).split('\n');
        if (!endPixels.length) prepareEnds(source);
        const edges = [0, 1].map(side => Array.from({ length: rows }, (_, y) => {
          const value = [0, 0, 0];
          for (let i = 0; i < 6; i++) {
            const x = side ? piece.meta.cols - 1 - i : i, at = (top + y) * piece.meta.cols + x;
            const amount = COVER[DOTS.indexOf(source[top + y][x])] ?? 0;
            const sample = palette[sourceColor[at]] || ground;
            for (let c = 0; c < 3; c++) value[c] += (ground[c] + (sample[c] - ground[c]) * amount) / 6;
          }
          return value;
        }));
        if (kind === 'snow') {
          if (trainHistory.length && time <= trainHistory.at(-1).time) trainHistory.length = 0;
          const rail = Array.from({ length: 7 }, (_, i) => {
            const y = 42 + i;
            if (y < top || y >= top + rows) return null;
            const at = y * piece.meta.cols, index = sourceColor[at], ch = source[y][0];
            const sample = palette[index], area = COVER[DOTS.indexOf(ch)] ?? 0;
            return { ch, index, warm: area > 0 && sample[0] > sample[2] * 1.3 && sample[0] > 0.2 };
          });
          trainHistory.push({ time, rail, train: rail.some(pixel => pixel?.warm) });
          if (trainHistory.length > trainHistoryLimit) trainHistory.shift();
        }
        const trail = kind === 'snow' ? Array.from({ length: left }, (_, distance) => {
          const target = time - (distance + 1) / 7;
          let best, error = Infinity;
          for (const entry of trainHistory) if (Math.abs(entry.time - target) < error) {
            best = entry; error = Math.abs(entry.time - target);
          }
          return error < 0.13 && best?.train ? best : null;
        }) : [];
        for (const pixel of endPixels) {
          const { x, y, side, distance, lava, base, dither, nativeWeight, edgeWeight, baseWeight } = pixel;
          const sourceX = side ? piece.meta.cols - 1 : 0, at = (top + y) * piece.meta.cols + sourceX;
          const ch = source[top + y][sourceX], index = sourceColor[at];
          const localX = side ? x - right : x;
          const passed = side === 0 && top + y >= 42 && top + y <= 48 ? trail[distance]?.rail[top + y - 42] : null;
          if (passed || distance === 0) {
            capChars[y][side][localX] = passed ? passed.ch : ch;
            if (color) color[y * cols + x] = passed ? passed.index : index;
            continue;
          }
          const area = COVER[DOTS.indexOf(ch)] ?? 0, sample = palette[index] || ground;
          const edge = edges[side][y], value = base;
          // Shelf, glass shape and hue stay cached; only the wax light moves.
          let pulse = lava?.shade === undefined ? 1
            : (Math.sin(lava.xPhase + time * 0.55) + Math.cos(lava.yPhase - time * 0.35) > 0.3 ? 0.75 : 0.16) * lava.shade;
          const worldY = y + top;
          if ((['river', 'prism'].includes(kind) && worldY >= horizon) || (kind === 'fjord' && worldY >= 62))
            pulse = 0.94 + 0.12 * Math.sin(time * 1.4 + x * 0.29 + y * 1.6);
          else if (kind === 'storm' && worldY >= 64)
            pulse = 1 + 0.06 * Math.sin(time * 1.7 + x * 0.35);
          else if (kind === 'orbit' && Math.max(...base) > 0.6)
            pulse = 0.9 + 0.1 * Math.sin(time * 0.7 + x * 1.3);
          // Fold the two blends into cached weights instead of allocating
          // temporary RGB arrays for every end pixel on every frame.
          const red = (ground[0] + (sample[0] - ground[0]) * area) * nativeWeight + edge[0] * edgeWeight + value[0] * pulse * baseWeight;
          const green = (ground[1] + (sample[1] - ground[1]) * area) * nativeWeight + edge[1] * edgeWeight + value[1] * pulse * baseWeight;
          const blue = (ground[2] + (sample[2] - ground[2]) * area) * nativeWeight + edge[2] * edgeWeight + value[2] * pulse * baseWeight;
          // A faint fixed grain breaks palette banding; unlit space stays clear.
          const grain = dither * Math.min(1, Math.max(0, red - ground[0], green - ground[1], blue - ground[2]) * 10);
          const packed = encode(red + grain, green + grain, blue + grain);
          capChars[y][side][localX] = DOTS[packed >> 8];
          if (color) color[y * cols + x] = packed & 255;
        }
        // Small weather details belong to the scene, and stop with its clock.
        for (const [i, particle] of particles.entries()) {
          const localX = Math.floor(mod(particle.x + time * 1.2, Math.max(1, capWidths[particle.side] - 2))) + 1;
          const x = particle.side ? right + localX : localX;
          const y = Math.floor(mod(particle.y + time * particle.speed, rows));
          if (x < 0 || x >= cols || (x >= left && x < right)) continue;
          const glow = kind === 'snow' ? [0.45, 0.54, 0.7] : [0.15, 0.2, 0.28];
          const light = 0.7 + hash(i, y) * 0.3;
          const packed = encode(glow[0] * light, glow[1] * light, glow[2] * light);
          capChars[y][particle.side][particle.side ? x - right : x] = DOTS[packed >> 8];
          if (color) color[y * cols + x] = packed & 255;
        }
        const lines = [];
        for (let y = 0; y < rows; y++) {
          lines.push(capChars[y][0].join('') + source[top + y] + capChars[y][1].join(''));
          if (color) for (let x = 0; x < piece.meta.cols; x++)
            color[y * cols + left + x] = sourceColor[(top + y) * piece.meta.cols + x];
        }
        return lines.join('\n');
      };
      render.paint = (ctx, width, height, time) => custom?.paint?.(ctx, width, height, time);
      render.events = time => custom?.events?.(time) || [];
      return render;
    },
  };
}
