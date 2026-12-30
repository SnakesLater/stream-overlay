import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const renderer = html.slice(html.indexOf('function openTerm('), html.indexOf('function snappedLineHeight'));

test('TTFX suppresses the effect cursor restore without swallowing other mode changes', () => {
  let cursor;
  class Terminal {
    parser = { registerCsiHandler: (seq, fn) => {
      assert.equal(seq.prefix, '?');
      assert.equal(seq.final, 'h');
      cursor = fn;
    } };
    open() {}
    write() {}
  }
  const openTerm = vm.runInNewContext(renderer + '\nopenTerm',
    { Terminal, window: { Overlay: { terminalTheme: {} } } });
  openTerm({ id: 'ttfx' }, 95, 24, 32, 1);
  assert.equal(cursor([25]), true);
  assert.equal(cursor([7]), false);
  assert.equal(cursor([25, 7]), false);
});

const chatGrid = vm.runInNewContext(
  html.slice(html.indexOf('function chatGrid('), html.indexOf('function updateSpectrumGrid(')) + '\nchatGrid'
);

test('chat header, wrapped lines and cursor center between consecutive background rows', () => {
  for (const [top, pitch] of [[-37,47], [-25,46.5], [-49,47.5], [-61,48]]) {
    const {shift,start,height} = chatGrid(top,pitch,33,782);
    const header = 33 + 21 + shift;
    assert.ok(Number.isInteger((header - top) / pitch));
    assert.equal(33 + start + pitch / 2, header + pitch);
    assert.ok(Number.isInteger(height / pitch));
    assert.ok(start >= 0 && start + height <= 782);
    assert.ok(start + height + pitch > 782);
    assert.equal(33 + start + height - pitch / 2, header + height);
  }
});

test('the native OBS chat retains its first baseline and fits fifteen whole lines', () => {
  const grid = chatGrid(-37,47,33,782);
  assert.equal(33 + grid.start + 47 / 2,104);
  assert.equal(grid.height,15 * 47);
});

test('a cropped high-DPI glyph layer falls back without replacing healthy or superseded grids', () => {
  for (const [glyphHeight, current, fallback] of [[2280,true,false],[2279,true,false],[1140,true,true],[1140,false,false]]) {
    let disposed = false, refreshed = false;
    const frames = [];
    const Overlay = { terminalTheme: {}, ttfxTerms: {}, emit: name => { refreshed = name === 'ttfx-grid'; } };
    class Terminal {
      parser = { registerCsiHandler() {} };
      open() {}
      write() {}
      loadAddon() {}
    }
    class WebglAddon { dispose() { disposed = true; } }
    const openTerm = vm.runInNewContext(renderer + '\nopenTerm', {
      Terminal, window: { Overlay, WebglAddon }, requestAnimationFrame: fn => frames.push(fn),
    });
    const term = openTerm({ id:'ttfx', querySelector: s => ({height: s === '.xterm-link-layer' ? 2280 : glyphHeight}) },95,24,35,1);
    Overlay.ttfxTerms.bg = {term: current ? term : {}};
    while (frames.length) frames.shift()();
    assert.equal(disposed, fallback);
    assert.equal(refreshed, fallback);
  }
});
