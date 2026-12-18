# Runbook: Semi-realistic 3D look and motion

- **Status:** in progress (started 2026-12-18 in parallel with 2D-monsters M6; smithing + 3D HUD done)
- **Started:** 2026-12-18 SGT
- **Last updated:** 2026-12-18 SGT
- **Owner:** main session (cloud session, 2 cores)

## Goal

User 2026-12-18: "make the animations and movement more real in 3D mode — now it looks very kiddish". Everything
they flagged: blocky body shapes, stiff/bouncy animations, sliding movement, bright flat colours/lighting. Target
look: **semi-realistic** (user) — smoother rounded models, skinned characters.

## Decisions

- Semi-realistic (user). Still original art built in code (no asset packs unless the user later allows CC0 models).
- Main proposals (to confirm in slicing): one shared humanoid skeleton (SkinnedMesh, ~16 bones) with a smooth
  code-generated body mesh (lathe/capsule sections, realistic 7.5-head proportions) for the player, NPCs and humanoid
  monsters; per-creature skeletons for quadrupeds/birds; procedural keyframe animation clips (AnimationMixer) with
  cross-fades; walk/run cycles with foot planting and hip sway; acceleration/deceleration and smoothed turning;
  shadows (one directional shadow map sized for phones), hemisphere + sun tuned to a muted natural palette, light fog,
  simple AO-ish vertex darkening; gear as skinned/attached parts on the new skeleton.
- Keep tick-driven game logic unchanged; all of this is render/three + scenes3d interpolation.
- Phone budget matters (P2a: DPR cap 1.5, no MSAA on touch): shadows cheap or off on low-end; measure with performance.

## Tasks (to slice when started)

- [x] R1 (19-bone skeleton, ~2.3k-tri SkinnedMesh, figureStyle switch default classic; turnaround tool) humanoid rig
- [x] R1b refine (clothing layers, AO, hands, weapon grip; hair/faces still plain; bandit extras need RIG_EXTRAS passed): clothing layers, muscle shape, hands, bigger heads/hair volume, weapon grip, vertex AO (main: v1 reads as mannequins) — graphics + smooth body mesh + realistic proportions; looks/gear re-mapped — graphics
- [x] R2 animation clips (idle, walk, run, chop, mine, fish, cook, attack per weapon, hit, death) with cross-fade — animation/graphics
- [x] R3 movement: interpolation with accel/decel, path smoothing on corners, turn smoothing, foot-sliding fix — integrator/graphics
- [x] R4 creatures: 10 distinct textured models (creature*3d.ts, DataTexture painters), anim3d plans kept; lineup /tmp/shots/creatures3d.png viewed by main (clearly distinct). Open: split creatureAnimals/Humanoids3d.ts (>300 lines).
- [x] R5 lighting & palette: shadows, muted terrain/props palette, sky/fog — graphics
- [x] R7 painted semi-realistic textures (user 2026-12-18: "3D texturing is so plain compared to 2D"): code-generated grass, dirt path, cobbles, sand, water, bark, leaves, stone walls, roof slates/thatch, wood, with normal maps; tiling + variation; mobile-friendly sizes (atlas, mipmaps) — graphics
- [x] R6 performance check on phone-size viewport — performance

- [x] K1 movement: occupancy-aware pathing, wait when blocked, no corner-cutting — movement (occupiedFromSet; mutant red)
- [x] K2 monsters: no stacking, free-tile spawn, orthogonal approach — monsters (ctx.blocked; 2 mutants red)
- [x] K3 static collision audit — map (0 mismatches; collisionAudit.test.ts, mutant red)
- [x] K4 wire occupancy — integrator (occupancy.ts; 200-tick no-overlap test, mutant red; NPC-blocked line has no red test yet)
- [x] C2a combat walk-away API (playerMoving tick flag) — combat
- [x] C2b wire playerMoving — integrator (isWalkingAway derived from state; mutant red)

