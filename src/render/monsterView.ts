import type Phaser from 'phaser';
import { ISO } from './iso';
import { attachLabelClamp } from './labelClampHook';
import { nameplateStyle } from './nameplates';
import { MONSTER_ANIMS, MONSTER_MODEL_KEYS, monsterExtent, monsterRects } from './monsterArt';
import type { MonsterAnim, MonsterModelKey } from './monsterArt';
import { ART_SCALE, facingScaleX, makeContainer, place } from './views';
import type { EntityView } from './views';

export interface MonsterViewOptions {
  /** Monster def id (for the caller's bookkeeping). */
  id: string;
  /** Art key (the def's modelKey); an unknown key falls back to 'rat'. */
  modelKey: string;
  /** Tiles across: 1 or 2. */
  size?: number;
  /** Initial feet position in WORLD px. */
  x?: number;
  y?: number;
}

export interface MonsterView extends EntityView {
  readonly id: string;
  readonly modelKey: MonsterModelKey;
  /** The body figure (flips with facing). Never contains the nameplate or the bar. */
  readonly body: Phaser.GameObjects.Graphics;
  readonly anim: MonsterAnim;
  readonly frame: number;
  /** Flip horizontally to face left (true) or right (false). */
  setFacing(left: boolean): void;
  /** Draw the monster from behind (facing away from the camera) or from the front. */
  setBackView(back: boolean): void;
  /** Start an animation. Looping ones (idle, walk) ignore a repeat call; others restart. */
  playAnim(anim: MonsterAnim): void;
  /** Advance the frame timer by `dtMs` (the caller's animation update). Hit returns to idle; death holds. */
  update(dtMs: number): void;
  /** Overhead HP bar: fraction 0..1, or null to hide it. */
  setHealth(frac: number | null): void;
  /** Nameplate text and CSS colour (e.g. the level colour); empty text hides it. */
  setLabel(text: string, color?: string): void;
  /** Click rectangle (world px) when the feet are at `tileCentre`. */
  hitBounds(tileCentre: { x: number; y: number }): { x: number; y: number; w: number; h: number };
}

const KEYS: ReadonlySet<string> = new Set<string>(MONSTER_MODEL_KEYS);

/** Milliseconds each frame shows, per animation. */
export const MONSTER_FRAME_MS: Record<MonsterAnim, number> = {
  idle: 500,
  walk: 130,
  attack: 150,
  hit: 280,
  death: 240,
};
const LOOPING: ReadonlySet<MonsterAnim> = new Set<MonsterAnim>(['idle', 'walk']);

/** HP bar size in world px (a 2-tile monster gets a longer bar). */
const BAR_H = 4;
const barWidth = (size: number): number => (size >= 2 ? 40 : 28);
const TEXT_RESOLUTION = 2;
const LABEL_EDGE_MARGIN = 4;
const HIT_BELOW_FEET = 8;

/** Hit rectangle (world px) for a monster art key standing at `tileCentre`: drawn extent, at least half a tile wide. */
export function monsterHitBounds(
  modelKey: MonsterModelKey,
  tileCentre: { x: number; y: number },
): { x: number; y: number; w: number; h: number } {
  const e = monsterExtent(modelKey);
  const up = e.up * ART_SCALE;
  const w = Math.max(e.radius * 2 * ART_SCALE, ISO.tileWidth / 2);
  return { x: tileCentre.x - w / 2, y: tileCentre.y - up, w, h: up + HIT_BELOW_FEET };
}

/**
 * One generic view for every monster (data: `MONSTER_ART[modelKey]`). Same shape as `createNpcView`: container
 * at the feet, `setWorldPosition`, `setFacing(left)`, `destroy()`; the nameplate is a 'npc'-role plate so it
 * shares the phone nameplate collision rules. The caller interpolates the position and calls `update(dt)`.
 */
