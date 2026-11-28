import * as snow from './snow-train.ts';
import { panorama } from './scenic-panorama.js';
import { clamp, hash, mix, noise } from './scenic-details.js';

const ROWS = 72, BOTTOM = snow.villageBases[1] + 1, TOP = Math.max(0, BOTTOM - ROWS);

function winterEnds({ source, sourceColor, palette, ground }) {
  function edgeColor(y, start = 0) {
    const result = [0, 0, 0];
    for (let x = start; x < start + 4; x++) {
      const coverage = [0, 0.3, 0.6, 1][' ·•●'.indexOf(source[y][x])] ?? 0;
      const ink = palette[sourceColor[y * 200 + x]];
      for (let c = 0; c < 3; c++) result[c] += (ground[c] + (ink[c] - ground[c]) * coverage) / 4;
    }
    return result;
  }
  const stone = edgeColor(55), cap = edgeColor(49), air = edgeColor(67, 6), sky = edgeColor(14);
  const ease = t => (1 - Math.cos(Math.PI * clamp(t))) / 2;
  return {
    sample(x, y) {
      const grain = noise(x * 0.7, y * 0.65), fine = hash(x, y);
      if (x < 0 && y >= 49) {
        const center = 8 + Math.round((x + 0.5 - 8) / 20) * 20;
        const dx = x + 0.5 - center, dy = y - 66;
        const arch = y > 59 && (y < 66 ? dx * dx + dy * dy < 49 : Math.abs(dx) < 7);
        if (arch) return air.map(value => value * (0.6 + grain * 0.25));
        if (y < 50) return cap;
        const course = Math.floor((y - 49) / 3);
        const mortar = (y - 49) % 3 === 0 || ((x + (course & 1) * 3) % 6 + 6) % 6 === 0;
        const ring = y > 57 && y < 67 && Math.hypot(dx, dy) < 9.2 && Math.abs(dx) < 9;
        const ledge = y === 53 || y === 66;
        if (ledge) return cap.map(value => value * (fine > 0.3 ? 0.7 : 0.35));
        return stone.map(value => value * (mortar ? 0.65 : (0.85 + fine * 0.45) * (ring ? 1.25 : 1)));
      }
      let ridge, face;
      if (x >= 200) {
        const distance = x - 200, peak = 38;
        // A summit and a descending far shoulder replace the diagonal bands.
        ridge = distance < peak ? snow.terrainEdges.right.ground + (TOP + 5 - snow.terrainEdges.right.ground) * ease(distance / peak)
          : TOP + 5 + 30 * ease((distance - peak) / 42);
        ridge += (noise(x * 0.18, 7) - 0.5) * 2 * Math.min(1, distance / 8);
        face = distance < peak ? 0.75 : 1.05;
      } else {
        const distance = -x;
        ridge = distance < 38 ? snow.terrainEdges.left.ridge + (TOP + 15 - snow.terrainEdges.left.ridge) * ease(distance / 38)
          : TOP + 15 + 11 * ease((distance - 38) / 42);
        face = 0.85;
      }
      if (y < ridge) {
        if (fine > 0.996) return [0.55, 0.63, 0.78];
        return sky.map(value => value * (0.55 + 0.45 * clamp(y / 45)));
      }
      const height = y - ridge, gullies = noise(x * 0.23 + y * 0.055, y * 0.3);
      const icy = height < 2 + grain * 4 || (gullies > 0.66 && height < 28);
      let value = (icy ? 0.32 + fine * 0.17 : 0.075 + grain * 0.1) * face;
      value += Math.exp(-height / 2) * 0.045;
      let result = [value * 0.78, value * 0.92, value * 1.18];
      // A few distinct pines give the lower slope a believable scale.
      if (y > 51) {
        const lane = Math.floor(x / 15), dx = Math.abs(x - (lane * 15 + 7));
        const base = 70 + hash(lane, 16) * 7, h = 7 + hash(lane, 25) * 9;
        if (y < base && y > base - h && dx < (y - base + h) * 0.3)
          result = mix(result, y % 3 === 0 ? [0.18, 0.27, 0.32] : [0.025, 0.055, 0.075], 0.85);
      }
      return result;
    },
  };
}

const scene = panorama(snow, { kind: 'snow', top: TOP, rows: BOTTOM - TOP, makeEnds: winterEnds });
export const meta = { ...scene.meta, camera: { top: TOP, bottom: BOTTOM, anchorHouse: 1 } };
export default scene.default;
