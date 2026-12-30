# Changelog

## Unreleased

- Show two-part promos during emote faceoffs. Resume covered panels and
  queued goal animations after the duel.
- Add persistent MAGI fleet and brick goals with adjustable targets,
  manual reset and fictional previews.
- Align chat and its header between terminal rows. Redraw the wide scenes,
  simplify Morse and expand the maze to 63×7.
- Restore the IRC fallback when EventSub chat drops. Handle empty TTFX
  effect lists and keep the timed quote demo out of normal rotation.

## 2026-12-03 — Public snapshot refresh

- Add README previews and expand upstream artwork, terminal and tool credits.
- Remove the optional vehicle GPS integration from the public build.

## 2026-11-19 — Lagrang3 five-module cassette console

- Implement the approved gunmetal/phosphor console in the existing 1854×206
  interior: power/thermals, GPU/compute, memory/link, cassette audio, radar/COMM.
- Add signed battery flow, aggregate external-supply presence, real CPU history,
  an actual logical-thread grid and an RTT probe-completion marker.
- Reuse player metadata/output FFT for rotating cassette hubs, held/scrolling
  track lettering and 24 segmented bars; opt only this skin into capped 30fps.
- Keep anonymous audience and observed role shapes separate. Format COMM as
  three two-line uppercase entries; pulse RX only on fresh visible arrivals.
- Preserve the previous cockpit at cockpit-classic, saved mecha/Cyberdeck,
  hardware/Twitch cadence, aliases, TTFX rows and visibility/reduced controls.
- Ship a self-contained, explicitly simulated HTML demo and bounded page-local
  telemetry/event adapters. Verify the demo alongside both generated bundles.

## 2026-11-18 — Lagrang3 cassette artwork

- Add layered console rims, engraved dial scales, recessed instrument windows,
  molded cartridge trim, slotted fasteners and accent scope inserts.
- Set COMM into quiet glass with stationary scanlines and subtle table rules.
  Cache all details in the existing theme/DPR plate; preserve readouts, activity,
  saved skins, dimensions, cadence and visibility controls.

## 2026-11-18 — Lagrang3 COMM monitor

- Branch from the saved `37723da` layout and add a bottom-right three-row
  activity monitor, using existing Twitch notifications and a bounded session
  snapshot restored on page reload. Preserve anonymous gifts and deduplicate replay.
- Condense RAM/storage/network into instrument cartridges; place CPU/power
  labels on their instruments and keep all existing measurements in their bays.
- Reuse the static plate, event connection and existing telemetry cadence;
  keep hidden/off-card activity updates idle. Add a clearly marked local COMM demo.

## 2026-11-18 — Lagrang3

- Apply the user's chosen name, Lagrang3, to the radar cockpit's cached title.
  Move the role legend/status text clear of it and retain the existing pins.

## 2026-11-18 — Untitled central-radar cockpit

- Implement the selected third cockpit concept without its working name:
  200px center radar, curved plotting rails and one bay per hardware piece.
- Add a separate, anonymous recent-chatter contact rail from existing badges
  and follow/gift events, with bounded retention, per-visit snapshots, theme
  role colors and moderation-clear handling. Preserve anonymous gifts.
- Share the demand-driven history model across all hardware styles; cache
  the cockpit's DPR/theme-specific static plate and retain hidden/reduced
  controls. Add the cockpit first in the unchanged 15-minute hardware cadence.
- Preserve saved mecha/Cyberdeck pins, the 29-minute Twitch fairness deadline,
  complete TTFX rows and the two other cockpit sketches as future references.

## 2026-11-18 — Network, TRAVEL and ally radar dashboards

- Add numbers-only network rates and bounded on-demand TCP RTT, without
  machine/network identifiers in the browser payload.
- Add actual stream uptime as TRAVEL and anonymous per-appearance viewer dots,
  with no numerical viewer label or arrival/departure animation.
- Update mecha and implement the selected second direction, Afterhours
  Cyberdeck, using the same hardware data and compact NET/STREAM modules.
- Alternate hardware dashboards about every 15 visible minutes; retain older
  Twitch layouts about every 29 minutes with an independent fairness timer.
  Hardware resets the regular Twitch deadline; hidden/covered time pauses all.

## 2026-11-18 — Mobile Suit Diagnostics dashboard

- Implement selected option 1 as five themed hardware modules in the existing
  strip: GPU, CPU, PWR, RAM and MEM/storage, with varied instrument types.
