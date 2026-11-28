# Remaining panels and scenery

The brief was implemented on `feat/remaining-panel-polish`, from clean `d544022`. Focused
implementation commits: `0a87a43` (real gauges), `0a0e9e6` (nine scenery changes
and Lava dialogue), `e3e4158` (capture recovery and portable defaults).
All sections 1–11 of [the approved brief](art-polish-next.md) are implemented.
No spectrum rollback, response/geometry change or new visualizer option was
made. The user requires approval for additional visualizer options.

## Real readings

The former decorative six-gauge bank now shows CPU %, RAM %, CPU temperature,
battery %, battery watts/charging state and safely available GPU utilization.
A shared server cache is sampled on demand, at most once per second. Visible,
uncovered gauge cards request snapshots about once a second; no sampler or
request loop runs for hidden/covered/off-card views. Pending requests abort,
and generation guards discard late responses. Reduced motion retains live
values without gauge animation.

CPU uses elapsed aggregate counters, excluding double-counted guest fields;
first/long-idle/reset intervals are explicitly warming. RAM uses MemAvailable
and reports GiB. CPU sensors are identified by driver/label, not a fixed hwmon
number. Battery power uses power_now or current_now × voltage_now with proper
micro-unit conversion and a separate charge/discharge label. Missing sensors,
unsupported counters, asleep and stale states never become fabricated zeros.
Failed updates retain visibly marked stale values after five seconds.

The initial GPU path accepted only already-active AMD busy counters. The
[kernel sensor implementation](https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/8934827db5403eae57d4537114a9ff88b0a8460f/drivers/gpu/drm/amd/pm/amdgpu_pm.c)
also guards that sensor with get_access_if_active. The sleeping discrete GPU
remained suspended during those initial checks.

