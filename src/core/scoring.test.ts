import { describe, expect, it } from 'vitest';
import type { Card, Rank, Suit } from './deck';
import { JokerManager } from './jokers';
import { createDefaultHandLevels } from './handLevels';
import { calculateScore, getCardChipValue, sumCardChips } from './scoring';

function card(rank: Rank, suit: Suit): Card {
  return { id: `${rank}-${suit}`, suit, rank };
}

describe('scoring pipeline', () => {
  it('sums card chip values including ace as 11', () => {
    const cards = [card(14, 'hearts'), card(10, 'spades')];
    expect(sumCardChips(cards)).toBe(21);
    expect(getCardChipValue(card(7, 'clubs'))).toBe(7);
  });

  it('computes base score as chips × mult with no jokers', () => {
    const scoringCards = [card(7, 'hearts'), card(7, 'spades')];
    const handLevels = createDefaultHandLevels();
    const emptyJokers = new JokerManager();

    const result = calculateScore(
      'pair',
      scoringCards,
      scoringCards,
      emptyJokers,
      0,
      handLevels,
    );

    // Pair Lv.1: 10 chip, 2 mult; cards 7+7 = 14
    expect(result.baseChips).toBe(10);
    expect(result.baseMult).toBe(2);
    expect(result.cardChips).toBe(14);
    expect(result.chips).toBe(24);
    expect(result.mult).toBe(2);
    expect(result.xMult).toBe(1);
    expect(result.total).toBe(48);
  });

  it('applies additive mult then xMult jokers in order', () => {
    const scoringCards = [card(7, 'hearts'), card(7, 'spades')];
    const handLevels = createDefaultHandLevels();
    const jokers = JokerManager.fromOwnedIds(['joker', 'cift_carpan']);

    const result = calculateScore(
      'pair',
      scoringCards,
      scoringCards,
      jokers,
      0,
      handLevels,
    );

    // chips 24, mult 2+4=6, xMult 1.5 → floor(24*6*1.5)=216
    expect(result.chips).toBe(24);
    expect(result.mult).toBe(6);
    expect(result.xMult).toBe(1.5);
    expect(result.total).toBe(216);
  });

  it('applies flush xMult only for flush hands', () => {
    const flushCards = [
      card(2, 'hearts'),
      card(5, 'hearts'),
      card(9, 'hearts'),
      card(11, 'hearts'),
      card(14, 'hearts'),
    ];
    const handLevels = createDefaultHandLevels();
    const jokers = JokerManager.fromOwnedIds(['carpan_avcisi']);

    const flushResult = calculateScore(
      'flush',
      flushCards,
      flushCards,
      jokers,
      0,
      handLevels,
    );
    expect(flushResult.xMult).toBe(1.5);

    const pairResult = calculateScore(
      'pair',
      [card(7, 'hearts'), card(7, 'spades')],
      [card(7, 'hearts'), card(7, 'spades')],
      jokers,
      0,
      handLevels,
    );
    expect(pairResult.xMult).toBe(1);
  });

  it('applies cursed trade joker upside and penalty together', () => {
    const scoringCards = [card(7, 'hearts'), card(7, 'spades')];
    const handLevels = createDefaultHandLevels();
    const jokers = JokerManager.fromOwnedIds(['lanet_golge']);

    const result = calculateScore(
      'pair',
      scoringCards,
      scoringCards,
      jokers,
      0,
      handLevels,
      undefined,
      1,
      0.25,
    );

    // chips 24+40=64, mult 2-2=0 → total 0
    expect(result.chips).toBe(64);
    expect(result.mult).toBe(0);
    expect(result.total).toBe(0);
  });

  it('applies cursed coin chip gamble from scoreRoll', () => {
    const scoringCards = [card(7, 'hearts'), card(7, 'spades')];
    const handLevels = createDefaultHandLevels();
    const jokers = JokerManager.fromOwnedIds(['lanet_cukur']);

    const win = calculateScore(
      'pair',
      scoringCards,
      scoringCards,
      jokers,
      0,
      handLevels,
      undefined,
      1,
      0.1,
    );
    expect(win.chips).toBe(24 + 70);

    const lose = calculateScore(
      'pair',
      scoringCards,
      scoringCards,
      jokers,
      0,
      handLevels,
      undefined,
      1,
      0.9,
    );
    expect(lose.chips).toBe(24 - 35);
  });
});
