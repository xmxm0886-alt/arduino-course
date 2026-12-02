// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PART_DEFS } from '../circuit/parts';
import { COMPONENT_ORDER, COMPONENTS } from './components';
import { PART_CATEGORIES } from './partCatalog';

describe('元件介绍与自由搭建', () => {
  it('自由搭建的所有元件均有且只有一个图鉴条目', () => {
    const build = PART_CATEGORIES.flatMap((group) => group.types);
    const catalog = COMPONENT_ORDER.flatMap((group) => group.ids);
    expect(new Set(build).size).toBe(build.length);
    expect([...build].sort()).toEqual(Object.keys(PART_DEFS).sort());
    for (const id of build) {
      expect(catalog.filter((item) => item === id), id).toHaveLength(1);
      expect(COMPONENTS[id].points.length, id).toBeGreaterThan(0);
      expect(COMPONENTS[id].pins.length, id).toBeGreaterThan(0);
      expect(COMPONENTS[id].specs.length, id).toBeGreaterThan(0);
    }
  });
});
