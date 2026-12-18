- 2026-12-18 Targeted (ctx.engaged) monsters must never leash/flee/return: a returning monster walking at player speed makes the player miss swings. Default fleeHpPercent 0; flee moves every other tick.
- 2026-12-18 Collision: ctx.blocked (NPC tiles) + implicit player/monster tiles in a mutable Taken set updated per move in sorted-id order; arrival = Manhattan 1 (matches combat); freeStep sidesteps via ctx.step(from, neighbour).
# monsters memory
- 2026-12-18 Rare drops: withGear(base, [[denom,id]]) scales base rows so each gear row is exactly 1/denom; test rates with 5-sigma tolerance over seeded 40k rolls. Boar id is hill_boar, spider giant_spider, bat cave_bat.
- 2026-12-17 Feature files cannot import `../x` (lint) nor own @features path: keep files flat (data.ts, items.ts), not data/ subdirs.
- 2026-12-17 Item ids owned elsewhere (raw_chicken, raw_beef in cooking) must not be redefined; list as EXTERNAL ids and test against a known set.
- 2026-12-17 DropTable is one weighted roll; "always" drops need a separate alwaysDrops list (rollMonsterDrops combines).
- 2026-12-17 Death via TargetSource just flips mode to dead; tick announces monsterDied + starts nodeState timer (no event queue in state).
- 2026-12-17 Save only dead slots as remaining ticks (absolute ticks may reset on reload).
- 2026-12-17 Mutants: cp -r repo to /tmp/scratch dir, sed, vitest, rm.