- [x] R6b phone perf fixes: shadow casters limited + tight frustum, adaptive auto shadows on touch, stats() fix, async atlas bake — graphics (running)
- [x] R8 3D ambient animation to match 2D (user: "2d we had animations on grass/water/tree and stuff, 3d I don't see it"): grass sway, water ripple/flow + shoreline, tree/canopy sway, fishing-spot ripples, fire flicker etc. — whatever 2D animates — graphics (queued after R6b: same files/shader patch)
- [x] R8b ambient visible in-game — graphics (was live but too subtle + fixed 1/60 dt; now real dt + ~2x amp; in-game pixel diff 3-11x more change)
- [x] P1 tap-through, boxed-in chat line, prewarm at boot — integrator (mutant red)
- [x] P2 find toggle leak — performance (+0.69 MB/pair; A: figures removed before world.dispose → module-level shared mats keep renderer via dispose listeners; B: Phaser static TargetCamera keeps old Game)
- [x] P2a dispose order + Phaser TargetCamera clear — integrator (order test mutant red; heap not re-measured — agent wrongly thought Chrome blocked; other agents run Chrome via cdp.mjs fine)
- [ ] P2b disposeSharedResources() — graphics (running)
- [ ] P1b prewarm.ts uses isTouchDevice export — integrator (running)
- [x] P2c Minimap provider via latest-value cell — hud (mutant red)
- [x] P3 split creature files — graphics (9 files ≤283 lines + barrels; meshes identical)
- [x] P4 `bake:icons` npm script — core (wiring only; one-id bake timed out at 100 s here, unverified end-to-end; stale comment in bakeItemIcons.mjs for graphics)
- [x] P6 combatRetap flake = 5 s vitest timeout under load (seed 4 ~10 ms/tick); 30 s describe timeout; no nondeterminism/order dependence — integrator
- [x] P7 bound occupant re-path — movement (cap 120+12/step, 3-tick backoff, planners 1000 nodes with occupancy; boxed-in 20 ticks ≤780 expansions; mutant red; seed 4 test ~1.2 s → ~0.3 s)
- [x] P5 (graphics ~25 min: shore3d smooth shoreline + foam, sway depth material, tufts3d 1 draw call, isTouchDevice export, ground key exact count, deterministic render tests; main viewed lake/trees shots: smooth shore, tufts on grass only) water edge smoothing + light rim fix, shoreline foam, tree shadows sway, near-camera grass tufts — graphics (after R8b: same shader files)
- [x] G1 3D ground items show the inventory icon — graphics (sprites from itemIconSource, qty badge; mutant red; preview viewed by main: icons match)
- [ ] S1 combat SFX: your hit/miss, monster hit/miss on you, monster death, player death — sound (running)
- [ ] C5 death/respawn clears target, engaged, path; monsters disengage — integrator (running)

## Next step

All tasks done; awaiting user feedback. Parked: stair-stepped water edge with light rim; prewarmTextures() wiring (integrator, optional); governor 22 ms rule misfires if app ever caps 30 fps.

## Log

- 2026-12-18 user: after death/respawn the player still chases the target → C5 integrator dispatched; joins the pending push.

- 2026-12-18 P5 done. Dispatched P2b (graphics) + P1b (integrator). S1 sound running. Push after these three.

- 2026-12-18 user: combat sound effects, death + hit/miss both sides → S1 sound dispatched (synth defs like existing sfx; 0 dmg = miss).

- 2026-12-18 P2a done (integrator ~6 min). Waiting on P5 (graphics, mid-edit: tufts3d.test.ts unused var breaks tsc/lint) then P2b.

- 2026-12-18 P2c done (hud ~5 min). tufts3d.test.ts unused var = P5 in progress.

- 2026-12-18 P2 done (performance ~26 min, scratch-verified both fixes flat). P2a integrator + P2c hud dispatched; P2b graphics queued after P5.

- 2026-12-18 P7 done (movement ~6 min); full suite green 3539. Holding push until P5 lands (render/three files interleaved).

- 2026-12-18 P6 done (integrator ~5 min). Found ~10 ms/tick re-path cost when blocked → P7 movement dispatched. props3d ground-item tests red in a full run (graphics area, P5/G1 interplay) — check before push.

- 2026-12-18 G1 done (graphics ~9 min). world3d.ts ground key needs exact count (badge) → forwarded to P5 (owns world3d now).

- 2026-12-18 R8b done (graphics ~15 min, survived restart). Dispatched P5 (graphics: shoreline, foam, shadow sway, tufts, isTouchDevice export, MEMORY trim, deterministic slow render tests) and P6 (integrator: combatRetap flake cause). Running: G1, P2, P5, P6.

- 2026-12-18 P1 done (integrator). Flake: combatRetap seed 4 under load → P6. graphics to export isTouchDevice (folded into P5).

- 2026-12-18 P3 done (graphics). 2 render tests red in its run (ambient3d time test timeout, texture3d async bake) — attributed to R8b in-progress edits; verify after R8b.

