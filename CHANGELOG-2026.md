# Changelog 2026

## 2026-12-18

### v0.5.1 · 2026-12-19 SGT

**Minimap fix**

#### Fixed

- **3D minimap when rotating the camera** - place names, icons, the player arrow and the "N" now turn the same way as
  the map, the "N" sits on the rim instead of over a place name, and the overlay lines up exactly with the map.

### v0.5.0 · 2026-12-19 SGT

**Quest-point unlocks, Old Grove, quality of life**

#### Added

- **Second bank tab** - unlocks at 6 Quest Points.
- **The Old Grove** - a walled area south-west off the shore road behind a gate that opens at 10 Quest Points: oak
  trees, iron and coal rocks, a fishing pond and hill boars.
- **Cart travel** - cart stops in Willowbrook, Stonefold Quarry and the Old Grove; travel for 20 coins at 12 Quest
  Points.
- **Wayfarer's cape** - ask the Village Guide at 18 Quest Points (every quest done); teal with gold trim, small bonuses.
- **Village Guide** explains what quest points unlock.

#### Changed

- **Coins** now show in the Inventory header (and still in Skills) with a +N flash when you gain coins.
- **Goals card** can be minimized to a small flag or hidden in Settings ("Goals card"); Pin and dismiss buttons are
  labelled.
- **Facing** - you now face the tree, rock, fishing spot, fire, range, furnace or anvil while working, in 2D and 3D.
- **3D walls** now stand up as stone blocks instead of lying flat.

#### Fixed

- **Duplicate panel titles** on phones.

### v0.4.0 · 2026-12-19 SGT

**Tutorials, storyline, achievements and goals**

#### Added

- **Tutorial quests** - the Village Guide (next to where you start), the Quarry Foreman and Brannoc teach every skill in
  seven short quests: Chop Chop, A Fine Catch, Hot Off the Fire, Rock Solid, Hammer and Flame, First Blood and A Quiet
  Word. Each gives a starter item, XP, coins and a quest point.
- **Storyline** - Tracks in the Woods, Raiders at the Farm and The Camp Leader unlock one after another.
- **Achievements** - 51 milestones (a Quests -> Achievements tab) with progress bars, rewards, secret entries, 7 titles
  to pick from and an unlock popup and sound.
- **Goals card** - always shows your next goals (quest steps, new quests, near-finished achievements, skill unlocks,
  quest-point unlocks); pin or dismiss them, tap to be pointed the right way.
- **Quest-point unlocks** - Willowbrook Arms iron gear at 4 quest points, the Guild Clerk's Guild Supplies at 8, and
  veteran stock after Raiders at the Farm. Locked stock stays visible with its requirement.

#### Changed

- **Phone tabs** - icons on narrow screens so nothing is cut off.
- **Quest offers** you have already taken no longer show in conversations.
- **Prayer drain** - now matches RuneScape (early prayers last 3x longer).
- **Saves** - version 7 adds achievements, goals and story progress.

#### Fixed

- **Black 3D view** on phones when the bottom panel was open.
- **Altar sound** no longer plays when your prayer is already full.

### v0.3.0 · 2026-12-19 SGT

**Prayer and quests**

#### Added

- **Prayer book** - a Prayer tab with 8 prayers unlocked by Prayer level: Stone Ward, Iron Ward (defence), Oak Arm,
  Ironbark Arm (strength), Keen Edge, Razor Edge (attack), Quick Mend (faster healing) and Keepsake (for later). Points
  drain while prayers are on and everything switches off at 0; one prayer per kind at a time. The prayer orb glows when
  a prayer is on and taps all prayers off and back on.
- **Willowbrook Shrine** - a stone altar south of the village green; Pray-at refills your prayer points.
- **Prayer on your character** - active prayers show as icons above your head with a soft glow and a flash when switched
  on, in 2D and 3D.
- **Quests** - a Quests tab (journal) with quest points, colour-coded status and step-by-step progress, and a "Quest
  complete!" popup with your rewards. Three quests: Quills for the Clerk, Rats in the Strongroom and A Blade for Brannoc
  (needs Smithing 5). Hand-ins unlock only once a quest is started.
- **Sounds** - prayer on/off, running out of prayer, recharging at the altar, starting and completing a quest.

#### Changed

- **Saves** - save version 6 adds quest progress; older saves load with no quests started.

### v0.2.17 · 2026-12-18 SGT

**Better gear, arrow slot**

#### Added

- **Ammo slot** - the Equipment panel has an Ammo slot (right of the amulet) that holds a whole stack with its count;
  tap it to take the stack off. Nothing fills it yet - arrows come with ranged combat.

#### Changed

- **Gear looks** - full helms now have a neck guard, cheek plates, brow ridge and a visor with breathing holes; medium
  helms sit on the head with a rim and nose guard; hoods drape onto the shoulders; platebodies get a shaded breastplate,
  plate lines and layered shoulder plates; platelegs get thigh plates; kite shields get a rim, stripe and boss; capes
  get folds. The 2D character gets matching plate lines and helm shapes.

### v0.2.16 · 2026-12-18 SGT

**Gear on your character**

#### Added

- **Worn gear in 2D** - your character now shows helmets, body armour, leg armour, gloves, boots, shield, cape and
  amulet in the item's metal or leather colour, not just the weapon.
- **More gear in 3D** - capes, amulets and rings now show on the realistic character; helmets no longer let the face
  poke through, shields face forward on the off hand, and amulets hang as a pendant.

### v0.2.15 · 2026-12-18 SGT

**Polish batch: living 3D world, fixes, combat sounds**

#### Added

- **Combat sounds** - your hits and misses, monsters hitting or missing you, a monster dying and your own death each
  have their own sound (on the effects volume; spaced out so crowd fights don't get noisy).
- **3D shorelines and grass** - water edges curve naturally with a pulsing foam line, grass tufts sway on open grass,
  and tree shadows sway with their leaves.

#### Changed

- **3D ambient motion** - water, grass and trees now move clearly and at the right speed on any phone.
- **Dropped items in 3D** - show the same picture as in your inventory, with a count on stacks.
- **3D opens faster** - textures are prepared at startup.
- **Tapping yourself** - in 3D a tap on your own character now reaches whatever is behind you.

#### Fixed

- **Death** - dying now ends the fight: you respawn standing still and monsters head home.
- **Boxed in** - chat says "Something is in the way." once, and the game no longer re-searches a full route every tick.
- **Memory** - switching between 2D and 3D no longer leaks a copy of the world each time.

### v0.2.14 · 2026-12-18 SGT

**Monsters stand and fight**

#### Fixed

- **Your hits going missing** - a monster you're attacking no longer runs off when hurt or walks back home when chased
  away from its spawn (it moved as fast as you, so you never caught up and it healed to full); it now stays and fights,
  and only goes home once you walk away. Rats and bandits no longer flee at low health.

### v0.2.13 · 2026-12-18 SGT

**Living 3D world**

#### Added

- **3D ambient animation** - water now flows with drifting ripples, glints and a gentle bob, wind gusts ripple across
  the grass, and tree canopies sway in the breeze, like in 2D; it follows the Animations setting (reduced halves it,
  off stops it) and adds no extra draw work.

### v0.2.12 · 2026-12-18 SGT

**Faster 3D on phones**

#### Changed

- **3D performance** - shadows now come only from characters, monsters, trees and rocks, cutting a phone frame from
  about 490 to about 50 draw calls; on phones the game checks its frame speed for the first few seconds and turns
  shadows off for the session if your phone is struggling; switching to 3D no longer freezes while textures are
  painted.

### v0.2.11 · 2026-12-18 SGT

**Collision, walking away from fights**

#### Changed

- **No overlapping** - you, monsters and villagers never share a tile: your route goes around them, tapping a monster's
  tile walks you beside it, you can't cut diagonally past a blocked corner, and if a crowd boxes you in you wait or
  fight your way out.
- **Monsters keep their own space** - monsters no longer stack on one tile, spawn only on free tiles, and attack from a
  tile directly beside you instead of standing diagonally.
- **Walking away from a fight** - tapping the ground mid-fight walks you away instead of pulling you back to the
  monster; monsters can still chase and hit you, and once you stop you fight back as before.

### v0.2.10 · 2026-12-18 SGT

**Smooth 3D movement, combat facing**

#### Changed

- **3D movement** - you and monsters now ease into a walk, keep a steady pace across tiles, round corners and settle
  smoothly on the last tile; turning is quick but smooth instead of snapping, and the walk animation slows with you.
- **Combat facing** - you turn to face what you're fighting, even standing still or two tiles away, and monsters in
  combat turn to face you.
- **Combat chat** - a hit that deals 0 now reads as a miss ("The chicken misses you.").
- **Tapping monsters in 3D** - tapping on or right next to a small or moving monster (chickens, rats) now attacks it
  instead of walking you to the ground beside it.

### v0.2.9 · 2026-12-18 SGT

**Painted 3D textures**

#### Changed

- **3D textures** - the world is now painted instead of flat colour: continuous grass with blade strokes and clover (no
  more tile checkerboard), pebbled dirt and sand paths that fade softly into grass, rippled water, bark and leaf speckle
  on trees, cracked lichen rocks, timber-and-plaster and stone walls, slate, thatch and clay-tile roofs, plank doors and
  wood-grain bridges. Phones use smaller textures.

### v0.2.8 · 2026-12-18 SGT

**Realistic 3D characters**

#### Changed

- **3D characters** - you and the villagers now use the realistic human model with natural animations: walking with
  planted feet at your real movement speed, running, idle breathing, overhead chop and mine swings, fishing, cooking,
  sword or fist attacks that play out fully, hit flinch and death fall.

### v0.2.7 · 2026-12-18 SGT

**Combat chat, 3D lighting**

#### Added

- **Combat in chat** - fights now log to the chatbox: "You attack the goblin." / "The giant spider attacks you!" once per
  fight, then each swing: "You hit the goblin for 3.", "You miss the goblin.", "The goblin hits you for 2.", "The goblin
  misses you."
- **Realistic human animations (off for now)** - procedural walk/run with planted feet, idle breathing, chop, mine, fish,
  cook, sword and fist attacks, hit flinch and death fall; switched on in a later version.

#### Changed

- **3D lighting** - sun shadows (off on low-end phones), natural muted colours, gradient sky with matching fog, deep
  teal water, and no more light cracks between ground tiles.

### v0.2.6 · 2026-12-18 SGT

**3D hit splats**

#### Changed

- **3D damage numbers** - hits now show OSRS-style red discs with the damage number (blue "0" for misses) that pop in,
  hold and fade, and fan out sideways when hits come fast, like 2D; your own damage taken uses them too.

- **3D monsters** - each of the 10 monsters is now its own textured model instead of 4 shared shapes: feathered
  chicken with comb, rat with a long tail, patched cow with horns, green big-eared goblin with a cleaver, 8-legged
  spider with a red mark, tusked boar, membrane-winged bat, grey wolf, bandit with bandana and scarf, and a bony
  skeleton; attack, hit and death animations work on them.

#### Fixed

- **XP drop text** - "+1.3299999999999272" style numbers now show as "+1.3".

#### Added (not visible yet)

- Groundwork for semi-realistic 3D people: a skinned body with clothing (tunics, belts, boots, coats, apron), muscle
  shape, hands, fuller heads and hair; behind a switch until their animations are ready.

### v0.2.5 · 2026-12-18 SGT

**2D combat feedback**

#### Added

- **2D hit splats** - red disc with the damage number on a hit, blue "0" on a miss, for you and monsters; they rise,
  fade and fan out when hits come fast; follow the Effects setting.
- **2D attack swing** - your character winds up and strikes with a blade tinted to your weapon's metal (or punches
  when unarmed), facing the target; a short flinch when you're hit.
- **Attack marker** - tapping a monster shows a red crosshair.

### v0.2.4 · 2026-12-18 SGT

**Monsters in 2D, readable 3D combat animations**

#### Added

- **Monsters in the 2D world** - all 10 monsters drawn as original pixel art with idle, walk, attack, hit and death
  frames; tap to attack (red marker), long-press for Attack / Examine / Cancel; HP bars and level-coloured
  nameplates. (2D damage numbers and a proper 2D player attack swing come next; the player uses the mining swing for
  now.)

#### Fixed

- **3D combat animations were cut off** - the scene snapped back to idle before the swing finished, so attacks looked
  like nothing happened. Swings now play in full.

#### Changed

