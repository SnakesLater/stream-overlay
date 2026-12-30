import assert from 'node:assert/strict';
import test from 'node:test';
import { spectrumGrid, SPECTRUM_VIEW } from '../web/panel-layout.js';
import { graphemes, spectrumPages, createSpectrum } from '../web/spectrum.js';
import { SPECTRUM_TEXT_PLACEMENTS } from '../web/spectrum-text.js';
import { spectrumOptions, spectrumCompatible, spectrumPatternKey, spectrumColorPairs, spectrumTextColors, spectrumTextCompatible, createSpectrumChooser, SPECTRUM_OPACITIES } from '../web/spectrum-options.js';
import { createSpectrumDot } from '../web/spectrum-dot.js';

const measured = { left: -38, width: 1995, cols: 95 };
const grid = spectrumGrid(measured);
const theme = { white: '#ffffff', teal: '#14b9b5', amber: '#be3f50', ink: '#0e091d',
  palette: { magenta: '#9147a8', cyan: '#ff7f41', red: '#c8e967', dark: '#000000', alias: '#14B9B5' } };
const track = { status: 'playing', title: 'Midnight City', artist: 'M83' };
const options = query => spectrumOptions(new URLSearchParams(query));
function harness(query = '') {
  const labels = [], rects = [], images = [], imageAlphas = [], patterns = [], tints = [], cachedDraws = [];
  let surfaces = 0;
  const stack = [];
  const renderer = createSpectrum(() => {
    surfaces++;
    return { getContext: () => ({
      drawImage(...args) { cachedDraws.push(args); },
      fillRect() { tints.push([this.fillStyle, this.globalCompositeOperation]); },
      fillText(...args) { if (this.font.startsWith('600 ')) labels.push({ args, font: this.font }); },
      getImageData(_x, _y, width, height) {
        const data = new Uint8ClampedArray(width * height * 4);
        for (let y = 20; y < 26; y++) for (let x = 7; x < 14; x++) data[(y * width + x) * 4 + 3] = 255;
        return { data };
      },
    }) };
  }, options(query));
  const ctx = { globalAlpha: 1, save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); },
    beginPath() {}, rect() {}, clip() {}, fillRect(...args) { rects.push({ args, fill: this.fillStyle, alpha: this.globalAlpha }); },
    drawImage(...args) { images.push(args); imageAlphas.push(this.globalAlpha); }, createPattern(...args) { patterns.push(args); return 'cached-pattern'; } };
  return { renderer, ctx, labels, rects, images, imageAlphas, patterns, tints, cachedDraws, surfaces: () => surfaces };
}

