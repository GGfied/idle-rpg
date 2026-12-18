# Runbook: Tutorial quests + progression systems

- **Status:** done
- **Started:** 2026-12-19 SGT
- **Last updated:** 2026-12-19 SGT
- **Owner:** main session

## Goal

User: "tutorial quests to learn/unlock skills… quest progression… without quests or achievements there's no motivation."

## Decisions (user 2026-12-19)

- Tutorials teach + reward, no skill locks (RuneScape style; old saves unaffected).
- Motivation: quest storyline chain, achievements, HUD goals tracker, quest-point unlocks. All four.
- First batch: one short tutorial quest each for Woodcutting, Fishing, Cooking, Mining, Smithing, Combat, Prayer +
  the four systems; storyline starts with 2-3 quests.
- Original names/text; locked things visible with exact requirement; coins via wallet; every save slice defaultValue.
- qa excluded (user); "code done" wording.

## Tasks

- [x] B1 features/achievements (applyEvents, achievementList, titles, save slice `achievements`) — achievements (mutant red)
- [x] C4 51 achievements (4 secret, 7 titles); events itemGained/monsterKilled/bonesBuried/prayerRecharged/coinsEarned/locationVisited + ctx flags all_tutorials_done, full_bronze_set — achievements (mutant red; wording now names the exact item counted)
- [x] U1 Achievements as Quests sub-tab, toast, title picker, goals card; .chat-toggle no backdrop-filter — hud (mutant red; screenshots viewed by agent)
- [x] S3 achievementUnlocked chime — sound (mutant red)
- [x] B2 features/tutorial nextGoals(ctx,{state}) + goals save slice (pin/dismiss) — tutorial (mutant red)
- [x] B3 questPoints + totalLevel requirement kinds (+ result.target) — core (mutant red)
- [x] C1 7 tutorials (tutorial:true) + 3 storyline chapters (tracks_in_the_woods → raiders_at_the_farm → the_camp_leader) — story (mutant red)
- [x] C1b camp leader rewards real (450 coins, xp, steel_kiteshield, steel bars); guild_clerk_greeting — story (mutant red)
- [x] C3b veteran stock (iron tools, trout, cooked beef) on flag + requiresLabel + FLAG_UNLOCKS — economy (mutant red)
- [x] C2a npc defs (idle; guild_clerk Trade → guild_supplies) — npc (mutant red); tsc waits on C2c render NpcSpriteKey
- [x] C2b spawns: guide (19,16) next to spawn, clerk (15,16), foreman (68,43) at Stonefold Quarry — map (mutant red)
- [x] C2c looks for 3 NPCs (3D props: staff/satchel, cap/pickaxe, ledger/spectacles; 2D no props) — graphics (mutant red)
- [x] U2 ShopPanel gate banner + greyed locked rows (uses existing requirementContext) — hud (mutant red)
- [x] C3 QP unlocks: iron tier @4 QP at village_arms (was ungated before — behaviour change), guild_supplies @8 QP, QP_UNLOCKS — economy (mutant red); needs a shopkeeper (C2) + hud ShopPanel lock display (U2) + integrator ShopCtx.req (W2)
- [x] P10 save v7 (achievements, goals, flags after quests; tolerant app codecs; flags codec spec in report) — persistence (mutant red)
- [x] W2a saves v7, feedProgress (quests→achievements), altarPrayed, shop req ctx, NPC dialogues, giveItems — integrator (mutant red; shrine range 1)
- [x] W2b goals + HUD contracts + test fixes — integrator (mutant red; phone shots viewed by agent)
- [x] Push + notify user (v0.4.0)

## Next step

B1, B2, B3, C1 in parallel.

## Parked (user OK, after this batch)

- More QP unlocks: gated area, extra bank tab, QP cape, faster travel.

## Open questions / blockers

- Combat "attacks once then stops": not reproduced (C4); waiting on user details.

## Log

- 2026-12-19 W2a done (integrator ~12 min). Main ran prettier on tests/balance/prayer.test.ts. W2b dispatched → then push v0.4.0.

- 2026-12-19 U2 done (hud ~4 min). Only W2a running → then W2b → push.

- 2026-12-19 U1 done (hud ~15 min). U2 dispatched. W2b (goals + HUD contracts: achievementsView, achievementQueue, dismissAchievement, selectTitle, goals, pinGoal, dismissGoal, focusHint, requirementCtx) after W2a.

- 2026-12-19 C2c done (graphics ~10 min). Waiting U1 + W2a.

- 2026-12-19 C3b done. W2a dispatched.

- 2026-12-19 P10 done. Waiting on U1, C2c, C3b → then U2 + W2.

- 2026-12-19 user: add QP unlock ideas later, finish current first; user low on tokens → keep updates brief, one ping when live.

- 2026-12-19 C2b done (map ~5 min). P10 dispatched.

- 2026-12-19 C1b done (story ~3 min). Found: GameState.flags not saved but story flags now gate shop stock → flags slice needed (P10). C3b economy dispatched.

- 2026-12-19 C2a done (npc ~4 min). ProgressionViews.test.tsx imports node:fs (U1 hud WIP?) — check before push.

- 2026-12-19 C4 done (achievements ~6 min).

- 2026-12-19 C1 done (story ~4 min). Decided: no rewards promising unbuilt systems (bank tab, bandit area) → C1b. W2 must normalize itemGathered/itemCooked/barSmelted/itemSmithed/bonesBuried/prayerActivated into quest inputs + add altarPrayed (even when full).

- 2026-12-19 C3 done (economy ~6 min).

- 2026-12-19 S3 done (sound ~3 min).

- 2026-12-19 B1 done (achievements ~2 min). C4, U1, S3 dispatched.

- 2026-12-19 B3 done (core ~3 min). C3 economy dispatched (decided: shop unlocks first; QP-gated area parked as a later expansion).

- 2026-12-19 B2 done (tutorial ~5 min). Starter npc id assumed `village_guide` (C1 must match).

- 2026-12-19 created from user's answers; B1, B2, B3, C1 dispatched.
