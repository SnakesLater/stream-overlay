# Next panel and artwork polish brief

Status: **sections 1–11 implemented**. The original requirements and clearly
marked proposals are retained below. Actual OBS sound verification and remote
CI are tracked separately in the handoff. Consolidated from the user's latest
notes on 2026-11-17 and the earlier landscape proposals. Use
[current-state.md](current-state.md) for what actually runs and
[next-feature-prompt.md](next-feature-prompt.md) to start a scoped feature chat.

The latest notes explicitly revise marquee cadence, the spectrum treatment,
Tokyo's crop and the lava card's setting. Preserve other approved work.
The user confirmed that **Lava Lounge and Lava Wall mean the same card**:
combine its shelves, neon shop sign, cat and patrons; do not add a duplicate.

## Working approach

The user requires approval before adding new visualizer options beyond the
existing requests. No audio rollback was performed. The remaining requested
art/gauge batches were explicitly authorized together in the latest chat.

The later camera/display-capture request is also shipped: the large floating
camera outline is removed. The capture region stays at (32,32), 1360×784.

- Inspect the current source and a pinned 1920×1080 preview before changing a
  scene. Use the detailed, busy part of the picture; keep moving subjects
  legible and make the ends part of the setting rather than flat filler.
- Fill the art bounds, including the short edges. Preserve complete TTFX
  glyph rows above and below. Tokyo's newly requested full-source view is a
  specific exception to the previous intermediate landscape crops.
- Keep native color detail and source aspect ratios. Use the existing shared
  scenic renderer, scene clock and cached decorations in worker and fallback.
  Do not edit node_modules or generated bundles directly.
- Share existing simulations, audio data and timers. Pause new motion and
  scene audio with the existing visibility/takeover/reduced-motion controls.
  Readability, quiet periods and laptop efficiency matter alongside animation.
- Values called **suggested defaults** below are starting proposals, not
  approved timing or probability requirements. Verify them in the live view.

## 1. Rare marquees and occasional dashboard variants

Shipped in the selected rotation batch: CTA-only visits use the proposed
20-minute default, dashboard returns retain 30 minutes, and one of four
dashboard variants appears per visit. Intervals are adjustable in
`web/panel-cadence.js` and pause while hidden/covered. Old listening pins
show the spectrum; old category/title pins show their dashboard signs.
The requirements below remain the record of the requested behavior.

The user finds one marquee in every regular rotation excessive.

- Remove NOW LISTENING from the automatic marquee programme. Track information
  moves into the spectrum's letter bars instead of another separate card.
- Move both NOW SHOWING messages into the existing occasional Twitch-dashboard
  selection, alongside its useful current dashboard layouts. Show one variant
  per visit, rather than every variant in succession:
  `NOW SHOWING · CATEGORY · FEATURING CHANNEL NAME` and
  `NOW SHOWING · STREAM TITLE · STARRING CHANNEL NAME`.
- CTA marquees become occasional independent visits, one CTA at a time, with
  long gaps. Advance fairly through the existing CTA list without a catch-up
  burst after hiding or an alert takeover. Do not couple the CTA deadline to
  incoming audio or ordinary art changes.
- Suggested default: retain the dashboard's current 30-minute interval and
  start CTAs at about 20 minutes apart. Keep the interval easy to adjust.
- Keep useful pinned previews and old URLs working through appropriate
  compatibility behavior; no automatic listening-marquee reintroduction.

Source: web/ascii-panel-entry.js, web/panel-content.js,
web/artwork/marquee.js and tests/panel-content.test.mjs.

## 2. A background-only turn in every regular rotation

Shipped: a full 15-second clear turn, with 320ms stepped row/wipe/shutter
exit and entry treatments (instant with reduced motion). Art renderers and
goal videos stop; the empty panel sleeps while chat/background media continue.
Alerts/payoffs preserve remaining gap time. `?panel=background` provides a
permanent clear preview; other pins stay intact.

Give the TTFX background a full panel-duration turn with the panel absent.
Use one brief exit/entry treatment chosen from a few simple terminal-style
options, such as a row erase, a horizontal wipe or a pixel shutter.

- Once the transition finishes, remove the panel frame, fill, text and art
  completely for the turn. Leave the background visible and running.
