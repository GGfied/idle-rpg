# graphics memory
Full history: docs/archive/agent-memory-graphics-2026-10-09.md
- 2026-12-18 3D combat anim (anim3d.ts): attack 0.7 s = windEnv/strikeEnv envelopes (ATTACK_WINDUP_END 0.29, PEAK 0.46) per body plan via r.plan/r.arms; ONE_SHOT exported so integrator holds >= +60 ms. Changing a one-shot length breaks old tests that sample fixed seconds (gear3d, actors3d flash colour): grep tests for updateActor times. Hit flash = unlit MeshBasic white pop then red (Actor.flashed is now a Material|null).
- 2026-12-18 minimap overlay: rotate via a wrapped Frame.tileToPx so markers + label anchors share one path (text stays upright for free); new ctx methods on Minimap2D must be optional (test fakes lack them); a label near centre gets nudged by the player keepout, so test rotated labels >=5 tiles out.

- 2026-12-18 2D monsters: render/monsterArt.ts (data table MONSTER_ART by modelKey, 5 plans quad/bird/spider/bat/humanoid, limb()/rotateOnto/squashY in monsterRaster.ts, outline LAST) + monsterView.ts. Death = rotate 90 (humanoid) or flip 180 + squashY (animals; a plain flip keeps full height). Scatter-noise spots read as sheep: use explicit patch ellipses. render tests can't import @features (lint): hand-pin id lists. Preview: esbuild /tmp/gfxm/sheet.ts -> PPM -> convert -resize.

