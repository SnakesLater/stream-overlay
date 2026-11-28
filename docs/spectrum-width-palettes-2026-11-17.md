# Spectrum widths and live-theme pairs

Follow-up to the [letter-bar spectrum](letter-spectrum-2026-11-17.md), on
`ui/spectrum-width-palettes` from clean checkpoint `e2c3776`.
Implementation: `1fe978d`. The previous branch and all thin/classic URL variants are preserved. No art
source, quotation research, server protocol or audio-capture code changed.

## Widths and mirrors

| Treatment | Thin pin | Thick pin |
|---|---|---|
| One-line letters | `letters` | `thick` |
| Artist/title rows | `split` | `thick-split` |
| Vertical mirror | `mirror` | `thick-mirror` |
| Peak hold / split text | `peaks` | `thick-peaks` |

All eight floating treatments cycle per visit. Three explicit `classic*`
pins retain the saved framed styles. At the native 21px TTFX pitch, thin bars
are 17px wide on 91 complete cells; thick bars are exactly 34px wide on 45
complete pairs, at 42px pitch with 4px side insets. The last unmatched cell
stays clear. Bars never overlap. One grapheme remains centered on each bar;
wide variants page using their 45-column capacity.

Both mirrors share the same vertical center and the same y=845–1053 safe
height. Bars, peak caps and alignment guides stay within that height. No
frame, backing, full-height unlit tracks, extra terminal or attached canvas
was added. Text still survives silence. Hidden/takeover time pauses reading,
and reduced motion shows only the cached text with infrequent instant pages.

## Live colors and optional mixing

The user clarified that the existing theme integration is preferred because
Hyprchroma matches applications to the current theme. Default bars keep
`--fg`, caps keep `--accent`, lettering keeps `--fg-light`. There are no new
hardcoded Aetheria swatches. Saved classic styles keep their original colors.

- `palette=theme` (default): existing foreground/accent pair.
- `palette=reverse`: accent bars and foreground caps, currently red/teal.
- `palette=random`: a stable pair per visit from the live theme roles/ANSI
  palette. Duplicate/nearby colors and colors below a 3:1 luminance ratio
  against the theme's dark surface are excluded. This is a decorative-color
  screen, not a readability guarantee over every moving background pixel.
  If a theme has no eligible pair, use its original foreground/accent pair.
- `palette=accent,fg` or another two role names: explicit bar/cap selection.
  Invalid requests fall back to the default. Names: `fg`, `accent`, `red`,
  `green`, `yellow`, `blue`, `magenta`, `cyan`, `orange`, `ansi-0`…`ansi-15`.

Random choices stay fixed across animation frames and track changes, then
resolve again on a new visit or live theme update. Selection/layout happens
outside the per-frame drawing path. The existing 48-band feed is interpolated
onto either width, with no additional FFT, connection or feed rate.

Current installed palette snapshot (role names may map to different hues in
other themes):

| Visible color | Hex | Explicit selector |
|---|---|---|
| Teal foreground | `#14B9B5` | `fg` |
| Red accent | `#BE3F50` | `accent` |
| Deep violet background | `#0E091D` | surface only |
| Violet | `#9147A8` | `magenta` / `ansi-5` |
| Orange | `#FF7F41` | `cyan` / `ansi-6` |
| Lime | `#C8E967` | `red` / `ansi-1` |
| Mint | `#7CD699` | `yellow` / `ansi-3` |
| Sky blue | `#04C5F0` | `ansi-12` |
| Peach | `#FFBE74` | `ansi-14` |

ANSI names describe roles, not guaranteed hues: for example, this theme's
`red` role is lime. Use `accent` for its main red rather than changing the
shared theme mapping used by the rest of the overlay.

## Validation

- All 64 JavaScript cases, bundle consistency, 25 locked/offline release Rust
  tests, release Clippy with warnings denied and the rebuilt release passed.
- Native 1920×1080 browser checks passed for all eight floating/three classic
  variants, exact widths, mirror bounds, silence transparency and lettering.
  Unicode/emoji, DPR 1/2, no-worker and live theme recoloring passed.
