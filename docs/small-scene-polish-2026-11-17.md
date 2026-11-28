# Small scene polish and camera cleanup

This batch follows the easier-to-harder backlog order on
`art/small-scene-polish`, branched from the clean `eff5732` rotation checkpoint.
It completes Woodland, the small maze, terminal aurora and color TVs, plus the
user's later request to remove the remaining floating camera outline.
The complete [brief](art-polish-next.md) retains the harder work and both exact
Lava Lounge reactions.

## Shipped changes

- Woodland's cat moves to the left hollow and its fox to the right. Their
  shadows and ground contacts follow their new positions. Trimming only
  sprite-row padding retains moss around silhouettes while keeping branches
  out of faces. The owl, integrated campfire and creature animations remain.
- The maze shrinks from 84×12 to 28×3 cells. A complete seeded puzzle waits
  eight seconds, then traces one cell per 0.32 seconds. START and EXIT are
  explicit. The 40-second art visit guarantees at least four seconds showing
  the complete solution, even for the longest route. Maze/path geometry is
  cached. A numeric scene dwell permits this longer visit without extending
  other art or consuming time during hidden/alert interruptions.
- The monochrome aurora adds crest snow, a thin icy shore and four rows of
  water reflecting its existing curtain field. The textured mountains,
  spruce, stars, palette and 12fps shared clock remain. Detailed Aurora Fjord
  is still pending.
- The 1360×784 camera/display-capture region at (32,32) has no border.
- A local TV wall replaces the palette-discarding monochrome bank. Nine
  sets mix wooden, portable and studio cabinets with color bars, a moonlit
  landscape, a ringed planet and a signal ident. Seeded choices remain fixed
  during each appearance. Cabinets and final pictures are cached; snow and
  rolling tuning phases are staggered on the shared clock. Static uses the
  original softer analog distribution rather than uniform bright blocks.
  `tv-static` remains valid and `tv-wall` is an additional pin alias.

## Verification

- 54 JavaScript tests passed, including maze connectivity/unique-route checks
  over 100 seeds, quiet thinking/discrete trace/completion timing, longer art
  dwell with an alert interruption, and TV palette/seed/alias coverage.
- Both bundles rebuilt; bundle consistency and whitespace checks passed.
- Release build, 25 locked/offline Rust tests and release Clippy with warnings
  denied passed. Rust server behavior and quotation research were unchanged.
- Pinned views were inspected at 1920×1080 in worker and ASCII fallback paths.
  Maze thinking, partial solution and full solution were captured separately.
  Hidden fallback and reduced-motion resume stayed still; DPR 2 retained the
  same art rectangle. No new timers, FFT, audio connection or sound were added.
- The camera's computed border width is zero, and its outer placement and
  dimensions remain fixed. The art rectangle stays (33,846), 1854×206.
- Live HTML and both embedded bundle hashes match the checkout. The upper
  and lower TTFX rows retain all 17,805 sampled ink pixels each, at y=819–844
  and y=1054–1079. Alert canvas y=816, old landscape aliases, scenic pixel
  parity and DPR 2 checks passed. All six sampled TV test-card colors were
  present in both worker and fallback screenshots, with over 700 exact-color
  pixels per color in each path.
- The live refresh privately saved/rechecked zero goal totals (revision 0,
  bits 0, gifts 0), retained 0600 secret files and reconnected all 11 Twitch
  subscriptions. The listener remains loopback and the OAuth callback is
  unchanged. The temporary measurement server was stopped after testing.
- All 63 local documentation links pass across 25 Markdown files. Every
  remaining brief requirement, including both Lava Lounge reactions and the
  six landscape directions, was compared with `eff5732` and kept verbatim.

Screenshots, per-phase views and browser checks are saved in
`/tmp/overlay-small-scenes/`. The candidate route-mocking harness disables
Chromium's local-network checks only in its disposable test browser; the live
overlay keeps its normal loopback/Origin controls. ASCII worker and fallback
use different glyph atlases/fonts, so exact pixel parity is not claimed for
their text glyphs.

## Optimized samples

Configuration-matched 10-second windows used one isolated release server on
loopback 8792 with a fixed `colorshift` background, seeded scene 0, a 1920×1080
headed Chromium viewport at DPR 1, the same fixed browser metadata/goals/audio
fixtures, a 60Hz browser animation cap and approximately 47 audio deliveries
per second. Hardware rendering was ANGLE/AMD Radeon (radeonsi renoir ACO),
Mesa 26.2.5. Each window followed 2.5 seconds of warmup. No local OBS process
was detected. Values are process CPU percentages, where 100% is one core;
renderer values exclude the separate GPU process.

| View | Server before → after | Renderer before → after | GPU process before → after |
|---|---:|---:|---:|
| Woodland | 5.5% → 6.0% | 44.5% → 48.4% | 18.4% → 20.7% |
| Maze | 6.1% → 6.0% | 45.1% → 40.5% | 20.5% → 16.2% |
| Terminal aurora | 6.0% → 6.0% | 46.9% → 40.2% | 21.5% → 18.7% |
| Color TVs, final softer static | 6.9% → 6.8% | 63.5% → 69.8% | 31.1% → 34.4% |

The final TV pair was repeated after an initial comparison showed unusually
large variation (38.9% before versus 74.7% with the first bright-static
implementation). Its final pair received 240/239 TTFX events and 468/469 audio
events. The other scene windows received 298–307 TTFX and 468–470 audio events.

A supplemental TV-only comparison suppressed TTFX painting in both browsers
while still receiving its raw media. It measured 32.3% → 34.0% renderer,
15.2% → 16.7% GPU process and 5.5% → 5.6% server. This isolates the colored
TV rendering more closely but is a different condition from the full-view
table. The TV color/cabinet feature has a small measured cost in that sample.
No broad efficiency, whole-OBS or battery-life claim follows from these short
samples. Background and chat-header phases were not replayed identically.
Zero main-panel clears in worker art do not mean the worker is frozen.

Raw results are in `/tmp/overlay-rotation/small-scenes-before.json`,
`small-scenes-after.json`, `small-tv-before-paired.json` and
`small-tv-after-paired.json`; the supplemental pair is under
`/tmp/overlay-small-scenes/tv-isolated-*.json`.

## Remaining work

The next focused batch is the transparent letter-bar spectrum, including an
explanation/preview of its actual TTFX-grid alignment, quiet-audio readability
and long-title paging. Real system gauges, detailed Aurora Fjord, the Lava
Lounge setting/dialogue/reactions, Tokyo's rental/skate-shop cross street and
all six other custom landscape extensions remain pending.

The remote CI startup issue remains unverified. Alert sound still needs an
actual OBS check; this batch introduces no new sound.

Preview [Woodland](http://127.0.0.1:8787/?panel=art&scene=woodland-watch&sound=off),
[maze](http://127.0.0.1:8787/?panel=art&scene=maze&artSeed=0&sound=off),
[terminal aurora](http://127.0.0.1:8787/?panel=art&scene=aurora&sound=off),
[color TVs](http://127.0.0.1:8787/?panel=art&scene=tv-wall&artSeed=0&sound=off),
or the [unframed background](http://127.0.0.1:8787/?panel=background&sound=off).
