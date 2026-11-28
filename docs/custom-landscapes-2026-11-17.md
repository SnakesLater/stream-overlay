# Custom landscape cards, 2026-11-17

Four cards now have compositions made for their subjects rather than the
previous generic side scenery.

The salt-flat card contains its complete prism and reflection between two
volcano views. The flanks use the central 120 columns of the full-height
volcano source, retaining the ash clouds above. One volcano frame supplies
both mirrored sides; a second source evaluation is not needed for the
other flank. Both share an orange, aqua, violet or magenta lava palette,
selected once per appearance. The salt-flat colors stay intact. This
replaces the two separate rotation entries with one card, taking the
rotation from 39 to 38 scenes. The old `salt-flat` and `volcano-night` pins
both resolve to it; `caldera-prism` is another alias.
The compositor copies 120 + 200 + 120 native columns directly into a
440×100 field, avoiding duplicated horizontal samples.

Tokyo Rain's view starts at native row 6 and includes 68 rows, moving the
walker lower while revealing more signs. Custom facade bays, storefronts,
colored tubes and wet aprons replace the old ends. A perspective sign reads
“Neon Rentals”; smaller NIGHT ARCADE and OPEN signs complete the street.

Earthrise's main view is shifted left to make room for a starfield on the
right. Lunar terrain is attached to the actual source edge and curves out
of view there, removing the disconnected moon shelf. Twenty-two additional
stars twinkle over the end scenery. Floating end-card lettering uses the
installed Liberation Serif in bold italic, with tracking, a warm outline
and a small shadow. No font download is required. Each visit picks a
space-themed phrase such as “See you, Space Cowboy…” or “Chase your stellar
dream…”. There are 24 possible grammatical combinations.

Snow Train's lower crop edge follows the actual base of the middle house;
the 72-row view reveals more of the moon and upper mountain range. The
right end has a continuous summit and descending shoulder in place of
diagonal bands. The left end continues the bridge bays, cornices and snow
cap, using sampled source materials. Snow and departing train windows
continue through these ends on the existing scene clock.

Signs and title lettering are baked into cropped textures once per visit
and pixel density, with only bitmap copies during animation. The source
simulations retain the existing 12 fps cadence. The scene decorator is
shared by the worker and main-thread fallback; hidden-source and reduced
motion pauses also stop the lettering, neon and twinkles. A new appearance
receives a seed in the panel controller, passed to both render paths.
`artSeed` is an optional URL parameter for reproducible previews.

## Validation

37 JavaScript cases pass, covering the full prism, mirrored flanks, stable
per-visit hue choices, phrase grammar and variety, the open lunar starfield,
the house anchor and mountain shoulder, pin aliases, source preservation,
asymmetric ends, decoration order and texture reuse at both pixel densities.
Existing chat, scheduler and panel-content cases also pass.

All 38 scenes pass 190 frame/palette samples and 114 worker paints. Browser
checks cover 13 scenic pins including both aliases of the combined card,
worker/fallback pixel parity including the lettering, DPR 2, hidden and
reduced-motion pauses, alert placement and motion in the outer scenery.
Both sampled TTFX glyph rows retain their 17,805 ink pixels and positions.
Orange and magenta lava, different phrases and two animation times were
visually inspected.

The final offline release build is live on 8787. All four updated cards and
the old volcano alias pass live browser checks. Served bundles match the
checkout; there are no console errors, all 11 EventSub subscriptions remain
connected, and private-file permissions are retained.

The saved baseline, preview gallery and raw checks are under
`/tmp/overlay-custom-landscapes`. Earlier reports retain their own designs
and measurements.

## Matched rendering samples

These are single before/after pairs in visible, AMD-accelerated Chromium
at 1920×1080, DPR 1. Each uses 2.5 seconds of warmup followed by a 10-second
sample, painting the same 1854×206 surface. All samples delivered 120
frames. Values are CDP process CPU-time deltas as percentages of one core;
renderer totals include the art worker.

| Scene | Renderer before → after | GPU-process CPU before → after |
|---|---:|---:|
| Snow Train | 22.28% → 24.19% | 4.40% → 4.60% |
| Tokyo Rain | 21.00% → 19.99% | 4.60% → 5.00% |
| Earthrise | 15.29% → 15.20% | 4.70% → 5.10% |
| Salt Flat → combined card | 10.79% → 13.19% | 1.90% → 1.90% |

The first three pairs are in `cpu-final.json`. The combined card's final
pair is in `cpu-composite.json`, collected separately after the native-width
packing change. Its absolute baseline was lower in that run; do not infer
an optimization saving from comparisons between separate runs.

In these matched pairs, Snow Train adds about 1.9 renderer CPU points,
Tokyo is about 1 point lower, Earthrise is essentially level, and the new
combined card adds about 2.4 points over the old single salt-flat card.
The combined card contains additional animated scenery. These samples are
not whole-overlay OBS or battery measurements; no battery saving is
inferred. This change contains no server processing changes, and server
CPU was not remeasured.
