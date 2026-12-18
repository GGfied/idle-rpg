# Runbook: More quest-point unlocks

- **Status:** done
- **Started:** 2026-12-19 SGT
- **Last updated:** 2026-12-19 SGT
- **Owner:** main session

## Goal

User OK'd the parked QP unlocks: extra bank tab, gated area, faster travel, QP cape. 18 QP exist in total.

## Decisions

- Thresholds: bank tab 6 QP, gated area 10 QP, cart travel 12 QP, Wayfarer's cape 18 QP (all quests). Original names.
- Area reuses existing monsters/resources (no new skills). Locked things stay visible with exact requirement.
- qa excluded; brief updates (user low on tokens); one ping when live.

## Tasks

- [x] Q1 bank tabs (tab 1 @ 6 QP; optional BankStack.tab, no save bump) — inventory (mutant red)
- [x] Q1b bank tabs UI; coins in Inventory header (+N pulse); goals card minimize chip + Settings "Goals card"; duplicate sheet-title removed — hud (mutants red)
- [x] Q1c prefs hud.goalsCard/goalsMinimized — persistence (mutant red)
- [x] Q2 Old Grove (x4..18,y57..68; gate (11,57) passable data, app blocks while locked; oaks, iron/coal, pond, zone) + 3 cart stops + CART_DESTINATIONS — map (mutant red)
- [x] Q2b old_grove 4 hill_boar — monsters (mutant red)
- [x] Q3 qp_gate (10 QP, passGate) + cart_stop (12 QP, openTravel, TRAVEL_FEE 20, TRAVEL_DESTINATIONS, useOption) — facilities (mutant red)
- [x] Q4 wayfarers_cape + equip req 18 QP; equip() gains questPoints param (integrator must pass it) — items (mutant red); icon → Q6
- [x] Q5 guide QP info + cape claim (18 QP, re-claimable) — story (mutant red)
- [x] Q5b QP_UNLOCKS = 4/6/8/10/12/18 — economy (data-only test update; no mutant)
- [x] Q6 qp_gate/cart_stop art 2D+3D; 3D walls were flat → buildWallBlocks; cape teal+gold, icon baked — graphics (mutants red)
- [x] Q8 skillTarget facing 2D + 3D (altar instant → no facing) — integrator
- [x] Q9 3 tests fixed (seeded-RNG fragility, no prod bug); cart menu on-screen — integrator
- [x] Q7 wire gate passability, travel, bank tab, cape, goals — integrator (+ persistence if save changes)
- [x] Push + notify user (v0.5.0)

## Next step

Q1, Q2, Q3, Q4 in parallel.

## Log

- 2026-12-19 v0.5.0 pushed. Next (user asked): NPC minimap icons + overhead ! / ? markers.

- 2026-12-19 Q7+Q8 done (integrator ~19 min; phone 2D: locked gate text, pass at 10 QP, cart menu). 3 failing tests → Q9.

- 2026-12-19 Q6 done (graphics ~16 min; also fixed 3D walls rendering flat). Q7+Q8 integrator dispatched.

- 2026-12-19 Q1b done (hud ~15 min). Q7 needs store action depositToTab(slot, qty, tab). Prefs keys → persistence Q1c.

- 2026-12-19 user: auto-face tree/rock/fire/fish while skilling → Q8, folded into Q7.

- 2026-12-19 Q5 done. Waiting Q1b hud, Q6 graphics → Q7 integrator.

- 2026-12-19 Q2b done. User: duplicate panel titles on phone (F1 sheet-title + panel headings) → Q1b add-on 3.

- 2026-12-19 Q4 done (items ~6 min). Q5 story + Q5b economy dispatched.

- 2026-12-19 Q2 done (map ~8 min). User: coins not visible (only Skills tab) + goals card can't be closed → both added to Q1b hud. Q2b + Q6 dispatched.

- 2026-12-19 Q1 done (inventory ~6 min). Q1b hud dispatched.

- 2026-12-19 Q3 done (facilities ~5 min).

- 2026-12-19 created; Q1-Q4 dispatched.
