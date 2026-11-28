import * as fox from 'ascii.rest/pieces/fox';
import * as owl from 'ascii.rest/pieces/owl';
import * as cat from 'ascii.rest/pieces/cat';
import * as campfire from 'ascii.rest/pieces/campfire';

export const meta = {
  name: 'woodland watch', cols: 252, rows: 28, cell: 1, fps: 12,
  ground: '#09141a',
  palette: ['#99b7b0', '#e7af83', '#e4d3a6', '#b4cbd1', '#638e82', '#314e50', '#d5e8be',
    '#e79850', '#ffe0a0', '#a45d3d'],
};
const SIDE = 6, CANOPY = 2;

export default function woodlandWatch() {
  const foxFrame = fox.default(), owlFrame = owl.default(), catFrame = cat.default();
  const fireFrame = campfire.default();
  const { cols, rows } = meta;
  const backdrop = Array.from({ length: rows }, () => Array(cols).fill(' '));
  const inks = new Uint8Array(cols * rows).fill(5);
  function put(grid, color, x, y, text, ink = 4) {
    x += SIDE; y += CANOPY;
    if (y < 0 || y >= rows) return;
    for (let i = 0; i < text.length; i++) {
      if (x + i < 0 || x + i >= cols) continue;
      grid[y][x + i] = text[i];
      if (color) color[y * cols + x + i] = ink;
    }
  }
  const draw = (x, y, text, ink) => put(backdrop, inks, x, y, text, ink);
  // Old trees frame a clearing. A bough connects the owl's perch to the trees;
  // the fox and tabby rest in mossy hollows along the same forest floor.
  for (let y = -CANOPY; y < rows - CANOPY; y++) {
    for (const base of [-6, 239]) {
      const x = base + Math.round(2 * Math.sin(y / 6));
      draw(x, y, y % 6 === 2 ? '| ( ) ||' : y % 4 === 0 ? '| / : ||' : '|| :  ||');
    }
    if (y < 9) {
      draw(17 + y * 3, y, '\\__', 5);
      draw(220 - y * 3, y, '__/', 5);
    }
  }
  // New canopy and root cells add actual scenery around the original sprites.
  // The trunks, moss and leaf litter continue through the short edges.
  for (let x = -SIDE; x < cols - SIDE; x++) {
    for (let y = -CANOPY; y < 0; y++) {
      const grain = (x * 37 ^ y * 73) >>> 0;
      if (grain % 11 < 5) draw(x, y, grain % 3 ? '·' : ',', 5);
    }
    draw(x, 24, (x * 19 & 15) < 6 ? '~' : '_', 5);
    draw(x, 25, '.,:;..'[((x * 13) % 6 + 6) % 6], 5);
  }
  for (let x = 19; x < 228; x++) {
    const y = x < 72 ? 22 : x > 113 ? 23 : 20;
    draw(x, y, '=-==--='[x % 7]);
    if (y + 1 < rows) draw(x, y + 1, x % 13 < 3 ? '~' : '_', 5);
  }
  // Contact shadows follow the two resting hollows, below the cat's paws and
  // the fox's tail. Keep them in the backdrop so every frame restores them.
  draw(23, 22, '___..____________________________..___', 5);
  draw(180, 23, '___..____________________________..___', 5);
  [' .-~~-.', '/ .-~~)', '| (', '\\ `-._)', " `----'"].forEach((line, y) => draw(44, y, line, 6));
  for (const x of [12, 66, 115, 232]) {
    const top = 10 + (x % 3);
    draw(x, top, '^', 5);
    draw(x - 1, top + 1, '/|\\', 5);
    draw(x - 2, top + 2, '/ | \\', 5);
    draw(x - 3, top + 3, '/__|__\\', 5);
    draw(x, top + 4, '|', 5);
  }
  for (const x of [10, 65, 115, 232]) {
    draw(x, 20, ',\\|/,');
    draw(x - 1, 21, '`\\|/\'');
    draw(x + 2, 23, ',;.,', 5);
  }
  for (const x of [10, 65, 115, 232]) {
    draw(x, 19, '._.', 2); draw(x - 1, 20, '(___)', 2); draw(x + 1, 21, '|', 4);
  }
  for (let i = 0; i < 36; i++) {
    const x = 21 + i * 61 % 197, y = (i * 7 + i * i) % 10;
    if (backdrop[y + CANOPY][x + SIDE] === ' ') draw(x, y, x % 3 ? '.' : '+', 5);
  }
  const fireflies = [[65, 7], [113, 3], [172, 6], [228, 2], [24, 4]];

  return (time, { color } = {}) => {
    const grid = backdrop.map(row => row.slice());
    color?.set(inks);
    function place(frame, left, top, ink) {
      frame.split('\n').forEach((line, row) => {
        // Clear inside each silhouette, retaining spaces within a face/body.
        // Padding must not erase the moss and shadows beneath the new hollows.
        const first = line.search(/\S/);
        if (first >= 0) put(grid, color, left + first, top + row, line.slice(first).trimEnd(), ink);
      });
    }
    place(catFrame(time + 2.3), 15, 9, 3);
    place(foxFrame(time + 1.1), 174, 8, 1);
    place(owlFrame(time), 72, 0, 2);
    put(grid, color, 112, 20, '=', 4);
    fireFrame(time).split('\n').forEach((line, y) => {
      put(grid, color, 118, y + 2, line, 9);
      if (!color) return;
      for (let x = 0; x < line.length; x++) {
        const ch = line[x];
        color[(y + 2 + CANOPY) * cols + 118 + SIDE + x] = '%@'.includes(ch) ? 8
          : '+*#'.includes(ch) ? 7 : 9;
      }
    });
    for (const [i, [x, y]] of fireflies.entries()) {
      if (grid[y + CANOPY][x + SIDE] !== ' ') continue;
      put(grid, color, x, y, Math.sin(time * 1.2 + i * 2.3) > 0.1 ? '·' : '.', 6);
    }
    return grid.map(row => row.join('')).join('\n');
  };
}
