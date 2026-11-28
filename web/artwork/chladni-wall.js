import * as chladni from 'ascii.rest/pieces/chladni';

const COUNT = 9, GAP = 2;
const { cols, rows } = chladni.meta;
const columns = COUNT * (cols + GAP) - GAP;
export const meta = {
  ...chladni.meta, cols: columns, cell: columns / (10 * rows),
  palette: ['#a3e5ce'], ground: '#071318',
};

export default function chladniWall() {
  // Absolute-time frames share the expensive grain-trip setup. Three phases
  // fill nine close plates without multiplying the physics work by three.
  const frame = chladni.default();
  const order = [0, 1, 2, 1, 2, 0, 2, 0, 1];
  return time => {
    const phases = [0, 5, 10].map(offset => frame(time + offset).split('\n'));
    return Array.from({ length: rows }, (_, y) =>
      order.map(phase => phases[phase][y]).join(' '.repeat(GAP))).join('\n');
  };
}
