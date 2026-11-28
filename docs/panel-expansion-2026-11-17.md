Panel expansion, 2026-11-17

> Dated implementation report. Use [current-state.md](current-state.md) for
> current designs and [the docs index](README.md) for subsequent refinements.

The normal panel extends upward by 18 pixels. Its border runs from y=845
through y=1052 at 1920×1080. The upper TTFX row's final ink is y=844; the
bottom row retains its first ink at y=1054 and final ink at y=1079. The
background terminal stays in the approved position. The one-pixel clearance
above the bottom row is retained.

Artwork now fills the frame interior at x=33, y=846, 1854×206. The previous
1800×180 surface left 28-pixel side gutters and five-pixel vertical gutters
inside the panel. The new surface has about 18% more rendered pixels, with
one pixel reserved for each frame border. Main-thread fallback rendering uses
the same aspect ratio as the worker.

Scenic crops reveal two more source rows above the previous window. Night
Highway shows 40 rows instead of 36; Earthrise shows 56 instead of 50 with
extended stars and lunar foreground. Woodland adds canopy, root and leaf
litter cells, with the framing trunks reaching the short edges. These are
additional scene cells rather than enlarging the old screenshot.

Mandelbrot increases from 200×20 to 216×24 cells (30% more samples at the same
two samples per cell). Hilbert has one connected 72×10-point path reaching
all four edges. The continuous DNA strand reaches both side edges and has
more vertical detail. Aurora, maze, train, skyline, lighthouse, synthwave,
plasma and Voronoi also use more rows. The deeper skyline water exposed an
out-of-range ripple-character lookup, now clamped to its dimmest glyph.

Clock, dashboard and quote backings reach the frame interior while keeping
text at its native proportions. Spectrum bars span the interior width and
use the additional height. Goal atmospheres use the expanded bounds. Alert
takeovers retain their original canvas position and dimensions. Panel
pinning, preview alerts, 12 fps artwork, and idle/visibility scheduling stay
in place.

Validation: all 39 scenes pass five frame/palette samples and three worker
renders each. Hilbert connectivity, full-width DNA, nine Chladni plates and
advancing Morse words pass. Browser checks cover 16 pinned scenes, six other
panel modes, hidden state and the original alert bounds. A white-glyph pixel
probe confirms identical ink counts and positions for both TTFX rows. The
19 JavaScript tests pass, including the clock's low-wakeup schedule and
hidden-source behavior. Screenshots and test results are retained under
`/tmp/overlay-panel-expansion`. Fallback rendering and DPR 2 keep the same
CSS bounds, with the worker using the appropriate backing resolution.
Both probe rows retain all 17,805 visible ink pixels in the sampled region.
High-DPI startup also exposed a queued xterm viewport refresh after font
fitting disposed its renderer. Fitting now updates the font options in
place. The background terminal keeps its existing font and placement.

Rendering cost

Matched 10-second art-only samples used a visible Chromium window, the AMD
Mesa renderer, 1920×1080 at DPR 1, one worker at 12 fps and 2.5 seconds of
warmup. CPU is CDP process CPU-time delta, including the worker, expressed
as a percentage of one core. These are single paired samples, not an OBS
or whole-system battery measurement.

| Scene | Renderer before → after | GPU before → after |
|---|---:|---:|
| Woodland | 8.50% → 8.59% | 4.60% → 4.60% |
| Mandelbrot | 18.18% → 23.48% | 7.59% → 8.59% |

Mandelbrot's additional samples have a measurable cost during that scene.
The chosen 216×24 grid adds detail with a cell pitch close to the original;
the viewport gain does not add timers or change the frame rate. Raw final
samples are in `cpu-final-fractal.json` and the woodland rows of
`cpu-initial-density.json` in the capture directory.
