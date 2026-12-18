# Integrator memory
History: docs/archive/agent-memory-integrator-*.md
- 2026-12-18 F2 black 3D canvas on phone = compositor artifact (`.chat-toggle` backdrop-filter), not app/; check WebGL readback in rAF first.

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
- 2026-12-18 C6 combat wiring: SaveSlice.serialize gets only the slice, so slices needing the tick carry it (`GameMonsters = MonstersState & {tick}`, set by the monsters system). `cancelActions` moved to game/cancel.ts (stops combat target) to avoid registry cycles. Adding a feature that spawns aggressive things breaks old step()-with-scriptedRng walking tests (chest is past the Spider Grove): give those tests a high combat level. New item ids need icons in render/itemIcons (graphics) or itemIconsEverywhere fails. combatActions (attack/bury) + combatSystems (monsters, combat, event apply).
- 2026-12-18 E3 gear look: scenes/playerLook.ts `syncPlayerLook` runs on EVERY store update; rebuild gated by identity of `lookWithGear`. Check real item ids in data before an e2e; temp e2e: copy into tests/e2e, run, delete; SHOTS_DIR saves screenshots.
- 2026-12-19 W2b: store derived views (journal/achievementsView/goals) live in ONE `derived(g,prev,cur)` keyed by slice identity inside `joined`; glue in game/goals.ts. World ping = store `hintPing {id,x,y}` + WorldScene clickMarker once per id (2D only; 3D not wired). Fixed tests by id/arrayContaining/toMatchObject, never length/toEqual on growing content. progressChanged now also watches quests/achievements/goals/flags.
- 2026-12-19 W2a: ONE `game/progress.ts feedProgress(before,after,events,content,tick)` (quests then achievements) used by step() AND store actions that emit progress events (bury, togglePrayer, setPrayers) via `settle`; actions are not in the tick so raw events never reach step. buryItem only forwarded xpGranted: check each action pushes ALL feature events. Shrine proximity range 1 (spawn is 2 tiles away: range 2 unlocked visit_shrine at once). New always-on achievements break exact-`events` toEqual tests: filter by type. fromSave re-runs syncAchievements. Flags now SAVED (game/flags.ts codec). Tests: manager.load() before save().
- 2026-12-18 W1b quests: systems can't see other systems' events, so quest feed lives in `step()` (game/step.ts: runSystems then `syncQuests` with `questInputs(before, after, events)`); quest glue = game/quests.ts; `grantXp` moved to game/xp.ts (re-exported from systems) to avoid a dialogue->quests->systems cycle. Dialogue `choices` is `[]` (truthy) on say nodes: test `.length`. Flags are runtime-only `GameState.flags` (not saved).
- 2026-12-18 W1a prayer: runtime-only state lives on GameState (`activePrayers`, spread via newGame in fromSave); events from store ACTIONS reach audio only via runtime `onEvents` (whitelist `ACTION_AUDIO_EVENTS`, skipped while `ticking`), tick events go to audio directly. `applyIntent(state,intent,out)` takes an optional events array so facility intents can emit. Scene fx: identity-compare `game.activePrayers.active` and re-send after a figure rebuild (3D addFigure). Fixture tests cannot import `@core/persistence/fixtures/*` (lint) -> use `import.meta.glob` like metaSlice.test. Strength-prayer test: high strength xp + 1e6-hp goblin + compare max hitLanded over 600 ticks.
