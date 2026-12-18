# Integrator memory
Full history: docs/archive/agent-memory-integrator-2026-10-09.md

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

- 2026-12-18 C1: "tap does nothing" was 3D picking (tiny moving meshes missed); fix monsters3d.tapNear fuzzy fallback before walkTo. Check the pick layer before blaming the tick. New Monsters3d members need createGame3d.test stub.
- 2026-12-18 K4 collision: ONE game/occupancy.ts (live monsters + NPCs, never the player) feeds every path call + tickMovement; monsters get `blocked: npcTiles` (keep ctx.step static-only). Order movement->monsters->combat keeps ticks overlap-free. Arena tests: spread CONTENT with a fake grid + empty npcs, call createMovementSystem(content) directly.
- 2026-12-18 C3 missing player swings: re-tap/diagonal/crowded are correct in real step() (combatRetap.test.ts). Cause (12-seed chase-stress): monsters in 'returning' (after leash) or 'flee' ignore `engaged` and walk 1 tile/tick, so a walking player never closes the gap until they reach home (~9 ticks, 0 swings, heals). Feature-owned (monsters). When a "never happens" bug does not repro on single scenarios, stress many seeds with an invariant (adjacent+target => swing within N ticks; target set+not adjacent => bounded).
- 2026-12-18 P1: boxed-in = movement waits silently (no event), so derive in createMovementSystem closure (path non-empty + position unchanged 2 ticks; reset on move/new route end; `said` flag = once). Tap-on-self: just drop the early return, re-pick skips player then tapNear/walk. Prewarm: app/prewarm.ts; `isTouchDevice` is not exported from @render/three, so app duplicates the 2-line check (ask graphics to export).

- 2026-12-18 C4 single tap: not reproduced (lock: combatSingleTap.test.ts); 3D e2e `__idleRpg.tileToClient`.
- 2026-12-18 P6 flake cause: combatRetap seed 4 = vitest 5 s timeout, not nondeterminism (no Math.random/Date.now in the step path; shuffle x3 green). Seed 4 costs ~1.2 s idle (10 ms/tick vs 0.4: likely repeated pathfinding, movement/performance to look at) so 2-core load x4 trips the default. Fix: `describe(name, { timeout: 30_000 }, ...)` on step()-loop files. 
- 2026-12-18 P2a leaks: 3D destroy must `world.dispose()` FIRST (scene.traverse needs figures; later part removals are map-guarded no-ops). Phaser static `Graphics.TargetCamera` retains last scene->Game: clear after `game.destroy` (scenes/targetCamera.ts takes the class, so node-testable without importing Phaser). Order tests: push to a shared `order[]` in fakes.