- **3D combat poses** - longer (0.7 s) attacks with a wind-up, lunge and weapon arc; animals rear up and lunge, birds
  peck, slimes squash and stretch; hits knock back with a white-then-red flash; deaths stagger and topple.

### v0.2.3 · 2026-12-18 SGT

**Smithing, a village smithy, 3D-looking HUD and icons, smaller labels**

#### Added

- **Smithing** - smelt bronze (copper + tin), iron (iron ore; can fail early on) and steel (iron ore + 2 coal, lvl 30)
  bars at the furnace; smith all 24 bronze/iron/steel weapons and armour pieces at the anvil with a hammer; picker with
  levels, inputs and 1 / 5 / 10 / All; locked items greyed with the level needed. Furnace whoosh, fail fizzle, anvil
  clang and hammer taps.
- **Willowbrook Smithy** - furnace and anvil just north of Brannoc; he sells hammers and buys bars.
- **Brannoc's own look** - leather apron, soot-dark tunic and beard, in 2D and 3D.
- **3D-rendered item icons** - every item is a small 3D model rendered at a 3/4 angle with an outline and shadow, used
  everywhere (inventory, bank, shop, ground; both modes), sharp on phones.
- **3D minimap** - in 3D mode the minimap is a live top-down view of the 3D world that turns with your camera; dots,
  arrow and area names sit on top; the N marker points to true north.
- **Bevelled HUD** - stone-and-wood panels, raised tabs, glossy orbs and inset item slots.

#### Fixed

- **Labels too big on phones** - 3D labels were drawn ~2.75× too large (now ~11–13 px names, 13–15 px numbers, above
  heads); 2D names are 11 px on phones and no longer overlap; the phone minimap shows at most 2 area names.
- **Shop** - an item the shop doesn't stock paid 25% extra on its first sale.

### v0.2.2 · 2026-12-18 SGT

**Wear gear and shop at Willowbrook Arms**

#### Added

- **Equipment tab** (between Inventory and Skills) - your worn gear laid out by slot; tap a worn item to remove it;
  Attack / Defence / Strength bonuses and weapon speed.
- **Wield / Wear** - one tap on gear in the inventory equips it; long-press lists Wield or Wear first. Gear you can't
  use yet is greyed with its requirement ("Requires Attack 5 (you: 1)").
- **Willowbrook Arms shop** - Trade with Brannoc (or "Let's trade." in his chat) opens it: tap to buy 1, long-press
  for 5 / 10; sell side lists what he'll buy with prices; walking away closes it. Full-screen on phones.
- **Gear in 3D** - your weapon, shield, helm, body, legs, gloves and boots show on your character in their tier colour;
  attacks swing the weapon; tools still show while skilling. Brannoc wears a leather apron.

### v0.2.1 · 2026-12-18 SGT

**Gear groundwork, one-tap bury, icon and minimap polish**

Save version 5 (adds worn gear and shop stock; older saves load with defaults).

#### Added

- **Combat gear** (`core/equipment`) - 10 slots; bronze / iron (lvl 5) / steel (lvl 10) daggers, swords, maces,
  battleaxes, helms, platebodies, platelegs, kiteshields and a leather set, each with its own icon. Worn gear's
  attack, defence and strength bonuses and the weapon's speed now count in combat. (Wield/Wear buttons and the
  equipment panel come next.)
- **Gear drops** - goblins drop bronze (1/40), bandits iron (1/50), skeletons iron (1/60) and rarely steel (1/200),
  wolves and hill boars leather (1/30).
- **Willowbrook Arms** (`features/economy`) - shop logic: bronze, iron and leather for sale, buys back all gear at 40%,
  stock-based prices, restock over time. Shopkeeper Brannoc the armsman stands north of the village road with a short
  greeting. (The shop screen comes next.)

#### Changed

- **Bones** - one tap in the inventory buries them; burying now shows a floating "+4.5" Prayer XP in 3D.
- **Icons** - bat wing and bandit bandana redrawn so they read at small size.
- **Phone minimap** - long area names show at a smaller size or as their first word instead of being left out.

### v0.2.0 · 2026-12-18 SGT

**Monsters and melee combat (3D)**

Version 0.2.0. Monsters now live in the world and you can fight them in the 3D view. Save version 4 (older saves load
with the new data at defaults).

#### Added

- **Monsters in 3D** - chicken, giant rat, cow, goblin, giant spider, hill boar, cave bat, wolf, bandit, skeleton in
  Willowbrook Meadow, Goblin Camp, Spider Grove, Wolf Hills, Bandit Camp and Skeleton Crypt; they wander, aggressive
  ones attack players under twice their level, give up when led too far, and respawn. Nameplate "Goblin (level 5)" in
  green/yellow/red by level difference.
- **Melee combat** - tap a monster to attack (long-press: Attack / Examine / Cancel); fists for now (no weapons yet);
  OSRS-style hit chance and max hit; monsters hit back and you retaliate; attack/hit/death animations, HP bars, red
  damage and blue miss splats; XP: 4 Strength + 1.33 Hitpoints per damage.
- **Death** - "Oh dear, you are dead!": respawn in the village with full HP, nothing lost.
- **Loot** - bones always (big bones from boars, wolf bones from wolves), coins from goblins, bandits and skeletons,
  plus feathers, raw chicken/beef, cowhide, rat tails, spider silk, bat wings, boar tusks, wolf pelts, bandanas, bone
  fragments and goblin charms, each with its own icon.
- **Coins** - a wallet balance shown under the Skills panel totals; coin drops go straight in.
- **Target box** - name, level and HP of what you're fighting; stays 3 s after the kill.
- **Bury bones** - "Bury" first in the bones menu; Prayer XP 4.5 / 9 (wolf) / 15 (big); shows in the skill tracker.

#### Changed

- **Spider Grove** sits north in Whispering Wood, at least 7 tiles from any path; aggressive areas are kept 6+ tiles
  from paths, bridges and facilities.

### v0.1.10 · 2026-12-18 SGT

**Phone performance, memory leaks, 2D fixes, and the combat groundwork**

#### Changed

- **3D on phones** (`src/render/three/`) - pixel ratio capped at 1.5 and no anti-aliasing on touch screens; trees and
  rocks drawn in shared batches (about 275 node draws down to about 14); objects beyond the fog hidden; static meshes
  no longer recalculated every frame; camera draw distance 200 → 80; the 3D world is fully released on switching to 2D.
- **Minimap area names** (`src/render/minimap.ts`) - drawn on a dark backing and kept clear of the player arrow; a
  name that can't fit clear of it is left out instead of drawn faded underneath.
- **2D cooking pose** - the free hand now hangs at the player's side instead of crossing the body.
- **2D facings** - each facing has its own arm reach, so poses in different directions no longer look the same.

#### Fixed

- **Leaks when switching 2D ↔ 3D** - window/resize/observer listeners released on destroy, Phaser's unused sound
  listeners off, Phaser's visibilitychange listener removed.

#### Added (not playable yet - wiring comes next)

- **Combat** (`features/combat`) - melee with fists or a weapon, OSRS-style hit chance and max hit, attack speed,
  retaliation, XP (4 Strength + 1.33 Hitpoints per damage), drops, respawn at the save point with nothing lost.
- **Monsters** (`features/monsters`) - chicken, giant rat, cow, goblin, giant spider, hill boar, cave bat, wolf,
  bandit, skeleton; wander, aggression, leash, flee, respawn; bones always, plus 13 new drop items.
- **Spawn areas** (`features/world`) - Willowbrook Meadow, Goblin Camp, Spider Grove, Wolf Hills, Bandit Camp,
  Skeleton Crypt; respawn point in the village.
- **Wallet** (`features/economy`) - coins as a balance, never an item.
- **Bury bones** (`features/skills/prayer`) - Prayer XP: bones 4.5, wolf bones 9, big bones 15.

### v0.1.9 · 2026-12-18 SGT

**3D world: tap through yourself, nameplates, tap markers, XP drops**

#### Added

- **`src/app/scenes3d/feedback3d.ts`** - in 3D: tapping a tree or NPC behind your character picks it; "You" and NPC
  nameplates (hidden with Show HUD off); yellow walk / red action ring where you tap; "+N" XP drops in the skill colour
  (follows the XP drops setting); gold level-up burst; red damage numbers when you are hit. Effects follow the Effects
  setting.

### v0.1.8 · 2026-12-18 SGT

**3D world: visible axe, pickaxe and rod**

#### Fixed

- **`src/render/three/figure3d.ts`** - the held axe, pickaxe and rod were parented under the scaled hand mesh and
  drawn at 15% size (an axe ~9 cm long); they now mount on an unscaled hand pivot at full size (axe 0.6, rod 1.4).
- **`src/app/scenes3d/createGame3d.ts`** - tapping your own character in 3D no longer walks you a tile and cancels
  what you were doing.

#### Added

- **`src/render/three/feedback3d.ts`** - nameplates, tap marker, rising XP/hit numbers and level-up burst for 3D
  (built; shown in a coming version).
- **`pickObject(x, y, { skip })`** - picking can look past given ids (e.g. the player) to what is behind them.
- DEV `__idleRpg.debug3d()` (pick, trees, tileToClient) and `tests/e2e/chop3d.e2e.mjs` (work in progress).

### v0.1.7 · 2026-12-18 SGT

**3D world: animations, NPCs and HP bar**

#### Fixed

- **3D player no longer slides** - it walks, runs, chops, mines, fishes and cooks (the figure was added but never
  given an animation state).

#### Added

- **`src/app/scenes3d/player3d.ts`** - player look from Settings (changes live), Animations On/Reduced/Off applied
  live, flinch on hit, collapse at 0 HP, HP bar while hurt.
- **`src/app/scenes3d/npcs3d.ts`** - NPCs in their looks; tap to talk (or use a selected item), long-press for
  Talk/Trade/Examine.
- **`src/app/scenes3d/monsters3d.ts`** - ready for monsters (spawn, move, attack, HP bar, death), shown once the game
  has a monsters feature.
- **`src/app/game/playerAnim.ts`** - one animation-state derivation shared by 2D and 3D; NPC menu options shared too.

### v0.1.6 · 2026-12-18 SGT

**3D world: buildings, facilities, fires and ground items**

#### Added

- **`src/app/scenes3d/props3d.ts`** - in 3D the world's buildings (roofs fade inside) and facilities appear; fires
  appear when lit and go out when burnt; item piles follow the ground. Tap a facility to use it (bank, smelt, cook,
  pray), tap a fire to cook, tap a pile to take it; long-press for the same menus as 2D; use a selected item on a
  facility or fire.
- **`src/app/game/objectMenu.ts`** - facility, fire and ground-pile menu options shared by 2D and 3D.

### v0.1.5 · 2026-12-18 SGT

**Experimental 3D world (Three.js) behind Settings → "3D world"**

Version 0.1.5. A first 3D view of the world, built with Three.js and drawn from code in a low-poly style, with an
OSRS-style camera. It is off by default; turning on Settings → Visuals → "3D world" swaps the 2D world for the 3D one
in place, and turning it off swaps back. Game logic, saves and the HUD are shared by both views.

#### Added

- **`three` 0.187.0**, **`@types/three` 0.187.0** - pinned; ESLint lets only `src/render/three/**` and
  `src/app/scenes3d/**` import them.
- **`preferences.world3d`** (default false) - additive pref, no version bump; non-boolean stored values fall back to
  false.
- **Settings → Visuals → "3D world"** (`World3dRow`) - "Experimental. Shows the world in 3D."
- **`src/render/three/`** - `createWorld3d`: chunked low-poly ground in the 2D map colours with translucent water and
  bridges; camera that follows the player (drag to rotate/tilt, wheel/pinch to zoom, arrow keys rotate; tilt 30–70°);
  tap-to-tile and tap-to-object picking; low-poly trees (normal, oak, willow, pine), rocks (copper, tin, iron, coal) and
  fishing spots with depleted states; buildings with roofs that fade when you walk inside; bank, furnace, range, anvil
  and altar; flickering fires (up to 4 lit); item piles on the ground; player/NPC figures in their 2D looks and
  low-poly monsters (humanoid, quadruped, blob, bird) with walk/run/chop/mine/fish/cook/attack/hit/death animation
  that follows the Animations setting, and overhead HP bars. (Buildings, facilities, fires, items, NPCs and monsters
  are built but not yet placed in the 3D world.)
- **Trees, rocks and fishing spots in 3D** - tap to chop/mine/fish (or use a selected item), long-press for the same
  menu as 2D with locked reasons; stumps, rubble and respawns; fishing spots move.
