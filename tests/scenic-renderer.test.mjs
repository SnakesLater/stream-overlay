import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const code = readFileSync(new URL('../web/scenic-renderer.js', import.meta.url), 'utf8').replaceAll('export function', 'function');
function harness() {
  let field, draws = 0, playing = false, destroyed = false, interval, tick;
  class Surface {
    constructor(width, height) { this.width = width; this.height = height; field = this; }
    getContext() {
      return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: image => { this.pixels = image.data.slice(); } };
    }
  }
  const context = { imageSmoothingEnabled: true, drawImage: () => draws++ };
  const canvas = { getContext: () => context };
  const scope = vm.createContext({ OffscreenCanvas: Surface, Uint8Array,
    setInterval: (fn,ms) => { playing = true;tick=fn;interval=ms;return 1; }, clearInterval: () => { playing = false; destroyed = true; } });
  const api = vm.runInContext(code + ';({createScenicRenderer,mountScenic})', scope);
  const scene = { meta: { cols: 2, rows: 2, palette: ['#a0c0e0'], ground: '#102030', cell: 1 },
    default: () => () => ' ·\n•●' };
  return { api, canvas, context, scene, field: () => field, draws: () => draws,
    playing: () => playing, destroyed: () => destroyed, interval:()=>interval, tick:()=>tick() };
}

test('native sample coverage produces opaque colors and crisp DPR-scaled output', () => {
  const h = harness(), renderer = h.api.createScenicRenderer(h.canvas, h.scene, { width: 20, height: 12, scale: 2 });
  renderer.render(0);
  assert.equal(h.canvas.width, 40); assert.equal(h.canvas.height, 24);
  assert.equal(h.context.imageSmoothingEnabled, false);
  assert.deepEqual([...h.field().pixels], [16,32,48,255, 59,80,101,255, 102,128,154,255, 160,192,224,255]);
  assert.equal(h.draws(), 1, 'one image copy paints the entire frame');
});

test('the whole image follows live end colors and option reset refreshes the source', () => {
  const h = harness();
  h.scene.default = options => time => options?.reset || time ? '●●\n●●' : '  \n  ';
  const renderer = h.api.createScenicRenderer(h.canvas, h.scene, { width: 20, height: 12 });
  renderer.render(0); renderer.render(1);
  assert.deepEqual([...h.field().pixels.slice(0, 8)], [160,192,224,255,160,192,224,255]);
  renderer.reset({}); renderer.render(0);
  assert.deepEqual([...h.field().pixels.slice(0, 8)], [16,32,48,255,16,32,48,255]);
});

test('the main-thread scenic fallback starts, pauses and destroys its only animation timer', () => {
  const h = harness(), player = h.api.mountScenic(h.canvas, h.scene, { width: 20, height: 12 });
  assert.equal(h.draws(), 1); assert.equal(h.playing(), false);
  player.setPlaying(true); assert.equal(h.playing(), true);
  player.setPlaying(false); assert.equal(h.playing(), false);
  player.setPlaying(true); player.destroy(); assert.equal(h.playing(), false); assert.equal(h.destroyed(), true);
});

test('scene decorations paint after the bitmap and reset with the same options', () => {
  const h = harness(), calls = [];
  h.scene.default = options => {
    const frame = () => ' ·\n•●';
    frame.paint = (ctx, width, height, time) => calls.push({ ctx, width, height, time, seed: options.seed, draws: h.draws() });
    return frame;
  };
  const renderer = h.api.createScenicRenderer(h.canvas, h.scene, { width: 20, height: 12, scale: 2, options: { seed: 17 } });
  renderer.render(3);
  assert.deepEqual(calls[0], { ctx: h.context, width: 40, height: 24, time: 3, seed: 17, draws: 1 });
  renderer.reset({ seed: 23 }); renderer.render(0);
  assert.equal(calls[1].seed, 23); assert.equal(calls[1].draws, 2);
});
test('the console can opt into capped 30fps without changing the ordinary 12fps clock',()=>{
 for(const[fps,expected]of[[30,30],[60,12],[undefined,12]]){
  const h=harness(),times=[];h.scene.default=()=>{const frame=()=> ' ·\n•●';frame.paint=(_ctx,_w,_h,t)=>times.push(t);return frame;};
  const player=h.api.mountScenic(h.canvas,h.scene,{width:20,height:12,fps});player.setPlaying(true);assert.equal(h.interval(),1000/expected);h.tick();assert.equal(times.at(-1),1/expected);player.setPlaying(false);assert.equal(h.playing(),false);player.destroy();
 }
});

test('a gap between lava lamps clears previous ink without dimming the glass',()=>{
  const h=harness();
  h.scene.meta.clearGaps=true;
  let clears=0;
  h.context.clearRect=()=>clears++;
  const renderer=h.api.createScenicRenderer(h.canvas,h.scene,{width:20,height:12});
  renderer.render(0);
  assert.deepEqual([...h.field().pixels].filter((_,i)=>i%4===3),[0,255,255,255]);
  assert.equal(clears,1);
});
