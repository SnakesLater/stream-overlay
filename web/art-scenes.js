import * as woodlandWatch from './artwork/woodland-watch.js';
import { panorama } from './artwork/scenic-panorama.js';
import * as orbit from './artwork/edge-orbit.ts';
import * as snowTrain from './artwork/snow-panorama.js';
import * as earthrise from './artwork/earthrise-panorama.js';
import * as gauge from './artwork/system-monitor.js';
import * as radar from 'ascii.rest/pieces/radar';
import * as heatmap from './artwork/heatmap.js';
import * as marquee from './artwork/marquee.js';
import * as dnaHelix from './artwork/dna-helix.js';
import * as threeBody from 'ascii.rest/pieces/three-body';
import * as bouncingBalls from './artwork/bouncing-balls.js';
import * as aurora from './artwork/aurora.js';
import * as train from './artwork/train.js';
import * as skyline from './artwork/skyline.js';
import * as lighthouse from './artwork/lighthouse.js';
import * as hilbertCurve from './artwork/hilbert-curve.js';
import * as maze from './artwork/maze.js';
import * as mandelbrot from './artwork/mandelbrot.js';
import * as plasma from './artwork/plasma.js';
import * as reactionDiffusion from 'ascii.rest/pieces/reaction-diffusion';
import * as voronoi from './artwork/voronoi.js';
import * as synthwave from './artwork/synthwave.js';
import * as tvWall from './artwork/tv-wall.js';
import * as highway from './artwork/night-highway.ts';
import * as desert from 'ascii.rest/pieces/desert-night';
import * as storm from 'ascii.rest/pieces/storm-plains';
import * as city from './artwork/tokyo-panorama.js';
import * as fjord from './artwork/fjord-panorama.js';
import * as prismCity from './artwork/prism-city.ts';
import * as lavaWall from './artwork/lava-lounge.js';
import * as saltFlat from './artwork/caldera-prism.js';
import * as ghats from 'ascii.rest/pieces/varanasi-ghats';
import * as wind from 'ascii.rest/pieces/wind';
import * as snake from 'ascii.rest/pieces/snake';
import * as flock from 'ascii.rest/pieces/starlings';
import * as pendulum from 'ascii.rest/pieces/pendulum-wave';
import * as chladni from './artwork/chladni-wall.js';
import * as morse from './artwork/morse.js';
import { ART_ASPECT } from './panel-layout.js';
import { highwayEnds, prismEnds, desertEnds, stormEnds, riverEnds, orbitEnds } from './artwork/landscape-ends.js';

// Compose monochrome pieces into the same viewport as the scenic crops.
function strip(piece, columns, layers, options = {}) {
  const rows = piece.meta.rows;
  return {
    meta: { ...piece.meta, cols: columns, rows, cell: columns / (ART_ASPECT * rows),
      palette: ['#a3e5ce'], ground: '#071318' },
    default() {
      const players = layers.map(() => piece.default(options));
      return (time) => {
        const output = Array.from({ length: rows }, () => Array(columns).fill(' '));
        layers.forEach(({ left, offset = 0, spacing = 1 }, index) => {
          const x = typeof left === 'function' ? left(time) : left;
          const lines = players[index](time + offset).split('\n');
          lines.forEach((line, y) => {
            for (let i = 0; i < line.length; i++) {
              output[y][x + i * spacing] = line[i];
              if (line[i] === '─') {
                for (let gap = 1; gap < spacing; gap++) output[y][x + i * spacing + gap] = '─';
              }
            }
          });
        });
        return output.map(row => row.join('')).join('\n');
      };
    },
  };
}

// The source wraps the snake at column 64. Cut each row just beyond the
// tongue so the whole animal travels together on the wider strip.
const travelingSnake = {
  meta: snake.meta,
  default() {
    const frame = snake.default();
    return time => {
      const lines = frame(time).split('\n');
      const head = Math.floor(50 + time * 6.4); // Initial snout column and speed in the source piece.
      const cut = (head + 4) % snake.meta.cols;
      return lines.map(line => line.slice(cut) + line.slice(0, cut)).join('\n');
    };
  },
};

// Self-contained instruments and sets retain their silhouettes. Each player
// has its own clock; the ten-second TV tuning cycle is spread across the wall.
function bank(piece, count, period) {
  const gap = 2;
  const stride = piece.meta.cols + gap;
  return strip(piece, count * stride - gap, Array.from({ length: count }, (_, i) => ({
    left: i * stride, offset: ((i * (count - 1)) % count) * period / count,
  })), piece.meta.options);
}

const panoramicPieces = [
  heatmap, marquee, bouncingBalls, aurora, train, skyline, lighthouse, maze, plasma, voronoi, synthwave,
].map(piece => ({
  ...piece,
  meta: { ...piece.meta, cell: piece.meta.cols / (ART_ASPECT * piece.meta.rows),
    palette: ['#a3e5ce'], ground: '#071318' },
}));

// Reflect the same simulation at its edges. This joins the spots into a
// continuous pattern without running multiple Gray–Scott solvers per frame.
const reactionStrip = {
  meta: { ...reactionDiffusion.meta, cols: 420, cell: 1.75, palette: ['#a3e5ce'], ground: '#071318' },
  default() {
    const frame = reactionDiffusion.default();
    return t => frame(t).split('\n').map(row => {
      const reflected = [...row].reverse().join('');
      return (row + reflected).repeat(3) + row;
    }).join('\n');
  },
};

// Frame the active, detailed band of each landscape, leaving enough room
// for its setting and moving end pieces without shrinking the main subject.
export const scenes = [
  [orbit, { kind: 'orbit', top: 34, rows: 48, makeEnds: orbitEnds }],
  [desert, { kind: 'desert', top: 24, rows: 54, makeEnds: desertEnds }],
  [storm, { kind: 'storm', top: 19, rows: 58, makeEnds: stormEnds }],
  // Keep the cloud, spire, passing train and first band of river together.
  [prismCity, { kind: 'prism', top: 10, rows: 71, capColumns: 93, horizon: 70, makeEnds: prismEnds }],
  [ghats, { kind: 'river', top: 22, rows: 62, horizon: 60, makeEnds: riverEnds }],
].map(([scene, framing]) => panorama(scene, framing)).concat([
    snowTrain,
    city,
    fjord,
    lavaWall,
    saltFlat,
    earthrise,
    panorama(highway, { kind: 'highway', top: 0, rows: 62, capColumns: 81, horizon: 42, makeEnds: highwayEnds }),
    woodlandWatch,
    ...panoramicPieces,
    tvWall,
    gauge,
    bank(radar, 8, 5),
    dnaHelix,
    bank(threeBody, 4, 6),
    hilbertCurve,
    mandelbrot,
    reactionStrip,
    strip(wind, 280, [7, 74, 141, 208].map((left, i) => ({ left, offset: i * 3.7 }))),
    strip(travelingSnake, 300, [{ left: t => Math.round(236 * Math.min(t / 15, 1)) }]),
    strip(flock, 160, [{ left: t => Math.round(48 - 47 * Math.cos(t * Math.PI / 10)) }]),
    strip(pendulum, 200, [{ left: 1, spacing: 3 }]),
    chladni,
    morse,
  ]).map(scene => ({
    ...scene,
    // Every renderer, including the main-thread fallback, fills the same frame.
    meta: { ...scene.meta, cell: scene.meta.cols / (ART_ASPECT * scene.meta.rows) },
  }));
