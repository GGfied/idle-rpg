# graphics memory
Full history: docs/archive/agent-memory-graphics-2026-10-09.md

## Workflow and verification
- Keep render logic pure (painters -> RGBA/rects, no Phaser), Phaser files thin with `import type Phaser`; tests use small fake scenes.
- Preview art without a server: esbuild-bundle an entry into scratchpad/gfx (own subdir; generic names get overwritten) + `chrome --headless=new --screenshot`. Look at real scale.
- Before blaming own code for an e2e fail, run the same e2e on a HEAD/baseline scratch copy; dump store state around the tap. Rerun when load is high.
- Refactors: record a checksum/golden BEFORE editing (other agents' uncommitted work means git HEAD may differ); add a second golden if the first misses a branch.
- Test thresholds: measure old vs new values first, put the bound between them. Make the mutant-killing input strict (e.g. list the loser first, tall keep-out rect).
- Only save compiling edits; add index.ts exports before importers. Run `npm run lint` not just tsc. Format only own files (never prettier over src/render/*.ts).
- Run only own vitest files when other agents have red work in progress; never `vitest --root /`.
- Grep for an existing source/flag before inventing one.
- Pooled Containers with cullToCamera: uncullFromCamera on release.

## Phaser / renderer gotchas
- User's Chrome runs Phaser CANVAS (no WebGL). CANVAS ignores fillGradientStyle and batchDrawFrame tint. Any new gradient/tint/blend must be checked under CANVAS (repro: getContext('webgl*') -> null; tests/e2e/canvasRender.e2e.mjs). WaterBase.gradient flag + canvasStamp.drawTinted are the fallbacks; flat fills use sub-cells, not 2 triangles.
- Event order: scene 'prerender' -> camera.preRender (follow lerp, worldView) -> camera 'prerender' -> draw. Hook camera 'prerender' to read the current worldView (labelClampHook.ts).
- Phaser tint only multiplies: author textures at the light end.
- Measure frame cost prerender->postrender, not rAF deltas (vsync-capped).

## Camera
- Never roundPixels with lerp follow (judder); setupCamera forces false.
- camera.ts startFollow wrapper: same target -> only lerp.set + setFollowOffset; new target -> save/restore scroll; default offset = cam.followOffset (raw startFollow resets offset and snaps).
- HUD insets: app/scenes/visibleArea.ts (hudInsets, followOffset) + boundsWithInsets/setCameraInsets; don't hardcode px.

## Labels and nameplates
- Flip only the body graphics child, never the container; keep text out of flipped parents.
- labelClampOffset(entityX,halfW,viewL,viewR,margin) moves label.x only. keepOutShift (render/labelKeepOut.ts, setLabelKeepOuts provider, 200 ms TTL) sideways capped at MAX_SIDE_SHIFT=40 CSS px (= 40/zoom world px; e2e oracle must allow it), else down.

## Art
- Figures: figureArt.ts 36x64 grid, looks are data (figureLooks.ts, PLAYER_LOOKS spread from PLAYER_BASE; HairStyle short|long|bald). Torso/shirt colour must equal rig sleeve. Rig flags rigArms (on), rigUpperArms, rigLegs (off until animation has legs). NpcSpriteKey also exists in features/npc/types: keep synced.
- Portraits: render/portrait.ts crops paintFigure head, own PNG encoder -> data URL; import via '@render/index'.
- Icons: ONE generator assets/sprites/gen/gen_items.py (32x32 SVG); everything reads itemIconSource(id) = {key `item_icon_<id>`, url}. New params default off so old SVGs stay byte-identical: generate to scratch, cmp, copy only new files. Raw/cooked/burnt differ by SHAPE; all cooked fish share one warm gold-brown. SVG <4096 B becomes a data: URL (tests match /svg/; React escapes ' as &#x27;). Run src/app/itemIconsEverywhere.test.tsx after icon changes. Skill icons: 16x16 in assets/sprites/skills, accent = SKILLS[].color.
- Nodes: shared painters in render/pixelArt.ts; trees treeArt.ts (texture tree_<kind>_<v>[_stump]); rocks need body colour AND vein colour to differ (copper 0xe88a2c + patina, iron 0x8a5a44, coal dark); fishing spots differ by shape/size, not tint. Set hit-box consts by measuring the painted art.
- Water/ground: no per-tile base texture (shows a grid): shared-corner vertex colours (waterShade.ts) + detail stamps; stamps queued after water base. Ground textures pure (paintGroundPixels).
- World edge: outer ring of REAL chunks (chunkRenderer skirt cache) + backdrop-alpha single polygons per layer (cov(i)=(i/N)^.85); grow clip ~0.05 tile for PAD 2px overhang.
- Buildings: buildingModel.ts pure + buildingRenderer.ts; looks in BUILDING_LOOKS; texture keys keep `bld_wall` prefix (e2e filters). Roof ridge = shadeColor(roofBase, .55), never an accent colour.
- Fire: fireArt.ts; flame layers origin=root; log pile reuses paintLog(LogStyle).
- Ground drops: PILE_OFFSETS on the front half of the tile; hit centre stays tile centre.

## Minimap (render/minimap.ts)
- Tile grid, not iso: Facing8 'se'=0, 's'=pi/4 (facingToMinimapAngle). Integer tile coord = tile middle.
- Shared paint() for circle and world-map rect via Frame. Labels: facilities first, regions sorted by distance to centre, keep-out around player, fonts scale by view.pixelRatio (canvas is CSS x dpr). Tests call clearMinimapLabelCache.
- 2026-12-17 Minimap region label: keepout must cover the real player arrow (~8.7 CSS px corner), region names get a dark backing rect and are OMITTED (never faded under the arrow) when no clear spot; test mutants: keepout back to 6 and no fillRect; backing-rect test must skip the full-canvas fillRect(0,0). Preview: esbuild bundle + chrome screenshot of drawMinimap (/tmp/gfxL3 style). vitest console hidden: write to a file.
- 2026-12-18 Minimap compact circle (CSS r<=64): region name tries full@10, full@8 CSS px, first word@10, first word@8 (PlacedLabel.text/fontPx); desktop goldens untouched, only the small golden re-recorded. Don't write ctx.font when unchanged (call-log goldens). Test width mock must scale with font or it never shows the small-font variant; real bold sans fit 'Shorewatch Village' at 8px on r48.
- 2026-12-18 Icons: generated pixel art easily reads as a cow/face/spider (tails as legs, hem+dots as eyes). Render a contact sheet at 1x/2x/4x after EVERY iteration and ask 'what does it look like'. Icon shape tests: import.meta.glob '?raw' (no node:fs types) and count path runs per colour.
- Markers: rocks = outlined squares, spots = ringed dots, trees mid-tone with ring; stroke before fill.

## Adding kinds (checklists)
- Rock kind: rockArt (ROCK_LOOKS, new kindSeed), views.ts (RockKind, NODE_FOOTPRINTS, PIXEL_HIT_KINDS, VIEW_HIT_BOUNDS), nodeArt/itemIcons/groundItems test lists.
- Object kind: ObjectKind + OBJECT_FOOTPRINTS + VIEW_HIT_BOUNDS + OBJECT_ART (render/objectArt.ts), plus features/world ObjectKind (map owns).
- Terrain kind: palette + tilemap decorate + MINIMAP_PALETTE. New HitKind: VIEW_HIT_BOUNDS. Hit bounds derive from the draw constants; changing them breaks app/objectAtPoint.test (tell integrator).
- Imports inside render/ via @render/*; depth = depthFor (ENTITY + tx+ty + tx*1e-4).

## Shell gotchas (macOS)
- `sed -i` fails/silently skips: use python replace and grep the result. Never start a command with a bare `cat >` (hangs). Check files exist after `a && cat > f`. Don't cp -r dirs holding a node_modules symlink. vitest hides console.log: write to a file.
- 2026-12-17 render/three: lint bans ../ imports (use @render/*); three Vertex colours + LinearSRGB output keeps 2D hex colours; test fakes via opts.renderer + parent {clientWidth}.
- 2026-12-17 three nodes: merge per-look pieces into ONE vertex-coloured geometry (1 draw call/node, shared cache + shared material); flipped cones via geometry.rotateX not negative scale (winding). Mutant dirs: never 'rm -rf ./*' (classifier blocks), use fresh mkdir $$.
- 2026-12-17 three props: Object3D getObjectByProperty reads obj[prop], not userData (find via children + userData.pickId). Pool PointLights (fixed 4, intensity 0 when idle) so shader never recompiles. Invisible `MeshBasicMaterial{visible:false}` proxy gives tap targets for tiny meshes and costs no draw call. Roof fade needs a per-building material (toggle transparent/depthWrite at alpha<1).
- 2026-12-17 three actors: Rig {body,legs,arms,wings,tool} pivots + one pure pose(state,t,amp) in anim3d.ts; shared mat cache by colour, hit flash = swap to shared red mat and restore; off-mode one-shots must zero their sin() (-0 vs 0 in tests: compare Math.abs). Name collisions (pivot+mesh same name) in tests: filter by type Group.
- 2026-12-17 three feedback: sprites with sizeAttenuation:false give constant screen size (scale = 2*px/viewH); inject textTexture factory so node tests need no canvas; pool sprites/meshes, cache textures by kind|colour|text with cap.
- 2026-12-17 three: part() sets mesh.scale, so NEVER parent anything under a part() mesh (children inherit the scale; axe became 0.15x = invisible). Parent to pivot() groups; test world scale ~1 + world bbox of attachments. pickObject(opts.skip) iterates all ray hits.
- 2026-12-17 three perf: InstancePool (instancing3d.ts) = one InstancedMesh per geometry, repack dirty batches in flush(); raycast hit.instanceId -> id; freezeStatic bakes matrices; cull by follow distance (72) re-run per 3 tiles + on add; far=80. Fake-renderer tests: stats() counts meshes/instances; call render(0) before asserting instanced counts. Test target must be on screen (follow near it) before pickObject. Dispose: traverse scene first (dispose geo/mats/textures), then remove, disposeNodeCaches, forceContextLoss.
- 2026-12-18 New item ids (e.g. monster drops) fail itemIconsEverywhere until gen_items.py has an icon: add a build_xxx() merged in build(), cmp old SVGs unchanged, copy only new ones, add ids to itemIcons.test.ts list. Drops use _shade/_segd helpers; detailed icons are >4 KB (file URLs, not data URLs).
