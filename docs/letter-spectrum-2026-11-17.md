# Letter-bar spectrum and saved variants

Section 3 of [the complete brief](art-polish-next.md) ships on
`ui/letter-bar-spectrum`, created from the clean `18ab4a9` checkpoint.
Implementation: `f876104`. The approved art remains saved on
`art/small-scene-polish`; all three prior spectrum styles remain selectable
classic variants. No artwork source or quotation research was changed.

## Layout and reading

The normal spectrum has no frame, opaque backing, unlit full-height tracks or
separate NOW LISTENING caption. Bars and letters float over the live TTFX
background within y=845–1053, between the complete neighboring glyph rows.

Native geometry was measured before implementation at 1920×1080:

| Geometry | DPR 1 | DPR 2 |
|---|---:|---:|
| Background screen left | −38px | −38px |
| Screen width / columns | 1995px / 95 | 1995px / 95 |
| Column pitch | 21px | 21px |
| Complete visible columns | 91 | 91 |

The visible cells start at x=4 and finish at x=1915. Bars are inset two pixels
inside each cell; their centers and letter centers coincide with the native
TTFX column centers. The client measures the actual screen after terminal
creation and viewport resizing, including stage scaling. There is no guessed
panel-frame offset or per-frame DOM measurement. `grid=1` enables inspection
guides; a captured reference places them between complete resting `3` rows.

Each bar column contains one grapheme. Spaces retain their columns, accents
and joined emoji stay intact, and long unbroken strings split only between
graphemes. Artist/title text can use one or two fixed baselines. A local dark
outline provides contrast; it does not add a text panel or blur surface.
Lettering remains visible through silence even when moving bars disappear.

Long metadata pages at word boundaries. Page holds are at least five seconds,
increasing with the amount of text; the visit lasts at least 15 seconds and
extends when needed for a complete reading cycle. Track title/artist/status
changes restart that reading clock. Hidden/alert time pauses it; unrelated
Twitch stream-info updates do not reset it. Reduced motion suppresses bar
animation, with instant text page changes at reading deadlines. The classics
also stop their caption animation under reduced motion.

Paused status is part of the lettering. Stopped players say “Nothing playing”;
unavailable or missing metadata says “Track info unavailable,” retaining a
paused indication when appropriate. Stale titles do not survive stopped or
unavailable states.

## Variants and rendering

Automatic visits cycle `letters`, `split`, `mirror` and `peaks`; the choice
stays fixed for that visit. The saved `classic`, `classic-mirror` and
`classic-peaks` preserve the prior framed 48-bar layouts and captions and
are available through explicit pins. Classic styles do not return to the
automatic programme.

The existing 48 audio bands are interpolated locally onto the measured
columns. No FFT, connection or server-feed rate was added. Letter images are
baked only when their content/layout/theme changes or a new page is needed.
At most three detached page canvases are retained; none is added to the DOM.
The spectrum uses its existing main canvas in both ordinary and no-worker
browsers. Art's worker/fallback paths stay separate and unchanged.

## Verification and live refresh

- 61 JavaScript tests, generated-bundle consistency, release build, 25 locked
  offline Rust tests and release Clippy with warnings denied passed.
- Browser checks passed for all seven variants, silence legibility, fully
  transparent unused regions, no ink outside the safe height, Unicode/emoji,
  DPR 1/2 and a no-worker browser. No additional spectrum canvas was attached.
- Controlled-time browser checks confirmed word paging, reduced-motion sleep,
  hidden/alert reading-time preservation, stopped-track cleanup and no reset
  from Twitch metadata. Unit checks also cover peak deadlines across visits.
- Both complete TTFX rows retained their reference pixels: y=819–844 and
  y=1054–1079, 17,805 sampled ink pixels each. Old art aliases, scenic
  worker/fallback pixel matching, DPR 2 art bounds and y=816 takeovers passed.
- The refreshed release serves matching HTML and both bundle hashes. All 11
  EventSub subscriptions reconnected. Before restarting, the live goal
  snapshot was privately saved/rechecked: revision 0, bits 0, gifts 0.
  Loopback, the exact OAuth callback and 0600 server-only secret files remain.
- All 66 local documentation links passed across 26 Markdown files. Remaining
  brief sections, including both exact Lava Lounge reactions, were checked
  against `18ab4a9` and retained verbatim.

Temporary screenshots and machine-readable checks are in
`/tmp/overlay-spectrum/`. Candidate route-mocking browsers disable Chromium's
local-network check only inside those disposable test browsers. Final live
checks use ordinary server responses. Remote CI remains unverified, and
this batch introduces no new sound or OBS sound claim.

## Optimized 10-second samples

Configuration-matched samples used one isolated optimized server on loopback
8792, fixed `colorshift` background, fixed “Midnight City · M83” metadata,
48 browser audio bands fixed at 0.5 at the existing approximately 47Hz feed,
1920×1080, DPR 1 and a 60Hz browser animation cap. Hardware rendering was
ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa 26.2.5. No local OBS process was
detected. Each window followed 2.5 seconds of warmup. CPU percentages use
100% for one core; the GPU process is separate from renderer CPU.
Server numbers cover the Rust process, excluding its TTFX/audio-capture children.

| View | Server | Renderer | GPU process | Main-canvas clears |
|---|---:|---:|---:|---:|
| Prior default | 2.5% | 20.6% | 10.0% | 601 |
| New default letters | 2.4% | 19.7% | 10.0% | 601 |
| Split artist/title | 2.6% | 16.8% | 9.1% | 547 |
| Saved classic control | 2.5% | 16.9% | 8.7% | 533 |
| Floating peak hold | 2.5% | 16.0% | 8.6% | 537 |

The directly paired defaults had the same measured drawing count and similar
CPU in this sample. The other runs drew fewer frames despite the same cap;
their lower CPU must not be interpreted as an efficiency gain. Background and
chat-header phases were not replayed identically. Samples received 299–300
TTFX and 469–470 audio events and performed no main-canvas text measurements.
No whole-OBS or battery-watt/life conclusion follows from these samples.

## Preview URLs

- [Default letters](http://127.0.0.1:8787/?panel=spectrum&variant=letters&sound=off)
- [Split artist/title](http://127.0.0.1:8787/?panel=spectrum&variant=split&sound=off)
- [Mirrored bars](http://127.0.0.1:8787/?panel=spectrum&variant=mirror&sound=off)
- [Peak hold](http://127.0.0.1:8787/?panel=spectrum&variant=peaks&sound=off)
- [Alignment guides](http://127.0.0.1:8787/?panel=spectrum&variant=letters&grid=1&sound=off)
- [Saved classic](http://127.0.0.1:8787/?panel=spectrum&variant=classic&sound=off)
- [Saved classic mirror](http://127.0.0.1:8787/?panel=spectrum&variant=classic-mirror&sound=off)
- [Saved classic peaks](http://127.0.0.1:8787/?panel=spectrum&variant=classic-peaks&sound=off)

Next: real system gauges (section 5). The brief still retains the complete
Lava Lounge reactions, detailed Fjord, Tokyo cross street and six other
landscape directions.
