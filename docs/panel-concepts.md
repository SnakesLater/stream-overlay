# Panel behavior

Current behavior after the 2026-11-17 refresh. Older visual auditions and
measurement passes are indexed in [docs/README.md](README.md).

## Stream goals

From each app launch, Twitch cheers count toward 1,000 bits and gifted subscriptions count toward 10 gifts. The main rotation runs visualizer, quote, ASCII art, one 15-second goal, then a full 15-second background-only turn. The goal alternates between the orbital bits scene on the first pass and Snow Train for gifted subs on the next. Reaching the bits target reveals Earthrise. Lagrang3 opens the session, then hardware cycles cockpit/mecha/Cyberdeck about every 15 minutes. Older Twitch layouts return about every 29 minutes. The clock appears about every 45 minutes. Independent CTA visits start about every 20 minutes at a panel boundary. These intervals count visible, uncovered time, with no catch-up visits after hiding or an alert. Use `?panel=bits` or `?panel=gift` to pin a goal in OBS. Refreshing the captured webpage restores both totals and leaders from the server; restarting the server resets this in-memory session.

The first contribution to cross each target plays its donor alert followed by the celebration. Later visits show the unlocked scene and the running total. Both leader spots use cumulative contributions for this launch. The first donor to reach a tied score keeps the spot. Anonymous contributions advance the goal. Local alert previews do not affect either total.

There are 38 art scenes. Salt Flat and the two mirrored volcano views now form one card with a lava hue chosen each appearance; both old pins resolve to it. Tokyo has custom neon and a perspective Neon Rentals sign. Earthrise has a connected lunar edge, twinkling starfield and floating anime lettering with space-themed phrase combinations. Snow Train is framed at the middle house's base, with custom mountain and bridge ends. All nine remaining scene requests now have authored scenery; see [the completed brief](art-polish-next.md).

One campfire joins the larger owl, left-side cat and right-side fox in Woodland Watch. The monochrome aurora has snowy mountain crests, a thin ice shore and water reflections. Chladni has nine closely spaced plates sharing three animation phases. The simpler 28×3 maze holds an unsolved puzzle for eight seconds, traces one cell every 0.32 seconds, and holds its solution within a 40-second visit; other ordinary art retains 15 seconds. DNA, Mandelbrot and Hilbert each form one wide composition. Morse shows recently transmitted words over the bot's shoulders. Worker and fallback share the native-color scenic renderer and the existing 12 fps clock. Signs and lettering are cached per appearance; hiding, covering or reducing motion pauses their animation.

The TV wall uses nine color CRTs, with three seeded cabinet models and four
cached pictures. Snow and rolling tune phases are staggered; choices stay
fixed for that visit. Both `tv-static` and `tv-wall` pins resolve to it. The
camera/display-capture region has no floating outline.

The artwork and goal plates derive from ascii.rest (MIT, see `web/artwork/LICENSE`). The three goal WebM clips remain active for Snow Train, Edge Orbit and Earthrise, with local train/satellite/celebration drawing. PNGs cover reduced motion and video startup. These media files are not stale duplicates of the live scenic renderer.

## Regular panels

Use `?panel=dashboard`, `?panel=spectrum`, `?panel=clock`, `?panel=quote`, or `?panel=marquee` to pin one. Use `?panel=art&scene=woodland-watch` (or another scene name with hyphens) to inspect one artwork. Frequency labels and mode indicators are removed:

