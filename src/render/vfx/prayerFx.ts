import type Phaser from 'phaser';
import { prayerIconSource } from '@render/index';
import { PRAYER_FX } from './data';
import { blendColors, glowPulse, iconOffsets, newlyAdded } from './prayerLogic';
import type { VfxMode } from './types';

/** Anything with a world container (a PlayerView, an NpcView). */
export interface PrayerFxTarget {
  readonly container: Phaser.GameObjects.Container;
}

export interface PrayerFx {
  /** Replace the active prayer ids shown on `target` ([] clears). Bursts play only for ids not shown before. */
  set(target: PrayerFxTarget, ids: readonly string[]): void;
  /** Re-apply the motion mode (glow pulse; 'off' hides everything). */
  refresh(): void;
  destroy(): void;
}

interface Deps {
  /** Icon edge in CSS px. */
  iconPx: number;
  mode: () => VfxMode;
  /** Plays the shared pooled burst at world (x, y) in `tint`. */
  burst: (x: number, y: number, tint: number) => void;
}

interface State {
  target: PrayerFxTarget;
  ids: string[];
  icons: Phaser.GameObjects.Image[];
  glow?: Phaser.GameObjects.Ellipse;
  tween?: Phaser.Tweens.Tween;
}

/** Overhead icons + feet glow + activation burst for active prayers. Pure layout/diff lives in prayerLogic. */
export function createPrayerFx(scene: Phaser.Scene, deps: Deps): PrayerFx {
  const states = new Map<Phaser.GameObjects.Container, State>();
  const requested = new Set<string>();
  let lastZoom = scene.cameras.main.zoom;

  /** The texture is added once per key, ever; images made before it decodes are refreshed on arrival. */
  function ensureTexture(key: string, url: string): boolean {
    if (scene.textures.exists(key)) return true;
    if (!requested.has(key)) {
      requested.add(key);
      scene.textures.once(`addtexture-${key}`, () => layoutAll());
      scene.textures.addBase64(key, url);
    }
    return false;
  }

  function stopGlow(s: State): void {
    s.tween?.remove();
    s.tween = undefined;
  }

  function layout(s: State): void {
    const mode = deps.mode();
    const shown = mode === 'off' ? [] : s.ids;
    const size = deps.iconPx / scene.cameras.main.zoom;
    const xs = iconOffsets(shown.length, size, PRAYER_FX.iconGap);
    const y = -(PRAYER_FX.plateTopY + PRAYER_FX.gapAbovePlate + size / 2);
    const colors: number[] = [];
    s.icons.forEach((img, i) => {
      const src = i < shown.length ? prayerIconSource(shown[i] as string) : undefined;
      if (!src || !ensureTexture(src.key, src.url)) {
        img.setVisible(false);
        if (src) colors.push(src.color);
        return;
      }
      colors.push(src.color);
      img.setTexture(src.key).setDisplaySize(size, size).setPosition(xs[i]!, y).setVisible(true);
    });
    // Glow: present only while a prayer shows; blended colour; pulse by motion mode.
    stopGlow(s);
    if (shown.length === 0) {
      s.glow?.setVisible(false);
      return;
    }
    const g = PRAYER_FX.glow;
    s.glow ??= scene.add.ellipse(0, -2, g.w, g.h, 0xffffff, g.alpha).setBlendMode('ADD');
    s.target.container.addAt(s.glow, 0); // under the figure
    s.glow.setFillStyle(blendColors(colors), g.alpha).setAlpha(g.alpha).setVisible(true);
    const swing = glowPulse(mode, g.swing);
    if (swing > 0) {
      s.tween = scene.tweens.add({
        targets: s.glow,
        alpha: g.alpha + swing,
        duration: g.periodMs / 2,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  function layoutAll(): void {
    for (const s of states.values()) layout(s);
  }

  // Keep icons a constant CSS size when the player pinch-zooms.
  const onUpdate = (): void => {
    const z = scene.cameras.main.zoom;
    if (z !== lastZoom) {
      lastZoom = z;
      layoutAll();
    }
  };
  scene.events.on('update', onUpdate);

  function drop(s: State): void {
    stopGlow(s);
    states.delete(s.target.container);
  }

  return {
    set(target, ids) {
      const c = target.container;
      let s = states.get(c);
      if (!s) {
        if (ids.length === 0) return;
        const made: State = { target, ids: [], icons: [] };
        s = made;
        states.set(c, made);
        c.once('destroy', () => drop(made));
      }
      const fresh = newlyAdded(s.ids, ids);
      s.ids = [...new Set(ids)].filter((id) => prayerIconSource(id) !== undefined);
      while (s.icons.length < s.ids.length) {
        const img = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
        c.add(img);
        s.icons.push(img);
      }
      layout(s);
      if (deps.mode() !== 'off') {
        for (const id of fresh) {
          const src = prayerIconSource(id);
          if (src && s.ids.includes(id)) deps.burst(c.x, c.y, src.color);
        }
      }
    },
    refresh: layoutAll,
    destroy() {
      scene.events.off('update', onUpdate);
      for (const s of states.values()) {
        stopGlow(s);
        for (const img of s.icons) img.destroy();
        s.glow?.destroy();
      }
      states.clear();
    },
  };
}
