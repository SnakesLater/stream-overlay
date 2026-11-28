Landscape definition, 2026-11-17

> Superseded wide-framing pass. Kept as measurement history; current art is
> described in [current-state.md](current-state.md).

The scenic panels now reveal 70–100 source rows, instead of the previous
22-row slices (Earthrise previously showed 56; Highway showed 40). Native
subjects keep their square-cell proportions. Original scenery extends
through the sides to fill the existing 1854×206 interior.

The wider views reveal the viaduct arches and mountains, acacia and dunes,
storm and farmhouse, neon street and reflections, fjord cabin and aurora,
complete prism spire, lava-lamp shelves, salt-flat reflection, temple roofs,
volcano slopes, orbital limb, lunar craters and the highway's full moon and
foreground. Woodland and the other generative and text pieces retain their
existing composition.

Side extensions are composed for each setting: snowy ridges and pines,
dunes and a star field, wheat and cloud banks, lit city blocks, warm river
reflections, lava fissures, salt crust, a continued planetary curve and dawn,
lunar crater bowls, and roadside terrain. Their palette and illumination
blend with sampled source edges. These margins are generated once per visit
and retain some source light across their full width. Only one original
source simulation runs for each frame.

The landscapes use a native-color pixel renderer. It reconstructs the
sample brightness from the source's four halftone coverage levels, retaining
the dithering and palette without antialiased font dots. Each frame updates
the central live samples in a small bitmap and copies it once to the panel
with smoothing disabled. The cached side samples stay in that bitmap. Other
ASCII artwork keeps the existing glyph renderer.

Both the worker and main-thread fallback use the same painter. The fallback
has one 12 fps timer, stopped for hidden sources, takeovers and reduced
motion. Changing reduced-motion preferences also pauses the worker. The
frame, both TTFX glyph rows, panel pinning and preview-alert placement retain
their approved positions.

Validation

25 JavaScript tests pass, including native color/coverage, opaque output,
cached margins, source-frame preservation, one source evaluation per frame,
live-region updates, option reset, and fallback timer lifecycle. All 39
scenes pass five frame/palette samples and three worker paints each.
Browser verification includes every scenic pin, worker/fallback pixel
parity, hidden and reduced-motion pauses, DPR 2, alert placement and the
unchanged 17,805 ink pixels in each sampled TTFX glyph row.

Matched rendering samples

These are isolated-art 10-second samples in visible, AMD-accelerated Chromium
at 1920×1080 and DPR 1, after 2.5 seconds of warmup. Both versions paint the
same 1854×206 surface. Each delivered 120 frames during its sample. Values
are CDP renderer (including worker) and GPU-process CPU-time deltas, as a
percentage of one core. They are single pairs, not whole-overlay OBS or
battery measurements.

| Scene | Renderer before → after | GPU-process CPU before → after |
|---|---:|---:|
| Snow Train | 7.59% → 7.59% | 2.60% → 2.10% |
| Tokyo Rain | 9.10% → 6.80% | 3.40% → 2.10% |
| Night Highway | 8.89% → 9.89% | 3.30% → 2.10% |

The deeper highway view costs about one additional percentage point of
renderer CPU in this sample. The other two renderer samples were level or
lower; GPU-process CPU was lower in all three. No server CPU or battery
saving is inferred from these browser-only measurements. The first cached
scenery setup happens outside these warmed samples.

Raw captures, scene samples, source baseline and benchmark JSON are under
`/tmp/overlay-landscape-detail`. Use `cpu-matched.json` for Snow Train/Tokyo
and `cpu-highway-final.json` for the final highway framing.
