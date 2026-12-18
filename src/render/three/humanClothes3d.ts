import {
  blend,
  radiusAt,
  single,
  smooth,
  type AoFn,
  type Builder,
  type Key,
  type RegionFn,
  type WeightFn,
} from './humanMesh3d';
import type { BodyOptions } from './humanBody3d';
import { ARM_X, LEG_X, LEG_PROFILE, TORSO, TORSO_KEYS, legChain } from './humanBody3d';
import { boneIndex } from './humanSkeleton3d';

/** Clothing layers on the shared body: tunic/coat skirt with hem, belt + buckle, collar, lapels, vest, scarf, apron + straps, boots. */

const HIPS = boneIndex('hips');
const UL = boneIndex('upperLegL');
const UR = boneIndex('upperLegR');

/** Skirt/coat tails follow the hips, blending into the thigh of the nearest leg so they swing with the stride. */
export const skirtW =
  (hem: number): WeightFn =>
  (y, x) => {
    const a = 0.8 * smooth(0.98, hem, y);
    const r = smooth(-0.07, 0.07, x);
    return { idx: [HIPS, UL, UR], w: [1 - a, a * (1 - r), a * r] };
  };

const TUNIC_HEM = 0.72;
const COAT_HEM = 0.52;
const SKIRT_DESC: Record<BodyOptions['outfit'], Key[]> = {
  tunic: [
    [1.045, 0.156, 0.102],
    [0.98, 0.18, 0.122],
    [0.9, 0.195, 0.134],
    [0.8, 0.205, 0.142],
    [0.735, 0.21, 0.147],
    [TUNIC_HEM, 0.206, 0.144],
  ],
  coat: [
    [1.045, 0.156, 0.102],
    [0.98, 0.18, 0.122],
    [0.88, 0.2, 0.138],
    [0.74, 0.225, 0.155],
    [0.6, 0.24, 0.168],
    [0.535, 0.245, 0.172],
    [COAT_HEM, 0.242, 0.17],
  ],
};
const SKIRT = {
  tunic: [...SKIRT_DESC.tunic].reverse(),
  coat: [...SKIRT_DESC.coat].reverse(),
} as Record<BodyOptions['outfit'], Key[]>;
const torsoR = (y: number, d = 0): [number, number] => {
  const [rx, rz] = radiusAt(TORSO_KEYS, y);
  return [rx + d, rz + d];
};
const ringsAt = (ys: number[], r: (y: number) => [number, number], cz = 0): number[][] =>
  ys.map((y) => [y, ...r(y), 0, cz]);

const bodyAo: AoFn = (y) => 0.82 + 0.18 * smooth(0.4, 0.9, y) * smooth(1.2, 1.05, y);

export function buildClothing(b: Builder, o: BodyOptions): void {
  const hem = o.outfit === 'coat' ? COAT_HEM : TUNIC_HEM;
  const skirt = SKIRT[o.outfit];
  const sw = skirtW(hem);
  // Skirt with a contrasting hem band.
  const skirtRegion: RegionFn = (y) =>
    y < hem + 0.045
      ? blend('top', 'hem', smooth(hem + 0.045, hem + 0.015, y))
      : blend('top', 'top');
  const sAo: AoFn = (y) => (y > 0.95 ? 0.84 : 0.9 + 0.1 * smooth(hem, 0.95, y));
  b.tube(
    ringsAt(
      [1.045, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5].filter(
        (y) => y >= hem && y <= 1.045,
      ),
      (y) => radiusAt(skirt, y),
    ).concat([[hem - 0.01, ...radiusAt(skirt, hem).map((v) => v - 0.012), 0, 0] as number[]]),
    16,
    sw,
    skirtRegion,
    sAo,
  );
  // Belt + buckle.
  const bo = o.vest ? 0.017 : 0.01;
  b.tube(
    ringsAt([0.972, 0.985, 1.03, 1.043], (y) => {
      const [rx, rz] = torsoR(Math.max(y, 0.98), bo);
      return y < 0.98 || y > 1.04 ? [rx - 0.004, rz - 0.004] : [rx, rz];
    }),
    16,
    TORSO,
    () => blend('belt', 'belt'),
    () => 0.9,
  );
  const [brx, brz] = torsoR(1.008, bo);
  void brx;
  b.ell([0, 1.008, brz + 0.002], [0.026, 0.022, 0.009], [0, 0, 0], TORSO, 'metal');
  // Collar.
  if (o.outfit === 'coat') {
    b.tube(
      [
        [1.43, ...torsoR(1.43, 0.008)],
        [1.47, 0.095, 0.078],
        [1.5, 0.072, 0.068],
        [1.545, 0.067, 0.065],
        [1.552, 0.062, 0.06],
      ],
      16,
      TORSO,
      (y) => (y > 1.5 ? blend('top', 'trim', smooth(1.5, 1.54, y)) : blend('top', 'top')),
      (y) => (y > 1.5 ? 1 : 0.9),
    );
    for (const s of [-1, 1]) {
      b.tube(
        ringsAt([1.18, 1.24, 1.3, 1.36, 1.42, 1.455], (y) => torsoR(y, 0.01)),
        4,
        TORSO,
        () => blend('trim', 'trim'),
        () => 1.05,
        s > 0 ? [0.13, 0.7] : [-0.7, -0.13],
      );
    }
    for (const y of [1.2, 1.1]) {
      const [, rz] = torsoR(y, 0.016);
      b.ell([0.05, y, rz - 0.002], [0.011, 0.011, 0.006], [0, 0, 0], TORSO, 'metal');
    }
  } else {
    b.tube(
      ringsAt([1.43, 1.455, 1.482], (y) => torsoR(y, 0.007)).map((r, i) =>
        i === 2 ? [r[0]!, 0.1, 0.078, 0, 0] : r,
      ),
      16,
      TORSO,
      () => blend('trim', 'trim'),
      () => 0.95,
    );
  }
  if (o.vest) {
    b.tube(
      ringsAt([0.95, 1.0, 1.1, 1.24, 1.34, 1.405], (y) => torsoR(Math.max(y, 0.96), 0.008)),
      16,
      TORSO,
      () => blend('vest', 'vest'),
      (y) => (y > 1.38 ? 1.05 : 0.95),
    );
  }
  if (o.scarf) {
    b.tube(
      [
        [1.485, 0.07, 0.068],
        [1.51, 0.073, 0.072],
        [1.54, 0.067, 0.066],
        [1.55, 0.06, 0.06],
      ],
      12,
      TORSO,
      () => blend('scarf', 'scarf'),
      (y) => (y < 1.5 ? 0.85 : 1),
    );
    b.ell([0.04, 1.43, 0.095], [0.03, 0.085, 0.013], [0.1, 0, 0.12], TORSO, 'scarf');
  }
  if (o.apron) buildApron(b, o, skirt, hem);
  buildBoots(b);
  void bodyAo;
}

