# Network and stream dashboard variants

Work is on `feat/network-stream-dashboard`, from pushed `e0f7a68`.
Focused commits are `daa6d8d` (network/public stream data) and `9dd5753`
(dashboard rendering, radar and cadence).
The original five-module Mobile Suit Diagnostics layout remains saved there;
the earlier dual-gauge design remains at `e6dadef`. The user requested network
numbers, light stream information, an anonymous viewer radar and the second
or third concept. This batch updates mecha and implements option 2, Afterhours
Cyberdeck. Option 3 is not added.

## Shipped behavior

Both styles retain GPU / CPU / PWR / RAM / MEM (storage), alongside compact
NET and STREAM modules in the existing 1854×206 strip. Mecha keeps chamfered
frames, header tabs and segmented instruments. Cyberdeck uses cyan rectangular
console rules, amber primary values, measured GPU traces, a CPU heatmap and
an upright battery. Hardware instruments are compressed horizontally to make
room, with unchanged vertical bounds and complete TTFX rows above/below.
Theme roles, worker/fallback, aliases, pins and truthful missing states remain.

NET shows RX/TX in decimal Mb/s and TCP RTT in ms. Only rates, latency and
availability status leave the server. Interface names, IP/MAC addresses, SSIDs,
hostnames, gateways, route contents and cumulative counters are not serialized.
The sampler selects one default-route interface and uses elapsed byte deltas;
first/long-idle samples, counter resets and interface changes warm honestly.
This is network activity, not OBS bitrate, a speed test or a packet-loss meter.

The bounded TCP probe connects to the fixed public endpoint 1.1.1.1:443 with a
1.2-second timeout, no DNS or application payload, at most once per 15 seconds
while requested. It has one in-flight check and a shared result cache; there
is no off-card timer or detached sampling loop. It measures connection setup
RTT, not ICMP ping or latency to Twitch. Failed/old results show N/A/CHECK,
never a fabricated zero. Requests do not wait for that connection to finish.

STREAM displays actual Twitch live uptime as TRAVEL, live/offline/signal state,
and ALLIES radar. One anonymous dot represents each reported aggregate viewer;
positions are seeded decoration, not identities or locations. There is no
numeric viewer label or special arrival/departure animation. Count is held for
each appearance (including a 0-to-1 change), then refreshed on the next visit.
Offline/new-stream and unavailable states remain truthful. The aggregate comes
from the existing roughly 30-second Get Streams refresh, with no extra Twitch
request. Unknown count is not treated as zero. Dots are bounded at 65,536 for
extreme audiences; that tiny radar becomes visually saturated much sooner.

The slow radar sweep advances only on received telemetry, without another
animation timer. Reduced motion freezes it while keeping measurements live.
Visible histories hold at most 48 samples and do not invent an earlier trace.
Hidden, covered and off-card views stop frontend polling and further probes;
an already-started probe may finish within its bounded timeout.

## Cadence

The user's selected defaults are **hardware every 15 visible minutes, Twitch
every 29**. Hardware opens the session, then alternates mecha/Cyberdeck at the
next safe panel boundary. Every hardware return resets the regular Twitch
deadline. A separate 29-minute fairness deadline still returns the four older
Twitch layouts/signs, so repeated hardware returns cannot starve them.
If multiple visits are due, they resolve at successive safe boundaries.
Hidden/alert time pauses all deadlines, without catch-up bursts. Existing CTA
20-minute and clock 45-minute intervals remain; ordinary spectrum/quote/art/
goal/background turns are preserved. Hardware is excluded from the random art
bag but both old art pins remain. The first proposal of 5/15 minutes was
superseded by the user's 15/29 choice.

## Validation

- 101 JavaScript cases; 38 locked/offline Rust release tests; release Clippy
  with warnings denied; both generated bundles and the embedded release build.
- Native 1920×1080 captures of both new pins match decoded worker/fallback
  pixels exactly. Controlled fixtures verify NET numbers, TRAVEL, no numeric
  viewer label, canonical bounds, hidden/off-card pauses and reduced-motion
  telemetry. Missing/offline states, sleeping NVIDIA, legacy aliases, DPR2 and
  theme recoloring also pass, without browser errors.
- Regression tests cover actual cadence defaults, alternating skins, Twitch
  deadline reset/fairness, alert/hidden pauses, per-appearance count holding,
  one anonymous point per viewer and a stationary reduced-motion sweep.
- Backend tests cover aggregate-only serialization, elapsed/reset guards,
  selected-route counters, cached/in-flight probe limits and allowlisted
  Twitch metadata. Live internet samples returned finite rates and TCP RTT.

The battery interruption cleared the first temporary candidate artifacts.
The saved release was started after confirming no live listener remained and
checking private-file permissions. The repeated native live pass confirms both
skins' exact worker/fallback pixels, served hashes, hidden/reduced controls,
DPR2 alias, preview alert y816 and both full TTFX rows (17,805 ink pixels each).
Current results are in `/tmp/overlay-network-dashboard/live.json`; durable
native images and comparisons are linked in [design QA](../design-qa.md).
Local checks do not establish a remote CI pass; the existing GitHub Actions
startup issue remains a separate verification limitation.

The user clarified that routine design work is off-stream. Do not gate ordinary
restarts on goal snapshots; check/preserve totals when goals are mentioned,
the session is live, or the task directly affects goals/session state.

## Optimized samples and limits

Before the power interruption, four isolated ten-second samples followed
2.5-second warmups, at 1920×1080 DPR1 and a 60Hz animation cap. They used the
same new release backend, fixed Midnight City/M83 metadata and ANGLE
AMD/radeonsi renoir ACO (Mesa 26.2.5). OBS was present; host load was uncontrolled.
One core is 100%; server excludes its TTFX/audio children. Baseline assets were
e0f7a68. All reported zero main-canvas text measurements/browser errors.

| Sample order | Server | Renderer | GPU process | TTFX / audio events |
|---|---:|---:|---:|---:|
| Baseline A | 7.6% | 34.69% | 14.3% | 418 / 470 |
| Mecha with sidebar | 9.0% | 45.29% | 19.49% | 308 / 469 |
| Cyberdeck | 8.8% | 44.78% | 19.09% | 299 / 469 |
| Baseline B | 8.9% | 44.19% | 18.49% | 299 / 469 |

Baseline A has materially different background throughput. The later baseline
is closer to both updated styles, but short uncontrolled samples do not
establish an efficiency improvement or a definitive regression. No whole-OBS,
battery-watt or battery-saving claim follows. Original benchmark JSON was
cleared by power loss; this table preserves the observed output. No further
profiling was run on the remaining charge.

## Preview URLs

- [Mobile Suit Diagnostics](http://127.0.0.1:8787/?panel=dashboard&message=hardware)
- [Afterhours Cyberdeck](http://127.0.0.1:8787/?panel=dashboard&message=cyberdeck)
- [Normal timed rotation](http://127.0.0.1:8787/)

The old `?panel=art&scene=gauge` and `system-monitor` aliases still work;
`&skin=cyberdeck` selects the alternate skin on those pins. Refresh the actual
PipeWire-captured webpage after a release refresh. One click inside that page
per load unlocks browser audio; native OBS browser-source controls do not apply.
