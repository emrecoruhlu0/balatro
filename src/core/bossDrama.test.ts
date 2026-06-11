import { describe, expect, it } from 'vitest';
import type { BlindDefinition } from './blinds';
import { getBossDramaHints } from './bossDrama';
import { getJokerById } from './jokers';

const glassBoss: BlindDefinition = {
  id: 'ante1_glass',
  name: 'Cam Boss',
  targetScore: 700,
  rewardMoney: 5,
  handsLimit: 4,
  discardsLimit: 2,
  bossEffect: {
    type: 'glass',
    weakenedHand: 'pair',
    multMultiplier: 0.5,
    description: 'test',
  },
  blindType: 'boss',
};

describe('bossDrama', () => {
  it('warns when owned joker conflicts with boss', () => {
    const ciftUstasi = getJokerById('cift_ustasi');
    expect(ciftUstasi).toBeDefined();
    const hints = getBossDramaHints(glassBoss, [ciftUstasi!]);
    expect(hints.threats.some((t) => t.includes('Çift Ustası'))).toBe(true);
  });

  it('returns neutral opportunity when no joker interaction', () => {
    const madenci = getJokerById('madenci');
    const hints = getBossDramaHints(glassBoss, [madenci!]);
    expect(hints.opportunities.length).toBeGreaterThan(0);
  });

  it('returns empty for non-boss blinds', () => {
    const small: BlindDefinition = {
      id: 'small',
      name: 'Küçük',
      targetScore: 300,
      rewardMoney: 3,
      handsLimit: 4,
      discardsLimit: 3,
      blindType: 'small',
    };
    const hints = getBossDramaHints(small, []);
    expect(hints.threats).toHaveLength(0);
    expect(hints.opportunities).toHaveLength(0);
  });
});
