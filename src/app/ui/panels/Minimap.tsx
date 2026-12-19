import { useEffect, useRef, useState } from 'react';
import { getLevel } from '@core/progression';
import { MAX_RUN_ENERGY, MIN_RUN_ENERGY } from '@features/movement';
import { WORLD_DEF } from '@features/world';
import { isDepleted } from '@core/skills';
import { cappedPixelRatio } from '@platform/viewport';
import {
  MINIMAP_NORTH_INSET_PX,
  drawMinimap,
  minimapNorthPx,
  minimapPxToTile,
  tileDeltaToMinimapAngle,
} from '@render/index';
import type { MinimapMarker, MinimapMarkerKind, MinimapView } from '@render/index';
import { advanceTrail, renderPosition, startTrail } from '@app/scenes/renderTrail';
import { WorldMapOverlay } from '@app/ui/panels/WorldMapOverlay';
import type { Tile } from '@core/contracts';
import type { Trail } from '@app/scenes/renderTrail';
import { createMinimapTerrain } from '@app/scenes/minimapTerrain';
import { spotTile } from '@app/game/fishingSpots';
import type { GameState } from '@app/game/types';
import type { RockDefId } from '@features/world';
import { CONTENT } from '@app/registry';
import { useApp, useRuntime } from '@app/ui/context';
import { quickPrayerTap } from '@app/ui/prayerView';
import { slice as prayerSlice, useActivePrayers } from '@app/ui/panels/PrayerPanel';
import { drawNpcMarkers, readNpcMarkers } from '@app/ui/minimapNpcMarkers';
import { createMinimap3dFeed } from '@app/ui/minimap3dFeed';
import { createLatestCell } from '@app/ui/providerCell';
import { LOW_ENERGY_MESSAGE, runTapOutcome } from '@app/ui/runToggle';

/** Canvas px per tile, in CSS px, at the circle's native size. */
const TILE_CSS_PX = 4;
/** Tiles from the centre to the rim at the native 160 css px size. */
const RADIUS_TILES = 160 / 2 / TILE_CSS_PX;

const ROCK_KIND = {
  copper_rock: 'rock_copper',
  tin_rock: 'rock_tin',
  iron_rock: 'rock_iron',
  coal_rock: 'rock_coal',
} as const satisfies Record<RockDefId, MinimapMarkerKind>;

const TREE_KIND: Readonly<Record<string, MinimapMarkerKind>> = {
  tree: 'tree_normal',
  oak_tree: 'tree_oak',
};

type ResourceContent = Pick<typeof CONTENT, 'trees' | 'rocks' | 'fishingSpots'>;
type ResourceGame = Pick<GameState, 'gathering' | 'fishing'>;

/** Tree, rock and fishing-spot markers: depleted state from the gather nodes, spots at their current tile. */
export function resourceMarkers(content: ResourceContent, g: ResourceGame): MinimapMarker[] {
  const out: MinimapMarker[] = [];
  const depleted = (nodeId: string): boolean => {
    const node = g.gathering.nodes[nodeId];
    return node !== undefined && isDepleted(node);
  };
  for (const t of content.trees.values())
    out.push({
      kind: depleted(t.nodeId) ? 'stump' : (TREE_KIND[t.defId] ?? 'tree_normal'),
      tile: { x: t.x, y: t.y },
    });
  for (const r of content.rocks.values())
    out.push({
      kind: ROCK_KIND[r.defId],
      tile: { x: r.x, y: r.y },
      depleted: depleted(r.nodeId),
    });
  for (const f of content.fishingSpots.values())
    out.push({
      kind: f.defId === 'net_spot' ? 'spot_net' : 'spot_bait',
      tile: spotTile(f, g.fishing),
    });
  return out;
}

type MarkerContent = ResourceContent & Pick<typeof CONTENT, 'objects' | 'npcs'>;
type MarkerGame = ResourceGame & Pick<GameState, 'movement'>;

let lastFacing: number | undefined;

/**
 * The player's heading (radians, canvas space) from the last step of the trail. Kept when the player
 * stops, shared by the minimap and the world map so the arrow never resets.
 */
export function trailFacing(trail: { from: Tile; to: Tile }): number | undefined {
  lastFacing =
    tileDeltaToMinimapAngle(trail.to.x - trail.from.x, trail.to.y - trail.from.y) ?? lastFacing;
  return lastFacing;
}

