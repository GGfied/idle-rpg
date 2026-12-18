# Runbook: Prayer book + quests

- **Status:** done
- **Started:** 2026-12-18 SGT
- **Last updated:** 2026-12-18 SGT
- **Owner:** main session

## Goal

User "Prayer and quests". Prayer: early OSRS-style set (~8 low-level prayers: attack/strength/defence boosts, rapid
HP regen, protect-item style), points drain while on, recharge at an altar. Quests: quest system (journal, steps,
rewards, quest points) + 2-3 short village quests using existing skills/monsters. Prayers and quests are separate.

## Decisions

- User picks (2026-12-18): early OSRS set; system + 2-3 short quests; prayers unlock by Prayer level only.
- Original names/wording only (no Jagex text). Locked prayers/quests stay visible with exact requirement.
- Money rewards go to the wallet (economy), never items. Every save slice has a defaultValue; a version bump means
  integrator updates SAVE_SCHEMA the same round.
- qa excluded (user); "code done" wording.

## Tasks

- [x] PR0 CombatModifier + combineModifiers in core/contracts — core (mutant red)
- [x] PR1 8 prayers (stone_ward…keepsake), togglePrayer/tickActivePrayers/rechargeAtAltar/activeModifiers; active prayers runtime-only (save unchanged) — prayer (mutant red; full suite unseen)
- [x] Q1 quest system (questTypes/quests.ts; startQuest/applyEvents/questJournal/serialize; new save slice `quests` needs persistence bump) — story (mutant red)
- [x] PR2 combat applies modifiers (ctx.playerModifiers; tickPlayerHp 4th arg mods) — combat (mutant red)
- [x] PR3a altar facility (kind `altar`, Pray-at → {type:prayAtAltar, facilityId:'altar'}, ALTAR_MESSAGES) — facilities (mutant red)
- [x] PR3b village_altar at (20,17), "Willowbrook Shrine" location (19,17) — map (mutant red)
- [x] PR3c altar 2D art + 3D merged model (static candle flames) — graphics (mutant red)
- [x] PR4 Prayer tab + orb glow/quick toggle (needs s.game.activePrayers, s.togglePrayer, s.setPrayers) — hud (mutant red; phone tab-strip width to check)
- [x] Q2 3 quests (quills_for_the_clerk, rats_in_the_strongroom, a_blade_for_brannoc) + hand-in dialogue (takeItem intent) — story (mutant red)
- [x] Q2b banker_f talk → banker_f_greeting — npc (mutant red)
- [x] Q2c questStatus requirement {type, questId, status, label?} + optional ctx hook questStatus — core (mutant red)
- [x] Q2d hand-ins need inProgress; offers need notStarted (shown locked, not hidden — dialogue has no hide) — story (mutant red)
- [x] Q3 Quest journal tab + Quest complete popup (needs s.questJournal, s.questCompleteQueue, s.dismissQuestComplete; toasts skipped — no toast component) — hud (mutant red)
- [x] PR5a prayerIconSource (SVG, locked variant) + world.setPrayers 3D overhead/aura/burst — graphics (mutant red; main viewed icons + phone preview: clear)
- [x] PR5b vfx.setPrayerFx(view, ids) 2D icons/glow/burst — vfx (mutant red; label-clamp overlap to check)
- [x] P8 save v6 + migration v5→v6 adds empty quests + fixture — persistence (mutant red)
- [x] W1b quests wired (SAVE_SCHEMA quests slice, quest feed in step(), rewards, HUD contract; flags not saved) — integrator (3743 tests, mutant red)
- [x] W1a+W1c prayer wired (store, drain, modifiers→combat/regen, altar, audio forwarding, 2D/3D fx, death clears) — integrator (mutant red; phone 2D+3D shots viewed by agent)
- [x] P9 save-v5 fixture refreshed (combat/equipment/shops shapes) — persistence (mutant red); app-level SAVE_SCHEMA load test added to W1a
- [x] S2 6 sounds; app must emit prayerActivated/prayerDeactivated {id} — sound (mutant red)
- [x] Push + notify user (v0.3.0)