- **`src/app/game/nodeMenu.ts`** - the tree/rock/spot tap and menu logic shared by 2D and 3D.
- **`src/app/scenes3d/createGame3d.ts`**, **`src/app/modeSwitch.ts`** - mounts the 2D or 3D world from the pref and
  swaps on change; tap to walk in 3D. DEV hook `__idleRpg.mode()/playerTile()/tileToClient()`.

#### Fixed

- **`src/app/scenes/WorldScene.ts`** - a resize callback after the 2D world was destroyed no longer touches the dead
  camera.

## 2026-10-09

### v0.1.4 · 2026-10-09 SGT

**Cooking skill tree, Animations default On, gentler Reduced walk, and a CPU-aware e2e harness**

Version 0.1.4. The Cooking skill gets its unlock tree, the game no longer switches itself to Reduced animations from
the browser's reduce-motion flag, Reduced mode walks instead of sliding, and e2e runs now leave CPU free and share
one dev server.

#### Added

- **`src/core/persistence/fixtures/prefs-v1.json`** - a saved v1 preferences fixture (visuals `reduced`) for the
  v1 -> v2 migration test.
- **`tests/e2e/cpuGate.mjs`**, **`tests/e2e/cpuGate.test.mjs`** - a machine-wide gate: a test starts a headless
  Chrome only while fewer than 4 run and load1 + 1 stays within 80% of the cores, so the machine keeps 20% free;
  `budgetJudge` subtracts the time spent queued at the gate from a file's time budget.
- **`tests/e2e/warmPage.mjs`** - loads the game once and imports every `/src/...` module the tests use, so the shared
  dev server transforms them once per run.
- **`tests/e2e/animDefault.e2e.mjs`** - in Brave with reduce-motion on: a fresh profile shows Animations and Effects
  On, a saved v1 `reduced` migrates to On, and a Reduced picked in Settings survives a reload.
- **`tests/e2e/animReduced.e2e.mjs`** - walk swing at On, Reduced (half) and Off, desktop and phone, in Brave.

#### Changed

- **`src/app/game/skillUnlocks.ts`**, **`src/app/ui/panels/SkillUnlocks.tsx`** - Cooking now has an unlock tree: a
  `food` kind built from `COOKING_RECIPES` (cooked item at its level), shown as a "Food" branch.
- **`src/app/game/skillUnlocks.test.ts`**, **`src/app/ui/panels/SkillUnlocks.test.tsx`**,
  **`tests/e2e/skillUnlocks.e2e.mjs`** - tests for the Food branch.
- **`src/core/persistence/preferences.ts`**, **`src/core/persistence/data.ts`** - visuals always default to `on`;
  prefs version 2 with a migration that turns a stored `reduced` into `on` (`on`/`off` untouched).
- **`src/app/runtime.ts`** - removed the `prefers-reduced-motion` auto-pick; defaults come only from preferences.
- **`src/core/persistence/preferences.test.ts`**, **`src/app/prefs.test.ts`**, **`src/app/runtime.test.ts`** -
  tests for On defaults with reduce-motion on, the v1 -> v2 migration, and an explicit Reduced surviving a reload.
- **`src/render/animation/data.ts`**, **`src/render/animation/logic.ts`**, **`src/render/animation/types.ts`** -
  Reduced walks at half amplitude (`REDUCED_WALK_SCALE` 0.5) instead of 0, and a new `breathScale` keeps the idle
  breathing off in Reduced and Off.
- **`src/render/animation/gait.test.ts`**, **`src/render/animation/logic.test.ts`** - tests for the Reduced walk
  and the breathing scale.
- **`tests/e2e/run-all.mjs`**, **`tests/e2e/lib.mjs`**, **`tests/e2e/cdp.mjs`** - run-all defaults to 2 jobs, waits
  for the CPU gate, and starts one shared dev server for the whole run; children use its port; budget lines print
  wall minus gate wait.
- **`tests/e2e/isoTap.e2e.mjs`**, **`tests/e2e/smoke.mjs`** - stale checks fixed: `place()` also clears the pending
  tap, chop checks wait on the session or a log (60 ms ticks end before the swing line), and the reload check waits
  for the new page before reading the store.
- **`tests/e2e/axeSound.e2e.mjs`** - a hit sound counts only within 100 ms of a swing or log chat line, so the
  ambient music note is no longer counted.
- **`tests/e2e/nameplateClampPlay.e2e.mjs`** - the label check allows the designed keep-out shift near the HUD, and
  the drag-pan scenario uses a static NPC.
- **`vite.config.ts`** - Vitest also runs `tests/e2e/*.test.mjs`.
- **`package.json`**, **`package-lock.json`** - version 0.1.4.
- **`CLAUDE.md`**, **`.claude/agents/qa.md`**, **`.claude/agent-memory/animation/MEMORY.md`**, **`graphics/MEMORY.md`**,
  **`hud/MEMORY.md`**, **`integrator/MEMORY.md`**, **`persistence/MEMORY.md`**, **`qa/MEMORY.md`** - project and agent
  rules trimmed to size limits, plus new process rules (tasks and session file, trim long md first, 20% CPU free,
  full run-all only on request, no loops, read only your own area).
- **`docs/runbooks/2026-10-08-firemaking-cooking.md`**, **`docs/qa-coverage.md`**, **`docs/qa-log.md`**,
  **`docs/agent-progress.md`**, **`docs/archive/`** - runbook and coverage trimmed, logs updated, pre-trim originals
  archived.

---

## 2026-10-08

### v0.1.3 · 2026-10-08 SGT

**Fires and Cooking, a skill unlock tree, world-edge fade and CANVAS fixes, and a fast e2e base**

Version 0.1.3. Light logs with a tinderbox into a fire (no Firemaking skill) and cook fish or meat on it with the new
Cooking skill, each skill's unlocks shown as a tree, plus world, HUD and animation fixes and a parallel e2e harness.

#### Added

- **`src/features/facilities/data.ts`**, **`src/features/facilities/types.ts`**, **`src/features/facilities/logic.ts`**, **`src/features/facilities/index.ts`**, **`src/features/facilities/logic.test.ts`** - fires as a facility (user: lighting is a plain action, not a skill): `tinderbox` and stackable `ashes` items, a 3-tick light with no roll, burn time per log (`logs` 100 ticks, `oak_logs` 150), and pure `lightFire`/`tickFires`/`fireAt` that refuse a blocked or occupied tile and leave ashes where a fire burns out.
- **`src/app/game/firemaking.ts`**, **`src/app/game/firemaking.test.ts`**, **`src/app/game/playerAction.ts`** - lighting wired into the tick: "Light" or tinderbox-on-logs lights on the player's tile, the player steps aside (west, east, south, north) the tick the fire catches, and lighting is refused up front when every neighbour is blocked.
- **`src/features/skills/cooking/data.ts`**, **`src/features/skills/cooking/types.ts`**, **`src/features/skills/cooking/logic.ts`**, **`src/features/skills/cooking/index.ts`**, **`src/features/skills/cooking/logic.test.ts`**, **`src/features/skills/cooking/data.test.ts`**, **`src/app/game/cooking.ts`** - the Cooking skill: the six fish plus raw chicken and beef cook on a fire every 4 ticks into "Cooked ..." or burnt fish/meat, with a level-based burn chance that stops at a per-recipe level, XP per cook and chat lines; meat has no source until monsters exist.
- **`src/assets/sprites/items/shrimps.svg`**, **`anchovies.svg`**, **`sardine.svg`**, **`herring.svg`**, **`trout.svg`**, **`mackerel.svg`**, **`raw_chicken.svg`**, **`raw_beef.svg`**, **`cooked_chicken.svg`**, **`cooked_beef.svg`**, **`burnt_fish.svg`**, **`burnt_meat.svg`**, **`tinderbox.svg`**, **`ashes.svg`** - distinct icons so raw, cooked and burnt food never look alike: browned fish with grill bars and a white eye, a charred shrivelled fish, drumsticks, steaks, a tinderbox and a soft ash heap.
- **`src/render/fireArt.ts`**, **`src/render/fireTextures.ts`**, **`src/render/fireViews.ts`**, **`src/render/fire.test.ts`**, **`src/render/animation/flame.ts`**, **`src/render/animation/flame.test.ts`**, **`src/app/scenes/fireViews.ts`**, **`src/app/scenes/fireLifecycle.ts`**, **`src/app/scenes/fireLifecycle.test.ts`** - fire art with layered flames, glow and a log pile while lighting, one shared flicker that dims for the last 10% of a burn and stands still with Animations off.
- **`src/render/animation/act.ts`**, **`src/render/animation/act.test.ts`** - one-hand "act" poses: kneel and strike the tinderbox while lighting, and crouch with a skewer over the flames while cooking.
- **`src/app/game/skillUnlocks.ts`**, **`src/app/game/skillUnlocks.test.ts`**, **`src/app/ui/panels/SkillUnlocks.tsx`**, **`src/app/ui/panels/SkillUnlocks.test.tsx`** - a per-skill unlock tree in the skill detail (woodcutting, mining, fishing), built from node and tool data; locked nodes show "Unknown", a "?" and their requirement (user rule).
- **`src/render/worldEdge.ts`**, **`src/render/worldEdge.test.ts`** - the map now fades into a dark green fog over a ring of real edge ground instead of ending in a black void, drawn as one polygon per chunk and layer so no seam lines show.
- **`src/render/canvasStamp.ts`**, **`src/render/canvasRender.test.ts`** - the CANVAS renderer ignores the stamp tint, so ground textures are multiplied in by hand there.
- **`src/render/labelClamp.ts`**, **`src/render/labelClamp.test.ts`**, **`src/render/labelClampHook.ts`**, **`src/render/labelClampHook.test.ts`**, **`src/render/labelKeepOut.ts`**, **`src/render/labelKeepOut.test.ts`**, **`src/app/scenes/keepOutRects.ts`**, **`src/app/scenes/keepOutRects.test.ts`** - nameplates stay on screen: clamped 4 px inside the camera view and kept out from under visible HUD boxes.
- **`src/platform/viewport/followParent.ts`**, **`src/platform/viewport/followParent.test.ts`** - the canvas re-measures its parent whenever it changes size, which fixes the canvas staying 1280 px wide after Show HUD goes off and on.
- **`src/app/ui/tabSelect.ts`**, **`src/app/ui/tabSelect.test.ts`**, **`src/app/ui/itemMenu.ts`**, **`src/app/ui/itemMenu.test.ts`** - a tab tap now closes Settings and always shows its body; the inventory menu offers "Light" first for logs.
- **`src/render/animation/swingReach.test.ts`**, **`src/render/spotArt.test.ts`**, **`src/render/textureKeys.test.ts`** - tests for the swing reach, the fishing-spot fish size and contrast, and texture keys.
- **`scripts/lint.mjs`** - `npm run lint` runs ESLint and `prettier --check` in parallel with caches.
- **`tests/e2e/`**: **`areaBannerPlacement.e2e.mjs`**, **`areaBannerQa.e2e.mjs`**, **`ashesIcon.e2e.mjs`**, **`canvasRender.e2e.mjs`**, **`cookFire.e2e.mjs`**, **`cookPose.e2e.mjs`**, **`f3.e2e.mjs`**, **`fireArt.e2e.mjs`**, **`fireBlock.e2e.mjs`**, **`fireLight.e2e.mjs`**, **`fireVisuals.e2e.mjs`**, **`fireWire.e2e.mjs`**, **`fishArt.e2e.mjs`**, **`foodIcons.e2e.mjs`**, **`labelKeepOut.e2e.mjs`**, **`lightPolish.e2e.mjs`**, **`logPile.e2e.mjs`**, **`nameplateClamp.e2e.mjs`**, **`nameplateClampPlay.e2e.mjs`**, **`nameplateWalkStartDiag.e2e.mjs`**, **`roofs.e2e.mjs`**, **`settleFractional.e2e.mjs`**, **`skillUnlocks.e2e.mjs`**, **`tabsSettings.e2e.mjs`**, **`visualSmoke.e2e.mjs`**, **`worldEdge.e2e.mjs`** - browser checks for this round's features, plus a colour sanity smoke at key spots (user rule: look at the game).

#### Changed

