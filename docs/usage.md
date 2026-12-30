# Views and overlay controls

## View pins

Start the local server, then append a query to `http://127.0.0.1:8787/`.

| View | Query |
|---|---|
| Regular panel | `?panel=dashboard`, `spectrum`, `clock`, `quote` or `marquee` |
| Halo quote loop | `?preview=quote&loop=1&seconds=8` cycles passages with fresh body, author and title colors with the usual reveal and hold. |
| Quote palette pin | `?panel=quote&quoteInk=color11` requests a body color from the pool. Author and title still vary. |
| Timed lyric preview | `?panel=quote&song=Demo&lyricMarker=star` (also `ring`, `diamond`, `heart`) |
| Stream goals | `?panel=bits` or `?panel=gift` for the wall or fleet. `?panel=goal` alternates both. |
| Sample arrivals | `?panel=goal&preview=goals&sound=off` loops both animations. Use `panel=gift` or `panel=bits` for one board. |
| Morse code | `?panel=art&scene=morse&artSeed=0` shows HELLO then WORLD, each letter above its code. |
| Maze | `?panel=art&scene=maze&artSeed=0` gives viewers 20 seconds to solve a 63×7 puzzle. |
| Night Highway | `?panel=art&scene=night-highway&artSeed=0` alternates a motel and a fuel stop every six seconds. |
| Pinned artwork | `?panel=art&scene=tokyo-rain` |
| Combined volcano/prism | `?panel=art&scene=caldera-prism` |
| Reproducible space title | `?panel=art&scene=earthrise&artSeed=0` |
| Chat emote faceoff | `?preview=faceoff` (add `&faceoffStyle=ascii` for the terminal version) |
| Local alert preview | `?preview=follow&sound=off` |
| Audible alert sequence | `?panel=dashboard&message=cockpit&preview=all` (click in the page once if autoplay is blocked) |
| Radar alert close-ups | `?panel=dashboard&message=cockpit&preview=resub&sound=off` (also `bits`, `gift`, `gift-single`, `sub`, `follow`) |
| Marquee variant | `?panel=marquee&message=listening` (also `category`, `title`, `cta`) |
| Dashboard sign | `?panel=dashboard&message=category` or `title` |
| Background only | `?panel=background` |
| Color TV wall | `?panel=art&scene=tv-wall&artSeed=0` (also `tv-static`) |
| Lagrang3 MAGI cockpit | `?panel=dashboard&message=cockpit` (also `?panel=art&scene=gauge&skin=cockpit`) |
| Live-motion radar demo | `?panel=dashboard&message=cockpit&preview=radar&sound=off` (page-local fictional contacts and events) |
| Local COMM demo | `?panel=dashboard&message=cockpit&preview=comm` (clearly marked fictional events) |
| Lava lamps | `?panel=art&scene=lava-wall` (also `lava-lounge`) |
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

Halo shades only the letters. Each passage keeps its author, work and body
colors through interruptions. Each visit draws three distinct colors from the active
Omarchy foreground and slots 1, 3, 4, 5, 6, 10, 11, 12 and 14. Authored
accents and speaker colors take priority. Timed words and dialogue
retain their own cues and emphasis.

The old `salt-flat` and `volcano-night` artwork pins both open the combined
card. `artSeed` fixes per-appearance choices for inspection. Normal visits
choose a new seed. Local previews do not add to live goal totals.

Sparse scenes leave the terminal background visible. Landscapes span the
strip with lighting chosen per visit. For the original lighting, try
`?panel=art&scene=snow-train&artSeed=0`.

## MAGI stream goals

New subs and resubs each bring one defender. Gift batches bring a wing
and count each gift once. The fleet stays on patrol between arrivals.
Cheers launch a named ball at up to 250 bricks. At the default 1,000 Bits,
each brick takes four Bits. Partial damage carries forward. Large cheers
break clusters, and the counter includes contributions above the target.

