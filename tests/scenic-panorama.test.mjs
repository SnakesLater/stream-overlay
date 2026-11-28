import assert from 'node:assert/strict';
import test from 'node:test';
import { panorama } from '../web/artwork/scenic-panorama.js';

function source(width = 8) {
  let starts = 0, calls = 0;
  const height = 100;
  const lines = time => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) =>
    ' ·•●'[(x + y + Math.floor(time)) % 4]).join(''));
  const piece = {
    meta: { cols: width, rows: height, name: 'fixture', note: 'A native scene', cell: 1,
      palette: ['#101830', '#8a9cc4', '#ffe7b0'], ground: '#04060c' },
    default() {
      starts++;
      return (time, { color }) => {
        calls++;
        for (let i = 0; i < color.length; i++) color[i] = (i + Math.floor(time)) % 3;
        return lines(time).join('\n');
      };
    },
  };
  return { piece, lines, counts: () => ({ starts, calls }) };
}

test('panoramic framing preserves the source image and evaluates only one source per frame', () => {
  const original = source(), scene = panorama(original.piece, { kind: 'desert', top: 12, rows: 76 });
  const frame = scene.default(), color = new Uint8Array(scene.meta.cols * scene.meta.rows);
  const a = frame(0, { color }).split('\n');
  const b = frame(7, { color }).split('\n'), { left, width } = scene.meta.sourceColumns;
  assert.deepEqual(original.counts(), { starts: 1, calls: 2 });
  assert.ok(width / scene.meta.cols >= 0.5 && width / scene.meta.cols <= 0.7);
  for (let y = 0; y < scene.meta.rows; y++) {
    assert.equal(a[y].length, scene.meta.cols);
    assert.equal(b[y].slice(left, left + width), original.lines(7)[12 + y]);
    assert.equal(b[y][left - 1], original.lines(7)[12 + y][0], 'left seam meets the live source');
    assert.equal(b[y][left + width], original.lines(7)[12 + y][width - 1], 'right seam meets the live source');
    for (let x = 0; x < width; x++)
      assert.equal(color[y * scene.meta.cols + left + x], ((12 + y) * width + x + 7) % 3);
    assert.equal(color[y * scene.meta.cols + left - 1], color[y * scene.meta.cols + left]);
    assert.equal(color[y * scene.meta.cols + left + width], color[y * scene.meta.cols + left + width - 1]);
  }
});

test('every landscape extension produces complete native samples within its palette', () => {
  for (const kind of ['orbit', 'lava', 'desert', 'storm', 'prism', 'river', 'fjord', 'highway']) {
    const scene = panorama(source().piece, { kind, top: 0, rows: 80 });
    const color = new Uint8Array(scene.meta.cols * scene.meta.rows);
    const lines = scene.default()(0, { color }).split('\n');
    assert.equal(lines.length, scene.meta.rows, kind);
    assert.ok(lines.every(line => line.length === scene.meta.cols && /^[ ·•●]+$/.test(line)), kind);
    assert.ok(color.every(value => value < scene.meta.palette.length), kind);
  }
});

test('authored asymmetric ends use the first source frame without an extra source evaluation', () => {
  const original = source();
  let setups = 0, paints = 0;
  const scene = panorama(original.piece, { kind: 'desert', top: 4, rows: 3,
    leftColumns: 2, rightColumns: 5,
    makeEnds(context) {
      setups++;
      assert.equal(context.options.seed, 17);
      assert.equal(context.source[4], original.lines(0)[4]);
      return { sample: () => [0.03, 0.05, 0.08], paint: () => paints++ };
    },
  });
  const frame = scene.default({ seed: 17 }), color = new Uint8Array(scene.meta.cols * scene.meta.rows);
  assert.equal(setups, 0);
  for (const time of [0, 1]) {
    const rows = frame(time, { color }).split('\n');
    assert.ok(rows.every(row => row.length === 15));
    for (let y = 0; y < 3; y++) assert.equal(rows[y].slice(2, 10), original.lines(time)[4 + y]);
  }
  frame.paint({}, 1854, 206, 1);
  assert.equal(paints, 1); assert.equal(setups, 1);
  assert.deepEqual(original.counts(), { starts: 1, calls: 2 });
});

