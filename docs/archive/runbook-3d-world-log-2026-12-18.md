# Runbook: 3D world (Three.js) behind a Settings toggle

- **Status:** in progress
- **Started:** 2026-12-18 SGT
- **Last updated:** 2026-12-18 SGT
- **Owner:** main session (cloud session, 2 cores)

## Goal

Render the world in 3D with Three.js, OSRS-style camera, low-poly art built in code. Ship it side by side with the
Phaser 2D world behind a positive Settings toggle "3D world" (default off) until 3D matches 2D, then remove Phaser.
Game logic (`core/`, `features/`), store and HUD stay as they are; only the world view is new.

## Decisions

- Engine **Three.js** (user, 2026-12-18): lightweight, most used; camera/picking built by us.
- Camera **OSRS-style** (user): perspective, pitched down, orbit around the player; rotate by drag/arrow keys, wheel +
  pinch zoom, clamped pitch/zoom.
- Art **low-poly from code** (user): primitives + vertex colours from `render/palette`; no asset files; original only.
- Rollout **side by side** (user): pref `world3d` (default false) in `core/persistence`; `main.tsx` mounts the 2D or 3D
  world from it; toggle in Settings reloads the world view. Phaser removed only after parity, on the user's OK.
- Seam (main session): the 3D world implements the same `createGame(parent, deps: SceneDeps) → GameHandle` contract
  as `app/scenes/createGame.ts`, so main.tsx, store and HUD do not change beyond the switch.
- Code layout (main session): Three.js drawing in `src/render/three/` (graphics; imports `three` + core types only,
  never game logic); wiring in `src/app/scenes3d/` (integrator). Only these two may import `three`.
- Cloud session limits (main session): 2 cores, no user dev server on :5173; e2e via the frozen Vite config + CPU gate;
  max 2–3 agents at once. Commit/push only with the user's OK (push to main deploys; branches upload previews).

- **QA skipped for now** (user, 2026-12-18): no qa slices until the user asks. Consequence: slices are "code done 🔧",
  not "working"; nothing has been viewed in a browser (no GPU here). Unit tests + mutants + lint/test/build still run.

- **Push to `main`** (user, 2026-12-18): personal project, no preview branch needed; 3D is off by default, so the live
  game is unchanged until the toggle is switched on. Still notify the user on every push.
- **Commit + push after every checkpoint** (user, 2026-12-18): each finished slice/phase that passes lint/test/build is
  committed and pushed to `main` without asking again, so the user can preview live; notify them each time.

## Tasks

Phase 0 — crude playable 3D (toggle on → walk around a 3D ground)
- [x] S1 add `three` + `@types/three` 0.187.0 (pinned) + ESLint zone: only render/three + app/scenes3d import three — agent: core
- [x] S2 pref `world3d: boolean` default false (additive, PREFS_VERSION stays 2; normalizer fills false) — agent: persistence
- [x] S3 (graphics; 9 tests, mutant red; visual check owed in S6; 2-chunk ground = 2 land + 1 water/chunk draw calls) `render/three/`: renderer + scene + lights, OSRS camera rig (yaw/pitch/zoom, follow target), chunked low-poly
      ground mesh from the tile source (height 0, palette colours, water plane), ray → tile picking — agent: graphics
- [x] S4 (integrator; modeSwitch.ts swap point; headless Chrome desktop click walked 18,15→21,15; phone unchecked) `app/scenes3d/createGame3d.ts`: same contract as createGame; player as low-poly figure at interpolated
      position; tap/click ground → existing move intent; camera follows; main.tsx picks 2D/3D from pref — agent: integrator
- [x] S5 Settings toggle "3D world" in Visuals (World3dRow over ToggleRow) — agent: hud. 🔧 screenshots desktop/phone owed in S6
- [ ] (parked by user 2026-12-18) S6 qa: toggle on → 3D canvas not blank, tap ground walks there, desktop + phone; toggle off → 2D unchanged — agent: qa

