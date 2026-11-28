# Lagrang3 radar cockpit

The user selected the third displayed cockpit concept and requested that its
working name be removed. The initial untitled draft is saved at `c31c626`.
The user subsequently chose **Lagrang3**, now displayed with that exact spelling.
Work is on `feat/radar-cockpit`, from pushed `13f090f`. The preceding
mecha/Cyberdeck layouts remain available and saved at that checkpoint.
Focused commits are `01afc07` (badge/positive-event evidence) and `39dc689`
(cockpit, shared model, contact controller and regression tests).

## Naming follow-up

The chosen name is Lagrang3, displayed in the cached upper-left title. The
role legend and warming/stale status text move right to keep clear spacing.
The [named native capture](design/lagrang3-native.png) preserves the exact OBS
strip bounds. Existing `message=cockpit` / `skin=cockpit` URLs remain stable.
The original untitled source comparison and validation below are retained as
evidence of the first implementation. The naming follow-up also passes the
108 JS/39 Rust release tests, Clippy, bundle consistency and native matrix.

## Layout and behavior

The selected [source concept](design/radar-cockpit-reference.png) is adapted to
the existing 1854×206 artwork interior, at x33/y846 on the 1920×1080 OBS stage.
The source's taller presentation band does not change that contract. A 200px
circular scope is centered at (927,103) inside the strip. Curved plotting rails
and elliptical instrument bays surround it; there is no new camera outline.
All related measurements stay with GPU, CPU, PWR, RAM, MEM/storage or NET.
Actual stream uptime stays centered as TRAVEL. Unknown/offline/asleep/stale
states are explicit, with no invented readings, traces or viewer numbers.

`?panel=dashboard&message=cockpit` pins this draft. The existing
`?panel=art&scene=gauge&skin=cockpit` and `system-monitor` alias work too.
Automatic hardware returns now cycle cockpit, saved mecha, saved Cyberdeck,
about every 15 visible minutes. The older Twitch layouts retain their separate
29-minute fairness deadline. Hidden/covered time pauses deadlines; hardware
resets the regular Twitch deadline. No audio visualizer option was added.

## Audience and chatter signals

The inner scope retains anonymous dots from the aggregate viewer snapshot,
held for the appearance. The outer CHAT CONTACTS rail represents separately
observed recent chat/event contacts. It is not a list of identified watchers
and can differ from the viewer total. No usernames or viewer count are drawn.

Chat badges support mod/broadcaster, subscriber and sub-gifter evidence; the
IRC fallback now preserves badge tags too. Follow and identified gift events
can contribute follower/gifter evidence without additional API polling or OAuth
scopes. These are observations since this page loaded, not a historical roster.
Anonymous gifts never create a contact or reveal a supplied donor name.

Roles use live theme colors, with primary priority mod, sub, gifter, follower,
then neutral. An extra outline indicates overlapping roles. A small legend
identifies the colors. Badge evidence updates from the latest message; positive
event evidence expires independently. Contacts expire after 15 minutes, the
store holds at most 256, and each appearance draws at most 48 recent contacts.
Only per-page numerical keys and role bits reach the artwork worker; matching
user IDs stay in the controller's bounded memory. Display positions are
decorative, unrelated to location. Chat-clear/user-clear removes the associated
contacts without labeling someone a ban evader.

Contact and audience snapshots hold for each visit, avoiding arrival/departure
announcements. Offline/unknown stream state clears the visible contacts. The
planned spam/scam review rules, suspicious-user authorization, ban-evasion
signals and private operator controls remain future work; none was added here.

## Work budget

All three hardware skins share one demand-driven telemetry/history model.
GPU/I/O histories remain bounded at 48 visible samples. The cockpit caches a
DPR-sized static plate containing plotting rails, frames and static labels.
It rebuilds only for dimensions or relevant live-theme changes; readings and
contact changes reuse it. Inactive skins have no painter/timer. The cockpit
uses existing roughly 1Hz samples and has no independent animation loop;
reduced motion removes its scan line while preserving live values. Hidden,
covered and off-card monitoring stops through the existing controller.

These are verified work bounds, not battery-watt or battery-saving claims.
No continuous profiling was added to the production app.

## Visual QA

The first native capture found the lower GPU memory footer and the ends of
CPU thread bars crossing their curved bay outlines. The footer was moved
inward/upward and given explicit GiB units; the thread comb was narrowed.
The role legend was moved away from the lower plotting rail. The title from
the source is deliberately omitted as requested.

The final comparison, browser matrix and validation results are recorded in
[design QA](../design-qa.md) and the [current handoff](current-state.md).

## Validation and release

- 108 JavaScript cases, 39 Rust locked/offline release tests, release Clippy
  with warnings denied, both rebuilt bundles/consistency and embedded release.
- Native 1920×1080 candidate and served matrices: exact worker/fallback fixture
  pixels; no title or numeric audience label; real API data and asset hashes;
  static-plate reuse; hidden/covered/off-card stops; reduced motion, offline/
  missing/asleep states, DPR2, theme invalidation and legacy art alias.
- Preserved mecha/Cyberdeck pins also match exact worker/fallback pixels. Both
  TTFX rows retain 17,805 sampled ink pixels at y819–844 and y1054–1079; preview
  alert y816 remains. Successful matrices record no application page errors.
- Contact regressions cover current badges, independent role-evidence expiry,
  bounded storage, anonymous gifts, snapshot stability, moderation clears and
  artwork state free of raw user IDs/names. Static-plate tests verify reuse
  across readings/reduced states and rebuild on theme/DPR changes.
- The release was refreshed on loopback 8787 under the user's routine off-stream
  preference. Twitch confirms all 11 existing subscriptions connected; no new
  consent flow or scope was needed. Private files remain 0600/server-side and
  the exact registered OAuth callback is unchanged. The isolated listener stopped.

Evidence is in `/tmp/overlay-cockpit/` and the durable [native strip](design/radar-cockpit-native.png),
[comparison](design/radar-cockpit-comparison.png) and [detail](design/radar-cockpit-detail.png).
The in-app browser host was unavailable. One served browser session closed and
was repeated successfully; controlled cockpit stream fixtures are protected
from live metadata updates. Remote CI remains unverified with its earlier
startup issue; no speculative workflow change was made. CPU/battery savings
were not measured or claimed.

## Remaining choices

- Naming is complete: the user chose Lagrang3 after the untitled draft.
- The [mecha cockpit sketch](design/cockpit-mecha-future-reference.png) and
  [flight-deck sketch](design/cockpit-flight-deck-future-reference.png) are saved
  for future focused variants, not implemented in this batch.
- Suspected spam/scam review, Twitch suspicious-user permissions/events and
  ban-evasion/moderation presentation remain a separate future design scope.
- Battery/whole-OBS measurements and the remote Actions startup issue remain
  separate verification work, not evidence of an efficiency claim.
