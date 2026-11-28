# Spectrum text layouts and uniform theme lettering

Implementation `23b58b7` on `ui/spectrum-text-layouts`, from clean
`ui/spectrum-composer` checkpoint `fbec2ff`. This extends the existing chooser;
there is still one transparent spectrum renderer and no new named variants.
The previous composer remains saved on its branch. Art, quotation content,
audio capture, server protocol and the other panel cadence are unchanged.

## Placement matrix

| Bars / rows | Allowed text placements |
|---|---|
| Thin, one or two | Bottom-left, bottom-right, bottom-center, middle-center, opposed title/artist |
| Thick, one | Bottom-center; mirrors also allow middle-center |
| Thick, two | All five placements |

The opposed split means title left and artist right. Thin text can share one
row when both fields fit with at least two clear column slots between them.
Otherwise the title and artist stack, with their opposite anchors retained.
Thick artist-split always uses two rows. Fields wrap at word boundaries and
retain all graphemes. A short field remains visible while its longer partner
pages. Artificial alignment spaces do not count toward reading time.

Normal one/two-line rows share the chosen anchor. Centers snap to the nearest
whole bar column, retaining one grapheme per bar; an even-length row can be
within half a bar pitch of the exact center. Thin text stays 28px and thick
text stays 36px. Vertical middle placement centers the cached row box on the
safe band; it does not follow instantaneous amplitude. Thus silence remains
readable and letters do not move with individual bars.

`format=auto` prefers one row, then two, then word-boundary pages. `single`
is an alias for that adaptive preference, not a hard limit that truncates long
video titles. `double` prefers two rows, separating artist/title when available
or balancing a title at a word break. It gracefully uses one row for a short
single word or unavailable metadata. The old `split` alias maps to `double`.
Two-row pages keep their full box on the final page, with an empty remaining
row if necessary, so the anchor does not jump to a one-row layout.

A requested thick single-line left/right/normal-middle anchor falls back to
bottom-center. If later metadata needs two rows, the requested anchor becomes
available again. An artist-split request falls back when artist metadata is
missing, and recovers when it arrives. These are formatting adjustments;
track updates, hidden time and alerts do not reroll the chosen composition.

The shuffle bag now includes resolved text placement and row count in its
pattern identity. It de-duplicates equivalent format outcomes before choosing,
avoids recent visual patterns when the allowed pool permits, and keeps the
existing bounded per-session history. Formatting profiles are shared by width/
row preference rather than recomputed for every candidate combination.

## Uniform text color

Each appearance chooses one eligible live-theme text color independently of
bar/cap colors. It stays fixed across all rows, pages and track updates.
Default random colors are screened against the dark theme surface and avoid
immediate text-color repeats when alternatives exist. Hyprchroma/theme updates
still recolor the page; a still-eligible random color can stay selected.

`textColor=theme` uses `--fg-light`; named roles such as `accent`, `fg`,
`fg-light`, `magenta` or `ansi-12` choose a specific exported theme role.
Unknown requests fall back to the theme lettering color. No Aetheria hex
values are hardcoded.

Glyph alpha is baked into a temporary mask, tinted with the one text color,
and placed over a cached black outline. This also makes color-font emoji
monochrome. The outline uses black, not a second theme accent. At most three
finished page images are retained, plus the existing optional LED texture;
the temporary mask is not attached to the DOM or retained by the renderer.
Animation frames still blit one finished text image. There is no per-frame
font measurement, layout, color selection or outline construction.

## Validation

- All 70 JavaScript cases, 25 locked/offline release Rust tests, release
  Clippy with warnings denied, both bundle rebuilds/consistency and the
  embedded release build passed.
- Browser checks passed the full thin one/two-line placement matrix, thick
  centered single lines, mirror-middle/bottom choices and all thick two-row
  placements at 1920×1080. Tests verify whole-column glyph anchors and actual
  middle/bottom cached-image bounds, not only option metadata.
