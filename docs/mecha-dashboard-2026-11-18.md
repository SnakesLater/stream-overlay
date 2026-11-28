# Mobile Suit Diagnostics dashboard

The user selected the first displayed concept, Mobile Suit Diagnostics.
Work is on `feat/mecha-system-dashboard`, from pushed `e6dadef`; the previous
dual-gauge implementation stays saved on `feat/active-nvidia-gauge`.
Telemetry producer changes are in `dec07f3`.
The selected dashboard renderer is in `a9a013d`.

## Result

The existing gauge/system-monitor card now contains five hardware modules:

| Module | Instruments and readings |
|---|---|
| GPU | AMD and NVIDIA together; independent segmented utilization bars, optional temperatures and used/total VRAM |
| CPU | Load arc, package temperature and logical-thread activity comb |
| PWR | Segmented battery, battery watts, charge/discharge state and flow direction |
| RAM | Used/total GiB, allocation cells and percentage |
| MEM / STORAGE | Home-filesystem used/total/available capacity, logical-volume read/write rates and a measured I/O trace |

All instruments fit the original 1854×206 artwork interior in the 1920×1080
stage. No new random visualizer option or panel cadence was introduced. The
large mocked image was a concept, not permission to expand the strip. The
implementation retains chamfered frames, colored header tabs and varied
instruments, adapted to the shorter real container. Theme roles reach both
worker and fallback through state updates; recoloring does not add history.

## Real data and limits

Sampling remains shared and demand-driven, about once per second. Hidden,
covered and off-card polling stops; reduced motion retains live values with
no decorative animation. The original six-reading API remains compatible,
with added structured RAM, logical-thread, storage and optional GPU fields.
Warming, unavailable, asleep and stale states remain explicit.

Per-thread CPU deltas use CPU identity and the same counter rules as the
aggregate, with reset/long-idle/hotplug guards. RAM retains MemAvailable.
AMD auxiliary sensors are discovered below the active device, not fixed hwmon
indices. NVIDIA uses optional temperature/memory functions within its existing
active-only, per-sample NVML session; unsupported auxiliary fields stay N/A.
No device handle, sampler thread, nvidia-smi process or GPU-mode change was added.

MEM means the filesystem containing the current HOME, labeled HOME FS. It is
not a whole-disk inventory or a second volatile-memory meter. Capacity uses
[statvfs fragment units](https://man7.org/linux/man-pages/man3/statvfs.3.html),
with available-to-user space labeled AVAIL. Mount selection uses path boundaries
and decodes kernel mount escapes. I/O identifies that mount's device and uses
[kernel disk counters](https://docs.kernel.org/admin-guide/iostats.html),
512-byte sectors and actual elapsed time, with counter-reset and idle guards.
Unsupported volume counters stay N/A. The visible history has at most 48
samples; it is not fabricated or sampled continuously while off-card.

Actual checks found both GPUs' temperature/VRAM readings, 16 logical CPUs,
RAM capacity and home-filesystem capacity/I/O on this host. These values vary
with load. The mock's illustrative numbers are not shipped as fallback data.

## Validation

- 95 JS tests, 35 locked/offline Rust release tests, release Clippy with
  warnings denied, both bundle rebuilds/consistency and embedded release build.
- Native 1920×1080 controlled fixture views match decoded pixels exactly
  between worker/fallback. Fixture timestamps are fixed for comparison so
  the history contains the same samples rather than different capture times.
- Hidden/off-card polling stops; reduced-motion values stay live. Earlier
  takeover-polling checks also pass. Legacy scene alias, DPR 2, active/asleep/
  unavailable GPU states, unsupported storage and live theme changes pass.
- Source and implementation were compared in a combined image, including a
  focused GPU/CPU comparison. GPU footer overlap was corrected; header widths
  and stacked model labels were refined. See [design QA](../design-qa.md).
- The served release repeats the native state/visibility/theme checks, with
  exact worker/fallback fixture pixels. Complete TTFX rows retain 17,805 ink
  pixels each at y=819–844 and 1054–1079. Other art aliases, alert bounds, DPR2,
  served bundle hashes and all 11 EventSub subscriptions pass.
- A private guarded snapshot confirmed revision 0 / bits 0 / gifts 0 before
  refresh. Expanded NVIDIA samples leave no NVIDIA descriptors retained.
  The isolated test server was stopped; the live listener remains loopback 8787.

Artifacts are in `/tmp/overlay-mecha-dashboard/`, including candidate snapshots,
real-data JSON, comparisons and the baseline web snapshot. The
[selected reference](design/mecha-system-dashboard-reference.png) is retained.
Quotes/research, spectrum options/response, loopback/OAuth and private-server
credential handling are unchanged.

## Optimized samples

Two ten-second isolated samples followed 2.5s warmup, at 1920×1080 DPR 1,
60Hz animation cap and fixed Midnight City/M83 + 48-band audio metadata.
Both used the same new release telemetry backend on 8792. The before sample
used e6dadef frontend assets; after used the new module renderer before the
final small header/label refinement. Renderer: ANGLE AMD/radeonsi renoir ACO,
Mesa 26.2.5. OBS was present; other host load was uncontrolled. CPU uses one
core as 100%; server excludes its TTFX/audio children.

| Sample | Server | Renderer | GPU process | TTFX / audio events |
|---|---:|---:|---:|---:|
| Previous dashboard | 8.2% | 30.69% | 13.7% | 299 / 466 |
| Mecha dashboard | 16.4% | 14.5% | 6.1% | 227 / 376 |

These are **inconclusive**: background/audio throughput differs materially,
so the figures cannot isolate a renderer or backend efficiency improvement.
Both reported zero main-canvas text measurements and browser errors; main
clears were 0/1, with worker artwork painted on its own canvas. No whole-OBS,
battery-watt or battery-saving claim follows from these samples. Benchmark
JSON is in `/tmp/overlay-spectrum-opacity/mecha-before.json` and
`mecha-after.json`.

## Preview and operation

[Hardware dashboard](http://127.0.0.1:8787/?panel=art&scene=gauge&sound=off).
The system-monitor alias remains supported. Refresh the captured webpage for
the new layout. This Omarchy setup uses an ordinary browser captured through
PipeWire, not native OBS browser sources; click the actual webpage once per
load to unlock sound when using a URL without sound=off.

Remote CI remains separate from these local/browser results; its previously
reported startup_failure is documented in the handoff. No speculative workflow
change was included in this design batch.