- **`src/app/game/actions.ts`**, **`src/app/game/types.ts`**, **`src/app/game/newGame.ts`**, **`src/app/game/starterKits.ts`**, **`src/app/registry.ts`**, **`src/app/store.ts`**, **`src/app/scenes/WorldScene.ts`**, **`src/app/scenes/animInput.ts`**, **`src/app/scenes/renderTrail.ts`**, **`src/app/scenes/createGame.ts`**, **`src/app/ui/panels/InventoryPanel.tsx`**, **`src/app/ui/panels/SkillsPanel.tsx`**, **`src/app/ui/Hud.tsx`** - wiring for all of the above: fire and cooking state (not saved), systems, items and events in the registry, a tinderbox starter kit, store actions, fire tap targets and a "Cook" menu, facing the fire, a trail snap so the body is never drawn in a new fire, the world edge, nameplate keep-outs and parent-size follow.
- **`src/render/animation/chop.ts`**, **`src/render/animation/data.ts`**, **`src/render/animation/logic.ts`**, **`src/render/animation/playerAnimator.ts`**, **`src/render/animation/types.ts`**, **`src/render/animation/index.ts`** - the chop and mine elbows blend between the trailing and tucked solution instead of snapping and stay inside the leaned silhouette; Reduced motion taps down to the same strike pose; the lighting/cooking states, keys and props are added.
- **`src/render/vfx/data.ts`**, **`src/render/vfx/types.ts`**, **`src/render/vfx/logic.ts`**, **`src/render/vfx/vfx.ts`** - fire effects: tinderbox sparks, a wisp and a flare on lighting, persistent smoke and embers per fire, steam on a cook and dark smoke on a burn.
- **`src/render/spotArt.ts`**, **`src/render/nodeViews.ts`** - bigger, visible fish at fishing spots: a circling school and a bait fish that leaps out, on a 24-frame loop.
- **`src/render/buildingModel.ts`**, **`src/render/buildingRenderer.ts`** - plain shaded roofs: the gold trim is gone and the ridge lines are a darker shade of the roof colour.
- **`src/render/chunkRenderer.ts`**, **`src/render/chunkVisible.ts`** - draws the world-edge skirt chunks and uses the CANVAS stamp path.
- **`src/render/views.ts`**, **`src/render/index.ts`** - fire hit kind and bounds, the nameplate clamp, and the new exports.
- **`src/app/ui/styles.css`** - skill tree styles; the area banner moves to the top band beside the minimap so it no longer covers the player.
- **`src/assets/sprites/gen/gen_items.py`**, **`src/assets/sprites/items/raw_anchovies.svg`**, **`raw_herring.svg`**, **`raw_mackerel.svg`**, **`raw_sardine.svg`**, **`raw_trout.svg`** - icon generator for the new food, tinderbox and ashes; raw fish get a wet gloss so they differ from cooked.
- **`src/platform/viewport/index.ts`** - exports `followParentSize` and `remeasureScale`.
- **`src/app/game/step.test.ts`**, **`src/app/integration.test.ts`**, **`src/app/regression.test.ts`**, **`src/app/itemIconsEverywhere.test.tsx`**, **`src/app/scenes/animInput.test.ts`**, **`src/app/scenes/renderTrail.test.ts`**, **`src/render/animation/chop.test.ts`**, **`src/render/animation/mine.test.ts`**, **`src/render/animation/net.test.ts`**, **`src/render/animation/rod.test.ts`**, **`src/render/animation/playerAnimator.test.ts`**, **`src/render/vfx/logic.test.ts`**, **`src/render/buildings.test.ts`**, **`src/render/groundItems.test.ts`**, **`src/render/itemIcons.test.ts`** - updated for the tinderbox slot, fire actions, trail snap, elbow blend, plain roofs and new icons; icon srcs are unescaped so inlined data: icons are checked too.
- **`tests/e2e/lib.mjs`**, **`tests/e2e/cdp.mjs`**, **`tests/e2e/vite.frozen.config.mjs`**, **`tests/e2e/TEMPLATE.e2e.mjs`**, **`tests/e2e/smoke.mjs`**, **`tests/e2e/run-all.mjs`**, **`tests/e2e/splitViewports.mjs`**, **`tests/e2e/bankKit.mjs`**, **`tests/e2e/fastBase.e2e.mjs`** - the fast e2e base (user rule: build the base first): `withGame`, `runParallel` over viewports and WebGL/CANVAS in one shared Chrome, per-file time budgets, and a runner that runs every file in parallel on private ports.
- **`tests/e2e/`**: **`animC.e2e.mjs`**, **`animE.e2e.mjs`**, **`animE2.e2e.mjs`**, **`animation.e2e.mjs`**, **`areas.e2e.mjs`**, **`axeSound.e2e.mjs`**, **`bank.e2e.mjs`**, **`bankBooth5.e2e.mjs`**, **`bankerGreeting.e2e.mjs`**, **`bigWorld.e2e.mjs`**, **`bigWorldAreas.e2e.mjs`**, **`blocked.e2e.mjs`**, **`buildings.e2e.mjs`**, **`camJerk.e2e.mjs`**, **`cameraInset.e2e.mjs`**, **`chat.e2e.mjs`**, **`chatUi.e2e.mjs`**, **`chopAnim.e2e.mjs`**, **`coal.e2e.mjs`**, **`cull.e2e.mjs`**, **`depositChest.e2e.mjs`**, **`dialogueAvatar.e2e.mjs`**, **`drops.e2e.mjs`**, **`examineTexts.e2e.mjs`**, **`fernhavenBank.e2e.mjs`**, **`fishChat.e2e.mjs`**, **`fishFlash.e2e.mjs`**, **`fishing.e2e.mjs`**, **`foldPersist.e2e.mjs`**, **`footer.e2e.mjs`**, **`gait.e2e.mjs`**, **`gaitB.e2e.mjs`**, **`greatmereEast.e2e.mjs`**, **`ground.e2e.mjs`**, **`groundItems.e2e.mjs`**, **`hud.e2e.mjs`**, **`hudBankDock.e2e.mjs`**, **`hudFold.e2e.mjs`**, **`inventory.e2e.mjs`**, **`inventorySwap.e2e.mjs`**, **`isoBank.e2e.mjs`**, **`isoBankRules.e2e.mjs`**, **`isoCamera.e2e.mjs`**, **`isoTap.e2e.mjs`**, **`itemIcons.e2e.mjs`**, **`levelUp.e2e.mjs`**, **`lockedDialogue.e2e.mjs`**, **`lockedMenu.e2e.mjs`**, **`longWalk.e2e.mjs`**, **`minZoom.e2e.mjs`**, **`minimap.e2e.mjs`**, **`minimapLabels.e2e.mjs`**, **`minimapRegions.e2e.mjs`**, **`mining.e2e.mjs`**, **`mmLabel.e2e.mjs`**, **`mmnet.e2e.mjs`**, **`netAnim.e2e.mjs`**, **`newfish.e2e.mjs`**, **`oakTuning.e2e.mjs`**, **`orbs.e2e.mjs`**, **`playerLook.e2e.mjs`**, **`respawn.e2e.mjs`**, **`rodRest.e2e.mjs`**, **`saves.e2e.mjs`**, **`settings.e2e.mjs`**, **`skillTags.e2e.mjs`**, **`skills.e2e.mjs`**, **`stacking.e2e.mjs`**, **`treeSway.e2e.mjs`**, **`trees.e2e.mjs`**, **`useItem.e2e.mjs`**, **`vfxHooks.e2e.mjs`**, **`viewport.e2e.mjs`**, **`water.e2e.mjs`**, **`worldmap.e2e.mjs`** - every existing browser test converted to the fast base (fast ticks, wait-on-state, parallel viewports, a time budget).
- **`package.json`**, **`package-lock.json`** - version 0.1.3; `lint` now runs `scripts/lint.mjs`.
- **`eslint.config.js`**, **`.prettierignore`**, **`.gitignore`** - Node globals for `scripts/`; lint and prettier skip `.wrangler` and screenshot folders; git ignores qa screenshots and the `run-all.mjs` timings output.
- **`CLAUDE.md`**, **`.claude/agents/animation.md`**, **`.claude/agents/qa.md`**, **`.claude/statusline-fastbase.sh`**, **`.claude/agent-memory/animation/MEMORY.md`**, **`.claude/agent-memory/core/tooling.md`**, **`.claude/agent-memory/facilities/MEMORY.md`**, **`.claude/agent-memory/graphics/MEMORY.md`**, **`.claude/agent-memory/hud/MEMORY.md`**, **`.claude/agent-memory/integrator/MEMORY.md`**, **`.claude/agent-memory/mobile/MEMORY.md`**, **`.claude/agent-memory/qa/MEMORY.md`**, **`.claude/agent-memory/qa/qa_e2e_gameplay_ui.md`**, **`.claude/agent-memory/qa/qa_e2e_world_render.md`**, **`.claude/agent-memory/qa/qa_harness_cdp.md`**, **`.claude/agent-memory/qa/qa_process_rules.md`**, **`.claude/agent-memory/vfx/MEMORY.md`**, **`.claude/agent-memory/cooking/MEMORY.md`** - promoted user rules (look at the game, build the base first, fast tests, qa run cap) and agent lessons from this round.
- **`docs/runbooks/2026-10-08-firemaking-cooking.md`**, **`docs/runbooks/done/2026-10-07-agent-enforcement.md`**, **`docs/runbooks/done/2026-10-07-project-setup.md`**, **`docs/runbooks/done/2026-10-07-visual-base.md`**, **`docs/runbooks/done/2026-10-08-big-world.md`**, **`docs/runbooks/done/2026-10-08-inventory-extras.md`**, **`docs/runbooks/done/2026-10-08-isometric.md`**, **`docs/runbooks/done/2026-10-08-mining-fishing.md`**, **`docs/runbooks/done/2026-10-08-mvp.md`**, **`docs/runbooks/done/2026-10-08-skill-unlocks.md`**, **`docs/archive/agent-progress-2026-10-08.md`**, **`docs/archive/e2e-fastbase-audit-2026-10-08.md`**, **`docs/archive/firemaking-cooking-log-2026-10-08.md`**, **`docs/archive/qa-coverage-2026-10-08.md`**, **`docs/archive/qa-log-2026-10-08.md`**, **`docs/agent-progress.md`**, **`docs/qa-coverage.md`**, **`docs/qa-log.md`** - the firemaking/cooking runbook, finished runbooks moved into `done/` (deleted from `docs/runbooks/`), and the old tracking logs archived and restarted.

#### Fixed

- **`src/render/waterShade.ts`** - black water and ground when WebGL is off: CANVAS ignores gradient fills, so each tile is drawn there as small flat cells interpolated from its corner colours.

#### Removed

- **`docs/runbooks/2026-10-07-agent-enforcement.md`**, **`docs/runbooks/2026-10-07-project-setup.md`**, **`docs/runbooks/2026-10-07-visual-base.md`**, **`docs/runbooks/2026-10-08-big-world.md`**, **`docs/runbooks/2026-10-08-inventory-extras.md`**, **`docs/runbooks/2026-10-08-isometric.md`**, **`docs/runbooks/2026-10-08-mining-fishing.md`**, **`docs/runbooks/2026-10-08-mvp.md`** - finished, so moved to `docs/runbooks/done/`.

---

### v0.1.2 · 2026-10-08 SGT

**Mining and Fishing, a world map, foldable phone HUD and a Male/Female player look**

Version 0.1.2. Two new gathering skills: Mining at Stonefold Quarry (copper, tin, iron and coal rocks, three pickaxe
tiers) and Fishing on the Greatmere shore (net and bait spots that hop between water tiles), with their own art,
poses, sounds and effects. Also an expandable world map, a foldable phone HUD, a two-handed chop, and a Male/Female look.

#### Added

