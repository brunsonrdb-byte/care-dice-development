# Care Dice: notes for coding agents

Chibi virtual-pet dice game. Plain HTML, CSS and JavaScript with no build step.
Supabase handles accounts and multiplayer. `PROJECT_RECOVERY.md` has history.

## Rules
- A push to `master` publishes the live game (GitHub Pages). Do not push unless asked.
- Do not change the combat rules (`config.js`, `combat.js`, the battle SQL) unless asked:
  d20 each, higher roll deals the difference, 1% hard hit takes all HP and costs XP.
  Each roll is confirmed by the other player before the fight moves on. The server
  rolls the dice online, so keep the SQL and client rules in step.
- Do not edit `esp32-ui/`; it preserves the original device UI.
- Do not commit the untracked design folders and pages (`art/`, `anime-world/`,
  `design-asian-inspired/`, `roster-review.*`, `od91-test*`, lab pages).
- When a shipped asset changes, bump its `?v=` in `od91.html` and `CACHE_NAME` in `sw.js`.
- Art direction: cute chibi, East Asian anime style, nothing sci-fi in the phone UI.
- The account tag (3 characters, friend code) belongs to the account. The pet
  name belongs to one pet.

## Where things are
- `od91.html`: app state and startup; `ui.js`: screens
- `art-*.js`: creature art; `habitats.js`: arenas; `dice.js`: d20 skins
- `battle-scene.js`, `battle-scene.css`: battle screen and tutorial
- `care.js`, `storage.js`: care rules and saves
- `phone*.css`, `phone*.js`: phone layout, themes, settings
- `extras/`: retired habitat dice and grid battle screen, kept but not loaded
- `multiplayer.js`, `supabase-client.js`, `supabase/migrations/`: online play
- `updates.js`: Abandon Care and later additions
- `baby.js`, `baby.css`: locked baby screen mode
- `rotate.js`, `rotate.css`: landscape layout (`body.wide`) and the rotation lock

## Testing
Serve the repo root (`python -m http.server 4177`), open each page and read `#summary`:
`tests/guest-regression.html` (7), `tests/combat-regression.html` (10),
`tests/habitat-regression.html` (7), `tests/creature-regression.html` (31).
`tests/local-preview.html` runs the game offline (`?battle` for a practice match).
The tests and preview change browser storage for localhost.