test('measured spectrum grid retains complete TTFX cells', () => {
  assert.deepEqual(grid, { left: 4, pitch: 21, count: 91, first: 2 });
  assert.equal(grid.left + grid.count * grid.pitch, 1915);
  assert.equal(spectrumGrid({ left: 0, width: 0, cols: 0 }), null);
  assert.equal(spectrumGrid({ left: 2000, width: 100, cols: 5 }), null);
});
test('text uses one readable line, then two lines before paging, without losing graphemes or spaces', () => {
  assert.equal(spectrumPages(track, 45)[0].rows.length, 1);
  assert.equal(spectrumPages({ ...track, title: 'A  B' }, 45)[0].rows[0].join(''), 'M83 · "A  B"');
  const medium = { status: 'playing', title: 'A title that needs more room', artist: 'An artist with a long name' };
  const pages = spectrumPages(medium, 45);
  assert.equal(pages.length, 1);
  assert.deepEqual(pages[0].rows.map(r => r.join('')), [medium.artist, `"${medium.title}"`]);
  const text = 'Café e\u0301 👩🏽‍🚀 🇯🇵 家族';
  assert.ok(graphemes(text).includes('👩🏽‍🚀'));
  const wrapped = spectrumPages({ status: 'playing', title: text.repeat(8) }, 12);
  assert.ok(wrapped.every(p => p.rows.length <= 2 && p.rows.every(r => r.length <= 12) && p.seconds >= 5));
  const excerpts = wrapped.map(p => p.rows.flat().join(''));
  assert.ok(excerpts.every(excerpt => /^".+"$/u.test(excerpt)));
  assert.equal(excerpts.map(excerpt => excerpt.slice(1, -1)).join('').replace(/\s/g, ''), text.repeat(8).replace(/\s/g, ''));
  const unbroken = '家'.repeat(100);
  const wide = spectrumPages({ status: 'playing', title: unbroken }, 45);
  assert.deepEqual(wide.map(p => p.rows.map(r => r.length)), [[44, 44], [16, 0]]);
  assert.equal(wide.map(p => p.rows.flat().join('').slice(1, -1)).join(''), unbroken);
});
test('format fallback keeps paused, missing and stopped states truthful', () => {
  assert.deepEqual(spectrumPages({ status: 'paused', title: 'A title', artist: 'An artist' }, 45, 'split')[0].rows.map(r => r.join('')), ['[PAUSED] An artist', '"A title"']);
  for (const [status, expected] of [['stopped', 'Nothing playing'], ['unavailable', 'Track info unavailable']]) {
    const pages = spectrumPages({ status, title: 'Stale title', artist: 'Stale artist' }, 45, 'split');
    assert.deepEqual(pages[0].rows.map(r => r.join('')), [expected]);
  }
  assert.equal(spectrumPages({ status: 'paused' }, 45)[0].rows[0].join(''), '[PAUSED] Track info unavailable');
});
test('joined credits identify the artist with order and punctuation, including exact-width fits', () => {
  const expected = 'M83 · "Midnight City"';
  const row = (columns, placement, fields = track) =>
    spectrumPages(fields, columns, 'auto', { placement })[0].rows.map(r => r.join(''));
  assert.deepEqual(row(43, 'bottom-left'), [expected]);
  assert.deepEqual(row(43, 'top-right'), ['"Midnight City" by M83']);
  assert.deepEqual(row(expected.length, 'bottom-right'), [expected]);
  assert.deepEqual(row(expected.length - 1, 'bottom-right'), ['M83', '"Midnight City"']);
  assert.deepEqual(row(43, 'center', { ...track, title: '"Already quoted"' }), ['M83 · "Already quoted"']);
  assert.deepEqual(row(43, 'center', { ...track, artist: '' }), ['"Midnight City"']);
  assert.deepEqual(row(43, 'center', { ...track, title: '' }), ['M83']);
});
test('a split shares one inset line or becomes a centered artist-above-title stack', () => {
  for (const bars of ['thin', 'thick']) {
    const columns = bars === 'thin' ? 89 : 43;
    const one = spectrumPages(track, columns, 'auto', { placement: 'artist-split' })[0];
    assert.equal(one.rows.length, 1);
    assert.equal(one.rows[0].length, columns);
    assert.match(one.rows[0].join(''), /^M83 +· "Midnight City"$/);
    assert.equal(one.seconds, 5, 'alignment spaces do not inflate reading time');
    const h = harness(`bars=${bars}&format=auto&placement=artist-split`);
    const long = { ...track, title: 'An unusually long title with every word and emoji 👩🏽‍🚀 retained. '.repeat(4) };
    const pages = spectrumPages(long, columns, 'auto', { placement: 'artist-split' });
    assert.ok(pages.every(p => p.rows[0].join('') === track.artist && /^".+"$/u.test(p.rows[1].join(''))));
    assert.equal(pages.map(p => p.rows[1].slice(1, -1).join('')).join('').replace(/\s/g, ''), long.title.replace(/\s/g, ''));
    h.renderer.configure(long, grid, theme);
    assert.ok(h.renderer.describe().placements.every(p => p === 'bottom-center'));
    h.renderer.configure(track, grid, theme);
    assert.deepEqual(h.renderer.describe().placements, ['artist-split']);
  }
});
test('both row counts inherit the anchor, clear the edges and stay snapped to whole bars', () => {
  for (const bars of ['thin', 'thick']) for (const placement of SPECTRUM_TEXT_PLACEMENTS) {
    if (bars === 'thin' && placement.startsWith('top-')) continue;
    for (const format of ['auto', 'double']) {
      const h = harness(`bars=${bars}&layout=normal&format=${format}&placement=${placement}&fill=solid&textMotion=static`);
      h.renderer.configure(track, grid, theme);
      h.renderer.draw(h.ctx, Array(48).fill(0), 0, 0, true);
      const pitch = bars === 'thick' ? 42 : 21, columns = bars === 'thick' ? 43 : 89;
      const anchor = format === 'double' && placement === 'artist-split' ? 'bottom-center' : placement;
      assert.deepEqual(h.renderer.describe().placements, [anchor]);
      const lines = Map.groupBy(h.labels, glyph => glyph.args[2]);
      assert.equal(lines.size, format === 'double' ? 2 : 1);
      if (format === 'double') {
        assert.deepEqual(Array.from(lines.values(), glyphs => glyphs.map(g => g.args[0]).join('')), ['M83', '"MidnightCity"']);
      }
      for (const glyphs of lines.values()) {
        const xs = glyphs.map(g => g.args[1] / pitch - 0.5);
        assert.ok(xs.every(x => Number.isInteger(x) && x >= 0 && x < columns));
        const left = xs[0], right = columns - 1 - xs.at(-1);
        if (anchor.endsWith('-left') || anchor === 'artist-split') assert.equal(left, 0);
        if (anchor.endsWith('-right') || anchor === 'artist-split') assert.equal(right, 0);
        if (anchor.endsWith('center')) assert.ok(Math.abs(left - right) <= 1);
      }
      const [canvas, x, y] = h.images[0];
      assert.equal(x, grid.left + pitch);
      assert.equal(canvas.width, columns * pitch);
      const centers = [...lines.keys()].map(baseline => y + baseline - (bars === 'thick' ? 13 : 10));
      const top = anchor.startsWith('top-'), center = anchor === 'center';
      assert.deepEqual(centers, format === 'double'
        ? (top ? [61, 108] : center ? [61, 155] : [108, 155])
        : [top ? 61 : center ? 108 : 155]);
    }
  }
});
test('one random text color with a black outline is cached across rows, pages and metadata updates', () => {
  const h = harness('bars=thick&placement=bottom-center&textColor=accent&caps=line&spectrumSeed=3');
  h.renderer.configure({ ...track, title: 'A long video title '.repeat(20) }, grid, theme);
  h.renderer.draw(h.ctx, Array(48).fill(0), 0, 0, true);
  assert.ok(h.tints.some(([color, operation]) => color === '#000000' && operation === 'source-in'));
  assert.ok(h.tints.some(([color, operation]) => color === theme.amber && operation === 'source-in'));
  assert.equal(h.cachedDraws.length, 9, 'eight cached black outline stamps and one monochrome fill');
  const color = h.renderer.describe().textColor;
  h.renderer.draw(h.ctx, Array(48).fill(0), 0, 7, true);
  assert.equal(h.renderer.describe().textColor, color);
  h.renderer.configure(track, grid, { ...theme, amber: '#00ffff' });
  assert.equal(h.renderer.describe().textColor, '#00ffff', 'explicit text roles follow live theme changes');
  const chooser = createSpectrumChooser({ seed: 8 });
  const choices = Array.from({ length: 20 }, () => chooser.next(track, grid, theme));
  assert.ok(choices.every(c => spectrumTextColors(theme).includes(c.textColor)));
  for (let i = 1; i < choices.length; i++) assert.notEqual(choices[i].textColor, choices[i - 1].textColor);
});
test('composition shuffles compatible patterns without repeating the recent four; colors also avoid immediate repeats', () => {
  const sequence = () => {
    const chooser = createSpectrumChooser({ seed: 123 });
    return Array.from({ length: 100 }, () => chooser.next(track, grid, theme));
  };
  const choices = sequence();
  assert.deepEqual(choices, sequence(), 'inspection seed reproduces the choices');
  const seen = new Set();
  choices.forEach((choice, i) => {
    assert.ok(spectrumCompatible(choice));
    const key = spectrumPatternKey(choice);
    assert.ok(!choices.slice(Math.max(0, i - 4), i).map(spectrumPatternKey).includes(key));
    if (i) assert.notDeepEqual(choice.colors, choices[i - 1].colors);
    seen.add(key);
  });
  assert.ok(seen.size > 50, 'independent text placement and row count add variety without named combinations');
  assert.deepEqual(new Set(choices.map(p => p.cells)), new Set([1, 2]));
  assert.ok(choices.some(p => p.fill === 'segments') && choices.some(p => p.caps === 'dots') && choices.some(p => p.frequency === 'center-out'));
});
test('constraints and fallbacks prioritize width, geometry and truthful metadata', () => {
  const chooser = createSpectrumChooser(options('bars=thick&layout=mirror&fill=segments&caps=dots&spectrumSeed=0'));
  const choice = chooser.next(track, grid, theme);
  assert.equal(choice.cells, 2); assert.equal(choice.motion, 'mirror');
  assert.equal(choice.fill, 'solid'); assert.equal(choice.caps, 'line');
  const small = createSpectrumChooser({ cells: 2, format: 'split', seed: 0 }).next({ status: 'stopped' }, { count: 1 }, theme);
  assert.equal(small.cells, 1); assert.ok(small.lines <= 2);
  const fixed = createSpectrumChooser(options('bars=thick&layout=normal&frequency=linear&fill=solid&caps=line&format=auto&placement=bottom-center&palette=theme&barOpacity=translucent'));
  const first = fixed.next(track, grid, theme), next = fixed.next(track, grid, theme);
  assert.equal(spectrumPatternKey(first), spectrumPatternKey(next), 'a fully pinned pattern can repeat');
  assert.deepEqual(first.colors, { bar: theme.teal, cap: theme.amber });
});
test('old bookmarks constrain the new composition; classic frames are retired', () => {
  for (const name of ['letters', 'split', 'mirror', 'peaks', 'thick', 'thick-split', 'thick-mirror', 'thick-peaks', 'classic', 'classic-mirror', 'classic-peaks']) {
    const parsed = options('variant=' + name);
    assert.equal(parsed.cells, /^(thick|classic)/.test(name) ? 2 : 1);
    assert.equal(parsed.motion, name.includes('mirror') ? 'mirror' : 'rise');
    assert.equal(parsed.peaks, name.includes('peaks'));
    assert.equal(parsed.classic, undefined);
  }
  assert.equal(options('variant=thick-mirror&bars=thin&layout=peaks').cells, 1);
  assert.equal(options('variant=thick-mirror&layout=peaks').motion, 'rise');
  assert.deepEqual(options('bars=invalid&layout=constructor&format=no&fill=no&spectrumSeed=-1'), { palette: 'random', textColor: 'random' });
});
test('eligible theme pairs reject dark, duplicate and nearby colors, and explicit pairs still follow theme roles', () => {
  const pairs = spectrumColorPairs(theme);
  assert.ok(pairs.length > 5);
  assert.equal(new Set(pairs.map(JSON.stringify)).size, pairs.length);
  for (const { bar, cap } of pairs) {
    assert.notEqual(bar, cap); assert.notEqual(bar, '#000000'); assert.notEqual(cap, '#000000');
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    assert.ok(rgb(bar).reduce((n, c, i) => n + (c - rgb(cap)[i]) ** 2, 0) >= 128 ** 2);
  }
  for (const [palette, expected] of [['reverse', { bar: theme.amber, cap: theme.teal }], ['cyan,magenta', { bar: '#ff7f41', cap: '#9147a8' }], ['constructor,fg', { bar: theme.teal, cap: theme.amber }]]) {
    assert.deepEqual(createSpectrumChooser({ palette }).next(track, grid, theme).colors, expected);
  }
});

