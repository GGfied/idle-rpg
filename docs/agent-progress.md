# Agent progress (append-only)
One line per milestone per agent: `- HH:MM <agent> <item#>: <what happened> — next: <next step>`. See CLAUDE.md.
Older lines: `docs/archive/agent-progress-2026-10-08.md`.
Older lines: docs/archive/agent-progress-2026-12-18.md

- 02:58 qa S1: rebased scratch onto live (cpuGate); running before2/after2 on 10 files — next: compare, swap-in
- 03:00 persistence B2: defaults 'on' + prefs v2 migration saved (tsc checked) — next: tests + mutant
- 03:01 persistence B2: done, tests+mutants red/green, lint ok — next: report
- 03:01 integrator T-9: started, repro in scratch showed clean first swing alone; running the real e2e — next: find the missed first impact
- 03:03 integrator T-9: own single-swing trace: first hit+chat land together (8283 ms), gaps 2400; e2e run 1 failed on budget/phone, re-running once capturing t1 — will miss 03:10 target slightly
- 03:06 integrator T-9: ROOT CAUSE found, not an app bug: e2e classify() counts a MUSIC triangle chord note (220 Hz at ~1.7 s) as a 'hit'; real hits+chat are clean 2400 ms. Owner qa (tests/e2e/axeSound.e2e.mjs). No app edit — next: report
03:08 qa T-12: axeSound hit pairing edit saved — next: live run
03:09 qa T-12: live 14/14 pass 28 s — next: mutant
03:12 qa T-12: mutant red t1+t5, done
- 03:14 qa S1: swapped run-all/lib/warmPage into live; running required checks (smoke isoTap nameplateClampPlay skillTags, lint, test, build)
- 03:14 qa S1 STATUS: swapped in; lint+build green, test 2 known reds (prefs/runtime); now running smoke, isoTap, nameplateClampPlay, skillTags — ETA ~10 min, then report
- 03:20 qa S1 done: shared vite swapped in; reporting
- 03:27 b20 hand-off: budgetJudge (cpuGate.mjs) subtracts gate wait; lib.mjs budgetVerdict prints 'budget: wall X - gate wait Y = Z vs limit L'; runParallel subtracts max child/parent gate wait; mutant (no subtract) red 2 tests — next: main session review
- 03:30 integrator B2b: runtime matchMedia auto-pick removed, 2 tests rewritten, src/app green (492) — next: lint
- 03:35 qa t22: smoke check e reload race fixed (old-page marker), live green, mutant red for right reason — next: report
- 03:41 qa B2c: animDefault.e2e.mjs done, live green, mutant red — next: report
- 03:35 core release: version 0.1.3 -> 0.1.4 in package.json + lock — next: lint/test/build
- 16:28 persistence S2 world3d: top-level pref world3d=false (additive, no bump), tests green, mutant red, lint/test/build run — next: report
- 16:29 core S1: three 0.187.0 + @types/three 0.187.0 pinned, eslint three boundary (render/three, app/scenes3d only); lint/test/build green — next: report
- 16:30 hud S5 3D world toggle: ToggleRow in Settings Visuals + World3dRow.test.tsx, lint/test/build green, mutant red — next: integrator mounts world on prefs.world3d
- 16:40 graphics S3 render/three: world3d/cameraRig/ground3d/figure3d + 9 tests green, mutant red, lint/test/build green — next: report
- 16:45 graphics P1a render/three nodes3d: trees/rocks/spots + pickObject, 7 tests green, mutant red, lint/test/build green — next: integrator wires addNode
- 16:44 integrator S4: createGame3d + modeSwitch wired in main, lint/test/build green, browser-checked 2D<->3D + tap-walk — next: qa
- 16:44 graphics P1b render/three: buildings/bridges/facilities/fires/ground items + 10 tests green, mutant red, lint/test/build run — next: integrator wires setBuildings/addFacility/addFire/setGroundItems
- 16:45 core version: bumped 0.1.4 -> 0.1.5 in package.json + package-lock.json — next: main session changelog
- 16:49 integrator P1a-wire: 3D nodes (add/sync/tap/menu) in scenes3d/nodes3d.ts + shared game/nodeMenu.ts (2D menu now uses it); tests+lint(eslint)+build green — next: browser check
- 16:51 graphics P1c: 3D figure looks, monsters, setAnim/setHealth/setMotionLevel in render/three — done; lint/test/build green, mutant red
- 16:58 integrator P1b-wire: 3D buildings/facilities/fires/ground piles + pick routing wired (scenes3d/props3d.ts, game/objectMenu.ts shared with 2D) — lint/test/build green, mutant red; next: qa browser check
- 17:05 core version-bump: app version 0.1.5 -> 0.1.6 (package.json, package-lock.json) — done; next: none
- 17:06 integrator P1c-wire: player/npc/monster 3D wiring done, 4 test files green, mutant red, lint/test/build green — next: qa in browser
- 17:10 core version-bump: app version 0.1.6 -> 0.1.7 (package.json, package-lock.json) — done; next: none
- 17:10 graphics P1d: three/feedback3d.ts labels/click marker/floatText/burst + World3d API, tests green, mutant red — next: integrator wires
- 17:21 integrator 3d-chop: tap-to-chop works (phone+desktop); player-figure tap no longer walks; held-tool bug is render/three/figure3d.ts:117 (tool parented to 0.15-scaled hand mesh) — next: graphics fix
- 17:23 graphics held-tools: tools were children of scaled hand mesh (0.15) -> moved to unscaled pivot, rod 1.4, pickObject skip opt, tools3d.test red-proven — next: integrator passes skip:[playerId]
- 17:24 core version-bump: app version 0.1.7 -> 0.1.8 in package.json + package-lock.json (2 root fields) — next: main session verifies/commits on user OK
- 17:28 integrator P1d-wire: tap-through (skip player) + 3D feedback wired (labels, markers, xp float, levelUp burst, hit splats) — lint/test/build green; mutant red — next: qa in browser
- 17:29 core version-bump: app version 0.1.8 -> 0.1.9 in package.json + package-lock.json (2 root fields) — next: main session verifies/commits on user OK
- 17:43 core C0-contracts: core/contracts/combat.ts (CombatProfile, TargetSource, DropTable+resolveDrop, RespawnPoint...) + test — next: combat/monsters consume
- 17:50 animation L2/L4: started, capturing cook sheets 8 facings before — next: diagnose rear hand
- 17:45 persistence L1: removed unused prefersReducedMotion from defaultPreferences/tests; store option kept optional @deprecated (app callers still pass it) — next: integrator drops it from app
- 17:48 graphics L3 minimap label: keepout 6->10px, dark backing pill, region never faded under arrow; tests+mutants red, lint/test/build green — next: report
- 17:50 economy C4 wallet: module + tests written — next: lint/mutant
- 17:51 graphics P2a perf: DPR cap, dispose+forceContextLoss, static matrices, instanced trees/rocks, distance cull, far 80, stats() — done, tests+mutant green — next: main session wires nothing
- 17:52 combat C1: melee formulas, session tick, drops, save done; tests green, mutant red — next: integrator wiring
- 17:55 monsters C2: features/monsters (10 defs, spawns, tick, TargetSource, save, drops) 34 tests green, leash mutant red — next: integrator wires
- 17:56 prayer C5 bury bones: buryBones/BONE_XP/itemOptions + tests, mutant red — next: integrator wires
- 17:57 map C3: spawn zones (SPAWN_ZONES, zoneTiles, RESPAWN_POINT) done — next: integrator wires
- 18:05 animation L2: cause = free hand targeted torso centre (bx -1) so the arm crossed the body (X on back view, no hand visible); moved to its own side bx -9 by 15 — next: re-shoot
- 18:08 animation L2: fix + test green, shots /tmp/shots/cook-{before,after}-*.png — next: L4 facings capture, then mutants
- 18:08 animation L2+L4: done. L2 free hand to its own side (COOK_HOLD bx -9 by 15); L4 FACING_REACH per facing wired in setState; both tests red-proven by mutants; animation suite 315 green, full suite 2842 green; lint/build red only from others (prefs.test.ts prettier, lifecycle3d.test.ts tsc) — next: qa
- 18:10 integrator P2b: leaks closed in src/app (WorldScene DESTROY release, Phaser noAudio, Phaser visibilitychange capture); heap growth remains ~0.5 MB/toggle outside app listeners — next: graphics checks render/three + Phaser texture retention
- 18:12 core version bump: 0.1.9 -> 0.1.10 in package.json + package-lock.json (2 root fields) — next: main session changelog
- 21:16 persistence C6a: save v3->v4 (monsters, wallet defaults; combat left to slice defaultValue) — mutant killed, done
- 21:22 integrator C6: monsters+combat+wallet+bury wired, SAVE_SCHEMA v4 slices, combatIntegration.test red-proven — next: C7 3D hooks / hud C8
- 21:23 map spider_cellar: moved Spider Grove to (46,1)-(58,8), proximity test added, mutant red — next: report
- 21:28 graphics monster-icons: 13 icons added, tests green — next: report
- 21:28 integrator C7: monsters/combat 3D wired (hooks, events anims, splats, plates, bury xp) — next: qa parked
- 21:29 hud C8: coin balance (Skills panel), TargetBox, Bury menu option done; tests green, lint ok — next: none
- 21:32 core version: bumped app version 0.1.10 -> 0.2.0 (package.json, package-lock.json) — next: none
- 02:31 hud Q1: tap bones = bury (slotTap helper in slotDrag.ts), tests+mutant red, lint/test/build green — next: qa
- 02:32 integrator Q4: store.onEvents is the one event channel (noteEvents publishes; runtime.onEvents delegates), bury xp floats in 3D — next: done
- 02:33 equipment G0: combat gear (slots, equip/unequip, totals, save, 28 items) done, tests green, mutant red — next: integrator wires
- 02:34 graphics Q2+Q3: bat_wing/bandana redrawn, minimap phone label shrink/short form — next: report
- 02:35 persistence G4a: save v5 (equipment default, shops absent), tests green, mutant red — next: integrator adds slices
- 02:36 npc G2: arms_trader shopkeeper (Trade->village_arms) added, tests green, mutant red — next: integrator routes openShop
- 02:36 map G2: arms_trader spawn (23,14) in WORLD_NPC_SPAWNS + armsTrader.test — next: report
- 02:38 economy G1: shops (village_arms, buy/sell/tickShops, shops slice) done, lint/test/build green, mutant red — next: integrator wiring
- 02:39 monsters G3 gear drops: withGear exact 1/N rows + rate test, mutant red — next: done
- 02:39 story G2 arms_trader_greeting: dialogue + test, mutant red — next: integrator maps shop:village_arms
- 02:40 graphics G6a: 29 combat gear icons (gen_items.py build_gear, tinted per tier) + test id lists — mutant red (steel_helm.svg removed), build green; npc files red/unformatted (not mine) — next: none
- 02:40 integrator G4 equipment: gear items+equipment/shops slices+shopsSystem+equipItem/unequipSlot wired, tests green, mutant red — next: shop intents (next slice)
- 02:45 core version: bump app 0.2.0 -> 0.2.1 (package.json, package-lock.json x2) — next: none
