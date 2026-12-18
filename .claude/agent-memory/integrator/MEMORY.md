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
- Adding starting items / changing action signatures breaks qa's slot-count/step tests: list them for qa.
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

- 2026-12-18 G4 equipment: a persistence bump needs EVERY new slice in the same round, and a save slice needs a GameState field (save(game) reads game[key]) + SavedGame pick + newGame default. Equip glue in game/equipment.ts (equipItem/unequipSlot/equipOptions/equipmentView); equipping never touches the combat session (next swing uses new weapon speed, OSRS-like). SaveManager.save needs load() on the SAME manager instance first. Low-tier gear barely moves maxHit at lvl 1: assert bonuses/attackRoll.
- 2026-12-18 G4b shops: panel state is game.openShopId (transient; cancelActions clears it = walk-away rule); glue in game/shop.ts (shopView(game, content, id)); ItemBought/ItemSold added to AppEvent (EconomyEvent lacks them). Concurrent hud edits to store.ts: re-read right before a read-modify-write, never prettier a file hud is editing (a duplicate TabId line appeared).
- 2026-12-18 K6 smithing: glue game/smithing.ts (env, picker view, smith, system); startRecipe intent needs objectId (facility system now injects it); anim via playerAction 'smelting'->cooking pose, 'smithing'->pickaxe/mine pose (animInput FIRE_TOOL_KIND). New transient GameState fields go in types+newGame+cancel only (fromSave spreads newGame). Mutant: sed a guard line in a /tmp/scratch cp, diff -q to confirm it landed (first sed silently missed after prettier).
- 2026-12-18 events: store.noteEvents is the one channel (tick+action events); monsters3d one-shots come from combat events, hooks in scenes3d/monsterHooks3d.ts.
- 2026-12-18 V2b: HUD-reachable per-mode handles go through `modeSwitch` onMinimap callback -> store field (`minimap3d`, null in 2D) so createGame3d tests need no store setter. System-emitted audio-only events (smithing `swingImpact`) need a type in the AppEvent union (SwingImpactEvent), not a cast.
- 2026-12-18 C7 3D combat anims: wiring was fine (events, 'mon:'+instance id, splats, HP bars all verified in headless 3D). Real defect: scene one-shot hold (400 ms) < render one-shot (attack 0.5 s) so the swing was cut at 80%; holds now in scenes3d/oneShot3d.ts (keep >= anim3d ONE_SHOT). Probe technique: debug3d.pose(id) sums descendant rotations; sample every 50 ms in page.
- 2026-12-18 M3 2D monsters: logic in scenes/monsterViews.ts (injected create/select, fakes), shared snaps/levelColor/menu in game/monsterSnaps.ts; WorldScene.ts is >800 lines, add new scene parts as separate modules. No 2D melee anim: player reuses pickaxe pose 500 ms. Render one-shot lengths change (graphics): keep scenes3d/oneShot3d holds = ONE_SHOT + ~80 ms. Respawn inside the death delay must destroy the dead view.
- 2026-12-18 M6 2D combat feedback: pure helpers in scenes/combatPose.ts (pose cue, resolver, poseOptions, marker) so WorldScene glue is testable without Phaser; monsterViews.feetOf(id) gives monster feet; vfx already gets all events via onTickEvents. Mutant: shorten ATTACK_ANIM_MS in /tmp/scratch cp -> red.
- 2026-12-18 3D damage floats (user: "red label only in 2D"): wiring verified OK in headless 3D (floatText ids 'mon:'+id, red/blue, sprites alive, 17-23 css px, above head, not culled). Likely real cause is legibility: 3D floats are plain 13px outlined text stacked with blue 0s/xp, 2D draws a red disk splat (render-side, feedback3d.ts canvasTextTexture). Fixed unrounded xp float (+1.3299..., hitpoints red). Probe: debug3d.spyFloats()/sprites() + tests/e2e/floatDmg3d.e2e.mjs; screenshot via SHOTS_DIR.
- 2026-12-18 combat chat: addCombatChat (ChatLine.kind 'combat') in game/chat.ts; lines from applyCombatEvent (swingLine) + monsterEngages().events non-empty (aggro in monsters system, retaliators, attackMonster). startAttack/monsterEngages events were discarded before. Mutant must remove the line (the guard is equivalent: upstream dedupes).
