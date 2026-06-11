import type { Card } from './deck';
import { isStoneCard } from './deck';

export type HandType =
  | 'high_card'
  | 'pair'
  | 'two_pair'
  | 'three_of_a_kind'
  | 'straight'
  | 'flush'
  | 'full_house'
  | 'four_of_a_kind'
  | 'straight_flush';

export interface HandResult {
  type: HandType;
  cards: Card[];
}

const HAND_PRIORITY: HandType[] = [
  'high_card',
  'pair',
  'two_pair',
  'three_of_a_kind',
  'straight',
  'flush',
  'full_house',
  'four_of_a_kind',
  'straight_flush',
];

function rankCounts(cards: Card[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const card of cards) {
    counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  }
  return counts;
}

function isFlush(cards: Card[]): boolean {
  if (cards.length < 5) return false;
  const suit = cards[0].suit;
  return cards.every((c) => c.suit === suit);
}

function isStraight(ranks: number[]): boolean {
  if (ranks.length < 5) return false;
  const unique = [...new Set(ranks)].sort((a, b) => a - b);
  if (unique.length < 5) return false;

  // Check consecutive 5-card window
  for (let i = 0; i <= unique.length - 5; i++) {
    const slice = unique.slice(i, i + 5);
    if (slice[4] - slice[0] === 4) return true;
  }

  // Ace-low straight: A-2-3-4-5
  if (unique.includes(14)) {
    const low = unique.filter((r) => r !== 14);
    if (low.length >= 4 && low.includes(2) && low.includes(3) && low.includes(4) && low.includes(5)) {
      return true;
    }
  }

  return false;
}

function detectHandType(cards: Card[]): HandType {
  if (cards.length === 0) return 'high_card';

  const counts = rankCounts(cards);
  const countValues = [...counts.values()].sort((a, b) => b - a);
  const ranks = cards.map((c) => c.rank);
  const flush = isFlush(cards);
  const straight = isStraight(ranks);

  if (flush && straight) return 'straight_flush';
  if (countValues[0] === 4) return 'four_of_a_kind';
  if (countValues[0] === 3 && countValues[1] === 2) return 'full_house';
  if (flush) return 'flush';
  if (straight) return 'straight';
  if (countValues[0] === 3) return 'three_of_a_kind';
  if (countValues[0] === 2 && countValues[1] === 2) return 'two_pair';
  if (countValues[0] === 2) return 'pair';
  return 'high_card';
}

export function getPlayableCards(cards: Card[]): Card[] {
  return cards.filter((c) => !isStoneCard(c));
}

export function getStoneCards(cards: Card[]): Card[] {
  return cards.filter((c) => isStoneCard(c));
}

export function evaluateHand(cards: Card[]): HandResult {
  const playable = getPlayableCards(cards);
  if (playable.length === 0) {
    return { type: 'high_card', cards: [] };
  }

  if (playable.length <= 5) {
    return { type: detectHandType(playable), cards: playable };
  }

  // With more than 5 cards, find the best 5-card combination
  const combos = getCombinations(playable, 5);
  let best: HandResult = { type: 'high_card', cards: combos[0] };

  for (const combo of combos) {
    const type = detectHandType(combo);
    if (HAND_PRIORITY.indexOf(type) > HAND_PRIORITY.indexOf(best.type)) {
      best = { type, cards: combo };
    }
  }

  return best;
}

function getCombinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];

  const [first, ...rest] = arr;
  const withFirst = getCombinations(rest, k - 1).map((combo) => [first, ...combo]);
  const withoutFirst = getCombinations(rest, k);
  return [...withFirst, ...withoutFirst];
}
