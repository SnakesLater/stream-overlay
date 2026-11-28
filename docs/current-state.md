# Current implementation

See [setup](../README.md), [platform compatibility](platforms.md), and
[overlay controls](usage.md) for installation and day-to-day use.

## Current feature additions

- The MAGI cockpit has an optional [GPS speedometer](speedometer.md) for
  direct NMEA over TCP or local gpsd, with optional local Valhalla speed
  limits. The demo needs only the overlay server.
- Twitch chat supports [emote faceoffs](usage.md#chat-emote-faceoff) with
  live emote voting, canyon and ASCII styles, and a local replay.
- An explicit `OVERLAY_THEME_FILE` accepts a TOML palette on any distro.
  The Omarchy theme path is the default discovery path.

## MAGI and prior implementation notes

The MAGI checkpoint was developed on `feat/lagrang3-console-deck`. The live
`?panel=dashboard&message=cockpit` pin and gauge `skin=cockpit` alias now use
the approved MAGI Theme Deck design, reflowed into the 1854×206 opening to
preserve both complete TTFX rows. MAGI uses real hardware, player metadata,
FFT bands, and the existing radar and Twitch activity feeds. Its instruments
share their drawing code with the simulated `/theme-deck.html` preview.
The live MAGI cockpit follows the active overlay palette. The compute module
uses two ten-square GPU meters and a shared temperature gauge with alternating
GPU and CPU readings. Cassette and MiniDisc alternate on successive MAGI
visits. `&deck=tape` and `&deck=disc` choose a specific transport. The MAGI
activity log sits to the left of the square radar. Subs, follows, Bits, and
observed viewer peaks occupy its corners. Mod status is a plotted glyph.
Radar history is separate from per-launch goals and stays in the ignored
local ledger. `preview=comm` uses fictional corner values and log entries.
MAGI assigns recent chat and event contacts stable home slots, capped at 24.
Glyphs spawn in place, then glide between sweep crossings and hold for one
sweep before reversing. Foreground trails fade over four sweeps, and pinned
MAGI keeps its tracks as the audio transport rotates. Viewers use triangles in
theme color 11 and followers use diamonds in color 1. Cheer accents use color
14 and keep the role-colored fill. Viewer peaks remain in their corner.

Support takeovers use the supporter's Twitch chat color when available.
The full-width radar follow-up names the contact and animates only the
event's verified counter changes. A single gift names its confirmed
recipient and gifter. For gift batches, a wireframe tunnel promotes
recipients one at a time, then holds the completed roster. Twitch's
community gift ID groups the named recipients. Unnamed gifts contribute
to the same tally. Resubs pulse once per month through 12 months and group larger
milestones. The seven takeovers have distinct audio motifs, and the radar
adds four cues for the follower, subscriber, cheer and gift reveals.
The audible preview is `?panel=dashboard&message=cockpit&preview=all`.

The theme-colored cassette console is selectable with
`message=cockpit-cassette` or `skin=cockpit-cassette`. Its simulated standalone
page remains `/console-demo.html`. The [cassette console report](lagrang3-console-2026-11-19.md)
records the `9c6f847`, `13eb7c0`, and `ba7210e` checkpoints on this branch,
which started from `eb2d762` on `feat/lagrang3-cassette-polish`. The curved
cockpit remains selectable as `message=cockpit-classic`. The automatic
hardware cycle has three turns and includes the MAGI cockpit.

The preceding artwork pass branched from pushed COMM checkpoint `56d9f42` on
`feat/lagrang3-comm-monitor`. Artwork commit
`eb4e802` adds layered console rims, analog graduations, cassette cartridge
details and recessed COMM glass, all within the existing cached static plate.
See the [artwork report](lagrang3-cassette-2026-11-18.md) for native comparisons
and validation. The COMM draft remains saved on its preceding branch.

The preceding COMM work branched from pushed `37723da` on `feat/radar-cockpit`,
where the previous Lagrang3 layout remains saved. COMM shows the latest three
received events from a 20-event server-session cache, with compact RAM/storage/
network instruments above it. See the [COMM report](lagrang3-comm-2026-11-18.md).
Focused commits are `ae3d900` (feed), `2cb75df` (display) and `8aee237` (filesystem
label). The preceding cockpit work started from
`13f090f` on `feat/network-stream-dashboard`. The user selected the third cockpit sketch
and named it **Lagrang3** after reviewing the untitled draft (`c31c626`).
Preserve that exact spelling/capitalization. Its 200px radar is centered
between curved hardware bays, with anonymous audience dots and a separately
labeled recent-chatter contact rail. See the [cockpit report](radar-cockpit-2026-11-18.md)
and [design QA](../design-qa.md). Focused commits are `01afc07` (role evidence)
and `39dc689` (renderer/controller/cache).
Saved mecha/Cyberdeck styles remain available. Hardware cycles cockpit,
mecha, Cyberdeck every 15 visible minutes; older Twitch layouts retain 29.
The preceding [network/stream report](network-stream-dashboard-2026-11-18.md)
records `daa6d8d` (backend) and `9dd5753` (rendering/radar/cadence), based on
`e0f7a68`.
The preceding five-module implementation is recorded in the
[mecha report](mecha-dashboard-2026-11-18.md), with focused commits `dec07f3`
(telemetry) and `a9a013d` (renderer), based on `e6dadef`.
The earlier follow-ups started from the saved
`fix/lounge-audio-resume` commit `878f39f`, itself based on pushed
`feat/remaining-panel-polish` checkpoint `d137fbc`. The completed brief started from clean
`ui/spectrum-readable-colors` checkpoint `d544022`, never main. Focused code
commits are `0a87a43` (real gauges), `0a0e9e6` (approved scenery/Lava dialogue)
and `e3e4158` (audio recovery/portable defaults). The spectrum remains unchanged;
no rollback was made. New visualizer options require the user's approval.
Previous checkpoints remain saved on their feature branches.

All sections 1–11 of [the full brief](art-polish-next.md) are implemented.
Its original requests, both exact Lava reactions and compatible proposals
remain preserved. There is one Lava Wall/Lounge card, not two. Outstanding
verification is the remote Actions startup issue. The user confirmed the Lava
cue is audible after clicking the actual captured webpage to unlock audio;
see [the implementation report](remaining-panels-2026-11-18.md).

The earlier cassette release was rebuilt and refreshed under the user's
off-stream restart preference. That release passed exact worker/fallback pixels,
asset hashes, native geometry, hidden/covered/off-card and reduced controls,
DPR2 alias, theme and missing/asleep/offline states. Twitch status confirms all
11 existing subscriptions connected, without new authorization/scopes. The
isolated test listener was stopped. Durable native previews/comparisons are
saved in docs. The preceding power interruption is recorded in the earlier report.
The active-NVIDIA follow-up was also release-tested and safely refreshed;
native worker/fallback gauge views pass, and the live API identifies the RTX
3060 without retaining NVIDIA file descriptors after sampling. Only the live
8787 listener remains; the isolated 8792 server was stopped.

## Keep these decisions

- Routine design work is off-stream. The user explicitly waived routine goal
  checks/restart guards. Check/preserve totals only when goals are mentioned,
  the user says the session is live, or the task directly affects goals/session
  state. Do not repeatedly ask about totals during unrelated design work.
- Production is the release server on loopback 8787, with a 1920×1080 browser
  window captured in OBS via PipeWire. This Omarchy installation has no native
  OBS browser sources. Do not direct the user to Interact/Control audio via OBS.
  Browser audio may need one click inside the actual webpage after loading;
  later scene visits reuse the unlocked context. Run/profile optimized builds.
- Twitch callback registration stays exactly
  `http://localhost:8787/auth/twitch/callback`, independent of test listeners.
  Private credential/grant/control files stay ignored, 0600 and server-side.
- Live verification found all 11 EventSub subscriptions connected. An older
  grant can still use anonymous IRC until the four read-only chat subscriptions
  succeed. Do not remove that fallback just because this machine uses EventSub.
- Keep chat's five-minute retention, one cursor, fast reveal and transparent
  unused area. Moderation events and message IDs are supported.
- The spectrum uses one transparent renderer and a per-appearance shuffle bag
  of compatible capabilities: thin/thick bars, adaptive/split text, rising or
  mirrored motion, optional peak hold, linear/center-out frequency mapping,
  solid/segmented surfaces, line/dot markers and contrasting theme colors.
  Solid 100%, previous translucent 80% and lighter 65% opacity are selected
  per appearance too; `barOpacity=solid|translucent|light` pins one. This affects
  bars/markers only; artist/title text and its black outline stay fully opaque.
  It avoids the previous four resolved visual patterns when enough choices exist,
  and immediate color-pair repeats when possible. Frames, metadata updates,
  hidden time and alerts retain the chosen pattern. Each next visit chooses
  again. The other panel/CTA/dashboard/clock cadence remains unchanged.
- Thin bars retain 91 complete 21px TTFX cells, 17px bar width and 28px text.
  Thick bars use 45 complete pairs, 42px pitch, 34px width and larger 36px
  text; the unmatched cell stays clear. Automatic text fits one line, then
  two lines, then word-boundary pages. Split preference separates artist/title
  when available. Two-row pages retain their box on the final page.
  All formats retain Unicode/graphemes and truthful
  paused/stopped/unavailable states. Quiet text stays readable; long metadata
  extends the normal 15-second visit for a complete reading pass.
- `bars=thin|thick`, `format=auto|single|double|split`, `layout=normal|peaks|mirror|mirror-peaks`,
  `frequency=linear|center-out`, `fill=solid|segments`, `caps=line|dots` constrain
  independent choices. `single` aliases adaptive `auto`, and old `split` aliases
  the two-line `double` preference. Thick credits support `placement=top-left|top-right|bottom-left|bottom-right|bottom-center|center`.
  Thin credits use the three bottom anchors and center. One-line credits read
  `Artist · "Song Title"`, with `"Song Title" by Artist` available for
  right-aligned text. Both widths also support `placement=artist-split` on
  one row, artist left and quoted title right. An overflowing split resolves
  to bottom-center. Two-row credits always place the artist above the title
  and align both rows to the anchor. Centers snap independently to whole bar
  columns. Credits leave one bar clear at each side and 8px of vertical inset.
  Mirrors use solid fill; dots require peak hold and
  solid fill. Conflicting decoration requests fall back while retaining
  geometry. `grid=1` shows alignment guides; `spectrumSeed` reproduces choices.
  Older `variant=` URLs remain constraints, including thick/layout mappings
  for retired `classic*` URLs; no framed renderer or separate caption remains.
- Random contrasting live-theme pairs are the default. `palette=theme`
  restores foreground/accent, `reverse` swaps bars/caps, and explicit pairs
  such as `palette=ansi-12,accent` remain. Hyprchroma/theme updates recolor
  the renderer; no Aetheria hexes are baked in. Text picks one screened theme
  color per appearance and a black outline, uniform across rows/pages and
  metadata updates. Automatic text/bar choices are now joint: RGB distance
  must be at least 128, with at least 3:1 luminance contrast against the bar
  composited over base ink at the chosen opacity. Thin text must also be
  brighter than the original bar color; thick dark-on-light pairs remain.
  Theme changes recheck compatibility. Pools are cached by width/opacity;
  narrow themes can fall back to a shaded theme bar and theme/neutral text.
  Deliberate palette/text pins remain authoritative, including impossible
  pinned combinations. `textColor=theme` restores `--fg-light`; explicit roles
  such as `accent` or `ansi-12` remain selectable. A cached alpha-mask bake
  keeps even emoji monochrome. Theme updates recolor text without rerolling
  geometry. Choices/layout/textures stay outside animation frames; no extra
  FFT, connection or audio-feed rate was added.
- `textMotion=exchange` is a compatible bottom-row behavior: artist holds left,
  exits left as title enters from right, title holds right, then reverses.
  Artist re-entry begins when the remaining visible title slots equal the
  artist length, including spaces and Unicode graphemes. A shorter title
  starts the artist return immediately. Whole-column motion is clipped to
  the safe bottom row and ordinary visits include a completed return hold.
  Suggested defaults are at least five-second reading rests, 12 columns/sec
  and a two-second visible returned-artist hold. The chooser can select it
  for combined-line overflow when each field fits; an explicit pin also
  works for short fields. Paused/missing/individually over-wide fields retain
  static formatting. Reduced motion centers the artist above the quoted title on two
  static rows at the bottom and keeps the ordinary dwell. `textMotion=static` disables it.
  Existing hidden/alert time shifts pause its clock; no independent timer,
  layout/measurement per frame, or additional audio work was introduced.
- Reduced motion suppresses bars and sleeps between infrequent instant text
  pages. Hidden/takeover time pauses the reading clock, and unrelated Twitch
  metadata cannot reset it. Center-out reuses the same 48 audio bands. LED
  stripes use one detached cached 1×12 texture and one fill per bar; peak dots
  reuse the peak state. Dots now use the actual background middle-dot glyph,
  measured as 7×6px in native 1080p, with one per thin column or a balanced pair
  per thick bar. Cached rasterization/tinting tracks the measured font and peak
  color; near-center mirror dots merge without double painting. Artwork
  worker/fallback paths remain separate.
- The regular rotation is spectrum/track lettering, original quote and timed-text samples,
  random artwork, alternating goals, then a full 15-second background-only
  turn. Brief 320ms stepped row/wipe/shutter exits and entries cycle per
  rotation; reduced motion clears/restores instantly. Panel art/video work
  stops while clear, with chat/background media still running. Alerts and
  goal payoffs preserve the remaining gap and other pins remain intact.
- Timed lyric cards fit the whole passage in the available panel area and keep
  attribution fixed. A blank line in the source text starts a new card on the
  next word cue. Each card should contain a thought that stands on its own.
  Single line breaks guide wrapping. Short passages use larger lettering and
  markers, and completed lines stay visible through the end of their card.
  Diamond, star, ring and heart markers rotate per visit and
  travel between words and land on their recorded word cues. Hop duration and
  height adapt to the interval and the room above the line. Pending words use
  subdued ink. The next line appears shortly before its first cue, and the
  marker makes a short pickup beside it. Selected vocal releases estimated from the
  reference recordings hold the marker closer to the end of the sung word,
  with time reserved to reach the next cue. The marker uses ANSI color 5.
  Its trail matches the marker's width and uses bright, solid ANSI 14 until
  an estimated vocal release and dashed ANSI 2 after it. The tail fades over
  the first part of the stroke, and the trail fades in place for up to 240 ms
  after landing. Each style follows the hop, capped at eight marker widths.
  At a line return the trail follows the short pickup on the new row.
  Reduced motion moves the marker at word cues without a trail. The excerpt
  clock holds marked omissions for up to 0.65 seconds and preserves the timing
  within the surrounding sung passages.
- Lagrang3 opens the session, followed by saved mecha/Cyberdeck on
  subsequent hardware returns about every 15
  visible minutes, at the next panel boundary. Each return resets the regular
  Twitch deadline; a separate 29-minute fairness timer preserves summary,
  category NOW SHOWING, wide title/status and stream-title NOW SHOWING.
  Hardware is excluded from random art but its old scene pins still work.
  Independent CTA-only visits remain about every 20 minutes; clocks retain
  45 minutes. All deadlines pause while hidden/covered, with no catch-up burst;
  intervals are centralized in `web/panel-cadence.js`.
- `?panel=background` holds the clear view. Dashboard variants accept
  `?panel=dashboard&message=summary`, `category`, `wide` or `title`. Old
  marquee category/title URLs open their dashboard signs; listening URLs
  open the spectrum. `?panel=art&scene=marquee` remains a CTA alias and follows
  the same message compatibility. Automatic listening marquees stay removed.
  `message=cockpit`, `hardware` and `cyberdeck` pin hardware/network skins.
  `message=cockpit-classic` pins the saved curved-bay cockpit without adding
  a fourth automatic hardware turn.
- Normal canvas is y=833, 1920×264. The frame is x=32, y=845, 1856×208;
  artwork is x=33, y=846, 1854×206. Upper TTFX ink ends at y=844;
  bottom ink starts at y=1054 and ends at y=1079. Alert canvas remains y=816.
  Geometry is centralized in web/panel-layout.js with corresponding CSS offsets.
- Artwork uses the existing 12 fps clock. Clocks/completed prose can sleep;
  hidden/covered artwork and videos pause. A zero backing-panel paint count
  during worker art does not mean the art is frozen.

## Current custom scenes

Woodland now has the cat in the left hollow and the fox in the right, with
contact shadows and clearing fitted to their silhouettes. The owl and fire
remain. The terminal aurora has crest snow, a thin ice shore and four water
rows reflecting the same curtain field. Detailed Aurora Fjord is now complete:
one shared curtain field lights the native center, authored mountain ends and
water reflections, with compatible shore/pines/dock detail and the main cabin intact.

The maze is a seeded 28×3-cell puzzle: eight seconds to think, one cell every
0.32 seconds, then a completed-route hold. Its bounded 40-second visit cannot
truncate even the longest route; hidden/covered time pauses the dwell.
Maze/path geometry is cached. Other ordinary art keeps its 15-second visit,
except the bounded 72-second Lava Lounge conversation card.

The local color TV wall keeps nine sets, with wooden/portable/studio cabinets
and cached color-bar, moonlit-landscape, ringed-planet and signal ident pictures.
Choices are seeded per visit, tuning phases remain staggered, and both
`?panel=art&scene=tv-static` and `scene=tv-wall` work. Palette data reaches
worker and fallback directly; the monochrome bank wrapper is no longer used.

The large camera/display-capture outline is removed. Its region remains
(32,32), 1360×784; the overall OBS stage stays 1920×1080.

Tokyo now shows the complete 200×100 source at natural aspect ratio, centered
between front-facing video/game rental and skateboard shops. Rain, wet street,
walker and upper signs remain; the channel sign fits the inner return. Earthrise has an
open right starfield, attached lunar foreground, twinkles and anime-style
space phrases. Snow Train's lower edge follows the middle house base, with
custom mountains and bridge bays. The salt-flat card contains the full prism
and reflection between two mirrored volcano crops, with a shared random
lava hue per visit. Both old scene pins still work. There are 38 cards;
marquee is excluded from the random art bag and gets its own panel visit.

The six remaining landscapes have authored scenery: Highway's station, poles,
cables and billboard; Prism City's promenade, bridge approaches, tram stop
and continued train; Desert's dunes/outcrop/caravan; Storm's fence, poles,
barn and source-timed flash; Ghats' shrine, steps, lamps and boat; Orbit's
continued limb, sparse debris and distant satellite. Existing core framing
and motion remain, with Tokyo's full-view change as the explicit exception.

Lava Wall/Lounge uses native rows 28–99 (the bottom three shelves), extended
lamp bays, the exact neon lettering, cat, counter and two patrons. Per-visit
plans choose starter/flavor once, with both exact reactions preserved. Current
defaults: 18 seconds initial quiet, 72 seconds total, a 5% rare roll, and three
intervening appearances of cooldown. `reaction=enthusiastic|disapproving` forces
complete local previews. Bubbles are cached/bounded, cues fire once, and
hidden/covered/reduced-motion/muted states suppress motion/catch-up sound.

`scene=gauge` (also `system-monitor`) and dashboard pins select Lagrang3, saved
classic cockpit, mecha or Cyberdeck within the same 1854×206 bounds. Current
The saved cassette combines power/thermals, GPU/compute, memory/link, audio and
radar/COMM. It uses theme-colored illumination, cached chassis/value/dot layers,
48 real CPU samples, actual thread count, signed battery watts and explicit
external-supply presence. The cassette reuses current playback/track metadata
and 48 output FFT bands, with 12 segmented columns and a stylized frequency-driven scope. Both Lagrang3 console skins opt into a
30fps animation clock; all visibility/reduced controls remain. Other scenic
clocks retain 12fps, saved static hardware remains demand-driven and its theme
roles remain live. The previous curved layout is preserved by cockpit-classic.

Anonymous audience dots and the separately observed contact rail remain distinct.
Contact shapes show positive role evidence, without watcher identities. COMM
shows three uppercase two-line entries from a bounded 20-event server-session
log, restored on page reload through the existing event stream. Actor names are
activity labels. RX pulses only for fresh visible arrivals, including identical
same-minute events distinguished by sequence. `preview=comm` is page-local.
No new auth scope, Twitch poll, audio capture or media connection was added.
GPU owns both vendors' loads and optional temperature/VRAM; CPU owns its
temperature and logical-thread activity; PWR owns level/state/watts; RAM owns
capacity/allocation; MEM owns home-filesystem capacity and logical-volume I/O.
The prior dual-meter layout is saved at e6dadef and the first five-module mecha
at e0f7a68. Theme updates reach worker/fallback without resetting bounded
48-sample visible GPU/I/O histories. NET serializes rates, TCP RTT and a numerical
probe-completion sequence, with no machine/network identifiers. It is interface
activity, not OBS bitrate;
TCP RTT is a bounded on-demand public-target connection, not ICMP/Twitch ping.
STREAM shows actual uptime as TRAVEL and one anonymous dot per viewer, capped
at 65,536. No numeric count is drawn. Count holds for each appearance rather
than reacting to arrivals. Offline/unknown and reduced-motion states remain
explicit; the console's decorative clock does not change Twitch polling.
A shared server cache reads on demand about once per second; no unused sampler
runs. CPU warms/reset intervals honestly, RAM uses MemAvailable, sensor paths
are discovered, and unsupported/asleep/stale readings are explicit. The GPU
section shows separate AMD and NVIDIA meters together, with independent
utilization, ASLEEP and N/A states. The earlier five-gauge pixel comparison
against checkpoint `c82e292` is historical evidence. Active NVIDIA uses optional
in-process NVML, targeted by PCI identity with lazy initialization and resources
released every sample; AMD uses its active counter. The original aggregate
remains in the API for compatibility, with both devices carried alongside it.
Suspended/unknown/transitioning NVIDIA
is skipped, including fresh runtime-state checks around driver calls. No
nvidia-smi subprocess, permanent GPU handle or GPU-mode change is introduced.
The user explicitly authorized active-only NVIDIA support and then showing
both GPUs together within the existing section. Hybrid mode was
already enabled according to supergfxctl; no toggle was needed.
Worker/fallback share the same data. Reduced motion keeps live values, while
hidden/covered/off-card polling stops and late responses are discarded.

Use `?panel=art&scene=earthrise&artSeed=0` for the canonical Space Cowboy
phrase and a reproducible scene; seed 4 demonstrates another phrase and
magenta lava. Normal appearances choose their own seed. Fonts/signs are
cached once per visit and pixel density, not measured or rebuilt per frame.

For more custom scenery, follow the existing Tokyo/Snow/Earthrise wrappers:
`panorama(..., { makeEnds })` initializes authored ends from the first source
frame without evaluating the source twice. Its sample function supplies
cached end colors; an optional paint function stamps cached decorations on
the same clock. createScenicRenderer calls that decorator in both worker and
fallback paths. Keep random appearance choices in the supplied seed.

The three goal PNG/WebM pairs remain active, including reduced-motion and
startup stills. The former automatic now-playing ticker is gone, but an
explicit authenticated strip effect remains a supported compatibility path.

## Checks and remaining limitations

The latest dashboard passed 43 Rust release tests, 123 JavaScript cases, release
Clippy with warnings denied, and generated-bundle consistency. Controlled-time
tests cover CTA/dashboard cadence, hidden/covered deadlines, full clear turns,
alert/goal-payoff interruption, longer art visits, maze connectivity/timing,
TV palette/seed fidelity, spectrum graphemes/geometry/paging/cache behavior,
reduced motion and fallback pauses. Browser
checks cover all dashboard/legacy pins, seven alert previews, worker/fallback
gaps with background/chat continuing, scenic pixel matching, DPR 2 and complete
TTFX ink (819–844 and 1054–1079). The latest native 24-view opacity matrix
also verifies exact DPR 1 dot masks/column positions and identical full-alpha
text across all three settings, with DPR 2 hidden/reduced-motion and no-worker
checks. The joint-color tests also cover 540 combinations across widths,
opacities and sample themes, stable metadata colors and live recoloring.
See the [remaining-panels report](remaining-panels-2026-11-18.md) for the latest
implementation, native checks and measurements, the [color-contrast report](spectrum-color-contrast-2026-11-18.md) for the
latest picker and optimized samples, the
[dot/opacity report](spectrum-dot-opacity-2026-11-18.md) for the latest behavior,
checks and samples, the [exchange report](spectrum-exchange-2026-11-17.md) for
exchange timing, the [text-layout report](spectrum-text-layouts-2026-11-17.md)
for the static matrix, the [composition report](spectrum-composer-2026-11-17.md)
for the previous chooser checkpoint, the [width/palette report](spectrum-width-palettes-2026-11-17.md)
for the previous checkpoint and palette reference, the original
[spectrum report](letter-spectrum-2026-11-17.md) for initial alignment evidence,
the [small-scene report](small-scene-polish-2026-11-17.md) for the art batch, and the [rotation validation report](panel-rotation-2026-11-17.md)
for earlier cadence checks. Earlier all-38-scene checks remain historical evidence. CI adds
locked release checks and generated-bundle consistency; hardware OBS checks
remain separate.

The [GitHub Actions workflow](../.github/workflows/check.yml) runs the
locked Linux checks on pushes, pull requests and manual requests.

The isolated renderer samples are not whole-OBS or battery-watt measurements.
The user saw the forced Lava reaction in OBS but heard no cue. A follow-up
fix now attempts to resume a suspended AudioContext before scheduling sound,
with a maximum 250ms wait bounded by the remaining exclamation window.
Hidden/covered/reduced-motion/replaced scenes and expired/destroyed cues cannot
play after an asynchronous resume. Real Chromium audio samples now verify
worker/fallback playback from running and suspended contexts; 93 JS tests pass.
Strict browser autoplay still requires a user gesture. The user confirmed the
cue became audible after clicking inside the actual overlay webpage, which is
captured via PipeWire; no native OBS browser source is involved. This confirms
local audibility, not a separate recording/stream-track audit. In-memory goal
totals reset on server restart.
Capture now retries failed/ended children after two seconds, reaps them and
rediscovers the default output monitor, without changing FFT/gain/response.
There is no microphone or fixed-machine fallback. Theme lookup follows
XDG_STATE_HOME or the current HOME, without a fixed user home.
Conduits were considered and deferred
for this single-channel, single-WebSocket deployment.

All artwork/monitor requests in the consolidated [brief](art-polish-next.md)
are implemented. The brief remains the full requirements record. The PipeWire
listening confirmation and remote CI remain separate from automated results.

## Suggested next-chat prompt

Use the [copyable starter prompt](next-feature-prompt.md) for review and any
remaining verification. Do not restart a completed backlog batch or add new
visualizer options without explicit user direction.
