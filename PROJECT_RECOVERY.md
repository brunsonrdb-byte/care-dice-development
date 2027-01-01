# Care Dice Project Recovery

## Project Location

- New project: `E:\CareDice2`
- Original Orbital Dice Robots project: left separate

## Current Status

The original `od91.html` game is now split into smaller files. Protected combat
rules and values have not been intentionally changed.

## Modular Files

- `od91.html` - main HTML, app state, startup, and remaining UI wiring
- `styles.css` - complete game stylesheet
- `config.js` - protected rules and `GameRules`
- `combat.js` - combat, critical-grid, initiative, and turn logic
- `care.js` - care decay, needs, stations, XP, loyalty, and neglect
- `creatures.js` - skin pack, creature roster, and creature SVG rendering
- `storage.js` - save keys, v2/v3 migration, backup, and LocalStorage handling
- `social.js` - simulated radar, peer scanning, and peer selection
- `controls.js` - fixed button and control setup
- `ui.js` - main render and UI output
- `content-catalog.json` - editable creature and background content data
- `content-catalog.schema.json` - structure and field validation for the catalog

## Selected Git Milestones

This is a representative checkpoint list; use `git log` for the complete
history.

1. `fa75c41` - Initial Care Dice backup
2. `2de84a2` - Extract CSS into styles.css
3. `6949971` - Extract game rules into config.js
4. `1233ef6` - Extract combat logic into combat.js
5. `0897a14` - Extract care logic into care.js
6. `a931e72` - Extract UI rendering into ui.js
7. `8d0e363` - Extract creature packs into creatures.js
8. `27bbf9e` - Extract saving logic into storage.js
9. `47f76bd` - Extract radar logic into social.js
10. `f43ad76` - Extract controls into controls.js
11. `6758bfb` - Add Care Dice project recovery file
12. `4295a8d` - Add focused combat regression tests
13. `0486472` - Record multiplayer design goals
14. `7585865` - Record turn-based multiplayer preference
15. `32c44af` - Record asynchronous multiplayer requirement
16. `7f2fff1` - Record persistent rivalry battle design
17. `7339945` - Record deliberate 1v1 leave penalty
18. `f4d1175` - Record 1v1 forfeit win reward
19. `882fe0a` - Record phone-first shared server goal
20. `1eff976` - Record friend lobby and group match goals
21. `f834e28` - Record group battle departure behavior
22. `1114960` - Update recovery checkpoint history
23. `ccf2655` - Record lifetime creature handle design
24. `2df087b` - Record unique lifetime friend handle rule
25. `73b73d7` - Record friend handle reuse after death
26. `56f56a1` - Record account-level friend persistence
27. `7763c8f` - Record upfront social sign-in preference
28. `88bba6f` - Update recovery checkpoint history
29. `9bbd4d7` - Record phone-first chat privacy goals
30. `d57cce2` - Record temporary offline chat delivery
31. `dc950fa` - Record seven-day chat message expiry
32. `3473a01` - Defer push notifications from phone launch
33. `383e977` - Record backend options and local-first saves
34. Prototype lobby pause/resume, friend-code entry, ephemeral battle chat,
    and expanded creature families
35. Show care vitals and add family-themed play care
36. Add phone-sized pause-and-save battle control
37. Preserve the editable 30-creature and 60-scene catalog
38. Draft minimal Supabase multiplayer architecture (proposal)

## Current Progress

- Added a browser-based combat regression harness under `tests/`.
- The latest run passed 11 tests covering HP/die progression, die boundaries,
  critical thresholds, care-play loyalty/cooldown, grid composition, penalty
  effects/caps, safe tiles, and initiative order including tie rerolls.
- Run it by opening `http://127.0.0.1:4177/tests/combat-regression.html` while
  the local preview server is running.
- Added a catalog data file and schema for 30 named creatures and 60 named
  backgrounds. Most catalog concepts are not yet connected to the game.
- The local care screen has a saved habitat picker with simple illustrated
  garden, meadow, autumn forest, and desert scenes. The latter three use
  catalog IDs, but the picker does not dynamically load the catalog.
