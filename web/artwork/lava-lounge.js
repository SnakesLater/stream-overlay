// Each lamp has its own wax cycle. Sample soft merging droplets on the same
// four-level dot grid as the panoramas, with no extra animation clock.
const width = 36, count = 15, rows = 60, cols = width * count;
const wax = ['#55efdb','#80aaff','#c690ff','#ff75ae','#ff9156','#ffd678'];
export const meta = {
  name: 'lava wall', aliases: ['lava-lounge'], category: 'scenes', halftone: true, clearGaps: true,
  cols, rows, cell: 1, fps: 12, ground: '#090b17',
  palette: [...wax, '#48516c', '#bacbe2', '#202a44'],
};
export default function lamps({seed = 0} = {}) {
  const glass = Array.from({length: count}, (_, i) => ({
    ink: (i + seed % wax.length) % wax.length,
    phase: i * 2.4 + seed % 17, speed: .32 + .025 * (i % 5),
  }));
  return (time, {color} = {}) => {
    const lines = Array.from({length: rows}, () => '');
    for (const [i, lamp] of glass.entries()) {
      const t = time * lamp.speed + lamp.phase;
      const drops = [0, 2.1, 4.2].map((p, j) => ({
        x: Math.sin(t * 1.4 + p) * 3, y: 28 + Math.cos(t + p) * 18,
        radius: [21, 12, 31][j],
      }));
      for (let y = 0; y < rows; y++) {
        const edge = 5 + Math.min(y - 7, 31) * .21 - Math.max(0, y - 38) * .55;
        for (let col = 0; col < width; col++) {
          const x = col - 17.5, d = Math.abs(x);
          let level = 0, ink = lamp.ink;
          if (y === 56 || y === 58) { ink = 6; level = y === 56 ? 2 : 1; }
          else if (y >= 7 && y <= 47 && d <= edge) {
            let heat = 12 / (49 - y) + 4 / (y - 5);
            for (const drop of drops) heat += drop.radius / (1 + (x-drop.x)**2 + ((y-drop.y)*.78)**2);
            level = heat > 2 ? 3 : heat > 1.25 ? 2 : 1;
            if (edge - d < 1) { ink = x < 0 ? 7 : 6; level = 2; }
          } else if ((y >= 3 && y < 7 && d < 5) || (y >= 48 && y < 56 && d < 5 + (y-48)*.65)) {
            ink = x < -2 ? 7 : 6; level = y === 48 || y === 6 ? 3 : 2;
          } else if (y > 6 && y < 48 && d < edge + 3) { ink = 8; level = 2; }
          lines[y] += ' ·•●'[level];
          if (color) color[y*cols + i*width + col] = ink;
        }
      }
    }
    return lines.join('\n');
  };
}
