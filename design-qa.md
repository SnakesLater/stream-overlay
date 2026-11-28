# Hardware dashboards — design QA

final result: passed

## Delivery speedometer reference — 2026-11-28

final result: passed

Compared the supplied artwork and the 400×223 gauge crop from the 1920×1080
cockpit preview side by side. The first pass let the digits crowd the start
of the curve and showed a rectangular glow behind the headline. Narrowed
the digits, raised their baseline area, and adjusted the headline blend.
The revised crop shows clear separation between the digits and the curve.

The headline and bar artwork use the supplied image, cropped in place. The
live digits and limit use local Orbitron, with different numeral shapes from
the source and a small MPH caption for the requested color change. The dark
frame, cyan and red-orange palette, label placement and rising bar profile
track the reference. Verified the dim and illuminated headline, red speed
and MPH at equality and above, the unknown limit and parked states, and the
scenic panel with and without its worker.

## Current five-module console pass — 2026-11-19

The user approved the fuller physical console adaptation within the existing
1854×206 interior. The [native console](docs/design/lagrang3-console-native.png)
and [before/after comparison](docs/design/lagrang3-console-comparison.png) use
controlled telemetry and a marked fictional COMM preview. Full 1920×1080,
DPR2, charging, missing/asleep/offline, hot/slow-RTT and Unicode views were
inspected. No actionable overlap/clipping finding remains.

The five specified modules have 270/390/255/350/557px widths with four 8px gaps.
Three-pixel beveled gunmetal frames, dark inset glass, screws, stencil labels,
static scanlines and green/amber/crimson readouts implement the approved fixed
palette. Seven-segment digits and monospace captions retain fixed advances.
GPU and CPU auxiliary readings remain grouped; HOME FS and GiB stay explicit.
COMM keeps three readable two-line entries next to the 200px scope. The tape
bay is a functional live-data visual with moving hubs and existing FFT bars.

123 JS and 43 Rust release tests, Clippy, all three generated-artifact checks
and rebuilt release pass. Native candidate/served checks cover exact worker/
fallback pixels, cached layers, real schema/hashes, aliases, DPR2, fixed palette,
transport movement/pause, frozen hidden frames and static reduced motion.
The standalone file opens without external requests and supports its adapters.
Saved cockpit-classic, mecha/Cyberdeck, both complete TTFX rows and alert y816
retain their checks. Successful matrices have no page errors. See the
[console report](docs/lagrang3-console-2026-11-19.md) and `/tmp/overlay-console/`.
No CPU/battery-saving or remote CI result follows from these checks.

## Previous cassette artwork pass

The requested 90s anime digi-analog cassette treatment builds on saved COMM
checkpoint `56d9f42`. The [native polished strip](docs/design/lagrang3-cassette-native.png),
[before/after comparison](docs/design/lagrang3-cassette-comparison.png) and
[focused right-side comparison](docs/design/lagrang3-cassette-detail.png) were
inspected along with the full 1920×1080 stage and DPR2 theme view. Hardware
values/palette are controlled; COMM is a marked fictional local preview, with
timestamps reflecting each capture time.

Layered lips and seams give the elliptical bays more weight. Engraved scales,
instrument wells, slotted screws, cartridge pulls and etched tuner trim bring
the analog/cassette detail into the existing layout. COMM gains inset glass,
stationary scanlines and quiet column/row rules. The new CPU thread inset was
tightened after initial review to fit completely inside its curved bay. Final
captures have no remaining actionable overlap/clipping findings.

The exact Lagrang3 name, all instrument content, three COMM rows and HOME FS
remain readable. The stage, x33/y846 1854×206 artwork, center 200px scope, font
path and theme roles remain. Every new detail lives in the existing cached
static plate; live drawing, data/history and scheduling are unchanged.

113 JS and 42 Rust release tests, release Clippy, bundle consistency and the
embedded release pass. Candidate/served matrices pass exact worker/fallback
pixels, static-plate reuse, DPR2/theme invalidation, aliases, missing/offline/
asleep states, visibility and reduced motion. Served hashes, activity snapshot,
quiet-channel/reload behavior, saved mecha/Cyberdeck pixels, full TTFX glyph
rows and preview-alert bounds pass. No page errors were recorded. See the
[artwork report](docs/lagrang3-cassette-2026-11-18.md) and
`/tmp/overlay-cassette/` for evidence. No performance or remote CI claim is made.

## Previous COMM and compact-instrument pass

The user requested a bottom-right communications monitor and allowed modest
layout changes toward modular digi-analog instruments. The comparison target
is the saved [Lagrang3 native view](docs/design/lagrang3-native.png), checkpoint
37723da. Both baseline and new [native view](docs/design/lagrang3-comm-native.png)
are 1854×206 CSS/pixels at DPR1 in the same 1920×1080 stage. The
[combined comparison](docs/design/lagrang3-comm-comparison.png) and
[focused right-side comparison](docs/design/lagrang3-comm-detail.png) were opened
and inspected together. Telemetry values/palette are controlled; the added
COMM data is a clearly marked fictional local preview.