export function createMonsterView(scene: Phaser.Scene, opts: MonsterViewOptions): MonsterView {
  const modelKey = (KEYS.has(opts.modelKey) ? opts.modelKey : 'rat') as MonsterModelKey;
  const size = opts.size ?? 1;
  const container = makeContainer(scene);
  const g = scene.add.graphics();
  g.setScale(ART_SCALE);
  const up = monsterExtent(modelKey).up * ART_SCALE;
  const wide = barWidth(size);
  const bar = scene.add.graphics();
  bar.setVisible(false);
  const label = scene.add
    .text(0, -up - 10, '', {
      fontFamily: 'Arial, Helvetica, sans-serif',
      ...nameplateStyle(typeof window === 'undefined' ? 1024 : window.innerWidth),
      color: '#ffffff',
      stroke: '#000000',
      resolution: TEXT_RESOLUTION,
    })
    .setShadow(0, 1, '#000000', 2, true, true)
    .setOrigin(0.5, 1)
    .setVisible(false);
  container.add([g, bar, label]);
  const unhook = attachLabelClamp(
    scene.cameras.main,
    container,
    label,
    LABEL_EDGE_MARGIN,
    undefined,
    'npc',
  );
  container.once('destroy', unhook);

  let anim: MonsterAnim = 'idle';
  let frame = 0;
  let clock = 0;
  let back = false;
  let health: number | null = null;

  const draw = (): void => {
    g.clear();
    if (anim !== 'death') {
      g.fillStyle(0x000000, 0.1).fillEllipse(0, -2, 10 + size * 14, 5 + size * 4);
      g.fillStyle(0x000000, 0.14).fillEllipse(0, -2, 6 + size * 10, 3 + size * 3);
    } else g.fillStyle(0x000000, 0.18).fillEllipse(0, -2, 10 + size * 12, 4 + size * 3);
    let color = -1;
    for (const r of monsterRects(modelKey, anim, frame, back ? 'back' : 'front')) {
      if (r.color !== color) g.fillStyle((color = r.color), 1);
      g.fillRect(r.x, r.y, r.w, r.h);
    }
  };
  const drawBar = (): void => {
    bar.clear();
    if (health === null) return;
    const f = Math.min(1, Math.max(0, health));
    const x = -wide / 2;
    const y = -up - 4;
    bar.fillStyle(0x000000, 0.85).fillRect(x - 1, y - 1, wide + 2, BAR_H + 2);
    bar.fillStyle(0xb02a2a, 1).fillRect(x, y, wide, BAR_H);
    if (f > 0) bar.fillStyle(0x3cb04a, 1).fillRect(x, y, Math.max(1, Math.round(wide * f)), BAR_H);
  };
  draw();

  return {
    container,
    id: opts.id,
    modelKey,
    body: g,
    get anim() {
      return anim;
    },
    get frame() {
      return frame;
    },
    setWorldPosition: (x, y) => place(container, x, y),
    setFacing: (left) => g.setScale(facingScaleX(left) * ART_SCALE, ART_SCALE),
    setBackView: (b) => {
      if (b === back) return;
      back = b;
      draw();
    },
    playAnim: (next) => {
      if (next === anim && LOOPING.has(next)) return;
      if (anim === 'death' && next !== 'death') return; // dead stays dead until the view is destroyed
      anim = next;
      frame = 0;
      clock = 0;
      draw();
    },
    update: (dt) => {
      clock += dt;
      const per = MONSTER_FRAME_MS[anim];
      const n = MONSTER_ANIMS[anim];
      while (clock >= per) {
        clock -= per;
        if (frame + 1 < n) frame++;
        else if (LOOPING.has(anim)) frame = 0;
        else if (anim === 'hit' || anim === 'attack') {
          anim = 'idle';
          frame = 0;
        } else clock = 0; // death holds its last frame
        draw();
      }
    },
    setHealth: (frac) => {
      health = frac;
      bar.setVisible(frac !== null);
      drawBar();
    },
    setLabel: (text, color = '#ffffff') => {
      label
        .setText(text)
        .setColor(color)
        .setVisible(text.length > 0);
    },
    hitBounds: (c) => monsterHitBounds(modelKey, c),
    destroy: () => container.destroy(),
  };
}