- 2026-12-18 user asked about hold-to-repeat → answered: one tap repeats (OSRS), long-press = context menu; user dropped it. User: "Ping me when all the fixes are deployed" → push batches, notify once all P1-P5, R8b, G1 are live.

- 2026-12-18 P4 done (core): bake:icons script added; bake not completed in this box (timeout, possibly blocked Chrome fetch). Progress line overstates ("verified with one id").

- 2026-12-18 user: dropped items look different from inventory → 3D buildPile draws generic piles, violating one-image rule; G1 dispatched.

- 2026-12-18 user: "Fix the above first except qa/testing" → all parked items + leftovers queued as P1-P5 (qa excluded). P1-P4 dispatched in parallel (different files); P5 waits for R8b.

- 2026-12-18 C4 (integrator ~10 min): one-tap-then-no-input NOT reproduced (store: 10 defs x 25 seeds; real browser touch 3D+2D: kept swinging to the kill). Added combatSingleTap.test.ts (mutant red). Hypothesis: fists miss ~75% so it reads as "one attack"; or the 3D attack animation not replaying. Asked user for monster/weapon/2D-3D/chat lines. User: ambient animations not visible on live → R8b (graphics) verifies in-game (render-on-demand? subtle amp? motion default?).

- 2026-12-18 v0.2.14 deploy confirmed. User: one attack then no follow-up (single tap). Prior tests only covered first swing / re-taps → C4 (integrator) dispatched: single-tap-no-input store test, then real-browser touch repro if store passes.

- 2026-12-18 C3b done (monsters ~3 min): engaged monsters never flee/leash/return/heal; flee opt-in only (rat/bandit removed), every-other-tick; mutant red. Main confirmed engagedIds includes combat.target. v0.2.14 pushed.

- 2026-12-18 C3 (integrator ~6 min): app hypotheses (re-tap, walk-away flag, diagonal/crowd, chase) all ruled out with 8 regression tests; real cause in monsters: flee/returning monsters ignore engagement and outpace a walking player (0 swings ~9 ticks, then heal). C3b monsters dispatched: targeted monsters don't flee/leash. Flagged (not fixed): tap on own figure with nothing behind = no-op.

