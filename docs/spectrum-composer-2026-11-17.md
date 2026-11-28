# Composed spectrum and adaptive text

Implementation `0d68b14` on `ui/spectrum-composer`, from clean checkpoint
`417db7b`. The previous renderer remains saved on `ui/spectrum-width-palettes`.
The user explicitly retired framed classics and approved a single renderer
with compatible choices per appearance. Art and quotation research are unchanged.

## What is composed

| Capability | Choices / fallback |
|---|---|
| Width | Thin: 91 × 17px; thick: 45 × 34px on complete TTFX cell pairs |
| Text | Auto or artist/title split preference; one line, two lines, then pages |
| Font | Thin 28px; thick 36px, with steady baselines and local outlines |
| Geometry | Rising or vertically mirrored; optional peak hold works with either |
| Frequency | Left-to-right or center-out, reusing the existing 48 bands |
| Surface | Solid or cached LED segments |
| Markers | Full caps or small pixel peak dots |
| Colors | Contrasting random live-theme pairs by default; optional constraints |

The independent axes generate compatible candidates once at module setup.
There is no hand-maintained list of named combinations. A shuffled bag covers
32 structural patterns; artist/title preference is a separate formatting
choice when metadata permits it. The chooser avoids the previous four
structural patterns when its allowed pool is large enough, and avoids an
immediate color-pair repeat when an alternative is available. Fully pinned
views can necessarily repeat. Histories are bounded and local to one browser
session; refreshing/reopening starts a new sequence. `spectrumSeed` makes an
inspection sequence reproducible.

Selection occurs on the first valid render of each visit, not on every
animation frame. A track update adapts text and resets its reading clock;
it does not reroll the composition or colors. Resizing and theme changes
adapt the current choice. Hidden/covered time preserves both the choice and
reading time. The next appearance chooses again. The regular panel, CTA,
dashboard, clock and background-gap cadence are unchanged.

Automatic text keeps one line when it fits. When necessary, it uses two rows,
preferably artist/title if those fields each fit, otherwise consecutive wrapped
lines. Only then does it create more pages. Explicit split preference keeps
artist/title rows when available and falls back truthfully when unavailable.
Every page gets at least five seconds, scaled with its text length; a long
track extends the 15-second visit for a complete reading pass. Unicode
clusters, spaces, paused status and stopped/unavailable states remain intact.

Mirrors use solid surfaces to retain a clean symmetric shape. Peak dots
require peak hold and solid bars, keeping markers distinct from LED detail.
Conflicting decoration requests relax before width/geometry. A transient
missing TTFX grid clears the bars and retains the reading duration/choice
until valid geometry returns. The safe global height remains y=845–1053.

## Options and compatibility

Use `?panel=spectrum` for the composed programme. Constrain only the fields
of interest:

- `bars=thin|thick`
- `format=auto|split`
- `layout=normal|peaks|mirror|mirror-peaks`
- `frequency=linear|center-out`
- `fill=solid|segments`
- `caps=line|dots`
- `palette=random|theme|reverse` or two exported roles such as `accent,fg`
- `spectrumSeed=4` for a repeatable sequence; `grid=1` for alignment guides

The live palette integration stays intact. Random pairs exclude duplicate/
nearby colors and colors below a 3:1 luminance ratio against the dark theme
surface. This screens decorative colors; it does not guarantee contrast
against every moving background pixel. A theme with no eligible pairs uses
its original foreground/accent pair. Lettering retains `--fg-light`.
A theme update reuses a still-eligible pair or chooses a compatible replacement.
See the [palette reference](spectrum-width-palettes-2026-11-17.md) for current
color-role mappings; no Aetheria values are hardcoded.

The old `variant=` bookmarks are only compatibility constraints. The original
thin/thick names map to width/layout/split preferences. `classic*` maps to
thick bars and the corresponding layout through the new renderer. The old
frame, backing tracks and separate NOW LISTENING caption implementation are
removed, including unused classic peak arrays/caption helper.

Future audio features should declare their independent values and compatibility
rules here, with content fallback and cached drawing where applicable. Other
cards can adopt the same approach in a later focused batch; their scheduling
and actual content were not rewritten in this audio pass.

## Performance evidence

The benefit is composability, consistent fallbacks and avoiding a growing
catalogue of combinations. Randomization itself is not a frame-rate
optimization. The previous implementation already cached text and selected
per visit. The new chooser also keeps selection, text layout, interpolation
maps, eligible palettes and LED texture creation out of the frame loop.

