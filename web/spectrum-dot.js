// Reuse the native TTFX middle-dot glyph, including its antialiased edge.
// Font rasterization/readback happens only when the measured grid changes.
export function createSpectrumDot(makeCanvas) {
  let key, mask, sprite, result, colorRef;
  return {
    configure(grid, color) {
      const font = grid.dotFont || 'normal 35px monospace';
      const next = font + '/' + grid.pitch;
      if (key !== next) {
        key = next; colorRef = null; mask = sprite = result = null;
        const size = Number(/([\d.]+)px/.exec(font)?.[1]) || 35;
        const sample = makeCanvas(); sample.width = Math.ceil(grid.pitch); sample.height = Math.ceil(size * 2);
        const ink = sample.getContext('2d');
        ink.font = font; ink.textAlign = 'left'; ink.textBaseline = 'alphabetic'; ink.fillStyle = '#ffffff';
        ink.fillText('·', 0, size);
        const pixels = ink.getImageData(0, 0, sample.width, sample.height).data;
        let left = sample.width, right = -1, top = sample.height, bottom = -1;
        for (let y = 0; y < sample.height; y++) for (let x = 0; x < sample.width; x++) if (pixels[(y * sample.width + x) * 4 + 3]) {
          left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
        if (right < left) return null;
        const width = right - left + 1, height = bottom - top + 1;
        mask = makeCanvas(); mask.width = width; mask.height = height;
        mask.getContext('2d').drawImage(sample, left, top, width, height, 0, 0, width, height);
        sprite = makeCanvas(); sprite.width = width; sprite.height = height;
        result = { canvas: sprite, left, width, height, font };
      }
      if (result && color !== colorRef) {
        colorRef = color;
        const ink = sprite.getContext('2d');
        ink.globalCompositeOperation = 'copy'; ink.drawImage(mask, 0, 0);
        ink.globalCompositeOperation = 'source-in'; ink.fillStyle = color; ink.fillRect(0, 0, sprite.width, sprite.height);
      }
      return result;
    },
    destroy() { key = mask = sprite = result = colorRef = null; },
  };
}
