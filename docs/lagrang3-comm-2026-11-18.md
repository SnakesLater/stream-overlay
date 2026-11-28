# Lagrang3 COMM monitor

Work is on `feat/lagrang3-comm-monitor`, branched from pushed `37723da` on
`feat/radar-cockpit`. That branch/checkpoint retains the preceding layout.
Focused commits are `ae3d900` (session activity feed), `2cb75df` (COMM/instruments)
and `8aee237` (explicit compact filesystem label).

## Shipped behavior

COMM occupies the bottom-right instrument area. It shows the newest three
received Twitch activity events: local receive time, event type, public actor
name and a compact amount/reward when applicable. Follow, sub, resub, gift,
bits, redemption and raid events use the existing notification connection.
Anonymous gifts remain Anonymous. These event names are separate from the
radar's anonymous audience dots and do not identify people watching.

The server retains at most 20 normalized events in memory, sends a snapshot to
new/reconnecting pages, and broadcasts new entries over the existing control
connection. A webpage refresh restores the server-session log. Restarting the
server clears it; earlier Twitch dashboard history is not fetched. No new OAuth
scope, API poll, disk log, connection or independent animation timer was added.
Raw payloads, user IDs and credentials are not stored in the feed or drawn.
Event IDs/sequences provide ordering/deduplication; the worker gets formatted
display rows. Long fields are bounded and clipped at grapheme boundaries.

The table updates immediately only on a visible, uncovered cockpit. Hidden,
covered and off-card arrivals update the bounded controller cache without
painting or fetching telemetry. Replayed duplicates are inert. Display strings
are prepared when the log changes, rather than measured/formatted each frame.
Activity-only changes reuse the existing static plate and sampled histories.
This is a bounded-work design, not a battery-saving measurement.

## Instrument changes

The 200px radar, left GPU/CPU/power bays and full 1854×206 interior are retained.
CPU/temperature labels sit on their gauge faces, and PWR sits above its battery
cell. RAM becomes a compact allocation cartridge; storage combines capacity,
HOME FS availability, measured I/O rates and its bounded trace; NET combines
TCP RTT and RX/TX numbers in a small tuner-shaped readout. COMM fits below
those three instruments. The lower-right plotting rail moves below the table.

The mixed curved, rounded and chamfered instrument shapes are a functional
digi-analog draft ahead of further art polish. Existing hardware data, live
theme roles, no machine/network identifiers, aliases, previews, visibility and
reduced-motion controls remain. Mecha/Cyberdeck layouts and 15/29-minute
hardware/Twitch deadlines are retained. No audio visualizer option was added.

## Previews

- [Real session log](http://127.0.0.1:8787/?panel=dashboard&message=cockpit)
- [Clearly marked local COMM demo](http://127.0.0.1:8787/?panel=dashboard&message=cockpit&preview=comm)

The demo contains three fictional events and is labeled PREVIEW. It is local
to that page, ignores real activity packets for that page, causes no takeovers,
and does not alter server history or contribution totals. Other preview types
retain their existing behavior. Refresh the actual PipeWire-captured webpage
to load the new release; native OBS browser-source controls do not apply here.

## Validation

- 113 JavaScript cases, 42 locked/offline Rust release tests, release Clippy
  with warnings denied, both rebuilt bundles/consistency and embedded release.
- Feed tests cover bounds, ordering, deduplication, anonymous gifts, Unicode,
  malformed input, snapshot restoration and inert replay. Notification tests
  confirm a repeated gift produces one log entry/alert and one contribution.
- Native 1920×1080 candidate and served COMM previews match decoded worker/
  fallback pixels exactly. Cases cover layout, theme/DPR2 cache invalidation,
  missing/offline/asleep data, aliases, hidden/covered/off-card pauses and plate
  reuse. The real initial SSE activity packet, quiet-channel state, page reload
  and served source/bundle hashes pass. Successful matrices record no page errors.
- Served mecha/Cyberdeck regressions, complete TTFX glyph rows and alert bounds
  pass. The listener remains loopback-only; the isolated test server is stopped.
- The previous [native Lagrang3](design/lagrang3-native.png) is compared with
  the [new native view](design/lagrang3-comm-native.png) in a
  [combined comparison](design/lagrang3-comm-comparison.png) and
  [focused right-side view](design/lagrang3-comm-detail.png). See [design QA](../design-qa.md).

Temporary evidence is in `/tmp/overlay-comm/`; the durable images above are
controlled previews, not recordings of real activity. Real populated Twitch
history was not generated for testing; the in-memory notification tests cover
that path. Browser fixture checks distinguish timestamps/event amounts from a
numeric audience counter. Remote CI remains unverified with its earlier
startup issue; CPU/battery savings were not measured or claimed.

Further cockpit artwork polish, the two other cockpit concepts and advanced
spam/suspicious-user/moderation presentation remain separate future batches.
