import type Phaser from 'phaser';
import { npcMarkerSource } from '@render/index';
import { NPC_MARKER_FX } from './data';
import type { VfxMode } from './types';

export type NpcMarkerKind = 'questAvailable' | 'questHandIn';

export interface NpcMarkerTarget {
  readonly container: Phaser.GameObjects.Container;
}

export interface NpcMarkerFx {
  /** Show (or swap / clear with null) the overhead quest marker on an NPC. */
  set(target: NpcMarkerTarget, kind: NpcMarkerKind | null): void;
  /** Re-apply the motion mode (bob amplitude; 'off' = static) and camera zoom. */
  refresh(): void;
  destroy(): void;
}

interface Deps {
  /** Icon edge in CSS px. */
  iconPx: number;
  mode: () => VfxMode;
}

/** Vertical bob amplitude in world px by motion mode (pure). */
export function bobAmplitude(mode: VfxMode, amp: number): number {
  return mode === 'on' ? amp : mode === 'reduced' ? amp / 2 : 0;
}

interface State {
  target: NpcMarkerTarget;
  kind: NpcMarkerKind;
  obj: Phaser.GameObjects.Image;
  tween?: Phaser.Tweens.Tween;
}

/** One bobbing "!" / "?" above an NPC nameplate. Placement mirrors the prayer overhead icons. */
export function createNpcMarkerFx(scene: Phaser.Scene, deps: Deps): NpcMarkerFx {
  const states = new Map<Phaser.GameObjects.Container, State>();
  const requested = new Set<string>();
  let lastZoom = scene.cameras.main.zoom;

  function stopBob(s: State): void {
    s.tween?.remove();
    s.tween = undefined;
  }
  function discard(s: State): void {
    stopBob(s);
    s.obj.destroy();
  }

  function layout(s: State): void {
    stopBob(s);
    const size = deps.iconPx / scene.cameras.main.zoom;
    const y = -(NPC_MARKER_FX.plateTopY + NPC_MARKER_FX.gapAbovePlate + size / 2);
    const src = npcMarkerSource(s.kind);
    if (!src) {
      s.obj.setVisible(false);
      return;
    }
    if (!scene.textures.exists(src.key)) {
      s.obj.setVisible(false);
      if (!requested.has(src.key)) {
        requested.add(src.key);
        scene.textures.once(`addtexture-${src.key}`, () => states.forEach(layout));
        scene.textures.addBase64(src.key, src.url);
      }
      return;
    }
    s.obj.setTexture(src.key).setDisplaySize(size, size);
    s.obj.setPosition(0, y).setVisible(true);
    const amp = bobAmplitude(deps.mode(), NPC_MARKER_FX.bobPx);
    if (amp > 0) {
      s.tween = scene.tweens.add({
        targets: s.obj,
        y: y - amp,
        duration: NPC_MARKER_FX.periodMs / 2,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  const onUpdate = (): void => {
    const z = scene.cameras.main.zoom;
    if (z !== lastZoom) {
      lastZoom = z;
      states.forEach(layout);
    }
  };
  scene.events.on('update', onUpdate);

  function clear(c: Phaser.GameObjects.Container): void {
    const s = states.get(c);
    if (!s) return;
    discard(s);
    states.delete(c);
  }

  return {
    set(target, kind) {
      const c = target.container;
      if (kind === null) return clear(c);
      const have = states.get(c);
      if (have?.kind === kind) return;
      if (have) clear(c);
      const obj = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
      const s: State = { target, kind, obj };
      states.set(c, s);
      c.add(s.obj);
      c.once('destroy', () => {
        stopBob(s);
        if (states.get(c) === s) states.delete(c);
      });
      layout(s);
    },
    refresh: () => states.forEach(layout),
    destroy() {
      scene.events.off('update', onUpdate);
      states.forEach(discard);
      states.clear();
    },
  };
}
