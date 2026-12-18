/**
 * Phaser keeps a static Graphics.TargetCamera that retains the last scene (and so the whole
 * Game) after destroy; clear it so a 2D<->3D toggle does not leak a world per pair.
 * Takes the Graphics class so it needs no Phaser import (testable in node).
 */
export function clearTargetCamera(graphics: object): void {
  const cam = (graphics as { TargetCamera?: { renderList: unknown[]; scene: unknown } })
    .TargetCamera;
  if (!cam) return;
  cam.renderList = [];
  cam.scene = null;
}
