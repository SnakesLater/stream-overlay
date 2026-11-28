import { spectrumCreditColumns, spectrumPages, spectrumTextPlacement, SPECTRUM_TEXT_PLACEMENTS } from './spectrum-text.js';
import { spectrumExchangePlan, spectrumExchangePage } from './spectrum-exchange.js';

export const SPECTRUM_OPACITIES = { solid: 1, translucent: 0.8, light: 0.65 };

// Independent capabilities, rather than a catalogue of named combinations.
const AXES = {
  cells: [1, 2], format: ['auto', 'double'], motion: ['rise', 'mirror'],
  peaks: [false, true], frequency: ['linear', 'center-out'],
  fill: ['solid', 'segments'], caps: ['line', 'dots'],
  placement: SPECTRUM_TEXT_PLACEMENTS,
  textMotion: ['static', 'exchange'],
  barOpacity: Object.keys(SPECTRUM_OPACITIES),
};
const LAYOUTS = {
  normal: { motion: 'rise', peaks: false }, peaks: { motion: 'rise', peaks: true },
  mirror: { motion: 'mirror', peaks: false }, 'mirror-peaks': { motion: 'mirror', peaks: true },
};

export function spectrumOptions(params) {
  const options = {};
  // Retain old bookmarks as constraints on the new renderer. Framed classic
  // rendering is retired; its roughly 48 columns become complete thick pairs.
  const old = params.get('variant') ?? '';
  if (/^(letters|split|mirror|peaks|thick(?:-(?:split|mirror|peaks))?|classic(?:-(?:mirror|peaks))?)$/.test(old)) {
    options.cells = /^(thick|classic)/.test(old) ? 2 : 1;
    Object.assign(options, LAYOUTS[old.includes('mirror') ? 'mirror' : old.includes('peaks') ? 'peaks' : 'normal']);
    if (old.includes('split')) options.format = 'double';
  }
  if (['thin', 'thick'].includes(params.get('bars'))) options.cells = params.get('bars') === 'thick' ? 2 : 1;
  if (Object.hasOwn(LAYOUTS, params.get('layout'))) Object.assign(options, LAYOUTS[params.get('layout')]);
  for (const name of ['format', 'frequency', 'fill', 'caps', 'placement', 'textMotion', 'barOpacity']) {
    if (AXES[name].includes(params.get(name))) options[name] = params.get(name);
  }
  if (params.get('format') === 'split') options.format = 'double';
  if (params.get('format') === 'single') options.format = 'auto';
  options.palette = params.get('palette') || 'random';
  options.textColor = params.get('textColor') || 'random';
  const seed = params.get('spectrumSeed');
  if (seed !== null && /^\d+$/.test(seed) && Number(seed) <= 0xffffffff) options.seed = Number(seed);
  return options;
}

export const spectrumPatternKey = choice => ['cells', 'motion', 'peaks', 'frequency', 'fill', 'caps', 'textMotion', 'barOpacity'].map(k => choice[k])
  .concat(choice.actualPlacement ?? choice.placement, choice.lines).join('/');
export const spectrumCompatible = choice => !(choice.motion === 'mirror' && choice.fill === 'segments')
  && !(choice.cells === 1 && choice.placement?.startsWith('top-'))
  && !(choice.caps === 'dots' && (!choice.peaks || choice.fill === 'segments'))
  && !(choice.textMotion === 'exchange' && (choice.format !== 'auto' || choice.placement !== 'artist-split'));

function patterns() {
  let result = [{}];
  for (const [name, values] of Object.entries(AXES)) result = result.flatMap(row => values.map(value => ({ ...row, [name]: value })));
  return result.filter(spectrumCompatible);
}
const PATTERNS = patterns();
const pairKey = pair => (pair.bar + '/' + pair.cap).toLowerCase();
const themePair = colors => ({ bar: colors.teal, cap: colors.amber });
const paletteOf = colors => ({ fg: colors.teal, accent: colors.amber, ...colors.palette });
const rgb = value => /^#[\da-f]{6}$/i.test(value ?? '')
  ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)) : null;