- Controlled-time browser checks passed long word pages, reduced-motion sleep,
  hidden/alert reading-time preservation, stopped-track cleanup and unrelated
  Twitch metadata. A fixture was adjusted away from a five-second page
  boundary for the new 45-column layout. One disposable candidate Chromium
  process closed unexpectedly; the fresh controlled-time run passed.
- Native golden glyphs retained all 17,805 sampled ink pixels in each row:
  y=819–844 and 1054–1079. Five old art pins/aliases, scenic worker/fallback
  pixel parity, visibility, DPR 2 and the y=816 alert bounds passed.
- Live HTML and both bundle hashes match the checkout. All 11 EventSub
  subscriptions reconnected. The private pre-restart goal snapshot was
  revision 0, bits 0, gifts 0. Loopback, the exact OAuth callback and ignored
  0600 server-only secrets remain intact. The isolated test listener was stopped.
- All 69 local documentation links pass across 27 Markdown files.
- The untouched remainder of the brief (section 4 onward) was compared with
  `e2c3776` and retained verbatim, including the pending exact dialogue.

Screenshots, browser results and sample JSON are in
`/tmp/overlay-spectrum-width/`. Candidate route-mocking browsers disable
Chromium's local-network check only for disposable candidate tests. Final
live checks use ordinary responses and default local-network behavior.
Remote CI remains unverified; there is no new sound or OBS sound claim.

## Optimized 10-second samples

One isolated release server, loopback 8792, fixed `colorshift` background,
“Midnight City · M83”, 48 fixed 0.5 bands at the existing approximately 47Hz
feed, 1920×1080, DPR 1 and a 60Hz animation cap. Each run had 2.5 seconds of
warmup. Hardware rendering: ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa
26.2.5. OBS presence was not recorded during the sample windows; an OBS process
was running when checked afterwards. CPU percentages use one core as 100%; server excludes the TTFX/audio-capture children. GPU-process CPU is
separate from renderer CPU.

| View | Server | Renderer | GPU process | Main-canvas clears |
|---|---:|---:|---:|---:|
| Initial saved thin sample | 6.0% | 36.89% | 19.30% | 516 |
| Repeated saved thin baseline | 6.0% | 45.70% | 22.50% | 601 |
| Updated thin default | 5.9% | 35.10% | 17.90% | 497 |
| Double-width | 6.0% | 34.69% | 17.90% | 493 |
| Double-width mirror / random pair | 5.9% | 34.80% | 18.60% | 494 |

Configurations matched, but achieved paint counts varied despite the same
cap; the lower CPU values cannot establish an efficiency gain. Background
and chat-header phases were not replayed identically, and these samples
also demonstrate run-to-run variability in the unchanged baseline. They
received 298–307 TTFX and 468–470 audio events per measured window, performed
no main-canvas text measurements and reported no browser errors. These are
isolated browser samples, not whole-OBS or battery measurements.

## Previews

- [Thin mirror](http://127.0.0.1:8787/?panel=spectrum&variant=mirror&sound=off)
- [Thick bars](http://127.0.0.1:8787/?panel=spectrum&variant=thick&sound=off)
- [Thick split](http://127.0.0.1:8787/?panel=spectrum&variant=thick-split&sound=off)
- [Thick mirror, red accent bars](http://127.0.0.1:8787/?panel=spectrum&variant=thick-mirror&palette=reverse&sound=off)
- [Thick peak hold](http://127.0.0.1:8787/?panel=spectrum&variant=thick-peaks&sound=off)
- [Random live-theme pair](http://127.0.0.1:8787/?panel=spectrum&variant=thick-mirror&palette=random&sound=off)
- [Sky blue / red accent](http://127.0.0.1:8787/?panel=spectrum&variant=thick&palette=ansi-12,accent&sound=off)
- [Ordinary rotation with random pairs](http://127.0.0.1:8787/?palette=random&sound=off)

Easy optional ideas, not shipped: segmented LED-style bars, a center-out
frequency arrangement using the same bands, or small contrasting peak dots.
These would remain visual treatments, with the existing motion controls.
The next planned backlog batch is still section 5, real system gauges.
