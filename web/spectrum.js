import { SPECTRUM_VIEW } from './panel-layout.js';
import { createSpectrumChooser, SPECTRUM_OPACITIES } from './spectrum-options.js';
import { createSpectrumDot } from './spectrum-dot.js';
import { spectrumCreditColumns, spectrumPages, spectrumTextPlacement, spectrumRowOffset } from './spectrum-text.js';
import { spectrumExchangePlan, spectrumExchangePage, spectrumExchangeFrame } from './spectrum-exchange.js';
export { graphemes, spectrumPages, spectrumTrackKey } from './spectrum-text.js';

export function createSpectrum(makeCanvas, options = {}) {
  const chooser = createSpectrumChooser(options);
  const peakDot = createSpectrumDot(makeCanvas);
  let trackRef, nativeGridRef, gridRef, colorsRef, visitRef, choice, pages = [], totalSeconds = 0, readingSeconds = 0;
  let exchange, reducedRef = false;
  let peaks, hold, mappings, texture, pattern, textureColor;
  let dot;
  let lastAge = -1;
  const labels = new Map();
  function configure(track, grid, colors, visit = 0, reduced = false) {
    reducedRef = reduced;
    if (!grid?.count) { gridRef = nativeGridRef = null; return reduced ? readingSeconds : totalSeconds; }
    if (track === trackRef && grid === nativeGridRef && colors === colorsRef && visit === visitRef) return reduced ? readingSeconds : totalSeconds;
    const newVisit = !choice || visit !== visitRef;
    if (newVisit) choice = chooser.next(track, grid, colors);
    else if (colors !== colorsRef) choice = { ...choice, ...chooser.recolor(colors) };
    trackRef = track; nativeGridRef = grid; colorsRef = colors; visitRef = visit;
    const cells = grid.count >= choice.cells ? choice.cells : 1;
    dot = choice.caps === 'dots' ? peakDot.configure(grid, choice.colors.cap) : null;
    grid = { ...grid, nativePitch: grid.pitch, cells, pitch: grid.pitch * cells, count: Math.floor(grid.count / cells), inset: 2 * cells };
    if (!grid.count) { gridRef = null; totalSeconds = 0; return 0; }
    grid.creditColumns = spectrumCreditColumns(grid.count);
    grid.creditLeft = grid.left + (grid.count - grid.creditColumns) / 2 * grid.pitch;
    gridRef = grid;
    exchange = choice.textMotion === 'exchange' ? spectrumExchangePlan(track, grid.creditColumns) : null;
    pages = exchange ? [spectrumExchangePage(exchange)] : spectrumPages(track, grid.creditColumns, choice.format, choice);
    pages.forEach(page => page.placement = spectrumTextPlacement(choice, page));
    choice = { ...choice, actualPlacement: exchange ? 'exchange' : pages[0].placement, lines: exchange ? 1 : pages[0].rows.length };
    readingSeconds = pages.reduce((n, p) => n + p.seconds, 0);
    totalSeconds = exchange ? exchange.seconds : readingSeconds;
    peaks = new Float32Array(grid.count); hold = new Float64Array(grid.count);
    lastAge = -1;
    mappings = Array.from({length:grid.count}, (_, i) => {
      const fraction = grid.count > 1 ? i / (grid.count - 1) : 0.5;
      const position = grid.count > 1 ? (choice.frequency === 'center-out' ? Math.abs(fraction * 2 - 1) : fraction) * 47 : 0;
      return [Math.floor(position), Math.min(47, Math.ceil(position)), position % 1];
    });
    labels.clear();
    const nextTextureColor = choice.fill === 'segments' ? choice.colors.bar : null;
    if (textureColor !== nextTextureColor) {
      textureColor = nextTextureColor; texture = pattern = null;
      if (textureColor) {
        texture = makeCanvas(); texture.width = 1; texture.height = 12;
        const ink = texture.getContext('2d');
        ink.fillStyle = textureColor; ink.fillRect(0, 0, 1, 9);
      }
    }
    return reduced ? readingSeconds : totalSeconds;
  }
  // Three gaps fit between the protected outer TTFX rows. A centered
  // pair straddles the middle gap. All other pairs use adjacent gaps.
  function creditLayout(page) {
    const step = gridRef.rowPitch ?? 47;
    // The background is bottom-aligned. At the native 47px pitch the
    // third gap from the bottom is at stage y=950 (local y=108).
    const middle = 108 + 3 * (47 - step);
    const pair = page.rows.length === 2;
    const centered = page.placement === 'center';
    const first = page.placement.startsWith('top-') || (centered && pair) ? -1
      : centered || pair ? 0 : 1;
    const stride = centered && pair ? 2 * step : step;
    const pad = gridRef.cells === 2 ? 28 : 22;
    return { y: middle + first * step - pad, stride, pad, height: 2 * pad + (pair ? stride : 0) };
  }
  function label(pageIndex) {
    if (labels.has(pageIndex)) return labels.get(pageIndex);
    const field = typeof pageIndex === 'string' ? exchange[pageIndex] : null;
    const page = field ? { rows: [field], placement: 'bottom-left' } : pages[pageIndex];
    const grid = gridRef, columns = field ? field.length : grid.creditColumns, thick = grid.cells === 2;
    const { y, height, stride, pad } = creditLayout(page);
    const canvas = makeCanvas(), mask = makeCanvas();
    canvas.width = mask.width = Math.ceil(columns * grid.pitch);
    canvas.height = mask.height = height;
    const glyphs = mask.getContext('2d'), ink = canvas.getContext('2d');
    glyphs.font = `600 ${thick ? 36 : 28}px monospace`; glyphs.textAlign = 'center'; glyphs.textBaseline = 'alphabetic';
    glyphs.fillStyle = '#ffffff';
    page.rows.forEach((row, r) => {
      const offset = spectrumRowOffset(columns, row.length, page.placement);
      row.forEach((unit, i) => {
        if (/^\s+$/u.test(unit)) return;
        glyphs.fillText(unit, (offset + i + 0.5) * grid.pitch, r * stride + pad + (thick ? 13 : 10), grid.pitch - 4);
      });
    });
    // Tint alpha, including color-font emoji, to one chosen text color. Bake
    // the black outline once; animation frames only blit the finished page.
    glyphs.globalCompositeOperation = 'source-in';
    glyphs.fillStyle = '#000000'; glyphs.fillRect(0, 0, mask.width, mask.height);
    for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) ink.drawImage(mask, x, y);
    glyphs.fillStyle = choice.textColor; glyphs.fillRect(0, 0, mask.width, mask.height);
    ink.drawImage(mask, 0, 0);
    // Long metadata retains every page without retaining a bitmap for all of it.
    if (labels.size >= 3) labels.delete(labels.keys().next().value);
    const result = { canvas, y };
    labels.set(pageIndex, result);
    return result;
  }
  function draw(ctx, bands, dt, age, reduced, guides = false) {
    if (!gridRef) return Infinity;
    if (age < lastAge) { peaks.fill(0); hold.fill(0); }
    lastAge = age;
    const grid = gridRef, view = SPECTRUM_VIEW, bottom = view.y + view.height;
    if (texture && !pattern) pattern = ctx.createPattern(texture, 'repeat');
    ctx.save(); ctx.globalAlpha = SPECTRUM_OPACITIES[choice.barOpacity];
    if (!reduced) for (let i = 0; i < grid.count; i++) {
      const [lo, hi, fraction] = mappings[i];
      const amplitude = bands[lo] * (1 - fraction) + bands[hi] * fraction;
      const height = Math.round(Math.max(0, Math.min(1, amplitude)) * view.height);
      const left = Math.round(grid.left + i * grid.pitch + grid.inset), right = Math.round(grid.left + (i + 1) * grid.pitch - grid.inset);
      const y = choice.motion === 'mirror' ? Math.round(view.y + (view.height - height) / 2) : bottom - height;
      if (height) { ctx.fillStyle = pattern || choice.colors.bar; ctx.fillRect(left, y, right - left, height); }
      ctx.fillStyle = choice.colors.cap;
      if (choice.peaks) {
        if (height >= peaks[i]) { peaks[i] = height; hold[i] = age + 0.4; }
        else if (age > hold[i]) peaks[i] = Math.max(height, peaks[i] - 100 * dt);
      }
      const markerHeight = choice.peaks ? Math.round(peaks[i]) : height;
      if (markerHeight > 0) {
        if (dot) {
          const extent = Math.max(dot.height, markerHeight), mirrored = choice.motion === 'mirror';
          const merged = mirrored && extent < dot.height * 2;
          const top = mirrored ? Math.round(view.y + (view.height - (merged ? dot.height : extent)) / 2) : bottom - extent;
          for (let cell = 0; cell < grid.cells; cell++) {
            const x = grid.left + (i * grid.cells + cell) * grid.nativePitch + dot.left;
            ctx.drawImage(dot.canvas, x, top);
            if (mirrored && !merged) ctx.drawImage(dot.canvas, x, top + extent - dot.height);
          }
        } else {
          const capHeight = Math.min(2, markerHeight), top = choice.motion === 'mirror'
            ? Math.round(view.y + (view.height - markerHeight) / 2) : bottom - markerHeight;
          ctx.fillRect(left, top, right - left, capHeight);
          if (choice.motion === 'mirror') ctx.fillRect(left, top + markerHeight - capHeight, right - left, capHeight);
        }
      }
    }
    ctx.restore();
    if (guides) {
      ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = colorsRef.white; ctx.lineWidth = 1; ctx.lineCap = 'butt'; ctx.beginPath();
      for (let i = 0; i < grid.count; i++) {
        const x = grid.left + (i + 0.5) * grid.pitch;
        ctx.moveTo(x, view.y); ctx.lineTo(x, bottom);
      }
      ctx.stroke(); ctx.restore();
    }
    if (exchange && !reduced) {
      const position = spectrumExchangeFrame(exchange, age);
      const { canvas: artist, y } = label('artist'), { canvas: title } = label('title');
      ctx.save(); ctx.beginPath(); ctx.rect(grid.creditLeft, y, grid.creditColumns * grid.pitch, artist.height); ctx.clip();
      if (position.artist + exchange.artist.length > 0) ctx.drawImage(artist, grid.creditLeft + position.artist * grid.pitch, y);
      if (position.title < grid.creditColumns) ctx.drawImage(title, grid.creditLeft + position.title * grid.pitch, y);
      ctx.restore();
      return position.next;
    }
    const cycle = Math.floor(Math.max(0, age) / readingSeconds), phase = Math.max(0, age) % readingSeconds;
    let index = 0, end = pages[0].seconds;
    while (index < pages.length - 1 && phase >= end) end += pages[++index].seconds;
    const { canvas, y } = label(index);
    ctx.drawImage(canvas, grid.creditLeft, y);
    // Page changes are instant content updates, including under reduced motion.
    return pages.length > 1 ? cycle * readingSeconds + end : Infinity;
  }
  return { configure, draw,
    describe: () => choice && ({ ...choice, columns: gridRef?.count, fontSize: gridRef?.inset === 4 ? 36 : 28,
      activeTextMotion: exchange && !reducedRef ? 'exchange' : 'static',
      barAlpha: SPECTRUM_OPACITIES[choice.barOpacity], dot: dot && { width: dot.width, height: dot.height, left: dot.left, font: dot.font },
      rows: exchange && !reducedRef ? [1] : pages.map(p => p.rows.length),
      placements: exchange && !reducedRef ? ['exchange'] : pages.map(p => p.placement),
      exchange: exchange && { artistColumns: exchange.artist.length, titleColumns: exchange.title.length, cycleSeconds: exchange.cycleSeconds, seconds: exchange.seconds } }),
    destroy() { labels.clear(); peakDot.destroy(); dot = texture = pattern = null; textureColor = undefined; },
  };
}