Phase 1 — world objects (user 2026-12-18: keep developing while checkpoints push)
- [x] P1a trees, rocks, fishing spots + depleted states + pickObject — agent: graphics (🔧 unseen)
- [x] P1a-wire nodes into createGame3d (scenes3d/nodes3d.ts; shared game/nodeMenu.ts) — agent: integrator (🔧 no browser check)
- [x] P1b buildings (roof fade), bridges, facilities, fires (≤4 pooled lights), ground items; pickObject via userData.pickId — agent: graphics (🔧 unseen; 57 meshes for 10/5/3/20)
- [x] P1b-wire props3d.ts + shared game/objectMenu.ts; pick ids facility:/fire:/ground: — agent: integrator (🔧 no browser check)
- [x] P1c figures with 2D looks, monsters (bodyPlanFor keywords), setAnim/setMotionLevel/setHealth — agent: graphics (🔧 unseen)
- [x] P1c-wire player3d/npcs3d/monsters3d + shared game/playerAnim.ts — agent: integrator (🔧; monsters inert: no monsters feature in game yet)
- [x] picking objects → existing menus/gather intents, long-press menu — done in P1a/P1b-wire
- [x] NPCs + monsters + player looks, walk/skill animations — done in P1c/P1c-wire
- [x] P1d nameplates, click marker, XP/hit float text, level-up burst — agent: graphics (🔧 unseen)
- [x] P1d-wire scenes3d/feedback3d.ts + tap-through skip player — agent: integrator (🔧; no nameplate pref exists, uses Show HUD)
- [x] camera rotate/pinch on mobile via `platform/input` — done in S4 (integrator, createGestureInput)