- Creature archetypes, individualized care and play, habitat customization,
  creature-neutral navigation, and the proposed implementation sequence are
  captured in [Creature Customization Plan](CREATURE_CUSTOMIZATION_PLAN.md).
- Run its integrity checks at
  `http://127.0.0.1:4177/tests/content-catalog.html` while the preview server
  is running.
- Fatal H-tile/permadeath behavior was not triggered by automated tests to
  avoid destroying the current save.
- Multiplayer brainstorming direction: asynchronous turn-based battles.
  Players can take their turns when available, leave the game, and resume
  later. Do not forfeit or kick a player just for being busy or offline.
- Long-idle 1v1 battles remain resumable until someone explicitly leaves.
- A saved 1v1 may be suspended when a player leaves range. While it is
  suspended, the player may use another arcade game but cannot care for or
  repair the creature, or join another battle, unless they fully leave the
  saved duel.
- Leaving a mobile group battle has no penalty; the leaver's creature exits and
  the remaining participants continue.
- Updated 1v1 leave rule: deliberately leaving counts as a match loss and
  deducts 20% of that battle's XP reward. Saving/pausing due to signal or range
  loss has no penalty. Reward timing and rounding are undecided.
- On a deliberate 1v1 leave, the rival wins and receives the normal win XP
  reward.
- Friend discovery should start with private friend codes/invites, not public
  matchmaking. Looking up a code sends a friend request that the recipient can
  accept or decline.
- After invited players accept a battle, open a battle chat lobby. Include a
  small floating chat control that can expand to a full-screen friend/general
  chat.
- Do not keep permanent saved chat records or transcripts for privacy. An
  undelivered message may be queued temporarily, deleted after delivery, or
  expire after seven days, whichever comes first. Hosting/provider request
  logging must also be checked to avoid retaining message contents.
- On first setup, a player selects a creature and locks a three-character
  alphanumeric handle/friend code to that creature until its death.
- The handle/friend code must be globally unique; if it is already taken, the
  player chooses another. It becomes available for reuse when that creature
  dies.
- With uppercase letters and digits there are 46,656 possible codes. A stable
  internal account ID may still be useful independently of this visible code.
- Friendships belong to the player account and persist when a creature dies.
  The next creature gets a new three-character handle, so the handle is
  separate from the stable account identity.
- Start players with guest accounts; Google and Apple sign-in are deferred.
  Guest multiplayer identities and local creature saves may be lost when
  browser data is cleared or the player changes devices.
- Future ESP32 account access will need a different approach, likely linking
  or pairing through the player's phone; this is not part of the current build.
- The radar becomes a simple lobby showing friends who appear online. Initial
  presence may follow an open/logged-in game page; mobile backgrounding and
  stale-presence behavior still need design.
- Push notifications are not needed for the initial build; they can be
  reconsidered later if wanted.
- Group matches beyond 1v1 should be resumable on mobile until a player
  deliberately leaves, with no leave penalty. A leaver's creature exits the
  match; the remaining participants continue.
- Current build target: players use phones to access the game and connect to
  one shared internet service for multiplayer.
- Save architecture preference: keep the main creature/care/game save in the
  phone's browser storage. The shared service should keep only multiplayer
  data: stable account IDs, friends/requests, unique handle reservations,
  lobby presence, persistent battle state/turns, and the temporary chat queue.
- Google/Apple sign-in should recover the player account and friend list, not
  automatically upload the full creature save. Losing a phone can lose that
  local save until an export/backup option is designed.
- Prefer a free hosting option; Render or a similar provider is under
  consideration for serving the website; production hosting and cost are
  still undecided.
- The persistent 1v1 is intended to support ongoing rivalries, such as
  coworkers taking turns during breaks.
- Phone-based gameplay is the current focus. ESP32 compatibility is only a
  future side note and should not drive current design choices.
- Supabase is the provisional backend target; the network protocol, production
  hosting arrangement, and cost are still undecided.
- Keep combat rules separate from phone UI and networking. Any future
  cross-platform reuse is a side benefit, not a current requirement.