test('text/bar screening rejects matching hues and low contrast; only thin bars require brighter text', () => {
  const profile = { cells: 2, barOpacity: 'solid' }, black = { ink: '#000000' };
  assert.equal(spectrumTextCompatible('#be3f50', '#be3f50', theme, profile), false);
  assert.equal(spectrumTextCompatible('#bf4051', '#be3f50', theme, { ...profile, barOpacity: 'light' }), false);
  assert.equal(spectrumTextCompatible('#14b9b5', '#ff7f41', theme, profile), false, 'different hues can still have poor luminance contrast');
  assert.equal(spectrumTextCompatible('#666666', '#ffffff', black, profile), true, 'thick bars can retain readable dark-on-light text');
  assert.equal(spectrumTextCompatible('#666666', '#ffffff', black, { ...profile, cells: 1 }), false);
  assert.equal(spectrumTextCompatible('#ffffff', '#be3f50', theme, { ...profile, cells: 1 }), true);
});

test('random colors are chosen jointly for every width/opacity, including narrow palettes and live recoloring', () => {
  const narrow = { ...theme, white: '#dddddd', teal: '#dddddd', amber: '#eeeeee', palette: { alias: '#dddddd' } };
  const themes = [theme, { ...theme, teal: '#e0dac8', amber: '#3f77be' }, narrow];
  const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const cells of [1, 2]) for (const barOpacity of Object.keys(SPECTRUM_OPACITIES)) {
    const chooser = createSpectrumChooser({ cells, barOpacity, seed: 7 });
    for (const colors of themes) {
      for (let i = 0; i < 30; i++) {
        const choice = chooser.next(track, grid, colors);
        assert.ok(spectrumTextCompatible(choice.textColor, choice.colors.bar, colors, choice), JSON.stringify(choice));
        if (cells === 1) assert.ok(light(choice.textColor) > light(choice.colors.bar));
        const a = [1, 3, 5].map(k => parseInt(choice.textColor.slice(k, k + 2), 16));
        const b = [1, 3, 5].map(k => parseInt(choice.colors.bar.slice(k, k + 2), 16));
        assert.ok(a.reduce((n, v, k) => n + (v - b[k]) ** 2, 0) >= 128 ** 2);
      }
      const updated = chooser.recolor({ ...colors });
      assert.ok(spectrumTextCompatible(updated.textColor, updated.colors.bar, colors, { cells, barOpacity }));
      assert.deepEqual(chooser.recolor({ ...colors }), updated, 'safe recoloring is stable rather than rerolling');
    }
  }
});

