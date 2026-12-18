import { describe, expect, it } from 'vitest';
import { HAMMER_ITEMS, SMITHING_TOOLS, createToolRegistry, hasTool } from './index';

describe('hammer', () => {
  const registry = createToolRegistry(SMITHING_TOOLS);
  const level = () => 1;
  it('is registered as a smithing hammer tool with no bonus', () => {
    expect(registry.get('hammer')).toEqual({
      kind: 'hammer',
      skill: 'smithing',
      levelRequired: 1,
      ticksSaved: 0,
    });
  });
  it('has an item def', () => {
    const item = HAMMER_ITEMS.find((i) => i.id === 'hammer');
    expect(item?.name).toBe('Hammer');
    expect(item?.examine).toBe('Good for hitting things.');
    expect(item?.value).toBe(1);
    expect(item?.stackable).toBe(false);
  });
  it.each([
    [['hammer'], true],
    [['bronze_axe'], false],
    [[], false],
  ])('hasTool %j -> %s', (owned, expected) => {
    expect(hasTool(registry, 'hammer', owned, level)).toBe(expected);
  });
});