const luminance = channels => channels.map(n => {
  const c = n / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const distance = (a, b) => a.reduce((n, c, i) => n + (c - b[i]) ** 2, 0);

// Screen the composed bar surface as well as its original hue. Thin lettering
// also needs a lighter foreground than the bar, irrespective of bar opacity.
export function spectrumTextCompatible(text, bar, colors, profile) {
  const foreground = rgb(text), body = rgb(bar), background = rgb(colors.ink);
  if (!foreground || !body || !background) return false;
  const alpha = SPECTRUM_OPACITIES[profile.barOpacity];
  const light = luminance(foreground), surface = luminance(body.map((c, i) => c * alpha + background[i] * (1 - alpha)));
  return distance(foreground, body) >= 128 ** 2 && contrast(light, surface) >= 3
    && contrast(light, luminance(background)) >= 3
    && (profile.cells !== 1 || light > luminance(body));
}

function eligibleColors(colors, values) {
  const background = rgb(colors.ink);
  if (!background) return [];
  const bg = luminance(background);
  return [...new Set(values.filter(Boolean).map(c => c.toLowerCase()))]
    .map(color => ({ color, rgb: rgb(color) })).filter(c => c.rgb)
    .filter(c => {
      const light = luminance(c.rgb);
      return contrast(light, bg) >= 3;
    });
}
export function spectrumTextColors(colors) {
  return eligibleColors(colors, [...Object.values(paletteOf(colors)), colors.white]).map(c => c.color);
}
export function spectrumColorPairs(colors) {
  const candidates = eligibleColors(colors, Object.values(paletteOf(colors)));
  const pairs = [];
  for (const a of candidates) for (const b of candidates) {
    if (distance(a.rgb, b.rgb) >= 128 ** 2) pairs.push({ bar: a.color, cap: b.color });
  }
  return pairs;
}

function fixedPair(colors, requested) {
  const original = themePair(colors);
  if (requested === 'reverse') return { bar: original.cap, cap: original.bar };
  const palette = paletteOf(colors), names = requested.split(',');
  return names.length === 2 && names.every(name => Object.hasOwn(palette, name) && palette[name])
    ? { bar: palette[names[0]], cap: palette[names[1]] } : original;
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

export function createSpectrumChooser(options = {}, random = options.seed === undefined ? Math.random : seededRandom(options.seed)) {
  let bag = [], signature = '', recent = [], lastPair;
  let colorTheme, colorPairs = [], textColors = [], lastText, colorProfile;
  const colorPools = new Map();
  function refreshColors(colors) {
    if (colorTheme === colors) return;
    colorTheme = colors; colorPairs = spectrumColorPairs(colors); textColors = spectrumTextColors(colors); colorPools.clear();
  }
  function pinnedText(colors) {
    const requested = options.textColor ?? 'random', fallback = colors.white || colors.teal;
    const palette = { ...paletteOf(colors), 'fg-light': colors.white };
    return Object.hasOwn(palette, requested) && palette[requested] ? palette[requested] : fallback;
  }
  function colorsFor(colors, profile, preserve = false) {
    refreshColors(colors);
    colorProfile = profile;
    const key = profile.cells + '/' + profile.barOpacity;
    let pool = colorPools.get(key);
    if (!pool) {
      const autoPair = (options.palette ?? 'random') === 'random', autoText = (options.textColor ?? 'random') === 'random';
      const pairs = autoPair ? colorPairs : [fixedPair(colors, options.palette)];
      const texts = autoText ? textColors : [pinnedText(colors)];
      const combine = (pairs, texts) => pairs.flatMap(pair => texts
        .filter(text => !autoPair && !autoText || spectrumTextCompatible(text, pair.bar, colors, profile))
        .map(textColor => ({ colors: pair, textColor })));
      pool = combine(pairs, texts);
      // A narrow theme may lack a usable triple. Prefer a shaded theme bar
      // and readable neutral text to admitting a conflicting random choice.
      if (!pool.length && autoPair) {
        const base = themePair(colors), source = rgb(base.bar);
        if (source) {
          const shades = Array.from({ length: 11 }, (_, i) => ({ ...base, bar: '#' + source.map(c => Math.round(c * (1 - i / 10)).toString(16).padStart(2, '0')).join('') }));
          pool = combine(shades, autoText ? [...texts, '#ffffff', '#000000'] : texts);
        }
      }
      // Explicit role pins remain authoritative, even if they cannot satisfy
      // the random guard. Choose the strongest remaining neutral for auto text.
      if (!pool.length) {
        const pair = autoPair ? themePair(colors) : pairs[0];
        const candidates = autoText ? [...texts, '#ffffff', '#000000'] : texts;
        const background = rgb(colors.ink), body = rgb(pair.bar);
        const score = text => {
          const value = rgb(text);
          return value && body && background ? Math.min(contrast(luminance(value), luminance(body)), contrast(luminance(value), luminance(background))) : 0;
        };
        pool = [{ colors: pair, textColor: candidates.sort((a, b) => score(b) - score(a))[0] }];
      }
      colorPools.set(key, pool);
    }
    if (preserve && lastPair) {
      const previous = pool.find(c => pairKey(c.colors) === pairKey(lastPair) && c.textColor === lastText);
      if (previous) return previous;
    }
    const differentPair = pool.filter(c => !lastPair || pairKey(c.colors) !== pairKey(lastPair));
    const different = (differentPair.length ? differentPair : pool).filter(c => c.textColor !== lastText);
    const available = different.length ? different : differentPair.length ? differentPair : pool;
    const selected = available[Math.floor(random() * available.length)];
    lastPair = selected.colors; lastText = selected.textColor;
    return selected;
  }
  return {
    next(track, grid, colors) {
      const hasArtist = ['playing', 'paused'].includes(track.status) && typeof track.artist === 'string' && track.artist.trim();
      const profiles = new Map(), exchanges = new Map(), available = [];
      for (const p of PATTERNS) {
        if (Math.floor(grid.count / p.cells) < 1) continue;
        const columns = spectrumCreditColumns(Math.floor(grid.count / p.cells));
        if (!exchanges.has(p.cells)) exchanges.set(p.cells, spectrumExchangePlan(track, columns));
        const exchange = p.textMotion === 'exchange' && exchanges.get(p.cells);
        if (p.textMotion === 'exchange' && options.textMotion !== 'exchange'
          && (options.placement || !exchange || exchange.artist.length + exchange.title.length + 3 <= columns)) continue;
        if (p.placement === 'artist-split' && !hasArtist && options.placement !== 'artist-split' && options.textMotion !== 'exchange') continue;
        // Right-aligned credits use "by" when it fits. All joined credits
        // still fit or stack at the same artist-first width.
        const profileKey = p.cells + '/' + p.format + '/' + (p.placement === 'artist-split') + '/' + p.textMotion;
        if (!profiles.has(profileKey)) profiles.set(profileKey, exchange ? [spectrumExchangePage(exchange)] : spectrumPages(track, columns, p.format, p));
        const page = profiles.get(profileKey)[0], actualPlacement = exchange ? 'exchange' : spectrumTextPlacement(p, page);
        if (!exchange && actualPlacement !== p.placement && options.placement !== p.placement && options.textMotion !== 'exchange') continue;
        available.push({ ...p, lines: exchange ? 1 : page.rows.length, actualPlacement });
      }
      const constraints = { ...options };
      if (constraints.cells > grid.count) constraints.cells = 1;
      let pool;
      // Geometry wins over incompatible decorative requests: e.g. mirror +
      // segments falls back to solid, normal + dots falls back to line caps.
      for (const relax of [null, 'caps', 'fill', 'frequency', 'placement', 'format', 'peaks', 'motion', 'cells']) {
        if (relax) delete constraints[relax];
        pool = available.filter(p => Object.keys(AXES).every(k => constraints[k] === undefined || p[k] === constraints[k]));
        if (pool.length) break;
      }
      const unique = new Map();
      for (const p of pool) if (!unique.has(spectrumPatternKey(p))) unique.set(spectrumPatternKey(p), p);
      pool = [...unique.values()];
      const key = pool.map(p => spectrumPatternKey(p) + '/' + p.format).join('|');
      if (!bag.length || signature !== key) {
        signature = key; bag = [...pool];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      let index = bag.findIndex(p => !recent.includes(spectrumPatternKey(p)));
      if (index < 0) index = 0; // A fully pinned view may have only one pattern.
      const choice = bag[index], pattern = spectrumPatternKey(choice);
      bag = bag.filter(p => spectrumPatternKey(p) !== pattern);
      const memory = Math.min(4, new Set(pool.map(spectrumPatternKey)).size - 1);
      recent = memory ? [...recent, pattern].slice(-memory) : [];
      return { ...choice, ...colorsFor(colors, choice) };
    },
    recolor: colors => colorsFor(colors, colorProfile, true),
  };
}