- A suggested gap is the existing ordinary 15-second panel duration. A short
  transition should not consume most of that gap or turn into constant motion.
- Stop panel painting, workers and goal videos during the clear interval.
  Clear or hide both layered canvases so a previous worker frame cannot remain.
  Do not mark the whole page hidden or suspend the background stream.
- Alerts and goal takeovers must still appear promptly and resume the right
  panel/gap timing afterward. Respect pins; do not erase a pinned art preview.
- Reduced motion can use an instant clear and restore. Keep live chat intact.

Source: web/ascii-panel-entry.js, web/ascii-art-worker-entry.js,
web/index.html and the existing scheduler/visibility tests.

## 3. Transparent spectrum with a letter in each bar

Shipped: one transparent spectrum renderer now composes independent options
once per appearance, replacing the named combination catalogue. It chooses
compatible thin/thick bars, automatic/split text preference, rising/mirrored
motion, optional peak hold, linear/center-out frequencies, solid/segmented
surfaces, line/dot markers and contrasting live-theme colors. A shuffle bag
avoids the recent four structural patterns when the allowed pool permits;
colors avoid immediate repeats when possible. Choices stay fixed through
animation frames, track updates, hiding and alerts, then change next visit.

Thin bars retain 91 complete TTFX cells, 21px pitch, 17px width and 28px text.
Thick bars use 45 complete pairs, 42px pitch, 34px width and larger 36px text.
Automatic format uses one line when it fits, two lines when needed, then
word-boundary pages with enough reading time. Split format prefers artist/title
rows when available. Text placement now follows this matrix:

- Thin credits use bottom-left, bottom-right, bottom-center or middle-center.
- Thick credits add top-left and top-right. One-line credits read
  `Artist · "Song Title"` or, when right-aligned, `"Song Title" by Artist`.
- Both widths can split a single row between artist-left and title-right.
  Overflow centers the artist above the quoted title at the bottom. All
  two-line credits share their anchor and long titles page beneath the artist.
- All lettering uses one randomly chosen theme color per appearance with a
  black outline. It stays uniform across rows/pages and through track updates.
  Centering snaps to complete bar columns. Old format/pin aliases remain.

Silence remains transparent with readable steady text;
reduced motion suppresses moving bars and uses infrequent instant text pages.

The optional `textMotion=exchange` behavior now alternates a bottom-left
artist and bottom-right title on one row. The artist slides left as the title
enters from the right, then the title reverses off right. Artist re-entry starts
when the remaining visible title slots equal the artist length, counting spaces
and Unicode graphemes. If the title is shorter, re-entry starts immediately.
Both fields have reading holds and the artist visibly returns before the visit
ends. Motion uses whole bar columns, clipped to the safe row. It can replace
combined-line overflow when each field fits individually; explicit pins also
allow short fields. Paused, missing, over-wide and reduced-motion cases retain
static text fallbacks. Hidden/alert time pauses the exchange.

The easy additions are integrated as capabilities: a cached segmented stripe
texture, center-out frequency mapping and TTFX-matched peak dots. Mirrors use solid
bars; dots require peak hold and a solid surface. Incompatible decorative
constraints fall back while retaining the requested geometry. No new FFT,
connection or feed rate was added; all 48 existing bands are reused.

The latest audio polish matches the actual background middle-dot glyph, 7×6px
at native 1080p, and places each marker on a measured TTFX column. Thick bars
have two matching dots; near-center mirror dots merge without double painting.
Bar/marker opacity is also selected once per visit: solid 100%, the previous
translucent 80%, or lighter 65%. `barOpacity=solid|translucent|light` pins it.
This leaves artist/title text and its black outline fully opaque. Glyph
rasterization/readback is cached by measured font/grid, tinting by peak color.
See the [dot/opacity report](spectrum-dot-opacity-2026-11-18.md).

Automatic bar/text colors are now selected jointly. Near matches are rejected,
with at least 3:1 luminance contrast against the bar composited over base ink
at the selected opacity. Thin text must be brighter than its original bar;
thick text can retain readable dark-on-light pairs. Pools are cached by
width/opacity and rechecked on theme changes; metadata retains its colors.
Narrow palettes can use a shaded theme bar and readable theme/neutral text.
Explicit color pins remain authoritative. See the
[color-contrast report](spectrum-color-contrast-2026-11-18.md).