No actionable P0/P1/P2 overlap/clipping findings remain. A review clarification
restored the explicit HOME FS label in the compact storage footer; final
captures include it. The initial COMM layout was otherwise retained after
inspection. The curved left bays and 200px center scope keep their bounds;
CPU/temperature/power labels sit on their instruments. RAM/storage/network
use small, distinct housings above the three-row COMM readout. The lower-right
plotting rail runs below the display rather than through its text.

- Typography: existing monospace/JetBrains Mono Nerd Font, primary compact
  values at 18–20px, COMM body 12px, times/types 11px and supporting labels
  9–11px. No new font-loading path. Timestamp/type/name columns stay separated;
  long event fields are grapheme-clipped and bounded.
- Layout/spacing: native x33/y846 bounds remain 1854×206; DPR2 retains CSS
  dimensions. Labels share their hardware instrument, all related measurements
  remain grouped, and COMM fits wholly inside the right-side display bezel.
- Colors/tokens: existing theme roles supply ink/foreground/cyan/accent and
  contact colors. Type labels use accent, timestamp text signal color, and
  names/details foreground. Theme recoloring invalidates the static plate.
- Asset quality: functional canvas instrument linework, allocation cells and
  text remain native and crisp. No illustration/photo/logo asset was replaced;
  this functional layout pass precedes further artwork polish.
- Copy/state: COMM, RX LOG and SESSION/PREVIEW distinguish receipt history
  from the radar. Real event actors are activity labels, not identified watchers.
  Waiting/empty states are explicit. No viewer total or network identifier is
  drawn. The preview contains no real activity and causes no alerts/totals.

113 JS tests, 42 Rust release tests, Clippy, bundle consistency and embedded
release checks pass. Native candidate/served matrices pass exact worker/fallback
pixels, plate reuse, hidden/covered/off-card stops, reduced motion, missing/
offline/asleep states, DPR2/theme, aliases and served hashes. Real initial SSE
activity snapshot, quiet-channel state and page reload checks pass. Populated
Twitch history was not fabricated on the server: notification/cache/replay
tests exercise it in memory, with a page-local demo for visual review.

The preserved skins, both full TTFX rows (17,805 sampled ink pixels each) and
alert y816 pass their native checks. Fixtures isolate real metadata updates;
timestamp/event amounts are distinguished from the audience counter in the
harness. Successful matrices record no application page errors. Artifacts are
in `/tmp/overlay-comm/` and `/tmp/overlay-cockpit/legacy/`. The in-app browser
host remains unavailable; the established native Chromium workflow is used.
No CPU/battery-saving claim or remote CI pass follows from these checks.

## Lagrang3 naming follow-up

The user chose **Lagrang3**, preserving that exact spelling/capitalization.
The [named native capture](docs/design/lagrang3-native.png) shows the cached
title in the upper-left, with the role legend/status shifted right for clear
spacing. The 1854×206 bounds, centered radar and existing pins are retained.
The native capture was inspected at 1920×1080; no title/legend overlap or
clipping is visible. The original untitled evidence below is historical.

## Original untitled cockpit pass

- Source visual truth: [selected third cockpit concept](docs/design/radar-cockpit-reference.png),
  1717×916 pixels. Content crop x0/y640, 1717×276; proportional width
  normalization gives 1854×298. The title is deliberately omitted as requested.
- Implementation: [native fixture](docs/design/radar-cockpit-native.png),
  1854×206 CSS/pixels at DPR1, inside a 1920×1080 stage. DPR2 retains the CSS
  bounds with a 3708×412 backing surface. The shorter established strip is an
  intentional viewport constraint; the scope stays circular at 200px diameter.
- Evidence: [combined comparison](docs/design/radar-cockpit-comparison.png) and
  [focused GPU/CPU/power/scope comparison](docs/design/radar-cockpit-detail.png).
  Both source and implementation were inspected together, then the focused
  regions and full native stage were inspected for small-text fit.
- State: CPU25%/64°C; AMD17%/64°C, NVIDIA42%/71°C with VRAM; battery82%/12.5W;
  RAM7.2/15GiB, storage412/1000GiB; NET120/16Mb/s and16ms; TRAVEL01:23:45;
  anonymous audience dots plus three independent observed chat contacts.

### Findings and comparison history

1. [P2, fixed] Lower GPU VRAM text crossed the elliptical frame. It was moved
   up/inward, given explicit GiB units and fitted inside its curved bay.
2. [P2, fixed] The CPU thread comb crossed its bay at the lower ends. Its width
   was reduced to 170px; the revised capture shows clearance at both ends.