/**
 * Every marker the minimap and the world map show: banks, resources, NPCs, the walk destination and
 * the player (last, on top). One list for both views; `me` is the player's rendered tile.
 */
export function minimapMarkers(
  content: MarkerContent,
  g: MarkerGame,
  me: { x: number; y: number },
  facing?: number,
): MinimapMarker[] {
  const markers: MinimapMarker[] = [];
  for (const o of content.objects.values())
    markers.push({ kind: 'bank', tile: { x: o.x, y: o.y } });
  markers.push(...resourceMarkers(content, g));
  for (const n of content.npcs.values()) markers.push({ kind: 'npc', tile: { x: n.x, y: n.y } });
  const dest = g.movement.destination ?? g.movement.path[g.movement.path.length - 1];
  if (dest) markers.push({ kind: 'destination', tile: dest });
  markers.push({ kind: 'player', tile: me, facing });
  return markers;
}

/** Minimap canvas tap -> walk. Returns whether a walk was requested. */
export function tapToWalk(
  e: { clientX: number; clientY: number },
  rect: { left: number; top: number; width: number; height: number },
  canvas: { width: number; height: number },
  view: MinimapView,
  walkTo: (t: { x: number; y: number }) => void,
): boolean {
  const tile = minimapPxToTile(
    ((e.clientX - rect.left) * canvas.width) / rect.width,
    ((e.clientY - rect.top) * canvas.height) / rect.height,
    view,
  );
  if (!tile) return false;
  walkTo(tile);
  return true;
}

/** The icon beside the minimap that opens the world map (the minimap tap keeps walking). */
export function MapExpandButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="minimap-expand"
      aria-label="Open world map"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onOpen}
    >
      {'\u2922'}
    </button>
  );
}

/** Round minimap (tap to walk), redrawn every frame, with an "N" label. */
export function Minimap() {
  const { store, ticker } = useRuntime();
  const ref = useRef<HTMLCanvasElement>(null);
  const ref3d = useRef<HTMLCanvasElement>(null);
  const northRef = useRef<HTMLButtonElement>(null);
  const viewRef = useRef<MinimapView | null>(null);
  const providerNow = useApp((s) => s.minimap3d);
  // Read the provider through a cell so render closures (handlers) never pin a disposed 3D world.
  const [cell] = useState(() => createLatestCell(providerNow));
  const providerGen = cell.track(providerNow);
  const has3d = providerNow !== null && providerNow !== undefined;
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const terrainFor = createMinimapTerrain(TILE_CSS_PX);
    const start = store.getState().game.movement.position;
    let trail: Trail = startTrail(start, ticker.tick);
    const canvas3d = ref3d.current;
    const provider = cell.current;
    const feed =
      provider && canvas3d
        ? createMinimap3dFeed({ provider, canvas: canvas3d, radiusTiles: RADIUS_TILES })
        : null;
    const north = northRef.current;
    let raf = 0;
    const frame = (): void => {
      const dpr = cappedPixelRatio();
      const css = canvas.clientWidth || 160;
      const px = Math.round(css * dpr);
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      const g = store.getState().game;
      trail = advanceTrail(trail, g.movement.position, ticker.tick);
      const me = renderPosition(trail, ticker.alpha());
      const zoom = (css / 160) * dpr;
      const { image, canvas: terrain } = terrainFor(
        me,
        Math.ceil(px / 2 / (TILE_CSS_PX * zoom)) + 1,
      );
      const view: MinimapView = {
        centre: me,
        radiusPx: px / 2,
        pxPerTile: TILE_CSS_PX,
        zoom,
        pixelRatio: cappedPixelRatio(),
        bounds: { width: WORLD_DEF.widthTiles, height: WORLD_DEF.heightTiles },
      };
      viewRef.current = view;
      const markers = minimapMarkers(CONTENT, g, me, trailFacing(trail));
      ctx.clearRect(0, 0, px, px);
      if (feed && canvas3d) {
        const size3d = Math.round(css * Math.min(dpr, 2));
        if (canvas3d.width !== size3d) {
          canvas3d.width = size3d;
          canvas3d.height = size3d;
        }
        const visible = !document.hidden && canvas.clientWidth > 0;
        const yaw = feed.update(performance.now(), size3d, visible);
        drawMinimap(ctx, terrain, image, view, markers, WORLD_DEF.labels, {
          terrain: false,
          rotation: yaw,
        });
        drawNpcMarkers(ctx, readNpcMarkers(store.getState()), view, yaw);
        if (north) {
          const n = minimapNorthPx(css / 2, yaw, MINIMAP_NORTH_INSET_PX);
          north.style.cssText = `left:${n.x}px;top:${n.y}px;right:auto;transform:translate(-50%,-50%)`;
        }
      } else {
        drawMinimap(ctx, terrain, image, view, markers, WORLD_DEF.labels);
        drawNpcMarkers(ctx, readNpcMarkers(store.getState()), view);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (north) north.style.cssText = '';
    };
  }, [store, ticker, cell, providerGen]);

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    const canvas = ref.current;
    const view = viewRef.current;
    if (!canvas || !view) return;
    tapToWalk(e, canvas.getBoundingClientRect(), canvas, view, store.getState().walkTo);
  };

  return (
    <div className="minimap-wrap">
      {has3d ? <canvas ref={ref3d} className="minimap3d" aria-hidden="true" /> : null}
      <canvas
        ref={ref}
        className={has3d ? 'minimap minimap--over' : 'minimap'}
        role="img"
        aria-label="Minimap. Tap to walk."
        onPointerDown={onTap}
      />
      <button
        type="button"
        ref={northRef}
        className="minimap-n"
        aria-label="Compass: centre the camera on me"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => store.getState().recentreCamera()}
      >
        N
      </button>
      <MapExpandButton onOpen={() => setMapOpen(true)} />
      {mapOpen ? <WorldMapOverlay onClose={() => setMapOpen(false)} /> : null}
    </div>
  );
}