- Add logical-thread load deltas, active-only GPU temperature/VRAM and home
  filesystem capacity/I/O. Keep shared on-demand polling, truthful unavailable/
  asleep/stale states, bounded histories and existing pins/visibility controls.
- Preserve the previous dual-gauge layout at e6dadef; record visual QA and
  optimized samples separately from functional checks and battery claims.

## 2026-11-18 — Both GPUs visible together

- Split the existing GPU section into independent AMD and NVIDIA meters,
  retaining the other five gauges exactly. Show genuine 0%, ASLEEP and N/A
  distinctly, with per-device stale/warming states.
- Keep both readings in the shared on-demand sample; do not add a polling
  loop or query suspended GPUs. Retain the preferred aggregate for API
  compatibility. Save the previous single-meter checkpoint at `c82e292`.

## 2026-11-18 — Active NVIDIA gauge and PipeWire audio setup

- Prefer an already-active NVIDIA GPU through optional in-process NVML, then
  fall back to an active AMD counter. Target PCI identity, check runtime state
  around queries, and release device/library-session resources per sample.
- Keep cached on-demand sampling, sleeping/unavailable states and existing
  gauge geometry. Add native ABI/session and preference/fallback regressions.
- Record the actual Omarchy capture setup: an ordinary browser window captured
  through PipeWire, with one webpage click per load to unlock sound. The user
  confirmed the Lava cue is audible after that click. Hybrid was already on.

## 2026-11-18 — Resume suspended Lounge audio

- Attempt to resume a suspended audio context before playing a cue. Bound the
  wait by 250ms and the remaining exclamation window; drop expired cues and
  recheck scene identity/visibility before asynchronous playback.
- Verify actual browser audio samples for worker/fallback and suspended/running
  contexts, alongside muted, blocked-autoplay and late-resume suppression.
  The user's first OBS check was silent; the updated cue needs a retest.

## 2026-11-18 — Real gauges and completed scenery brief

- Replace simulated gauges with shared on-demand CPU, RAM, CPU temperature,
  battery and safely available GPU readings, with honest unavailable/stale
  states and no off-card/hidden/covered polling.
- Author the six remaining landscape extensions, detailed Aurora Fjord's
  shared sky/reflection field and Tokyo's full original image between rental
  and skateboard storefronts.
- Complete the single Lava Wall/Lounge card: bottom shelves, exact neon sign,
  cat, patrons, seeded flavors and both exact rare reactions. Add bounded
  reading/idle time, forced reaction previews and one-shot controlled cues.
- Recover failed audio capture, prefer the default sink's monitor, avoid
  microphone fallback and remove the fixed home-directory theme fallback.
  Keep the approved spectrum options, response and geometry unchanged.

## 2026-11-18 — Readable random spectrum colors

- Choose bar and text colors jointly, rejecting near matches and low luminance
  contrast at the selected bar opacity. Thin bars require brighter text;
  thick bars retain readable dark-on-light combinations.
- Recheck compatibility on theme changes, cache pools per width/opacity and
  retain colors through metadata updates. Keep full-alpha outlined lettering
  and explicit color pins; use shaded theme/neutral fallback for narrow palettes.

## 2026-11-18 — TTFX peak dots and bar opacity

- Match peak dots to the actual TTFX middle-dot glyph and measured columns;
  use paired dots for thick bars and merge overlapping mirror markers.
- Add per-appearance solid (100%), existing translucent (80%) and light (65%)
  bar/marker opacity, with independent `barOpacity` pins. Keep artist/title
  text and its black outline fully opaque.
- Cache dot rasterization and tinting; retain all text/motion/theme options.

## 2026-11-17 — Reversible artist/title text exchange

- Add a compatible `textMotion=exchange` option: artist rests bottom-left,
  exits left as the title enters from right and rests right-aligned, then
  reverses. Artist return starts at the matching visible character-slot count.
- Count spaces and Unicode graphemes, support shorter titles, clip whole-column
  motion to the safe bottom row, and finish the return before changing visits.
- Reuse cached field images and the existing visible-time clock. Keep static
  text fallback for reduced motion, paused/missing and individually over-wide
  metadata; keep all existing text placements and theme lettering.

## 2026-11-17 — Spectrum text placements and monochrome theme lettering

