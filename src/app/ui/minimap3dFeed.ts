import type { Minimap3d } from '@app/minimap3d';

/** Re-render the 3D minimap at most this often (ms) unless the camera yaw moved. */
export const MINIMAP_3D_INTERVAL_MS = 250;
/** Yaw change (rad) that forces an immediate 3D re-render. */
export const MINIMAP_3D_YAW_EPS = 0.02;

type Target = Parameters<Minimap3d['render']>[0];

export interface Minimap3dFeedOptions {
  provider: Minimap3d;
  canvas: Target;
  /** Tiles from the centre to the rim (same as the 2D overlay). */
  radiusTiles: number;
}

export interface Minimap3dFeed {
  /** Call every animation frame; returns the yaw the overlay must use. */
  update(nowMs: number, sizePx: number, visible: boolean): number;
}

/** Throttles the 3D minimap render; pure (no timers), so unmounting is just cancelling the caller's rAF. */
export function createMinimap3dFeed(o: Minimap3dFeedOptions): Minimap3dFeed {
  let yaw = 0;
  let lastAt = -Infinity;
  let lastSize = 0;
  return {
    update(nowMs, sizePx, visible) {
      if (!visible) return yaw;
      const moved = Math.abs(o.provider.yaw() - yaw) > MINIMAP_3D_YAW_EPS;
      if (moved || sizePx !== lastSize || nowMs - lastAt >= MINIMAP_3D_INTERVAL_MS) {
        yaw = o.provider.render(o.canvas, { radiusTiles: o.radiusTiles, sizePx });
        lastAt = nowMs;
        lastSize = sizePx;
      }
      return yaw;
    },
  };
}
