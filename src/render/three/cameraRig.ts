import * as THREE from 'three';
import type { Tile } from '@core/contracts';

export const MIN_PITCH = (30 * Math.PI) / 180;
export const MAX_PITCH = (70 * Math.PI) / 180;
export const MIN_DIST = 6;
export const MAX_DIST = 40;
export const DEFAULT_YAW = Math.PI / 4;
export const DEFAULT_PITCH = Math.PI / 4;
export const DEFAULT_DIST = 18;
/** A follow jump bigger than this many tiles snaps instead of lerping (teleport). */
export const SNAP_DISTANCE = 8;
const FOLLOW_RATE = 8;

export interface Bounds {
  width: number;
  height: number;
}

/** OSRS-like orbit camera: perspective, target follows the player, free yaw, clamped pitch/zoom. */
export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  yaw = DEFAULT_YAW;
  pitch = DEFAULT_PITCH;
  dist = DEFAULT_DIST;
  /** Smoothed orbit target on the ground plane (world units). */
  readonly target = new THREE.Vector3(0, 0, 0);
  private readonly goal = new THREE.Vector3(0, 0, 0);
  private readonly ray = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  constructor(aspect = 1) {
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 200);
    this.apply();
  }

  /** Follow tile coords (integer = tile index, fractional ok); tile centre is +0.5. */
  follow(x: number, y: number): void {
    this.goal.set(x + 0.5, 0, y + 0.5);
    if (this.goal.distanceTo(this.target) > SNAP_DISTANCE) this.target.copy(this.goal);
    this.apply();
  }

  rotate(dYaw: number): void {
    this.yaw = (this.yaw + dYaw) % (Math.PI * 2);
    this.apply();
  }

  tilt(dPitch: number): void {
    this.pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, this.pitch + dPitch));
    this.apply();
  }

  /** factor > 1 zooms in (closer). */
  zoomBy(factor: number): void {
    if (!(factor > 0) || !Number.isFinite(factor)) return;
    this.dist = Math.min(MAX_DIST, Math.max(MIN_DIST, this.dist / factor));
    this.apply();
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect > 0 ? aspect : 1;
    this.camera.updateProjectionMatrix();
  }

  /** Lerp the target toward the goal; frame-rate independent. */
  update(dtSec: number): void {
    const k = 1 - Math.exp(-FOLLOW_RATE * Math.max(0, dtSec));
    this.target.lerp(this.goal, k);
    this.apply();
  }

  private apply(): void {
    const c = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + this.dist * Math.sin(this.yaw) * c,
      this.target.y + this.dist * Math.sin(this.pitch),
      this.target.z + this.dist * Math.cos(this.yaw) * c,
    );
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld(true);
  }

  /** Tile under normalised device coords (-1..1, y up) on the y=0 plane, or null off-map. */
  pickNdc(nx: number, ny: number, bounds: Bounds): Tile | null {
    this.ndc.set(nx, ny);
    this.ray.setFromCamera(this.ndc, this.camera);
    const { origin, direction } = this.ray.ray;
    if (direction.y >= -1e-6) return null;
    const t = -origin.y / direction.y;
    const x = Math.floor(origin.x + direction.x * t);
    const y = Math.floor(origin.z + direction.z * t);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (x < 0 || y < 0 || x >= bounds.width || y >= bounds.height) return null;
    return { x, y };
  }
}
