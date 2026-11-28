# Overlay working agreements

- Run and test Rust in release mode. Do not infer performance from debug builds.
- Work on a feature branch; preserve unrelated user edits and quotation research.
- Keep the 1920×1080 OBS contract, panel pins, preview alerts and registered
  `http://localhost:8787/auth/twitch/callback` exact. The listener stays loopback.
- Keep Twitch configuration, refresh grants and the control token gitignored,
  owner-only, server-side and out of logs. Never put tokens in frontend assets.
- Preserve the approved look and cadence unless the task requests a visual change.
  Pause new animations with the existing hidden/reduced-motion controls.
- Rebuild both JavaScript bundles after bundled-source edits. Rebuild the release
  server to serve them. Routine design work is off-stream: do not gate ordinary
  restarts on goal snapshots. Check/preserve goal totals when the user mentions
  them, says the session is live, or the task directly affects goals/session state.
- `npm test`, `npm run check:bundles`, `cargo test --release --locked` and
  `cargo clippy --release --locked --all-targets -- -D warnings` are the standard
  checks. Use `--offline` for Cargo when dependencies are already cached.
- For layout/artwork changes, also inspect relevant pinned views at 1920×1080,
  preserve complete TTFX glyph rows, and check worker/fallback and visibility.
- Label estimates and isolated-browser CPU samples honestly; no battery-saving
  claims without battery measurements. Use optimized builds and matched samples.

Use README.md for setup, docs/current-state.md for the saved handoff, and
docs/art-polish-next.md when working on the remaining landscapes. Dated reports
are historical evidence, not necessarily the current layout specification.
