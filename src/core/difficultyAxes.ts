import type { Difficulty } from './difficulty';

export type AxisLevel = 0 | 1 | 2;

export interface DifficultyAxes {
  score: AxisLevel;
  economy: AxisLevel;
  boss: AxisLevel;
}

export const DEFAULT_AXES: DifficultyAxes = { score: 1, economy: 1, boss: 1 };

const SCORE_AXIS_MULT: Record<AxisLevel, number> = {
  0: 0.85,
  1: 1,
  2: 1.15,
};

const BOSS_AXIS_BONUS: Record<AxisLevel, number> = {
  0: 0,
  1: 0.1,
  2: 0.2,
};

const ECONOMY_INTEREST_CAP: Record<AxisLevel, number> = {
  0: 5,
  1: 5,
  2: 2,
};

const ECONOMY_SHOP_EXTRA: Record<AxisLevel, number> = {
  0: 0,
  1: 0,
  2: 1,
};

const ECONOMY_STARTING_MONEY: Record<AxisLevel, number> = {
  0: 2,
  1: 0,
  2: 0,
};

export function axesFromPreset(difficulty: Difficulty): DifficultyAxes {
  switch (difficulty) {
    case 'easy':
      return { score: 0, economy: 0, boss: 0 };
    case 'hard':
      return { score: 2, economy: 2, boss: 1 };
    default:
      return { score: 1, economy: 1, boss: 1 };
  }
}

export function getScoreAxisMultiplier(axes: DifficultyAxes): number {
  return SCORE_AXIS_MULT[axes.score];
}

export function getBossAxisBonus(axes: DifficultyAxes): number {
  return BOSS_AXIS_BONUS[axes.boss];
}

export function getEconomyInterestCap(axes: DifficultyAxes, difficulty: Difficulty): number {
  const base = ECONOMY_INTEREST_CAP[axes.economy];
  if (difficulty === 'hard' && axes.economy >= 2) {
    return Math.min(base, 2);
  }
  return base;
}

export function getEconomyShopExtra(axes: DifficultyAxes): number {
  return ECONOMY_SHOP_EXTRA[axes.economy];
}

export function getEconomyStartingBonus(axes: DifficultyAxes): number {
  return ECONOMY_STARTING_MONEY[axes.economy];
}

export function buildBoardKey(
  gameMode: string,
  difficulty: string,
  axes: DifficultyAxes,
): string {
  return `${gameMode}:${difficulty}:${axes.score}:${axes.economy}:${axes.boss}`;
}

export const AXIS_LABELS: Record<keyof DifficultyAxes, string> = {
  score: 'Skor',
  economy: 'Ekonomi',
  boss: 'Boss',
};
