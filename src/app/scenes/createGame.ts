import Phaser from 'phaser';
import { followParentSize, phaserScaleConfig, remeasureScale } from '@platform/viewport';
import { captureVisibilityListeners } from '@app/scenes/visibilityCapture';
import { clearTargetCamera } from '@app/scenes/targetCamera';
import { watchViewport } from '@app/scenes/remeasure';
import { WorldScene } from '@app/scenes/WorldScene';
import type { SceneDeps } from '@app/scenes/WorldScene';
import type { Minimap3d } from '@app/minimap3d';
import type { Debug3d } from '@app/scenes3d/createGame3d';

export interface GameHandle {
  destroy(): void;
  /** The running 2D world scene (for the DEV-only QA hook). Absent in 3D mode. */
  world?: WorldScene;
  /** 3D-mode QA handles. Absent in 2D mode. */
  debug3d?: Debug3d;
  /** 3D minimap provider. Absent in 2D mode. */
  minimap3d?: Minimap3d;
}

/** Create the Phaser game inside `parent`. */
export function createGame(parent: HTMLElement, deps: SceneDeps): GameHandle {
  const world = new WorldScene(deps);
  const stray = captureVisibilityListeners(document);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#1b2a1c',
    scale: phaserScaleConfig,
    scene: world,
    render: { pixelArt: true, antialias: false },
    disableContextMenu: true,
    // Sound is the app's own engine (audio/); Phaser's manager only adds unlock listeners + a 2nd AudioContext.
    audio: { noAudio: true },
  });
  // RESIZE mode only hears window resizes; the fluid HUD can change the parent's size without one,
  // and the first layout may settle after boot (fonts, load). Re-measure on each of those.
  const refresh = (): void => {
    try {
      remeasureScale(game.scale);
    } catch {
      // The game may already be destroyed.
    }
  };
  // READY fires just before Phaser starts its visibility handler; the first step is after it.
  game.events.once(Phaser.Core.Events.POST_STEP, stray.stop);
  const unfollow = followParentSize(parent, game.scale);
  const raf = requestAnimationFrame(refresh);
  void document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);
  // Zoom / display moves change devicePixelRatio and the visual viewport, which the parent's
  // ResizeObserver can miss; re-measure on those too (one rAF per burst).
  const unwatch = watchViewport(window, refresh);
  return {
    destroy: () => {
      unwatch();
      unfollow();
      cancelAnimationFrame(raf);
      window.removeEventListener('load', refresh);
      stray.stop();
      stray.release();
      window.onblur = null;
      window.onfocus = null;
      game.destroy(true);
      clearTargetCamera(Phaser.GameObjects.Graphics);
    },
    world,
  };
}
