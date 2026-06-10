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

export function getStartingMoney(difficulty: Difficulty): number {
  return difficulty === 'easy' ? 3 : 0;
}

export function getShopPriceModifier(difficulty: Difficulty): number {
  return difficulty === 'hard' ? 1 : 0;
}

export function applyShopPrice(basePrice: number, difficulty: Difficulty): number {
  return basePrice + getShopPriceModifier(difficulty);
}
