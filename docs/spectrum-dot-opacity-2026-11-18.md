# TTFX peak dots and spectrum opacity

Implementation `88f21d6` on `ui/spectrum-dot-opacity`, from clean checkpoint
`1d006a8` on `ui/spectrum-text-exchange`. The existing text exchange, placement
matrix, theme colors and compatibility rules remain available.

## Behavior

Peak dots now reuse the background terminal's actual U+00B7 middle-dot glyph
and measured font. At native 1920×1080, normal 35px monospace produces a 7×6px
ink shape, seven pixels from each cell's left edge. Its antialiased alpha
mask matches the native DPR 1 TTFX screenshot pixel for pixel. Thin bars get
one dot per TTFX column; thick bars get a balanced pair, one on each underlying
column. Rising and mirrored peaks stay inside the safe panel band. Near-center
mirror markers merge to avoid painting the same dot twice.

`barOpacity=solid|translucent|light` selects 100%, the previous 80%, or a lighter
65%. Without a pin, opacity is another compatible per-appearance choice and
participates in recent-pattern avoidance. It stays fixed across frames,
metadata updates, hiding and alerts. Only bars and peak markers change alpha;
artist/title images and their black outline retain full opacity. `fill=solid`
still controls the surface independently from `barOpacity=solid`.

The actual glyph is rasterized/read back only when its measured font or native
pitch changes. One small alpha mask and tinted sprite are retained; theme peak
color changes retint the sprite. Frames blit the cached glyph. There are no
new DOM surfaces, timers, audio connections, FFTs or higher feed rates.
Reduced motion continues to show static text only; OBS-hidden time pauses draws.

## Validation

- 78 JavaScript cases, 25 locked/offline Rust release tests, release Clippy
  with warnings denied, both bundle rebuilds/consistency and the embedded
  release build passed.
- Unit checks cover the opacity chooser, full-alpha static/exchange text,
  thick paired markers, near-center mirror merging, font/tint caching,
  silent reset, safe geometry and reduced-motion suppression.
- The candidate browser matrix passed 24 native 1920×1080 views: thin/thick,
  rising/mirrored peaks, static/exchange text and all three opacities. Every
  marker matches the measured native DPR 1 alpha mask and column positions.
  Text bitmaps are identical between opacity settings, and body pixel alpha
  is 255/204/166. No per-frame glyph readback or out-of-band ink occurred.
- DPR 2 worker/no-worker checks passed CSS dot dimensions, safe bounds,
  hidden pauses and reduced-motion suppression/idle sleep. These do not claim
  pixel-for-pixel native DPR 2 background mask parity: the separate forced-white
  WebGL terminal screenshot fixture was blank at DPR 2.
- The served release also passed the 24-view opacity matrix and DPR 2
  visibility/reduced-motion/no-worker checks. Golden TTFX rows retained 17,805
  sampled ink pixels each at y=819–844 and 1054–1079. Five art aliases/pins,
  scenic worker/fallback pixel parity, visibility, DPR 2 and y=816 alerts passed.
  HTML and both bundle hashes match the checkout; all 11 Twitch EventSub
  subscriptions reconnected.
- Goals were privately saved/rechecked at revision 0, bits 0, gifts 0 before
  restart. Listener/callback contracts and ignored 0600 server-only private
  files remain intact. The isolated measurement server was stopped.
- Native served static text checks passed all placements, long-title fallback,
  monochrome/outlined text, theme recoloring, Unicode and DPR 1/2 no-worker
  rendering. The exchange regression passed both rests/directions, the exact
  character-count handoff, completed return, hidden/alert phase preservation
  and reduced-motion/over-wide static fallbacks.
- All 87 local documentation links pass across 31 Markdown files. Brief
  sections 4 onward and deployed quotation content remain verbatim against
  the starting checkpoint; all pending landscape/monitor work is retained.

Screenshots and JSON results are in `/tmp/overlay-spectrum-opacity/`.
No new sound was added; remote CI remains unverified.

## Optimized samples

Same isolated release server on loopback 8792, colorshift background,
“Midnight City · M83”, 48 bands fixed at 0.5 at about 47Hz, 1920×1080, DPR 1,
visible rising thick bars with solid surface, peak dots, static text, original
theme roles and 80% opacity. Each ten-second sample followed 2.5 seconds of
warmup with a 60Hz animation cap. Hardware rendering was ANGLE/AMD Radeon
(radeonsi renoir ACO), Mesa 26.2.5. OBS was absent in both samples; other system
load was uncontrolled. CPU uses one core as 100%; server excludes TTFX/audio
children.

| View | Server | Renderer | GPU process | Main clears |
|---|---:|---:|---:|---:|
| Previous 4×2px markers | 2.4% | 18.2% | 8.6% | 600 |
| Native 7×6px paired dots | 2.6% | 22.0% | 10.4% | 600 |

The matching-dot sample used 3.8 percentage points more renderer CPU and 1.8
more GPU-process CPU in this single comparison, with matched draw counts.
Thick bars now stamp twice as many native dots instead of one small rectangle.
These samples do not establish a statistically significant cost difference or
an efficiency gain. They received 299–300 TTFX and 469–470 audio events, with
zero main-canvas text measurements or browser errors. An earlier after-attempt
was interrupted by a closed browser and yielded no sample. These are isolated
process/browser samples, not whole-OBS or battery measurements.

## Previews

- [Solid mirrored peaks](http://127.0.0.1:8787/?panel=spectrum&bars=thick&layout=mirror-peaks&caps=dots&barOpacity=solid&textMotion=exchange&sound=off)
- [Original translucency](http://127.0.0.1:8787/?panel=spectrum&bars=thick&layout=mirror-peaks&caps=dots&barOpacity=translucent&textMotion=exchange&sound=off)
- [Lighter translucency](http://127.0.0.1:8787/?panel=spectrum&bars=thick&layout=mirror-peaks&caps=dots&barOpacity=light&textMotion=exchange&sound=off)
- [Thin dotted peaks](http://127.0.0.1:8787/?panel=spectrum&bars=thin&layout=peaks&caps=dots&barOpacity=light&sound=off)

Next batch remains section 5, genuine system-monitor gauges, in the
[complete brief](art-polish-next.md). All pending landscape requirements and
quotation research remain preserved.