3. [P2, fixed] The role legend touched the lower plotting rail. It now occupies
   the clear upper-left area, with telemetry status taking that space when needed.
4. [P2, fixed] Subpixel audience dots had tiny worker/fallback raster differences
   (49 pixels, mostly one channel level). Physical-pixel snapping gives exact
   decoded pixel parity in the final reduced-motion fixtures.
5. [Expected constraints] The source's larger radar and vertical spacing are
   recomposed into the fixed 206px height. Its decorative NET activity bars are
   omitted because no corresponding signal-quality measurement exists. Names
   and viewer numbers remain absent; badge/event contacts are a separate rail.

No actionable P0/P1/P2 findings remain in the revised comparison.

### Required fidelity surfaces and behavior

- Typography: existing host monospace/JetBrains Mono Nerd Font, bold primary
  numbers with supporting 10–14px labels. The generated source's more condensed
  face remains a P3 difference; no extra font-loading path was added.
- Spacing/layout: centered circular scope, linked orbital rails, unequal curved
  bays and hardware ownership match the selected composition. Full native
  bounds and complete TTFX ink remain outside the cockpit. No camera outline
  or new navigation/form surface was introduced.
- Colors/tokens: navy/ivory/cyan/amber sample palette is compared directly;
  production follows live theme roles. Contact roles use green/magenta/accent/
  cyan, with neutral unknown contacts and an outline for multiple roles.
- Assets/image quality: this reference consists of editable instrument UI,
  geometric plotting lines and text, without illustration/logo/photo assets.
  Crisp canvas instruments and a cached DPR-specific static plate preserve
  live theming; no source screenshot is rasterized into the app.
- Copy/content: the working title is removed. GPU/CPU/PWR/RAM/MEM/NET, TRAVEL,
  AUDIENCE and CHAT CONTACTS are functional labels. Real/offline/unknown/asleep/
  stale readings replace illustrative data; no user identity or viewer count
  is drawn. The contact rail makes no watcher-identification claim.

Candidate and served browser matrices pass exact worker/fallback pixels,
hidden/covered/off-card pauses, reduced motion, cache reuse, missing/offline/
asleep states, DPR2, theme invalidation, legacy alias and served asset hashes.
Saved mecha/Cyberdeck fixtures also pass exact worker/fallback pixels, complete
TTFX rows (17,805 sampled pixels each, y819–844 and y1054–1079) and alert y816.
No application page errors were recorded in the successful matrices. One served
browser session closed unexpectedly; the full repeat passed. Cockpit stream
fixtures are isolated from real metadata updates for stable state comparison.
Artifacts: `/tmp/overlay-cockpit/live.json`, `comparison.json`, and `legacy/live.json`.
The in-app browser host remained unavailable; the previously authorized native
Chromium workflow supplied the evidence. Local tests do not prove remote CI.

## Previous network/stream dashboard pass

Mecha is updated and option 2, Afterhours Cyberdeck, is implemented. Current
evidence: [mecha comparison](docs/design/network-hardware-comparison.png),
[Cyberdeck comparison](docs/design/network-cyberdeck-comparison.png),
[native mecha strip](docs/design/network-hardware-native.png) and
[native Cyberdeck strip](docs/design/network-cyberdeck-native.png).
The second [source concept](docs/design/cyberdeck-system-dashboard-reference.png)
is retained; its dark presentation margins are visible in the comparison.
Both source images are normalized by width; their presentation heights do not
override the 1854×206 artwork contract.

- The requested NET/STREAM sidebar reserves 254px at the right. Hardware
  instruments compress horizontally by about 14%, with identical vertical
  bounds. Labels, primary values and footers remain separated.
- Cyberdeck retains thin cyan console frames, amber primary values, upright
  battery and thread heatmap. GPU/storage traces fill only from received
  samples; an empty initial trace is truthful. CPU owns temperature/threads;
  PWR owns battery watts/state.
- Sidebar copy is NET, RX/TX, TCP RTT, STREAM, TRAVEL and ALLIES. Network
  labels contain no interface/address identifiers. No viewer number is drawn;
  anonymous equal-size dots hold for each appearance. Offline/unknown remains
  distinct from an actual zero-viewer live stream.
- The restarted release passes exact decoded worker/fallback pixels for both
  pins, native bounds, served bundle hashes, hidden pause and reduced motion.
  Legacy alias/alternate skin at DPR2 and alert y816 pass. Complete TTFX ink
  remains y819–844 and y1054–1079, 17,805 sampled pixels per row.
- Pre-interruption captures also exercised offline/missing data, sleeping
  NVIDIA, theme recoloring, reduced-motion live updates and off-card polling.
  Those temporary artifacts were cleared by power loss. Current native
  fixtures/comparisons are saved here; repeated live results are in
  `/tmp/overlay-network-dashboard/live.json`.