## Next step

PR1 + PR2 + Q1 running; then PR3/PR4 (after PR1), Q2/Q3 (after Q1).

## Parked

- Tab labels clip on phone ("Equipme") — hud. 3D canvas black right after panel expand (maybe resize lag) — hud/qa.
- rechargeAtAltar emits prayerRecharged when already full (app skips it) — prayer. Offers show locked, not hidden.
- Prayer drain rates unbalanced-checked — balance. GameState.flags not saved (fine for current quests).

## Open questions / blockers

- Combat "attacks once then stops": not reproduced (C4); waiting on user details.

## Log

- 2026-12-19 W1a done; v0.3.0 pushed; runbook closed.

- 2026-12-19 P9 done (persistence ~3 min).

- 2026-12-19 PR5b, PR3c, W1b done (machine restarted during pause; tree intact). W1a+W1c integrator + P9 persistence dispatched. Push after W1a.

- 2026-12-18 P8 done (persistence ~2 min): save v6. Live tree not pushable until W1b adds SAVE_SCHEMA slice. W1 split into W1b (quests, now) → W1a (prayer) → W1c (2D fx), all integrator, sequential (store.ts).

- 2026-12-18 PR5a done (graphics ~8 min); icons + preview sent to user. PR5b vfx + P8 persistence running; PR3c graphics still running.

- 2026-12-18 S2 done (sound ~5 min). Waiting on PR5a + PR3c (graphics).

- 2026-12-18 Q2d done (story ~5 min). Offers show locked after start (hiding would need option-index mapping; parked).

- 2026-12-18 PR4 done (hud ~4 min). S2 dispatched. Waiting: PR5a, PR3c, Q2d, S2 → then PR5b, P8, W1.

- 2026-12-18 Q2c done (core ~4 min). W1 must wire RequirementContext.questStatus in src/app/game/requirements.ts. Q2d story dispatched.

- 2026-12-18 Full-suite snapshot mid-flight: questStatus (Q2c WIP), objectArt altar (PR3c WIP), src/app/game/npc.test.ts 2 banker cases (from Q2/Q2b dialogue change → W1 integrator must fix). Prayer 81 green.

- 2026-12-18 PR3b done (map ~10 min). PR3c (graphics) covers render ObjectKind + OBJECT_FOOTPRINTS + sprite.

- 2026-12-18 Q2b done (npc ~3 min).

- 2026-12-18 Q3 done (hud ~8 min; also added TabId 'quests' in store.ts — integrator-owned, noted). PR4 dispatched.

- 2026-12-18 Q2 done (story ~7 min). Hand-in before start would take items → decided to fix via core questStatus requirement (Q2c). W1 must emit monsterKilled{monster: defId} + npcTalkedTo{npc}, route takeItem/setFlag/startQuest intents, apply rewards (coins → wallet).

- 2026-12-18 PR3a done. Map added ObjectKind altar → tsc red (render ObjectKind = PR3c graphics; WorldScene HitKind = W1 integrator). PR3c dispatched.

- 2026-12-18 user: "When activated can we see on the avatar?" → decided: overhead icons (all active, side by side) + soft aura + activation flash, 2D and 3D; icons shared with the Prayer panel. PR5a graphics dispatched.

- 2026-12-18 PR1 done (prayer ~4 min). PR3a facilities + PR3b map dispatched. PR4 waits for Q3 (same panel-bar file). Balance check of drain rates parked.

- 2026-12-18 PR2 done (combat ~5 min). W1 must pass prayer modifiers to tickCombat ctx AND tickPlayerHp.

- 2026-12-18 Q1 done (story ~3 min). Q2 story + Q3 hud dispatched. Running: PR1, PR2, Q2, Q3.

- 2026-12-18 PR0 done (core ~2 min). PR1 prayer + PR2 combat dispatched in parallel.

- 2026-12-18 created from user's answers. CombatModifier missing from contracts → PR0 core first (base before instances). PR0 + Q1 dispatched.
