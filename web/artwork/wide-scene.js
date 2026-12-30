// The terrain is rendered at its full width, including lights and reflections.
// Crop rows only. Keep the original landmarks for foreground decorations.
export function wideScene(piece, top, rows, margin = 80, decorate) {
  const { cols, rows: height } = piece.meta;
  const right = cols - margin;
  if (top < 0 || top + rows > height) throw new RangeError('Invalid scene crop');
  return {
    meta: { ...piece.meta, rows, halftone: true, sourceColumns: { left: margin, width: right - margin } },
    default(options) {
      const frame = piece.default(options);
      const field = new Uint8Array(cols * height);
      const crop = field.subarray(top * cols, (top + rows) * cols);
      const render = (time, { color } = {}) => {
        const image = frame(time, { color: field });
        color?.set(crop);
        return image.slice(top * (cols + 1), (top + rows) * (cols + 1) - 1);
      };
      render.paint = decorate?.({cols, top, rows, left:margin, right, options});
      return render;
    },
  };
}