- **`src/features/skills/mining/data.ts`**, **`src/features/skills/mining/types.ts`**, **`src/features/skills/mining/logic.ts`**, **`src/features/skills/mining/index.ts`**, **`src/features/skills/mining/logic.test.ts`** - the Mining skill as data on the shared gather machinery: copper and tin rocks (level 1, 17.5 XP), iron (level 15, 35 XP) and coal (level 30, 60 XP), each emptying after one ore and respawning after 6/6/10/14 ticks; bronze, iron and steel pickaxes (levels 1/10/20, saving 0/1/2 ticks of the 4-tick swing); ore items and mining chat lines.
- **`src/features/skills/fishing/data.ts`**, **`src/features/skills/fishing/types.ts`**, **`src/features/skills/fishing/logic.ts`**, **`src/features/skills/fishing/index.ts`**, **`src/features/skills/fishing/logic.test.ts`** - the Fishing skill with its own tick loop (core gathering cannot do bait, per-fish rolls or moving spots): a net spot (shrimp 1, anchovies 15, mackerel 30) and a bait spot with a rod (sardine 5, herring 10, trout 25) on a 4-tick cast, one bait used per catch, spots that move every 60-120 ticks, and the fishing chat lines.
- **`src/features/world/quarry.test.ts`** - Stonefold Quarry places 4 copper, 4 tin, 3 iron and 3 coal rocks with unique ids that block movement and sit on grass.
- **`src/app/game/fishing.ts`**, **`src/app/game/fishingSpots.ts`**, **`src/app/game/fishing.test.ts`** - fishing wired into the game: tap a spot to walk next to it and cast, a fishing tick system that tracks the spots and applies catches (fish, XP, bait), a chat line on every cast, and the spot's current tile for every view.
- **`src/app/game/gatherNode.ts`**, **`src/app/game/gatherMessages.ts`**, **`src/app/game/mining.test.ts`** - one lookup for a tree or rock by node id, and chat text per skill ("You swing your pickaxe at the rock.", "There is no ore left in this rock.") so mining reuses the tree code paths without woodcutting text.
- **`src/app/game/starterKits.ts`**, **`src/app/game/starterKits.test.ts`**, **`src/app/metaSlice.test.ts`** - starter kits: new games and existing saves with no tool of the skill (inventory or bank) and a level-1 skill get a bronze pickaxe, a small fishing net, a fishing rod and 500 bait; older saves are topped up to 500 bait once, remembered in an optional `meta.grants` list (non-strings dropped, capped at 50), so no save version bump is needed.
- **`src/core/contracts/requirements.ts`**, **`src/core/contracts/requirements.test.ts`**, **`src/app/game/requirements.test.ts`** - the one generic requirement evaluator: met/unmet, the reason text "Requires Woodcutting 15 (you: 5)" with the player's current value, and "???" (or a hint) for hidden requirements.
- **`src/app/game/menuLock.ts`**, **`src/app/game/menuLock.test.ts`**, **`src/app/ui/components/ContextMenu.test.tsx`** - locked gather menu rows: a rock, tree or spot above the player's level shows its option greyed with "Requires X N (you: M)", and tapping it posts the reason to chat instead of walking there.
- **`src/app/game/depositChest.test.ts`**, **`src/app/ui/panels/BankView.tsx`**, **`src/app/ui/panels/BankView.test.tsx`**, **`src/app/ui/panels/bankDock.test.ts`** - a deposit-only bank view for the new deposit chest (inventory and "Deposit all", no bank grid, withdraw refused), as a presentational component shared with the full bank.
- **`src/render/rockArt.ts`**, **`src/render/spotArt.ts`**, **`src/render/pixelArt.ts`**, **`src/render/nodeTextures.ts`**, **`src/render/nodeViews.ts`**, **`src/render/nodeArt.test.ts`**, **`src/render/nodeViews.test.ts`** - realistic rocks (lumpy boulders with tinted ore veins that glint, rubble when empty) and fishing spots (a wide churn with a shoal for net spots, a tight dark swirl with bubbles for bait spots, animated in 6 frames), painted procedurally like the trees; the tree painter's helpers moved to the shared `pixelArt.ts`.
- **`src/render/artHit.ts`**, **`src/render/objectArt.ts`**, **`src/render/objectArt.test.ts`** - one pixel hit test for trees and rocks ("what you see wins"), and the bank chest, bank booth and new deposit chest (dark wood, iron bands, coin slot) as art data checked against their hit bounds.
- **`src/app/scenes/nodeViews.ts`**, **`src/app/scenes/vfxContext.ts`**, **`src/app/scenes/vfxContext.test.ts`**, **`src/app/scenes/animInput.ts`**, **`src/app/scenes/animInput.test.ts`** - the scene's rock and spot views (rubble follows depletion, spots move when they hop), node and spot positions for effects, and the player pose input for fishing (net or rod by the method's tool).
- **`src/app/scenes/swingClock.ts`**, **`src/app/scenes/swingClock.test.ts`** - mining lands one swing (sound, effects, chat) per gather attempt read from the tick, including the attempt that empties the rock; chopping keeps the animator's impact as its only source.
- **`src/app/scenes/stopFlash.ts`**, **`src/app/scenes/stopFlash.test.ts`** - a blocked fishing stop (level too low, no tool, no bait, full inventory) shows the same overhead red flash as a locked tree or rock.
- **`src/render/animation/chop.ts`**, **`src/render/animation/chop.test.ts`**, **`src/render/animation/mine.test.ts`**, **`src/render/animation/net.test.ts`**, **`src/render/animation/rod.test.ts`**, **`src/render/animation/swingAxis.test.ts`** - two-bone arm IK so both hands hold the handle; at the hit the elbow takes the mirror solution so both elbows stay over the torso and the arms read as a V (`ELBOW_TUCK_MIN_Y`), while gripping a tool the rear arm is drawn over the lead arm, and the hands spread to a 9 px gap along the handle at the wind-up (`WINDUP_HAND_GAP`, read through `handGapAt`) so both fists show; tests for the chop, mine, net and rod poses and for limbs swinging along the facing.
- **`src/app/ui/panels/WorldMapOverlay.tsx`**, **`src/app/ui/panels/WorldMapOverlay.test.tsx`**, **`src/app/ui/worldMapView.ts`**, **`src/app/ui/worldMapView.test.ts`**, **`src/app/ui/worldMapTerrain.ts`**, **`src/render/worldMap.test.ts`**, **`src/render/minimapGolden.test.ts`**, **`src/app/ui/panels/Minimap.test.ts`** - an expandable world map from a button beside the minimap (the minimap tap still walks): drag to pan, wheel/pinch to zoom (up to 12 px per tile), "centre on me", the same markers and labels as the minimap; a golden test proves the shared painter left the circular minimap unchanged.
- **`src/app/ui/hudFold.ts`**, **`src/app/ui/hudFold.test.ts`**, **`src/app/ui/chatDock.ts`**, **`src/app/ui/chatDock.test.ts`**, **`src/app/ui/hudInset.ts`**, **`src/app/ui/hudInset.test.ts`**, **`src/app/ui/useHudInset.ts`** - on phones the bottom sheet collapses and the chat minimizes to a button with an unread dot and a short toast of the newest important line; both are collapsed by default on phones ('auto') and the choice is saved; the HUD publishes the height it covers as `--hud-bottom-inset` for the camera.
- **`src/render/cameraInsets.test.ts`** - the camera bounds grow by the HUD-covered px, so south-edge tiles (the shore spots) can scroll above the phone bottom sheet.
- **`src/app/ui/characterLook.ts`**, **`src/app/ui/panels/CharacterRow.tsx`**, **`src/app/ui/panels/CharacterRow.test.tsx`**, **`src/app/scenes/playerLook.ts`**, **`src/app/scenes/playerLook.test.ts`**, **`src/render/playerLooks.test.ts`**, **`src/app/ui/dialoguePortrait.test.ts`** - a Character (Male / Female) choice in Settings that switches the player live in the world and in the dialogue portrait; the female look keeps the outfit and rig, only hair and skin differ.
- **`src/app/itemIconsEverywhere.test.tsx`** - every item in the registry has icon art and no art exists for an unknown item.
- **`src/assets/sprites/gen/gen_items.py`**, **`src/assets/sprites/items/bronze_pickaxe.svg`**, **`src/assets/sprites/items/iron_pickaxe.svg`**, **`src/assets/sprites/items/steel_pickaxe.svg`**, **`src/assets/sprites/items/copper_ore.svg`**, **`src/assets/sprites/items/tin_ore.svg`**, **`src/assets/sprites/items/iron_ore.svg`**, **`src/assets/sprites/items/coal.svg`**, **`src/assets/sprites/items/raw_shrimp.svg`**, **`src/assets/sprites/items/raw_anchovies.svg`**, **`src/assets/sprites/items/raw_sardine.svg`**, **`src/assets/sprites/items/raw_herring.svg`**, **`src/assets/sprites/items/raw_trout.svg`**, **`src/assets/sprites/items/raw_mackerel.svg`**, **`src/assets/sprites/items/small_fishing_net.svg`**, **`src/assets/sprites/items/fishing_rod.svg`**, **`src/assets/sprites/items/fishing_bait.svg`** - a stdlib Python generator for shaded 32x32 item icons, and the new pickaxe, ore, fish, net, rod and bait icons it produced.
- **`tests/balance/miningFishing.test.ts`** - a mining and fishing balance simulation over the real gathering, fishing and pathfinding code.
- **`tests/e2e/mining.e2e.mjs`**, **`tests/e2e/coal.e2e.mjs`**, **`tests/e2e/fishing.e2e.mjs`**, **`tests/e2e/newfish.e2e.mjs`**, **`tests/e2e/fishChat.e2e.mjs`**, **`tests/e2e/fishFlash.e2e.mjs`**, **`tests/e2e/lockedMenu.e2e.mjs`**, **`tests/e2e/lockedDialogue.e2e.mjs`**, **`tests/e2e/skillTags.e2e.mjs`**, **`tests/e2e/vfxHooks.e2e.mjs`**, **`tests/e2e/mmnet.e2e.mjs`**, **`tests/e2e/itemIcons.e2e.mjs`**, **`tests/e2e/drops.e2e.mjs`**, **`tests/e2e/animC.e2e.mjs`**, **`tests/e2e/animE.e2e.mjs`**, **`tests/e2e/animE2.e2e.mjs`**, **`tests/e2e/chopAnim.e2e.mjs`**, **`tests/e2e/netAnim.e2e.mjs`**, **`tests/e2e/gaitB.e2e.mjs`**, **`tests/e2e/camJerk.e2e.mjs`**, **`tests/e2e/cameraInset.e2e.mjs`**, **`tests/e2e/worldmap.e2e.mjs`**, **`tests/e2e/hudFold.e2e.mjs`**, **`tests/e2e/foldPersist.e2e.mjs`**, **`tests/e2e/hudBankDock.e2e.mjs`**, **`tests/e2e/playerLook.e2e.mjs`**, **`tests/e2e/greatmereEast.e2e.mjs`**, **`tests/e2e/bankBooth5.e2e.mjs`**, **`tests/e2e/depositChest.e2e.mjs`**, **`tests/e2e/oakTuning.e2e.mjs`**, **`tests/e2e/examineTexts.e2e.mjs`**, **`tests/e2e/rodRest.e2e.mjs`**, **`tests/e2e/respawn.e2e.mjs`**, **`tests/e2e/mmLabel.e2e.mjs`** - real-tap browser tests on desktop and phone for each new feature this round: mining and coal, fishing and the new fish, fishing chat and stop flash, locked menu rows and dialogue choices, skill-tagged audio and effects, minimap markers, one item icon everywhere, ground drops, the mine/net/rod and chop poses, Animations Off/Reduced (and a live toggle of Reduced), walk swing per facing, camera re-follow and inset, the world map, HUD folds and their saved state, the bank dock, the player look, Greatmere East, the new booth and deposit chest, and oak tuning. Later additions: `examineTexts` examines every tree, rock and spot kind by right-click or long-press and expects its own chat line; `rodRest` checks the rod tip sits above the hands along the facing at rest, the catch lift, and hidden arms in the back view; `respawn` empties a tree, a copper rock and a coal rock by real taps and counts the ticks until each is back; `mmLabel` checks that no minimap label pixels touch the player marker and that the marker and facing arrow still draw; `animE2` covers Reduced chop/mine with a live toggle; `camJerk` also fails on a snap of the body offset inside the player container; `chopAnim` forces each facing through the scene (walking cannot reach the back view) and its `c6` check wants the two fists at least 8 px apart at the wind-up; `gaitB` checks arm travel against leg travel (arm forward swing at least max(3, 0.4 x leg) px) and, in `run-arms-ns`, that running at n/s keeps each arm in step with the opposite leg (correlation 0.7 or more) with a hand swing of at least 4 px.
- **`tests/e2e/warmServer.mjs`** - one shared warm live test server on :5300 through the frozen config (own `cacheDir` in the OS temp dir, never :5173), started or stopped by PID file, so live e2e runs skip the Vite cold start.
- **`docs/runbooks/2026-10-08-mining-fishing.md`**, **`docs/agent-progress.md`** - the Mining + Fishing runbook (goal, user decisions, tasks), and an append-only agent progress log so another session can resume mid-task.
- **`.claude/agent-memory/mining/MEMORY.md`**, **`.claude/agent-memory/fishing/MEMORY.md`**, **`.claude/agent-memory/qa/qa_process_rules.md`**, **`.claude/agent-memory/qa/qa_harness_cdp.md`**, **`.claude/agent-memory/qa/qa_e2e_world_render.md`**, **`.claude/agent-memory/qa/qa_e2e_gameplay_ui.md`** - learning memory for the new mining and fishing agents, and qa's notes split into topic files (process rules, harness/CDP, world/render and gameplay/UI e2e notes).

