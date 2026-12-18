# Runbook: Monsters, spawning and melee combat (3D) + leftovers

- **Status:** done (2026-12-18: v0.2.0–v0.2.2 live; Brannoc 2D look + smithing continue in runbook 2026-12-18-smithing)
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
- [x] Q1 (slotTap helper; 3 tests, mutant red) one-tap bury: tapping bones in the inventory buries (Bury stays first in the menu) — agent: hud
- [x] Q2 (bandana good; bat_wing marginal — user to judge) redraw bat_wing + bandit_bandana icons so they read at 32 px — agent: graphics
- [x] Q3 (compact r≤64: full@10px → full@8px → first word) phone minimap: long area names at a smaller font, else a short name, never under the arrow — agent: graphics
- [x] Q4 (store.noteEvents publishes to onEvents: one channel for tick + action events) floating "+XP" over the player when burying (store-action events → 3D feedback) — agent: integrator

Phase G — gear (main decision on "Go": equipment system + weapon/armour shop for coins + rare monster gear drops;
smithing offered next since mines, furnace and anvil exist)
- [x] G0 (10 slots; 24 bronze/iron/steel + 5 leather = 29 items in core/equipment; save key `equipment`) equipment: slots, equippable defs with CombatBonuses + attackSpeedTicks, equip/unequip rules, bonus totals,
      starter gear set (bronze/iron tiers, original names) — agent: equipment
- [x] G1 (village_arms "Willowbrook Arms": bronze/iron/leather, buys back all gear; price = value × mult × stock factor 0.5–1.25; sell 40%; restock 1/50 ticks; save `shops`) shops: stock, restock, buy/sell from item values, wallet spend — agent: economy
- [~] G2 shopkeeper NPC `arms_trader` "Brannoc the armsman" (npc ✅ openShop intent; map ✅ (23,14); story ✅ arms_trader_greeting ("Let's trade." → openPanel 'shop:village_arms'); look key `banker` until graphics adds an arms_trader sprite) (Trade → shop id) placed in the village — agents: npc, map
- [x] G3 gear drops (goblin bronze 1/40, bandit iron 1/50, skeleton iron 1/60 + steel 1/200, wolf/boar leather 1/30; withGear helper) — agent: monsters
- [x] G4 wiring (equipment, shops slice, G4b: openShopId + openShop/closeShop/buyItem/sellItem, shopView, openShop + 'shop:<id>' routing, 3D setEquipment + arms_trader 3D look): player profile from worn gear, equip/shop intents, save v5 equipment slice — agents: integrator, persistence
- [x] G5 (EquipmentView/Panel tab, gearView one-tap equip + locked text, ShopView/ShopPanel full-screen on phone; layout unseen) HUD: equipment panel (worn + bonuses), shop panel, Wield/Wear in item menu — agent: hud
- [x] (G6a ✅ icons; G6b ✅ setEquipment + weapon swing + 3D arms_trader look; wiring added to integrator G4b; + arms_trader 2D sprite/3D look later) G6 3D held weapon/shield/armour colours on the figure + icons for the new items — agent: graphics

