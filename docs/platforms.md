# Platform setup and performance

| Environment | What you can use |
|---|---|
| Omarchy / Arch Linux | The Linux server, Chromium window capture, and the original Omarchy theme integration. |
| Debian / Ubuntu, Fedora, other Linux distros | The same Linux server and web overlay. Desktop audio uses a PulseAudio-compatible server and player metadata uses MPRIS. Sensor availability varies by kernel and hardware. |
| Windows with WSL 2 | A Linux server in WSL with a Windows browser or OBS as the viewer is a compatibility path to try. Windows desktop audio, media metadata and hardware readings need separate integration. |
| Native Windows or macOS | The standalone browser demos are available. A native full server is outside current platform support. |

## Linux dependencies

Use a current stable Rust toolchain from [rustup](https://rustup.rs/) or your
distribution. Install the build packages for your distro.

| Distribution | Build packages | Audio tools for a full desktop setup |
|---|---|---|
| Arch / Omarchy | `sudo pacman -S --needed base-devel pkgconf openssl` | `sudo pacman -S --needed libpulse` |
| Debian / Ubuntu | `sudo apt install build-essential pkg-config libssl-dev` | `sudo apt install pulseaudio-utils` |
| Fedora | `sudo dnf install gcc pkgconf-pkg-config openssl-devel` | `sudo dnf install pulseaudio-utils` |

For terminal animation, install [the upstream ttfx CLI](https://github.com/omacom/ttfx/releases),
or build it with `cargo build --release --locked` in its source checkout and put
the resulting `ttfx` binary on `PATH`. Use `command -v ttfx pactl parec stdbuf`
to check availability. GNU coreutils provides `stdbuf`.

Start the server with `cargo run --release --locked` from the overlay checkout.
For the full feature set, start it as the logged-in desktop user so it can
reach the user audio server and session D-Bus.

- **Spectrum and cockpit audio.** Use PulseAudio or PipeWire with its
  PulseAudio service. Run `pactl get-default-sink` and
  `pactl list short sources`. The overlay captures the default sink's
  monitor and leaves the spectrum idle if there is no monitor. Microphone
  input is never selected as fallback.
- **Now playing.** An MPRIS-compatible player on the same session D-Bus
  provides title, artist and playback status. Set `TTFX_MPRIS_PLAYER` to
  prefer a player suffix when several players are present.
- **Hardware and network.** The Linux collectors use kernel counters and
  device interfaces under `/proc` and `/sys`. NVIDIA readings additionally
  depend on NVML and an active device. Unavailable readings show as such.
  Sensor and driver setup depends on your distribution and hardware.
- **Theme.** A fresh install has a built-in palette. Set `OVERLAY_THEME_FILE`
  to a TOML theme file on any distro. Include `background` and `foreground`
  as hex colors, with optional `accent` and `color0` through `color15`.
  With no explicit path, Omarchy's theme is detected under
  `${XDG_STATE_HOME:-$HOME/.local/state}/omarchy/current/theme/colors.toml`.

## OBS setup

Set the OBS Base (Canvas) Resolution to **1920×1080**. For an OBS build with
Browser Source, add a source pointing at `http://127.0.0.1:8787/`, set its
width and height to 1920 and 1080, and test a pinned view followed by an alert.
Use Interact if sound is blocked by autoplay and route the source audio
through OBS if needed. See the [OBS Browser Source guide](https://obsproject.com/kb/browser-source).

For window capture, open the overlay in a hardware-accelerated browser at
100% zoom. Use a 1920×1080 **content area**, and exclude browser chrome in OBS.
On Wayland, use PipeWire screen/window capture. On X11, use the available
window capture source. For audio, capture the appropriate desktop output in
OBS and verify that the cue is heard once. The overlay's spectrum reads the
server's monitor source independently of the OBS mixer.

## Windows

### Try the overlay with WSL 2

1. Install Ubuntu in WSL 2 (`wsl --install -d Ubuntu` in PowerShell on a new
   WSL installation). Put your checkout under the Linux home directory, so
   private files use Linux permissions.
2. From Ubuntu, install the Debian / Ubuntu build packages and Rust. Start
   with `TTFX_AMBIENT=0 cargo run --release --locked`. Install the Linux
   `ttfx` CLI in WSL for terminal animations.
3. From a Windows browser, open `http://localhost:8787/`. If it loads, use
   the same URL in Windows OBS or capture that browser window. Start Twitch
   consent from the Windows browser at `http://localhost:8787/auth/twitch`.
   The callback uses the same forwarded port.
4. Preview an alert and check that video and cue audio reach OBS. Browser cue
   audio plays on Windows. The spectrum requires a monitor inside WSL,
   and MPRIS reads WSL session players. WSL hardware and network readings
   describe the Linux guest where available. Expect partial telemetry.

This configuration needs verification on an actual Windows machine.
If localhost fails, check for a port conflict and consult
[Microsoft's WSL networking guide](https://learn.microsoft.com/windows/wsl/networking).
Keep the service on loopback.

### Preview the browser-only demos

To preview the simulated Theme Deck and cassette console on Windows or
macOS with Python 3 installed, run a loopback static server from the checkout.
On Windows use `py -3` in place of `python3`.

```sh
python3 -m http.server 8790 --bind 127.0.0.1 --directory web
```

Open [Theme Deck](http://127.0.0.1:8790/theme-deck.html?clean) or
[the cassette console](http://127.0.0.1:8790/console-demo.html). These pages
run on simulated data.

### Path to native Windows support

1. Gate Linux-only providers at compile time. Keep Twitch, the loopback
   HTTP server, browser rendering and core tests portable, exposing
   unavailable readings until platform providers are installed.
2. Implement owner-only storage using Windows user ACLs. Port credential
   permission checks and the local control helper. Keep the existing
   callback URI and loopback origin checks.
3. Add Windows audio via WASAPI loopback, media metadata via Windows
   media-session APIs, and Windows providers for host telemetry. Qualify a
   native ttfx build or a compatible terminal-effect producer.
4. Add a Windows release build and test job. Validate OBS 1920×1080,
   OAuth through localhost, cue routing, desktop capture and installer
   filesystem permissions on Windows before advertising native support.

## Will it run on an older PC?

Start with an accelerated browser, one visible overlay and a simple pinned
view. A dedicated GPU is optional if the integrated GPU can accelerate the
browser and OBS has enough encoder headroom. CPU requirements depend on the
scene, display refresh rate, and whether OBS, encoding or a game is sharing the
machine. See [OBS system requirements](https://obsproject.com/kb/system-requirements/).

One historical 1920×1080 release-build sample used accelerated Chromium on an
AMD integrated GPU with a 60 Hz ceiling, excluding OBS. Across five active
views the server used about **6% of one CPU core**, the browser renderer
**38–56%**, and the browser GPU process **17–31%** of one CPU core. GPU process
figures are CPU time consumed by that process. The hidden sample recorded
**0.4% server, 0% renderer and 0.7% GPU-process CPU**. These short snapshots
exclude OBS, encoder, game and standalone helper processes. They do not
establish minimum CPU/RAM, ARM support, or battery life. See the
[historical measurement methodology](performance-review-2026-11-17.md).

For a low-end test, start with `TTFX_AMBIENT=0`, keep the 1920×1080 layout,
and set the OBS source and output to 30 FPS where appropriate. Use a clock or
quote pin first, then test an animated scene, spectrum and alert while
recording under a representative workload. Check OBS Stats for rendering and
encoding lag. Reduced motion also limits decorative activity. Leave optional
GPS/map services off unless you need them. The browser is the largest measured
part of the example, so compare acceleration and scene choices before
changing the server.