LED segments use a detached 1×12 texture and a cached CanvasPattern, with one
body fill per bar instead of a loop over segments. The texture survives track
changes when its color stays the same. At most three text page canvases are
retained; no extra visible canvas, terminal, FFT, audio connection or feed
rate was added. The panel bundle is 685,629 bytes versus 681,941 bytes before
(+3.6 KiB), reflecting extra capabilities rather than a size saving.

Matched optimized samples used the same isolated release server on loopback
8792, fixed colorshift TTFX background, “Midnight City · M83” metadata,
48 bands fixed at 0.5 at the existing approximately 47Hz feed, 1920×1080,
DPR 1, visible state and a 60Hz animation cap. Each 10-second window followed
2.5 seconds of warmup. Rendering was ANGLE/AMD Radeon (radeonsi renoir ACO),
Mesa 26.2.5. OBS was present for the matched baseline and after samples;
its activity was not controlled or measured. CPU percentages use one core
as 100%, and server CPU excludes its TTFX/audio-capture children.

| View | Server | Renderer | GPU process | Main-canvas clears |
|---|---:|---:|---:|---:|
| Initial saved thick mirror | 6.0% | 45.59% | 22.30% | 600 |
| Repeated saved thick mirror | 5.4% | 41.49% | 20.30% | 601 |
| Composed thick mirror / 36px text | 5.8% | 43.79% | 21.70% | 600 |
| Composed thick LED / peaks / center-out | 5.7% | 47.39% | 23.30% | 602 |

These samples do not demonstrate a CPU reduction. The solid mirror's result
falls between the two unchanged baseline samples. The richer LED sample
used more renderer CPU in this window. Single samples and uncontrolled OBS/
background phases cannot isolate the cause or establish statistical significance;
TTFX event counts ranged from 299 to 322 and audio events 469–470. There were
no main-canvas text measurements or browser errors. These are isolated
browser/process measurements, not whole-OBS or battery results.

## Validation

- All 66 JavaScript cases, 25 locked/offline release Rust tests, release
  Clippy with warnings denied, both bundle rebuilds/consistency and the
  rebuilt release server passed.
- Unit checks cover 100 seeded appearances, bounded non-repeat history,
  compatibility/constraint fallback, eligible colors, fixed choices across
  metadata/theme/grid changes, grapheme preservation, two-row fallback,
  exact widths/fonts, symmetry, stripe caching and peak reset/dot bounds.
- Candidate and native browser checks passed random/constrained views, larger text,
  two-line fallback, safe bounds, transparent silence, old bookmarks,
  theme updates, Unicode/emoji, DPR 1/2 and a no-worker browser. Controlled
  time confirmed reduced-motion sleep, text pages, hidden/alert preservation,
  unrelated Twitch metadata and stopped-track cleanup.

- Native live checks passed all the above views, complete TTFX rows
  (17,805 sampled ink pixels at y=819–844 and 1054–1079), five old art
  pins/aliases, scenic worker/fallback pixel parity, hidden/reduced-motion
  fallback, DPR 2 and y=816 alert bounds. Served HTML and both bundle hashes
  match the checkout; all 11 Twitch EventSub subscriptions reconnected.
- Before restart, goals were privately saved/rechecked: revision 0, bits 0,
  gifts 0. Listener/callback contracts and ignored 0600 server-only secret
  files remain. The isolated benchmark listener was stopped.
- All 74 local documentation links pass across 28 Markdown files. Pending
  brief sections 4 onward and deployed quotation content are retained verbatim.
Screenshots and JSON results are in `/tmp/overlay-spectrum-composer/`.
Remote CI remains unverified. No new sound was added.

## Previews

- [Composed audio card](http://127.0.0.1:8787/?panel=spectrum&sound=off)
- [Thick cards with adaptive text](http://127.0.0.1:8787/?panel=spectrum&bars=thick&sound=off)
- [Thick mirrored peaks / dots](http://127.0.0.1:8787/?panel=spectrum&bars=thick&layout=mirror-peaks&caps=dots&sound=off)
- [Thick LED / center-out](http://127.0.0.1:8787/?panel=spectrum&bars=thick&fill=segments&frequency=center-out&sound=off)
- [Repeatable choices](http://127.0.0.1:8787/?panel=spectrum&spectrumSeed=4&sound=off)

Next backlog batch remains section 5: genuine system-monitor gauges. The
complete Lava Lounge dialogue and all other pending landscapes remain in
[the brief](art-polish-next.md).
