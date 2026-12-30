import * as earthrise from './earthrise.js';
import { wideScene } from './wide-scene.js';
import { cachedOverlay, random, trackedText } from './scenic-details.js';

export function spacePhrase(seed = 0) {
  if ((Number(seed) >>> 0) === 0) return ['SEE YOU,', 'SPACE COWBOY...'];
  const next = random(seed), pick = values => values[Math.floor(next() * values.length)];
  if (next() < 0.4) return ['SEE YOU,', pick(['SPACE COWBOY...', 'COSMIC WANDERER...', 'STAR TRAVELER...', 'LUNAR DREAMER...'])];
  return [pick(['CHASE YOUR', 'FIND YOUR', 'FOLLOW YOUR', 'SEEK YOUR']),
    pick(['DISTANT STAR...', 'COSMIC HORIZON...', 'WILD COMET...', 'STELLAR DREAM...', 'SILVER MOON...'])];
}

function lettering({ options }) {
  const phrase = spacePhrase(options?.seed);
  const title = cachedOverlay(ctx => {
    ctx.save(); ctx.translate(1090, 0); ctx.rotate(-0.035);
    trackedText(ctx, phrase[0], 0, 65, 28, 690, { tracking: 3.8 });
    trackedText(ctx, phrase[1], 10, 113, 64, 710, { tracking: 2.8 });
    ctx.strokeStyle = '#8e596a'; ctx.globalAlpha = 0.7; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(15, 126); ctx.lineTo(460, 126); ctx.stroke();
    ctx.restore();
  }, { x: 1070, y: 20, width: 760, height: 125 });
  return (ctx, width, height, time) => {
    ctx.save();
    ctx.translate(0, Math.sin(time * 0.35) * height / 206 * 1.4);
    title(ctx, width, height);
    ctx.restore();
  };
}

const scene = wideScene(earthrise, 3, 60, 64, lettering);
export const meta = scene.meta;
export default scene.default;
