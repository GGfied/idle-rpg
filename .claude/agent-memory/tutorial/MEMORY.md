# tutorial agent memory
- 2026-12-18: goals tracker (nextGoals) is data-driven: priority in `GOAL_RULES` (data.ts); pure ctx in, Goal[] out; save slice `goals` via serialize/deserializeGoals (defaultValue = defaultGoalsState()). Mutants: copy with tar (no rsync here), symlink node_modules.
