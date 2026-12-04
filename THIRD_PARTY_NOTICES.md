# Credits and third-party notices

The overlay’s own source and original sample copy are covered by the
[project license](LICENSE). The projects below retain their own notices
and terms.

## Bundled artwork and terminal code

- **bas3line and ascii.rest contributors** created [ascii.rest 0.4.0](https://github.com/bas3line/ascii)
  and the upstream ASCII scenes. This repository adapts their scene sources
  and uses them in generated bundles and goal artwork. The
  [ascii.rest MIT notice](web/artwork/LICENSE) accompanies the sources.
- **The xterm.js authors, SourceLair and Christopher Jeffrey** are credited
  in the [vendored MIT notice](web/xterm-LICENSE.txt). The overlay ships
  [xterm.js](https://github.com/xtermjs/xterm.js) and the WebGL add-on with a
  local compatibility patch.

## Optional tools and services

- **37signals/omacom-io, the ttfx contributors, and ChrisBuilds** created the terminal effects
  used by the overlay. [ttfx](https://github.com/omacom/ttfx) is a separately
  installed Rust port of ChrisBuilds’ [TerminalTextEffects](https://github.com/ChrisBuilds/terminaltexteffects).
  The port preserves the original attribution in its
  [upstream notice](https://github.com/omacom/ttfx/blob/master/NOTICE).
- **The OBS Project** provides [OBS Studio](https://obsproject.com/) for
  composing and capturing the overlay. The desktop integrations use
  [PipeWire](https://pipewire.org/) or [PulseAudio](https://www.freedesktop.org/wiki/Software/PulseAudio/)
  for audio capture and [MPRIS](https://specifications.freedesktop.org/mpris-spec/latest/)
  for player metadata.
- **Twitch and the emote providers** supply chat, events, and emote metadata
  or images at runtime. See [Twitch EventSub](https://dev.twitch.tv/docs/eventsub/),
  [BetterTTV](https://betterttv.com/), [FrankerFaceZ](https://www.frankerfacez.com/)
  and [7TV](https://7tv.app/). Emotes are fetched through the providers.
  Their artwork remains subject to the respective creators’ and providers’ terms.

## Build and server dependencies

The browser bundles are built with [esbuild](https://esbuild.github.io/) by
Evan Wallace and contributors.
The server uses the Rust ecosystem, including [axum](https://github.com/tokio-rs/axum),
[Tokio](https://github.com/tokio-rs/tokio), [Serde](https://serde.rs/),
[reqwest](https://github.com/seanmonstar/reqwest),
[zbus](https://github.com/dbus2/zbus), and [RustEmbed](https://github.com/pyros2097/rust-embed).
The [Rust lockfile](Cargo.lock) and [npm lockfile](package-lock.json) identify
the full resolved dependency sets. Each dependency retains its upstream
copyright and license terms.
