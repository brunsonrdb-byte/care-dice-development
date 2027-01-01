# Creature & Habitat Implementation Progress

Resume file for the work described in `CREATURE_CUSTOMIZATION_PLAN.md`.
Update after each milestone. No git is available in this environment, so
there are no commits; do NOT publish, deploy, or enable backend settings.

## Scope (from the request)
Creature variants, creature-specific care + play, naming, streamlined
selection, habitats grouped by archetype (every habitat selectable by every
creature). NOT growth. Preserve saves, combat, multiplayer.

## Architecture decisions
- `animals.js` (new): archetype -> type -> variant data, care wording, food
  ideas, play pools, SVG renderer (bear = approved-style reference),
  `findCreature`, `creatureProfile`, play-choice helpers, nickname cleanup.
- `habitats.js` (new, authored by a helper agent): `CARE_HABITATS` with
  `archetype`/`collection`, `groupedHabitats()`, `habitatById()`.
- `ROBOTS` stays legacy-only (used by social.js simulated peers) so
  multiplayer/radar behaviour is unchanged; animals live in `ANIMAL_ROSTER`.
- Save schema stays v3; additive optional fields only: `bot.nickname`,
  `bot.playChoice`. Old saves load with defaults. Appearance never changes
  decay rates, XP, cooldowns or combat numbers.

## Status
- [x] animals.js created (12 animal types, 74 variants, renderer)
- [x] habitats.js created by helper (152 habitats, validated in Node; not yet viewed in a browser)
- [x] wire scripts (od91.html, sw.js v10), creatures.js dispatch
- [x] storage migration (nickname/playChoice), care.js profile/play/care log lines
- [x] ui.js: picker (archetype tab + type chips), nickname field, rename, grouped habitat select, tap notices, "Battle Lobby"/"Return to Care"
- [x] tests/creature-regression.html written and passing (23 checks)
- [x] All suites pass in Chrome via `python -m http.server`: creature 23, habitat 5, guest 6, combat 11, catalog 10
- [x] Fixed bug found by tests: render() referenced `renameForm` as an implicit global; now uses `$()` lookups
- [x] Visual checks: picker at 390px, all 74 creature sprites, 24 sample habitats, care screen, rename form
- [x] Cache versions bumped (assets creatures-2, sw cache v11)
- [x] Sprite/animation polish (feedback round): turtles redrawn side-on with the head poking out the right; hamster cheeks shrunk; prick-ear dogs get rounded folded ears, bushy tails, bigger muzzle and tongue; sloth redesigned (sitting, fuzzy head, smile, blush, swaying arms, leaf); all eyes blink and glance; tails, ears, head tilt, nose twitch, throat pulse, paddling legs. CSS in styles.css ("creature idle motion"), per-creature phase via `--ad` in renderAnimalSvg, disabled for KO and `prefers-reduced-motion`. Assets creatures-3, sw cache v12; all suites still pass.
- [x] Feedback round 2: type chips now wrap (they were a hidden sideways scroll on desktop); sloth calmer (slow breathing, loose arms, right arm lifts a leaf to the mouth every ~15s); fox redrawn to the sticker reference (wide cheek-fluff face, big round eyes, blush, chest tuft, fuller tail); motion CSS moved to creature-motion.css (shared by game and lab); assets creatures-5, sw cache v14.
- [x] animation-lab.html: standalone page (loads only animals.js, styles.css, creature-motion.css). Type filter, size/speed, pause + time scrubber, layer toggles (eyes/tail/ears/head/body/extras), stage colour, mood, KO, focus panel; `#type=fox&id=fox_ember` deep links. Not cached by the service worker.
- [ ] Not verified: real-device phone test, tap/hop animation by eye, all 152 scenes individually
- [ ] Ideas not built: care-action reactions (eat/drink/happy hop), mood eyes (sleepy/happy), idle behaviours (yawn/scratch), pet-on-tap reaction
## Decisions / inputs needed from the user (review later)
- Proposed variants (flagged `proposed: true` in animals.js) are included and
  selectable; confirm whether to keep each.
- Archetypes not yet built: plants/fungi, aquatic, magical, alien, mechanical
  (legacy Sci-Fi/Nature/Magic/Alien robot packs remain as-is).
- Habitat tap effects/creature "notice" reactions are simple placeholders.
- Nickname rules chosen: max 12 chars; letters, digits, space, ' and -.
  Nickname is local-only (multiplayer still uses the 3-char callsign).

## Sloth chibi pass (design only)
- Before: head ~55% of height, long face, spiky fluff, tall arms, claws reached y=101 (clipped), leaf at x=99.
- After: head ~65%, rounder face (33x28), softer fluff, lower eyes (y=53) in a soft mask, small nose, blush cheeks, stubby arms; claws end at y<=93, leaf at x<=94 (no clipping). Stone slate darkened to #3f4a58.
- creature-motion.css unchanged. Asset version and cache name NOT bumped (waiting for approval); hard-refresh the lab.
- Regression suite: 23 passed, 0 failed.

### Sloth redo (match sticker reference)
- Removed the bumps on top: smooth rounded head, small cheek-fur tufts only. Closed happy-arc eyes (still blink), big cream mask, blush, small nose/smile, standing body with feet, both arms hugging a leaf at the belly. armMunch keyframes retuned (rotate ~58deg, scale .82) so the right arm lifts the leaf to the mouth. 23/23 tests pass; versions not bumped.

### Sloth v3 (Gemini sticker-sheet look)
- Sloth redrawn from the Gemini sticker-sheet SVG (gradient coat, soft fur-edged head, cream mask, arched happy eyes, W-smile, chest-tucked leaf, stubby arms/feet), scaled into the 100x100 box. Hands and leaf no longer animate (armMunch and the sloth arm rules removed); breathing, blink and head sway remain. Versions not bumped.

### Sloths removed
- Sloths scrubbed on request: roster is now 11 animal types / 68 variants; sloth habitats (12) and the sloth drawer removed; test count updated. A save holding a removed sloth falls back to the default robot via findCreature. Also repaired emoji text in animals.js that an earlier script had mis-encoded.

### Hamsters removed + kitsune fox (anime/oriental direction)
- Hamsters scrubbed (type, drawer, 12 habitats); roster now 10 types / 62 variants.
- Fox: big anime eyes (double catchlights, lash line, per-variant iris), red kumadori eye streaks and cheek whisker marks, forehead flame mark (not on Cross), two tails, twinkling gold sparkles. New CSS hooks: .sparkle, .mark, .tail.b. Frost fox gets blue eyes.
- Direction going forward: anime / East-Asian styling while testing. Versions not bumped.
