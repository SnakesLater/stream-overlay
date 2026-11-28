# Views and overlay controls

## View pins

Start the local server, then append a query to `http://127.0.0.1:8787/`.

| View | Query |
|---|---|
| Regular panel | `?panel=dashboard`, `spectrum`, `clock`, `quote` or `marquee` |
| Timed lyric preview | `?panel=quote&song=Demo&lyricMarker=star` (also `ring`, `diamond`, `heart`) |
| Goal | `?panel=bits` or `?panel=gift` |
| Pinned artwork | `?panel=art&scene=tokyo-rain` |
| Combined volcano/prism | `?panel=art&scene=caldera-prism` |
| Reproducible space title | `?panel=art&scene=earthrise&artSeed=0` |
| Chat emote faceoff | `?preview=faceoff` (add `&faceoffStyle=ascii` for the terminal version) |
| Local alert preview | `?preview=follow&sound=off` |
| Audible alert sequence | `?panel=dashboard&message=cockpit&preview=all` (click in the page once if autoplay is blocked) |
| Radar alert close-ups | `?panel=dashboard&message=cockpit&preview=resub&sound=off` (also `bits`, `gift`, `gift-single`, `sub`, `follow`) |
| Marquee variant | `?panel=marquee&message=listening` (also `category`, `title`, `cta`) |
| Dashboard sign | `?panel=dashboard&message=category` or `title` (also `summary`, `wide`) |
| Background only | `?panel=background` |
| Delivery speedometer | `?panel=dashboard&message=cockpit&speedometer=1` with local GPS, or `speedometer=demo` for a simulated drive |
| Color TV wall | `?panel=art&scene=tv-wall&artSeed=0` (also `tv-static`) |
| Mecha hardware dashboard | `?panel=art&scene=gauge` (also `system-monitor`) |
| Occasional hardware dashboard | `?panel=dashboard&message=hardware` |
| Afterhours Cyberdeck dashboard | `?panel=dashboard&message=cyberdeck` |
| Lagrang3 MAGI cockpit | `?panel=dashboard&message=cockpit` (also `?panel=art&scene=gauge&skin=cockpit`) |
| Saved cassette cockpit | `?panel=dashboard&message=cockpit-cassette` (also `skin=cockpit-cassette` on gauge art pins) |
| Saved curved-bay cockpit | `?panel=dashboard&message=cockpit-classic` (also `skin=cockpit-classic` on gauge art pins) |
| Live-motion radar demo | `?panel=dashboard&message=cockpit&preview=radar&sound=off` (page-local fictional contacts and events) |
| Local COMM demo | `?panel=dashboard&message=cockpit&preview=comm` (clearly marked fictional events) |
| Lava Lounge | `?panel=art&scene=lava-lounge&artSeed=4&sound=off` (also `lava-wall`) |
| Forced Lounge reaction | Add `reaction=enthusiastic` or `disapproving` to that scene |
| Composed spectrum | `?panel=spectrum` |
| Bar thickness | `?panel=spectrum&bars=thick` (or `thin`) |
| Motion layout | `?panel=spectrum&layout=mirror` (also `normal`, `peaks`, `mirror-peaks`) |
| Text format preference | `?panel=spectrum&format=auto` or `double` (`single` and `split` remain aliases) |
| Text placement | `?panel=spectrum&placement=bottom-left` (also `bottom-right`, `bottom-center`, `center`, `artist-split`, plus `top-left` and `top-right` for thick bars) |
| Artist/title exchange | `?panel=spectrum&textMotion=exchange` (`static` disables text motion) |
| Text color | `?panel=spectrum&textColor=random` (default), `theme` or a role such as `accent` |
| Frequency arrangement | `?panel=spectrum&frequency=center-out` (or `linear`) |
| Bar surface | `?panel=spectrum&fill=segments` (or `solid`) |
| Bar opacity | `?panel=spectrum&barOpacity=solid` (100%), `translucent` (80%) or `light` (65%) |
| Peak markers | `?panel=spectrum&layout=peaks&caps=dots` (or `caps=line`) |
| Spectrum theme pairs | `?panel=spectrum&palette=random` (default), `theme`, `reverse` or `ansi-12,accent` |
| Reproducible choices | `?panel=spectrum&spectrumSeed=4` |
| Spectrum alignment guides | `?panel=spectrum&bars=thick&grid=1` |

The old `salt-flat` and `volcano-night` artwork pins both open the combined
card. `artSeed` fixes per-appearance choices for inspection. Normal visits
choose a new seed. Local previews do not add to live goal totals.

