# Lagrang3 five-module cassette console

Implemented on `feat/lagrang3-console-deck`, from saved `eb2d762` on
`feat/lagrang3-cassette-polish`, following approval of the proposed adaptation.
Commits: `9c6f847` (external power/probe telemetry), `13eb7c0` (console/demo)
and `ba7210e` (fresh-event RX lamp). The previous cockpit is still selectable
as `message=cockpit-classic`; mecha and Cyberdeck remain available.

## Approved layout and artwork

The existing 1920×1080 stage, full TTFX rows and x33/y846, 1854×206 artwork
interior are retained. The requested 270px expansion was adapted to this
existing strip. The normal overlay keeps its background/chat. The separate
standalone demo has a transparent surrounding page.

| Module | Width | Content |
|---|---:|---|
| Power + thermals | 270px | Battery percentage, signed battery watts, center-zero bar, external-supply/drain lamp, GPU temperature |
| Hybrid compute | 390px | Independent GPU status/VU plates, temperatures/VRAM, real CPU history, package temperature, logical-thread matrix |
| Memory + link | 255px | Graduated RAM sight glass, HOME FS cartridge/capacity/I/O, TCP RTT and RX/TX |
| Magnetic audio | 350px | Cassette mechanism, rotating hubs, track marquee, segmented output spectrum |
| Lagrang3 / COMMS | 557px | 200px radar, uptime, anonymous audience, observed-role contacts and three two-line activity entries |

Four 8px gaps complete the strip. The scope is centered at (1400,103) within
the artwork; its previous central location remains in the saved classic skin.

Gunmetal `#1E2022` chassis, three-pixel outset bevels, recessed `#0A0D0C`
glass, slotted fasteners, stamped labels and stationary scanlines establish
the approved cassette aesthetic. Phosphor green `#00FF9C`, amber `#FFB000`,
crimson `#FF2A2A`, cyan contact marks and muted `#8E969A` lettering form a
fixed palette for this skin. Other saved skins retain their live-theme roles.
Monospace text and fixed-advance seven-segment digits prevent numeric jitter.
There is no new font download or raster dependency.

## Real data and honest states

Battery watts remain measured battery flow, not wall consumption. Charging
is positive and discharging negative; unknown direction stays unavailable.
The printed center-zero scale is ±60W; its bar saturates while numeric watts
retain the measured value. External supply presence comes from aggregate
kernel power-supply `online` flags, with null for unsupported/unknown presence.
It is independent of charging/full state, and no device identifier is exposed.

The thermal ladder is labeled GPU TEMP, using an available active GPU sensor,
with MAIN/AUX ownership shown. No separate VRAM temperature is invented. GPU
slots independently show active, awake idle, asleep/standby or unavailable;
there is no GPU mode switch. CPU history holds at most 48 real sampled values,
without synthetic waves or samples added by audio/activity updates. The grid
uses the actual logical-thread count, bounded by the existing 128-core payload.
RAM/capacity labels follow measured totals, with explicit GiB units. Storage
remains the home filesystem and measured logical-volume I/O.

Thermal colors change at 80°C/95°C; the high-temperature lamp blinks slowly.
TCP RTT is the existing bounded public-target connection, not Twitch ping.
Its display uses amber at 100ms and crimson at 250ms. These are presentation
thresholds, not new diagnostic alerts. A monotonic `probe.sequence` changes
only when the existing probe completes; the freshness lamp follows those
changes. No probe rate, destination, scope or polling loop was added.

The cassette's reels and reading clock follow MPRIS playback. Paused/stopped
transport holds its position. Artist/title lettering holds for two seconds,
scrolls overflowing text at 25px/s, holds its end, then repeats. Unicode stays
intact. Reduced motion uses a static grapheme-fitted caption. Twenty-four
segmented bars reuse pairs of the existing 48 output FFT bands; they do not
capture audio or play a new audio stream. Missing track information is explicit.

Audience dots remain anonymous and held for each appearance. The separate
observed-contact rail uses hollow cyan diamonds for moderators, green bracketed
circles for subscribers, amber gift squares and neutral follower/contact dots.
Overlapping observed roles retain an outline. These are not viewer identities
or locations. Uptime stays labeled TRAVEL; no numeric audience label is drawn.

COMM retains the bounded 20-event server-session log, showing three newest
events as timestamp/type plus actor/details. Uppercase formatting changes only
the display. Anonymous gifts remain Anonymous. Amber RX pulses for fresh events
received while visible; snapshots, duplicate replay and hidden-period arrivals
remain quiet. A numerical sequence distinguishes otherwise identical same-minute
rows. The existing connection, alert/contribution handling and scopes remain.

## Scheduling and work bounds

