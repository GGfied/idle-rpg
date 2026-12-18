# hud memory
Full history (pre-trim): docs/archive/agent-memory-hud-2026-10-09.md

## User rules
- Toggles positive: "Sound"/"Show HUD", On = active; invert at the row (checked=!muted), key descriptions by shown value (sound.enabled, hud.visible).
- Settings use Off/1-5 radio steps (StepControl + volumeSteps.ts), never sliders. No standalone mute button.
- Unlock tree: locked node = "Unknown" + "?" only (no ItemSlot/label/aria-label). First draft must be the visual form asked for.

## Testing (no jsdom; vitest env node)
- Store-driven overlays (TargetBox): pure `xView(ids, instances, defs)` helper + presentational `XView`; connected selector returns a primitive string key so ticks don't re-render; linger via useEffect timer (2026-12-17).
- Feature menu options: pass through itemMenuOptions `extra` (listed first) instead of per-feature branches (2026-12-17).
- Pref toggle pattern: export a pure `XRow({on,onChange})` over ToggleRow from SettingsPanel, connected wrapper uses `useApp(s=>s.prefs.x)` + `useSetPref()`; test the Row via renderToStaticMarkup (2026-12-17).
- Keep logic in pure, unit-tested helpers in ui/*.ts (tabSelect, itemMenu, chatScroll, runToggle, worldMapView...).
- Components: renderToStaticMarkup in .test.tsx, strip `<!-- -->` before asserting text; or call the component fn and invoke props.onClick/onSelect.
- Split a pure `XView` (props in, callbacks out) from the store-connected wrapper; test the View.
- Fakes: Pick<> structural fakes cast via unknown; injected fn default params fire on undefined, so test "missing" with null.
- `import x from '@app/ui/Hud.tsx?raw'` works; `.css?raw` is empty in vitest -> verify CSS in e2e.
- e2e: open overlays via `window.__idleRpg.store.setState` + tests/e2e/lib.mjs withGame/forEachViewport. store.setTab on the active tab TOGGLES panelOpen (guard s.tab!==x). Phone sheet is folded by default: click [aria-label="Expand panel"]. Harness rect() returns centre x,y.
- Run build separately from `a && b`; failures outside app/ui: report, don't fix.

- 2026-12-19 Tab strip: always render icon+label spans, CSS swaps by <768px (components/TabStrip.tsx); desktop sidebar (~282px) also clipped, so .tabs wraps >=768px. Check desktop too, not just phone; measure via scrollWidth>clientWidth in CDP.

- 2026-12-19 U1: 8 tab buttons won't fit a phone (5 tabs+gear+fold already 7): put new panels as sub-tabs inside an existing tab (components/SubTabs.tsx). NEVER backdrop-filter on anything over the WebGL canvas (blacks the 3D area on phone); use opaque rgba. Phone overlays anchored to `.chatbox`-style `bottom:100%+var(--chat-strip-h)` must be rendered as siblings of ChatBox. CSS guard test: no Node types, so read styles.css via `await import(/* @vite-ignore */ 'node:'+'fs')`. A CSS comment containing a banned word trips string-based CSS tests.

## CSS / layout
- Desktop sizes are :root vars (--hud-w, --mm, --orb, --chat-w/h, --fs) in styles.css; new fixed px -> new var. <768px = phone.
- Multi-rule CSS change = ONE scripted save (no half state in HMR).
- Controls over the canvas: pointer-events:auto, z-index, >=44px, onPointerDown stopPropagation. Scrollable overlays add touch-action:pan-y + overscroll-behavior:contain.
- Transient banners: top band LEFT of the minimap cluster, never mid-screen (player is near centre).
- Unlock tree is a SIBLING of .skill-detail; columns repeat(var(--n),minmax(0,1fr)). .slot outside a grid needs explicit width/height.

## Components / patterns
- Prayer (2026-12-18): PrayerView (pure) + guarded PrayerPanel slice; orb quick-toggle = pure quickPrayerTap + useRef of last set; orb tests via ?raw of Minimap.tsx (no jsdom); new tab = TabId edit in store.ts (reported). Use useRuntime().store.getState() in handlers (useApp has no getState). Test array indexing needs `!` (noUncheckedIndexedAccess).
- Quests (2026-12-18): build UI against guarded `slice(s) as QuestSlice` selectors with a TODO naming the expected store fields; pure view helpers in ui/questView.ts, colours as --quest-* CSS vars (tests assert var names). Run prettier --write on new files before lint. Mutants: tar copy to /tmp, not rsync.
- 3D minimap (2026-12-18): keep throttle/yaw logic in a pure timer-free feed (ui/minimap3dFeed.ts) called from the existing rAF, so unmount = cancelAnimationFrame and it is unit-testable without jsdom; style overlay canvas via a class swap, not inline.
- Gear/shop (2026-12-18): keep menu entries in pure helpers (equipMenuOptions) so the menu order/locked state is unit-testable; read game state at tap time via runtime.store.getState() instead of subscribing; a new tab needs TabId in store.ts (integrator-owned, I made the 1-line edit and reported it); shop/bank overlays reuse .bank-overlay; test click handlers by expanding function components and calling props.onClick on aria-label (no jsdom).
- One-tap actions: pure `slotTap(selected,slot,itemId)` in slotDrag.ts (use-mode first, then data-driven itemOptions), panel only dispatches; menu stays for long-press (2026-12-18).
- Every setting row's description comes from ui/settingDescriptions.ts (exhaustiveness test).
- Inventory drag: window pointer listeners after 8px + swallowClick; slots touch-action:none.

## Cross-agent
- Missing contract field: grep first (often landed). Else optional `as unknown` cast guard, state the contract, remove once it lands. Strict setPref rejects unknown keys.
- Re-read files before every edit (parallel writers); on resume check tsc + git diff first. No edit is valid.
- eslint react-hooks plugin isn't installed: no eslint-disable for it.

## Tooling
- Headless CDP: launchChrome from tests/e2e/cdp.mjs, `node --experimental-websocket`; own vite port via tests/e2e/vite.frozen.config.mjs. dist preview: npm run build + python http.server.
- Theme (2026-12-18): bevel/stone theme is an appended override block at the END of styles.css with :root vars (--stone-*, --bevel-*, --gold); restyle shared classes there, never per panel. Style-contract test = renderToStaticMarkup of Panel/ItemSlot asserts class names. Cloud: E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 SHOTS_DIR=... works; shop needs player proximity (store openShop alone didn't show it).
- 2026-12-18 New equipment slot: add to SLOT_LAYOUT+SLOT_LABELS; per-slot extras (ammoCount) go as an optional View prop passed from the Panel, not by widening the slots Record.
- Dialogue choices (2026-12-18): story views keep hidden options; always map via `visibleChoices()` (dialogueKeys.ts) -> original `index`, never list position; extract presentational DialogueChoices to test hooks-free.
