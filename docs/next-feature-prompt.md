# Historical panel development prompt

All requested panel/art batches are implemented. Use this prompt for review,
remaining verification, or a new task the user explicitly selects.

```text
Continue development from the feat/lagrang3-console-deck checkpoint. Check Git status first and use a
feature branch, never main. Preserve unrelated edits and quotation research.

Read AGENTS.md, docs/current-state.md, docs/remaining-panels-2026-11-18.md and
docs/art-polish-next.md; use README.md for setup. Read
docs/lagrang3-console-2026-11-19.md for the current approved console and adapters.
All sections 1–11 of the brief are implemented. Do not treat historical pending
labels as new work.

Real gauges, all six landscape extensions, detailed Aurora Fjord, full-view
Tokyo rental/skate cross street and the single Lava Wall/Lounge are complete.
Both exact reactions, seeded flavors, bounded dwell and controlled cues remain.
Audio capture recovery and portable monitor/theme defaults are implemented.
The approved spectrum is unchanged; no rollback was performed.

The user requires approval before adding new visualizer options. Keep existing
options and response/geometry. Work on new features only when explicitly asked.

The user selected design option 1, Mobile Suit Diagnostics, for the hardware
card. It now has five theme-aware modules: GPU, CPU, PWR, RAM and MEM/storage.
Keep CPU temperature/thread loads inside CPU; battery watts/state inside PWR;
both GPUs and their optional temperature/VRAM inside GPU. Storage is the home
filesystem's capacity and measured logical-volume I/O, not whole-disk inventory.
The current dashboard also has numbers-only NET and STREAM/TRAVEL/anonymous
allies, with option 2 Afterhours Cyberdeck as the alternate skin. Hardware
returns every 15 visible minutes; older Twitch layouts return every 29 through
a fairness timer. Hardware resets the regular Twitch deadline; hidden/covered
time pauses every timer. Do not expose network/machine identifiers or numeric
viewer labels. Hold the aggregate viewer snapshot for each appearance; radar
positions are anonymous decoration, never locations. Keep the bounded TCP RTT
probe on demand and active-only GPU sampling. Read
docs/network-stream-dashboard-2026-11-18.md and design-qa.md. The preceding
five-module mecha is saved at e0f7a68, dual-meter dashboard at e6dadef.

The user then selected the third cockpit sketch, initially requesting no title.
They subsequently chose Lagrang3; preserve that exact spelling/capitalization.
The saved classic Lagrang3 is implemented with a 200px central radar and
curved hardware bays, plus a separate CHAT CONTACTS rail for recent observed
mod/sub/gifter/follower evidence. No numeric viewer label or names are drawn.
Viewer totals do not identify watchers; chat contacts are a separate signal.
Basic roles reuse existing badges/follow/gift events and add no OAuth scopes.
Anonymous gifts remain anonymous. Store/history/canvas work is bounded, and
the static console plate is cached. Read docs/radar-cockpit-2026-11-18.md.
Hardware now cycles cockpit, saved mecha and Cyberdeck every 15 visible minutes;
Twitch retains its 29-minute fairness timer. The other two cockpit sketches are saved references
for later focused work; advanced spam/suspicious-user/moderation logic remains
unimplemented and requires a separately agreed scope. Do not add it silently.

The preceding COMM branch added the requested bottom-right monitor and compact
RAM/storage/network instruments. It retains the last 20 received Twitch events
for this server session, displays three, restores the log after page reload,
and reuses the existing event connection/scopes. No independent poll or animation
timer was added. Event actor names are separate from the anonymous radar.
preview=comm is a clearly marked local demo and changes no server activity or
contribution totals. Read docs/lagrang3-comm-2026-11-18.md. The preceding layout
is saved at 37723da on feat/radar-cockpit. The requested cassette artwork polish
was implemented on feat/lagrang3-cassette-polish from pushed 56d9f42. Commit
eb4e802 adds layered housings, analog graduations, molded cartridge details and
static COMM glass texture without changing live readouts, geometry or cadence.
The unpolished COMM draft remains on feat/lagrang3-comm-monitor. Read the artwork
report for that saved layout.

The user then approved the fuller five-module console adaptation, retaining
the existing 1854x206 interior rather than expanding to 270px. Current branch
feat/lagrang3-console-deck starts at eb2d762. Commits 9c6f847 / 13eb7c0 / ba7210e
add explicit external-power/probe-completion telemetry, five physical modules,
cassette transport/current-track lettering, a compact 24-bar output visualizer,
real CPU history/thread matrix, and right-side 200px radar/three-entry COMM.
The fixed gunmetal/phosphor/amber/crimson palette and this compact visualizer
are explicitly approved. The existing standalone spectrum remains unchanged.
Additional visualizer options still require approval.

message=cockpit selects the new console; message=cockpit-classic selects the
saved curved-bay layout. Both also work on gauge/system-monitor skin pins.
The automatic cycle remains cockpit/mecha/Cyberdeck, with no fourth classic turn.
Only the new console opts into a 30fps decorative clock; other art retains 12fps
and static hardware remains demand-driven. All pause/reduced controls remain.
No fake CPU/thread readings or VRAM temperature were added. Signed watts are
battery flow, supply presence is explicit, and RTT retains its existing probe.
Radar audience remains anonymous; observed contact roles use separate shapes.
RX pulses only for fresh visible events, with numerical sequences distinguishing
identical rows. Snapshot/hidden-period replay is quiet. COMM retention is unchanged.

/console-demo.html is a self-contained, marked simulation with no backend or
external assets. Live production uses real feeds. Public page-local adapters
window.updateTelemetry and window.pushTwitchEvent accept bounded display input;
they do not alter server state or contributions. See the console report for
schemas, null-to-restore behavior and native comparisons. Rebuild both bundles
and the standalone file via npm run build:panel; check:bundles verifies all three.
Do not silently expand into moderation or unrelated visualizers.

The user approved active-only NVIDIA telemetry and then showing both GPUs
together: keep independent AMD/NVIDIA meters in the existing GPU section.
Skip sleeping/unknown devices and release NVML after each sample. Retain the
original preferred aggregate only for API compatibility. The older five-gauge
pixel-identity check was historical; the single-meter checkpoint is c82e292.
Do not change GPU mode; supergfxctl already reported Hybrid.

This Omarchy setup captures an ordinary browser window in OBS via PipeWire;
there are no native OBS browser sources. The user confirmed the Lava cue is
audible after clicking inside the actual webpage to unlock browser audio.
One click per page load is enough; later cards reuse the context. Do not suggest
OBS Interact/Control audio via OBS for this installation. A separate recording/
stream-track audit was not performed. The remaining known verification issue
is GitHub Actions startup_failure; local checks do not establish remote CI.

Keep the OBS 1920x1080 contract, complete TTFX rows, aliases, pins, previews,
loopback listener, exact http://localhost:8787/auth/twitch/callback and server-only
ignored 0600 secrets. Preserve hidden/takeover/reduced-motion/sound behavior.
Use release Rust; rebuild both bundles and the embedded server after relevant
changes. Routine design work is off-stream: do not gate restarts on goal checks.
Check/preserve totals only when the user mentions goals, says the session is
live, or the task directly affects goals/session state.

Run AGENTS.md checks and relevant native views/visibility tests for changes.
For performance changes, use matched optimized samples with honest conditions;
no battery claims without battery measurements. Make focused commits, keep the
handoff accurate and finish with results and useful preview URLs.
```
