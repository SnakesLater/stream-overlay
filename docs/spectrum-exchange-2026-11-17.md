# Reversible artist/title exchange

Implementation `b81f1d7` on `ui/spectrum-text-exchange`, from clean checkpoint
`de5b81a`. The static text matrix remains saved on `ui/spectrum-text-layouts`.
This is a capability in the existing spectrum chooser, not another named
bar-style combination. Art and quotation content are unchanged.

## Visible behavior

1. The artist rests at the bottom-left.
2. Artist text slides off left while title text enters from the right.
3. The complete title rests aligned to the bottom-right.
4. The title slides back off right. When its visible character-slot count
   reaches the artist's length, the artist starts re-entering from the left.
5. The artist returns to its original resting position and remains visible
   before the ordinary visit ends.

Counts use Unicode graphemes and include internal spaces, not UTF-16 code
units. A joined emoji occupies one slot. If the title is shorter than the
artist, its visible count is already below the threshold at reversal, so the
artist begins returning immediately. The fields never overlap during either
transition. All movement snaps to complete bar columns and clips to the same
safe bottom row: global y=845–1053 remains unchanged. Text keeps the selected
single theme color and black outline throughout the exchange.

Proposed timing defaults, centralized in `web/spectrum-exchange.js`: at least
five seconds of readable rest for each field, 12 column steps per second,
and two seconds showing the returned artist. Longer fields receive longer
reading holds. An ordinary visit lasts long enough to complete that sequence;
the other panel/CTA/dashboard/clock scheduling is unchanged. Pinned views
continue through successive appearances using the same chooser constraints.

## Compatibility and fallbacks

- `textMotion=exchange` pins this behavior. It also works when both short
  fields could otherwise share a line, making the option easy to inspect.
- Without a pin, the chooser can select it for playing metadata whose fields
  fit individually but overflow the combined one-line presentation.
- Each field must fit the available bar count to rest fully in view. An
  individually over-wide title/artist uses the approved static two-row,
  word-boundary paging. Missing and paused metadata stay truthful and static.
- Reduced motion shows both fields on two static rows, artist left and title
  right, with the ordinary static dwell. There is no sliding in that mode.
- Hidden and alert time preserve the phase through the existing visible-time
  clock. Track changes reset the text reading/exchange clock while retaining
  the chosen composition and text color. Theme changes recolor cached fields.
- `textMotion=static` excludes the exchange. Existing placement and format
  pins remain available; exchange itself deliberately uses the bottom row.

The renderer caches two monochrome field images and clips their translated
positions on its existing canvas. A reduced-motion fallback can use one more
cached page, retaining the three-image cache bound. No extra DOM canvas,
terminal, worker, animation timer, FFT, connection or audio-feed rate was added.
Position/count arithmetic runs on the existing spectrum drawing clock; font
rasterization, measurement and layout do not run per frame.

## Validation

- 76 JavaScript cases, 25 locked/offline release Rust tests, release Clippy
  with warnings denied, both bundle rebuilds/consistency and the embedded
  release build passed.
- Pure timing tests cover both rests, the exact equal-count return gate,
  spaces/joined emoji, shorter/equal/longer artist names, disjoint positions,
  and the visible completed-return hold. Renderer tests cover cache reuse,
  bottom-row clipping, over-wide/paused/missing fallback and reduced motion.
- A controlled scheduler test verifies that the return is not truncated at
  15 seconds, while the reduced-motion version retains the normal dwell.
- Candidate browser checks passed artist-left/title-right anchors, both
  clipped directions, the exact return threshold, a complete return, thin
  and thick bars, DPR 1/2 and no-worker rendering. Hidden/alert interruptions
  retained the phase; the reduced fallback slept between content updates.
  Individually over-wide metadata retained static two-row paging.

- Native served checks passed the full exchange sequence, hidden/alert and
  reduced-motion handling, thin/thick, DPR 1/2 and no-worker paths. The existing
  static placement/color matrix also passed, including live recoloring and
  monochrome emoji. Golden rows retained 17,805 sampled ink pixels each at
  y=819–844 and 1054–1079. Five art aliases/pins, scenic worker/fallback pixel
  parity, visibility, DPR 2 and y=816 alerts passed.
- HTML and both bundle hashes match the checkout. All 11 Twitch EventSub
  subscriptions reconnected. Goals were saved/rechecked at revision 0, bits 0,
  gifts 0 before restart. Loopback/callback contracts and ignored 0600
  server-only private files remain; the isolated measurement server was stopped.
- All 82 local documentation links pass across 30 Markdown files. Pending
  brief sections 4 onward and deployed quotation content remain verbatim. Screenshots and JSON results are in
`/tmp/overlay-spectrum-exchange/`. No new sound was added; remote CI remains
unverified.

## Optimized samples

Same isolated release server on loopback 8792, colorshift background,
“Midnight City · M83”, 48 bands fixed at 0.5 at approximately 47Hz, 1920×1080,
DPR 1, visible state, rising thick bars with solid fill and a 60Hz animation
cap. Each ten-second sample followed 2.5 seconds of warmup. Hardware rendering
was ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa 26.2.5. OBS was running, with
its activity and other load uncontrolled. CPU percentages use one core as
100%; server CPU excludes the TTFX/audio-capture children.

| View | Server | Renderer | GPU process | Main clears |
|---|---:|---:|---:|---:|
| Prior static text | 3.5% | 19.8% | 10.1% | 513 |
| New exchange option | 3.4% | 26.6% | 13.5% | 601 |
| New build, static control | 3.5% | 26.8% | 13.7% | 600 |

The prior run drew fewer frames despite the same cap, so its lower CPU cannot
isolate a rendering-code effect. Exchange and same-build static control had
similar CPU with essentially matched drawing counts in these single samples;
this does not establish a statistically significant cost difference or an
efficiency gain. Samples received 300 TTFX and 468–469 audio events and reported
zero main-canvas text measurements or browser errors. These are isolated
process/browser samples, not whole-OBS or battery measurements.

## Previews

- [Thick artist/title exchange](http://127.0.0.1:8787/?panel=spectrum&bars=thick&textMotion=exchange&sound=off)
- [Thin artist/title exchange](http://127.0.0.1:8787/?panel=spectrum&bars=thin&textMotion=exchange&sound=off)
- [Mirrored bars with exchange](http://127.0.0.1:8787/?panel=spectrum&bars=thick&layout=mirror&textMotion=exchange&sound=off)
- [Static text programme](http://127.0.0.1:8787/?panel=spectrum&textMotion=static&sound=off)

Next backlog batch remains real system-monitor gauges, section 5 of
[the full brief](art-polish-next.md). The pending landscapes and both exact
Lava Lounge reactions remain preserved.