- 2026-12-18 ff400a7 pushed with an eslint error (my check chain piped lint through grep, so failure didn't stop the push). Fixed with eslint --fix (import type) in 880ff7e. Lesson: gate pushes on `npm run lint` exit code, never on a grep of its output. User: player swings ("You hit/miss") often never happen even with repeated taps, not just display → C3 bug slice (integrator) dispatched.

- 2026-12-18 R8 done (graphics ~6 min): shared uTime/uAmp uniforms; water flow+bob, grass gusts, canopy sway; fishing rings/fire already animated; no new draw calls (60-64). Skipped: shoreline foam, grass tufts, swaying shadows. v0.2.13 pushed. Realism runbook tasks all done.

- 2026-12-18 R6b done (graphics ~15 min, survived 2nd restart): village shadows-on 492→51 GL calls, 103k→78k tris, createWorld3d 192→~30 ms, bake off critical path; governor turns shadows off if >14 ms CPU or >22 ms interval. Main viewed phone shot: shadows read. Optional prewarmTextures() wiring parked. v0.2.12 pushed. Next: R8 ambient animation (graphics).

- 2026-12-18 K4 done (integrator ~4 min); combatInitiation flake not reproduced in 2 full runs. v0.2.11 pushed via snapshot (collision + walk-away), excluding R6b render files.

- 2026-12-18 K1 done (movement ~11 min); call sites forwarded to K4. lighting3d caster test red in full suite = R6b mid-edit (expected).

- 2026-12-18 K2 done (monsters ~11 min). Noted possible flake in combatInitiation "tap ground 6 tiles" (failed once in full run, passed alone) → K4 told to run twice and find cause, not retry.

- 2026-12-18 C2b done (integrator ~10 min). K1/K2 progress lines say done (handbacks pending). K4 integrator dispatched.

- 2026-12-18 user: 3D lacks 2D's ambient animations (grass/water/trees) → R8 queued after R6b (shares ground shader + nodes3d).

- 2026-12-18 R6 done (performance ~11 min, survived restart): shadow pass +500 calls/+65k tris/+7-8 ms on phones (auto only off on ≤4 cores); monsters ~14 calls each; 174 ms sync atlas bake; heap flat ~25 MB; bundle 1.02 MB gzip single chunk. Decision: keep shadows (user wants realism) but cut casters + adaptive auto-off on slow phones → R6b graphics dispatched.

- 2026-12-18 K3 done (map): world data already blocks walls/water/spawns/edges; doors reachable. Possible visual clipping: tree canopies/rocks drawn wider than their tile (graphics, parked unless user sees it). Corner-cutting covered by K1.

- 2026-12-18 user accepted the trade-off: crowds can box the player in (wait or fight out, no walking through).

- 2026-12-18 C2a done (combat ~3 min; ctx.playerMoving suppresses auto-retaliate/approach while walking a chosen path; mutant red). C2b integrator dispatched. Machine restarted ~08:50; C2a survived.

- 2026-12-18 user: "don't allow overlaps and walk through stuff? Collision detection? Realism" → decided (no question, cheap to redo): entities never share a tile and block each other; static footprints audited. K1 movement, K2 monsters, K3 map dispatched in parallel (different dirs). Risk noted: crowds could box the player in — movement waits rather than overlaps.

- 2026-12-18 v0.2.10 deploy confirmed (6580f41). User: "Sure fix" walking away mid-fight → C2a combat API (combat agent) dispatched, then C2b integrator wiring. R6 perf check (performance agent) dispatched in parallel.

- 2026-12-18 v0.2.10 first push (40384c4) failed CI: main session committed C1's half-written probe test (unused var + prettier) mid-run; deploy did not happen, live stayed v0.2.9. Lesson: never `git add -A` in the live repo while an agent is running — snapshot or path-limited add. C1 done (integrator ~5 min): root cause = 3D mesh raycast misses tiny moving monsters → falls to walkTo which clears target; fix tapNear 1.5 tiles; tick layer verified (auto-retaliate exists). Repushed v0.2.10. Parked for user: walking away while engaged gets pulled back (needs combat API); diagonal monster idles one tick; monsters stack on a tile.

- 2026-12-18 user: combat initiation buggy (taps often don't start a fight; when one starts, being attacked but not attacking back) → C1 bug slice dispatched (integrator): tap picking on moving monsters, chase/target clearing, auto-retaliate.

- 2026-12-18 R3 + combat facing + 0-dmg chat done (integrator ~6 min; shared motion3d mover, 3 mutants red; not viewed in browser). v0.2.10 pushed. Next: R6 phone perf check.

- 2026-12-18 user phone shot: combat facing wrong (player faces away from target, monsters face sideways); chat "hits you for 0" should read as a miss → both added to R3 (integrator, running).

- 2026-12-18 R7 done (graphics ~12 min; atlases + shader patch, draw calls 57 held, mutant red after adding vertical seam check). Main viewed desk+phone renders: checker gone, roofs/walls/paths read well; water edge still stair-stepped with light rim. v0.2.9 pushed. Next: R3 movement (integrator).

- 2026-12-18 F1 flip done (integrator ~5 min; holds 880/530 derived, mutant red; screenshot viewed: realistic figures render). v0.2.8 pushed via snapshot. User phone shot: grass/dirt/water read as flat checker tiles, figure blocky (pre-flip) → feedback sent to R7 (running).

- 2026-12-18 v0.2.7 deploy confirmed (dbfb8c0). Graphics exported playback helpers. Dispatched F1 flip (integrator) + R7 painted textures (graphics) in parallel.

- 2026-12-18 R2 (graphics, ~12 min) + R5 (graphics, ~12 min) done; combat chat lines done (integrator, ~5 min; aggro start tested + mutant). Lint/test(3434)/build green. v0.2.7 pushed. Next: flip figureStyle realistic + holds 880/520 + walk/run playback (graphics export → integrator), then R3, R7, R6.

- 2026-12-18 R1b + R4 done (graphics); 3D splats (graphics + integrator); v0.2.6 pushed with distinct textured monsters. Next: R2 animation clips on the human rig (+ bandit RIG_EXTRAS), then flip figureStyle.

- 2026-12-18 R1 done (graphics): 10 tests, mutant red, test 3398 green. Main reviewed turnaround: proportions OK but mannequin-like → R1b. User: 3D damage numbers missing → integrator investigating.

- 2026-12-18 user: 3D monsters all same model + untextured; 2D monsters look fine → R4 dispatched in parallel with R1.

- 2026-12-18 started: R1 (graphics) dispatched; slices R2–R7 follow on the new rig.

- 2026-12-18 user: textures = painted semi-realistic, done WITH the realism pass (not now).

- 2026-12-18 queued from the user's answers (all four issues; semi-realistic).
