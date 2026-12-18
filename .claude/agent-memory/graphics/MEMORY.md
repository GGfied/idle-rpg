# graphics memory (trimmed 2026-12-18; full: docs/archive/graphics-MEMORY-2026-12-18.md)
## 3D rig / three (render/three)
- 2026-12-18 R4 3D creatures (render/three/creature*3d.ts, creatures3d.ts table CREATURES by modelKey): ellipsoid()/tube() builders + DataTexture painters (no canvas, runs in vitest node) + cm(kind,slot) cached MeshStandardMaterial; map each creature to anim3d plan pivots (quad legs[4], spider = 8 yawed holders w/ inner pivot, bird wings, humanoid arms+gear 'weapon' pivot). Subfolders of render/three can't import ../ or @render/three/x (index-only rule): keep files flat. Global DETAIL=0.7 keeps tris <2500; Torus ribs are not LOD'd. prettier expands long mk() calls to >300 lines/file: write shorter lines up front. Preview: render/three/bake/creatures.mjs [out] [states] [t] (own vite+Chrome). A raised small body misses the centre-pixel pickObject ray: probe a patch in tests.
- 2026-12-18 R1b: clothing = extra tube layers in the SAME SkinnedMesh (humanClothes3d; Builder in humanMesh3d: tube/arc panel/ell/strap + baked 'ao' attr multiplied in paintBody). Key lists for radiusAt() MUST be ascending y (a descending skirt list silently returned garbage radii: skirt vanished); Builder.tube auto-reverses descending rings (winding). Skirts weight hips + nearest upperLeg by x so they swing with the stride. Test colours: THREE.Color is linear, compare hue ratios via new THREE.Color(hex), and exclude belt band when checking apron. Dump geometry bounds in a throwaway vitest instead of guessing from renders. Another run's half-written file breaks vitest globally: retry after a wait.
- 2026-12-18 R1 rig (human*.ts, gear3dReal.ts): skin weights = chain(bones,joints,halfwidths)+smoothstep; keep the top-4 strongest influences, NOT first 4. Vertex-colour regions (regA/regB/regT + paintBody) recolour armour without geometry; face features = tiny blob meshes merged into head geometry; hair = lathe shell with bisected rim. Preview: `E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 node src/render/three/bake/turnaround.mjs [out] [style] [cy] [half]`; fix camera framing first. gear3d delegates to gear3dReal via DI (import cycle).
- 2026-12-18 3D combat anim (anim3d.ts): attack 0.7 s windEnv/strikeEnv; ONE_SHOT exported. Changing a one-shot length breaks tests sampling fixed seconds. Hit flash = unlit MeshBasic white then red.
- 2026-12-18 3D gear: stash userData.baseMat BEFORE the first material swap; refresh Actor.meshes/origMats after adding meshes. Weapons hang off the unscaled hand pivot (rig.hand).
- 2026-12-18 3D item models (itemModels3d.ts): ITEM_SPECS table + parseGear; fit icon camera from real vertices. Icon bake: `E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 node src/render/three/bake/bakeItemIcons.mjs [ids]`; bake entry must live in render/three/. Flat heads need faceCamera yaw; fill 0.9, outlined() post-process; side profiles/extruded poly beat blobs. PNG size test: glob '?inline'+atob. Assert absolute floors, not only `<= const`.
- 2026-12-18 3D minimap: second pass into small WebGLRenderTarget, readRenderTargetPixels, flip rows; hide sprites/figures, null fog, restore in finally.
- 2026-12-18 3D splat floats (feedback3d.ts): TextTexture gets optional 3rd arg SplatKind; fan-out = px * 2*dist/(viewH*P11) along camera.matrixWorld col 0. canvas tests: vi.stubGlobal("document") (node env). world3d.floatText forwards only 3 args -> integrator must forward opts.
- 2026-12-18 3D sprite text (sizeAttenuation:false): scale = 2*cssPx/(viewH*P11) (P11 = projectionMatrix[1][1]); label sprite center.y=0.
- Mutant copies: rsync absent -> cp -r into fresh /tmp dir. `npm run test` >120 s: long timeout.

## 2D
- Minimap overlay: wrap Frame.tileToPx so markers+labels share one path; new Minimap2D ctx methods optional; labels near centre get nudged.
- 2D monsters: monsterArt.ts MONSTER_ART by modelKey (5 plans), outline LAST; death rotate 90 (humanoid) or flip+squashY; scatter noise reads as sheep -> explicit patches; render tests can't import @features: hand-pin id lists.
- Phone labels: nameplates.ts nameplateStyle(viewW), resolvePlate; labelClampOffset, keepOutShift (MAX_SIDE_SHIFT 40 css px). Flip only the body child, never the container.
- Figures: figureArt.ts 36x64, looks = data (figureLooks.ts). New traits = optional FigureLook fields. Facilities = ObjectKind (objectArt + OBJECT_FOOTPRINTS + VIEW_HIT_BOUNDS).
- Icons: one generator src/assets/sprites/gen/gen_items.py; itemIconSource(id). New params default off (old SVGs byte-identical; cmp). New ids fail itemIconsEverywhere until items registers them. Always contact-sheet 1x/2x/4x each iteration ('what does it look like'). Add ids to itemIcons.test + groundItems.test.
- Nodes: shared painters pixelArt.ts; rocks need body AND vein colour differ; hit-box consts from measured art.

## Workflow / Phaser
- Pure painters, thin Phaser files (`import type Phaser`); preview via esbuild bundle + headless chrome screenshot. Save only compiling edits; run `npm run lint`; never prettier over whole src/render.
- User's Chrome = Phaser CANVAS: no fillGradientStyle/batchDrawFrame tint; check new gradients under CANVAS. Tint only multiplies.
- Camera: never roundPixels with lerp follow; camera.ts startFollow wrapper; HUD insets via app/scenes/visibleArea.ts.
- Pooled Containers with cullToCamera: uncullFromCamera on release.
- Minimap: tile grid not iso; shared paint() via Frame; tests call clearMinimapLabelCache.
- Adding kinds: rock (rockArt, views, test lists), object (see above), terrain (palette, decorate, MINIMAP_PALETTE).
