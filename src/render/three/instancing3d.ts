import * as THREE from 'three';
import { hash01 } from './nodes3d';
import { createSwayDepthMaterial } from './ambient3d';
import { cellIndex } from './texture3d';
import { onSharedReset } from './sharedResources3d';

/** One depth material for every instanced batch: shadows sway exactly like the leaves (same AMBIENT uniforms). */
let swayDepth: THREE.MeshDepthMaterial | null = null;
onSharedReset(() => {
  swayDepth?.dispose();
  swayDepth = null;
});
export function treeDepthMaterial(): THREE.MeshDepthMaterial {
  return (swayDepth ??= createSwayDepthMaterial(cellIndex('object', 'leaf')));
}

interface Member {
  geo: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  tint: THREE.Color;
  visible: boolean;
}
interface Batch {
  mesh: THREE.InstancedMesh;
  members: Set<string>;
  ids: string[];
  dirty: boolean;
}

/** Per-id brightness and warmth jitter (multiplies the vertex colours) so identical trees/rocks differ. */
function tintOf(id: string): THREE.Color {
  const v = 0.82 + hash01(id, 7) * 0.3;
  const warm = (hash01(id, 8) - 0.5) * 0.12;
  return new THREE.Color(v * (1 + warm), v, v * (1 - warm));
}

/**
 * Same-geometry nodes drawn as one InstancedMesh per geometry. Members keep their id, matrix and
 * visibility; flush() repacks only the dirty batches (add, remove, state swap, distance cull).
 */
export class InstancePool {
  readonly group = new THREE.Group();
  private readonly members = new Map<string, Member>();
  private readonly batches = new Map<THREE.BufferGeometry, Batch>();
  private readonly byMesh = new Map<THREE.Object3D, Batch>();

  constructor(private readonly material: THREE.Material) {
    this.group.matrixAutoUpdate = false;
  }

  get size(): number {
    return this.members.size;
  }
  /** Instances currently drawn. */
  get drawn(): number {
    let n = 0;
    for (const b of this.batches.values()) n += b.mesh.count;
    return n;
  }
  get meshes(): THREE.InstancedMesh[] {
    return [...this.batches.values()].map((b) => b.mesh);
  }

  add(id: string, geo: THREE.BufferGeometry, matrix: THREE.Matrix4): void {
    if (this.members.has(id)) this.remove(id);
    this.members.set(id, { geo, matrix: matrix.clone(), tint: tintOf(id), visible: true });
    this.batch(geo).members.add(id);
    this.batch(geo).dirty = true;
  }

  setGeometry(id: string, geo: THREE.BufferGeometry): void {
    const m = this.members.get(id);
    if (!m || m.geo === geo) return;
    this.release(id, m);
    m.geo = geo;
    const b = this.batch(geo);
    b.members.add(id);
    b.dirty = true;
  }

  setVisible(id: string, visible: boolean): void {
    const m = this.members.get(id);
    if (!m || m.visible === visible) return;
    m.visible = visible;
    this.batch(m.geo).dirty = true;
  }

  remove(id: string): void {
    const m = this.members.get(id);
    if (!m) return;
    this.release(id, m);
    this.members.delete(id);
  }

  /** Node id for an instanced raycast hit, or null. */
  idAt(object: THREE.Object3D, instanceId: number | undefined): string | null {
    const b = this.byMesh.get(object);
    if (!b || instanceId === undefined) return null;
    return b.ids[instanceId] ?? null;
  }

  flush(): void {
    for (const b of this.batches.values()) {
      if (!b.dirty) continue;
      b.dirty = false;
      b.ids.length = 0;
      for (const id of b.members) if (this.members.get(id)!.visible) b.ids.push(id);
      if (b.ids.length > b.mesh.instanceMatrix.count) this.grow(b, b.ids.length);
      const arr = b.mesh.instanceMatrix.array as Float32Array;
      for (let i = 0; i < b.ids.length; i++) {
        const mem = this.members.get(b.ids[i]!)!;
        mem.matrix.toArray(arr, i * 16);
        b.mesh.setColorAt(i, mem.tint);
      }
      if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
      b.mesh.count = b.ids.length;
      b.mesh.visible = b.ids.length > 0;
      b.mesh.instanceMatrix.needsUpdate = true;
      b.mesh.boundingSphere = null;
    }
  }

  /** Free GPU buffers (geometries and the shared material are disposed by the world). */
  dispose(): void {
    for (const b of this.batches.values()) b.mesh.dispose();
    this.batches.clear();
    this.byMesh.clear();
    this.members.clear();
    this.group.clear();
  }

  private release(id: string, m: Member): void {
    const b = this.batches.get(m.geo);
    if (b) {
      b.members.delete(id);
      b.dirty = true;
    }
  }

  private batch(geo: THREE.BufferGeometry): Batch {
    let b = this.batches.get(geo);
    if (!b) {
      b = { mesh: this.makeMesh(geo, 16), members: new Set(), ids: [], dirty: true };
      this.batches.set(geo, b);
      this.byMesh.set(b.mesh, b);
      this.group.add(b.mesh);
    }
    return b;
  }

  private makeMesh(geo: THREE.BufferGeometry, cap: number): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(geo, this.material, cap);
    m.count = 0;
    m.matrixAutoUpdate = false;
    m.castShadow = true;
    m.customDepthMaterial = treeDepthMaterial();
    return m;
  }

  private grow(b: Batch, need: number): void {
    const old = b.mesh;
    const next = this.makeMesh(old.geometry, Math.max(need, old.instanceMatrix.count * 2));
    this.group.remove(old);
    this.byMesh.delete(old);
    old.dispose();
    b.mesh = next;
    this.byMesh.set(next, b);
    this.group.add(next);
  }
}

/** Freeze a subtree whose transforms never change again: bake matrices once, stop per-frame updates. */
export function freezeStatic(root: THREE.Object3D, deep = true): void {
  const one = (o: THREE.Object3D) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  };
  if (deep) root.traverse(one);
  else one(root);
}