- Add bottom-left, bottom-right, bottom-center, middle-center and opposed
  title/artist alignment to the composition rules. Support thin one/two-line
  text, centered thick single lines and all thick two-line placements.
- Stack the opposed split when necessary; preserve word/grapheme pages and
  a stable two-row box for long song/video titles. Keep old format aliases.
- Select one live-theme text color per appearance and bake a black outline
  and uniform fill into cached pages, including emoji. Keep theme updates,
  hidden/takeover/reduced-motion behavior and complete TTFX rows.

## 2026-11-17 — Composed spectrum with adaptive text

- Replace the spectrum variant catalogue with compatible per-visit choices
  for thickness, text, geometry, peak hold, frequency arrangement, surface,
  markers and live-theme colors. Avoid recent patterns and immediate palette
  repeats when the available choices allow.
- Increase thick-bar text to 36px. Fit one line, fall back to two lines,
  then page without losing Unicode metadata or reading time.
- Integrate cached LED segments, center-out frequencies and peak dots as
  independent capabilities. Keep hidden/takeover/reduced-motion controls.
- Retire framed classics and their separate caption code. Preserve old
  bookmark constraints through the single transparent renderer; retain the
  prior implementation on its feature branch.

## 2026-11-17 — Spectrum widths and live-theme pairs

- Add 34px double-width bars on complete TTFX cell pairs, with one-line, split,
  mirrored and peak-hold styles. Keep all 17px thin and framed classic pins.
- Preserve the existing live theme foreground/accent default. Add optional
  reversed, explicit-role and per-visit random contrasting theme pairs;
  Hyprchroma/theme changes continue to recolor the panel.
- Reuse the same 48-band feed, safe height, readable text paging and
  hidden/takeover/reduced-motion controls.

## 2026-11-17 — Letter-bar spectrum and saved variants

- Float spectrum bars and cached track lettering over the TTFX background,
  using measured terminal columns and the full safe panel height.
- Add single-line, split artist/title, mirrored and peak-hold treatments.
  Preserve graphemes and spaces; page long metadata at word boundaries with
  enough visible time for a complete reading pass.
- Keep letters readable through silence, distinguish unavailable/paused/
  stopped metadata, and pause bar motion under reduced motion or hiding.
- Retain all three framed spectrum styles as explicit classic variants, and
  keep the approved artwork branch intact. Add optional alignment guides.
- Reuse the current 48 audio bands and existing connection/FFT cadence.

## 2026-11-17 — Small scene polish and camera cleanup

- Swap Woodland's cat and fox hollows, match their contact shadows and retain
  moss around sprite silhouettes. Keep the owl and campfire.
- Replace the 84×12 maze with a seeded 28×3 puzzle, eight seconds of thinking
  time, a 0.32-second cell step and a bounded 40-second visit so every route
  can finish and hold. Cache the maze/path instead of rebuilding every frame.
- Add crest snow, a thin icy shoreline and water reflections to the terminal
  aurora. Keep the detailed Aurora Fjord as separate pending work.
- Remove the remaining floating camera/display-capture border.
- Replace the monochrome TV bank with a local color wall: three seeded CRT
  cabinet models, four cached pictures and staggered snow/tuning phases.
  Retain `tv-static` and add `tv-wall` as a pin alias.

## 2026-11-17 — Rotation cadence and quiet turns

- Move CTAs to independent visits about every 20 visible, uncovered minutes,
  with fair message order and no catch-up after hiding or takeovers. Preserve
  unseen prewarmed art when a CTA intervenes before its turn.
- Add category/title NOW SHOWING signs to the occasional dashboard's two
  existing layouts, one variant per visit. Route old marquee pins to the
  appropriate dashboard sign or spectrum; automatic listening marquees end.
- Give each regular rotation a full 15-second background-only turn, with
  short stepped terminal transitions and instant reduced-motion changes.
  Stop panel art/video work while clear; retain chat, background and alerts.
- Explicitly pause ASCII fallback rendering for OBS visibility and takeovers,
  retaining the same seeded simulation and elapsed scene time on resume.

## 2026-11-17 — Overlay refresh

### Runtime and efficiency

- Schedule static clocks, completed quotes and lyric cues by visible deadlines.
  Preserve panel time while a takeover or hidden source pauses it.
- Cache worker glyphs; stop hidden/covered art, videos and decorative producers.
- Separate replayable SSE controls from replaceable WebSocket audio/TTFX frames.
  Retain legacy SSE delivery for compatible clients and diagnostics.
