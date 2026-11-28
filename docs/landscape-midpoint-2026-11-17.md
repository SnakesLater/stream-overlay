# Balanced landscape framing, 2026-11-17

> Dated framing checkpoint. Four cards subsequently received [custom scenery](custom-landscapes-2026-11-17.md).
> Current behavior is summarized in [current-state.md](current-state.md).

The scenic views now sit between the broad first pass and the close second
pass. Most original animations occupy 56% of the panel width. Prism City,
Salt Flat and Earthrise use 49–52%; the already panoramic highway uses 69%.
Each fills the existing 1854×206 interior with original, animated scenery
continuing into the ends.

The crop positions follow the detailed parts of each picture. Snow Train
includes the train and viaduct arches; the fjord combines its cabin,
mountains, aurora and reflections. Prism City includes the cloud, spire,
passing train and river together. Lava Wall includes three shelves and
the sign. Salt Flat includes the entire reflected diamond. The volcano
view includes its eruption, cone, lava field and a band of the lake. The
highway includes the complete moon, ridgeline, motel and moving road.
Tall compositions get more source rows rather than losing those features.

The ends match their actual displayed palette and coverage colors. Fixed,
faint grain prevents palette banding; sampled source light falls off into
the added scenery rather than forming horizontal streaks across the full
width. The source's original pixels and colors remain intact. The source
animation runs once per frame at the existing 12 fps cadence.

Lava-lamp geometry and color-distance tables are cached. The train's edge
history remains bounded and now covers the longer journey through the
wider left end. No additional animation timers were added.

Validation covers 28 JavaScript cases, including ten-second train-window
travel through the added scenery, moving wax with a still source, original
source preservation, empty lunar sky and renderer lifecycle. All 39 scenes
pass 195 frame/palette samples and 117 worker paints. All 13 scenic pins
were checked in the browser. The final painter also passes worker/fallback
pixel parity, hidden and reduced-motion pauses, DPR 2, alert placement,
and motion checks on Snow Train, Tokyo Rain and Lava Wall's outer ends.
Both sampled TTFX rows retain their 17,805 ink pixels and approved positions.

The final offline release build is running on 8787. Its served bundles match
the checkout byte-for-byte; live browser checks pass without console errors,
all 11 EventSub subscriptions remain connected, and private-file permissions
were retained.

The saved baseline, gallery and browser checks are under
`/tmp/overlay-landscape-midpoint`. The previous reports describe the earlier
compositions and retain their original measurements.

## Matched rendering samples

The baseline is the preceding close version, saved before editing. These
are single pairs of 10-second samples in visible AMD-accelerated Chromium,
at 1920×1080 and DPR 1, following 2.5 seconds of warmup. Both versions paint
1854×206, and every sample delivered 120 frames. CDP process CPU-time deltas
are percentages of one core; renderer totals include the art worker.

| Scene | Renderer before → after | GPU-process CPU before → after |
|---|---:|---:|
| Snow Train | 19.88% → 24.97% | 5.79% → 4.70% |
| Tokyo Rain | 17.50% → 19.49% | 4.50% → 5.20% |
| Lava Wall | 15.39% → 17.30% | 4.70% → 4.70% |

The wider moving ends add roughly 1.9–5.1 percentage points of renderer CPU
in these pairs. GPU-process CPU varies by scene. These are isolated-art
samples, not whole-overlay OBS or battery measurements; no battery saving
is inferred. Server CPU was not remeasured for this browser-only change.
Raw final results are in `cpu-final.json` in the artifact directory above.
