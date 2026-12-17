/** Pure HUD helpers for coins and the opponent box (no game logic: formatting and lookup only). */
export interface TargetView {
  id: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
}

interface InstanceLike {
  defId: string;
  hp: number;
}
interface DefLike {
  name: string;
  combatLevel: number;
  profile: { maxHp: number };
}

/** Never-negative whole number with thousands separators ("1,234"). */
export function formatCoins(coins: number): string {
  const n = Number.isFinite(coins) ? Math.max(0, Math.floor(coins)) : 0;
  return n.toLocaleString('en-US');
}

/** The opponent to show, or null when there is none or it is dead. */
export function targetView(
  targetId: string | null,
  instances: Readonly<Record<string, InstanceLike | undefined>>,
  defs: { get(id: string): DefLike | undefined },
): TargetView | null {
  if (!targetId) return null;
  const inst = instances[targetId];
  const def = inst ? defs.get(inst.defId) : undefined;
  if (!inst || !def || inst.hp <= 0) return null;
  return {
    id: targetId,
    name: def.name,
    level: def.combatLevel,
    hp: inst.hp,
    maxHp: def.profile.maxHp,
  };
}

/** How long the box lingers after the target dies or is cleared. */
export const TARGET_LINGER_MS = 3000;
