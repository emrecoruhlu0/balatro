import { describe, expect, it } from 'vitest';
import type { Card } from './deck';
import { evaluateHand, getStoneCards } from './handEvaluator';

const pair: Card[] = [
  { id: '1', suit: 'hearts', rank: 10 },
  { id: '2', suit: 'diamonds', rank: 10 },
  { id: '3', suit: 'clubs', rank: 5 },
];

const withStone: Card[] = [
  ...pair,
  { id: 'stone-1', suit: 'spades', rank: 2, enhancement: { kind: 'stone' } },
];

describe('stone cards in hand evaluation', () => {
  it('ignores stone cards when detecting hand type', () => {
    const result = evaluateHand(withStone);
    expect(result.type).toBe('pair');
    expect(result.cards.every((c) => c.enhancement?.kind !== 'stone')).toBe(true);
  });

  it('collects stone cards separately', () => {
    expect(getStoneCards(withStone)).toHaveLength(1);
    expect(getStoneCards(pair)).toHaveLength(0);
  });
});
