# Readable random spectrum colors

Implementation `da14124` on `ui/spectrum-readable-colors`, from clean
`49df3e6` on `ui/spectrum-dot-opacity`.

The old picker chose bar/cap pairs and text independently. This could put text
on the same or a nearby bar color, or dark lettering on brighter thin bars.
The picker now chooses the bar/cap pair and text together from compatible
combinations. Both widths reject text/bar RGB distance below 128 and luminance
contrast below 3:1, evaluated against the bar composited over base background
ink at its selected 100/80/65% opacity. Text retains its existing 3:1 base-ink
screen. Thin layouts additionally require text luminance above the original
bar's luminance. Thick layouts can still use readable dark-on-light pairs.

These are palette guards against the base theme background, not a guarantee
against every moving TTFX pixel. The full-opacity monochrome text and black
outline remain. Peak dot shape, opacity choices, placements, exchange timing,
panel cadence and artwork remain unchanged.

Color pools are cached for each width/opacity and rebuilt on theme changes.
Safe existing colors survive equivalent theme updates; incompatible colors
are replaced without rerolling geometry. Metadata updates retain the choice.
Repeat avoidance selects other compatible pairs/text when available. There is
no color screening, font measurement or extra layout work in animation frames.

Automatic colors follow Hyprchroma/theme roles. If a narrow palette has no
usable triple, the picker can darken the theme foreground for bars and use
readable theme/neutral text. Manual palette/text role pins remain authoritative;
if a pin makes the guards impossible, the automatic counterpart uses the
strongest remaining contrast. Explicitly pinning both colors can intentionally
bypass these random-choice guards.

## Validation

- 81 JavaScript cases, 25 locked/offline Rust release tests, release Clippy
  with warnings denied, both rebuilt bundles/consistency and the embedded
  release build passed.
- Tests cover matching/nearby colors, different hues with poor luminance
  contrast, dark-on-light thick versus thin behavior, manual pins, fallback,
  540 generated width/opacity/theme combinations and stable live recoloring.
- Candidate browser checks passed 12 native 1920×1080 views across thin/thick,
  all three opacities and static/exchange text, using independent color/contrast
  calculations on actual rendered canvas colors. Text stayed full-alpha and
  correctly sized; metadata changes preserved colors. DPR 2 no-worker mirror,
  live theme changes, hidden pauses, reduced-motion sleep and safe bounds passed.
- The served release passed the same checks across 24 views with two seeds,
  including DPR 2 no-worker/theme/visibility checks. Both complete TTFX rows
  retained 17,805 sampled ink pixels at y=819–844 and 1054–1079. Five art
  pins/aliases, scenic worker/fallback pixel parity, visibility, high DPI and
  y=816 alert bounds passed. HTML and both bundle hashes match the checkout;
  all 11 EventSub subscriptions reconnected.
- Before refresh, the guarded private goal snapshot had revision 0, bits 0
  and gifts 0. Private files remain ignored and 0600; loopback and the exact
  OAuth callback remain unchanged. The isolated measurement server was stopped.
- All 92 local documentation links pass across 32 Markdown files. Pending
  brief sections 4 onward and deployed quotation source remain verbatim.

Artifacts are in `/tmp/overlay-spectrum-contrast/`; optimized sample JSON is
in `/tmp/overlay-spectrum-opacity/contrast-*.json`. Remote CI remains unverified;
no sound was added.

## Optimized samples

Same isolated release server on loopback 8792, colorshift background,
“Midnight City · M83”, 48 bands fixed at 0.5, 1920×1080 DPR 1, visible thin
rising peak dots, solid surface/opacity, static auto text bottom-centered and
seed 4. Each ten-second sample followed 2.5 seconds of warmup with a 60Hz cap.
Rendering was ANGLE/AMD Radeon (radeonsi renoir ACO), Mesa 26.2.5. OBS was absent;
other load was uncontrolled. CPU uses one core as 100%; server excludes
TTFX/audio children. Samples used different automatically selected colors.

| Sample | Server | Renderer | GPU process | Main clears | TTFX events |
|---|---:|---:|---:|---:|---:|
| Initial previous picker | 5.7% | 34.29% | 18.8% | 480 | 300 |
| Joint picker | 5.8% | 48.90% | 25.4% | 600 | 299 |
| Previous picker repeated | 6.3% | 52.89% | 25.1% | 601 | 388 |

The baseline was repeated because its first run painted fewer frames. The
repeat matches main-frame counts, but received more TTFX events. These single
samples do not isolate a picker cost or demonstrate an efficiency improvement.
All reported zero main-canvas text measurements and browser errors and received
468–470 audio events. They are isolated process/browser CPU samples, not
whole-OBS or battery measurements.

## Previews

- [Thin random colors](http://127.0.0.1:8787/?panel=spectrum&bars=thin&layout=peaks&caps=dots&barOpacity=solid&sound=off)
- [Thick random colors](http://127.0.0.1:8787/?panel=spectrum&bars=thick&textMotion=exchange&sound=off)

Next batch remains genuine system-monitor gauges, section 5 of the
[complete brief](art-polish-next.md). Other pending requirements and quotation
research remain preserved.
