import assert from 'node:assert/strict';
import test from 'node:test';
import * as caldera from '../web/artwork/caldera-prism.js';
import * as salt from '../web/artwork/salt-flat.ts';
import * as earth from '../web/artwork/earthrise-panorama.js';
import * as snow from '../web/artwork/snow-panorama.js';
import { villageBases } from '../web/artwork/snow-train.ts';
import { scenes } from '../web/art-scenes.js';
import { cachedOverlay } from '../web/artwork/scenic-details.js';

test('the caldera card retains the complete prism and mirrored volcano frames', () => {
  const render = caldera.default({ seed: 17 }), color = new Uint8Array(caldera.meta.cols * caldera.meta.rows);
  const original = salt.default(), saltColor = new Uint8Array(200 * 100);
  for (const time of [0, 7, 14]) {
    const lines = render(time, { color }).split('\n'), native = original(time, { color: saltColor }).split('\n');
    assert.equal(lines.length, 100);
    assert.ok(color.every(index => index < caldera.meta.palette.length));
    for (let y = 0; y < 100; y++) {
      assert.equal(lines[y].length, 440);
      assert.equal(lines[y].slice(0, 120), [...lines[y].slice(320)].reverse().join(''));
      // Both seams begin in the volcano palette and reach the untouched prism.
      for (const x of [120, 319]) assert.ok(color[y * 440 + x] >= salt.meta.palette.length);
      for (let x = 40; x < 160; x++) {
        assert.equal(lines[y][120 + x], native[y][x]);
        assert.equal(color[y * 440 + 120 + x], saltColor[y * 200 + x]);
      }
    }
  }
});

test('lava hue changes between seeded appearances and stays fixed during one visit', () => {
  const hues = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const render = caldera.default({ seed });
    hues.add(render.appearance.lavaHue);
    const chosen = render.appearance.lavaHue;
    render(0); render(4);
    assert.equal(render.appearance.lavaHue, chosen);
  }
  assert.equal(hues.size, 4);
  assert.equal(caldera.default({ seed: 27 }).appearance.lavaHue, caldera.default({ seed: 27 }).appearance.lavaHue);
});

test('space phrases retain a readable grammar, vary by visit, and reproduce by seed', () => {
  assert.deepEqual(earth.spacePhrase(0), ['SEE YOU,', 'SPACE COWBOY...']);
  const phrases = new Set();
  for (let seed = 1; seed < 100; seed++) {
    const phrase = earth.spacePhrase(seed);
    assert.deepEqual(phrase, earth.spacePhrase(seed));
    assert.match(phrase[0], /^(SEE YOU,|CHASE YOUR|FIND YOUR|FOLLOW YOUR|SEEK YOUR)$/);
    assert.ok(phrase[1].endsWith('...') && phrase[1].length <= 21);
    phrases.add(phrase.join(' '));
  }
  assert.ok(phrases.size >= 15);
});

test('the far right lunar end is open space instead of a disconnected moon shelf', () => {
  const frame = earth.default({ seed: 0 }), color = new Uint8Array(earth.meta.cols * earth.meta.rows);
  const rows = frame(0, { color }).split('\n');
  const sky = rows.slice(-12).map(row => row.slice(-65)).join('');
  assert.ok([...sky].filter(ch => ch !== ' ').length / sky.length < 0.04);
});

test('snow framing ends at the middle house base and the right mountain has a descending shoulder', () => {
  assert.equal(snow.meta.camera.bottom - 1, villageBases[1]);
  assert.ok(snow.meta.camera.top < 12);
  const color = new Uint8Array(snow.meta.cols * snow.meta.rows);
  const rows = snow.default()(0, { color }).split('\n');
  const { left, width } = snow.meta.sourceColumns;
  const brightness = x => {
    let value = 0;
    for (let y = 8; y < 15; y++) {
      const coverage = [0, 0.3, 0.6, 1][' ·•●'.indexOf(rows[y][x])];
      const ink = snow.meta.palette[color[y * snow.meta.cols + x]];
      value += [1, 3, 5].reduce((sum, offset) => sum + parseInt(ink.slice(offset, offset + 2), 16) * coverage, 0) / (3 * 255 * 7);
    }
    return value;
  };
  assert.ok(brightness(left + width + 38) > brightness(snow.meta.cols - 5) + 0.06);
});