[Set targets or reset between streams](local-control.md#stream-goals).
Progress persists across restarts and midnight. During a duel, banners
show incoming alerts and the board animation waits until the strip is free.
Reduced motion displays the settled board.

Try [a five-ship wing](http://localhost:8787/?panel=gift&preview=goals&before=3&amount=5&sound=off)
or [a wall clear](http://localhost:8787/?panel=bits&preview=goals&target=1000&before=925&amount=75&sound=off).
`before`, `amount` and `target` affect only the sample board.

## Cockpits and telemetry

MAGI is the only overlay dashboard. Older dashboard and gauge pins open MAGI.
The instruments follow live theme roles. Values update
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
Desert, Storm, Ghats and Orbit have their authored extensions. The lava wall uses a continuous field of animated dot lamps.
The default TTFX rotation omits `waves`. Set `TTFX_EFFECT=waves` to select it explicitly.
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

The regular rotation includes a full 15-second background-only turn. MAGI
opens the session and returns about every 15 visible minutes. Category and
title signs alternate about every 29 visible minutes.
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

## Runtime settings

| Setting | Purpose |
|---|---|
| `OVERLAY_LISTEN_ADDR` | Select a loopback test listener. |
| `OVERLAY_THEME_FILE` | Watch a custom TOML palette. See [platform setup](platforms.md). |
| `TTFX_AMBIENT=0` | Disable the ambient terminal effect. |
| `TTFX_EFFECTS` or `TTFX_EFFECT` | Use nonempty list entries, then a nonblank single effect, then the default rotation. |
| `TTFX_TEXT` | Supply custom effect text. |
| `TTFX_AUDIO_GAIN` | Set spectrum gain. The default is 5. |
| `TTFX_MPRIS_PLAYER` | Prefer a player by its MPRIS suffix. |

Dashboard signs pick up the configured channel's Twitch display name after
stream metadata arrives. To customize the built-in callouts, edit `CTAS` in
`web/panel-content.js` and rebuild the frontend and release server.

## Chat emote faceoff

Use `!3VE Kappa @chatter` (also `!3V3`) to challenge from the left or
`!EV3 Kappa @chatter` from the right. Replace Kappa with a recognized emote.
The opponent uses their most recent emote seen by the overlay. Choose
different emotes.

From **Ready…** until the beam fight ends, a message supporting one fighter
earns one point. Repeated emotes in the same message count once. A message
with both emotes earns zero points. The beam fight replays charge votes
at their original offsets. Votes during **NOW KITH!** launch at first contact,
and eligible votes count until the final bell.

[Replay MAGI Emote Overdrive](http://localhost:8787/?preview=faceoff) for a
scripted comeback. Reload to replay. The fighters and records are fictional.
The preview never registers for real duels or changes the standings.

[Loop randomized faceoffs](http://localhost:8787/?preview=faceoff&loop=1)
to change the emotes and bodies after each result. The winners shuffle in
groups of four with two wins per side. The fictional records follow Echo
and Relay until reload. Add `&faceoffSeconds=3` for shorter rounds.

The looping Overdrive preview also demonstrates a championship belt and
consecutive wins. The champion opens on a three-win streak and defends
in the first round. Beating the champion takes the belt and starts a new
streak at one. Neither the title nor the streak is saved or used in live duels.

Live Overdrive duels and the preview loop each shuffle Sunset Canyon, Tokyo
Rain, Aurora Fjord, Caldera Prism and Edge Orbit once per five rounds.
The server picks one arena per accepted challenge for all viewers. Previews
have their own rotation. Pin a preview setting with
`&arena=sunset-canyon`, `&arena=tokyo-rain`, `&arena=aurora-fjord`,
`&arena=caldera-prism` or `&arena=edge-orbit`. The one-shot preview defaults
to Sunset Canyon, which also serves as the fallback for unavailable scenery.

Overdrive draws two different builds per round. One in four matchups adds a
tail to one fighter. Reload the preview to shuffle, or compare the fixed
[standard and heavy](http://localhost:8787/?preview=faceoff&bodies=armor)
and [agile and compact](http://localhost:8787/?preview=faceoff&bodies=tail)
previews. The latter shows the optional tail on the agile fighter.

The default challenge and result screens show lifetime wins, losses and draws
for each chatter. The middle shows their head-to-head wins by side and shared
draws. The result includes the finished round. A scored tie counts as a draw.
A 0–0 round is void. Tracking starts with the first live duel on this build.
The server stores pair totals by Twitch user ID in the private, gitignored
`.faceoff-records.local.json` and reconstructs lifetime totals on startup.

[Watch the promo banner tour](http://localhost:8787/?preview=faceoff&loop=1&promo=all&faceoffSeconds=4&sound=off).
Use `promo=follow`, `sub`, `resub`, `gift`, `gift-single`, `bits`, `redemption`
or `raid` to repeat a single example. These fictional alerts never update
goals, contacts or standings. Remove `sound=off` and click to hear the cues.

During a duel, two five-second banners identify the supporter and show the
contribution. The introduction rotates. Votes and scores stay on schedule.
A late banner can hold the final verdict briefly. Alerts already on screen
pause and resume afterward. Radar updates and goal celebrations follow the
duel without repeating the full alert. Normal panels keep full takeovers.

Keep a normal unpinned overlay open to accept challenges. Live rounds use
chat emotes. Add `&faceoffStyle=ascii` or `&faceoffStyle=canyon` to the preview
URL for the original styles. Use `faceoffSeconds` to set the countdown
(3–30 seconds, default 9). If several normal overlays are open, the first
connected one sets the countdown for each new match. A winning lead reversal adds a DUEL recap to that
page's COMM feed.
