import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { minimapNorthPx, minimapTileToPx, rotateAboutCentre } from '@render/index';
import { aimMinimapCamera } from './minimap3d';

const YAWS = [0, Math.PI / 4, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, -0.7, 2.3];
const R = 80; // canvas radius px
const TILES = 20; // tiles centre -> rim

/** Where the 3D snapshot puts a tile (canvas px), by really projecting through its camera. */
function snapshotPx(tile: { x: number; y: number }, follow: { x: number; y: number }, yaw: number) {
  const cam = new THREE.OrthographicCamera();
  aimMinimapCamera(cam, follow, TILES, yaw);
  const v = new THREE.Vector3(tile.x + 0.5, 0, tile.y + 0.5).project(cam);
  return { x: R + v.x * R, y: R - v.y * R };
}

describe('minimap overlay matches the 3D snapshot at every yaw', () => {
  const follow = { x: 100, y: 60 };
  const view = { centre: follow, radiusPx: R, pxPerTile: R / TILES };
  const tiles = [
    { x: 105, y: 60 },
    { x: 100, y: 52 },
    { x: 93, y: 66 },
    { x: 108, y: 49 },
  ];
  for (const yaw of YAWS) {
    it(`tile positions at yaw ${yaw.toFixed(2)}`, () => {
      for (const t of tiles) {
        const want = snapshotPx(t, follow, yaw);
        const got = rotateAboutCentre(minimapTileToPx(t, view), { x: R, y: R }, yaw);
        expect(got.x).toBeCloseTo(want.x, 4);
        expect(got.y).toBeCloseTo(want.y, 4);
      }
    });
    it(`north indicator sits toward tile -y at yaw ${yaw.toFixed(2)}`, () => {
      const north = snapshotPx({ x: follow.x, y: follow.y - 10 }, follow, yaw);
      const n = minimapNorthPx(R, yaw, 10);
      // same direction from the centre as the snapshot's north, and on the rim (inset 10)
      const a = Math.atan2(north.y - R, north.x - R);
      const b = Math.atan2(n.y - R, n.x - R);
      expect(Math.cos(a - b)).toBeCloseTo(1, 4);
      expect(Math.hypot(n.x - R, n.y - R)).toBeCloseTo(R - 10, 5);
    });
  }
});