The user subsequently approved active-only NVIDIA support on
`feat/active-nvidia-gauge`, following the saved audio fix `878f39f`. The gauge
now prefers an awake NVIDIA GPU and falls back to an active AMD counter.
The installed NVML library is loaded lazily through libloading 0.8.9; it is
optional at runtime. [NVML v2 initialization](https://docs.nvidia.com/deploy/nvml-api/latest/api/group__nvmlInitializationAndCleanup.html)
is lazy, with no count/index enumeration. The target is resolved by its
[PCI bus identity](https://docs.nvidia.com/deploy/nvml-api/latest/api/group__nvmlDeviceQueries.html),
with runtime-state checks before loading and around driver calls. A scoped
session releases NVML/device resources on every success/error path, leaving
no permanent GPU handle. No nvidia-smi child or GPU-mode change is used.

The host already reported Hybrid via supergfxctl; no toggle was needed.
Native queries identify `GeForce RTX 3060 Laptop GPU` and returned a genuine
idle 0%. Three isolated end-to-end /api/system requests took 64.81, 29.34 and
27.39ms, with no NVIDIA file descriptors retained after sampling. These are
three HTTP latency observations, not CPU/battery measurements. Fixture/native
ABI tests cover active preference independent of card numbering, missing/error/
out-of-range readings, genuine zero, resource cleanup and sleep transitions.
Sleeping/unknown/transitioning cards never reach the NVIDIA callback in those
tests. Native power-mode switching was not performed. The Rust total is now
32, with locked release tests and warnings-denied Clippy passing.
Native 1920×1080 worker/fallback gauge views match exactly, with DPR 2, hidden/
covered/off-card pauses and reduced-motion polling passing. The release was
refreshed after another guarded zero-total snapshot. The live API identifies
the 3060 and releases NVIDIA descriptors after samples; the isolated server
was stopped. These changes require no reload of an already-open overlay page.

The user then requested both GPUs visible together. The existing GPU section
now contains two smaller AMD/NVIDIA meters, with independent percentages,
ASLEEP and N/A states. The original preferred reading remains for API
compatibility; its `devices` array carries both slots in the same cached
snapshot. No additional polling loop or NVIDIA query was added. The former
single-meter version remains saved at `c82e292`.

With identical fixed readings, the other five gauges are pixel-exact against
that checkpoint. The active, asleep and unavailable native visual cases match
worker/fallback exactly and visibly differ from each other; DPR 2 retains the
same CSS bounds. Native readings show both AMD utilization and genuine NVIDIA
idle 0%. A regression checks that sleeping/unavailable never renders as fake
zero, with independent stale labels. The latest total is 94 JS / 32 Rust
release tests, plus bundle consistency and warnings-denied Clippy. Candidate
artifacts are in `/tmp/overlay-lounge-audio/candidate-dual*`.
The same dual-meter matrix also passed against the served release. Complete
TTFX rows still contain 17,805 sampled ink pixels each at y=819–844 and
1054–1079; aliases, worker/fallback pixel equality, hidden controls, DPR 2,
served bundle hashes and all 11 EventSub subscriptions pass. Live artifacts
are `/tmp/overlay-lounge-audio/live-dual*` and `live-landscape-dual-gpu*`.
The dual-meter refresh again protected revision/bits/gifts at zero; the
isolated test server was stopped. Refresh the captured webpage to load this
layout, then click once to unlock browser audio.

## Artwork

| Scene | Implemented treatment |
|---|---|
| Night Highway | Roadside station, poles/cables and one perspective channel/NIGHT SHIFT billboard; original moon, motel and road remain. |
| Prism City | Promenade, low bridge approaches, tram shelter and train continuation using the original four-car length, speed and phase. |
| Desert Night | Dune crests, rocky outcrop, distant caravan, continued galactic arc, one restrained meteor and dust. |
| Storm Plains | Fence, telegraph poles, distant barn, source-scheduled lightning wash and wind-driven wheat. |
| Varanasi Ghats | Stone steps, small tiered shrine, warm lamps/reflections and a moored gently bobbing boat. |
| Edge Orbit | Continued native planetary limb, sparse debris and a distant satellite/beacon on the same scene clock. |
| Aurora Fjord | Shared curtain field across the native center, authored mountain ends and mirrored water, plus shore/pines/dock; cabin preserved. |
| Tokyo | Full original 200×100 image at natural square-cell aspect, centered between front-facing rental/skate façades with short alley returns, cases/posters/decks/trucks/wheels, rain and wet pavement. |
| Lava Wall/Lounge | One card with bottom three shelves, extended lamp bays, exact neon lettering, cat, counter, patrons and both reaction scripts. |

All remain within the existing art bounds. Existing Earthrise, Snow Train,
combined volcano/prism, woodland, maze and TV treatments remain intact. The
art bag still contains 38 cards. Scene simulations stay shared; static
decorations/signs are cached per visit/pixel density. The native detailed
Fjord adapter retains its MIT attribution and exposes its light field to the
ends instead of running a second source simulation.

## Lava conversation and sound

The crop is native rows 28–99, enclosing the bottom three of the four shelves.
The old camera/tripod is removed in this adapter and replaced by the foreground
setting. Exact sign text remains `L^v^ fL0oR` / `V@?3 S#0r3`; the alternative
lettering proposal was not substituted. Both aliases select the same card.

Plans choose starter, flavor and reaction once from the visit seed. Either
patron can start/react. The local bounded word bank has 512 combinations.
Current implementation defaults are an 18-second initial quiet hold, a
72-second visit, 5% total rare reactions and three intervening appearances of
cooldown. These are tunable defaults, not fixed user-prescribed probabilities.
Question/answer and reaction stages have reading holds, followed by idle time.

The enthusiastic sequence retains `fuck yeah, dude. Vape Nation!` and
`VAPE NAYSH!`. The disapproving patron faces the viewer, shakes their head,
slowly repeats the actual flavor, pauses with `...`, turns back and says
`What the fu-... Why?...`. Both sequences complete well before the visit ends.
Bubbles use a bounded eight-image cache, with new prefix images only when
slowly revealed content changes. Hidden/covered time pauses the worker or
fallback clock; reduced motion leaves a static scene.

One short synthesized exclamation cue accompanies `!`, with both renderer
and parent duplicate guards. Muted, hidden, covered and reduced-motion cues
are suppressed; skipped cue windows do not catch up later. Forced previews
use `reaction=enthusiastic|disapproving`. Browser tests verify scheduling and
mute behavior. The first actual OBS listening check showed the reaction but
no audible cue. OBS was absent during the initial automated verification,
and no local OBS connection was available.

Follow-up on `fix/lounge-audio-resume`, from pushed `d137fbc`: the sound helper
previously discarded any cue whose AudioContext was suspended. It now attempts
resume and schedules only if the context becomes ready within 250ms and before
the exclamation window ends. An identity/visibility check also prevents late
audio after hiding, takeover, reduced motion or changing the scene. It retains
the existing waveform, notes, gain, mute setting and one-shot guard.

Four new regression cases bring the JS total to 93. Real Chromium audio
contexts reproduce the former dropped cue and now produce nonzero samples in
both native-size worker/fallback paths, starting running or suspended. Ten
audio-policy/state cases also verify expired, ineligible and muted silence.
Strict gesture-required autoplay remains blocked as expected. These samples
prove browser audio generation, not OBS output or monitoring. Artifacts are in
`/tmp/overlay-lounge-audio/`.

The actual Omarchy setup captures an ordinary browser window through PipeWire;
it has no native OBS browser sources. The user confirmed the cue became audible
after clicking inside the **actual overlay webpage** before the reaction.
This unlock is needed once per page load, with later appearances reusing the
context. OBS Interact/Control audio via OBS instructions do not apply here.
OBS already has PipeWire audio capture streams; a native-browser-source mixer
entry is not expected. Local audibility is confirmed; a separate recording/
stream-track audit was not performed.

## Runtime maintenance

Capture now retries failed/ended children after two seconds and reaps them.
Each retry rediscovers the default output's monitor, with another monitor as
fallback and no microphone/fixed-machine fallback. A controlled isolated
test failed the first capture and terminated the second; the third recovered
and delivered five valid 48-band events. FFT size, hop, display range, gain,
smoothing and bar geometry are unchanged.

Theme discovery now honors XDG_STATE_HOME or the current HOME, with no fixed
user home. No desktop/system configuration was edited. Live goal totals remain
in memory and must still be protected before restarts.

## Validation

- 89 JavaScript tests, 30 locked/offline Rust release tests, release Clippy
  with warnings denied, both bundle rebuilds/consistency and embedded release
  build passed.
- Native candidate and served views passed all nine scenes, hidden/reduced
  controls, old aliases and DPR 2. Seven worker/fallback scenes matched exactly.
  Highway differed at 68 of 381,924 pixels (maximum 3/255 channel rounding),
  Storm at 26 pixels (maximum 2/255); no shape/layout difference occurred.
- Complete forced Lava reaction sequences passed in worker and fallback,
  with exact text, completed return, one cue and mute/hidden/reduced suppression.
- Real/fixed gauge checks passed worker/fallback pixel equality, request pauses
  behind alerts/while hidden/off-card, correct resumption and DPR 2. The
  discrete GPU stayed asleep. CPU, RAM, temperature, battery and active-AMD
  readings were available on this host.
- Golden TTFX rows retain 17,805 sampled ink pixels each at y=819–844 and
  1054–1079. Other art aliases, worker/fallback, visibility and y=816 alerts
  passed. Served HTML and both bundles match the checkout; all 11 Twitch
  EventSub subscriptions reconnected.
- The guarded private pre-restart goal snapshot was revision 0, bits 0,
  gifts 0. Listener/callback contracts and ignored owner-only server secrets
  remain. The isolated measurement server was stopped.
- All 98 local documentation links pass across 33 Markdown files. The
  original quote content/research, spectrum renderer/options and FFT constants
  compare unchanged against the starting checkpoint.

Artifacts: `/tmp/overlay-remaining/`, with benchmark JSON in
`/tmp/overlay-spectrum-opacity/`. Original quote research and deployed quote
content are preserved. The brief retains its original requirements and both
exact reactions, with shipped summaries added rather than removing ideas.

## Optimized samples

Ten-second isolated release-server/browser samples followed 2.5 seconds of
warmup at 1920×1080 DPR 1, visible state, a 60Hz animation cap, colorshift TTFX,
fixed “Midnight City · M83” metadata and 48 bands fixed at 0.5. Hardware was
ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa 26.2.5; OBS was absent. Other system
load was uncontrolled. CPU uses one core as 100%; server excludes TTFX/audio
children. Main clears were zero because artwork paints on its separate canvas,
not because it stopped. All samples reported zero main-canvas text measurements
and browser errors.

| Gauge view | Server | Renderer | GPU process | TTFX events |
|---|---:|---:|---:|---:|
| Previous simulated bank | 5.7% | 42.50% | 19.3% | 300 |
| Real on-demand readings | 6.4% | 42.19% | 16.8% | 325 |

Gauge readings were real and variable; UI polling/idle behavior was verified
separately. These two runs had different TTFX throughput and do not isolate a
statistically significant CPU difference. They received 469 audio events each.

Scenery pairs used the same private test-only worker start time of 35 seconds,
so the new disapproving Lava sequence includes typing/pauses/final dialogue
during the sample. This adds no production time-offset option. New signs,
framing and scenery deliberately differ from the previous build.

| Scenery | Previous server / renderer / GPU | New server / renderer / GPU | TTFX events before / after |
|---|---:|---:|---:|
| Fjord | 2.5 / 25.6 / 8.7% | 2.7 / 33.0 / 9.0% | 299 / 299 |
| Tokyo | 2.7 / 25.6 / 8.8% | 2.6 / 35.3 / 8.9% | 299 / 299 |
| Lava | 2.6 / 27.0 / 8.9% | 2.6 / 25.8 / 9.6% | 326 / 300 |

The new full-field Fjord and wider full-source Tokyo used 7.4 and 9.7 more
renderer percentage points in these single samples. Lava was similar, with
different TTFX throughput. These samples are not whole-OBS/battery measurements
or evidence of a battery-saving improvement. Audio events were 468–469/sample.

## Remote CI and remaining verification

The original run 44208931702
still reports startup_failure, with zero jobs/check runs and synthetic path
BuildFailed. A fresh push of `b96a5d6` produced run 44350445949,
which also completed with startup_failure, an empty workflow name and no jobs.
Repository Actions are enabled with all actions allowed. Both v7 action tags
resolve. No job log or actionable validation diagnostic is exposed; the old
workflow registration is deleted. The browser access host was unavailable,
so GitHub's run-page/account notices could not be inspected. The cause remains
unknown and no speculative workflow change was made. Local success does not
establish a successful remote run.

The initial listening result was silent despite visible dialogue. The user
subsequently confirmed audibility after unlocking the captured webpage, as
recorded above. Remote CI remains unverified.

## Previews

- [Real system readings](http://127.0.0.1:8787/?panel=art&scene=gauge&sound=off)
- [Tokyo cross street](http://127.0.0.1:8787/?panel=art&scene=tokyo-rain&artSeed=0&sound=off)
- [Detailed Aurora Fjord](http://127.0.0.1:8787/?panel=art&scene=aurora-fjord&artSeed=0&sound=off)
- [Lava Lounge](http://127.0.0.1:8787/?panel=art&scene=lava-lounge&artSeed=4&sound=off)
- [Enthusiastic reaction](http://127.0.0.1:8787/?panel=art&scene=lava-lounge&reaction=enthusiastic&artSeed=4&sound=off)
- [Disapproving reaction](http://127.0.0.1:8787/?panel=art&scene=lava-lounge&reaction=disapproving&artSeed=4&sound=off)

The six other pins are night-highway, prism-city, desert-night, storm-plains,
varanasi-ghats and edge-orbit. All share `?panel=art&scene=…&artSeed=0&sound=off`.
