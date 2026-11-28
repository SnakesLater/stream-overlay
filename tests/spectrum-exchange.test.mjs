import assert from 'node:assert/strict';
import test from 'node:test';
import { spectrumExchangePlan, spectrumExchangeFrame, SPECTRUM_EXCHANGE } from '../web/spectrum-exchange.js';
import { createSpectrum } from '../web/spectrum.js';
import { createSpectrumChooser, spectrumOptions } from '../web/spectrum-options.js';
import { spectrumGrid } from '../web/panel-layout.js';

const track = { status: 'playing', artist: 'An Artist Name', title: 'A longer song title with many letters' };
const grid = spectrumGrid({ left: -38, width: 1995, cols: 95 });
const colors = { white: '#ffffff', teal: '#14b9b5', amber: '#be3f50', ink: '#0e091d' };
const atReverse = (p, k) => spectrumExchangeFrame(p, p.artistHold + p.travel + p.titleHold + (k + 0.25) / SPECTRUM_EXCHANGE.columnsPerSecond);

test('exchange rests at the requested sides, reverses at the character-count handoff and returns completely', () => {
  const p = spectrumExchangePlan(track, 45), a = p.artist.length, t = p.title.length;
  assert.deepEqual([spectrumExchangeFrame(p, 0).artist, spectrumExchangeFrame(p, 0).title], [0, 45]);
  const titleRest = spectrumExchangeFrame(p, p.artistHold + p.travel + 1);
  assert.deepEqual([titleRest.artist, titleRest.title, titleRest.moving], [-a, 45 - t, false]);
  const gate = t - a;
  assert.equal(atReverse(p, gate - 1).artistVisible, 0);
  assert.equal(atReverse(p, gate).titleVisible, a);
  assert.equal(atReverse(p, gate).artistVisible, 0);
  assert.equal(atReverse(p, gate + 1).artistVisible, 1);
  assert.equal(atReverse(p, gate + 1).titleVisible, a - 1);
  const returned = spectrumExchangeFrame(p, p.cycleSeconds + 1);
  assert.deepEqual([returned.artist, returned.title, returned.phase], [0, 45, 'artist']);
  assert.ok(p.seconds >= p.cycleSeconds + 2, 'ordinary visits include a visible returned-artist hold');
});
test('spaces and Unicode graphemes count as slots; a shorter title starts the artist return immediately', () => {
  const p = spectrumExchangePlan({ status: 'playing', artist: 'A 👩🏽‍🚀 B', title: 'Café e\u0301 and a long title' }, 45);
  assert.equal(p.artist.length, 5);
  assert.equal(p.title.filter(c => c === 'e\u0301').length, 1);
  assert.equal(atReverse(p, p.title.length - p.artist.length).titleVisible, 5);
  const shorter = spectrumExchangePlan({ status: 'playing', artist: 'Artist Name', title: 'Song' }, 45);
  assert.equal(atReverse(shorter, 1).artistVisible, 1);
  assert.equal(shorter.title.join(''), '"Song"');
  assert.equal(atReverse(shorter, 1).titleVisible, 5);
});
test('both transitions remain disjoint and grid-snapped for shorter/equal/longer artists', () => {
  for (const columns of [45, 91]) for (const [a, t] of [[5, 38], [30, 7], [25, 25], [45, 45]]) {
    const p = spectrumExchangePlan({ status: 'playing', artist: 'A'.repeat(a), title: 'T'.repeat(t - 2) }, columns);
    for (let step = 0; step < p.cycleSeconds * 60; step++) {
      const f = spectrumExchangeFrame(p, step / 60);
      assert.ok(Number.isInteger(f.artist) && Number.isInteger(f.title));
      assert.ok(f.artist >= -a && f.artist <= 0 && f.title >= columns - t && f.title <= columns);
      assert.ok(Math.max(0, f.artist + a) <= f.title, 'visible glyph fields never overlap');
      assert.ok(f.next > step / 60);
    }
  }
});
test('missing, paused and individually over-wide fields retain static formatting', () => {
  for (const invalid of [{ ...track, status: 'paused' }, { ...track, artist: '' }, { ...track, title: 'T'.repeat(44) }]) {
    assert.equal(spectrumExchangePlan(invalid, 45), null);
  }
  const chooser = createSpectrumChooser({ cells: 2, seed: 3 });
  const short = { status: 'playing', title: 'Song', artist: 'Artist' };
  assert.ok(Array.from({ length: 30 }, () => chooser.next(short, grid, colors)).every(c => c.textMotion === 'static'));
  const choices = Array.from({ length: 100 }, () => chooser.next(track, grid, colors));
  assert.ok(choices.some(c => c.textMotion === 'exchange'), 'overflow can choose the exchange instead of another line');
  const pinned = createSpectrumChooser(spectrumOptions(new URLSearchParams('bars=thick&textMotion=exchange')));
  assert.equal(pinned.next(short, grid, colors).textMotion, 'exchange', 'an explicit option also works with short metadata');
});
test('renderer caches two field images, clips motion to the bottom row and provides a static reduced-motion fallback', () => {
  const pages = [], clips = [], images = [];
  let surfaces = 0;
  const renderer = createSpectrum(() => {
    surfaces++;
    return { getContext: () => ({ fillText(unit) { pages.push(unit); }, fillRect() {}, drawImage() {} }) };
  }, spectrumOptions(new URLSearchParams('bars=thick&textMotion=exchange&layout=normal&fill=solid&frequency=linear&caps=line&textColor=accent')));
  const ctx = { save() {}, restore() {}, beginPath() {}, rect(...args) { clips.push(args); }, clip() {}, fillRect() {}, drawImage(...args) { images.push(args); } };
  const seconds = renderer.configure(track, grid, colors, 0);
  const p = spectrumExchangePlan(track, 43);
  assert.equal(seconds, p.seconds);
  for (let i = 0; i < 10; i++) renderer.draw(ctx, Array(48).fill(0), 1 / 60, 1 + i / 60, false);
  assert.equal(surfaces, 4, 'two finished monochrome field images and two temporary masks are baked once');
  assert.deepEqual(clips[0], [46, 147, 1806, 56]);
  assert.equal(images[0][1], 46, 'artist rests at the left');
  assert.equal(images[0][2], 147, 'same bottom baseline as other one-row text');
  const count = surfaces;
  renderer.draw(ctx, Array(48).fill(0), 1 / 60, p.artistHold + 1, false);
  assert.equal(surfaces, count, 'moving text reuses cached images');
  const reading = renderer.configure(track, grid, colors, 0, true);
  assert.ok(reading < seconds);
  images.length = 0;
  renderer.draw(ctx, Array(48).fill(0), 0, 2, true);
  assert.equal(images.length, 1);
  assert.deepEqual(renderer.describe().placements, ['bottom-center']);
  assert.equal(images[0][0].height, 112, 'reduced motion shows both fields on two static rows');
  assert.equal(renderer.describe().activeTextMotion, 'static');
  assert.equal(renderer.describe().textColor, colors.amber);
  assert.equal(surfaces, 6, 'at most three finished text images are needed with both paths used');
  renderer.configure({ ...track, title: 'An over-wide video title '.repeat(12) }, grid, colors, 0);
  assert.equal(renderer.describe().activeTextMotion, 'static');
  assert.equal(renderer.describe().exchange, null);
});