test('the combined card appears once in rotation and preserves both old pin aliases', () => {
  assert.equal(scenes.length, 38);
  const combined = scenes.filter(scene => scene.meta.name === 'salt flat');
  assert.equal(combined.length, 1);
  assert.ok(combined[0].meta.aliases.includes('volcano-night'));
  assert.equal(scenes.filter(scene => scene.meta.name === 'volcano night').length, 0);
});

test('sign and title textures are reused across frames and rebuilt only for a new pixel density', () => {
  const original = globalThis.OffscreenCanvas;
  const sizes = [], draws = [];
  let bakes = 0;
  globalThis.OffscreenCanvas = class {
    constructor(width, height) { sizes.push([width, height]); }
    getContext() { return { scale() {}, translate() {} }; }
  };
  try {
    const paint = cachedOverlay(() => bakes++, { x: 1070, y: 20, width: 760, height: 125 });
    const ctx = { drawImage: (...args) => draws.push(args) };
    paint(ctx, 1854, 206); paint(ctx, 1854, 206);
    assert.equal(bakes, 1); assert.equal(draws.length, 2);
    assert.deepEqual(sizes, [[760, 125]]);
    paint(ctx, 3708, 412); paint(ctx, 3708, 412);
    assert.equal(bakes, 2); assert.deepEqual(sizes[1], [1520, 250]);
  } finally {
    if (original === undefined) delete globalThis.OffscreenCanvas;
    else globalThis.OffscreenCanvas = original;
  }
});

test('wide landscapes keep complete native rows across the former joins', () => {
  for (const [i,cols,rows] of [[0,360,48],[1,360,54],[2,360,58],[3,386,71],[4,360,62],
    [5,360,72],[7,360,59],[10,398,60],[11,522,62]]) {
    const scene=scenes[i], frame=scene.default({seed:0}), color=new Uint8Array(cols*rows);
    assert.equal(scene.meta.cols,cols);
    assert.equal(scene.meta.rows,rows);
    for (const t of [0, 4.1]) {
      color.fill(255);
      const lines=frame(t,{color}).split('\n');
      assert.equal(lines.length,rows,scene.meta.name);
      assert.ok(lines.every(row=>row.length===cols),scene.meta.name);
      assert.ok(color.every(index=>index<scene.meta.palette.length),scene.meta.name);
    }
  }
});

test('snow train crosses the old left boundary on one clock and clears the viaduct',()=>{
  const frame=snow.default({seed:0}), {cols,rows,camera}=snow.meta;
  const color=new Uint8Array(cols*rows);
  function coaches(t,x0,x1){
    const lines=frame(t,{color}).split('\n');
    let count=0;
    for(let y=42-camera.top;y<=48-camera.top;y++)for(let x=x0;x<x1;x++){
      const ink=color[y*cols+x];
      if (lines[y][x]!==' ' && ink>=18 && ink<=21) count++;
    }
    return count;
  }
  assert.ok(coaches(0,130,244)>25);
  assert.ok(coaches(14,40,80)>12);
  assert.ok(coaches(31,0,65)>12);
  assert.equal(coaches(42,0,250),0);
  assert.ok(coaches(53,210,250)>8);
});