Only this console opts into a 30fps animation clock. Other scenic renderers
retain 12fps and static hardware retains demand-driven redraws. The physical
plate and telemetry layer are cached separately at the current DPR. Track
measurement/rasterization follows metadata or DPR changes. Anonymous dot ink
is baked per held snapshot; sweep highlights use precomputed angular buckets
rather than recomputing every point's angle each frame.

Hardware values still sample about once a second while interested. Audio
packets reuse the existing feed. Hidden, covered and off-card views stop
telemetry requests and decorative animation. Reduced motion stops reels,
sweep, marquee, spectrum and blinking, retaining live readings/metadata.
The 15-minute cockpit/mecha/Cyberdeck cycle, 29-minute Twitch fairness timer,
alert pins and registered callback are unchanged. The classic skin is a manual
pin and was not added as a fourth automatic hardware turn.

These are work bounds, not measured CPU or battery savings.

## Standalone demo and display adapters

[`web/console-demo.html`](../web/console-demo.html) is a generated, self-contained
HTML/CSS/vanilla-JS file. It opens via `file://` without external assets, a backend
or credentials. A persistent DEMO label identifies simulated telemetry and
fictional activity. Its single one-second sampler stops while hidden; decorative
animation respects visibility and reduced motion. Production does not start
this simulator.

Both the application and standalone demo expose page-local adapters:

```js
window.updateTelemetry({
  status: 'ok',
  readings: [{ key: 'cpu', status: 'ok', value: 31 }],
  cpu_cores: [10, 20, 30, 40],
  external_power: true,
  deck: {
    track: { status: 'paused', artist: 'Artist', title: 'Track' },
    bands: Array(48).fill(0),
  },
});
window.pushTwitchEvent({ kind: 'sub', actor: 'LocalExample' });
```

The hardware schema follows `/api/system`; `sampled_at` defaults to receipt
time. Track/bands are optional overrides. Hardware fields are allowlisted,
arrays bounded and text normalized before reaching the renderer. Activity
adapters accept follow/sub/resub/gift/bits/redemption/raid, optional `id`,
`received_at`, `amount`, `detail` and `is_anonymous`; duplicate retained IDs
are inert. Local rows are marked PREVIEW. These calls do not send Twitch
events, trigger alerts, change server history, or modify contribution totals.

In the live application, passing null to either adapter restores that live
input. In the standalone demo, `updateTelemetry(null)` resumes simulation;
`pushTwitchEvent(null)` clears local activity. An external telemetry call stops
the demo sampler. The standalone radar remains an explicitly fictional demo;
live audience/contact input continues through the application's existing feed.

`npm run build:panel` rebuilds both application bundles and the standalone HTML.
`npm run check:bundles` verifies all three generated artifacts.

## Validation and previews

Local checks pass: 123 JavaScript cases, 43 locked/offline Rust release tests,
release Clippy with warnings denied, generated-artifact consistency and the
rebuilt embedded release. Tests cover signed flow, independent supply presence,
probe sequence reuse, bounded sample histories, transport states, FFT decay,
fresh-event RX behavior, adapters, simulator teardown, 30/12fps selection and
controller visibility/override routing.

Candidate and served native matrices cover exact worker/fallback pixels,
1920×1080 geometry, cached layers, DPR2, fixed palette, aliases, real API data,
charging, missing/asleep/offline states, warning colors, Unicode overflow and
asset hashes. Browser motion checks verify moving reels/sweep, paused transport,
an exact frozen hidden frame, and static reduced-motion reels/bars/radar.
The standalone file makes no external requests and supports its public adapters.
Served global-adapter checks confirm normalized hardware/audio overrides,
anonymous local gifts, paused telemetry polling and restoration of live inputs.

Saved cockpit-classic, mecha and Cyberdeck checks include worker/fallback,
visibility, theme/DPR2 and aliases. Complete TTFX ink rows remain y819–844 and
y1054–1079, with 17,805 sampled ink pixels each; preview-alert y816 is retained.
Mecha/Cyberdeck match their saved native fixture pixels exactly. Classic also
matches outside its explicitly masked receive-time column, whose capture times
differ. No other pixel differences were found.
Successful matrices record no application page errors. Durable images are the
[native console](design/lagrang3-console-native.png) and
[before/after comparison](design/lagrang3-console-comparison.png).
Temporary evidence is in `/tmp/overlay-console/`.

The loopback release was refreshed under the routine off-stream preference.
All 11 existing Twitch subscriptions reconnected, and the isolated 8792 listener
was stopped. Refresh the actual captured webpage to load it. Remote CI remains unverified
from the earlier startup issue; it is separate from these local checks.

- [Live console](http://127.0.0.1:8787/?panel=dashboard&message=cockpit)
- [Console with fictional COMM preview](http://127.0.0.1:8787/?panel=dashboard&message=cockpit&preview=comm)
- [Standalone simulated demo](http://127.0.0.1:8787/console-demo.html)
- [Saved cockpit](http://127.0.0.1:8787/?panel=dashboard&message=cockpit-classic)