- Precompute audio-window and frequency-band data while retaining the stereo
  4096-sample FFT, 1024-sample hop and 48-band visualizer.
- Reuse MPRIS connections, publish changed song metadata, and clear lost players.
- Authenticate and bound local mutation requests, origins, grids and child jobs.
  Keep loopback-only listeners and the explicitly registered OAuth callback.

### Chat and Twitch

- Move live chat and moderation to the existing EventSub connection, alongside
  alerts; retain IRC for older grants until all chat subscriptions succeed.
- Add native emote fragments, third-party channel/global catalogs, indexed
  matching, duplicate suppression, deletion, user clearing and room clearing.
- Fix BTTV global and FFZ global endpoint parsing and remove chat-message logs.
- Replace the full chat backdrop with local line shadows/backings, a quick
  Unicode/emote-safe reveal, one persistent terminal cursor, five-minute
  retention, an 80-message cap and hidden/reduced-motion timer handling.

### Panel integration and geometry

- Put current-track captions in the spectrum and rotate one full-panel marquee
  per visit: listening, CTAs, category and stream-title variations.
- Remove the automatic bottom-left ticker subprocess and DOM observer; keep
  explicit API strip effects lazy and compatible.
- Align the final TTFX glyph ink to the viewport bottom, lower the panel with
  it, then extend the panel upward by 18px. The final art interior is 1854×206;
  full-height alert placement and complete TTFX rows are retained.
- Carry forward the rebuilt lyric panel, timed word highlighting, quote/source
  corrections and recorded dialogue presentation from the existing checkout.

### Art and subsequent reworks

- Texture aurora mountains; enlarge the fox/owl/cat woodland scene and integrate
  one campfire. Remove the repeated campfire bank.
- Fill the Chladni wall with nine plates, slow the maze, and make DNA, Mandelbrot
  and Hilbert single panoramic compositions. Add Morse word history and larger
  decoded labels. Improve the bits-goal orbital edge and dawn light.
- Expand all artwork to the frame edges and use a native-color scenic bitmap
  painter shared by worker and fallback, retaining a 12 fps scene clock.
- First broaden the landscapes, then restore closer subjects, then choose
  intermediate views focused on each scene's detailed features. These are
  superseded framing passes, not extra duplicate cards in the current rotation.
- Give Tokyo custom neon facades and a perspective Neon Rentals sign, with the
  walker lower and more upper signage visible.
- Give Earthrise an attached lunar edge, open right starfield, twinkling stars
  and floating italic anime end-card lettering with 24 space-phrase combinations.
- Anchor Snow Train at the middle house's base; replace diagonal ends with a
  mountain summit/shoulder and a continued viaduct.
- Combine the full salt-flat prism/reflection and two mirrored volcano crops in
  one card. Pick a shared lava hue each visit, reuse one volcano frame, and pack
  native columns directly. Preserve both old pins. Current rotation: 38 scenes.

### Maintenance checkpoint

- Add run/build instructions, a current-state handoff, documentation index,
  remaining-art proposals, and explicit labels for historical reports and drafts.
- Commit Cargo.lock, remove unused direct tower/tower-http dependencies and
  three obsolete locked packages; keep the active transitive HTTP stack.
- Remove superseded generic ends for the four custom cards and unneeded legacy
  branches; keep active goal media, IRC fallback, strip API and chat no-EOL mode.
- Resolve release Clippy warnings, add a standard npm test command and generated
  bundle check, declare JavaScript module mode, and add automated CI checks.
- Ignore local browser captures while preserving quotation research as drafts.
- Record the first remote CI startup failure separately from passing local
  checks; GitHub created no jobs and returned a deleted `BuildFailed` record.

Measured CPU results and their limits are linked from [docs](docs/README.md).
Earlier measurements are retained with their original build, scene and timing
conditions; they are not a single cumulative battery-savings claim.

Feature checkpoints: `61e4764` through `c754c35` (individual performance fixes),
`06a655c` (art/marquee integration), and `f4714e1` (EventSub/custom artwork).

## 2026-11-16 — Review baseline

- `4d86196`: rebuild the lyric panel from isolated source changes.
- The starting checkout included additional local art/layout/quote work later
  incorporated into the feature checkpoints above. This changelog covers the
  known session history; Git history remains authoritative for older work.