The user has now explicitly retired framed classic rendering. Older `variant=`
URLs remain compatibility constraints on the new renderer, including thick-bar
fallbacks for `classic*`; they no longer restore a frame or old caption. The
previous approved implementation remains on `ui/spectrum-width-palettes`, and
the art checkpoint remains on `art/small-scene-polish`. Optional `grid=1`
guides inspect alignment. Default colors are contrasting random theme pairs;
`palette=theme`, `reverse` and explicit role pairs remain available. Hyprchroma
updates continue to recolor the panel; no Aetheria hexes are hardcoded.

Remove the spectrum's outer frame, opaque background and unlit full-height
bar tracks. Remove its separate NOW LISTENING label and subtitle. The moving
bars and track lettering should float over the TTFX background and use the
full safe panel height without touching the neighboring TTFX glyph ink.

- Align bar origin, spacing and width to actual vertical columns of the
  resting background's text grid. Measure the current terminal geometry at
  1920×1080 instead of guessing an offset from the panel frame.
- Place one grapheme of the track information in each bar from left to right.
  A space reserves its bar/column but carries no letter. Support accented
  titles and avoid splitting Unicode characters.
- Allow a one-line presentation and, if useful, a two-line artist/title or
  artist/media presentation. Select a treatment per visit, not every frame.
- Suggested readability treatment: steady letter baselines with the bars
  moving behind them, plus only local glyph contrast/shadow as necessary.
  Quiet audio must not hide the words. For long metadata, page at sensible
  word boundaries or move by whole columns slowly enough to read; cache layout.
- Show truthful paused/missing-track states. Reuse the existing 48-band audio
  data; if display columns differ, map those bands locally. Do not add another
  FFT, audio connection or higher-rate server feed just to place letters.
- Preserve useful existing spectral treatments when compatible with the new
  geometry. Avoid extra persistent DOM, blur surfaces or terminal instances.

Source: web/spectrum.js, web/spectrum-dot.js, web/spectrum-exchange.js, web/spectrum-text.js, web/spectrum-options.js, the spectrum branch in web/ascii-panel-entry.js,
web/panel-layout.js, web/panel-content.js and background layout in web/index.html.

## 4. Color television wall and set variations

Shipped: one local, palette-carrying TV wall retains nine sets with three
seeded cabinet styles (wooden, portable and studio) and four cached original
pictures (color bars, moonlit landscape, ringed planet and signal ident).
Snow/rolling tune phases remain staggered. Both `tv-static` and `tv-wall`
pins work in worker/fallback paths; no library files were edited.

The current TV wall repeats the monochrome library tv-static piece nine
times. Give tuned-in images real color, and optionally several different
final pictures and two or three recognizable TV cabinet models.

- Keep snow/tuning character and coherent styling. Color test bars, a tiny
  landscape/space picture and a channel ident are possible original images.
- Choose set/image variations from the visit seed; keep choices stable within
  that appearance. Preserve reproducible preview seeds and varied tuning phases.
- Implement a local adapter/piece with palette data carried through worker and
  fallback. The existing strip/bank wrapper discards per-cell color, so simply
  adding a palette to that monochrome wrapper is insufficient.
- Cache cabinets and final pictures; animate the small screen regions. Keep
  the sets large enough for their differing silhouettes and pictures to read.

Source: web/artwork/tv-wall.js and its registration in web/art-scenes.js;
reference node_modules/ascii.rest/dist/pieces/tv-static.js without editing it.

## 5. Gauges become genuine system monitors

Follow-up shipped: the user selected Mobile Suit Diagnostics (option 1).
The visible card now has five hardware modules, GPU/CPU/PWR/RAM/MEM, grouping
temperature, watts, capacity and activity under their respective component.
The earlier dual-gauge checkpoint is e6dadef. See the
[dashboard report](mecha-dashboard-2026-11-18.md).

Shipped: six real readings use a shared, on-demand server snapshot. CPU uses
elapsed counter deltas; RAM uses MemAvailable; CPU sensors and batteries are
discovered by identity. A user-approved follow-up shows AMD and NVIDIA together
in two independent meters within the existing GPU section. Active NVIDIA uses
optional in-process NVML; AMD uses its active counter. Runtime
state guards skip suspended/unknown NVIDIA; resources are released per sample.
Visible card requests run about 1 Hz;
hidden, covered and off-card requests stop. Worker/fallback show warming,
unavailable, asleep and stale states. See the
[implementation report](remaining-panels-2026-11-18.md).