1. Dashboard: one variant per visit, cycling the detailed summary, category NOW SHOWING sign, wide title/status layout, then stream-title NOW SHOWING sign. The information layouts retain Twitch title, category, tags, live/offline status, actual live uptime and scrolling long fields. Signs read `NOW SHOWING · CATEGORY · FEATURING CHANNEL NAME` or `NOW SHOWING · STREAM TITLE · STARRING CHANNEL NAME`; missing/stale fields are labeled unavailable. `?panel=dashboard&message=summary`, `category`, `wide` or `title` pins a variant.
2. Spectrum: one transparent renderer interpolates the same 48 live audio bands onto complete measured TTFX cells. Each appearance composes compatible width, text, motion/peak hold, frequency mapping, bar surface, markers and contrasting live-theme colors. A shuffle bag avoids recent structural patterns; frames and metadata updates retain the choice. Thin bars are 17px with 28px lettering; thick bars are 34px on cell pairs with 36px lettering. Automatic text fits one line, falls back to two lines, then pages at word boundaries with a complete reading pass. Split preference separates artist/title when available. Paused/missing/stopped states are explicit; reduced motion suppresses bars and sleeps between instant text pages. Independent query constraints include `bars`, `format`, `placement`, `textColor`, `layout`, `frequency`, `fill`, `caps`, `barOpacity` and `palette`; `spectrumSeed` reproduces choices and `grid=1` shows alignment guides. LED segments use a cached texture, center-out mapping places bass at the center, and peak dots require peak hold/solid bars. Mirrors keep solid surfaces. Framed classics are retired; old `variant=` bookmarks map to constraints on the new renderer. Thick text supports the top corners, all three bottom anchors and middle-center. Thin text uses the bottom anchors and middle-center. Credits read `Artist · "Song Title"` or, on a right-aligned single line, `"Song Title" by Artist`. Both widths support a one-line artist-left/title-right split. Overflow centers both rows at the bottom. Stacked credits align the artist above the quoted title at their shared anchor. One random theme text color and a black outline are baked per page and stay uniform across metadata updates; `textColor=theme` or an explicit role constrains it. `textMotion=exchange` alternates artist-left and title-right along one bottom row, with a reversible whole-column slide and the artist-length visible-title handoff. It is eligible for combined overflow when both fields fit individually; explicit pins also work with shorter fields. Static, paused/missing/over-wide and reduced-motion fallbacks remain readable, and hidden/alert time preserves its phase. Reading holds and the completed return can extend the visit; reduced motion keeps the ordinary static dwell. Peak dots match the native TTFX middle-dot glyph and columns, with a balanced pair per thick bar. Per-visit solid 100%, previous translucent 80% and lighter 65% bar/marker opacity leave text and its black outline fully opaque; `barOpacity` pins a choice. Automatic bar/text colors are selected jointly, rejecting nearby colors and low opacity-aware contrast; thin text must also be brighter than the original bar. Theme changes recheck compatibility, with cached pools and narrow-palette shading/neutral fallbacks. Explicit color pins remain authoritative. See the [color-contrast report](spectrum-color-contrast-2026-11-18.md), [dot/opacity report](spectrum-dot-opacity-2026-11-18.md), [exchange report](spectrum-exchange-2026-11-17.md) and [text-layout report](spectrum-text-layouts-2026-11-17.md) and the earlier [composition report](spectrum-composer-2026-11-17.md).
3. Clock: local 24-hour time with seconds, weekday, and a Monday-first calendar with today highlighted.
4. Philosophy quote: one sourced favorite at a time, with a small curated list in `web/ascii-panel-entry.js` that can grow over time.

5. Marquee: one CTA per occasional independent visit, advancing fairly through the three existing CTAs. Track updates, audio and art changes cannot restart its deadline. Long signs get enough time for a full pass. `?panel=marquee` or `&message=cta` pins CTAs. Old `&message=listening` URLs show the spectrum, while `category` and `title` show their dashboard sign. The `?panel=art&scene=marquee` alias follows the same compatibility rules.

6. Background: each regular rotation closes the panel with a 320ms stepped row erase, horizontal wipe or center shutter, cycling the treatment per rotation. Once clear, no frame, fill, text or art remains for a full 15 seconds. The panel canvas is cleared and hidden, the art canvas/worker is removed, fallback timers stop and goal videos pause. Chat and background media stay active. Alerts and goal payoffs interrupt immediately and preserve the remaining gap; the next panel gets a short matching entry. Reduced motion clears/restores instantly. Other panel pins stay pinned; `?panel=background` holds the clear view indefinitely and still accepts previews.

Hardware variants add numbers-only NET, live uptime labeled TRAVEL and an
anonymous ally radar. `?panel=dashboard&message=hardware` and `cyberdeck` pin
them; old `scene=gauge`/`system-monitor` art pins remain. No numeric viewer
label or network identifier is displayed. Viewer dots hold for each visit;
network/stream data use truthful offline, unknown and stale states. See the
[network/stream report](network-stream-dashboard-2026-11-18.md) for data limits.
The central-radar `message=cockpit` skin adds a separate rail of recent observed
chat/event contacts, with bounded role evidence and no viewer-identification
claim. Its chosen name is Lagrang3. See the [cockpit report](radar-cockpit-2026-11-18.md).
Lagrang3's bottom-right COMM monitor now displays three recent received events
from a 20-event server-session cache, restored after a page refresh. Compact
RAM/storage/network instruments fit above it. `preview=comm` shows a marked
page-local demo without changing real activity or totals. See the
[COMM report](lagrang3-comm-2026-11-18.md).

