const COVER = [0, 0.3, 0.6, 1], DOTS = ' ·•●';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

// Recover the source's intended sample brightness from its halftone coverage.
// One small native bitmap replaces thousands of antialiased font-glyph blits.
export function createScenicRenderer(canvas, scene, {
  width, height = width * scene.meta.rows * (scene.meta.cell ?? 1) / scene.meta.cols,
  scale = 1, options = {},
}) {
  const { cols, rows, palette, ground } = scene.meta;
  const inks = palette.map(rgb), background = rgb(ground);
  canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const field = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cols, rows)
    : Object.assign(canvas.ownerDocument.createElement('canvas'), { width: cols, height: rows });
  const source = field.getContext('2d');
  const image = source.createImageData(cols, rows);
  // Each palette color has just four coverage levels. Resolve those once,
  // then copy complete RGBA pixels without per-frame channel arithmetic.
  const shades = new Uint8ClampedArray(inks.length * 4 * 4);
  for (let ink = 0; ink < inks.length; ink++) for (let level = 0; level < 4; level++) {
    const at = (ink * 4 + level) * 4;
    for (let c = 0; c < 3; c++) shades[at + c] = background[c] + (inks[ink][c] - background[c]) * COVER[level];
    shades[at + 3] = scene.meta.clearGaps && !level ? 0 : 255;
  }
  const packed = new Uint32Array(shades.buffer), pixels = new Uint32Array(image.data.buffer);
  const color = new Uint8Array(cols * rows);
  let frame = scene.default({ ...scene.meta.options, ...options });
  return {
    render(time) {
      const lines = frame(time, { paper: false, color }).split('\n');
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const at = y * cols + x, level = Math.max(0, DOTS.indexOf(lines[y][x]));
        const ink = color[at] < inks.length ? color[at] : 0;
        pixels[at] = packed[ink * 4 + level];
      }
      source.putImageData(image, 0, 0);
      if (scene.meta.clearGaps) ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(field, 0, 0, canvas.width, canvas.height);
      frame.paint?.(ctx, canvas.width, canvas.height, time);
      return frame.events?.(time) || [];
    },
    reset(options) {
      frame = scene.default({ ...scene.meta.options, ...options });
    },
    update(data) { frame.update?.(data); },
    media(data) { frame.media?.(data); },
    radarSnapshot() { return frame.radarSnapshot?.(); },
  };
}

export function mountScenic(canvas, scene, options) {
  const renderer = createScenicRenderer(canvas, scene, options);
  let timer = null, time = options.time ?? 0;
  const fps=options.fps===30?30:12;
  const render = () => { for(const cue of renderer.render(time)) options.onCue?.(cue); time += 1 / fps; };
  render();
  function setPlaying(playing) {
    if (playing && timer === null) timer = setInterval(render, 1000 / fps);
    else if (!playing) { clearInterval(timer); timer = null; }
  }
  return { setPlaying, update(data) { renderer.update(data); renderer.render(time); }, media(data) { renderer.media(data); if(data.track)renderer.render(time); }, radarSnapshot: renderer.radarSnapshot, destroy: () => setPlaying(false) };
}
