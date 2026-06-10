import { describe, expect, it } from 'vitest';
import {
  createDefaultHandLevels,
  getHandLevel,
  getLeveledHandStats,
  levelUpHand,
} from './handLevels';

describe('handLevels', () => {
  it('starts all hand types at level 1', () => {
    const levels = createDefaultHandLevels();
    expect(getHandLevel(levels, 'pair')).toBe(1);
    expect(getHandLevel(levels, 'flush')).toBe(1);
  });

  it('levelUpHand increments only the target hand type', () => {
    const levels = createDefaultHandLevels();
    const next = levelUpHand(levels, 'pair');

    expect(getHandLevel(next, 'pair')).toBe(2);
    expect(getHandLevel(next, 'flush')).toBe(1);
    expect(getHandLevel(levels, 'pair')).toBe(1);
  });

  it('applies level chip and mult bonuses from hands.json', () => {
    // pair: base 10 chip / 2 mult; +15 chip / +1 mult per level above 1
    expect(getLeveledHandStats('pair', 1)).toEqual({
      name: 'Çift',
      chips: 10,
      mult: 2,
      level: 1,
    });

    expect(getLeveledHandStats('pair', 2)).toEqual({
      name: 'Çift',
      chips: 25,
      mult: 3,
      level: 2,
    });

    expect(getLeveledHandStats('pair', 3)).toEqual({
      name: 'Çift',
      chips: 40,
      mult: 4,
      level: 3,
    });
  });

  it('clamps level to at least 1', () => {
    expect(getLeveledHandStats('pair', 0).level).toBe(1);
    expect(getLeveledHandStats('pair', 0).chips).toBe(10);
  });
});
