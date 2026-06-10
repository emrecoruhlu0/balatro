import type { HandType } from './handEvaluator';
import handsData from '../data/hands.json';

export const HAND_TYPES: HandType[] = [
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

export interface HandLevelDefinition {
  name: string;
  chips: number;
  mult: number;
  levelChipsBonus: number;
  levelMultBonus: number;
}

export type HandLevels = Record<HandType, number>;

const hands = handsData as Record<HandType, HandLevelDefinition>;

export const HAND_LEVEL_UP_PRICE = 4;

export function createDefaultHandLevels(): HandLevels {
  const levels = {} as HandLevels;
  for (const type of HAND_TYPES) {
    levels[type] = 1;
  }
  return levels;
}

export function getHandLevel(levels: HandLevels, handType: HandType): number {
  return levels[handType] ?? 1;
}

export function levelUpHand(levels: HandLevels, handType: HandType): HandLevels {
  return {
    ...levels,
    [handType]: getHandLevel(levels, handType) + 1,
  };
}

export interface LeveledHandStats {
  name: string;
  chips: number;
  mult: number;
  level: number;
}

export function getLeveledHandStats(handType: HandType, level: number): LeveledHandStats {
  const data = hands[handType];
  const lvl = Math.max(1, level);
  return {
    name: data.name,
    chips: data.chips + (lvl - 1) * data.levelChipsBonus,
    mult: data.mult + (lvl - 1) * data.levelMultBonus,
    level: lvl,
  };
}

export function getHandDisplayName(handType: HandType, level: number): string {
  const { name } = getLeveledHandStats(handType, level);
  return level > 1 ? `${name} Lv.${level}` : name;
}

export function getHandTypeName(handType: HandType): string {
  return hands[handType].name;
}

export interface TopHandLevelEntry {
  handType: HandType;
  level: number;
  name: string;
}

/** Returns up to `count` hand types with level > 1, sorted by level descending. */
export function getTopHandLevels(levels: HandLevels, count = 3): TopHandLevelEntry[] {
  return HAND_TYPES.map((handType) => ({
    handType,
    level: getHandLevel(levels, handType),
    name: hands[handType].name,
  }))
    .filter((entry) => entry.level > 1)
    .sort((a, b) => {
      if (b.level !== a.level) return b.level - a.level;
      return HAND_TYPES.indexOf(b.handType) - HAND_TYPES.indexOf(a.handType);
    })
    .slice(0, count);
}