Replace the six decorative, simulated gauges with useful, clearly labeled
live laptop readings. These requirements originally preceded the new producer
in src/system.rs and the live gauge card.

- Suggested six readings: CPU utilization, RAM use, CPU temperature, battery
  percentage, battery power draw/charge, and GPU utilization when safely
  available. Use meaningful units/ranges; label unsupported, asleep or stale
  data honestly instead of displaying invented readings or zeros.
- Read lightweight Linux counters and available sensor files on the server.
  Use elapsed counter deltas for CPU and MemAvailable for RAM. Check charging
  state/units for battery power and identify actual sensors rather than fixing
  a machine-specific hwmon index.
- Never wake a suspended NVIDIA GPU just to populate a gauge. Avoid repeated
  nvidia-smi or one subprocess per gauge. An asleep/N/A indication is useful.
- A shared sampler at about 1 Hz while the view is actually in use is a
  suggested default. Propagate visibility/scene interest; stop unnecessary
  sampling, polling and rendering when hidden or on another card.
- Send only the small required aggregate readings; retain loopback and secret
  handling. Feed worker/fallback through explicit scene data, with no browser
  access to private files or process listings. Verify against local tools.

Source: bank(gauge, 6, 13) in web/art-scenes.js, the panel/worker data path and
an appropriate new Rust telemetry module integrated with the existing delivery.

## 6. One Lava Wall / Lava Lounge card

Shipped as one card with both aliases: bottom three shelves (native rows
28–99), extended lamp bays, exact sign lettering below, foreground counter,
cat and two patrons. Seeded plans retain the actual flavor and both exact
reaction scripts. Current defaults are 18 seconds of initial quiet, a bounded
72-second visit, 5% rare reactions and three intervening appearances of
cooldown. Cue scheduling is deduplicated and muted/hidden/reduced-motion safe.
Forced `reaction=enthusiastic|disapproving` previews show the complete sequence.
Actual OBS output still needs a listening check.

Reframe around the **bottom three shelves** of the existing lamp wall. Extend
complete, convincing shelf bays and lamps to both borders, with consistent
perspective and lighting. The source has four shelves; inspect their positions
before selecting the new strip. Turn the strange blank sign shape at the
bottom right into an intentional cool neon shop sign. Visually identify the
shape first; the source also contains a camera/tripod.

Work a foreground counter into this same setting. Turn the odd counter shape
into a cute cat with a simple readable idle animation. Seat one shady patron
at each end, drinking and vaping, with restrained movement and puffs.

The sign should read as **Lava Floor / Vape Store** while retaining the user's
stylized character variety. Start with this exact proposed lettering; improve
individual characters only when that makes the words more legible:

```text
L^v^ fL0oR
V@?3 S#0r3
```

One optional readability candidate to preview is `V@P3 S†0R3`; it retains
character variety while making the P and T easier to recognize. This is a
proposal, not a replacement already chosen by the user.

Occasional conversations can start from either patron. One asks what flavor
the other is vaping; the reply is an absurd flavor/combo. Generate these from
a bounded, seeded local word bank, such as “Neon Pickle Cheesecake” or “Mango
USB-C Aftershave,” with enough variation to avoid obvious repeats. Leave
substantial quiet time. Cache text layout and keep lamps/characters visible.

After an ordinary flavor exchange, **rarely** select one of two reactions:

1. Enthusiastic: an MGS-style `!` and short alert sound above the responder;
   they look toward the other patron and say `fuck yeah, dude. Vape Nation!`;
   the other replies `VAPE NAYSH!`; then return to idle.
2. Disapproving: the same `!`/sound; the responder looks toward the viewer in
   disgust, shakes their head, slowly repeats the actual flavor just mentioned,
   shows a slow `...` while turning back, then ends with `What the fu-... Why?...`.

Either patron may start or react. Roll only at conversation boundaries, not
per rendered frame; keep rarity/cooldown tunable. Do not let an appearance
restart reroll repeatedly. Add seeded/forced local previews of both complete
reactions. Provide enough bounded scene dwell for readable dialogue and full
reaction sequences rather than racing them through a normal short slot.