test('manual text and palette roles are retained, while automatic counterparts are screened where compatible', () => {
  const autoBars = createSpectrumChooser({ cells: 1, textColor: 'theme', barOpacity: 'solid', seed: 9 });
  const choice = autoBars.next(track, grid, theme);
  assert.equal(choice.textColor, theme.white);
  assert.ok(spectrumTextCompatible(choice.textColor, choice.colors.bar, theme, choice));
  const fixed = createSpectrumChooser({ cells: 1, textColor: 'fg', palette: 'theme', barOpacity: 'solid' });
  const pinned = fixed.next(track, grid, theme);
  assert.equal(pinned.textColor, theme.teal);
  assert.equal(pinned.colors.bar, theme.teal, 'deliberate manual color pins override the random guard');
});
test('width, larger fonts and mirrored geometry stay inside the safe band', () => {
  for (const bars of ['thin', 'thick']) for (const layout of ['normal', 'mirror', 'mirror-peaks']) {
    const h = harness(`bars=${bars}&layout=${layout}&fill=solid&frequency=linear&caps=line&format=auto&palette=theme`);
    h.renderer.configure(track, grid, theme);
    for (let i = 0; i < 10; i++) h.renderer.draw(h.ctx, Array(48).fill(0.5), 1 / 60, i / 60, false);
    const cells = bars === 'thick' ? 2 : 1, bodies = h.rects.filter(r => r.args[3] > 2);
    assert.equal(bodies.length, Math.floor(91 / cells) * 10);
    assert.ok(bodies.every(({ args: [x, y, w, height] }, i) => x === 4 + (i % Math.floor(91 / cells)) * 21 * cells + 2 * cells && w === 17 * cells && y >= 3 && y + height <= 211));
    if (layout.includes('mirror')) assert.ok(bodies.every(({ args: [, y, , height] }) => y + height / 2 === 107));
    assert.ok(h.labels.every(({ font }) => font === `600 ${cells === 2 ? 36 : 28}px monospace`));
    assert.equal(h.surfaces(), 2, 'one finished text image and one temporary mask are baked once');
    const before = h.rects.length;
    h.renderer.draw(h.ctx, Array(48).fill(1), 1 / 60, 1, true);
    assert.equal(h.rects.length, before, 'reduced motion paints text only');
  }
});
test('center-out uses the same bass at both sides of the center; LED texture is cached and peak dots require peak hold', () => {
  const h = harness('bars=thick&layout=normal&frequency=center-out&fill=segments&caps=line&palette=theme');
  h.renderer.configure(track, grid, theme);
  const bands = Array(48).fill(0); bands[0] = 1;
  h.renderer.draw(h.ctx, bands, 1 / 60, 0, false);
  const bodies = h.rects.filter(r => r.args[3] > 2);
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].args[0], 4 + 22 * 42 + 4);
  assert.equal(bodies[0].args[3], SPECTRUM_VIEW.height);
  assert.equal(bodies[0].fill, 'cached-pattern');
  for (let i = 1; i < 10; i++) h.renderer.draw(h.ctx, Array(48).fill(0.75), 1 / 60, i / 60, false);
  assert.equal(h.patterns.length, 1); assert.equal(h.surfaces(), 3, 'one stripe texture, one finished text page and one temporary mask');
  h.renderer.configure({ ...track, title: 'A changed track' }, grid, theme);
  h.renderer.draw(h.ctx, bands, 1 / 60, 0.3, false);
  assert.equal(h.patterns.length, 1, 'track changes reuse the same stripe pattern');
  const dots = harness('bars=thick&layout=mirror-peaks&caps=dots&frequency=linear&palette=theme');
  dots.renderer.configure(track, grid, theme);
  dots.renderer.draw(dots.ctx, Array(48).fill(1), 1 / 60, 0, false);
  dots.rects.length = 0;
  dots.images.length = 0;
  dots.renderer.draw(dots.ctx, Array(48).fill(0), 1 / 60, 0.2, false);
  const markers = dots.images.filter(([image]) => image.width === 7 && image.height === 6);
  assert.equal(markers.length, 180, 'two native TTFX dots per thick bar, mirrored at both ends');
  assert.ok(markers.every(([, x, y]) => Number.isInteger((x - grid.left - 7) / 21) && y >= 3 && y + 6 <= 211));
  assert.equal(dots.rects.length, 0);
  dots.rects.length = 0;
  dots.images.length = 0;
  dots.renderer.draw(dots.ctx, Array(48).fill(0), 1 / 60, 0, false);
  assert.equal(dots.rects.length, 0, 'a new reading clock does not inherit peak deadlines');
  assert.ok(dots.images.every(([image]) => image.height !== 6));
});

