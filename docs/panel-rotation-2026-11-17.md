# Rotation cadence and background turns

Implemented sections 1–2 of [the complete brief](art-polish-next.md) on
`ui/panel-rotation-gaps`, branched from the clean `fe833be` checkpoint.
Implementation commits: `8b45f48`, `1b2356d` and `274e552`. Main and quotation research
were not changed. Sections 3–11 remain pending; the starter prompt now selects
the transparent letter-bar spectrum.

## Shipped behavior

- CTAs appear independently at the first panel boundary after 20 visible,
  uncovered minutes. Each visit advances once through the three existing
  CTAs. Audio, track metadata and ordinary artwork cannot reset the deadline.
  Hiding and takeovers pause it; delayed visits never produce a catch-up burst.
  An intervening CTA returns any unseen prewarmed artwork to the art bag.
- The dashboard retains its opening visit and 30-minute return interval.
  Each visit selects one variant: summary, category NOW SHOWING sign, wide
  title/status layout, then stream-title NOW SHOWING sign. Both requested
  featuring/starring messages are retained exactly. Missing/stale fields get
  an unavailable label. Long signs have time for a full pass.
- The regular spectrum/quote/art/alternating-goal rotation ends with a full
  15-second clear turn. A 320ms stepped row erase, horizontal wipe or center
  shutter precedes it, with a matching short entry afterward. Reduced motion
  clears/restores instantly. The main panel is cleared/hidden, the art canvas
  and worker are removed, fallback rendering stops and goal videos pause.
  Chat and the background media connection continue. Alerts and goal payoffs
  interrupt immediately and preserve the remaining clear time.
- ASCII fallback art now explicitly pauses for OBS visibility and takeovers,
  retaining the same seeded simulation and elapsed scene time when resumed.
  Scenic worker/fallback rendering and the existing 12fps art clock remain.

Intervals are editable in `web/panel-cadence.js` (CTA 20, dashboard 30, clock
45 minutes). They are minimum visible-time intervals: CTA visits wait for a
panel boundary, and dashboard/clock retain their rotation-boundary selection.
The 15-second clear interval begins after the exit has fully finished.

## Validation

- `npm test`: 49 cases passed. Controlled-time coverage includes CTA fairness,
  dashboard selection, hidden/covered deadlines, no catch-up, a full clear
  interval in each regular rotation, no panel work on incoming updates,
  alert/goal-payoff interruption, exit restoration, pins, instant reduced
  motion, preserving prewarmed art across CTAs and fallback pause/resume without
  rerolling.
- Both JavaScript bundles rebuilt; `npm run check:bundles` passed.
- All 60 local documentation links passed across 24 Markdown files. Pending
  brief sections 3–11 were compared with `fe833be` and remain verbatim.
- `cargo build --release --locked --offline`, 25 tests with
  `cargo test --release --locked --offline`, and
  `cargo clippy --release --locked --offline --all-targets -- -D warnings`
  passed. The loopback WebSocket test needed the network-enabled test run.
- Browser checks at 1920×1080 covered four dashboard variants, CTA, all legacy
  marquee URLs and all seven muted local alert previews over the clear pin.
  Worker and fallback paths both stopped panel work during an automatic gap,
  retained chat/background frames and resumed the remaining gap after alerts.
  Worker and ASCII fallback CTAs paused for OBS visibility, takeovers and
  reduced motion. No uncaught browser errors occurred.
- Scenic worker/fallback pixels matched. DPR 2 retained 3708×412 backing
  pixels in the same 1854×206 art bounds. Tokyo, Snow Train, Earthrise and both
  old volcano/prism aliases retained their pinned bounds. The normal canvas
  stayed y=833; art stayed (33,846), 1854×206; takeover canvas stayed y=816.
- The two complete TTFX glyph rows matched the prior pixel reference:
  y=819–844 and y=1054–1079, each with 17,805 sampled ink pixels. Frame and
  background layout were not changed.

