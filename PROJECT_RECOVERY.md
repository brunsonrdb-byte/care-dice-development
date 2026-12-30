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

## Completed Git Commits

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

Latest commit: `f43ad76`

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

A local preview was requested. Preview server startup and browser loading
were blocked by orphaned processes on port 4173 and browser empty-response
errors. No browser verification has been confirmed yet.

## Resume Instructions

Ask Copilot to resume Care Dice modularization from `E:\CareDice2`.

Before new changes:

1. Check `git status`.
2. Read this recovery file.
3. Open `od91.html` and the relevant module.
4. Make one surgical change.
5. Test the result.
6. Commit the change.

