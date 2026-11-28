# Lagrang3 cassette artwork polish

Work is on `feat/lagrang3-cassette-polish`, branched from pushed COMM checkpoint
`56d9f42` on `feat/lagrang3-comm-monitor`. Artwork commit: `eb4e802`. Both that
COMM draft and the earlier cockpit/mecha/Cyberdeck checkpoints remain saved.

## Artwork

The cockpit keeps its sweeping rails and elliptical bays, with more weight
and detail drawn into the console hardware. Layered rims, inset seams, slotted
fasteners, panel indices and quiet face shading give the housings a painted
90s anime instrument-panel finish. GPU/CPU dials have engraved graduations;
power values and the thread comb sit in recessed instrument windows.

RAM has a molded cassette-window pull, storage a stepped cartridge bezel,
and NET an etched tuner scale. COMM has inset glass, stationary scanlines,
subtle column/row rules and a raised label rail. Small accent inserts and
mounting brackets frame the center scope. The exact Lagrang3 name and existing
live-theme roles remain; no raster asset or additional font was introduced.

All new details are static artwork in `web/artwork/radar-cockpit-plate.js`,
baked into the existing DPR/theme-keyed plate. Readings, event formatting,
histories, sampling, radar/contact logic and scheduling are unchanged. New
texture is stationary even in ordinary motion mode; no timer, animated noise,
audio, network request, authorization scope or visualizer option was added.

## Preserved behavior

- Full 1920×1080 OBS stage; artwork x33/y846, 1854×206; centered 200px radar.
- Both GPUs, CPU temperature/threads, power, RAM, HOME FS capacity/I/O and
  aggregate network measurements remain in their existing instrument bays.
- COMM retains three displayed events from its bounded 20-event server-session
  log, session replay, explicit empty state and clearly marked local preview.
  Event actors remain separate from anonymous audience/contact marks.
- Existing cockpit/art aliases, saved mecha/Cyberdeck variants, 15/29-minute
  cadence, previews, hidden/covered/off-card pauses and reduced-motion controls.
- Loopback listener, exact registered Twitch callback and server-only secrets.

## Native review and validation

The [native polished strip](design/lagrang3-cassette-native.png),
[before/after comparison](design/lagrang3-cassette-comparison.png) and
[right-side detail](design/lagrang3-cassette-detail.png) were inspected at native
size alongside the full 1920×1080 stage and DPR2 theme view. The comparison uses
the saved COMM draft with matching illustrative hardware values/palette; local
COMM timestamps reflect each capture time. These are controlled fictional-event
previews, not recordings of real activity.

An initial review tightened the new CPU thread inset to keep it inside the
curved bay. Final captures retain clear labels, all three COMM rows, HOME FS
and complete instrument content. No remaining overlap or clipping was found.

- 113 JavaScript tests; both rebuilt bundles and consistency check.
- 42 locked/offline Rust release tests; release Clippy with warnings denied;
  rebuilt embedded release. The socket-binding reconnect test passed outside
  the sandbox after the sandbox denied its local listener.
- Candidate and served native matrices: exact decoded worker/fallback pixels,
  plate reuse, theme invalidation, DPR2, missing/asleep/offline states, aliases,
  hidden/covered/off-card polling stops, reduced motion and no page errors.
- Served source/bundle hashes, real initial activity snapshot, quiet-channel
  empty state and page reload pass. Preview events remain page-local.
- Mecha/Cyberdeck worker/fallback, visibility, DPR2 alias, complete TTFX rows
  (17,805 sampled ink pixels each at y819–844 and y1054–1079), and preview alert
  y816 pass. Their saved fixture pixels also remain unchanged.

The release was refreshed on loopback 8787 under the routine off-stream restart
preference; refresh the actual captured webpage to load it. No isolated server
was needed. Temporary evidence is in `/tmp/overlay-cassette/`. Remote CI remains
unverified from the earlier startup issue. No CPU or battery savings were measured.

## Previews

- [Cockpit with real session activity](http://127.0.0.1:8787/?panel=dashboard&message=cockpit)
- [Clearly marked local COMM demo](http://127.0.0.1:8787/?panel=dashboard&message=cockpit&preview=comm)

The two other cockpit sketches and advanced moderation presentation remain
separate future work.