## Cockpits and telemetry

Mobile Suit Diagnostics and Afterhours Cyberdeck use five hardware modules in
the existing strip, beside compact NET and STREAM modules: GPU, CPU, PWR, RAM
and MEM / STORAGE. GPU keeps AMD and NVIDIA
together with separate loads, optional temperatures and VRAM use. CPU contains
load, package temperature and logical-thread activity. PWR contains battery
level, charge/discharge state and battery watts. RAM shows used/total capacity
and allocation; MEM shows the home filesystem's capacity and available space,
plus measured volume I/O. It is not a second RAM reading or whole-disk inventory.

The hardware dashboards follow live theme roles. Values update
about once a second while visible. Hidden/covered/off-card views stop polling;
reduced motion retains live values without decorative animation. Warming, ASLEEP, N/A and stale states
stay explicit. NVIDIA uses optional in-process NVML only for an already-active
device, with resources released per sample; AMD uses active counters/sensors.
No nvidia-smi child, permanent GPU handle or GPU-mode change is used. Disk I/O
uses cached kernel counters, with elapsed-time/reset guards and a bounded
48-sample visible history. See the [dashboard report](mecha-dashboard-2026-11-18.md)
and [design QA](../design-qa.md).

Lagrang3's cockpit uses the MAGI instruments from the Theme Deck.
The live view fits the 1854×206 opening between the complete TTFX rows. It uses
the real battery, GPU temperature, both GPU loads, CPU threads, RAM, home
filesystem, and TCP RTT. Each GPU meter fills one square per 10%. The temperature
gauge alternates GPU and CPU every six visible seconds when both are available.
Reduced motion holds the first available reading. The MAGI audio bay alternates
MiniDisc and cassette across cockpit visits. Add `&deck=disc` or `&deck=tape`
to choose a transport on a pinned page. Both follow player state and show
16 bars grouped from the 48 output FFT bands. The radar plots up to 24 recent
chat and event contacts. Each spawns in a reserved slot and glides between
sweeps, holding one sweep before reversing. Role changes use a short Unicode animation. A named cheer
adds theme color 14 to the extra parts of the cheer glyph while keeping its
role fill. Quiet contacts start fading after three sweeps. The viewer peak
stays in the bottom-right counter, and the activity log sits left of the scope.

COMM shows the latest three events from the server's 20-event session log.
Page refresh restores the log. Server restart clears it. `preview=comm` marks
fictional events and sample radar counters with DEMO.

Radar corner slots are today, seven calendar days including today, and either
the current Twitch total (subs and follows) or the calendar month (Bits and
observed concurrent viewer peaks). The server uses the host time zone.
Empty and zero slots stay blank. The local
owner-only `.radar-stats.local.json` ledger records new subs, gifts, cheers and
viewer peaks across server restarts. Helix reconciles active totals and
recent still-active follows. Subscription and cheer history starts when the
overlay can observe those events. Resub announcements can arrive after
renewal, so they stay in the log without incrementing the new-sub count.

The regular takeover uses the supporter's Twitch chat color when available.
The radar close-up then shows the contact and that event's recorded corner
change, with the supporter's display name beside their glyph. A single gift
names both people when Twitch's chat notice identifies the recipient.
Gift batches play a wireframe tunnel, revealing recipients one at a time.
The gifter remains credited, and gifts without a confirmed name still advance
the tally. The finished roster holds for four visible seconds. The close-up shows one
pulse per resub month up to 12 and groups longer milestones. Reduced motion
shows the final glyph and counter values or a completed gift roster.

The cockpit animates at up to 30fps and pauses
when hidden or covered. Reduced motion keeps the readouts live.