function buildApron(b: Builder, o: BodyOptions, skirt: Key[], hem: number): void {
  const bottom = o.outfit === 'coat' ? 0.58 : 0.64;
  const profile = (y: number): [number, number] =>
    y >= 1.045 ? torsoR(y, 0.014) : (radiusAt(skirt, y).map((v) => v + 0.014) as [number, number]);
  const ys = [1.37, 1.3, 1.2, 1.1, 1.04, 0.97, 0.88, 0.78, 0.7, bottom].filter(
    (y) => y >= Math.max(bottom, hem),
  );
  const wf: WeightFn = (y, x) => (y >= 0.99 ? TORSO(y, x) : skirtW(hem)(y, x));
  b.tube(
    ringsAt(ys, profile),
    6,
    wf,
    () => blend('apron', 'apron'),
    (y) => (y > 1.0 && y < 1.1 ? 0.88 : 1),
    [-0.78, 0.78],
  );
  for (const s of [-1, 1])
    b.strap(
      [
        [s * 0.088, 1.37, 0.112],
        [s * 0.084, 1.435, 0.088],
        [s * 0.078, 1.48, 0.04],
        [s * 0.077, 1.488, -0.02],
        [s * 0.082, 1.44, -0.082],
        [s * 0.088, 1.37, -0.108],
      ],
      0.014,
      TORSO,
      'apron',
    );
}

/** Boots: calf cuff over the trouser leg, upper, toe cap, heel and a darker sole. */
function buildBoots(b: Builder): void {
  for (const [s, x] of [
    ['L', -1],
    ['R', 1],
  ] as const) {
    const lw = legChain(s);
    const foot = single(`foot${s}`);
    const cx = x * LEG_X;
    const ys = [0.07, 0.12, 0.2, 0.27, 0.3, 0.33, 0.34];
    b.tube(
      ys.map((y) => {
        const [rx, rz] = radiusAt(LEG_PROFILE, y);
        const d = y >= 0.3 && y < 0.335 ? 0.018 : y >= 0.335 ? 0.006 : 0.008;
        return [y, rx + d, rz + d, cx, -0.01 * smooth(0.1, 0.34, y)];
      }),
      12,
      lw,
      () => blend('boots', 'boots'),
      (y) => (y > 0.29 ? 1 : 0.9),
    );
    const fAo: AoFn = (y) => 0.72 + 0.28 * smooth(0.005, 0.07, y);
    b.ell([cx, 0.021, 0.04], [0.05, 0.021, 0.128], [0, 0, 0], foot, 'sole', fAo, [10, 6]);
    b.ell([cx, 0.052, 0.032], [0.048, 0.044, 0.105], [0, 0, 0], foot, 'boots', fAo, [10, 7]);
    b.ell([cx, 0.042, 0.115], [0.039, 0.034, 0.05], [0, 0, 0], foot, 'boots', fAo);
    b.ell([cx, 0.034, -0.048], [0.043, 0.035, 0.04], [0, 0, 0], foot, 'sole', fAo);
  }
  void ARM_X;
}
