import type { Card } from './deck';
import type { Deck } from './deck';
import type { RunRng } from './rng';

export type HunterDebuffType = 'lose_discard' | 'shop_tax' | 'add_stone';

export interface HunterDebuff {
  type: HunterDebuffType;
  label: string;
}

const DEBUFF_POOL: HunterDebuff[] = [
  { type: 'lose_discard', label: 'Kalıcı: her blind −1 atış' },
  { type: 'shop_tax', label: 'Kalıcı: mağaza fiyatları +$1' },
  { type: 'add_stone', label: 'Desteye taş kart eklendi' },
];

export function pickRandomHunterDebuff(
  existing: HunterDebuffType[],
  rng: RunRng,
): HunterDebuff {
  const pool = DEBUFF_POOL.filter((d) => !existing.includes(d.type));
  if (pool.length === 0) {
    return rng.pick(DEBUFF_POOL);
  }
  return rng.pick(pool);
}

export function applyStoneToDeck(deck: Deck): Card {
  return deck.addStoneCard();
}

export function countDebuff(
  debuffs: HunterDebuffType[],
  type: HunterDebuffType,
): number {
  return debuffs.filter((d) => d === type).length;
}