## Workflow and verification
- Keep render logic pure (painters -> RGBA/rects, no Phaser), Phaser files thin with `import type Phaser`; tests use small fake scenes.
- Preview art without a server: esbuild-bundle an entry into scratchpad/gfx (own subdir; generic names get overwritten) + `chrome --headless=new --screenshot`. Look at real scale.
- Only save compiling edits; add index.ts exports before importers. Run `npm run lint` not just tsc. Format only own files (never prettier over src/render/*.ts).
- Pooled Containers with cullToCamera: uncullFromCamera on release.

## Phaser / renderer gotchas
- User's Chrome runs Phaser CANVAS (no WebGL). CANVAS ignores fillGradientStyle and batchDrawFrame tint. Any new gradient/tint/blend must be checked under CANVAS (repro: getContext('webgl*') -> null; tests/e2e/canvasRender.e2e.mjs). WaterBase.gradient flag + canvasStamp.drawTinted are the fallbacks; flat fills use sub-cells, not 2 triangles.
- Phaser tint only multiplies: author textures at the light end.

## Camera
- Never roundPixels with lerp follow (judder); setupCamera forces false.
- camera.ts startFollow wrapper: same target -> only lerp.set + setFollowOffset; new target -> save/restore scroll; default offset = cam.followOffset (raw startFollow resets offset and snaps).
- HUD insets: app/scenes/visibleArea.ts (hudInsets, followOffset) + boundsWithInsets/setCameraInsets; don't hardcode px.

## Labels and nameplates
- 2026-12-18 2D phone labels: render/nameplates.ts = nameplateStyle(viewW) (phone 11px normal, stroke 2; desktop 13px bold) + registry/resolvePlate (NPC plates shift up <=2 steps off the player sprite and earlier plates, else alpha 0; 'You' yields to any NPC plate). attachLabelClamp(…, now, role). Minimap compact circle names max 2 regions (MINIMAP_COMPACT_MAX_REGIONS) -> minimapGolden 'small' checksum re-recorded. Mutants of the layout 'steps' pass trivially (hide-all is overlap-free): pick the minimap cap as the red one.
- 2026-12-18 3D sprite text (sizeAttenuation:false): projected NDC height = scale * camera.projectionMatrix[1][1] (2.75 at fov 40), so scale = 2*cssPx/(viewH*P11). Omitting P11 drew labels 2.75x too big on phones (13px text -> ~36px). Fixed CSS px per breakpoint (feedback3d TEXT_CSS_PX), label sprite center.y=0 so it rests above the head. Test: scale.y*P11*viewH/2 = CSS px.
- Flip only the body graphics child, never the container; keep text out of flipped parents.
- labelClampOffset(entityX,halfW,viewL,viewR,margin) moves label.x only. keepOutShift (render/labelKeepOut.ts, setLabelKeepOuts provider, 200 ms TTL) sideways capped at MAX_SIDE_SHIFT=40 CSS px (= 40/zoom world px; e2e oracle must allow it), else down.

## Art
- Figures: figureArt.ts 36x64 grid, looks are data (figureLooks.ts, PLAYER_LOOKS spread from PLAYER_BASE; HairStyle short|long|bald). Torso/shirt colour must equal rig sleeve. Rig flags rigArms (on), rigUpperArms, rigLegs (off until animation has legs). NpcSpriteKey also exists in features/npc/types: keep synced.
- Icons: ONE generator assets/sprites/gen/gen_items.py (32x32 SVG); everything reads itemIconSource(id) = {key `item_icon_<id>`, url}. New params default off so old SVGs stay byte-identical: generate to scratch, cmp, copy only new files. Raw/cooked/burnt differ by SHAPE; all cooked fish share one warm gold-brown. SVG <4096 B becomes a data: URL (tests match /svg/; React escapes ' as &#x27;). Run src/app/itemIconsEverywhere.test.tsx after icon changes. Skill icons: 16x16 in assets/sprites/skills, accent = SKILLS[].color.
- Nodes: shared painters in render/pixelArt.ts; trees treeArt.ts (texture tree_<kind>_<v>[_stump]); rocks need body colour AND vein colour to differ (copper 0xe88a2c + patina, iron 0x8a5a44, coal dark); fishing spots differ by shape/size, not tint. Set hit-box consts by measuring the painted art.

## Minimap (render/minimap.ts)
- Tile grid, not iso: Facing8 'se'=0, 's'=pi/4 (facingToMinimapAngle). Integer tile coord = tile middle.
- Shared paint() for circle and world-map rect via Frame. Labels: facilities first, regions sorted by distance to centre, keep-out around player, fonts scale by view.pixelRatio (canvas is CSS x dpr). Tests call clearMinimapLabelCache.
- 2026-12-18 Icons: generated pixel art easily reads as a cow/face/spider (tails as legs, hem+dots as eyes). Render a contact sheet at 1x/2x/4x after EVERY iteration and ask 'what does it look like'. Icon shape tests: import.meta.glob '?raw' (no node:fs types) and count path runs per colour.
- Markers: rocks = outlined squares, spots = ringed dots, trees mid-tone with ring; stroke before fill.

- 2026-12-18 K4: 2D facilities = ObjectKind (objectArt rects + views OBJECT_FOOTPRINTS/VIEW_HIT_BOUNDS, hit consts); objectArt.test needs halfW >= every rect edge (horn tip overran). New figure traits (apron, beard) = optional FigureLook fields painted in figureArt. Preview: esbuild node script writing PPM from paintFigure/OBJECT_ART + convert -filter point -resize. New icon ids fail itemIconsEverywhere 'orphan art' until the items agent registers them (expected).

## Adding kinds (checklists)
- Rock kind: rockArt (ROCK_LOOKS, new kindSeed), views.ts (RockKind, NODE_FOOTPRINTS, PIXEL_HIT_KINDS, VIEW_HIT_BOUNDS), nodeArt/itemIcons/groundItems test lists.
- Object kind: ObjectKind + OBJECT_FOOTPRINTS + VIEW_HIT_BOUNDS + OBJECT_ART (render/objectArt.ts), plus features/world ObjectKind (map owns).
- Terrain kind: palette + tilemap decorate + MINIMAP_PALETTE. New HitKind: VIEW_HIT_BOUNDS. Hit bounds derive from the draw constants; changing them breaks app/objectAtPoint.test (tell integrator).
- Imports inside render/ via @render/*; depth = depthFor (ENTITY + tx+ty + tx*1e-4).

- 2026-12-18 New item ids (e.g. monster drops) fail itemIconsEverywhere until gen_items.py has an icon: add a build_xxx() merged in build(), cmp old SVGs unchanged, copy only new ones, add ids to itemIcons.test.ts list. Drops use _shade/_segd helpers; detailed icons are >4 KB (file URLs, not data URLs).
- 2026-12-18 Gear icons: gear_icon(parts,[(poly,kind)]) in gen_items.py = one shape per piece, ramp per tier (BRONZE/IRON/STEEL + gloss streak, LEATHER + stitch dots); weapons use the axe (u,v) haft frame. Symmetric heads (battleaxe) need sym=True lighting or one blade reads dark. 1x/2x contact sheet via rsvg-convert + montage (`montage` with no args prints usage: always pass files).
- 2026-12-18 3D gear: swapping materials for tint must stash the original (userData.baseMat) BEFORE the first swap or clearing can't restore (test caught it); refresh Actor.meshes/origMats after adding meshes or the hit flash skips them. Weapons/tools hang off the unscaled hand pivot (rig.hand), hide via anim3d reset/hideWeapon.
- 2026-12-18 3D item models (render/three/itemModels3d.ts): data table ITEM_SPECS + parseGear for gear ids; weapons reuse gear3d via buildWeaponShapes (re-material to itemMat). Fit icon camera from real mesh vertices, not bbox corners (tight 80% fill). Not eyeballed in a browser (no GPU): the bake slice must view a contact sheet. Rsync was absent here: mutant copy needs cp -r fallback; `npm run test` takes >120 s, run it with a long timeout.
- 2026-12-18 3D minimap: second pass into a small WebGLRenderTarget (sRGB texture, cap 256) + readRenderTargetPixels -> flip rows -> putImageData (no preserveDrawingBuffer needed, works on iOS). Hide Sprites + figure groups, force roof mats opaque, null scene.fog (ortho at y=60 would fog out), restore in finally. Unverified on real GPU (sandbox has none): check colours/orientation in a browser.
- 2026-12-18 V1b icon bake: `E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 node src/render/three/bake/bakeItemIcons.mjs [ids]` (own vite + Chrome via tests/e2e/cdp.mjs; without those env vars the CPU gate hangs on a loaded box). Output items3d/<id>.png + @2x, byte-deterministic. itemIconUrl prefers PNG, SVG fallback; itemSvgUrl is for colour lookups (props3d itemColor). Flat weapon/tool heads must be yawed face-on to the icon camera (faceCamera: Ry(+45)·Rz(-45)·Ry(-45)) else they read as sticks. Lint: a bake entry must live in render/three/ (importing ../ from a subfolder is restricted). PNG size check in vitest: glob '?inline' + atob (no node types, '?raw' mangles bytes >=0x80).
- 2026-12-18 V1c 3D icon readability: fit camera to projected min/max (centred), fill 0.9, flat items (bar/ash/steak/hide) tilt 48; bake post-process `outlined()` in iconBake.ts (dark outline 1px per 64px + soft shadow). Front-on wrapper (faceFront, yaw only) for fish/shrimp/bones/armour/drumstick/wing; side profiles + `poly()` extruded outlines (fins, wings, shards) read far better than ball+cone blobs; ROCK icosahedron for ores/coal. Lights: ambient 1.05 + key 2.3 + fill + rim. A test asserting `<= ICON_CAMERA.fill` is self-consistent (mutant of the const passes): assert an absolute floor too. Contact sheet: /tmp/gfx2/sheet.sh style (rsvg 2D + 3D pair on #5a4a38).
