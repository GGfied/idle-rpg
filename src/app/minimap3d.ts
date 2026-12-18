import type { MinimapCanvas, World3d } from '@render/three';

/** What the HUD minimap calls in 3D mode. The store holds it as `minimap3d` (null in 2D mode). */
export interface Minimap3d {
  /** Draws the 3D view around the player into `canvas`; returns the camera yaw applied (rad). */
  render(canvas: MinimapCanvas, opts: { radiusTiles: number; sizePx: number }): number;
  /** Yaw of the last render: rotate the overlay dots/arrow by the same amount. */
  yaw(): number;
}

/** Adapter over the running world; always rotates with the camera. */
export function createMinimap3d(world: Pick<World3d, 'renderMinimap' | 'minimapYaw'>): Minimap3d {
  return {
    render: (canvas, o) => world.renderMinimap(canvas, { ...o, rotateWithCamera: true }),
    yaw: () => world.minimapYaw(),
  };
}