Leftovers (from 2026-10-08 runbook + 3D runbook)
- [x] L1 persistence (integrator dropped app callers; persistence may delete the shim later): option now @deprecated+ignored; integrator dropping app callers (in P2b); then persistence deletes shim — agents: persistence, integrator
- [x] L2 cook-pose rear hand: COOK_HOLD bx -9 by 15 — agent: animation
- [x] L3 minimap label: keep-out 6→10 px, dark backing, omit (not fade) region name when no clear spot; goldens re-recorded — agent: graphics. Note: phone minimap (r48) omits long names → ask user re shorter font
- [x] L4 FACING_REACH per facing — agent: animation (note: e2e labels are tile steps, not screen facings; idle/walk sprite still front/back+flip → needs graphics art if user wants more)
- [x] L5 MD cleanup: agent-progress archived+trimmed, 2026-10-08 runbook closed; 3D runbook log trim pending — main
- [-] ~/.claude config cleanup + HARD RULE in ~/.claude dirs — not reachable from this cloud session (user's Mac)

## Next step

Dispatch Q1 (hud), Q2+Q3 (graphics), Q4 (integrator), G0 (equipment) in parallel.

## Open questions / blockers

- Starting weapon: none exists (no smithing/shops). C2/C1 to propose (e.g. a starter bronze sword in the start kit).

## Log

Full log: docs/archive/runbook-monsters-combat-2026-12-18.md
- 2026-12-18 C0–C10 + L1–L5 done by core/combat/monsters/map/economy/prayer/persistence/integrator/hud/graphics/
  animation; checkpoints v0.1.10 0874806 and v0.2.0 fd16a11 live (Workers/CI/tag green). Save v4.
- Decisions taken by main without an answer: Spider Grove moved off the chest route (aggressive spiders vs lvl-1);
  coins under Skills totals (no player panel). Parked: 3D pile colour from URL icons (hash hue); heap +0.5 MB/toggle.
- 2026-12-18 user "Go" → Phase Q (all four defaults) + Phase G (equipment + shop + drops). Q1–Q4, G0 dispatched.
- 2026-12-18 v0.2.2 8670a8e live (Workers/CI/tag green). Next candidates for the user: smithing (mines+furnace/anvil exist), 2D arms_trader sprite, qa pass when user wants.
- 2026-12-18 G5 done (hud): tests + Close mutant red. Full tree lint/test(3111)/build green → v0.2.2 push. Phase G complete except a 2D arms_trader sprite (npc look = banker in 2D).
- 2026-12-18 G4b done (integrator): shop.test 5 + 3D tests, mutant red. Concurrency: hud touched store.ts (TabId dup) — told hud to stay in app/ui. integrator MEMORY 6.3 KB (slightly over).
- 2026-12-18 v0.2.1 260983f live. G6b done (graphics): gear3d 6 tests, mutant red, fixed tint-restore bug; test 3099 green. G4b (integrator) + G5 (hud) running.
- 2026-12-18 G4 equipment wiring done (integrator); npc prettier + npc.test fixed. Full tree lint/test(3088)/build green → v0.2.1 push.
- 2026-12-18 G6a done (graphics): 29 icons, MEMORY trimmed 9.8→5.1 KB; itemIconsEverywhere green; lesson promoted to .claude/agents/graphics.md (seen twice). Open: npc prettier + app npc.test 'both bankers exist' red (arms_trader_1).
- 2026-12-18 G3 done (monsters): 35 tests, 5-sigma rate test, mutant red. Full tree red only in app (integrator mid-edit: npc.test, equipment.test).
- 2026-12-18 G1 done (economy): 13 tests, restock mutant red. Told integrator shops slice is mandatory now (v5).
- 2026-12-18 G2 story done: 2 tests, mutant red. Wiring for integrator (shop round): NpcIntent openShop + story openPanel 'shop:<id>' → open shop panel.
- 2026-12-18 G2 npc done: new NpcIntent openShop {shopId}; REFERENCED_SHOP_IDS; 22 tests, mutant red. Needs: story greeting (dispatched), integrator+hud handle openShop, graphics arms_trader sprite (added to G6).
- 2026-12-18 G2 map done: arms_trader_1 at (23,14), north of the village road (no smithy/anvil in village); armsTrader.test, mutant red.
- 2026-12-18 G4a done (persistence): save v5 (equipment filled, shops absent → app slice default mandatory; told integrator). Fixture save-v4.json. G6a graphics icons + G2 npc/map dispatched.
- 2026-12-18 Q2/Q3 done (graphics): itemIconsShape + minimap phone tests, mutants red; test 2944/build green; sheets sent to user. graphics MEMORY 9.7 KB → trim in G6a.
- 2026-12-18 G0 done (equipment): gear.test 19, 2h mutant red; test 2942 green. Shop id agreed by main: `village_arms` ("Willowbrook Arms"). Dispatching G1 economy, G3 monsters, G4a persistence v5, G4 integrator; G2 npc/map and G6 icons after graphics Q2/Q3.
- 2026-12-18 Q4 done (integrator): buryFeedback.test 2 tests, mutant red; test 2940/build green. Note: action events don't reach audio yet (no bury sound).
- 2026-12-18 Q1 done (hud, ~?): test 2919 green; build red only from others' in-progress tests.
