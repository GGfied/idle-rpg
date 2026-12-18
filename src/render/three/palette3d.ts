import * as THREE from 'three';
import type { TilePalette } from '@render/palette';

/**
 * Natural 3D palette. The shared 2D palette stays toy-bright (the 2D look is approved); 3D grounds use these
 * olive/sage, warm-brown, deep-teal values instead. Saturation stays under MAX_SAT (tested).
 */
export const PALETTE_3D: TilePalette = {
  grass: { base: 0x72884c, variation: 16 },
  flowers: { base: 0x7a8c50, variation: 18 },
  path: { base: 0xa08863, variation: 12 },
  water: { base: 0x346c72, variation: 8 },
  sand: { base: 0xc2b185, variation: 8 },
  wall: { base: 0x65656a, variation: 10 },
  floor: { base: 0x8a6a42, variation: 8 },
  bridge: { base: 0x6e5030, variation: 8 },
};
/** Upper bound on HSL saturation for any terrain colour. */
export const MAX_SAT = 0.4;

export const WATER_OPACITY_3D = 0.72;
const hsl = { h: 0, s: 0, l: 0 };
/**
 * Pull a toy-bright colour toward a natural value: less saturation, a little darker, never lighter.
 * Applied to every merged prop/tree/rock/building vertex colour.
 */
export function natural(hex: number, sat = 0.74, light = 0.9): number {
  const c = new THREE.Color(hex);
  c.getHSL(hsl, THREE.SRGBColorSpace);
  hsl.s *= sat;
  hsl.l *= light;
  return c.setHSL(hsl.h, hsl.s, hsl.l, THREE.SRGBColorSpace).getHex();
}

/** HSL saturation (0..1) of a 0xRRGGBB colour. */
export function saturationOf(hex: number): number {
  new THREE.Color(hex).getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.s;
}

/** Sky/haze colours: fog matches the horizon so distant ground melts into the sky. */
export const SKY_HORIZON = 0xb9c6c6;
export const SKY_ZENITH = 0x5f86ad;
