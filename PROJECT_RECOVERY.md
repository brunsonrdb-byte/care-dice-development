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

## Current Progress

- Added a browser-based combat regression harness under `tests/`.
- The latest run passed 9 tests covering HP/die progression, die boundaries,
  critical thresholds, grid composition, penalty effects/caps, safe tiles, and
  initiative order including tie rerolls.
- Run it by opening `http://127.0.0.1:4174/tests/combat-regression.html` while
  the local preview server is running.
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
- Require Google or Apple sign-in before a player starts. Exact provider
  support is not yet selected.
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
  consideration, but no provider or cost has been selected.
- The persistent 1v1 is intended to support ongoing rivalries, such as
  coworkers taking turns during breaks.
- Phone-based gameplay is the current focus. ESP32 compatibility is only a
  future side note and should not drive current design choices.
- The backend technology, network protocol, hosting provider, and cost are
  still undecided.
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
  combines Postgres, OAuth, Realtime, and Edge Functions. This is a
  recommendation only; no provider has been selected or configured.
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

The game was opened successfully at `http://127.0.0.1:4174/od91.html`.
Manual smoke checks passed for startup, battle flow, radar scanning, save
persistence after refresh, and repair care. A focused browser regression page
is available at `http://127.0.0.1:4174/tests/combat-regression.html`; the latest
run passed all 9 checks.

## Resume Instructions

Ask Copilot to resume Care Dice modularization from `E:\CareDice2`.

Before new changes:

1. Check `git status`.
2. Read this recovery file.
3. Open `od91.html` and the relevant module.
4. Make one surgical change.
5. Test the result.
6. Commit the change.

