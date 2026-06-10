import { describe, expect, it } from 'vitest';
import type { Card, Rank, Suit } from './deck';
import { evaluateHand } from './handEvaluator';

function card(rank: Rank, suit: Suit): Card {
  return { id: `${rank}-${suit}`, suit, rank };
}

describe('evaluateHand', () => {
  it('detects a pair', () => {
    const cards = [
      card(7, 'hearts'),
      card(7, 'spades'),
      card(2, 'clubs'),
      card(9, 'diamonds'),
      card(14, 'hearts'),
    ];
    expect(evaluateHand(cards).type).toBe('pair');
  });

  it('detects a flush', () => {
    const cards = [
      card(2, 'hearts'),
      card(5, 'hearts'),
      card(9, 'hearts'),
      card(11, 'hearts'),
      card(14, 'hearts'),
    ];
    expect(evaluateHand(cards).type).toBe('flush');
  });

  it('prefers flush over pair when 6 cards allow both', () => {
    const cards = [
      card(2, 'hearts'),
      card(5, 'hearts'),
      card(9, 'hearts'),
      card(11, 'hearts'),
      card(14, 'hearts'),
      card(9, 'spades'),
    ];
    expect(evaluateHand(cards).type).toBe('flush');
  });

  it('finds best hand when more than 5 cards are available', () => {
    const cards = [
      card(8, 'spades'),
      card(8, 'hearts'),
      card(8, 'diamonds'),
      card(2, 'clubs'),
      card(5, 'clubs'),
      card(9, 'clubs'),
    ];
    expect(evaluateHand(cards).type).toBe('three_of_a_kind');
  });

  it('returns high_card for empty input', () => {
    expect(evaluateHand([]).type).toBe('high_card');
  });
});