[Theme Deck](http://127.0.0.1:8787/theme-deck.html?clean) provides simulated
telemetry and the three designs. It shares its MAGI instrument renderer with
the live cockpit. [Cassette demo](http://127.0.0.1:8787/console-demo.html) is a
standalone simulation of the saved cassette cockpit. For the live overlay
and cassette demo, see the [console report](lagrang3-console-2026-11-19.md)
for the page-local telemetry and event adapters. `npm run build:panel` rebuilds
both overlay bundles and both standalone HTML demos.

NET displays aggregate RX/TX Mb/s and TCP RTT only. Interface names, IP/MAC
addresses, SSIDs, hostnames and routing details are never sent to the browser.
Traffic is the selected default-route interface's activity, not OBS bitrate or
an internet speed test. TCP RTT uses a bounded connection to a fixed public
target, without DNS or application data, at most once per 15 seconds while
requested; it is not ICMP ping or latency to Twitch. No off-card probe loop runs.

STREAM labels actual live stream uptime TRAVEL. Its ALLIES radar uses one
anonymous dot per aggregate viewer, without a numeric viewer label, names or
locations. It holds that snapshot for each appearance and does not announce
arrivals/departures. Offline and unknown data are explicit. The existing Twitch
metadata refresh supplies the count; no extra Twitch poll is added. See the
[network/stream dashboard report](network-stream-dashboard-2026-11-18.md).

## Artwork and alert audio

The rotation includes nine extended scenery cards. Tokyo shows the full
original alley at its natural aspect ratio between rental/skate storefronts.
Fjord shares its curtain field across the sky and reflections. Highway, Prism,
Desert, Storm, Ghats and Orbit have their authored extensions. Lava Lounge is
one 72-second card with the bottom three shelves, exact neon lettering, cat,
patrons and seeded dialogue. Rare reactions use a 5% boundary roll and three
intervening appearances of cooldown; forced reaction URLs preview the complete
sequences. These timing/rarity values are implementation defaults. New motion
and cues pause with the existing controls; `sound=off` also mutes the Lounge.
Takeovers use separate rhythms, pitch ranges and waveforms. The MAGI radar
adds distinct cues at a follower or subscriber upgrade, the start of a cheer
accent, or a gift handoff. `sound=off` mutes all overlay cues.
If the browser blocks autoplay, click inside the **actual overlay webpage**
to unlock sound. An eligible takeover cue can still play after that click
while its alert is on screen. Hidden or expired cues are discarded, and later
alerts reuse the unlocked context. [Browser autoplay](https://developer.chrome.com/blog/autoplay)
A regular captured browser uses the desktop audio path. For an OBS Browser
Source, use Interact to test sound and route it through OBS if needed.

## Automatic rotation

The regular rotation includes a full 15-second background-only turn. Hardware
opens the session and returns about every 15 visible minutes, cycling the
Lagrang3, saved mecha and Cyberdeck. Older Twitch information layouts and NOW SHOWING signs
return about every 29 minutes, with a fairness timer to preserve all four.
Each hardware visit resets the regular Twitch deadline. CTAs appear about
every 20 minutes and clocks about every 45. Hidden/covered time pauses these
timers; due visits wait for a safe boundary. Intervals
live in `web/panel-cadence.js`. Legacy listening-marquee URLs show the spectrum;
legacy category/title marquee URLs show their dashboard signs.

## Spectrum

The spectrum uses one transparent renderer. At each appearance, a shuffle bag
chooses compatible thickness, text preference, motion, frequency arrangement,
bar surface, opacity, peak markers and live-theme colors. It avoids the previous four
visual patterns, including text placement/row count, when the pool permits.
It also avoids an immediate color-pair repeat when possible. Animation frames, metadata updates,
hiding and alerts retain the selected composition; the next visit chooses again.
URL options constrain individual choices without requiring named variants.

Thin bars are 17px on complete 21px TTFX cells, with 28px lettering. Thick bars
are 34px on complete cell pairs, with 36px lettering. Automatic text fits one
line, falls back to two lines, then pages at word boundaries. Short metadata
keeps the ordinary 15-second visit; long metadata gets a complete reading pass.
A double-line preference places artist/title on separate rows when available,
or wraps a title across two lines at a word boundary. An unusable two-line
preference falls back gracefully for a short single word or status message.

Song credits read `Artist · "Song Title"`. A right-aligned single line can
read `"Song Title" by Artist` when it fits. Two-line credits show the artist
above the quoted title, with both rows following the selected alignment.
Long titles page beneath the artist. Each title excerpt carries its own quotes.

Thick credits support top-left, top-right, bottom-left, bottom-right,
bottom-center and center. Thin credits use the three bottom anchors and center.
Both widths also support a one-line `artist-split` with the artist on the left
and the quoted title on the right. If the split needs two rows, both center
at the bottom. Lettering leaves a whole bar clear on each side and 8px inside
the top and bottom of the spectrum. Each centered row snaps independently to
whole bar columns.

`textMotion=exchange` holds the artist at bottom-left, slides it off left as
the title enters from the right, holds the title right-aligned, then reverses.
On the return, the artist starts entering when the title has as many visible
character slots as the artist name; spaces and Unicode graphemes count. A
shorter title starts the artist return immediately. Motion steps by whole bar
columns and clips to the same safe bottom row. Each visit completes the return.

The chooser can use this behavior for playing metadata whose fields each fit
but need more than one combined line. An explicit exchange pin also works for
shorter fields. Individually over-wide, paused or missing metadata uses static
word-paged text. Reduced motion centers the artist above the quoted title at the bottom. Hidden
and alert time pause the exchange; no extra animation timer or audio feed is
added. The existing static text placement matrix remains available.

Lettering uses one randomly chosen live-theme color per appearance and a black
outline. The color stays fixed across rows, pages and metadata updates.
`textColor=theme` uses `--fg-light`; an explicit role such as `accent`, `fg`,
`fg-light` or `ansi-12` follows live theme changes. The outline and monochrome
fill are baked into cached page images, including color-font emoji.

Segmented bars use a cached stripe texture. Mirrored bars use a solid surface;
peak dots require peak hold and a solid surface. Conflicting requests fall
back to a compatible decoration while retaining the requested geometry.
Center-out frequencies reuse the same 48 audio bands, with bass at the center.

Peak dots reuse the background's actual middle-dot glyph and measured font:
7×6px in the native 1080p view, placed on the TTFX columns. Thin bars get one
dot; thick bars get a balanced pair on their two underlying columns. Mirrored
near-center dots merge to avoid painting twice. The cached glyph is tinted
with the selected peak color. `barOpacity=solid|translucent|light` constrains
100%, the previous 80%, or a lighter 65%; otherwise the chooser selects one
per appearance. Only bars and markers change opacity. Artist/title lettering
and its black outline retain their full opacity. `fill=solid` controls the
bar surface separately from `barOpacity=solid`.

Random contrasting live-theme pairs are now the default. `palette=theme`
selects the original foreground/accent pair; `reverse` swaps bars and caps.
An explicit pair such as `palette=accent,fg` chooses bar/cap colors by role.
Names are `fg`, `accent`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`,
`orange` and `ansi-0` through `ansi-15`. Actual hues follow your overlay palette. Automatic bar and text colors are chosen together: near matches are
rejected, and lettering must have at least a 3:1 luminance contrast against the
bar composited over the base background at its selected opacity. Thin bars
also require text brighter than the original bar color. Thick bars can retain
readable dark-on-light combinations. The black outline and full text opacity
remain. Theme changes recheck the combination; metadata updates retain it.
Color pools are cached per width/opacity. If a narrow theme has no usable
combination, automatic bars can use a darker shade of its foreground with
readable theme/neutral text. Explicit palette/text pins remain authoritative;
an impossible pinned combination can override the automatic contrast guard.

Older `variant=` bookmarks still constrain the spectrum. The `classic*`
aliases use thick bars and the corresponding layout.

Goal totals and leaders last for one server launch. Browser refreshes retain
them; a server restart resets them. Preserve active-stream state when
planning a restart.

## Runtime settings

| Setting | Purpose |
|---|---|
| `OVERLAY_LISTEN_ADDR` | Select a loopback test listener. |
| `OVERLAY_THEME_FILE` | Watch a custom TOML palette. See [platform setup](platforms.md). |
| `TTFX_AMBIENT=0` | Disable the ambient terminal effect. |
| `TTFX_EFFECTS` or `TTFX_EFFECT` | Select a comma-separated rotation or one background effect. |
| `TTFX_TEXT` | Supply custom effect text. |
| `TTFX_AUDIO_GAIN` | Set spectrum gain. The default is 5. |
| `TTFX_MPRIS_PLAYER` | Prefer a player by its MPRIS suffix. |

Dashboard signs pick up the configured channel's Twitch display name after
stream metadata arrives. To customize the built-in callouts, edit `CTAS` in
`web/panel-content.js` and rebuild the frontend and release server.

## Chat emote faceoff

Use `!3VE Kappa @chatter` to challenge from the left or
`!EV3 Kappa @chatter` from the right. Replace Kappa with a recognized emote.
The opponent uses their most recent emote seen by the overlay. Choose
different emotes.

From **Ready…** until the beam fight ends, a message supporting one fighter
earns one point. Repeated emotes in the same message count once. A message
with both emotes earns zero points. The beam fight replays charge votes
at their original offsets. Votes during **NOW KITH!** launch at first contact,
and eligible votes count until the final bell.

Open `/?preview=faceoff` for a scripted comeback and reload to replay.
The replay uses fictional fighters. Live rounds use the emotes delivered by chat.
Add `&faceoffStyle=ascii` for terminal art with glyph beams. The default
canyon style uses each player's chat color for their fighter. Set
`faceoffSeconds` on the overlay URL for a shorter or longer voting countdown
(3–30 seconds, default 9). A winning lead reversal adds a DUEL recap to that
page's COMM feed.
