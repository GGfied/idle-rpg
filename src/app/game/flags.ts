/** Save codec for GameState.flags (string ids). Untrusted input: tolerant, never throws. */
const MAX_FLAGS = 500;
const MAX_LEN = 80;
const BANNED: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

export const serializeFlags = (flags: readonly string[]): string[] => [...flags];

export function deserializeFlags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const f of raw) {
    if (out.size >= MAX_FLAGS) break;
    if (typeof f === 'string' && f.length >= 1 && f.length <= MAX_LEN && !BANNED.has(f)) out.add(f);
  }
  return [...out];
}