test('solid, current and lighter bar opacities leave static and exchanging text at full alpha', () => {
  for (const [barOpacity, alpha] of Object.entries(SPECTRUM_OPACITIES)) for (const textMotion of ['static', 'exchange']) {
    const h = harness(`bars=thick&layout=mirror-peaks&caps=dots&fill=solid&textMotion=${textMotion}&barOpacity=${barOpacity}`);
    h.renderer.configure(track, grid, theme);
    h.renderer.draw(h.ctx, Array(48).fill(0.5), 1 / 60, 1, false);
    assert.equal(h.renderer.describe().barAlpha, alpha);
    assert.ok(h.rects.length && h.rects.every(r => r.alpha === alpha));
    h.images.forEach(([image], i) => assert.equal(h.imageAlphas[i], image.height === 6 ? alpha : 1));
    h.images.length = h.imageAlphas.length = h.rects.length = 0;
    h.renderer.draw(h.ctx, Array(48).fill(0.01), 1 / 60, 0, false);
    assert.equal(h.images.filter(([image]) => image.height === 6).length, 90, 'near-center mirror dots merge without painting twice');
    h.images.length = h.imageAlphas.length = h.rects.length = 0;
    h.renderer.draw(h.ctx, Array(48).fill(1), 1 / 60, 1, true);
    assert.equal(h.rects.length, 0);
    assert.ok(h.images.every(([image], i) => image.height !== 6 && h.imageAlphas[i] === 1));
  }
  const chooser = createSpectrumChooser({ seed: 2 });
  assert.deepEqual(new Set(Array.from({ length: 100 }, () => chooser.next(track, grid, theme).barOpacity)), new Set(Object.keys(SPECTRUM_OPACITIES)));
});