test('empty authored sky retains the source ground instead of an artificial dotted veil', () => {
  const original = source(200);
  original.piece.default = () => (_time, { color }) => {
    color.fill(0); return Array(100).fill(' '.repeat(200)).join('\n');
  };
  const scene = panorama(original.piece, { kind: 'moon', top: 0, rows: 40, horizon: 37,
    makeEnds: () => ({ sample: () => [4 / 255, 6 / 255, 12 / 255] }),
  });
  const { left, width } = scene.meta.sourceColumns;
  const sky = scene.default()(0, { color: new Uint8Array(scene.meta.cols * scene.meta.rows) })
    .split('\n').slice(0, 20).map(line => line.slice(0, left) + line.slice(left + width)).join('');
  assert.ok([...sky].filter(value => value !== ' ').length / sky.length < 0.025,
    'empty space should stay empty');
});

test('the ends follow current source light instead of retaining the first frame', () => {
  const original = source(200), scene = panorama(original.piece, { kind: 'prism', top: 32, rows: 34 });
  const frame = scene.default(), colors = new Uint8Array(scene.meta.cols * scene.meta.rows);
  const a = frame(0, { color: colors }), first = colors.slice();
  const b = frame(1, { color: colors }), { left } = scene.meta.sourceColumns;
  const outer = values => Array.from({ length: scene.meta.rows }, (_, y) =>
    [...values.slice(y * scene.meta.cols, y * scene.meta.cols + left - 4)]).flat();
  assert.notDeepEqual(outer(first), outer(colors));
  assert.notEqual(a, b);
  assert.deepEqual(original.counts(), { starts: 1, calls: 2 });
});

test('cached lava shelves retain moving wax without changing the source or still wall', () => {
  const original = source(200);
  original.piece.default = () => (_time, { color }) => {
    color.fill(0); return Array(100).fill(' '.repeat(200)).join('\n');
  };
  const scene = panorama(original.piece, { kind: 'lava', top: 7, rows: 66 });
  const frame = scene.default(), color = new Uint8Array(scene.meta.cols * scene.meta.rows);
  const first = frame(0, { color }).split('\n');
  const later = frame(3, { color }).split('\n'), ink = color.slice();
  assert.notDeepEqual(first, later, 'the added lamps animate even with a still, unlit source');
  assert.equal(first[28 - 7], later[28 - 7], 'the wall between shelves remains still');
  assert.deepEqual(frame(3, { color }).split('\n'), later, 'the same scene time produces the same wax');
  assert.deepEqual(color, ink);
});

test('departing train windows continue into the left end using bounded edge history', () => {
  const original = source(200);
  original.piece.meta.palette = ['#04060c', '#d83a20', '#8caccf'];
  let calls = 0;
  original.piece.default = () => (time, { color }) => {
    calls++; color.fill(0);
    const lines = Array.from({ length: 100 }, () => Array(200).fill(' '));
    if (time >= 0.5 && time <= 1.5) for (let y = 42; y <= 48; y++) {
      lines[y][0] = '●'; color[y * 200] = 1;
    }
    return lines.map(line => line.join('')).join('\n');
  };
  const scene = panorama(original.piece, { kind: 'snow', top: 31, rows: 32,
    makeEnds: () => ({ sample: () => [0.02, 0.04, 0.08] }),
  });
  const frame = scene.default(), color = new Uint8Array(scene.meta.cols * scene.meta.rows);
  const x = scene.meta.sourceColumns.left - 7;
  const red = () => Array.from({ length: 7 }, (_, y) => color[(42 + y - 31) * scene.meta.cols + x]).filter(ink => ink === 1).length;
  for (let i = 0; i <= 24; i++) frame(i / 12, { color });
  assert.ok(red() >= 5, 'windows that left the source a second earlier remain visible in the end');
  for (let i = 25; i <= 36; i++) frame(i / 12, { color });
  assert.equal(red(), 0, 'passed windows leave without a frozen ghost');
  const farX = scene.meta.sourceColumns.left - 70;
  const distantRed = () => Array.from({ length: 7 }, (_, y) =>
    color[(42 + y - 31) * scene.meta.cols + farX]).filter(ink => ink === 1).length;
  for (let i = 37; i <= 132; i++) frame(i / 12, { color });
  assert.ok(distantRed() >= 5, 'windows keep moving through the wider end after ten seconds');
  for (let i = 133; i <= 150; i++) frame(i / 12, { color });
  assert.equal(distantRed(), 0, 'the outer end also clears after the train passes');
  frame(0, { color });
  assert.equal(red(), 0, 'restarting the scene clears old history');
  assert.equal(distantRed(), 0);
  assert.equal(calls, 152, 'history must not run additional source simulations');
});
