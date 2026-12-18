import type * as THREE from 'three';

/** Motion level shared with the rest of the 3D world ('reduced' halves amplitude and speed, 'off' freezes). */
export type AmbientLevel = 'on' | 'reduced' | 'off';

/**
 * The ONE pair of uniforms every ambient-animated material shares (water ripple scroll + bob, grass wind shimmer,
 * canopy sway). Updated once per frame by tickAmbient; shaders read them, so no per-object CPU work.
 */
export const AMBIENT = {
  /** Seconds of ambient time; advances at 1x (on) or 0.5x (reduced) and stops when off. */
  uTime: { value: 0 },
  /** Displacement/brightness amplitude: 1 on, 0.5 reduced, 0 off. */
  uAmp: { value: 1 },
};

export const AMBIENT_AMP: Readonly<Record<AmbientLevel, number>> = { on: 1, reduced: 0.5, off: 0 };

/** Once per frame. */
export function tickAmbient(dt: number, level: AmbientLevel): void {
  const a = AMBIENT_AMP[level];
  AMBIENT.uAmp.value = a;
  AMBIENT.uTime.value += dt * a;
}

export type AmbientKind = 'water' | 'land' | 'objects';

export const AMBIENT_VERT_PARS = `uniform float uTime;
uniform float uAmp;
varying vec2 vAWorld;
`;
export const AMBIENT_FRAG_PARS = `uniform float uTime;
uniform float uAmp;
varying vec2 vAWorld;
`;

/** Vertex code appended after begin_vertex. */
export function ambientVertex(kind: AmbientKind, leafCell: number): string {
  if (kind === 'water')
    return `vAWorld = position.xz;
transformed.y += sin(uTime * 1.3 + position.x * 0.9 + position.z * 0.7) * 0.022 * uAmp
  + sin(uTime * 0.8 - position.x * 0.5 + position.z * 1.1) * 0.014 * uAmp;`;
  if (kind === 'land') return 'vAWorld = position.xz;';
  // Canopy sway for instanced trees: leaf cell only, weighted by height, phase from the instance position.
  return `#ifdef USE_INSTANCING
if (abs(aCell - ${leafCell.toFixed(1)}) < 0.5) {
  float aPh = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 1.3;
  float aW = clamp((position.y - 0.9) * 0.45, 0.0, 1.0);
  float aS = sin(uTime * 1.5 + aPh) + 0.5 * sin(uTime * 2.7 + aPh * 1.9);
  transformed.x += aS * 0.07 * aW * uAmp;
  transformed.z += cos(uTime * 1.2 + aPh) * 0.05 * aW * uAmp;
}
#endif`;
}

/** Fragment code run after the atlas texel (aTexel) is known; may re-sample with a scrolled uv. */
export function ambientFragment(kind: AmbientKind, grassCell: number): string {
  if (kind === 'water')
    return `{
  vec2 aS = vec2(uTime * 0.05, uTime * 0.03);
  vec3 aT2 = atlasTexel(map, vACell, vAUv * 1.37 + vec2(0.5) - aS.yx * 1.3, dFdx(vAUv) * 1.37, dFdy(vAUv) * 1.37);
  vec3 aT1 = atlasTexel(map, vACell, vAUv + aS, dFdx(vAUv), dFdy(vAUv));
  aTexel = 0.5 * (aT1 + aT2);
  float aGl = sin(uTime * 1.7 + vAWorld.x * 3.1 + vAWorld.y * 2.3) * sin(uTime * 1.1 - vAWorld.x * 1.7 + vAWorld.y * 2.9);
  aTexel *= 1.0 + 0.10 * uAmp * aGl;
}`;
  if (kind === 'land')
    return `{
  float aG = 1.0 - step(0.5, abs(vACell - ${grassCell.toFixed(1)}));
  float aGust = sin(dot(vAWorld, vec2(0.55, 0.35)) * 1.3 - uTime * 1.1) * 0.6 + sin(dot(vAWorld, vec2(-0.3, 0.8)) * 2.1 - uTime * 1.9) * 0.4;
  aTexel *= 1.0 + aG * 0.07 * uAmp * aGust;
}`;
  return '';
}

/** Link a compiled shader's uniforms to the shared objects (same object = one update drives all materials). */
export function shareAmbientUniforms(shader: { uniforms: Record<string, THREE.IUniform> }): void {
  shader.uniforms.uTime = AMBIENT.uTime;
  shader.uniforms.uAmp = AMBIENT.uAmp;
}
