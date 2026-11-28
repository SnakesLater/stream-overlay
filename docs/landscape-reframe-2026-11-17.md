# Closer landscape framing, 2026-11-17

> Superseded close-framing pass. Kept as measurement history; see the
> [middle view](landscape-midpoint-2026-11-17.md) and [custom cards](custom-landscapes-2026-11-17.md).

This revision replaces the wide static margins from the first landscape
definition pass. The original moving scene now spans about 81% of the art
width in most landscapes, with 71–76% reserved for the taller Earthrise,
Prism City and Salt Flat compositions. Default end pieces are about 179
screen pixels per side inside the existing 1854×206 interior.

Each camera is framed individually around its subject, using 32–48 source
rows. This intentionally restores closer views rather than showing the
entire height of every original scene. Woodland and the other generative
and text scenes keep their existing compositions.

The smaller ends continue the setting and follow the source's current
lighting. The column directly beside each source edge uses its actual live
sample; a short transition blends into the added scenery. Snow Train's
left end continues the viaduct bays, mortar and snow cap, while the right
end continues the hillside. The fjord ridges and lava-lamp shelf geometry
also follow their source neighbors.

Rain, snow, reflections, wind, lava wax and selected stars carry motion into
the ends. Departing train windows continue left using a bounded history
of seven edge rows; the history clears when the scene clock restarts. No
additional source simulations run. Most geometry is cached, color blending uses
cached weights, and palette/coverage combinations are resolved to RGBA
once instead of repeating channel arithmetic for every painted pixel.

Prism City's old five-row sky remap was removed because it duplicated a
band in the new closer view. Both render paths still use the native-color
pixel painter with smoothing disabled, one bitmap copy per frame, and the
existing 12 fps cadence and visibility/reduced-motion pauses.

The panel bounds, top and bottom TTFX alignment, chat, Twitch permissions,
and preview-alert positions are unchanged by this revision.

## Validation

All 27 JavaScript cases pass. They cover source-frame preservation, one
source evaluation per frame, live edge continuity, bounded train history,
empty lunar sky, full-frame color updates, opaque coverage colors, DPR,
fallback timer lifecycle, chat behavior and panel scheduling.

All 39 scenes pass five source-frame/palette samples and three worker
paints each: 195 samples and 117 paints. Browser checks cover all 13 scenic
pins, worker/fallback pixel parity, DPR 2, hidden/reduced-motion pauses,
alert placement and the existing 17,805 ink pixels in each sampled TTFX
glyph row. The final optimized painter was also checked with moving Snow
Train, Tokyo Rain and Lava Wall ends: their outer 160 pixels on both sides
changed by 6,296, 6,427 and 7,400 pixels respectively across an 800 ms pair.
These counts establish motion, not a performance saving.

The final frontend bundles were included in an offline release build and
verified byte-for-byte on the live 8787 server after restart. Live browser
checks passed with no console errors; all 11 EventSub subscriptions remain
connected, and private-file permissions were retained.

## Matched rendering samples

The baseline is the previous live version with the large static ends,
saved before this revision. These are isolated-art 10-second samples in
visible, AMD-accelerated Chromium at 1920×1080 and DPR 1, after 2.5 seconds
of warmup. Both versions paint the same 1854×206 surface and delivered 120
frames per sample. Values are CDP process CPU-time deltas as percentages
of one core; renderer totals include the worker.

| Scene | Renderer before → after | GPU-process CPU before → after |
|---|---:|---:|
| Snow Train | 18.68% → 20.58% | 5.09% → 4.60% |
| Tokyo Rain | 18.00% → 15.89% | 4.70% → 4.60% |
| Lava Wall | 13.59% → 15.50% | 5.00% → 4.70% |

In these single pairs, Snow Train and Lava Wall cost about 1.9 percentage
points more renderer CPU, while Tokyo Rain cost about 2.1 points less.
GPU-process CPU was slightly lower. This is a small rendering tradeoff for
the closer views and moving ends, not evidence of a whole-overlay or
battery saving. Samples from the earlier report were taken separately and
are not interchangeable with this baseline. Server CPU was not remeasured
because this revision changes only browser artwork and its painter.

The raw final samples are in
`/tmp/overlay-landscape-reframe/cpu-optimized.json`. Candidate captures,
layout checks and the saved baseline are in the same directory. The
previous definition report describes the superseded wide-margin design.
