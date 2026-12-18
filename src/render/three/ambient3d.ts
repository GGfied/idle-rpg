import { MeshDepthMaterial, RGBADepthPacking, type IUniform } from 'three';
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

/** Longest single step ambient time takes (a stalled frame must not jump the waves). */
export const AMBIENT_MAX_DT = 0.25;

/** Once per frame. */
export function tickAmbient(dt: number, level: AmbientLevel): void {
  const a = AMBIENT_AMP[level];
  AMBIENT.uAmp.value = a;
  AMBIENT.uTime.value += dt * a;
}

export type AmbientKind = 'water' | 'land' | 'objects';

const SHORE_PARS = 'varying float vShore;\n';
export const AMBIENT_VERT_PARS = `uniform float uTime;
uniform float uAmp;
varying vec2 vAWorld;
`;
export const AMBIENT_FRAG_PARS = AMBIENT_VERT_PARS;

/** Declarations per kind: water also carries the per-vertex shore depth (aShore) for the foam band. */
export function ambientVertPars(kind: AmbientKind): string {
  return AMBIENT_VERT_PARS + (kind === 'water' ? `attribute float aShore;\n${SHORE_PARS}` : '');
}
export function ambientFragPars(kind: AmbientKind): string {
  return AMBIENT_FRAG_PARS + (kind === 'water' ? SHORE_PARS : '');
}

/** Vertex code appended after begin_vertex. */
export function ambientVertex(kind: AmbientKind, leafCell: number): string {
  if (kind === 'water')
    return `vAWorld = position.xz;
vShore = aShore;
transformed.y += sin(uTime * 1.3 + position.x * 0.9 + position.z * 0.7) * 0.04 * uAmp
  + sin(uTime * 0.8 - position.x * 0.5 + position.z * 1.1) * 0.026 * uAmp;`;
  if (kind === 'land') return 'vAWorld = position.xz;';
  // Canopy sway for instanced trees: leaf cell only, weighted by height, phase from the instance position.
  return `#ifdef USE_INSTANCING
if (abs(aCell - ${leafCell.toFixed(1)}) < 0.5) {
  float aPh = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 1.3;
  float aW = clamp((position.y - 0.9) * 0.45, 0.0, 1.0);
  float aS = sin(uTime * 1.5 + aPh) + 0.5 * sin(uTime * 2.7 + aPh * 1.9);
  transformed.x += aS * 0.13 * aW * uAmp;
  transformed.z += cos(uTime * 1.2 + aPh) * 0.09 * aW * uAmp;
}
#endif`;
}

/** Fragment code run after the atlas texel (aTexel) is known; may re-sample with a scrolled uv. */
export function ambientFragment(kind: AmbientKind, grassCell: number): string {
  if (kind === 'water')
    return `{
  vec2 aS = vec2(uTime * 0.09, uTime * 0.055);
  vec3 aT2 = atlasTexel(map, vACell, vAUv * 1.37 + vec2(0.5) - aS.yx * 1.3, dFdx(vAUv) * 1.37, dFdy(vAUv) * 1.37);
  vec3 aT1 = atlasTexel(map, vACell, vAUv + aS, dFdx(vAUv), dFdy(vAUv));
  aTexel = 0.5 * (aT1 + aT2);
  float aGl = sin(uTime * 1.7 + vAWorld.x * 3.1 + vAWorld.y * 2.3) * sin(uTime * 1.1 - vAWorld.x * 1.7 + vAWorld.y * 2.9);
  aTexel *= 1.0 + 0.2 * uAmp * aGl;
}`;
  if (kind === 'land')
    return `{
  float aG = 1.0 - step(0.5, abs(vACell - ${grassCell.toFixed(1)}));
  float aGust = sin(dot(vAWorld, vec2(0.55, 0.35)) * 1.3 - uTime * 1.5) * 0.6 + sin(dot(vAWorld, vec2(-0.3, 0.8)) * 2.1 - uTime * 1.9) * 0.4;
  aTexel *= 1.0 + aG * 0.17 * uAmp * aGust;
}`;
  return '';
}

/**
 * Fragment code run after the texel is applied to diffuseColor: shoreline foam. A band at depth 0..~0.2 below the
 * water surface whose width pulses with uTime, broken up by drifting lace; shallows are a little clearer.
 */
export function ambientFragmentPost(kind: AmbientKind): string {
  if (kind !== 'water') return '';
  return `float aD = max(vShore, 0.0);
float aPulse = 0.5 + 0.5 * sin(uTime * 1.3 + vAWorld.x * 0.8 + vAWorld.y * 0.6);
float aBand = 0.1 + 0.16 * aPulse * uAmp + 0.06 * (1.0 - uAmp);
float aLace = 0.55 + 0.45 * sin(vAWorld.x * 6.0 + uTime * 0.9) * sin(vAWorld.y * 5.0 - uTime * 0.7);
float aFoam = pow(1.0 - smoothstep(0.0, aBand, aD), 0.7) * aLace;
diffuseColor.a = mix(diffuseColor.a * (0.7 + 0.3 * smoothstep(0.0, 0.25, aD)), 1.0, aFoam * 0.9);`;
}

/** After lighting (so foam stays bright under dim sun): blend the foam colour into the lit result. */
export function ambientFragmentLit(kind: AmbientKind): string {
  if (kind !== 'water') return '';
  return 'outgoingLight = mix(outgoingLight, vec3(0.8, 0.88, 0.86), aFoam * 0.5);';
}

/** Depth/shadow pass patch: the SAME canopy sway as the lit pass, so tree shadows move with the leaves. */
export function createSwayDepthMaterial(leafCell: number): THREE.MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.customProgramCacheKey = () => 'ambient_depth_sway';
  m.onBeforeCompile = (shader) => {
    shareAmbientUniforms(shader);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aCell;\nuniform float uTime;\nuniform float uAmp;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' + ambientVertex('objects', leafCell),
      );
  };
  return m;
}

/** Link a compiled shader's uniforms to the shared objects (same object = one update drives all materials). */
export function shareAmbientUniforms(shader: { uniforms: Record<string, IUniform> }): void {
  shader.uniforms.uTime = AMBIENT.uTime;
  shader.uniforms.uAmp = AMBIENT.uAmp;
}
