import type { DifficultyAxes } from './difficultyAxes';
import {
  getEconomyInterestCap,
  getEconomyShopExtra,
  getEconomyStartingBonus,
} from './difficultyAxes';

export type Difficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Kolay',
  normal: 'Normal',
  hard: 'Zor',
};

export function getTargetScoreMultiplier(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'easy':
      return 0.75;
    case 'hard':
      return 1.5;
    default:
      return 1;
  }
}

export function getStartingMoney(
  difficulty: Difficulty,
  axes?: DifficultyAxes,
): number {
  const easyBonus = difficulty === 'easy' ? 3 : 0;
  const axisBonus = axes ? getEconomyStartingBonus(axes) : 0;
  return easyBonus + axisBonus;
}

export function getShopPriceModifier(
  difficulty: Difficulty,
  axes?: DifficultyAxes,
  hunterShopTax = 0,
): number {
  const hardBonus = difficulty === 'hard' ? 1 : 0;
  const axisBonus = axes ? getEconomyShopExtra(axes) : 0;
  return hardBonus + axisBonus + hunterShopTax;
}

export function applyShopPrice(
  basePrice: number,
  difficulty: Difficulty,
  axes?: DifficultyAxes,
  hunterShopTax = 0,
): number {
  return basePrice + getShopPriceModifier(difficulty, axes, hunterShopTax);
}

export interface InterestConfig {
  cap: number;
  divisor: number;
}

export function getInterestConfig(
  difficulty: Difficulty,
  axes?: DifficultyAxes,
): InterestConfig {
  const cap = axes ? getEconomyInterestCap(axes, difficulty) : 5;
  if (difficulty === 'hard') {
    return { cap: Math.min(cap, 2), divisor: 5 };
  }
  return { cap, divisor: 5 };
}