#### Changed

- **`src/app/registry.ts`**, **`src/app/game/types.ts`**, **`src/app/game/newGame.ts`**, **`src/app/game/actions.ts`**, **`src/app/game/systems.ts`**, **`src/app/game/intents.ts`**, **`src/app/store.ts`** - the content registry gains the mining and fishing items, tools, rock defs, placed rocks and fishing spots; the game state gains a fishing session, the spot being walked to and a transient `bankMode`; a fishing system joins the tick; gather node events carry their skill (so audio and effects can tell a rock from a tree); a shared `grantXp`; the `depositPanel` intent opens the deposit-only view and withdraw is refused there; a new click cancels fishing too.
- **`src/app/game/requirements.ts`**, **`src/app/game/dialogue.ts`**, **`src/features/story/logic.ts`**, **`src/features/story/types.ts`**, **`src/features/story/index.ts`**, **`src/features/story/logic.test.ts`**, **`src/core/contracts/types.ts`**, **`src/core/contracts/index.ts`** - dialogue requirements go through the core evaluator, so a locked choice reads "Requires Mining 5 (you: 0)" with the item and skill names from the registries; story's own `requirementText` is removed; a requirement can be `hidden` with an optional `hint`.
- **`src/app/scenes/WorldScene.ts`** - rocks and fishing spots are drawn, tappable (pixel hit for rocks, the whole water tile for spots) and have Mine/Fish/Examine menus with locked rows; the player faces the spot while fishing; one swing sound/effect/chat per mining attempt; a rod catch plays the lift; the player look switches live; the camera re-reads the HUD inset when the sheet or chat folds.
- **`src/render/camera.ts`**, **`src/render/index.ts`** - camera bounds that grow by the HUD-covered px (`setCameraInsets`), and the new render exports (player looks, node views, pixel hit test, icon sources, world map painter).
- **`src/render/animation/data.ts`**, **`src/render/animation/logic.ts`**, **`src/render/animation/types.ts`**, **`src/render/animation/index.ts`**, **`src/render/animation/playerAnimator.ts`**, **`src/render/animation/playerAnimator.test.ts`**, **`src/render/animation/logic.test.ts`**, **`src/render/animation/gait.test.ts`** - a two-handed chop with body movement (overhead wind-up, lean, shoulder twist, dip at the hit, recoil) built from keyframes; the same machinery plays new mine, net and rod poses (the rod casts once, waits, and lifts on a catch) with a pickaxe, net and rod drawn in hand; in the back view the arms are hidden and the tool is drawn behind the body; walk and run arms now run on the same phase as the opposite leg (lag 0), and arms and legs swing front-to-back along the facing instead of sideways; the axe handle is 20 px and the pick haft 23 px long so both fists fit on them.
- **`src/render/figureLooks.ts`**, **`src/render/views.ts`**, **`src/render/portrait.ts`**, **`src/render/portrait.test.ts`**, **`src/render/render.test.ts`**, **`src/render/treeArt.ts`** - a selectable female player look, a live `setLook` on figure views, portraits for both looks, rock/spot kinds with footprints and hit bounds, objects drawn from the shared object art (with deposit chest hit bounds), and the tree painter using the shared pixel helpers.
- **`src/render/minimap.ts`**, **`src/render/minimap.test.ts`**, **`src/app/ui/panels/Minimap.tsx`** - minimap markers per tree type, per rock ore (dimmed when empty) and per fishing spot, a player arrow that points the way the player last walked, and one shared painter for the minimap and the world map.
- **`src/render/itemIcons.ts`**, **`src/render/itemIcons.test.ts`**, **`src/render/groundItemViews.ts`**, **`src/render/groundItemModel.ts`**, **`src/render/groundItems.test.ts`**, **`src/assets/sprites/items/bronze_axe.svg`**, **`src/assets/sprites/items/iron_axe.svg`**, **`src/assets/sprites/items/logs.svg`**, **`src/assets/sprites/items/oak_logs.svg`** - one icon source per item id, shared by the inventory, bank and ground drops; ground icons are preloaded before the first drop, drawn at 32 px and offset onto the front half of the tile so the player no longer hides them; the axe and log icons are redrawn at 32x32 by the generator.
- **`src/render/vfx/data.ts`**, **`src/render/vfx/logic.ts`**, **`src/render/vfx/types.ts`**, **`src/render/vfx/vfx.ts`**, **`src/render/vfx/logic.test.ts`** - effects filtered by skill: wood chips and bark flakes on the struck side of the trunk, a log puff, rock dust, stone chips and an ore-tinted sparkle for mining, rock bursts when a rock empties, cast and catch splashes, ripples where a spot leaves and arrives, and a "No bait" flash; phones allow 6 rings at once (was 4).
- **`src/audio/data.ts`**, **`src/audio/logic.ts`**, **`src/audio/types.ts`**, **`src/audio/audio.test.ts`** - mining and fishing sounds (pick hit, ore gained, rock crumble, cast, catch, spot burble) chosen by the event's skill; untagged events still play the woodcutting sounds.
- **`src/features/world/data.ts`**, **`src/features/world/types.ts`**, **`src/features/world/logic.ts`**, **`src/features/world/index.ts`**, **`src/features/world/areas.test.ts`**, **`src/features/world/buildings.test.ts`**, **`src/features/world/regions.test.ts`**, **`src/features/world/world.test.ts`**, **`src/app/worldRefs.test.ts`** - Stonefold Quarry (x69-79, y41-46) with its rocks, four fishing spots on the Greatmere shore (y51), a Greatmere East forest area (x63-79, y26-51) with a minimap label, a bank booth on the shore path at (72,52) with a "Greatmere Bank" label, and a deposit chest by Whispering Wood at (48,14).
- **`src/features/facilities/data.ts`**, **`src/features/facilities/logic.test.ts`** - the `deposit_chest` facility: one "Deposit" option that opens the deposit-only panel.
- **`src/features/skills/woodcutting/data.ts`**, **`src/features/skills/woodcutting/logic.test.ts`** - oak retuned (xp 37.5 to 45, success 32/100 to 48/150, user-approved) so it out-earns the normal tree at every level from 15 to 99.
- **`src/core/persistence/types.ts`**, **`src/core/persistence/data.ts`**, **`src/core/persistence/preferences.ts`**, **`src/core/persistence/preferences.test.ts`**, **`src/app/prefs.test.ts`** - new preferences `playerLook` ('player' | 'player_f') and `hud.sheetFold` / `hud.chatFold` ('auto' | 'collapsed' | 'expanded'), defaulting to the male look and 'auto'; old or invalid values load as the defaults.
- **`src/app/ui/Hud.tsx`**, **`src/app/ui/panels/ChatBox.tsx`**, **`src/app/ui/panels/BankPanel.tsx`**, **`src/app/ui/panels/SettingsPanel.tsx`**, **`src/app/ui/panels/DialoguePanel.tsx`**, **`src/app/ui/dialoguePortrait.ts`**, **`src/app/ui/components/ContextMenu.tsx`**, **`src/app/ui/styles.css`** - the sheet fold button and chat toggle (phone only), the docked inventory hidden on phones while the bank is open, the bank panel built on `BankView` with the deposit-only mode, the Character row in Settings, the player portrait following the chosen look, locked menu rows (greyed, `aria-disabled`, reason underneath), and the world map styles.
- **`src/app/game/step.test.ts`**, **`src/app/integration.test.ts`**, **`src/app/regression.test.ts`** - expectations updated for the starter kits (more tools in the bag, the bait stack in the bank after "Deposit all").
- **`tests/e2e/vite.frozen.config.mjs`**, **`tests/e2e/areas.e2e.mjs`**, **`tests/e2e/bank.e2e.mjs`**, **`tests/e2e/chat.e2e.mjs`**, **`tests/e2e/footer.e2e.mjs`**, **`tests/e2e/inventory.e2e.mjs`**, **`tests/e2e/isoCamera.e2e.mjs`**, **`tests/e2e/levelUp.e2e.mjs`**, **`tests/e2e/settings.e2e.mjs`**, **`tests/e2e/skills.e2e.mjs`**, **`tests/e2e/smoke.mjs`**, **`tests/e2e/viewport.e2e.mjs`** - every test server starts through the frozen config, which now gives each one its own Vite `cacheDir` (by port) outside `node_modules`; a test server re-optimising dependencies had crashed the user's live dev server.
- **`tests/e2e/lib.mjs`** - `E2E_SHARED=1` (port 5300) or `E2E_URL` runs a test against the warm shared server instead of starting its own Vite, with a clear error when that server is down; it records how long the game took to be ready and prints it with `E2E_TIMING`.
- **`tests/e2e/animation.e2e.mjs`**, **`tests/e2e/gait.e2e.mjs`** - find the axe by name (also in the back layer) and check that the axe, pick, net and rod graphics exist; walk side-on for the stride checks and add a check that limbs swing along the facing with the arm in sync with the opposite leg.
- **`CLAUDE.md`**, **`.claude/agents/animation.md`** - promoted rules: one item image everywhere, small slices for every agent with a qa slice after each integrator slice, own `cacheDir` for every test server, update qa-coverage and the task list on every report, agents log progress to `docs/agent-progress.md`; two promoted rules for animation: update `playerAnimator.test.ts` and `tests/e2e/animation.e2e.mjs` when a tool graphic is added and name every tool graphic, and before modelling a fix for a qa e2e failure, reproduce the live number in a scratch test with the same metric the e2e uses.
- **`docs/qa-coverage.md`**, **`docs/qa-log.md`**, **`docs/runbooks/2026-10-08-big-world.md`** - QA results for this round, and the big-world runbook's resume point, items 3-13 ticked, new items 14-16 (two-handed chop, walk swing along the facing) and the v0.1.1 release log.
- **`.claude/agent-memory/animation/MEMORY.md`**, **`.claude/agent-memory/balance/MEMORY.md`**, **`.claude/agent-memory/core/tooling.md`**, **`.claude/agent-memory/facilities/MEMORY.md`**, **`.claude/agent-memory/graphics/MEMORY.md`**, **`.claude/agent-memory/hud/MEMORY.md`**, **`.claude/agent-memory/integrator/MEMORY.md`**, **`.claude/agent-memory/map/MEMORY.md`**, **`.claude/agent-memory/persistence/MEMORY.md`**, **`.claude/agent-memory/sound/MEMORY.md`**, **`.claude/agent-memory/story/MEMORY.md`**, **`.claude/agent-memory/vfx/MEMORY.md`**, **`.claude/agent-memory/woodcutting/MEMORY.md`**, **`.claude/agent-memory/qa/MEMORY.md`** - lessons each agent recorded this round; qa's memory is compacted into an index of top rules that links its new topic files.
- **`package.json`**, **`package-lock.json`** - version `0.1.2`.
- **`CHANGELOG-2026.md`** - this entry.

#### Fixed

