import type { CombatProfile, DropTable, DropValue } from '@core/contracts';
import type { BodyPlan, MonsterDef, SpawnEntry } from './types';

const item = (itemId: string, quantity: number | readonly [number, number] = 1): DropValue => ({
  itemId,
  quantity,
});
const coins = (min: number, max: number): DropValue => ({ coins: [min, max] });
const NOTHING: DropValue = { nothing: true };
const table = (...rows: [number, DropValue][]): DropTable =>
  rows.map(([weight, value]) => ({ weight, value }));

/**
 * Rare gear drops. Each entry is `[denominator, itemId]`: a 1/denominator chance per kill (exact, taken out of the
 * weighted roll; base rows are scaled to the remainder). Rate table (per kill):
 *   goblin   bronze_dagger 1/40, bronze_sword 1/40, bronze_helm 1/40
 *   bandit   iron_sword 1/50, iron_mace 1/50, iron_helm 1/50
 *   skeleton iron_platelegs 1/60, iron_kiteshield 1/60, steel_sword 1/200, steel_helm 1/200
 *   wolf, hill_boar: leather_hood/body/chaps/gloves/boots 1/30 each
 *   chicken, cow, rat, giant_spider, cave_bat: none
 */
const SCALE = 1_000_000;
const withGear = (base: DropTable, gear: readonly (readonly [number, string])[]): DropTable => {
  const gearP = gear.reduce((sum, [d]) => sum + 1 / d, 0);
  const baseTotal = base.reduce((sum, r) => sum + r.weight, 0);
  const scale = (SCALE * (1 - gearP)) / baseTotal;
  return [
    ...base.map((r) => ({ ...r, weight: r.weight * scale })),
    ...gear.map(([d, id]) => ({ weight: SCALE / d, value: item(id) })),
  ];
};
const LEATHER = ['hood', 'body', 'chaps', 'gloves', 'boots'].map(
  (p) => [30, `leather_${p}`] as const,
);

/** Stats: attack/strength/defence/hp, speed in ticks, optional gear-like bonuses. */
function profile(
  atk: number,
  str: number,
  def: number,
  hp: number,
  speed: number,
  bonus: { attack?: number; defence?: number; meleeStrength?: number } = {},
): CombatProfile {
  return {
    levels: { attack: atk, strength: str, defence: def, hitpoints: hp },
    bonuses: {
      attack: bonus.attack ?? 0,
      defence: bonus.defence ?? 0,
      meleeStrength: bonus.meleeStrength ?? 0,
    },
    attackSpeedTicks: speed,
    maxHp: hp,
  };
}

interface Base {
  id: string;
  name: string;
  examine: string;
  combatLevel: number;
  bodyPlan: BodyPlan;
  profile: CombatProfile;
  respawnTicks: number;
  dropTable: DropTable;
  alwaysDrops: readonly DropValue[];
  size?: number;
  aggroRadius?: number; // > 0 means aggressive
  wanderRadius?: number;
  leashRadius?: number;
  fleeHpPercent?: number;
}

const monster = (b: Base): MonsterDef => ({
  id: b.id,
  name: b.name,
  examine: b.examine,
  combatLevel: b.combatLevel,
  size: b.size ?? 1,
  bodyPlan: b.bodyPlan,
  modelKey: b.id,
  profile: b.profile,
  aggressive: (b.aggroRadius ?? 0) > 0,
  aggroRadius: b.aggroRadius ?? 0,
  wanderRadius: b.wanderRadius ?? 4,
  leashRadius: b.leashRadius ?? 10,
  fleeHpPercent: b.fleeHpPercent ?? 0,
  respawnTicks: b.respawnTicks,
  dropTable: b.dropTable,
  alwaysDrops: b.alwaysDrops,
});

const bones = [item('bones')];

