# Integrator memory
Full history: docs/archive/agent-memory-integrator-2026-10-09.md

## Safety (live dev server)
- Edit scripts: absolute paths, full heredocs (never bare `cat >`), types+callers in one script, `npx tsc --noEmit` after every script; grep that edits landed.
- Don't wire a module whose index doesn't export yet: report blocked. Name foreign red tests/tsc errors as the owner's mid-edit.

## Wiring patterns
- Systems take `Content` as a factory arg and import only types from registry (value import registry<->systems crashes).
- Feature events needing chat: handle in the owning system (game/systems.ts), actions cannot emit; store has `say(text)`.
- ESLint: React only in `app/ui`, Phaser only in `app/scenes` (main.tsx calls `ui/mount.tsx` + `scenes/createGame.ts`). Import `@render/index`, `@render/animation`, `@render/vfx`; spread interfaces (`{...e}`) for audio/vfx.
- Transient state (not saved): pendingFacility/pendingNpc, talk, bankOpen+bankMode, ground/pendingGround/tick, fishing/pendingFishing, firemaking{fires,nextId,lighting}/cooking/pendingCook. Intents run on arrival in game/intents.ts applyIntent; cancelActions chains cancelLighting/cancelCooking.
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

- 2026-12-18 G4 equipment: persistence bump needs EVERY slice same round (+GameState field, SavedGame pick, newGame default). Glue game/equipment.ts. SaveManager.save needs load() on the same instance first.

- 2026-12-18 F1 realistic 3D: oneShot3d holdsFor(realistic) derives from REAL_ONE_SHOT+80ms (monsters keep 780/470); pass look ids as strings (RIG_EXTRAS keyed by id); gait speed = step tiles/0.6 s via walkPlayback/runPlayback (player.frame(moving, step)); sync gear before 'attack'. Changing a hold breaks tests that time(820)/time(500): update them. rsync absent: tar-copy to /tmp for mutants; throwaway e2e script reusing lib.mjs withGame + SHOTS_DIR for screenshots.
- 2026-12-18 misc: store.noteEvents is the one event channel; 3D one-shot holds live in scenes3d/oneShot3d.ts (>= render one-shot + ~80 ms); HUD-reachable per-mode handles go via modeSwitch callback -> store field; combat chat lines via game/chat.ts addCombatChat; WorldScene.ts >800 lines: add new scene parts as modules; new starting items break qa slot-count tests (list them).- 2026-12-18 R3 smooth motion: scenes3d/motion3d.ts first-order follower (tau .08s) of the tick-trail gives ease in/out + rounded corners for free; yaw damped 10 rad/s; real rig setAnim only retunes timescale for same gait (no phase reset). Combat facing = yawToward override when stationary (player) / inCombat (monster); test stores for createGame3d/lifecycle3d need combat+monsters fields. Monster walk anim must stay on while trail steps (mover starts at speed 0).
- 2026-12-18 C1 combat initiation: store-level combat (attack->path->swing, wander, auto-retaliate) was already correct in real step(); the 'tap does nothing' bug was 3D picking (raycast vs tiny moving meshes missed -> walkTo). Fix = monsters3d.tapNear(tile) fuzzy fallback (1.5 tiles, nearest drawn/logical pos) before walkTo. Check the pick layer before blaming the tick when a user reports input not registering. New Monsters3d members need createGame3d.test stub.
