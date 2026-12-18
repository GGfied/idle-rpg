- 2026-12-18: New NPC = NpcSpriteKey union + test SPRITE_KEYS + KNOWN_DIALOGUE_IDS + shop id list; `talk(id)` helper in data.ts. Wander behaviour kind not implemented (idle only).
- 2026-12-18: graphics added `arms_trader` look; NpcSpriteKey + data test SPRITE_KEYS must list every new key.
# npc agent memory (newest first)

- 2026-12-18: Added `openShop` to NpcIntent (first shopkeeper, arms_trader); new intent kinds need a branch in the data test intent check and a REFERENCED_*_IDS export. No smith sprite exists: reuse `banker` look, ask graphics. Mutants: cp -r src into mktemp /tmp dir + symlink node_modules, run vitest --root.
- 2026-10-08: Never perl -0 a multi-line data.ts block with a lazy regex (it clobbered the file, rewrote it); edit with Edit tool or rewrite whole file. Variant NPCs share a const (BANKER_OPTIONS) and a test asserts equal options.
- 2026-10-08: In test files import test builders as `@test-utils/index` (alias is `@test-utils/*`; bare `@test-utils` fails tsc/vitest).
- 2026-10-08: Always `mkdir -p` the module dir and chain with `&&`/`|| exit 1` before heredocs; a failed `cd` made a heredoc land in the repo root (cleaned up).
- 2026-10-08: macOS BSD sed has no `0,/re/` or multiline; use `perl -0pi -e` for "prove it fails in a copy" mutations (copy to src/features/npc_copy_tmp, delete after).
- 2026-10-08: Banker slice: NpcDef/behaviour as data; behaviour handlers keyed by `kind` in logic.ts (extension point); no save slice (instances rebuilt from spawns).
- 2026-10-08: Parallel agents share the repo root: NEVER write to root and mv. `mkdir -p` the absolute module path first and write files there by absolute path (a facilities mv once swept my files).
- 2026-12-18: Per-NPC dialogue: `bankerOptions(dialogueId)` factory replaces shared const; new dialogue id goes in REFERENCED_DIALOGUE_IDS + test KNOWN list. No rsync on this box: mutants via `cp -r src/. $M/src` + config files + node_modules symlink.
