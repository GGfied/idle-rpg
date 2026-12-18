# Runbook: Monsters, spawning and melee combat (3D) + leftovers

- **Status:** in progress
- **Started:** 2026-12-18 SGT
- **Last updated:** 2026-12-18 SGT
- **Owner:** main session (cloud session, 2 cores)

## Goal

Monsters that spawn, wander, aggro and respawn, and OSRS-like melee combat against them, playable in the 3D world.
Plus the leftover open items from earlier runbooks.

## Decisions

- **All monsters** (user 2026-12-18): starter set lvl 1–10 near spawn (chicken, rat, cow, goblin, giant spider) and a
  tougher lvl 15–30 area (wolves, bandits, skeletons). Original names allowed to echo OSRS archetypes; no Jagex assets.
- **3D only** (user): monsters render in the 3D world; the 2D world stays combat-free (no 2D monster art).
- **Death** (user 2026-12-18: "nothing for now, just spawn at save point"): no penalty, keep everything; respawn at the
  respawn/home point with full HP (read as the game's spawn point; user may mean last-save position — asked).
- **Depth** (user 2026-12-18): "just hand/weapon combat with damage for now; range/magic/others later". Melee
  only, fists or a wielded weapon, hit/miss + damage from levels and gear, attack speed, XP to Attack/Strength/Defence
  + Hitpoints, loot + bones. No attack-style selection, no ranged/magic yet.
- Boundaries (CLAUDE.md): combat never imports monsters; shared shapes in `core/contracts`; `app/registry.ts` connects.
  Coins are a wallet (`features/economy`, new) — never an item. Bones bury via `features/skills/prayer`.
- QA parked (user, 3D runbook); push to `main` after every green checkpoint and notify the user.

## Tasks

Phase C0 — shared base
- [x] C0 contracts (minimal melee; combat.ts, resolveDrop; 19 tests): CombatProfile, CombatantRef, TargetSource, DropTable, RespawnPoint — agent: core

Phase C1 — features (parallel, after C0)
- [x] C1 combat: formulas, session/tickCombat, rollDrops, 10 events, save slice COMBAT_SESSION_DEFAULT; XP 4 Str + 4/3 HP per dmg (fractional) — agent: combat
- [x] C2 (10 monsters, 13 new items, tickMonsters, createMonsterTargets, rollMonsterDrops, save key `monsters`) monster defs (all), AI (idle/wander/aggressive/leash/flee), spawn tables, respawn timers, drop items (bones,
      hides, feathers, raw meat…) — agent: monsters
- [x] C3 (SPAWN_ZONES, zoneTiles, RESPAWN_POINT (18,15); 5 new areas + Spider Grove) spawn zones: starter zones near spawn + a lvl 15–30 area — agent: map
- [x] C4 wallet: add/spend/balance, coinsChanged {delta,total}, save key `wallet` default {coins:0} — agent: economy
- [x] C5 buryBones (bones 4.5, wolf_bones 9, big_bones 15; 2-tick delay), itemOptions 'Bury' — agent: prayer. Wiring: integrator Bury intent + app/integration.test bone ids; hud item menu

Phase C2 — wiring
- [x] C6 GameState + systems (movement→monsters→combat→…) + SAVE_SCHEMA v4 + intents attackMonster/examineMonster/buryItem — integrator; C6a persistence ✅ save v3→v4 (monsters/wallet defaults in migration, combat via slice defaultValue)
- [x] C7 3D (monsters3d + monsterHooks3d; player attack anim; bury xpGranted): real MonsterHooks (spawn/move/attack/menu), player attack anim + hit splats — agent: integrator
- [x] C8 HUD: CoinBalance in Skills panel, TargetBox (3 s linger), Bury first in item menu — agent: hud (🔧 layout unseen)

- [x] C9 13 monster drop icons via gen_items.py (sheet /tmp/shots/monster-icons.png; bat_wing/bandana weak at small size) — agent: graphics
- [x] C10 Spider Grove → (46,1)-(58,8), ≥7 from paths; aggressive-zone ≥6 test (mutant red) — was: move Spider Grove ≥6 tiles from routes/facilities (aggressive lvl-8 spiders pulled lvl-1 players off the chest route) — agent: map. Main decision: safer default; user was asked earlier, no answer.

Phase Q — small follow-ups (user 2026-12-18: "Go" = yes to all suggested defaults)
- [ ] Q1 one-tap bury: tapping bones in the inventory buries (Bury stays first in the menu) — agent: hud
- [ ] Q2 redraw bat_wing + bandit_bandana icons so they read at 32 px — agent: graphics
- [ ] Q3 phone minimap: long area names at a smaller font, else a short name, never under the arrow — agent: graphics
- [ ] Q4 floating "+XP" over the player when burying (store-action events → 3D feedback) — agent: integrator

Phase G — gear (main decision on "Go": equipment system + weapon/armour shop for coins + rare monster gear drops;
smithing offered next since mines, furnace and anvil exist)
- [ ] G0 equipment: slots, equippable defs with CombatBonuses + attackSpeedTicks, equip/unequip rules, bonus totals,
      starter gear set (bronze/iron tiers, original names) — agent: equipment
- [ ] G1 shops: stock, restock, buy/sell from item values, wallet spend — agent: economy
- [ ] G2 shopkeeper NPC (Trade → shop id) placed in the village — agents: npc, map
- [ ] G3 rare gear drops on monster tables — agent: monsters
- [ ] G4 wiring: player profile from worn gear, equip/shop intents, save v5 equipment slice — agents: integrator, persistence
- [ ] G5 HUD: equipment panel (worn + bonuses), shop panel, Wield/Wear in item menu — agent: hud
- [ ] G6 3D held weapon/shield/armour colours on the figure + icons for the new items — agent: graphics

Leftovers (from 2026-10-08 runbook + 3D runbook)
- [x] L1 persistence (integrator dropped app callers; persistence may delete the shim later): option now @deprecated+ignored; integrator dropping app callers (in P2b); then persistence deletes shim — agents: persistence, integrator
- [x] L2 cook-pose rear hand: COOK_HOLD bx -9 by 15 — agent: animation
- [x] L3 minimap label: keep-out 6→10 px, dark backing, omit (not fade) region name when no clear spot; goldens re-recorded — agent: graphics. Note: phone minimap (r48) omits long names → ask user re shorter font
- [x] L4 FACING_REACH per facing — agent: animation (note: e2e labels are tile steps, not screen facings; idle/walk sprite still front/back+flip → needs graphics art if user wants more)
- [x] L5 MD cleanup: agent-progress archived+trimmed, 2026-10-08 runbook closed; 3D runbook log trim pending — main
- [-] ~/.claude config cleanup + HARD RULE in ~/.claude dirs — not reachable from this cloud session (user's Mac)

## Next step

Dispatch Q1 (hud), Q2+Q3 (graphics), Q4 (integrator), G0 (equipment) in parallel.

Older: 
Waiting on the user: one-tap bury?; redo bat_wing/bandana icons?; phone minimap long names (smaller font/short name?); +xp float on bury. Next feature candidates: weapons/gear source (smithing, shop or drops) so combat isn't fists-only.

Older: 
When integrator P2b (app/, store.ts) finishes: C6 integrator wiring (combat+monsters+wallet+bury+drops+3D hooks) with persistence save bump in the same round; then hud C8; then checkpoint push.

Old: 
Dispatch C0 (core) + L1 (persistence) + L2/L4 (animation) + L3 (graphics) in parallel; main does L5.

## Open questions / blockers

- Starting weapon: none exists (no smithing/shops). C2/C1 to propose (e.g. a starter bronze sword in the start kit).

## Log

- 2026-12-18 v0.2.0 fd16a11 pushed + live (Workers/CI/tag green).
- 2026-12-18 C7 done (integrator, ~8 min): 13 tests, mutant red. Whole tree lint/test(2916)/build green → v0.2.0 push. Open for user: one-tap bury?; +xp float for bury not wired; bat_wing/bandana icons weak.
- 2026-12-18 C8 done (hud): 5 tests, mutant red. No player panel exists → coins under Skills totals. Tap on bone opens menu (Bury first), not one-tap bury — ask user.
- 2026-12-18 C9 done (graphics): itemIcons 252 + groundItems 20 green, mutant red. Icons 4–13 KB → URL not data URL, so 3D pile colour falls back to hash hue (park).
- 2026-12-18 C10 done (map): world 75 tests green. Whole tree mid-edit (groundItems.test 28 red = graphics icons in progress; monsters3d.test mock = integrator in progress).
- 2026-12-18 C6 done (integrator, ~?): combatIntegration 4 tests, wallet mutant red; tsc/lint/build green; itemIconsEverywhere 28 red (no icons) → C9. depositChest.test given high combat level (qa-owned) — revisit after C10. C7/C8/C9/C10 dispatched.
- 2026-12-18 checkpoint v0.1.10 0874806 pushed + live. C6a done (persistence, ~1 min): v4, fixture save-v3.json, mutant red. C6 integrator running (told the v4 SAVE_SCHEMA requirement).
- 2026-12-18 L2/L4 done (animation, ~21 min, CPU gate blocked by load), P2b done (integrator, ~21 min: WorldScene DESTROY listeners, Phaser noAudio, visibilitychange capture; heap still ~+0.5 MB/toggle — not app listeners, suspect render/Phaser textures). Full tree lint/test(2844)/build green → checkpoint v0.1.10.
- 2026-12-18 C3 done (map): 6 zones (starter 19 → crypt 162 tiles from spawn), 74 world tests, collision mutant red; Spider Grove 2 tiles from y15 path (aggressive spiders near a path — tell user).
- 2026-12-18 C5 done (prayer): tests + 3 red under mutant; test 2833 green; build red only from map's in-progress spawnZones.test.ts.
- 2026-12-18 C4 done (economy, ~4 min): 5 tests, clamp mutant red, build green.
- 2026-12-18 C2 done (monsters, ~12 min): 34 tests, leash mutant red; flat files (lint bans ../ and own-alias); raw_chicken/raw_beef referenced from cooking; extra kinds insect/flyer (graphics keywords spider→quadruped, bat→bird ok). C3 map dispatched.
- 2026-12-18 C1 done (combat, ~6 min): 22 tests, mutant red; full test 2810 green; build timed out under load (re-check at checkpoint). Open: equipment CombatBonuses/weapon speed not exposed → integrator passes zeros/speed 4 (fists) for now; progression must accept fractional XP (verify in C6).
- 2026-12-18 P2a done (graphics): see 3D runbook.
- 2026-12-18 L3 done (graphics, ~6 min): 3 tests, 2 mutants red; screenshots /tmp/shots/minimap-label-{before,after}.png viewed by main (desktop label clear of arrow on dark backing; phone label omitted). C4 economy dispatched.
- 2026-12-18 L1 (persistence): deprecated shim; callers store.ts:196, runtime.ts:72, prefs.test.ts → integrator (added to P2b). Whole-tree lint/build red only from in-progress render/minimap.test.ts (graphics L3).
- 2026-12-18 C0 done (core): @core/contracts combat.ts (CombatProfile, CombatBonuses attack/defence/meleeStrength, TargetSource, DropTable, resolveDrop); contracts can't import core/utils. C1 combat + C2 monsters dispatched; C3 map/C4 economy/C5 prayer queued for CPU.
- 2026-12-18 user: fix leftovers now except testing/qa → P2a graphics + P2b integrator dispatched.
- 2026-12-18 user narrowed depth to basic melee; told core (C0 running). Death: respawn at save point, no penalty. L5: agent-progress trimmed 9.2→5.5 KB (archive), 2026-10-08 runbook closed → done/.
- 2026-12-18 runbook created. User: "all monsters", "3d", plus leftovers from the md files.