Use the existing sound controls and preview mute behavior. A short synthesized
exclamation stinger is a proposed asset-free approach; spoken dialogue/voice
generation is not requested. Trigger cues once on state transitions, never on
each frame; no surprise catch-up sound after hiding or alert takeover. Verify
sound in OBS rather than assuming ordinary-tab autoplay proves it.

Source: web/artwork/lava-wall.ts, its panorama registration in
web/art-scenes.js and web/artwork/scenic-panorama.js. Prefer one shared lamp
simulation with cached shelf/sign/character artwork and small moving regions.

## 7. A maze viewers can mentally solve

Shipped: a seeded 28×3-cell puzzle is fully visible for eight seconds before
the trace advances one cell every 0.32 seconds. START/EXIT are explicit. A
40-second visit guarantees at least four seconds with the completed solution,
even for the longest possible route. Construction/path geometry is cached;
hidden/takeover time does not consume its visit.

The current maze still looks too fast. Reduce the grid/path complexity so a
calm solve can complete without the marker racing over many cells per frame.

- Make the entrance and exit obvious; show the completed unsolved maze long
  enough for a viewer to attempt it before revealing a slow cell-by-cell trace.
- Give turns a readable rhythm and hold the completed route before resetting.
  Balance path length, construction time, thinking time and solving speed.
- If necessary, use a bounded longer scene visit instead of accelerating a
  complex route to fit 15 seconds. Do not truncate the most satisfying moment.
- Here “interactive” means viewers can mentally race the solver; chat commands
  or pointer interaction are not required. Keep deterministic preview puzzles.

Source: web/artwork/maze.js and scene-duration handling. The former grid was
84×12, CARVE=100 moves/second, SOLVE=5 seconds, START=9 seconds.

## 8. Two distinct aurora treatments

Both treatments are shipped. In the monochrome version, snow follows the crests, a thin ice
shore separates the spruce from four rows of water, and small reflections use
the existing curtain field/clock. Detailed Aurora Fjord now shares one curtain
field across the center, authored mountain ends and reflected water, with a
small shore/dock detail. Its cabin remains the focal point.

**Monochrome terminal aurora:** add water along the bottom, a thin icy horizon,
and believable snow/ice caps along mountain tops instead of misplaced lower
ice. Keep the textured mountain faces, recognizable stars and enough sky for
the curtain. Preserve its terminal palette and simple character treatment.

**Detailed Aurora Fjord landscape:** finish the already promising dark end
sketches as seamless continuations of the native center. Match the terrain
and water, extend northern lights across the entire sky from border to border,
and reflect the same light/phase in the water. Carry over the earlier shore,
pine and small dock/boathouse idea only where it complements the existing main
cabin and flat vista; do not clutter or replace the focal picture.

Source: web/artwork/aurora.js for the monochrome scene; the aurora-fjord source
and its kind:'fjord' panorama registration for the colored landscape. Prefer
an authored local wrapper over more generic blended terrain.

## 9. Woodland positions and detail

Shipped: the cat rests in the left hollow and the fox in the right. Their
contact shadows follow the new ground heights; sprite padding no longer
erases moss. The owl, campfire and creature animations remain integrated.

Swap the cat and fox positions in Woodland Watch so each fits the opposite
spot better. Keep their individual animations legible at their existing large
scale, the owl's perch and the integrated campfire. Match feet/contact shadows
to their new ground positions, repair any old sprite clearing rectangles, and
optionally add small woodland detail without obscuring the animals.

Source: web/artwork/woodland-watch.js. No separate campfire-bank reintroduction.

## 10. Tokyo as an alley opening onto a cross street

Shipped: all 200×100 original cells are visible at natural aspect ratio,
centered between front-facing rental and skateboard shops with short returns
into the alley, display details, rain, pavement and wet reflections. The walker
and upper signs remain visible; the perspective channel sign is retained.

The user now wants Tokyo **fully zoomed out and centered**, with the complete
original picture visible at its natural aspect ratio. This supersedes the
earlier cropped/lower-walker composition for this scene specifically.