The native images were inspected at full width and within the 1920×1080 stage.
There are no remaining overlap/clipping findings. Small supporting monospace
labels and less condensed headings are adaptations to the fixed strip.
This read-only canvas component adds no navigation/form surface. The following
five-module first-pass evidence is historical.

## Previous five-module pass

## Target and normalization

- Source visual truth: [selected option 1](docs/design/mecha-system-dashboard-reference.png).
- Source PNG: 1688×932, including presentation margins. Content crop:
  x=0, y=357, width=1688, height=250; proportional width normalization gives
  1854×275. This is a concept band, not the shipping viewport specification.
- Implementation: [native fixture](docs/design/mecha-system-dashboard-native.png), 1854×206
  CSS pixels at DPR 1; stage 1920×1080. The original artwork bounds override
  the taller mock. No raster stretching is used in the implementation.
- Full comparison: [selected concept and implementation](docs/design/mecha-system-dashboard-comparison.png).
- Focused GPU/CPU comparison: [detail evidence](docs/design/mecha-system-dashboard-detail.png).
- State: controlled CPU25%/64°C, AMD17%, NVIDIA42%, battery82%/12.5W,
  RAM7.2/15GiB and storage412/1000GiB; reference palette applied to both.
- Native snapshots also cover real telemetry, missing readings, DPR2 and live
  theme colors. The in-app browser host was unavailable; isolated Chromium
  produced the browser-rendered evidence using the project's existing checks.

## Findings and comparison history

1. [P2, fixed] GPU VRAM footer overlapped its segmented meter in the first
   capture. The footer baseline moved ten pixels lower. The revised combined
   and focused comparison show a clear gap, including the second GPU row.
2. [P2, fixed] Header tabs were too short relative to the reference and model
   labeling crowded the GPU value. Tabs were widened and RTX/3060 stacked.
   The final comparison retains the source's five strong module headers.
3. [Expected constraint] The fixed 206px strip requires smaller type and less
   vertical padding than the mock's 275px normalized content. All information
   stays inside its hardware module and the complete TTFX rows remain outside.
4. [Expected truthful data] Battery watts are labeled battery input/output,
   not the mock's ambiguous system load. MEM is explicitly HOME FS and GiB;
   optional sensors/volume I/O show N/A rather than invented numbers. I/O
   history fills from received samples rather than a canned waveform.

## Required fidelity surfaces

- Typography: system monospace resolves to JetBrains Mono Nerd Font on this
  host. Bold primary numbers/headings and 12–20px supporting text remain
  readable and within each module; worker/fallback decoded pixels match.
  The reference's more condensed display lettering is a P3 stylistic difference.
- Layout: same module order and unequal widths, chamfered double rules,
  header tabs, separators and varied instruments. No added controls or cards.
  Native artwork bounds are x33/y846, 1854×206; DPR2 preserves CSS bounds.
- Tokens: navy/ivory/amber/cyan reference palette was compared directly.
  Actual output follows live theme roles; semantic states remain explicit.
- Assets: the source is entirely editable telemetry UI, with no illustration,
  portrait, logo or raster icon to substitute. Functional meters, battery cells,
  frames and traces use the existing canvas renderer at native pixel density.
- Copy: five modules GPU/CPU/PWR/RAM/MEM; CPU owns temperature/thread activity,
  PWR owns battery watts/state, GPU owns both devices and auxiliary sensors.
  Fictional concept capacities are replaced by measured values in normal use.

## Behavior and checks

No navigation or form interactions are part of this read-only component.
Real API data, active/asleep/unavailable states, alias, hidden/off-card pauses,
reduced-motion updates, theme recoloring and DPR2 were exercised. No browser
console errors were recorded. Fixed fixture timestamps normalize history for
the worker/fallback comparison; a prior unequal-history capture was corrected
in the harness rather than weakening the pixel comparison.
The same native matrix passes against the served release. Live artifact JSON
is `/tmp/overlay-mecha-dashboard/live.json`; general geometry/hash/alias checks
are `live-landscape-mecha-layout.json` in that directory. Complete TTFX rows
retain 17,805 sampled ink pixels each at y=819–844 and 1054–1079.

## Implementation checklist

- [x] Resolve the first displayed generated image.
- [x] Compare source/render together at native width.
- [x] Fix P2 overlap and header/model-label findings, then recapture.
- [x] Inspect full view and focused GPU/CPU regions.
- [x] Verify real data, missing states, theme, visibility and native dimensions.
- [x] Record intentional viewport/data differences and residual P3 typography.

## Follow-up polish

A dedicated condensed display font could move closer to the mock, but would
add worker font loading and another asset. It is not required for the approved
native layout, and no further design variant was added.
