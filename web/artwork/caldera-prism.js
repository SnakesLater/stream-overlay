import * as volcano from './volcano-night.ts';
import * as salt from './salt-flat.ts';
import { random, hash } from './scenic-details.js';

const SIDE = 120, CENTER = 200, COLS = SIDE * 2 + CENTER, ROWS = 100;
const hues = [18, 175, 275, 325];
function tint(hex, hue) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  if (r < 0.2 || r < g * 1.12 || r < b * 1.3) return hex;
  const high = Math.max(r, g, b), low = Math.min(r, g, b), c = high - low;
  const h = hue / 60, x = c * (1 - Math.abs(h % 2 - 1));
  const rgb = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x]
    : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
  return '#' + rgb.map(value => Math.round((value + low) * 255).toString(16).padStart(2, '0')).join('');
}
const palettes = hues.map(hue => volcano.meta.palette.map(color => tint(color, hue)));
export const meta = {
  ...salt.meta, cols: COLS, rows: ROWS, cell: COLS / (9 * ROWS), halftone: true,
  aliases: ['volcano-night', 'caldera-prism'],
  note: 'a spectral salt-flat prism between two cloud-crowned calderas; lava hue changes on each visit',
  ground: '#050408', palette: [...salt.meta.palette, ...palettes.flat()],
};
if (meta.palette.length > 256) throw new Error('The caldera palette must fit color indices');

export default function calderaPrism({ seed = 0 } = {}) {
  const chosen = Math.floor(random(seed)() * hues.length);
  const lavaOffset = salt.meta.palette.length + chosen * volcano.meta.palette.length;
  // Both flanks share one volcano frame, mirrored across the central prism.
  const erupt = volcano.default(), prism = salt.default();
  const lavaColor = new Uint8Array(200 * 100), prismColor = new Uint8Array(200 * 100);
  // Feather both flanks into the salt sky. A fixed mask keeps the join
  // stable while the smoke, reflection and lava continue to move.
  const blend = Array.from({length: ROWS}, (_, y) => {
    const offsets = [];
    for (let x = 0; x < 40; x++) {
      const t = x / 40;
      if (hash(x, y) >= t * t * (3 - 2 * t)) offsets.push(x);
    }
    return offsets;
  });
  const render = (time, { color } = {}) => {
    const lava = erupt(time, { color: lavaColor }).split('\n');
    const middle = prism(time, { color: prismColor }).split('\n');
    const lines = [];
    for (let y = 0; y < ROWS; y++) {
      const flank = lava[y].slice(40, 40 + SIDE);
      const sky = [...middle[y]];
      for (const x of blend[y]) sky[x] = sky[CENTER - 1 - x] = lava[y][160 + x];
      lines.push(flank + sky.join('') + [...flank].reverse().join(''));
      if (color) {
        const at = y * COLS, sourceAt = y * 200;
        color.set(prismColor.subarray(sourceAt, sourceAt + CENTER), at + SIDE);
        for (const x of blend[y]) {
          const ink = lavaOffset + lavaColor[sourceAt + 160 + x];
          color[at + SIDE + x] = color[at + SIDE + CENTER - 1 - x] = ink;
        }
        for (let x = 0; x < SIDE; x++) {
          const ink = lavaOffset + lavaColor[sourceAt + 40 + x];
          color[at + x] = ink; color[at + COLS - 1 - x] = ink;
        }
      }
    }
    return lines.join('\n');
  };
  render.appearance = { lavaHue: hues[chosen] };
  return render;
}