Build custom end scenery where the alley makes a perceptual right-angle
junction with a street extending left and right. We stand across that street,
looking down the alley through its opening. The ends should be convincing
front-facing shop facades, with perspective/curb/pavement lines meeting the
alley mouth rather than continuing the alley walls diagonally forever.

- One side is a **video/game rental shop**, the other a **skateboard shop**.
  Use readable neon identities, window displays and appropriate silhouettes
  (rental cases/posters, boards/trucks/wheels) at the source's level of detail.
- Match palette, rain, wet-road reflections, street-level lighting and drawing
  style so the source and ends form one picture. Keep the umbrella walker and
  upper signs visible. Retain a perspective Neon Rentals sign where compatible.
- Fill both borders with authored active scenery. Do not stretch the original
  alley, tile it or use generic blended ends. Other landscapes keep their
  approved framing unless their own brief calls for a change.

Source: web/artwork/tokyo-panorama.js and the native tokyo-rain source.

## 11. Carry forward the other six landscape proposals

Shipped: the six settings and their motion below now have local authored ends
and cached decorations. Existing approved Earthrise, Snow Train and the
volcano/prism card remain intact.

These earlier directions remain part of the backlog. Aurora Fjord and Lava
Wall are combined with the detailed requirements above; Earthrise, Snow Train
and the combined volcano/prism card retain their approved custom designs.

| Scene | Proposed custom setting | Motion to carry through |
|---|---|---|
| Night Highway | Coherent roadside, power poles/cables, low service station and one perspective NIGHT DRIVE or NIGHT SHIFT billboard. Keep the complete moon and motel. | Headlight spill, restrained sign glow and matching road speed. |
| Prism City | Riverfront promenade, low bridge approaches and one distant tram stop. Keep the spire, cloud and train as the focal group. | Continue the train across the approach, with matching windows and reflections. |
| Desert Night | Actual dune crests continuing to a rocky outcrop and distant caravan silhouettes. Continue the Milky Way rather than tiling stars. | One or two meteors and subtle dust on the source clock. |
| Storm Plains | Fence line, telegraph poles and a distant barn behind the wheat. Continue the actual storm base, rain and horizon. | Source lightning lights the added ground; wheat follows the existing wind. |
| Varanasi Ghats | River steps, small shrine, moored boat and warm oil lamps, leaving enough dark water to read the main architecture. | Lamp flicker, matching reflections and at most a slow boat bob. |
| Edge Orbit | A true continued planetary limb, sparse debris and a distant satellite path, using the bits goal's dawn-light vocabulary. | Original sun/satellite phase and restrained beacon glints. |

## Suggested feature-chat batches and acceptance

Keep this entire brief as the backlog, but select a focused batch per chat:

1. **Completed:** rotation cadence, dashboard options and a real background-only turn.
2. **Completed:** transparent letter-bar spectrum, including its grid-alignment preview and saved classic variants.
3. Color TVs and real system gauges are **completed**.
4. Maze, monochrome aurora and woodland position fixes are **completed**.
5. Lava Lounge framing/sign/cat and patrons/dialogue/reactions are **completed**.
6. Detailed Aurora Fjord and Tokyo cross street are **completed**.
7. The six other landscape extensions are **completed**.

Before implementation, record the current branch/status and preview baseline.
Work on a new feature branch from the latest checkpoint, preserve unrelated
edits and quote research, and make focused reviewable changes. Carry unfinished
items and design decisions into the handoff rather than relying on chat memory.

Run the AGENTS.md checks in release mode, rebuild both bundles and the release
server when their sources change, and protect live in-memory goal totals on
restart. Check affected pins at 1920×1080, old aliases, alert interruption,
worker/fallback parity, DPR 2, hidden/reduced-motion behavior and complete TTFX
rows. Test new cadence with controlled time instead of waiting 20–30 minutes.
Cover real telemetry deltas/staleness and dialogue cue deduplication where
applicable; do not add implementation-mirroring tests for simple artwork edits.

For performance-sensitive changes, use matched optimized 10-second before/
after server and isolated renderer CPU samples, same scene/viewport/audio/
visibility and hardware acceleration. State whether OBS was present; confirm
sound in an actual OBS source. Label estimates and do not infer battery savings
from CPU alone. The existing GitHub Actions startup failure is documented in
current-state.md; do not describe local checks as a successful remote CI run.