Temporary screenshots and machine-readable browser/CPU results are under
`/tmp/overlay-rotation/`. The browser harness routes candidate assets before
deployment; Chromium's local-network check was disabled only in that
disposable route-mocking browser so real loopback media could be tested.
The live browser check uses ordinary server responses.

## Optimized 10-second samples

These are configuration-matched samples, not whole-OBS measurements. Each
sample used the same optimized server on isolated loopback 8792, a 1920×1080
headed Chromium viewport at DPR 1, a 60Hz browser animation cap, the same
seeded artwork, fixed browser track/stream/goal fixtures and 48 bands fixed at
0.5 at the existing approximately 47Hz delivery cadence. The server background
was fixed to `colorshift`; no Twitch files were copied into the isolated
runtime. Both runs used hardware ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa
26.2.5. No local OBS process was detected. Each measured window followed a
2.5-second warmup.

The after samples used `1b2356d`; the final follow-up only preserves unseen
prewarmed art before a CTA, a path absent from these pinned samples.

CPU percentages below are process CPU seconds divided by elapsed seconds,
where 100% means one CPU core. Renderer totals exclude the GPU process.

| Pinned view | Server before → after | Renderer before → after | Panel clears before / after |
|---|---:|---:|---:|
| Dashboard summary | 6.0% → 6.2% | 31.2% → 41.1% | 0 / 0 |
| CTA marquee | 6.2% → 6.2% | 33.7% → 39.4% | 0 / 0 |
| Category sign, using its old URL | 6.4% → 6.1% | 46.8% → 37.1% | 0 / 0 |
| Seeded artwork | 6.2% → 6.3% | 55.8% → 59.1% | 0 / 0 |

The new background-only pin sampled 6.1% server, 31.6% renderer and zero panel
clears; the hidden source sampled 0.4% server, 1.3% renderer and no media
frames/audio. Clear panels still leave the background running, so renderer
CPU is not expected to be zero. GPU-process samples ranged from 13.8–20.1%
before and 14.4–19.8% after for the visible views (0.8% hidden).

TTFX and chat-header phases were not replayed identically: total received
TTFX events included 439 before versus 299 after in the category sample, and
299 versus 307 in the artwork sample. Other paired samples received 299
events; audio counts were 468–470 per window. These short renderer samples
show variance and do not establish an efficiency gain or regression. The
direct behavioral evidence is that the clear interval performs no panel
painting or artwork work. No battery-watt or battery-life measurements were
made. The earlier live-server baseline used rotating TTFX effects and is not
combined with this fixed-background comparison.

## Live refresh and previews

The release server was refreshed only after privately saving and rechecking
the live snapshot: revision 0, bits 0, gifts 0. The refresh retained existing
public TTFX/listener overrides and 0600 private configuration/grant/control
files. No server code, OAuth callback, listener policy or secret handling was
changed. Goal totals remain in memory for one server launch.

The refreshed live HTML and both JavaScript bundle hashes matched the checkout.
Live geometry/glyph, alias, worker/fallback and DPR 2 checks passed without
browser errors; all 11 Twitch EventSub subscriptions reconnected.

- [Regular rotation](http://127.0.0.1:8787/?sound=off)
- [Background only](http://127.0.0.1:8787/?panel=background&sound=off)
- [Category NOW SHOWING](http://127.0.0.1:8787/?panel=dashboard&message=category&sound=off)
- [Title NOW SHOWING](http://127.0.0.1:8787/?panel=dashboard&message=title&sound=off)
- [CTA](http://127.0.0.1:8787/?panel=marquee&message=cta&sound=off)
- [Muted alert over the clear view](http://127.0.0.1:8787/?panel=background&preview=follow&sound=off)

No new sound was introduced. Alert sound still needs a real OBS check, and
the documented remote CI startup failure remains separate from local results.