- [ ] P2a perf (graphics): DPR cap ~1.5 + no MSAA on touch, forceContextLoss on dispose (toggle leak ~0.6 MB/toggle), static matrixAutoUpdate=false, instancing trees/rocks, hide beyond fog, camera far ~80
- [ ] P2b perf (integrator): pickObject updates only raycast roots; verify Phaser/three released on toggle
Phase 2 — parity, performance, then (user's OK) make 3D default and remove Phaser.

## Next step

S4 integrator running; when it lands: changelog v0.1.5 + core version bump, commit, push to `main` (user OK 2026-12-18: "same branch is fine, it's personal"), notify the user with commit + live link. Then Phase 1.

## Open questions / blockers

- Parked for the user: `npm audit` shows 13 pre-existing vulns (2 critical in vite ≤6.4.5; fix vite 6.4.6). Not from three. Core slice only if the user asks.
- core's tooling memory still says rsync; this env has no rsync (cp -r).

## Log

- 2026-12-18 runbook created; user picked Three.js / OSRS camera / low-poly code art / side-by-side toggle.
- 2026-12-18 user: notify them on every push (and still ask before any push). npm ci done. S1 core + S2 persistence dispatched in parallel.
- 2026-12-18 S2 done (persistence): `preferences.world3d` default false, no version bump (additive leaf like areaNames), 5 tests, mutant default=true → 9 red; lint/test(2650)/build green. Env note: no rsync here, agents use cp -r.
- 2026-12-18 S1 done (core, ~3 min): three/@types/three 0.187.0, eslint zones, scratch proof features→three red, render/three + scenes3d pass; lint/test/build green. S5 hud + S3 graphics dispatched.
- 2026-12-18 S5 done (hud): "3D world" row in Settings > Visuals, 3 tests, mutant checked={false} red; lint/test(2653)/build green. Layout unseen → S6 screenshots; S6 also covers toggle→pref wiring.
- 2026-12-18 P1b-wire done (integrator, ~3 min): 6 tests, mutant red; v0.1.6 (core); lint/test(2706)/build green → checkpoint 2. User: animations missing on mobile → P1c-wire next.
- 2026-12-18 checkpoint 5 cdaad60 live. performance (read-only, llvmpipe): JS <1 ms/frame; draw calls 20–70; 399 meshes, 86% off-frustum, no streaming/instancing; first 3D frame 394–877 ms; dpr2+MSAA fill-bound (dpr2 11fps vs dpr1 32fps on llvmpipe); heap +0.6 MB per 2D↔3D toggle (suspected leak). → P2a/P2b. Next work moved to runbook 2026-12-18-monsters-combat.
- 2026-12-18 checkpoint 4 f34bdb0 live. P1d-wire done (integrator): 9+ tests, mutant red; v0.1.9; test 2743 green → checkpoint 5.
- 2026-12-18 axe fix done (graphics, ~2 min): tools on unscaled pivot, tools3d.test red-proven; pickObject skip opt. v0.1.8; lint/test(2734)/build green → checkpoint 4. Next: integrator P1d-wire + skip player on pick.
- 2026-12-18 user: chopping works; axe invisible. integrator: root cause figure3d.ts tools parented under 0.15-scaled hand mesh (render); app fix: tap on player figure no longer walks/cancels chop (+test, red proven); DEV debug3d pick/trees; tests/e2e/chop3d.e2e.mjs 4/6 (test-side target mismatch, unfinished, qa parked). graphics tool-mount fix + pickObject skip dispatched.
- 2026-12-18 P1d done (graphics, ~3 min): feedback3d setLabel/showClickMarker/floatText/burst, 7 tests, mutant red; test 2731 green. Wire with the chop fix / next integrator slice.
- 2026-12-18 checkpoint 3 pushed 07190d0, live. User bug: can't chop in 3D (phone) → integrator repro+fix dispatched. P1d labels/marker/float text (graphics) running.
- 2026-12-18 P1c-wire done (integrator, ~5 min): fixes user's 'animations gone' (setAnim never called); 18 tests, mutant red; v0.1.7; lint/test(2724)/build green → checkpoint 3. Gap: game has no monsters feature/state; player attack event missing.
- 2026-12-18 checkpoint 1 pushed: 05c01e7 → main; Workers Build + CI check + tag all success (live). P1b-wire (integrator) dispatched.
- 2026-12-18 P1a-wire done (integrator, ~3.5 min): 9 tests, mutant red. P1c done (graphics, ~5 min): actors3d 9 tests, mutant red (agent ran it in src/ and reverted — reminded rule: scratch copy only). Version 0.1.5 (core). Full tree lint/test(2700)/build green → checkpoint 1 commit + push to main.
- 2026-12-18 P1b done (graphics, ~6 min): props3d (buildings/bridges/facilities/fires/ground items), 10 tests, mutant roof-fade red; test 2684, build green. Checkpoint commit rule: commit when the whole tree is lint/test/build green; unwired additive render code may ride along.
- 2026-12-18 S4 done (integrator, ~12 min): createGame3d + createModeSwitch, worldTileSource, DEV hook mode/playerTile/tileToClient, 2D dead-camera ResizeObserver guard; 5 tests, mutant walkTo→closeMenu red; test 2684 green; headless Chrome: swap 2D↔3D 1 canvas no errors, click walked. Commit held until P1b (graphics, same untracked dir) finishes so the tree is consistent.
- 2026-12-18 P1a done (graphics): nodes3d.ts addNode/setNodeState/removeNode/pickObject; looks tree/oak/willow/pine, copper/tin/iron/coal, net/bait; 1 draw/node, shared geo+mat; 7 tests, mutant red; test 2674 green. P1b dispatched.
- 2026-12-18 S3 done (graphics): createWorld3d API (ground chunks, OSRS rig yaw45/pitch45 clamp 30–70°, dist 6–40, pick, figure), injectable renderer; 9 tests, mutant red; lint/test(2662)/build green. No GPU → unseen. S4 integrator dispatched.
