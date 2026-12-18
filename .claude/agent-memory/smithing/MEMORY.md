# smithing memory
- 2026-12-18 core has no runRecipe/defineRecipes yet; I copied cooking's session/tick/env shape (data-driven recipe list, env interface, events) in smithing. If core adds them, migrate.
- 2026-12-18 Ore items belong to mining: tests check ids against a string list, never import mining; the item registry in tests lacks ore ids.
- 2026-12-18 Write the whole test file in one go; a tool call cancelled by an interrupt loses the heredoc, so check `ls` before assuming files exist.
- 2026-12-18 Iron success via successChance(level, 91, 342): 50% at 15, 80% at 45, clamped to 1 (low/high may exceed 255).
- 2026-12-18 Hammer lives in core/equipment (HAMMER_ITEMS, SMITHING_TOOLS, kind 'hammer'); never redefine it here.
