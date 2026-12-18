import type { Rig } from './figure3d';
import { buildBoar, buildChicken, buildCow, buildRat, buildWolf } from './creatureAnimals3d';
import { buildBat, buildSpider } from './creatureCritters3d';
import { buildBandit, buildGoblin, buildSkeleton } from './creatureHumanoids3d';

/** One distinct, textured model per monster modelKey (data table: new monsters add a line). */
export const CREATURES: Readonly<Record<string, () => Rig>> = {
  chicken: buildChicken,
  rat: buildRat,
  cow: buildCow,
  goblin: buildGoblin,
  giant_spider: buildSpider,
  hill_boar: buildBoar,
  cave_bat: buildBat,
  wolf: buildWolf,
  bandit: buildBandit,
  skeleton: buildSkeleton,
};
export { signature } from './creatureGeo3d';
