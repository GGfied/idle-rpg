import type { TileSource } from '@render/index';
import { WORLD_DEF } from '@features/world';

/** The whole world as a TileSource: the one place the terrain lookup is shaped for renderers. */
export const WORLD_TILE_SOURCE: TileSource = {
  width: WORLD_DEF.widthTiles,
  height: WORLD_DEF.heightTiles,
  kindAt: (x, y) => WORLD_DEF.terrainAt(x, y),
};