- Provider comparison checked against official pages on 2026-12-30:
  - Supabase Free: $0; 50,000 monthly active users, 500 MB database, 5 GB
    egress, 2 million Realtime messages, 200 peak connections, and 500,000
    Edge Function invocations. Free projects pause after one week inactive
    and do not include automatic database backups. Pro starts at $25/month.
    Google and Apple sign-in are supported; Apple web OAuth secrets require
    rotation every six months.
  - Firebase Spark: $0 without a payment method; includes 50,000 monthly
    active users, 1 GB Firestore, 50,000 reads/day, 20,000 writes/day, and
    100 simultaneous Realtime Database connections. Deploying Cloud Functions
    requires the Blaze billing plan, although it includes a no-cost invocation
    quota.
  - Render: static sites are free. Free web services spin down after 15
    minutes idle and take about a minute to wake. Free Postgres expires after
    30 days, so it is not suitable as the sole permanent battle database.
- Provisional best fit for a small phone-first prototype: Supabase, because it
  combines Postgres, OAuth, Realtime, and Edge Functions.
- Decision: use Supabase as the provisional prototype backend target. No
  Supabase project has been created or configured; reassess before integration.
- Initial phone save data remains local. Use Supabase only for the minimal
  multiplayer/account data listed above. The free-tier inactivity pause and
  lack of automatic backups are accepted as prototype caveats, not as a
  production guarantee.
- Multiplayer implementation status: the combat and phone lobby flow are
  implemented as a local/simulated prototype. Supabase and cross-device
  matchmaking, invites, presence, battle synchronization, and real chat
  delivery are not configured yet.
- Prototype lobby behavior: private friend-code entry, radar scanning,
  simulated invite responses, selectable opponents, battle chat, saved battle
  resume, and deliberate 1v1 leave penalties are implemented in-browser.
- Development Supabase integration now loads the browser client, account
  sign-in/sign-up, handle reservation, friend requests, friend listing,
  1v1 invite creation, match refresh, and invite accept/decline controls.
  Local creature saves remain unchanged on-device.
- Development 1v1 turn synchronization now opens active matches, reconciles
  server snapshots every five seconds, submits attack/defense/critical-roll
  actions, and routes deliberate 1v1 leave/forfeit through the server RPC.
  Chat polling and production-ready account/provider configuration remain next.
- The web app now includes installable PWA metadata, a portrait standalone
  display mode, an app icon, and an offline app-shell cache. Multiplayer and
  account operations still require a network; PWA installation is the first
  phone entry path and is not a native App Store build.
- GitHub Pages deployment is enabled for the public development repository
  `brunsonrdb-byte/care-dice-development`; the workflow deploys the static PWA
  on pushes to `master`.
- Live HTTPS PWA:
  `https://brunsonrdb-byte.github.io/care-dice-development/od91.html`
- Live Supabase development project:
  `wwcaxoqrmyxwrmmwyxqo`
- Temporary friend and battle chat is wired to the in-memory chat UI. Sent
  messages use the authenticated RPC queue; polling fetches queued messages and
  acknowledgement deletes delivered rows. No chat transcript is stored locally
  or retained after acknowledgement/expiry.
- `supabase/tests/schema-proposal-chat.sql` passed against the disposable
  Supabase development database for general chat and active-match chat queue,
  recipient fetch, and acknowledgement/delete behavior.
- Scheduled cleanup is enabled in the development project:
  expired chat rows purge every five minutes, and terminal matches older than
  30 days purge daily at 03:15 UTC.
- `supabase/tests/schema-proposal-cleanup.sql` passed for expired-chat deletion,
  live-chat preservation, and expired-terminal-match deletion.
- Production account confirmation, password recovery, provider backups, and a
  production Supabase project remain intentionally not enabled. Development
  auth confirmation is separate and can be enabled for a later production
  environment.
- Development account recovery UI now supports password-reset email requests
  and signed-in password changes. Password recovery redirects use the public
  PWA URL allow list; email delivery still depends on the Supabase project's
  provider/SMTP configuration.
- Live recovery verification passed against the development Supabase project:
  disposable account creation, password-reset request acceptance, and signed-in
  password change. The disposable account was removed after testing.
- Guest onboarding uses Cloudflare Turnstile verification. The development
  Supabase project requires CAPTCHA configuration and anonymous sign-ins;
  the live flow still needs end-to-end testing. Existing sessions are
  preserved. An existing creature with an
  unavailable callsign is not overwritten; the player can retry or restore an
  existing email account. Guest recovery and cross-device transfer are not
  implemented.
