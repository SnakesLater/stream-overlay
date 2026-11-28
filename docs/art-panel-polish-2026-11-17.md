Art and panel integration, 2026-11-17

> Historical checkpoint. Later framing and custom scenery supersede parts of
> this layout; see [current-state.md](current-state.md). Measurements below
> retain the conditions of this pass.

The completed changes are on `art/panel-polish`, based on the performance
branch. Main is unchanged. The existing art, layout and quote code is included
with these refinements. Separate quote-review drafts and local browser captures
remain outside the commit. A copy of the frontend before this task is retained
in `/tmp/overlay-art-polish/before/web`.

The release overlay is running at `http://127.0.0.1:8787`. Refresh an existing
OBS browser source to load the new bundles. The 1920×1080 stage, panel pinning,
preview alerts, registered OAuth callback and loopback listener are retained.
Private Twitch settings, refresh grant and control token remain ignored and
mode 0600. No credential values were printed or added to browser assets.

Changes

- Textured aurora mountains; a full-width woodland clearing with larger native
  fox/owl/cat animations and one campfire. The repeated fire bank is removed.
- Nine Chladni plates share one expensive setup and three time phases.
- Slower maze carve, solve and hold; one continuous DNA molecule, one connected
  Hilbert path and one panoramic Mandelbrot view. Two diagonal samples per
  Mandelbrot cell keep the wide view's calculation cost down.
- Morse has large decoded lettering, a full-width tape and the two most
  recently completed words over the robot's shoulders.
- Wider Earthrise framing, extended stars and lunar foreground. The bits goal
  has feathered plate edges, a continued planetary curve and a cached dawn glow.
- Spectrum always displays the current song/artist, with paused and unavailable
  states. MPRIS uses a reused bus connection, skips polling without viewers,
  clears missing players and publishes structured metadata only on change.
- One marquee message per visit: listening, CTA, category, CTA, title, CTA.
  Long text gets enough time for a full pass. Marquee has a regular panel slot
  and is excluded from the random artwork rotation.
- The automatic strip ticker process and its DOM observer are removed. Explicit
  API effects can still create that terminal lazily. Normal panels move down
  35px, while takeovers retain their old bounds. A follow-up screenshot probe
  found 11 blank pixels below the terminal's `3` glyphs. Both layers share that
  additional 11px shift: panel content ends at y=1053, the first glyph ink is
  at y=1054 and its final ink row is y=1079, touching the viewport edge. The
  full glyph pixel count is retained.

Clean CPU samples

The user reduced OBS to the overlay only before these samples. Both backends
were release builds, on isolated loopback listeners without Twitch credentials.
Both used the same fixed `colorshift` effect and one benchmark viewer. The
frontend ran in AMD-accelerated Chromium at 1920×1080, DPR 1, with a 60 Hz cap
in the test harness only. Production retains its normal animation clock.
After 27.5s warmup, each view was sampled for 10s. Server CPU is the change in
`/proc/PID/stat`; renderer/GPU CPU is CDP process CPU time, including workers.
Values are percentages of one core.

| View | Server before → after | Renderer before → after | GPU before → after |
|---|---:|---:|---:|
| Clock | 6.1% → 5.7% | 46.3% → 40.0% | 20.8% → 16.3% |
| Spectrum | 6.1% → 5.9% | 52.2% → 36.8% | 25.5% → 20.8% |

These are single samples, not a sustained battery or OBS-renderer benchmark.
They preceded the final 11px alignment refinement.
The clock windows had no ticker frames in either version. Spectrum had 37
old ticker frames and zero new ticker frames; total media frames were 337
before and 299 after. Spectrum painted 599 versus 600 frames. Clock painted
10 versus 11 frames. Both new samples had zero automatic strip frames and no
browser errors. Earlier whole-overlay art comparisons occurred while OBS was
being edited and are not used to attribute savings. Raw clean JSON and the
test harnesses are in `/tmp/overlay-art-polish`.

Validation

17 Rust release tests and 12 Node tests passed, including metadata bounds,
clearing lost players, one message per marquee visit, idle clock updates and
spectrum track captions. The browser integration suite passed 21 checks for
authentication, grids, lazy strip effects, hidden alerts and media reconnects.
All 39 scenes passed five frame-shape/palette samples and three canvas renders
each. Extra checks confirmed Hilbert connectivity, DNA continuity, nine plates
and advancing Morse words. Nine pinned scene URLs and all four marquee variants
rendered live without errors. Worker pause/resume, full-height alert bounds and
the bottom-row pixel clearance passed. The default glyph renderer also remained
pixel-identical in 20 comparisons across DPR 1, 1.25, 1.5 and 2 before the
subsequent metadata-only worker update.

Useful previews: `?panel=art&scene=woodland-watch`,
`?panel=art&scene=earthrise`, `?panel=spectrum`, and
`?panel=marquee&message=listening` (also `category`, `title`, or `cta`).