test('native dot rasterization and tinting are cached independently of frames and track metadata', () => {
  let reads = 0, tints = 0;
  const dot = createSpectrumDot(() => ({ getContext: () => ({
    fillText() {}, drawImage() {}, fillRect() { tints++; },
    getImageData(_x, _y, width, height) {
      reads++;
      const data = new Uint8ClampedArray(width * height * 4);
      for (let y = 20; y < 26; y++) for (let x = 7; x < 14; x++) data[(y * width + x) * 4 + 3] = 255;
      return { data };
    },
  }) }));
  const first = dot.configure(grid, '#ffffff');
  assert.deepEqual([first.left, first.width, first.height], [7, 7, 6]);
  for (let i = 0; i < 100; i++) assert.equal(dot.configure({ ...grid }, '#ffffff'), first);
  assert.deepEqual([reads, tints], [1, 1]);
  dot.configure(grid, '#ff0000');
  assert.deepEqual([reads, tints], [1, 2]);
  dot.configure({ ...grid, dotFont: 'normal 36px monospace' }, '#ff0000');
  assert.deepEqual([reads, tints], [2, 3]);
  dot.destroy(); dot.configure(grid, '#ffffff');
  assert.deepEqual([reads, tints], [3, 4]);
});
test('track, theme and geometry updates adapt the saved choice without rerolling; next visit chooses a different pattern', () => {
  const h = harness('spectrumSeed=2');
  h.renderer.configure(track, grid, theme, 0);
  const first = h.renderer.describe();
  const stable = c => ['cells','motion','peaks','frequency','fill','caps','placement'].map(k=>c[k]);
  h.renderer.configure({ ...track, title: 'A different title '.repeat(5) }, grid, theme, 0);
  assert.deepEqual(stable(h.renderer.describe()), stable(first));
  assert.deepEqual(h.renderer.describe().colors, first.colors);
  const seconds = h.renderer.configure(track, null, theme, 0);
  assert.ok(seconds >= 5);
  assert.equal(h.renderer.draw(h.ctx, Array(48).fill(1), 1 / 60, 0, false), Infinity);
  h.renderer.configure(track, grid, theme, 0);
  assert.deepEqual(stable(h.renderer.describe()), stable(first));
  const changedTheme = { ...theme, teal: '#00ffff', amber: '#ff00ff', palette: {} };
  h.renderer.configure(track, { ...grid }, changedTheme, 0);
  assert.deepEqual(stable(h.renderer.describe()), stable(first));
  assert.ok(Object.values(h.renderer.describe().colors).every(c => ['#00ffff', '#ff00ff'].includes(c)));
  h.renderer.configure(track, grid, theme, 1);
  assert.notEqual(spectrumPatternKey(h.renderer.describe()), spectrumPatternKey(first));
});