Intervals are centralized in `web/panel-cadence.js`: hardware 15 minutes,
Twitch 29 minutes, CTA 20 minutes and clock 45 minutes. Hardware resets the
regular Twitch deadline; a separate fairness timer preserves all four older
layouts/signs. Occasional content waits for a panel boundary (the clock retains
its rotation boundary), so these are approximate visible-time intervals rather
than exact wall-clock appointments. Hidden/covered time pauses every deadline.

The separate automatic now-playing/CTA ticker, its DOM observer and periodic subprocess are removed. Structured MPRIS metadata updates the panel only when it changes, using a reused session bus connection. Explicit API effects can still allocate the legacy strip terminal lazily. Chat-header TTFX prompts still rotate every 45 seconds.

The panel and main background retain the shared 11-pixel glyph-ink correction. The normal panel has also been extended upward by 18 pixels: at 1920×1080, its canvas begins at y=833, the frame is 1856×208 at (32,845), and artwork fills 1854×206 at (33,846). The upper TTFX ink ends at y=844; the bottom row begins at y=1054 and ends at y=1079. Takeovers retain their original canvas at y=816. These are the current bounds; the earlier 35-pixel offset describes an older pass.

Background TTFX remains active while visible. Twitch contribution alerts play before their goal celebrations. Empty chat stays transparent, with local message backing/shadows, a quick reveal and one terminal cursor. Messages expire after five minutes and chat timers stop while hidden.

## Approved scenery

The [custom scenery backlog](art-polish-next.md) covers Fjord, Highway, Prism
City, Desert, Storm Plains, Ghats, Edge Orbit and Lava Wall. These requirements are now implemented; see the completion report below.

The palette follows the active overlay theme. Audio falls back to idle after 1.5 seconds without data.

Audio capture uses `stdbuf` (coreutils) with `parec` to avoid stdout batching, a 20ms capture latency request, and a 1024-sample hop at 48 kHz (~47 updates/sec). A 4096-sample Hann window retains bass resolution. Each band uses peak stereo magnitude and a -78 to -12 dB display range; this avoids averaging away narrow treble signals. Browser smoothing uses a 25ms attack and 100ms release time constant. Silence remains silent.

## Twitch connection

Run `cargo run --release` from the project root. The server reads `.twitch.local.json` (Git-ignored, owner-only permissions) with `client_id`, `client_secret`, and `channel` fields. The file lives outside `web/` and is never bundled into browser assets. App tokens stay in server memory, are validated hourly, and renewed before expiry or after a 401. No credentials or token values are logged.

The server retrieves public metadata from Twitch every 30 seconds after each completed refresh, caches the latest result, and sends it immediately to new SSE clients. Errors retain the last metadata but display a reconnecting state; a disconnected browser marks data stale after 90 seconds. Going offline clears live uptime. No Twitch settings are modified. Chat and moderation share the alert EventSub WebSocket (11 subscriptions after read-only chat authorization); older grants retain IRC fallback. See [chat presentation](chat-presentation.md) for that migration and native/third-party emote handling.

## Omarchy theme

The server watches `OVERLAY_THEME_FILE` when set, or `$XDG_STATE_HOME/omarchy/current/theme/colors.toml` (or `~/.local/state/omarchy/current/theme/colors.toml`) every two seconds. Both the modern `color0`–`color15` format and the earlier named-color format work. Missing surface shades are derived from background/foreground/accent colors. Invalid files retain the last browser palette; startup has CSS fallback colors.

Theme events update the dashboard, spectrum, borders, chat/alert surfaces, and terminal palette. TTFX animation colors pass through unchanged from the effect generator. The surrounding UI and terminal defaults follow Omarchy; no desktop theme changes or restarts are needed. Twitch chat users retain their chosen name colors.

## History and research

Use [the changelog](../CHANGELOG.md) for the completed work and reworks, and
[the documentation map](README.md) for historical measurements and quotation
research. Draft quote files do not automatically add entries to the live panel.

## Completed monitor and scenery brief

All remaining scenes in [the full brief](art-polish-next.md) are implemented.
The [implementation report](remaining-panels-2026-11-18.md) records real gauges,
nine scenery changes, exact Lava dialogue/cues, validation and measurements.
Gauges update only while visible/uncovered on-card; all other new art/cues
respect the shared scene controls. Lava Wall/Lounge remains one 72-second card.
The original spectrum options remain approved; new options require user approval.
