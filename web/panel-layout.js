// At 1920×1080 the normal canvas begins at y=833. These bounds put the
// frame between the complete TTFX glyph rows (last ink 844, first ink 1054).
export const PANEL_EXTRA = 18;
export const PANEL_FRAME = { x: 32, y: 12, width: 1856, height: 208 };
export const ART_VIEW = { x: 33, y: 13, width: 1854, height: 206 };
export const ART_ASPECT = ART_VIEW.width / ART_VIEW.height;

// Spectrum uses the complete safe height and the measured background columns,
// independently of the artwork frame's horizontal padding.
export const SPECTRUM_VIEW = { x: 0, y: PANEL_FRAME.y - PANEL_EXTRA / 2, width: 1920, height: PANEL_FRAME.height };
export function spectrumGrid({ left, width, cols, rowPitch, dotFont } = {}) {
  const pitch = width / cols;
  if (![left, width, cols, pitch].every(Number.isFinite) || pitch < 4 || width <= 0 || cols < 1) return null;
  const first = Math.max(0, Math.ceil(-left / pitch));
  const end = Math.min(cols, Math.floor((1920 - left) / pitch));
  if (end <= first) return null;
  return { left: left + first * pitch, pitch, count: end - first, first,
    ...(Number.isFinite(rowPitch) && rowPitch > 0 ? { rowPitch: Math.round(rowPitch) } : {}),
    ...(typeof dotFont === 'string' && dotFont ? { dotFont } : {}) };
}
