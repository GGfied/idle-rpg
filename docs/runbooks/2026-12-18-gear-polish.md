# Runbook: Gear art polish + ammo slot

- **Status:** done
- **Started:** 2026-12-18 SGT
- **Last updated:** 2026-12-18 SGT
- **Owner:** main session

## Goal

User "Sure fix or clear first": clear the two open items from v0.2.16 before new features: (1) crude gear art (rune
full helm a plain ball, flat-colour armour, grey slab on leather back), (2) no ammo equipment slot (3D quiver unused).

## Decisions

- Ammo slot now, ranged later: slot exists, saves migrate, panel shows it, 3D quiver works for arrow ids; no ranged
  combat or arrow items beyond what already exists (don't add features nobody asked for).
- qa excluded (user); report "code done".

## Tasks

- [x] G2 gear art polish (gearPlate3d; grey back slab = sheet iron_cape, not a bug; main viewed gear4 sheet: clearly better) — graphics
- [x] A1 `ammo` slot + ammoCount, stack equip/unequip, save decode (no arrow items exist; mutant red) — equipment
- [x] A2 fixtures from createEquipment(); no version bump (superset shape) — persistence (mutant red)
- [x] A3 Equipment panel ammo slot (right of neck) + qty badge — hud (mutant red)
- [x] A4 send ammo to 3D — integrator (mutant red)
- [x] Push + notify user (v0.2.17)

## Next step

G2 and A1 in parallel; then A2/A3/A4.

## Open questions / blockers

- Combat "attacks once then stops" not reproduced (C4); waiting on user details.

## Log

- 2026-12-18 G2 done; v0.2.17 pushed; runbook closed.

- 2026-12-18 A3 done (hud ~4 min). tsc + prettier clean on live tree now. Waiting on G2 (graphics) to push.

- 2026-12-18 A2 done (persistence ~3 min); new test lacked mutant proof → asked persistence to add it.

- 2026-12-18 A4 done (integrator ~2 min). Remaining tsc/lint red belongs to A3 (hud) and A2 (persistence) in flight.

- 2026-12-18 A1 done (equipment ~2 min); tsc red in app/ui + persistence fixture until A2/A3 land. A2/A3/A4 dispatched in parallel.

- 2026-12-18 created. G2 + A1 dispatched.
