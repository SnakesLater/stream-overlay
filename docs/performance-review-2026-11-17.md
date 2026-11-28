Performance work, measured 2026-11-17

> Historical checkpoint. Current behavior and report order are documented in
> [current-state.md](current-state.md) and [the docs index](README.md).

Implemented on `perf/overlay-efficiency`; main remains at `4d86196`.
Existing uncommitted artwork, quote, and layout changes were included in the
browser tests, carried forward, and left uncommitted. A Git safety stash from
the branch switch is retained as another backup. Fix commits contain only the
review work and generated bundles built from their corresponding source.

The changes schedule unchanged panels by their next visible deadline, cache
worker glyphs, pause hidden/covered artwork and videos, separate replaceable
media from replayable control events, bound/authenticate local mutation
endpoints, and precompute the audio window and frequency-band spans.
The registered Twitch callback, loopback default, 1920×1080 stage, `?panel=`,
and `?preview=` contracts remain intact. See [local control](local-control.md)
for the new authenticated POST helper and limits.

Measurement method

Both backend versions were optimized release binaries on the same laptop.
A separate AMD-accelerated Chromium 155 instance used a 1920×1080 viewport,
device scale 1, deterministic frontend random seed, fixed `colorshift`
background effect, 2.5 seconds of warmup per navigation, and 10-second samples.
Each benchmark backend had its own loopback port and one benchmark viewer;
viewing the separate 8790 preview did not add clients to that backend.
Both frontend versions included the original uncommitted assets. Backend
Twitch credentials were omitted from the isolated profiling instances; goal
data used the same fixture, with actual monitor audio flowing in both cases.
OBS was not used for these measurements.

Server CPU is the change in `/proc/PID/stat` user+system ticks divided by
`CLK_TCK` and elapsed wall time. Renderer and GPU CPU use CDP
`SystemInfo.getProcessInfo` cumulative process CPU time. All percentages are
of one CPU core, not total laptop utilization. The renderer sum includes its
worker threads. Software-rendered Chromium was excluded from CPU conclusions.
Hardware identification was `AMD Radeon Graphics (radeonsi renoir ACO)`,
OpenGL ES 3.2 / Mesa 26.2.5.

A first native-refresh run reached very different drawing rates across scenes
and versions, including roughly 144 Hz initially and 50–118 Hz in later
windows. The table below uses a 60 Hz ceiling in the *test harness only*.
The production overlay still follows the browser's animation clock. The
baseline's active scenes did not always reach the ceiling, while the candidate's
spectrum and goal views did; their higher frame throughput also costs CPU.

Observed results

| View | Server before → after | Renderer before → after | GPU before → after | Panel paints/s before → after |
|---|---:|---:|---:|---:|
| clock | 7.8% → 5.6% | 43.9% → 37.9% | 19.3% → 16.7% | 51.7 → 1.1 |
| quote | 7.0% → 5.7% | 42.9% → 43.4% | 18.6% → 17.6% | 49.2 → 1.4 |
| spectrum | 8.2% → 5.7% | 45.1% → 49.2% | 19.0% → 23.9% | 49.0 → 60.0 |
| art | 7.9% → 5.8% | 55.2% → 48.3% | 20.3% → 19.9% | 50.7 → 0.0 |
| gift | 7.4% → 5.9% | 53.6% → 56.1% | 26.5% → 31.3% | 47.4 → 60.1 |
| hidden | 8.3% → 0.4% | 53.3% → 0.0% | 20.8% → 0.7% | 48.8 → 0.0 |

The art paint counter covers the backing panel canvas; its separate worker
continues animating at the existing 12 FPS. A zero count does not mean the
artwork is frozen.

Visible-scene server CPU averaged 7.66% → 5.74%
(25.1% lower). Renderer gains are strongest
in clock/art and hidden states. Quote CPU was effectively flat in this run;
spectrum and gift CPU increased while producing more panel frames. These
results do not establish a universal visible-scene or battery-watt saving.
Background ANSI parsing/rendering remains substantial work.

The five completed candidate scene samples were captured before that browser
session closed during the final hidden sample. Only the missing hidden sample
was repeated separately. Each value above is an observed 10-second window,
not a statistical confidence interval. Effect phase, CPU frequency, thermal
state, and browser scheduling can still vary; actual OBS validation and
longer battery-draw samples remain useful follow-up measurements.

For comparison, the native-refresh pass recorded server CPU of 7.6–8.3%
before versus 5.7–6.3% after in visible views. Clock renderer CPU was
46.0% → 33.1%, art 58.5% → 43.5%, and hidden 48.5% → 1.4%.
Spectrum increased from 40.3% to 48.1% while panel paints rose from about
56/s to 118/s. The initial panel-only experiment reduced clock paints from
1,440 to 10 per ten seconds on the 144 Hz display.

Validation

- `cargo test --release --offline`: 15 tests pass, including stereo spectrum,
  silence, control replay under media flood, origin checks, private-token
  permissions, and killing a stalled child process.
- `node --test tests/panel-scheduler.test.mjs`: eight tests pass, including
  lyric deadlines, dialogue pauses, static holds, continuous spectrum drawing,
  reduced motion, hidden alerts, and hidden takeover timing.
- Twenty HTTP/browser integration checks pass: authorization, invalid grids,
  field limits, HTTP 413 for oversized bodies, busy-target admission, raw frames, browser grid synchronization,
  hidden disconnect/resume, queued alerts, and legacy SSE frame delivery.
- All 40 preserved gallery scenes render three frames without errors or empty canvases.
- Twenty atlas comparisons across changing glyphs/colors and device scales
  1, 1.25, 1.5, and 2 are pixel-identical to the prior renderer.
- The actual checkout's combined frontend source matches the tested candidate.
  Bundle code also matches after normalizing esbuild's build-path metadata.

Test artifacts and the local profiling harness are retained under
`/tmp/stream-overlay-perf-review/`. No Twitch credential or token contents are
included in the report, screenshots, or measurement output.

The final release is running on `127.0.0.1:8787`; temporary 8790/8792 listeners
were stopped. Served UI assets match the checkout, Twitch reports all seven
alert types connected, and both Twitch files plus the control-token file are
owner-only (0600) and gitignored.