test('Tokyo keeps the entire native alley between independent street facades', async () => {
  const alley = await import('ascii.rest/pieces/tokyo-rain');
  const scene = scenes.find(s => s.meta.name === 'tokyo rain');
  const native = alley.default(), frame = scene.default({seed: 4});
  const {cols, rows, sourceColumns: {left, width}} = scene.meta;
  const narrow = new Uint8Array(width*rows), full = new Uint8Array(cols*rows);
  for (const time of [0, 5]) {
    const original = native(time,{color:narrow}).split('\n');
    const lines = frame(time,{color:full}).split('\n');
    for (let y=0; y<rows; y++) {
      assert.equal(lines[y].length,cols);
      assert.equal(lines[y].slice(left,left+width), original[y]);
      assert.deepEqual(full.subarray(y*cols+left,y*cols+left+width), narrow.subarray(y*width,(y+1)*width));
    }
  }
  assert.equal(typeof frame.paint, 'function');
});

test('the passing engine occludes the station then restores the platform', () => {
  const frame = scenes.find(s => s.meta.name === 'train').default();
  const platform = t => frame(t).split('\n').slice(14,23).map(line=>line.slice(247,281)).join('\n');
  const empty = platform(0);
  assert.match(empty,/▀▀ ▀▀/);
  assert.notEqual(platform(9),empty);
  assert.equal(platform(13),empty);
});

test('the synthwave floor reaches both edges and diffusion grows independently across the strip', () => {
  const grid = scenes.find(s => s.meta.name === 'synthwave').default()(0).split('\n').slice(-7);
  for (const line of grid) {
    assert.match(line.slice(0,32),/\S/);
    assert.match(line.slice(-32),/\S/);
  }
  const field = scenes.find(s => s.meta.name === 'reaction diffusion');
  const frame = field.default({seed:4});
  const first = frame(0);
  assert.notEqual(frame(.2),first);
  const lines=first.split('\n');
  assert.equal(lines.length,field.meta.rows);
  assert.ok(lines.every(row => row.length===field.meta.cols));
  const regions=Array.from({length:6},(_,i)=>lines.map(row=>row.slice(i*45,i*45+45)).join(''));
  assert.equal(new Set(regions).size,6);
  assert.ok(regions.every(region=>region.trim().length>0));
});

test('Night Highway alternates the motel and fuel stop at equal intervals', () => {
  const scene = scenes.find(s => s.meta.name === 'night highway');
  const { cols, rows, loop } = scene.meta;
  const frame = scene.default({seed:0});
  function landmarks(time) {
    const color = new Uint8Array(cols * rows);
    const lines = frame(time, {color}).split('\n');
    const fuel = [], motel = [], pumps = [];
    for (let y=0; y<rows; y++) for (let x=0; x<cols; x++) {
      if (lines[y][x] !== '●') continue;
      const ink = color[y*cols+x];
      // Teal lettering and coral lettering above the horizon, warm lamps below.
      if (y<42 && x<cols/2 && ink===27) fuel.push(x);
      if (y<42 && x>cols/2 && ink===25) motel.push(x);
      if (y>=42 && x<210 && ink>=16 && ink<=18) pumps.push(x);
    }
    return {fuel, motel, pumps};
  }
  const motel = landmarks(0), fuel = landmarks(loop/2);
  const passingMotel = landmarks(5/12), passingFuel = landmarks(loop/2+5/12);
  assert.ok(motel.motel.length>0 && fuel.fuel.length>0 && fuel.pumps.length>0);
  assert.ok(passingMotel.motel.length>motel.motel.length);
  assert.ok(Math.min(...passingMotel.motel)>Math.min(...motel.motel));
  for (const key of ['fuel','pumps']) {
    assert.ok(passingFuel[key].length>fuel[key].length, key+' grows on approach');
    assert.ok(Math.max(...passingFuel[key])<Math.max(...fuel[key]));
  }
  assert.equal(motel.fuel.length + motel.pumps.length,0);
  assert.equal(fuel.motel.length,0);
  assert.ok(landmarks(loop/2+0.75).pumps.length>0, 'pumps pass just behind the sign');
  for(const t of [1.25,loop/2+1.25]) {
    assert.deepEqual(landmarks(t),{fuel:[],motel:[],pumps:[]});
  }
  assert.deepEqual(landmarks(loop),motel);
  assert.deepEqual(landmarks(loop*1.5),fuel);
});