- `tests/guest-regression.html` exercises mocked guest startup, session reuse,
  verification, error reporting, and existing-save conflict handling. It does
  not verify the live CAPTCHA or multiplayer service.
- Cross-account development verification passed for account signup/sign-in,
  active handle reservation, friend requests and acceptance, 1v1 invite
  acceptance, server attack/defense resolution, and forfeit/winner rewards.
  Disposable test accounts and matches were removed after the test.
- Battle UI has a phone-visible Pause & Save control; pausing is not a forfeit
  and does not apply the deliberate-leave XP penalty. Resume remains available
  from the hangar. The saved snapshot preserves a pending player defense or
  critical roll so resuming does not replay the previous attack.
- Expanded creature selection includes sci-fi robots, nature/plant creatures,
  magical creatures, and aliens. Each family has themed care station labels.
- Future creature art requirement: nature choices should have recognizable
  animal/plant bodies, and alien choices should have distinct non-human
  anatomy. Do not treat the current shared robot silhouette with different
  colors/ears as the final creature art; defer the full body-design pass until
  core care and battle systems are stable.
- The editable catalog currently has five entries in each of six creature
  categories (robot, classic pet, plant, wild animal, alien, and sea creature)
  and twelve scenes in each of five biomes. Names and descriptions live as
  data, separate from rendering and combat logic.
- Care step 1: the hangar shows clean/charge/oil meters and outstanding care
  needs using each family’s station labels. Play is a family-themed interaction
  that adds up to 3 loyalty, gives no XP, and has a 10-minute cooldown.