- **`src/render/camera.ts`** - the camera no longer jerks when it re-follows the player (re-tap mid-walk, gather start): Phaser's `startFollow` reset the HUD follow offset and snapped the scroll onto the target, so the wrapped `startFollow` now skips the restart when it already follows that target (it only updates lerp and offset), and otherwise restores the current scroll after following the new target.
- **`src/render/animation/data.ts`**, **`src/render/animation/playerAnimator.ts`** - the body no longer snaps when the animation state changes (a run's lean to a chop's moved it about 1.5 art px in one frame): the body offset eases from the old pose to the new one over 160 ms (`POSE_BLEND_MS`).
- **`src/render/animation/data.ts`** - the rod's rest pose pointed into the sand with the float off-screen; it now points out over the water with the tip about 23 deg up, the catch lift raises it higher, and the hanging line is longer (18 px) so the float shows.
- **`src/render/animation/data.ts`**, **`src/render/animation/types.ts`**, **`src/render/animation/logic.ts`** - running away from or toward the camera (facing n/s), the arms barely followed the opposite leg: `GaitDef` gains `depthSwing`, `kneeDepth`, `legDepth` and `armDepth` (run 2 / 0.4 / 1.8 / 1.8, walk 1 = unchanged), applied in full at n/s and faded out to none on the diagonals by `depthFade`; `swingLength` now keeps a limb pointing up the screen at its shortest length instead of mirroring it back to a long one.
- **`src/app/registry.ts`**, **`src/app/game/actions.ts`**, **`src/app/store.ts`**, **`src/app/scenes/WorldScene.ts`**, **`src/app/integration.test.ts`** - examining a coal rock said "It's a tree.": coal, net spot and bait spot now have examine texts beside copper, tin and iron; a fishing spot's Examine goes through its own `examineSpot` by spot kind; and an unknown node falls back to the neutral "You see nothing special."; tests check every node kind has its own text and that the fallback is not tree-specific.
- **`src/render/minimap.ts`** - on phones an area label could cover the player dot: labels now keep 6 px clear of the player marker (`MINIMAP_PLAYER_KEEPOUT_PX`), and a label with no clear spot is drawn translucent under the marker.
- **`src/app/scenes/WorldScene.ts`**, **`src/app/scenes/swingClock.ts`** - mining no longer posts two chat lines and two sounds per swing: the animator's mine impact is ignored and the tick is the only swing source.
- **`tests/e2e/isoBank.e2e.mjs`** - runs on fast ticks and waits for the camera to settle before picking a visible exit tile, which fixes the phone doorway flake; the failure message lists every tile it tried.

#### Pending

Nothing open from this round; every item above passed its browser QA (`docs/qa-coverage.md`). Not covered: the single run of every browser test on one build (skipped by the user), and the amber colour of important chat lines.

---

### v0.1.1 · 2026-10-08 SGT

**Isometric big world, new art, inventory extras, dialogue faces and a female banker**

Version 0.1.1. The world is now isometric 2.5D and four times bigger (a seamless 128x96 map in 32x32 chunks), with
realistic trees, water, ground, people and buildings, items on the ground, drag-to-swap and "Use" in the inventory,
speaker faces in dialogue, and one female and one male Banker at each bank.

#### Added

- **`src/features/world/areas/village.ts`**, **`src/features/world/areas/forest.ts`**, **`src/features/world/areas/lake.ts`**, **`src/features/world/areas/fernhaven.ts`**, **`src/features/world/data.ts`**, **`src/features/world/types.ts`**, **`src/features/world/logic.ts`**, **`src/features/world/index.ts`** - the big world: Willowbrook (unchanged coordinates, so old saves stay valid), the causeway, Whispering Wood and Oak Ridge, Greatmere lake with a bridge, and Fernhaven with a second bank sharing the same storage; named regions and buildings (footprints, doors, roofs); world-coordinate collision across chunks; the east Banker in each bank (`banker_2` at 14,8 and `banker_4` at 95,61) is now the female `banker_f`.
- **`src/features/world/world.test.ts`**, **`src/features/world/__snapshots__/world.test.ts.snap`**, **`src/features/world/regions.test.ts`**, **`src/features/world/buildings.test.ts`**, **`src/features/world/areas.test.ts`**, **`src/features/world/data.test.ts`**, **`src/features/world/bank.test.ts`** - tests for the chunked world, regions, buildings, both banks and the banker genders (exactly two `banker_f` spawns, Fernhaven keeps its place name).
- **`src/features/movement/data.ts`**, **`src/features/movement/types.ts`**, **`src/features/movement/logic.ts`**, **`src/features/movement/index.ts`**, **`src/features/movement/bigWorld.test.ts`** - A* on the world grid with a 4000-expansion cap; a far tap walks to the closest reachable point and re-paths in legs until it arrives.
- **`src/render/projection.ts`**, **`src/render/tilemap.ts`**, **`src/render/views.ts`**, **`src/render/camera.ts`**, **`src/render/block.ts`**, **`src/render/index.ts`**, **`src/render/render.test.ts`** - the isometric projection used everywhere (tile to screen, picking, depth), diamond ground tiles, walls with height, feet-anchored views and iso hit bounds, and camera setup for the big world.
- **`src/render/chunkRenderer.ts`**, **`src/render/chunkCache.ts`**, **`src/render/chunkCache.test.ts`**, **`src/render/chunkVisible.ts`**, **`src/render/chunkVisible.test.ts`**, **`src/render/viewCull.ts`**, **`src/render/viewCull.test.ts`** - only the chunks around the camera are drawn (pooled textures), and off-screen views are culled, so phones stay smooth (frame time p95 33 to 16.7 ms) and graphics memory stays near 60 MB.
- **`src/render/treeArt.ts`**, **`src/render/treeTextures.ts`**, **`src/render/treeArt.test.ts`** - realistic trees with variants per tile, oak art and stumps.
- **`src/render/figureArt.ts`**, **`src/render/figureLooks.ts`**, **`src/render/figureArms.test.ts`**, **`src/render/figureLegs.test.ts`** - realistic people painted from data looks (player, banker, villager, villager_f and the new female banker `banker_f`), with rigged legs and two-segment arms.
- **`src/render/portrait.ts`**, **`src/render/portrait.test.ts`** - `portraitUrl(lookId, size)`: a head-and-shoulders portrait painted from the same look as the world figure, used as the dialogue face.
- **`src/render/buildingArt.ts`**, **`src/render/buildingModel.ts`**, **`src/render/buildingRenderer.ts`**, **`src/render/buildings.test.ts`** - buildings that look like buildings (the bank in stone with columns and a BANK sign), with roofs and front walls that fade when the player is inside.
- **`src/render/bridge.ts`**, **`src/render/bridgeWater.test.ts`**, **`src/render/waterModel.ts`**, **`src/render/waterOverlay.ts`**, **`src/render/waterShade.ts`**, **`src/render/waterShade.test.ts`** - a plank bridge with rails, and water with a depth gradient, shallows, a damp shore and animated ripples (still when Animations are Off).
- **`src/render/groundTextures.ts`**, **`src/render/groundTextures.test.ts`**, **`src/render/flowers.ts`**, **`src/render/flowers.test.ts`**, **`src/render/palette.ts`** - textured grass, dirt and sand without seams at chunk borders, real flowers, and a minimap colour for every terrain kind.
- **`src/render/effects.ts`**, **`src/render/effects.test.ts`** - one hook for per-frame world effects (tree sway is the first user).
- **`src/render/minimap.ts`**, **`src/render/minimap.test.ts`**, **`src/app/scenes/minimapTerrain.ts`**, **`src/app/ui/panels/Minimap.tsx`** - the minimap shows a window of the big world with region boundaries, a label per region and bank, a red destination marker and a rim arrow toward off-map targets; the N button moved below the map so it no longer covers the HP orb.
- **`src/render/animation/data.ts`**, **`src/render/animation/types.ts`**, **`src/render/animation/logic.ts`**, **`src/render/animation/index.ts`**, **`src/render/animation/playerAnimator.ts`**, **`src/render/animation/playerAnimator.test.ts`**, **`src/render/animation/gait.test.ts`**, **`src/render/animation/logic.test.ts`**, **`src/render/animation/treeAnim.ts`**, **`src/render/animation/treeAnim.test.ts`** - 8-way facing with a back view, a natural walk and run gait (arms opposite the legs, knee bend, two bobs per stride, still when idle), the axe gripped in the hand with its edge facing down at the hit in front and back views, a still axe with Animations Off, and trees falling away from the player.
- **`src/render/animation/treeSway.ts`**, **`src/render/animation/treeSway.test.ts`**, **`src/render/animation/flowerSway.ts`**, **`src/render/animation/flowerSway.test.ts`** - trees and flowers sway (less with Reduced motion, not at all with Animations Off).
- **`src/core/items/ground.ts`**, **`src/core/items/ground.test.ts`**, **`src/core/items/types.ts`**, **`src/core/items/index.ts`** - items on the ground: Drop puts the item on the player's tile, stackables merge per tile, and items despawn after 300 ticks (not saved; a reload clears them).
- **`src/app/game/ground.ts`**, **`src/app/game/ground.test.ts`**, **`src/render/groundItemModel.ts`**, **`src/render/groundItemViews.ts`**, **`src/render/groundItems.test.ts`** - ground items drawn on their tile and picked up by tap or a "Take" menu option (all or nothing when the bag is full).
- **`src/app/ui/slotDrag.ts`**, **`src/app/ui/slotDrag.test.ts`**, **`src/app/ui/useItemState.ts`**, **`src/app/ui/components/UseHint.tsx`**, **`src/app/ui/components/ItemSlot.tsx`**, **`src/app/ui/panels/InventoryPanel.tsx`**, **`src/app/store.use.test.ts`** - drag an item onto another slot to swap (after an 8 px move, so long-press still opens the menu), and "Use" for item-on-item, -object and -NPC ("Nothing interesting happens." until recipes exist).
- **`src/app/ui/dialoguePortrait.ts`**, **`src/app/ui/components/SpeakerAvatar.tsx`**, **`src/app/ui/panels/SpeakerAvatar.test.tsx`**, **`src/app/ui/panels/DialoguePanel.tsx`**, **`src/app/npcContent.test.ts`** - the dialogue circle shows the speaker's face (the Banker you talked to, or your own), with the old coloured initial as a fallback; a content test checks every NPC spawn exists and every NPC look has art.
- **`src/features/npc/data.ts`**, **`src/features/npc/types.ts`**, **`src/features/npc/data.test.ts`** - the female Banker `banker_f`, sharing the Banker's options and greeting.
- **`src/app/game/retimeTicker.ts`**, **`src/app/game/retimeTicker.test.ts`**, **`src/app/main.tsx`**, **`src/app/devHook.d.ts`** - DEV-only fast ticks (`?tickMs=60`, `__idleRpg.setTickMs`, clamped 30-600 ms) so browser tests run about ten times faster; absent from production builds.
- **`src/app/scenes/chunkViews.ts`**, **`src/app/scenes/chunkWindow.ts`**, **`src/app/scenes/chunkWindow.test.ts`**, **`src/app/scenes/buildingShell.ts`**, **`src/app/scenes/buildingShell.test.ts`**, **`src/app/scenes/worldEffects.ts`**, **`src/app/scenes/zoomLimit.ts`**, **`src/app/scenes/zoomLimit.test.ts`**, **`src/app/scenes/remeasure.ts`**, **`src/app/scenes/remeasure.test.ts`**, **`src/app/worldRefs.test.ts`** - chunk load and unload around the player with per-chunk trees and NPCs, the roof fade for the building the player is in, the zoom-out limit so the map always fills the view, and re-measuring the canvas on resize, zoom and device-pixel-ratio changes.
- **`src/app/ui/chatScroll.ts`**, **`src/app/ui/chatScroll.test.ts`**, **`src/app/ui/runToggle.ts`**, **`src/app/ui/runToggle.test.ts`** - chat follows new lines only when scrolled to the bottom, and the Run orb toggle logic.
- **`tests/e2e/lib.mjs`**, **`tests/e2e/TEMPLATE.e2e.mjs`**, **`tests/e2e/vite.frozen.config.mjs`**, **`tests/e2e/animation.e2e.mjs`**, **`tests/e2e/axeSound.e2e.mjs`**, **`tests/e2e/bankerGreeting.e2e.mjs`**, **`tests/e2e/bigWorld.e2e.mjs`**, **`tests/e2e/bigWorldAreas.e2e.mjs`**, **`tests/e2e/blocked.e2e.mjs`**, **`tests/e2e/buildings.e2e.mjs`**, **`tests/e2e/chat.e2e.mjs`**, **`tests/e2e/chatUi.e2e.mjs`**, **`tests/e2e/cull.e2e.mjs`**, **`tests/e2e/dialogueAvatar.e2e.mjs`**, **`tests/e2e/fernhavenBank.e2e.mjs`**, **`tests/e2e/footer.e2e.mjs`**, **`tests/e2e/gait.e2e.mjs`**, **`tests/e2e/ground.e2e.mjs`**, **`tests/e2e/groundItems.e2e.mjs`**, **`tests/e2e/hud.e2e.mjs`**, **`tests/e2e/inventory.e2e.mjs`**, **`tests/e2e/inventorySwap.e2e.mjs`**, **`tests/e2e/isoBank.e2e.mjs`**, **`tests/e2e/isoBankRules.e2e.mjs`**, **`tests/e2e/isoCamera.e2e.mjs`**, **`tests/e2e/isoTap.e2e.mjs`**, **`tests/e2e/levelUp.e2e.mjs`**, **`tests/e2e/longWalk.e2e.mjs`**, **`tests/e2e/minZoom.e2e.mjs`**, **`tests/e2e/minimap.e2e.mjs`**, **`tests/e2e/minimapLabels.e2e.mjs`**, **`tests/e2e/minimapRegions.e2e.mjs`**, **`tests/e2e/orbs.e2e.mjs`**, **`tests/e2e/saves.e2e.mjs`**, **`tests/e2e/skills.e2e.mjs`**, **`tests/e2e/stacking.e2e.mjs`**, **`tests/e2e/treeSway.e2e.mjs`**, **`tests/e2e/trees.e2e.mjs`**, **`tests/e2e/useItem.e2e.mjs`**, **`tests/e2e/viewport.e2e.mjs`**, **`tests/e2e/water.e2e.mjs`** - one real-tap browser test per feature on desktop and phone, each proven to fail when its feature is broken; shared helpers (settle-before-tap) and a test template.
- **`tests/balance/vitest.config.ts`**, **`tests/balance/woodcuttingPlacement.test.ts`** - a woodcutting balance simulation (distances, time to level 15, XP per hour, bank trips) over the real gathering and pathfinding code.
- **`docs/qa-coverage.md`**, **`docs/qa-log.md`**, **`docs/runbooks/2026-10-08-inventory-extras.md`** - the QA coverage map, an append-only real-time QA results log (so results survive a session that runs out of quota), and the inventory-extras runbook.
- **`.claude/agent-memory/balance/MEMORY.md`**, **`.claude/agent-memory/performance/MEMORY.md`**, **`.claude/agent-memory/performance/lessons.md`** - learning memory for the balance and performance agents.
- **`.github/workflows/ci.yml`** - a `tag` job that creates the release tag `v<version>` from `package.json` after lint, test and build pass on `main` (never moves an existing tag), so releases are tagged by the pipeline instead of by hand.