- Cached-image pixel checks found the one requested text hue and black
  outline, including emoji. Theme updates changed the text role color without
  changing glyph positions. Long YouTube-like titles fell back to two rows
  and recovered the requested left anchor. Silent/middle text retained safe
  height and transparency. Unicode/graphemes, DPR 1/2 and no-worker passed.
- Controlled-time candidate checks passed long-page reading, reduced-motion
  sleep, hidden/alert preservation, unrelated Twitch metadata and stopped
  cleanup. Native served views and the golden-row probe passed: complete
  TTFX rows y=819–844 and 1054–1079, 17,805 sampled ink pixels per row, five
  art aliases/pins, scenic worker/fallback pixel parity, visibility, DPR 2,
  y=816 alerts, matching HTML/bundle hashes and all 11 EventSub subscriptions.
- Before the live refresh, goals were saved privately and checked at revision
  0, bits 0, gifts 0. Loopback, the exact OAuth callback and server-only
  ignored private files remain. The isolated measurement server was stopped.

- Native controlled-time paging, reduced-motion sleep and hidden/alert
  preservation passed on a fresh run. One earlier native startup check saw a
  single extra repaint, not reproduced on retry. Live metadata/theme/grid
  invalidations can legitimately repaint static content; no continuing
  reduced-motion animation was observed. All 78 local documentation links pass across
  29 Markdown files. Pending brief sections 4 onward and the complete panel
  entry/quotation content remain unchanged from `fbec2ff`.
Screenshots and JSON results are in `/tmp/overlay-spectrum-text/`.
Remote CI remains unverified. No new sound was introduced.

## Optimized sample limits

Same isolated release server on loopback 8792; colorshift background,
“Midnight City · M83”, 48 fixed 0.5 bands at the existing approximately 47Hz
feed, 1920×1080, DPR 1, visible state and a 60Hz animation cap. Each ten-second
window followed 2.5 seconds of warmup. Hardware: ANGLE/AMD Radeon (radeonsi
renoir ACO), Mesa 26.2.5. OBS was running; its activity and other machine load
were not controlled. CPU percentages use one core as 100%; the server row
excludes its TTFX/audio-capture children. Layout/color/outline baking occurs
before the steady-state sample and is not timed separately.

| Thick mirrored view | Server | Renderer | GPU process | Clears |
|---|---:|---:|---:|---:|
| Initial saved composer | 5.4% | 40.49% | 21.20% | 601 |
| New bottom-center text | 3.2% | 23.00% | 11.50% | 600 |
| Repeated unchanged composer | 3.1% | 21.40% | 10.20% | 539 |

The unchanged control also dropped substantially and drew fewer frames on its
repeat. These samples show machine/run variability, not a demonstrated CPU
saving from text rendering. TTFX event counts were 299–326 and audio 469–470;
all samples reported zero main-canvas text measurements and browser errors.
No whole-OBS or battery conclusion follows. The relevant implementation
property is cached per-page work with a single text-image blit per frame.

## Previews

- [Thin single / title-left, artist-right](http://127.0.0.1:8787/?panel=spectrum&bars=thin&format=single&placement=artist-split&sound=off)
- [Thin two / bottom-right](http://127.0.0.1:8787/?panel=spectrum&bars=thin&format=double&placement=bottom-right&sound=off)
- [Thin two / middle-center](http://127.0.0.1:8787/?panel=spectrum&bars=thin&format=double&placement=center&sound=off)
- [Thick single / bottom-center](http://127.0.0.1:8787/?panel=spectrum&bars=thick&format=single&layout=normal&placement=bottom-center&sound=off)
- [Thick single / mirror-middle](http://127.0.0.1:8787/?panel=spectrum&bars=thick&format=single&layout=mirror&placement=center&sound=off)
- [Thick two / opposed fields](http://127.0.0.1:8787/?panel=spectrum&bars=thick&format=double&placement=artist-split&sound=off)
- [Composed card / random text color](http://127.0.0.1:8787/?panel=spectrum&textColor=random&sound=off)

Next batch remains genuine system-monitor gauges, section 5 of
[the complete brief](art-polish-next.md). The remaining landscape directions
and both exact Lava Lounge reactions remain pending and preserved.
