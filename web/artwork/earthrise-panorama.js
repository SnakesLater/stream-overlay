import * as earthrise from 'ascii.rest/pieces/earthrise';
import { panorama } from './scenic-panorama.js';
import { cachedOverlay, hash, mix, noise, random, trackedText } from './scenic-details.js';

export function spacePhrase(seed = 0) {
  if ((Number(seed) >>> 0) === 0) return ['SEE YOU,', 'SPACE COWBOY...'];
  const next = random(seed), pick = values => values[Math.floor(next() * values.length)];
  if (next() < 0.4) return ['SEE YOU,', pick(['SPACE COWBOY...', 'COSMIC WANDERER...', 'STAR TRAVELER...', 'LUNAR DREAMER...'])];
  return [pick(['CHASE YOUR', 'FIND YOUR', 'FOLLOW YOUR', 'SEEK YOUR']),
    pick(['DISTANT STAR...', 'COSMIC HORIZON...', 'WILD COMET...', 'STELLAR DREAM...', 'SILVER MOON...'])];
}

function lunarEnds({ source, sourceColor, ground, top, rows, cols, left, right, options }) {
  const seed = options?.seed ?? 0, next = random(seed), phrase = spacePhrase(seed);
  function edgeHeight(side) {
    for (let y = 30; y < top + rows - 1; y++) {
      let rock = 0;
      for (let dx = 0; dx < 4; dx++) {
        const x = side ? 199 - dx : dx;
        if (sourceColor[y * 200 + x] < 12 && /[•●]/u.test(source[y][x])) rock++;
      }
      if (rock >= 2) return y;
    }
    return top + rows;
  }
  const edges = [edgeHeight(0), edgeHeight(1)];
  function ridge(x) {
    const distance = x < 0 ? -x : x - 199;
    return x < 0 ? edges[0] + 1.8 * Math.sin(distance / 15) + distance * distance * 0.001
      : edges[1] + distance * 0.65 + (distance / 35) ** 2 * 4;
  }
  const title = cachedOverlay(ctx => {
    ctx.save(); ctx.translate(1090, 0); ctx.rotate(-0.035);
    trackedText(ctx, phrase[0], 0, 65, 28, 690, { tracking: 3.8 });
    trackedText(ctx, phrase[1], 10, 113, 64, 710, { tracking: 2.8 });
    ctx.strokeStyle = '#8e596a'; ctx.globalAlpha = 0.7; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(15, 126); ctx.lineTo(460, 126); ctx.stroke();
    ctx.restore();
  }, { x: 1070, y: 20, width: 760, height: 125 });
  const stars = [];
  for (let i = 0; i < 100 && stars.length < 22; i++) {
    const column = i % 2 ? right + next() * (cols - right) : next() * left;
    const y = 5 + next() * 155, worldY = top + y / 206 * rows;
    if (worldY >= ridge(column - left) - 1) continue;
    stars.push({ x: column / cols * 1854, y, size: 0.9 + next() * 1.2, phase: next() * Math.PI * 2, speed: 0.45 + next() * 0.8 });
  }
  return {
    sample(x, y) {
      const edge = ridge(x), grain = noise(x * 0.8, y * 0.8);
      if (y < edge) return hash(x + (seed & 65535), y) > 0.997 ? [0.28, 0.36, 0.52] : ground;
      const distance = y - edge;
      let value = 0.12 + grain * 0.12 + Math.exp(-distance / 2.2) * 0.09;
      const cx = Math.floor(x / 23) * 23 + 11, cy = edge + 8 + hash(Math.floor(x / 23), 76) * 15;
      const bowl = Math.hypot((x - cx) / 1.6, y - cy);
      if (bowl < 4.5) value *= 0.4 + bowl * 0.09;
      else if (bowl < 5.3 && x < cx) value += 0.12;
      return mix(ground, [value * 1.05, value, value * 0.94], 0.9);
    },
    paint(ctx, width, height, time) {
      ctx.save(); ctx.scale(width / 1854, height / 206);
      for (const star of stars) {
        ctx.globalAlpha = 0.28 + 0.7 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase)) ** 2;
        ctx.fillStyle = '#d5e6ff';
        ctx.fillRect(star.x - star.size / 2, star.y - star.size / 2, star.size, star.size);
        if (star.size > 1.7) {
          ctx.globalAlpha *= 0.45;
          ctx.fillRect(star.x - 3, star.y - 0.45, 6, 0.9);
          ctx.fillRect(star.x - 0.45, star.y - 3, 0.9, 6);
        }
      }
      ctx.restore();
      ctx.save(); ctx.translate(0, Math.sin(time * 0.35) * height / 206 * 1.4);
      title(ctx, width, height); ctx.restore();
    },
  };
}

const scene = panorama(earthrise, { kind: 'moon', top: 3, rows: 60,
  leftColumns: 64, rightColumns: 134, makeEnds: lunarEnds });
export const meta = scene.meta;
export default scene.default;