#### Changed

- **`src/app/scenes/objectAtPoint.ts`**, **`src/app/scenes/objectAtPoint.test.ts`**, **`src/app/scenes/WorldScene.ts`** - a tap goes to the tree you can see: the frontmost object with an opaque pixel under the pointer wins, and see-through gaps fall through; before this, overlapping canopy boxes sent taps to the neighbouring tree. The scene also uses the iso projection everywhere (tile-space interpolation, per-frame depth), runs the chunk window and world effects, and plays one axe-hit sound and one chat line per swing.
- **`src/app/scenes/clientToTile.ts`**, **`src/app/scenes/clientToTile.test.ts`**, **`src/app/scenes/panCamera.ts`**, **`src/app/scenes/panCamera.test.ts`**, **`src/app/scenes/createGame.ts`** - iso tile picking, and drag-pan clamped to the iso world so panning at minimum zoom never shows empty space.
- **`src/app/registry.ts`**, **`src/app/runtime.ts`**, **`src/app/store.ts`**, **`src/app/game/actions.ts`**, **`src/app/game/dialogue.ts`**, **`src/app/game/newGame.ts`**, **`src/app/game/systems.ts`**, **`src/app/game/types.ts`**, **`src/app/game/npc.test.ts`**, **`src/app/game/step.test.ts`** - the registry uses the world spawns and collision grid; the store gains swap, Use, Take and ground-item actions, a ground-item system, and the speaker's look for dialogue faces; dialogues get per-NPC variables.
- **`src/features/story/data.ts`**, **`src/features/story/logic.ts`**, **`src/features/story/types.ts`**, **`src/features/story/logic.test.ts`** - dialogue variables: the banker greeting says "Welcome to {place} Bank", so Fernhaven's Bankers name Fernhaven.
- **`src/core/skills/gathering.ts`**, **`src/core/skills/skills.test.ts`**, **`src/features/skills/woodcutting/logic.test.ts`** - a full inventory refuses to start a chop (no swing), and a running chop stops when the bag fills.
- **`src/audio/data.ts`**, **`src/audio/system.ts`**, **`src/audio/types.ts`**, **`src/audio/audio.test.ts`** - a short axe hit on every swing (with pitch and gain jitter), a crack when a log is chopped, a tree-fall sound, and ambience per big-world area.
- **`src/render/vfx/data.ts`**, **`src/render/vfx/logic.ts`**, **`src/render/vfx/logic.test.ts`**, **`src/render/vfx/types.ts`**, **`src/render/vfx/vfx.ts`** - effects placed and depth-sorted in iso, and a diamond click marker.
- **`src/app/ui/Hud.tsx`**, **`src/app/ui/panels/ChatBox.tsx`**, **`src/app/ui/styles.css`** - a modern glass chat and dialogue (choice pills, key badges, typewriter text, phone bottom sheet), the area banner at the top, the Use hint bar, and the round speaker portrait.
- **`src/app/ui/panels/SkillsPanel.tsx`** - on a phone, tapping a skill scrolls its XP detail into view.
- **`src/platform/input/gestureReducer.test.ts`** - regression test: the first tap after a drag, pinch or long-press still registers.
- **`tests/e2e/cdp.mjs`** - watchdogs (6 min hard limit, 2 min idle exits with "E2E STUCK"), per-call timeouts, and per-run Chrome profiles killed by PID, so a stuck browser test can no longer hang every other test.
- **`package.json`**, **`package-lock.json`** - version `0.1.1`.
- **`.gitignore`** - ignores generated e2e screenshots (`tests/e2e/.shots-*/`) and e2e logs.
- **`CLAUDE.md`**, **`.claude/agents/qa.md`**, **`.claude/agents/animation.md`** - promoted rules: one qa agent per feature, browser tests in the foreground, fast ticks, mutant port checks, QA results logged in real time, clean-up of own processes, the gait spec, and changelog headers by version.
- **`docs/runbooks/2026-10-08-mvp.md`**, **`docs/runbooks/2026-10-08-isometric.md`**, **`docs/runbooks/2026-10-08-big-world.md`** - progress, decisions and the handoff list of open work.
- **`.claude/agent-memory/animation/MEMORY.md`**, **`.claude/agent-memory/core/tooling.md`**, **`.claude/agent-memory/graphics/MEMORY.md`**, **`.claude/agent-memory/hud/MEMORY.md`**, **`.claude/agent-memory/infra/MEMORY.md`**, **`.claude/agent-memory/integrator/MEMORY.md`**, **`.claude/agent-memory/items/MEMORY.md`**, **`.claude/agent-memory/map/MEMORY.md`**, **`.claude/agent-memory/mobile/MEMORY.md`**, **`.claude/agent-memory/movement/MEMORY.md`**, **`.claude/agent-memory/npc/MEMORY.md`**, **`.claude/agent-memory/qa/MEMORY.md`**, **`.claude/agent-memory/sound/MEMORY.md`**, **`.claude/agent-memory/story/MEMORY.md`**, **`.claude/agent-memory/vfx/MEMORY.md`**, **`.claude/agent-memory/woodcutting/MEMORY.md`** - lessons each agent recorded this round.
- **`CHANGELOG-2026.md`** - this entry; entry headers now use the version instead of `latest` or a commit hash.

---

### v0.1.0 · 2026-10-08 SGT

**First playable MVP: woodcutting, bank + NPCs, settings, audio**

Version 0.1.0 - the first public build. Replaces the old idle version (kept in git history at `b1f8068`) with an
OSRS-inspired tile RPG playable on desktop and phone.

#### Added

- **`src/core/engine/`**, **`src/core/contracts/`**, **`src/core/utils/`**, **`src/core/skills/`** - 600 ms game tick, seeded RNG, typed event bus, cross-feature contracts and shared skill machinery (action loop, success chance, depleting/respawning nodes), so every feature runs on one deterministic loop.
- **`src/core/items/`**, **`src/core/inventory/`**, **`src/core/equipment/`**, **`src/core/progression/`** - item registry with id checks, 28-slot inventory with OSRS stacking and a bank, tools/gear with `bestTool`, and the XP curve, skill registry and combat level.
- **`src/core/persistence/`** - versioned saves with migrations and fixtures, untrusted-save validation, a cross-tab storage lease, debounced autosave, a corrupt-save backup, and a separate preferences store, so progress survives reloads and old saves keep loading.
- **`src/features/world/`**, **`src/features/movement/`** - the Willowbrook map with collision, named areas and spawns, and A* click/tap-to-walk with run.
- **`src/features/skills/woodcutting/`**, **`src/features/skills/prayer/`** - woodcutting at OSRS speed (a tree falls after one log, then regrows), and the prayer skill data.
- **`src/features/facilities/`**, **`src/features/npc/`**, **`src/features/story/`**, **`src/features/combat/`** - the bank building with booths, two Banker NPCs with dialogue, and the combat module.
- **`src/render/`**, **`src/render/animation/`**, **`src/render/vfx/`**, **`src/render/iso/`**, **`src/assets/sprites/`** - Phaser world drawing, camera and tick-interpolated smooth movement, entity animations, one-off effects (XP drops, blocked-action feedback), item icons, the minimap renderer, and an isometric projection module (not yet switched on).
- **`src/audio/`** - procedural sound effects, per-area music and ambience with crossfades, and per-channel volume with one audio context per page, so Off really means silent.
- **`src/platform/`** - one input path for mouse and touch (tap, long-press menu, drag-pan, pinch), viewport scaling and page-lifecycle handling.
- **`src/app/`**, **`src/app/game/`**, **`src/app/scenes/`**, **`src/app/ui/`** - registry, Zustand store, runtime and tick wiring, and the React HUD: inventory, bank, skills grid with icons and colours, chat, dialogue, minimap, HP/Prayer/Run orbs and a Settings panel (sound switch, Off and 1-5 volume steps, toggles for screen, notifications and visuals).
- **`src/app/ui/panels/SettingsPanel.tsx`**, **`src/app/ui/panels/SettingsFooter.tsx`**, **`src/app/ui/panels/SettingsFooter.test.tsx`**, **`src/app/ui/styles.css`**, **`src/env.d.ts`**, **`src/env.test.ts`**, **`vite.config.ts`** - the app version is injected at build time from `package.json` (a test pins it to the `package.json` version) and shown at the bottom of Settings with a "What's new" link to this changelog.
- **`src/test-utils/`**, **`tests/e2e/`** - shared test builders, and a dependency-free headless-Chrome harness with smoke, settings, bank and areas suites (`npm run e2e`).
- **`wrangler.jsonc`**, **`public/_headers`**, **`.github/workflows/ci.yml`**, **`.nvmrc`** - Cloudflare Workers Builds static hosting with SPA fallback, strict security headers and CSP, and CI running lint, test and build on Node 20.
- **`eslint.config.js`**, **`.prettierrc.json`**, **`.prettierignore`** - ESLint with import-boundary rules and Prettier, so features only depend on `core/`.
- **`CHANGELOG.md`**, **`CHANGELOG-2026.md`** - this changelog, with a year index.
- **`CLAUDE.md`**, **`docs/runbooks/`**, **`.claude/agents/`**, **`.claude/agent-memory/`**, **`.claude/hooks/`**, **`.claude/settings.json`** - project rules, resumable runbooks, the per-area agent definitions with their learning memory, and hooks that keep the main session out of code and stray files out of the repo root.

#### Changed

- **`package.json`**, **`package-lock.json`** - version `0.1.0`; Phaser 3, React 18, Zustand, Vitest, ESLint/Prettier and the `lint`, `test`, `build` and `e2e` scripts.
- **`index.html`**, **`tsconfig.json`**, **`vite.config.ts`**, **`.gitignore`** - new entry point, strict TypeScript with `@core`/`@features`/`@render`/`@audio`/`@platform`/`@app`/`@test-utils` path aliases, and Vitest config.

#### Removed

- **`src/App.tsx`**, **`src/ErrorBoundary.tsx`**, **`src/IdleRpg.tsx`**, **`src/main.tsx`**, **`src/global.css`**, **`src/components/`**, **`src/constants/`**, **`src/hooks/`**, **`src/types/`**, **`src/utils/`** - the old idle game, replaced by the new architecture above (still in history at `b1f8068`).
- **`public/favicon.png`**, **`public/favicon.svg`**, **`tsconfig.node.json`** - old idle-version assets and config with no use in the new build.
- **`README.md`** - described the old idle game.

---