export const MONSTERS: readonly MonsterDef[] = [
  monster({
    id: 'chicken',
    name: 'Chicken',
    examine: 'Not the brightest bird.',
    combatLevel: 1,
    bodyPlan: 'bird',
    profile: profile(1, 1, 1, 3, 4),
    respawnTicks: 25,
    wanderRadius: 5,
    leashRadius: 8,
    alwaysDrops: bones,
    dropTable: table([50, item('feather', [5, 15])], [30, item('raw_chicken')], [20, NOTHING]),
  }),
  monster({
    id: 'rat',
    name: 'Giant rat',
    examine: 'Overgrown and hungry.',
    combatLevel: 2,
    bodyPlan: 'quadruped',
    profile: profile(2, 2, 1, 5, 4),
    respawnTicks: 25,
    alwaysDrops: bones,
    dropTable: table([40, item('rat_tail')], [60, NOTHING]),
  }),
  monster({
    id: 'cow',
    name: 'Cow',
    examine: 'Converts grass into beef.',
    combatLevel: 2,
    bodyPlan: 'quadruped',
    size: 2,
    profile: profile(1, 1, 1, 8, 5),
    respawnTicks: 30,
    wanderRadius: 6,
    leashRadius: 10,
    alwaysDrops: bones,
    dropTable: table([60, item('cowhide')], [40, item('raw_beef')]),
  }),
  monster({
    id: 'goblin',
    name: 'Goblin',
    examine: 'Green, grumpy and armed.',
    combatLevel: 5,
    bodyPlan: 'humanoid',
    profile: profile(5, 5, 4, 13, 4, { attack: 2, meleeStrength: 2 }),
    respawnTicks: 30,
    alwaysDrops: [...bones, coins(1, 15)],
    dropTable: withGear(table([20, item('goblin_charm')], [10, coins(20, 40)], [70, NOTHING]), [
      [40, 'bronze_dagger'],
      [40, 'bronze_sword'],
      [40, 'bronze_helm'],
    ]),
  }),
  monster({
    id: 'giant_spider',
    name: 'Giant spider',
    examine: 'Its legs twitch as you approach.',
    combatLevel: 8,
    bodyPlan: 'insect',
    profile: profile(8, 8, 6, 18, 4, { attack: 3 }),
    respawnTicks: 40,
    aggroRadius: 4,
    wanderRadius: 3,
    leashRadius: 8,
    alwaysDrops: bones,
    dropTable: table([40, item('spider_silk')], [60, NOTHING]),
  }),
  monster({
    id: 'cave_bat',
    name: 'Cave bat',
    examine: 'It hangs about in the dark.',
    combatLevel: 16,
    bodyPlan: 'flyer',
    profile: profile(14, 12, 12, 28, 3),
    respawnTicks: 40,
    aggroRadius: 4,
    wanderRadius: 6,
    leashRadius: 10,
    alwaysDrops: bones,
    dropTable: table([45, item('bat_wing')], [55, NOTHING]),
  }),
  monster({
    id: 'hill_boar',
    name: 'Hill boar',
    examine: 'Stubborn and tusked.',
    combatLevel: 15,
    bodyPlan: 'quadruped',
    size: 2,
    profile: profile(14, 15, 12, 30, 5, { meleeStrength: 4 }),
    respawnTicks: 40,
    alwaysDrops: [item('big_bones')],
    dropTable: withGear(
      table([40, item('boar_tusk')], [20, item('raw_beef')], [40, NOTHING]),
      LEATHER,
    ),
  }),
  monster({
    id: 'wolf',
    name: 'Wolf',
    examine: 'A grey hunter of the hills.',
    combatLevel: 20,
    bodyPlan: 'quadruped',
    profile: profile(20, 20, 18, 34, 4, { attack: 6, meleeStrength: 5 }),
    respawnTicks: 50,
    aggroRadius: 5,
    wanderRadius: 6,
    leashRadius: 12,
    alwaysDrops: [item('wolf_bones')],
    dropTable: withGear(table([35, item('wolf_pelt')], [65, NOTHING]), LEATHER),
  }),
  monster({
    id: 'bandit',
    name: 'Bandit',
    examine: 'He wants your coins.',
    combatLevel: 24,
    bodyPlan: 'humanoid',
    profile: profile(24, 24, 22, 40, 4, { attack: 10, defence: 8, meleeStrength: 8 }),
    respawnTicks: 60,
    aggroRadius: 4,
    wanderRadius: 3,
    leashRadius: 10,
    alwaysDrops: [...bones, coins(10, 40)],
    dropTable: withGear(table([25, item('bandit_bandana')], [20, coins(40, 120)], [55, NOTHING]), [
      [50, 'iron_sword'],
      [50, 'iron_mace'],
      [50, 'iron_helm'],
    ]),
  }),
  monster({
    id: 'skeleton',
    name: 'Skeleton',
    examine: 'Someone forgot to bury it.',
    combatLevel: 28,
    bodyPlan: 'humanoid',
    profile: profile(28, 28, 26, 48, 4, { attack: 12, defence: 10, meleeStrength: 10 }),
    respawnTicks: 50,
    aggroRadius: 5,
    wanderRadius: 4,
    leashRadius: 12,
    alwaysDrops: [item('bone_fragment', [1, 3]), coins(15, 50)],
    dropTable: withGear(table([30, item('bones')], [15, coins(50, 150)], [55, NOTHING]), [
      [60, 'iron_platelegs'],
      [60, 'iron_kiteshield'],
      [200, 'steel_sword'],
      [200, 'steel_helm'],
    ]),
  }),
];

/** Zone ids are owned by map; map must define a spawn zone for each id used here. */
export const SPAWNS: readonly SpawnEntry[] = [
  { zoneId: 'starter_field', monsterId: 'chicken', count: 4 },
  { zoneId: 'starter_field', monsterId: 'rat', count: 3 },
  { zoneId: 'starter_field', monsterId: 'cow', count: 3 },
  { zoneId: 'goblin_camp', monsterId: 'goblin', count: 5 },
  { zoneId: 'spider_cellar', monsterId: 'giant_spider', count: 3 },
  { zoneId: 'spider_cellar', monsterId: 'rat', count: 2 },
  { zoneId: 'wolf_hills', monsterId: 'wolf', count: 4 },
  { zoneId: 'wolf_hills', monsterId: 'hill_boar', count: 3 },
  { zoneId: 'old_grove', monsterId: 'hill_boar', count: 4 },
  { zoneId: 'bandit_camp', monsterId: 'bandit', count: 4 },
  { zoneId: 'skeleton_crypt', monsterId: 'skeleton', count: 4 },
  { zoneId: 'skeleton_crypt', monsterId: 'cave_bat', count: 2 },
];

export const MONSTER_BY_ID: ReadonlyMap<string, MonsterDef> = new Map(
  MONSTERS.map((m) => [m.id, m]),
);
