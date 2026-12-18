# graphics memory
Full history: docs/archive/agent-memory-graphics-2026-10-09.md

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

## Adding kinds (checklists)
- Rock kind: rockArt (ROCK_LOOKS, new kindSeed), views.ts (RockKind, NODE_FOOTPRINTS, PIXEL_HIT_KINDS, VIEW_HIT_BOUNDS), nodeArt/itemIcons/groundItems test lists.
- Object kind: ObjectKind + OBJECT_FOOTPRINTS + VIEW_HIT_BOUNDS + OBJECT_ART (render/objectArt.ts), plus features/world ObjectKind (map owns).
- Terrain kind: palette + tilemap decorate + MINIMAP_PALETTE. New HitKind: VIEW_HIT_BOUNDS. Hit bounds derive from the draw constants; changing them breaks app/objectAtPoint.test (tell integrator).
- Imports inside render/ via @render/*; depth = depthFor (ENTITY + tx+ty + tx*1e-4).

- 2026-12-18 New item ids (e.g. monster drops) fail itemIconsEverywhere until gen_items.py has an icon: add a build_xxx() merged in build(), cmp old SVGs unchanged, copy only new ones, add ids to itemIcons.test.ts list. Drops use _shade/_segd helpers; detailed icons are >4 KB (file URLs, not data URLs).
- 2026-12-18 Gear icons: gear_icon(parts,[(poly,kind)]) in gen_items.py = one shape per piece, ramp per tier (BRONZE/IRON/STEEL + gloss streak, LEATHER + stitch dots); weapons use the axe (u,v) haft frame. Symmetric heads (battleaxe) need sym=True lighting or one blade reads dark. 1x/2x contact sheet via rsvg-convert + montage (`montage` with no args prints usage: always pass files).
- 2026-12-18 3D gear: swapping materials for tint must stash the original (userData.baseMat) BEFORE the first swap or clearing can't restore (test caught it); refresh Actor.meshes/origMats after adding meshes or the hit flash skips them. Weapons/tools hang off the unscaled hand pivot (rig.hand), hide via anim3d reset/hideWeapon.