interface OrbProps {
  label: string;
  value: number;
  max: number;
  color: string;
  text?: string;
  onClick?: () => void;
  disabled?: boolean;
  pressed?: boolean;
  glow?: boolean;
}

function Orb({ label, value, max, color, text, onClick, disabled, pressed, glow }: OrbProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <button
      type="button"
      className="orb"
      style={{ '--orb-color': color, '--orb-pct': `${pct}%` } as React.CSSProperties}
      aria-label={`${label} ${text ?? Math.floor(value)}`}
      aria-pressed={pressed}
      data-glow={glow || undefined}
      disabled={!onClick}
      aria-disabled={disabled || undefined}
      onClick={onClick}
    >
      <span className="orb-value">{text ?? Math.floor(value)}</span>
    </button>
  );
}

/** HP, Prayer and Run orbs beside the minimap. */
export function Orbs() {
  const hp = useApp((s) => s.game.hp.current);
  const prayer = useApp((s) => s.game.prayer.current);
  const progression = useApp((s) => s.game.progression);
  const energy = useApp((s) => s.game.movement.runEnergy);
  const running = useApp((s) => s.game.movement.running);
  const toggleRun = useApp((s) => s.toggleRun);
  const say = useApp((s) => s.say);
  const { audio, store } = useRuntime();
  const activePrayers = useActivePrayers();
  const setPrayers = useApp((s) => prayerSlice(s).setPrayers);
  const setTab = useApp((s) => s.setTab);
  const lastSet = useRef<string[]>([]);
  const onPrayerOrb = () => {
    audio.play('uiClick');
    const a = quickPrayerTap(activePrayers, lastSet.current);
    lastSet.current = a.remembered;
    if (a.kind === 'off') setPrayers?.([]);
    else if (a.kind === 'restore') setPrayers?.(a.ids);
    else {
      const st = store.getState();
      if (st.tab !== 'prayer' || !st.panelOpen) setTab('prayer');
    }
  };
  return (
    <div className="orbs">
      <Orb label="Hit points" value={hp} max={getLevel(progression, 'hitpoints')} color="#c0392b" />
      <Orb
        label="Prayer"
        value={prayer}
        max={getLevel(progression, 'prayer')}
        color="#2f7fd1"
        glow={activePrayers.length > 0}
        pressed={activePrayers.length > 0}
        onClick={onPrayerOrb}
      />
      <Orb
        label={running ? 'Run on' : 'Run off'}
        value={energy}
        max={MAX_RUN_ENERGY}
        color={running ? '#f1c40f' : '#a08a2a'}
        text={`${Math.floor(energy / 100)}`}
        pressed={running}
        disabled={!running && energy < MIN_RUN_ENERGY}
        onClick={() => {
          audio.play('uiClick');
          if (runTapOutcome(running, energy, MIN_RUN_ENERGY) === 'rejectedLowEnergy') {
            say(LOW_ENERGY_MESSAGE);
            return;
          }
          toggleRun();
        }}
      />
    </div>
  );
}
