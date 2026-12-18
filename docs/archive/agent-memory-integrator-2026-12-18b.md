# Integrator memory
History: docs/archive/agent-memory-integrator-*.md

## Safety (live dev server)
- Edit scripts: absolute paths, full heredocs (never bare `cat >`), types+callers in one script, `npx tsc --noEmit` after every script; grep that edits landed.
- Don't wire a module whose index doesn't export yet: report blocked. Name foreign red tests/tsc errors as the owner's mid-edit.

## Wiring patterns
- Systems take `Content` as a factory arg and import only types from registry (value import registry<->systems crashes).
- Feature events needing chat: handle in the owning system (game/systems.ts), actions cannot emit; store has `say(text)`.
- ESLint: React only in `app/ui`, Phaser only in `app/scenes` (main.tsx calls `ui/mount.tsx` + `scenes/createGame.ts`). Import `@render/index`, `@render/animation`, `@render/vfx`; spread interfaces (`{...e}`) for audio/vfx.
- Requirements: ONE `game/requirements.ts` `requirementContext(game, items?)`; Requirement shape `{type:'skillLevel',skill,level}` (check real types, not the brief). Locked menu: `game/menuLock.ts`.
- DEV hooks only in main.tsx `import.meta.env.DEV`; prod method is `retime` (RetimeTicker); dist grep for setTickMs/__idleRpg must be empty.

## Scenes and render
- Positions via `isoProjection.tileToWorld`; picks via `pickTile`; hit order `depthFor`; facing `facingFromStep`.
- Interpolation keys on TICK number (`renderTrail.ts`); `frameAlpha(ticker, performance.now())` per frame; `snapTrail` when a new fire appears.
- Swings derive from what the tick did (`attemptLanded`), ONE source per skill (`animatorImpactCounts`); fishing anim via `playerAnimInput`; rod pulse `rodCatchLanded`; fishing flash via `stopFlash.ts` `flashEvent`.

## Audio and prefs
- Prefs store is the single source; push only CHANGED sound fields to audio. `muted` = user choice only; background uses suspend/unlock, never setMuted.
- One AudioContext per page (`__idleRpgAudioDispose`); `audio.unlock` wrapped in runtime. Area audio in runtime `followArea`.

## Saves
- Persistence version bump: add matching SAVE_SCHEMA slices same round; slices need `defaultValue`; test the user's old envelope through real SAVE_SCHEMA.

## Testing
- Mutants in a uniquely named scratch copy; a mutant that survives needs a fake source/registry (real data can make it equivalent).
- e2e: `tests/e2e/lib.mjs` withGame (tickMs 60 default; pass 600 for poses), E2E_PORT not PORT, frozen vite config; `g.state(path)`, `g.eval` for objects. Phone HUD starts folded: tap `[aria-label="Expand panel"]`. Player pos `s.game.movement.position`.
- 3D: vitest env is node: test scenes with `vi.stubGlobal('window'|'requestAnimationFrame')` + injected fakes via opts. Mode swap in `app/modeSwitch.ts`. Guard queued ResizeObserver `apply` with a `gone` flag on DESTROY/SHUTDOWN. Headless Chrome: tests/e2e/cdp.mjs launchChrome (cpu gate ~1 min; background).
- 3D nodes/props: menu logic in game/nodeMenu.ts + objectMenu.ts (shared 2D/3D); 3D pick ids prefixed (facility:/fire:/ground:); swing line+sound from `attemptLanded`; a new createGame3d part needs a stub in createGame3d.test.ts opts.
- 3D actors: figure anim set per-frame only on CHANGE, one-shots hold ~400ms; shared derivation game/playerAnim.ts, npcMenuOptions in game/menus.ts; monsters3d takes injected MonsterHooks (default none). Look ids 'player'/'player_f'.
- 3D feedback: scenes3d/feedback3d.ts wires labels/markers/floats; no labels pref (nameplatesOn = !hud.hidden); fake worlds with typed mocks need explicit param types.
- 2026-12-18 C6 combat wiring: SaveSlice.serialize gets only the slice, so slices needing the tick carry it (`GameMonsters = MonstersState & {tick}`, set by the monsters system). `cancelActions` moved to game/cancel.ts (stops combat target) to avoid registry cycles. Adding a feature that spawns aggressive things breaks old step()-with-scriptedRng walking tests (chest is past the Spider Grove): give those tests a high combat level. New item ids need icons in render/itemIcons (graphics) or itemIconsEverywhere fails. combatActions (attack/bury) + combatSystems (monsters, combat, event apply).
- 2026-12-18 K4 collision: ONE game/occupancy.ts (live monsters + NPCs, never the player) feeds every path call + tickMovement; monsters get `blocked: npcTiles` (keep ctx.step static-only). Order movement->monsters->combat keeps ticks overlap-free. Arena tests: spread CONTENT with a fake grid + empty npcs, call createMovementSystem(content) directly.
- 2026-12-18 C3: monsters 'returning'/'flee' ignore `engaged` (monsters-owned, no player swings while they walk home). Unreproducible bug on single scenarios: stress many seeds with an invariant.
- 2026-12-18 P1: boxed-in = no event; derived in createMovementSystem closure (path non-empty + position unchanged 2 ticks). Tap-on-self: just drop the early return, re-pick skips player then tapNear/walk. Prewarm: app/prewarm.ts; `isTouchDevice` now imported from @render/three (no duplicate).
- 2026-12-18 step()-loop test files flake on 2-core load (5 s default): use `describe(name,{timeout:30_000},...)`.- 2026-12-18 C5 death chase: combat's die() resets the session but monsters stay in combat/aggro mode, and engageRetaliators re-engaged them the same tick. Fix = `disengageAll` in applyCombatEvent playerRespawned (monsters -> returning + monsterDisengaged). Death tests need a NON-aggressive monster (goblin): an aggressive one legitimately re-aggros once home near the respawn.
- 2026-12-18 E3 gear look: scenes/playerLook.ts `syncPlayerLook(prefs, equipment, shown{id,look}, targets)` runs on EVERY store update (not only pref change); rebuild gated by identity of `lookWithGear` result. 3D GearSet already had neck/cape/ring/ammo; EquipmentState has no ammo slot yet (not sent). Real item ids: bronze_helm, bronze_kiteshield, bronze_platebody (check data before an e2e). Temp e2e: copy into tests/e2e, run, delete; SHOTS_DIR env saves g.screenshot.
- 2026-12-18 W1b quests: systems can't see other systems' events, so quest feed lives in `step()` (game/step.ts: runSystems then `syncQuests` with `questInputs(before, after, events)`); quest glue = game/quests.ts; `grantXp` moved to game/xp.ts (re-exported from systems) to avoid a dialogue->quests->systems cycle. Dialogue `choices` is `[]` (truthy) on say nodes: test `.length`. Mid-save tests need `manager.load()` before `save()`. v5 fixture file has an old combat shape: build a v5 envelope from a real save (delete slice, version=5). Flags are runtime-only `GameState.flags` (not saved).
