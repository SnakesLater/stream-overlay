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
      for (let x = 0; x < 200; x++) {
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
