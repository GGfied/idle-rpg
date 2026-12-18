import * as THREE from 'three';
import {
  boneTex,
  chitinTex,
  clothTex,
  featherTex,
  furTex,
  hideTex,
  leatherTex,
  membraneTex,
  skinTex,
} from './creatureTex3d';
import { onSharedReset, clearDisposableMap } from './sharedResources3d';

type Maker = () => THREE.MeshStandardMaterial;
const std = (
  map: THREE.Texture | null,
  rough: number,
  extra: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({
    map,
    color: 0xffffff,
    roughness: rough,
    metalness: 0,
    ...extra,
  });
const flat = (color: number, rough = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const gloss = (color: number) => flat(color, 0.08, { metalness: 0.1 });
const metal = () => flat(0x9aa0a8, 0.35, { metalness: 0.85 });

/** Material recipes by `kind:slot` (data). Textured slots paint once per kind; every instance shares them. */
const RECIPES: Record<string, Maker> = {
  'chicken:body': () => std(featherTex(0xf2efe6, 0xc9c4b4), 0.9),
  'chicken:tail': () => std(featherTex(0xe6e0d0, 0x9a948a), 0.9, { side: THREE.DoubleSide }),
  'chicken:comb': () => flat(0xc4261e, 0.5),
  'chicken:beak': () => flat(0xe0a02c, 0.5),
  'chicken:leg': () => flat(0xd89a2a, 0.6),
  'rat:fur': () => std(furTex({ base: 0x6e5c4c, dark: 0x3e3228, belly: 0x9a8a78, strand: 0.7 }), 1),
  'rat:skin': () => flat(0xc89a90, 0.6),
  'cow:hide': () => std(hideTex(0xf0ece2, 0x1c1a1a), 0.85),
  'cow:pink': () => flat(0xd9998c, 0.6),
  'cow:horn': () => flat(0xe4dcc0, 0.45),
  'cow:hoof': () => flat(0x2a2420, 0.6),
  'goblin:skin': () => std(skinTex(0x6f9a3c, 0x3e6a28, 0.05), 0.75),
  'goblin:cloth': () => std(leatherTex(0x6a4a2a), 0.9, { side: THREE.DoubleSide }),
  'goblin:blade': () => flat(0x6a6a62, 0.5, { metalness: 0.6 }),
  'goblin:wood': () => std(leatherTex(0x5a3c22), 0.85),
  'giant_spider:chitin': () =>
    std(chitinTex(0x1c1618, 0x3a2c30, 0xc8221c), 0.22, { metalness: 0.15 }),
  'giant_spider:fang': () => flat(0xe8e0c8, 0.3),
  'giant_spider:eye': () => flat(0x200000, 0.05, { emissive: 0xc01810, emissiveIntensity: 0.9 }),
  'hill_boar:fur': () =>
    std(furTex({ base: 0x5e4630, dark: 0x2c2018, belly: 0x8a6c4c, strand: 0.9, stripe: 0.5 }), 1),
  'hill_boar:snout': () => flat(0xb08878, 0.55),
  'hill_boar:tusk': () => flat(0xe8e0c4, 0.4),
  'hill_boar:hoof': () => flat(0x241c16, 0.6),
  'cave_bat:fur': () =>
    std(furTex({ base: 0x3a3048, dark: 0x1c1626, belly: 0x5a4c66, strand: 0.8 }), 1),
  'cave_bat:wing': () => std(membraneTex(0x3a2e48, 0x6a5a7c), 0.8, { side: THREE.DoubleSide }),
  'cave_bat:bone': () => flat(0x2c2434, 0.6),
  'cave_bat:fang': () => flat(0xeeeadc, 0.3),
  'wolf:fur': () =>
    std(furTex({ base: 0x7c8490, dark: 0x3c4048, belly: 0xc4c8cc, strand: 1, stripe: 0.25 }), 1),
  'wolf:nose': () => flat(0x141414, 0.3),
  'wolf:fang': () => flat(0xf0ece0, 0.3),
  'bandit:skin': () => std(skinTex(0xc4906c, 0x9a6a4a, 0.0), 0.7),
  'bandit:cloth': () => std(clothTex(0x3c3a40), 0.9),
  'bandit:vest': () => std(leatherTex(0x5a3a22), 0.8),
  'bandit:rag': () => std(clothTex(0xa82a22, 28), 0.9, { side: THREE.DoubleSide }),
  'bandit:pants': () => std(clothTex(0x2a2826), 0.9),
  'bandit:boot': () => std(leatherTex(0x1e1610), 0.7),
  'bandit:steel': metal,
  'bandit:grip': () => std(leatherTex(0x2a1a10), 0.8),
  'skeleton:bone': () => std(boneTex(), 0.8),
  'skeleton:dark': () => flat(0x0c0a0a, 0.9),
  'skeleton:blade': () => flat(0x7a6a58, 0.55, { metalness: 0.5 }),
  'skeleton:eye': () => flat(0x100000, 0.5, { emissive: 0x802010, emissiveIntensity: 0.8 }),
  'any:eye': () => gloss(0x0a0808),
  'any:eyeY': () => gloss(0xd8c030),
  'any:eyeW': () => flat(0xeeeadc, 0.3),
  'any:mouth': () => flat(0x5a1c18, 0.6),
};

const cache = new Map<string, THREE.MeshStandardMaterial>();
onSharedReset(() => {
  for (const m of cache.values()) m.map?.dispose();
  clearDisposableMap(cache);
});
/** Shared material for a creature slot; built once. */
export function cm(kind: string, slot: string): THREE.MeshStandardMaterial {
  const key = `${kind}:${slot}`;
  let m = cache.get(key);
  if (!m) {
    const make = RECIPES[key];
    if (!make) throw new Error(`no creature material ${key}`);
    m = make();
    m.name = key;
    cache.set(key, m);
  }
  return m;
}
export const eyeMat = (y = false) => cm('any', y ? 'eyeY' : 'eye');
export const BOX_TINT = (c: number) => flat(c);
