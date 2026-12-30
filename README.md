# Stream Overlay v4

A local 1920×1080 Twitch overlay for OBS. A Rust server connects Twitch chat,
stream metadata and alerts to a browser overlay with terminal effects, rotating
ASCII and pixel-art scenes, goals, and a desktop-audio spectrum. The MAGI
cockpit combines a chat radar, event log and optional system telemetry.

![Simulated MAGI cockpit with battery, compute, storage, cassette, activity, and radar panels](docs/screenshots/magi-simulation.png)

*MAGI Theme Deck with simulated hardware, track metadata, and Twitch activity.*

Edit or replace the entire [philosophy catalog](web/quote-catalog.js) (the exported `QUOTES` array) to customize the rotation. Entries can have `text`, `author`, and `source`, or timed/pages fields. The default entries link to historical source texts. The separate fictional timed preview (`?panel=quote&song=Demo`) is not part of the rotation. Run `npm run build:panel` and rebuild the release server after edits.

## Quick start on Linux

Install a current stable Rust toolchain, a C toolchain, pkg-config and OpenSSL
development headers. See the [platform guide](docs/platforms.md) for package
commands, optional tools, and Windows options. Run from the repository root.

```sh
cargo run --release --locked
```

Open [the overlay](http://127.0.0.1:8787/) at **1920×1080**. Try a
[follow preview](http://127.0.0.1:8787/?preview=follow&sound=off), the
[MAGI radar demo](http://127.0.0.1:8787/?panel=dashboard&message=cockpit&preview=radar&sound=off),
or the [chat emote faceoff replay](http://127.0.0.1:8787/?preview=faceoff).
Previews work without Twitch credentials and leave live goal totals alone.

![A fictional follower alert takes over the bottom strip](docs/screenshots/follow-alert.png)

Use a 1920×1080 Browser Source when available in your OBS build, or capture a
regular browser window at 100% zoom. The Browser Source path needs local
validation with your OBS build. Browser windows have been used for the tested
Linux capture path. See [OBS setup and performance](docs/platforms.md).

The release build embeds the web assets. The committed bundles are sufficient
to run an unchanged checkout. Install [ttfx](https://github.com/omacom/ttfx)
for the terminal animations. Audio visualization, player metadata, and
hardware readouts depend on your desktop services and hardware.

## Connect your Twitch channel

Register a Twitch application with this exact OAuth redirect URI.

```text
http://localhost:8787/auth/twitch/callback
```

Create the private settings file from the repository root, then open it in your
editor. The command below keeps an existing file intact.

```sh
(umask 077 && touch .twitch.local.json)
chmod 600 .twitch.local.json
```

```json
{
  "client_id": "<your Twitch application client ID>",
  "client_secret": "<your Twitch application client secret>",
  "channel": "<your Twitch login>"
}
```

Restart the server after creating or changing the settings, then start consent
at [localhost:8787/auth/twitch](http://localhost:8787/auth/twitch) while signed
in as the broadcaster. The overlay uses Twitch EventSub for alerts and
read-only chat. Reauthorize an older grant to enable the chat subscriptions.
See the [Twitch app registration guide](https://dev.twitch.tv/docs/authentication/register-app/).

The settings, refresh grant, local control token and radar ledger are ignored
by Git and should stay owner-only on the server. The listener accepts loopback
addresses only. Keep the OAuth callback exact, even when using an alternate
loopback listener for local testing. See [local control](docs/local-control.md)
for authenticated preview requests.

## Explore and configure

- [View pins, layout options, alerts and chat emote faceoffs](docs/usage.md)
- [Linux distros, Windows, OBS and performance](docs/platforms.md)
- [Local control API](docs/local-control.md)
- [Changelog](CHANGELOG.md) and [development notes](docs/README.md)

[MAGI stream goals](docs/usage.md#magi-stream-goals) turn subs into a fleet
and Bits into a brick wall. [Preview both boards](http://127.0.0.1:8787/?panel=goal&preview=goals&sound=off)
with fictional arrivals. Progress and leaders persist across restarts.
Use the [goal controls](docs/local-control.md#stream-goals) to change targets
or reset between streams. Keep the local goal file private.

## Develop

Use Node.js 26 for the JavaScript build and tests.

```sh
npm ci
npm run build:panel
npm run check:bundles
npm test
cargo clippy --release --locked --all-targets -- -D warnings
cargo test --release --locked
```

The frontend build regenerates both overlay bundles and both standalone HTML
demos. Rebuild the release server to serve new assets. Cargo can use
`--offline` when its locked dependencies are cached.

## Credits

The overlay’s animated artwork builds on bas3line’s ascii.rest. The terminal
uses xterm.js. Optional terminal effects come from the ttfx team’s Rust port
of TerminalTextEffects by ChrisBuilds. See [credits and third-party notices](THIRD_PARTY_NOTICES.md)
for upstream creators, licenses, and tools.
The original overlay code is available under the [MIT License](LICENSE).
