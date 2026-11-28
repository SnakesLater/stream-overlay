# Maintenance audit, 2026-11-17

The feature state was checkpointed as `f4714e1` before this cleanup. No new
art designs are implemented in this pass; the eight proposals are a backlog.

## Removed or simplified

- Unused direct `tower` and `tower-http` dependencies. Offline lockfile
  resolution drops tower 0.4.13, tower-http 0.5.2 and http-range-header 0.4.2:
  263 locked packages become 260, with no added/upgraded packages. The active
  transitive HTTP stack remains.
- Superseded generic Moon, Tokyo, Snow Train, Salt Flat and Volcano end
  generators. The authored wrappers and native combined card own those designs.
- Redundant fallback terrain branches after Fjord's dedicated mountain path.
  Its water return remains inside the Fjord branch so a generic terrain ridge
  cannot replace the shoreline with sky. A pixel comparison caught that
  dependency during cleanup, before deployment.
- Old result-discard bindings left over from the pre-EventHub sender API,
  indexed target iteration, dynamic four-byte PCM chunk iteration and an
  unnecessarily wide TTFX argument list. The chat-specific no-EOL flag remains
  active; effect grid dimensions are now grouped together.

Generated JavaScript shrinks from 666,962 to 663,070 bytes for the main panel
and from 504,478 to 500,586 bytes for the worker: **7,784 bytes total**. This is
a payload/source cleanup, not a measured CPU or battery saving.

## Kept deliberately

- All three PNG/WebM goal pairs: used by goals, reduced motion and video startup.
- IRC fallback: still needed for configurations with an older grant or failed
  chat subscriptions. Healthy EventSub on one laptop does not make it dead code.
- Explicit strip API effects and lazy terminal: the automatic ticker is gone,
  but the authenticated control contract still supports these jobs.
- Native Volcano and Salt Flat sources: inputs to the new combined card.
- Quote research: preserved as clearly marked drafts; active quote sources stay
  separate. Browser captures are ignored, not deleted from the user's machine.
- Historical reports and their original numbers: indexed by checkpoint so
  superseded viewports cannot be mistaken for the current layout.

## Reproducibility and handoff

Cargo.lock is now committed alongside package-lock.json. Package scripts
provide `npm test` and a read-only generated-bundle consistency check.
JavaScript module mode is explicit. CI runs locked Rust release tests,
strict Clippy, Node tests and bundle checks without Twitch credentials.
README, AGENTS.md, the changelog, documentation index, current-state handoff
and remaining-art table capture the decisions needed for the next feature.

The full 38-card before/after comparison renders three 1854×206 RGBA frames
per card with a fixed seed. All **114 frame hashes match**, including the
cached lettering/signs. The final Node suite retains 37 cases; the Rust
release suite has 25. Hardware/OBS and live service checks remain distinct
from these unit and pixel checks. Raw local comparison data is in
`/tmp/overlay-maintenance/art-pixel-comparison.json`.

The final locked release build is running on 8787. Live checks pass for the
four custom cards plus the old volcano alias, worker/fallback pixel parity,
DPR 2, hidden/reduced-motion handling and complete TTFX glyph alignment.
Served bundles match the checkout, all 11 EventSub subscriptions are connected,
and the private files remain ignored and owner-only. The documentation check
also found all 51 local links valid across 22 Markdown files.

## Remote CI follow-up

The feature and maintenance commits were pushed to `ui/chat-terminal-style`.
The first push run
ended immediately in `startup_failure`, with zero jobs and zero check runs.
Its registered workflow (422034432) has an empty name, path `BuildFailed` and
state `deleted`. This is not a failed test result: no runner or step started.
The YAML parses locally and both referenced action tags exist. GitHub gives
no specific validation error; the underlying cause is not established.
Remote CI remains unverified, while the local checks above passed. No account,
billing, repository visibility or Actions permission settings were changed.
