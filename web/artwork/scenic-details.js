export const clamp = value => Math.max(0, Math.min(1, value));
export const mix = (a, b, amount) => a.map((value, i) => value + (b[i] - value) * amount);
export function hash(x, y = 0) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}
export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let u = x - ix, v = y - iy;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u) * (1 - v)
    + (hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u) * v;
}
export function random(seed = 0) {
  let state = (Number(seed) ^ 0x6d2b79f5) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ state >>> 15, 1 | state);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
export function surface(width, height) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}
export function cachedOverlay(draw, bounds = { x: 0, y: 0, width: 1854, height: 206 }) {
  let layer, viewWidth, viewHeight;
  return (ctx, width, height) => {
    const sx = width / 1854, sy = height / 206;
    if (!layer || viewWidth !== width || viewHeight !== height) {
      layer = surface(Math.ceil(bounds.width * sx), Math.ceil(bounds.height * sy));
      viewWidth = width; viewHeight = height;
      const ink = layer.getContext('2d');
      ink.scale(sx, sy); ink.translate(-bounds.x, -bounds.y);
      draw(ink);
    }
    ctx.drawImage(layer, bounds.x * sx, bounds.y * sy, bounds.width * sx, bounds.height * sy);
  };
}
export function trackedText(ctx, text, x, y, size, maxWidth, {
  family = '"Liberation Serif", Georgia, serif', tracking = 2.4,
  fill = '#ffedcf', stroke = '#40223f', shadow = '#bc5762',
} = {}) {
  ctx.save();
  ctx.font = `italic 700 ${size}px ${family}`;
  const advances = [...text].map(letter => ctx.measureText(letter).width);
  const fit = Math.min(1, maxWidth / (advances.reduce((sum, width) => sum + width, 0) + tracking * (text.length - 1)));
  ctx.translate(x, y); ctx.scale(fit, fit);
  ctx.lineJoin = 'round'; ctx.lineWidth = 1.8;
  ctx.fillStyle = fill; ctx.strokeStyle = stroke;
  ctx.shadowColor = shadow; ctx.shadowOffsetX = 1.4; ctx.shadowOffsetY = 1.4;
  for (const [i, letter] of [...text].entries()) {
    ctx.strokeText(letter, 0, 0); ctx.fillText(letter, 0, 0);
    ctx.translate(advances[i] + tracking, 0);
  }
  ctx.restore();
}
// Project a cached sign into a wall quad. All strips are baked once per visit.
export function projectSign(ctx, image, [tl, tr, br, bl]) {
  const point = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const strips = 160;
  for (let i = 0; i < strips; i++) {
    const a = point(tl, tr, i / strips), b = point(tl, tr, (i + 1) / strips), c = point(bl, br, i / strips);
    ctx.save();
    ctx.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]);
    ctx.drawImage(image, i * image.width / strips, 0, image.width / strips, image.height, 0, 0, 1.01, 1);
    ctx.restore();
  }
}