- Official comparison sources: [Supabase pricing](https://supabase.com/pricing),
  [Supabase Realtime pricing](https://supabase.com/docs/guides/realtime/pricing),
  [Supabase Edge Functions pricing](https://supabase.com/docs/guides/functions/pricing),
  [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google),
  [Supabase Apple sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple),
  [Firebase pricing](https://firebase.google.com/pricing),
  [Firebase Cloud Functions setup](https://firebase.google.com/docs/functions/get-started),
  [Render free plan limits](https://render.com/docs/free).

The recovery file will be kept current automatically as project milestones are
completed.

## Proposed Real Multiplayer MVP

Design status: the proposal and lobby RPC migration are applied to a separate Supabase development project.
The draft SQL/RLS migration is in `supabase/schema-proposal.sql`; it was
verified in `Care Dice Development` (project reference
`wwcaxoqrmyxwrmmwyxqo`) and has not been applied to any production project.
No client credentials or networking code has been added to the game yet.

### Scope and data boundaries

- Start with real asynchronous 1v1 friend matches. Add group battles after the
  one-on-one flow is secure and reliable; the eventual group cap remains eight
  total players.
- Keep the full creature save, care needs, customization, inventory, and local
  history on the player's phone. Supabase holds only the active handle,
  account-level friends, presence, active multiplayer matches, and undelivered
  chat messages.
- A match snapshot may contain only the battle-time state needed to resume and
  validate combat: participants, turn/version, HP, penalties, critical-grid
  state, and the pending action. It is not a cloud backup of the full save.

### Minimal data model

- Supabase Auth owns stable account IDs and Google/Apple sign-in. Avoid a
  profile table unless a concrete feature needs fields beyond the Auth ID.
- `active_handles`: one active three-character A-Z/0-9 handle per account;
  globally unique, released transactionally when that creature dies.
- `friend_requests`: requester, recipient, status, and timestamps.
- `friendships`: canonical account-ID pairs, independent of creature handles
  so friendships survive a creature's death.
- `matches`: status, mode, current turn owner, monotonically increasing
  `turn_version`, and the resumable battle snapshot.
- `match_participants`: account, match, locked-in handle-at-match-start, and
  invitation/active/finished/dead status. A 1v1 forfeit is a match outcome;
  group departure removes that participant while the remaining match continues.
- Clients have no direct participant-table access. The `get_match_snapshot`
  RPC returns a player's own full battle profile and only public combat stats
  for the opponent. During `await_critical_roll`, it also exposes the defender's
  grid and used tiles to both match participants; it hides that grid from the
  opponent before and after the critical-roll phase.
- `chat_queue`: sender, recipient, optional match, message body, creation time,
  and expiry. Delete on successful delivery or at seven days, whichever comes
  first. Do not create a permanent transcript table.
- Pending chat rows use a client message ID to make retries idempotent while
  queued. That ID is deleted with the message on delivery or expiry; there is
  no separate sent-message or delivery-history table.
- The SQL proposal enables RLS, permits only account- or match-scoped reads,
  and grants no direct client writes. Authenticated RPC drafts cover handle
  reservation/release, friend requests, 1v1 invites, server-rolled attack and
  defense, a visible critical-grid phase and server-rolled grid selection,
  sanitized match snapshots, forfeit/result acknowledgement, and temporary
  friend/battle chat.
  The proposal is not applied or connected to the game client.
- `match_actions` keeps only the recent action results needed for retry
  idempotency (a rolling 20 action versions). Once both players acknowledge a
  result, battle profiles and action results are cleared; terminal match
  metadata is proposed to expire after 30 days.
- Battle profiles contain only bounded fight-time values, not full creature
  saves. A player can still forge local level/progression before a match; the
  server can validate bounds and resolve later rolls, but cannot verify local
  progression without changing the local-save boundary. The inviter snapshot
  is taken when the invite is sent, so the future client must prevent care or
  progression changes until that invite is accepted, declined, or canceled.
- Use Supabase Realtime Presence for short-lived online status rather than
  storing durable presence rows. Mobile backgrounding and stale presence need
  a heartbeat/expiry policy.

### Trust, turn, and privacy controls

- Require an authenticated session for all multiplayer operations. Do not
  expose the Supabase service-role key in the browser.
- Enable RLS on every table. Deny direct client writes; authenticated database
  functions or Edge Functions must check `auth.uid()`, friendship/match
  membership, match status, and allowed state transitions before writing.
- Serialize battle actions transactionally: require the caller to own the
  current turn and provide the expected `turn_version`; reject stale or
  duplicate actions. The draft server functions generate initiative, attack,
  defense, and critical-grid rolls and resolve the protected combat rules. On
  a critical hit, the defender enters `await_critical_roll`; both participants
  can see that defender's grid and used tiles only until the defender submits
  the roll. PostgreSQL's `random()` is only a casual-game RNG, not suitable for
  adversarial or monetary fairness.
- Friend-code lookup is private and rate-limited to reduce enumeration of the
  46,656 possible handles. Apply account and IP/Edge Function throttling and do
  not reveal whether a guessed handle exists. Only the recipient can accept or
  decline a request. The draft's account limit is five attempts per ten
  minutes; it still needs IP/Edge Function throttling.
- Realtime notifications should signal that authorized state changed; fetch
  the actual match state through the authenticated, access-controlled path.
- Chat bodies are temporarily stored in the delivery queue to support offline
  delivery. App/function logs must not include message bodies. Provider backup,
  analytics, and request-log retention must be checked before chat is enabled;
  temporary queueing is not end-to-end encryption. The proposal caps messages
  at 1,000 characters and queues them for at most seven days; send limiting is
  30 messages per account per minute. Expiry and terminal-match cleanup need a
  scheduled server-side task.
- Keep completed match cleanup separate from local stats and XP. The server
  returns an idempotent result for the clients to apply locally; the proposal
  clears battle profiles after both sides acknowledge and removes terminal
  match metadata after 30 days.

### Decisions still needed before implementation

- Forfeit result uses the current prototype's 55-XP nominal win reward and an
  11-XP penalty (20%); reward application remains local, including the existing
  loyalty gate on win/KO recovery XP. Revisit these values before connecting
  the client if the intended rule changes.
- Define the local-save recovery/export story if a phone is lost. Sign-in alone
  will not restore the creature save under the local-first design.
- Review mobile presence expiry, chat encryption/retention, and completion
  cleanup before enabling real chat or match recovery.
- Handle release policy: trust the signed-in player's local death report so
  handles can be reused after offline deaths without uploading creature saves.
  The server will enforce account ownership, but cannot independently prove the
  creature died; a modified client could release its handle early.
- `supabase/tests/schema-proposal-smoke.sql` checks profile bounds, RLS, and
  client table/function grants. `supabase/tests/schema-proposal-critical-grid.sql`
  checks grid visibility before/during/after the critical phase, participant
  access, defender-only rolls, H-tile handle release, and retry idempotency.
  Both suites now pass against the `Care Dice Development` Supabase project.

## Protected Combat Rules

- BASE HP: 30
- HP per level: 8
- Starting die: D10
- Maximum die: D20
- Maximum level: 10
- Critical threshold: damage greater than 5
- Maximum attack/defense penalty: 4
- Initiative: D20
- Critical grid: 6x6
- Grid: 4 attack tiles, 4 defense tiles, 1 fatal H tile, 27 safe tiles

Do not change these rules until explicitly approved.

## Browser Testing Status

The game was opened successfully at `http://127.0.0.1:4177/od91.html`.
Manual smoke checks passed for startup, battle flow, radar scanning, save
persistence after refresh, repair care, family-themed station names, care
vitals, the play cooldown/reward, pause without a forfeit, and resuming a saved
battle while awaiting defense. A focused browser regression page is
available at `http://127.0.0.1:4177/tests/combat-regression.html`; the latest
run passed all 11 checks.
The content catalog integrity page is at
`http://127.0.0.1:4177/tests/content-catalog.html`; the latest run passed all
10 checks.

## Creature & Habitat Update

`animals.js` (12 animal types, 74 variants, per-type care and play, SVG
renderer) and `habitats.js` (152 habitats grouped by archetype, selectable by
any creature) sit beside the legacy `ROBOTS` roster, which still drives
multiplayer and simulated peers. Saves gained optional `nickname` and
`playChoice` fields (schema stays v3). Growth is not implemented. See
`CREATURE_IMPLEMENTATION_PROGRESS.md` for status and open decisions.
`tests/creature-regression.html` covers it; all test pages passed on the latest run.
## Launch build (cozy phone UI and real multiplayer)

- 48 approved chibi creatures, habitat dice (`habitat-dice.js`), two-sided
  battle (`phone-battle.js`). The original device UI is preserved in `esp32-ui/`.
- `multiplayer.js` handles the Battle Lobby (friend codes, requests, challenges,
  chat), 4-second polling and applying match results once.
- `supabase/migrations/202612310900_launch_multiplayer.sql` adds friend-request
  listing and friend creature looks. Apply before publishing.
- Supabase dashboard: enable anonymous sign-ins, and the Turnstile widget must
  allow the Pages domain.
- `tests/local-preview.html` runs offline; `?battle` starts a practice match.
- The welcome screen offers email account, log in, or guest. Saves are stored
  per user on the device (`SaveStore.owner`); they do not yet sync between phones,
  and there is no password reset.

## Status at 2027-01-01 (recovery point `recovery-2027-01-01`)

Live at https://brunsonrdb-byte.github.io/care-dice-development/od91.html
(service worker cache `care-dice-shell-v25`).

Added since the launch build:

- Accounts, Abandon Care, theme colours, particle toggle, underwater habitats
  and home screen install.
- Lobby player list with online status and Add friend; iPhone notch spacing.
- The account tag (friend code) now stays with the account across pets. Pet
  names belong to one pet. The clock setup screen was replaced by device time.
- Regressions: guest 7, combat 11, habitat 7, creature 28.
- All migrations in `supabase/migrations/` are applied.

Open items:

- Not yet tested on two real phones.
- No password reset, no save sync between phones, no push notifications.
- Parked: paid custom habitats, ESP32 companion (see `DESIGN_PARKING_LOT.md`).

Next phase: use a local Ollama model to save tokens (`AGENTS.md`, `TASK.md`).

To return to this point: `git switch -c restore recovery-2027-01-01`. Untracked
design files and a git bundle are in `E:\CareDice2-recovery\2027-01-01\`.
Supabase data and saves on phones are not part of the recovery point.

## Resume Instructions

Ask Copilot to resume Care Dice from `E:\CareDice2`.

Before new changes:

1. Check `git status`.
2. Read this recovery file.
3. Open `od91.html` and the relevant module.
4. Make one surgical change.
5. Test the result.
6. Commit the change.

