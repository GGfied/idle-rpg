import type {
  CombatProfile,
  DropTable,
  DropValue,
  GameEvent,
  Point,
  TickContext,
} from '@core/contracts';

/** 3D body plan; `modelKey` (usually the def id) picks the exact model, the plan is the fallback. */
export type BodyPlan = 'humanoid' | 'quadruped' | 'blob' | 'bird' | 'insect' | 'flyer';

export interface MonsterDef {
  readonly id: string;
  readonly name: string;
  readonly examine: string;
  readonly combatLevel: number;
  /** Tiles per side. */
  readonly size: number;
  readonly bodyPlan: BodyPlan;
  /** Keyword the render layer matches (rat, wolf, goblin, ...). */
  readonly modelKey: string;
  /** Inline combat stats (the CombatProfile shape lives in core/contracts). */
  readonly profile: CombatProfile;
  readonly aggressive: boolean;
  /** Chebyshev tiles at which an aggressive monster notices the player. */
  readonly aggroRadius: number;
  /** Idle wandering stays within this many tiles of home (0 = stands still). */
  readonly wanderRadius: number;
  /** Chasing or fighting beyond this distance from home makes it give up and return. */
  readonly leashRadius: number;
  /** Flees when HP <= this percent of max in combat (0 = never). */
  readonly fleeHpPercent: number;
  readonly respawnTicks: number;
  /** Rolled once on death (weighted). */
  readonly dropTable: DropTable;
  /** Dropped every time (bones etc.). */
  readonly alwaysDrops: readonly DropValue[];
}

/** Spawn table row: `count` of `monsterId` live in map's spawn zone `zoneId`. */
export interface SpawnEntry {
  readonly zoneId: string;
  readonly monsterId: string;
  readonly count: number;
}

export type MonsterMode = 'idle' | 'wander' | 'aggro' | 'combat' | 'flee' | 'returning' | 'dead';

export interface MonsterInstance {
  /** Stable slot id `${zoneId}/${monsterId}/${index}`. */
  readonly id: string;
  readonly defId: string;
  readonly zoneId: string;
  readonly pos: Point;
  readonly home: Point;
  readonly hp: number;
  readonly mode: MonsterMode;
  /** Wander destination while mode is 'wander'. */
  readonly dest: Point | null;
  /** Tick at which a fleeing monster gives up. */
  readonly fleeUntil: number | null;
  /** Dead only: tick it respawns; null = death not yet announced (monsterDied pending). */
  readonly respawnAt: number | null;
}

export interface MonstersState {
  readonly instances: Readonly<Record<string, MonsterInstance>>;
  /** Slots loaded from a save as dead: ticks left until respawn (consumed on first spawn pass). */
  readonly pendingDead: Readonly<Record<string, number>>;
}

export interface PlayerInfo {
  readonly pos: Point;
  /** Player combat level (aggro threshold). */
  readonly level: number;
  /** False while the player is dead: monsters stand down. */
  readonly alive?: boolean;
}

/** Supplied by the app each tick (map/movement/combat are never imported). */
export interface MonstersContext extends TickContext {
  /** Walkable tiles of a spawn zone; empty while its chunks are not loaded (nothing spawns). */
  zoneTiles(zoneId: string): readonly Point[];
  /** One step of a path from `from` toward `to`; null if blocked. */
  step(from: Point, to: Point): Point | null;
  player: PlayerInfo | null;
  /** Extra tiles monsters may not enter (NPC positions). The player tile and other monsters are implicit. */
  blocked?: readonly Point[];
  /** Monster ids currently fighting the player (from combat). */
  engaged?: ReadonlySet<string>;
  /** Override the spawn table (tests, other areas). */
  spawns?: readonly SpawnEntry[];
}

export type MonsterEvent = GameEvent &
  (
    | { type: 'monsterSpawned'; id: string; defId: string; pos: Point }
    | { type: 'monsterMoved'; id: string; from: Point; to: Point }
    | { type: 'monsterAggroed'; id: string; defId: string; pos: Point }
    | {
        type: 'monsterDied';
        id: string;
        defId: string;
        pos: Point;
        dropTable: DropTable;
        alwaysDrops: readonly DropValue[];
      }
    | { type: 'monsterRespawned'; id: string; defId: string; pos: Point }
    | { type: 'monsterDisengaged'; id: string; reason: 'leash' | 'flee' }
  );

/** Persisted slice (key `monsters`): only which slots are dead and for how much longer. */
export interface MonstersSave {
  v: 1;
  dead: Record<string, number>;
}
