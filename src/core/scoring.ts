import type { Card } from './deck';
import type { HandType } from './handEvaluator';
import type { BlindDefinition } from './blinds';
import { isBlackSuit, STONE_CHIP_VALUE } from './deck';
import { getStoneCards } from './handEvaluator';
import type { JokerContribution, JokerManager, ScoreContext } from './jokers';
import {
  getHandLevel,
  getLeveledHandStats,
  type HandLevels,
} from './handLevels';

export interface ScoreResult {
  handType: HandType;
  name: string;
  handLevel: number;
  baseChips: number;
  baseMult: number;
  cardChips: number;
  chips: number;
  mult: number;
  xMult: number;
  total: number;
  jokerContributions: JokerContribution[];
  bossNote?: string;
}

export function getHandData(type: HandType, handLevels: HandLevels) {
  const level = getHandLevel(handLevels, type);
  return getLeveledHandStats(type, level);
}

export function getCardChipValue(card: Card): number {
  let value: number;
  if (card.rank === 14) value = 11;
  else if (card.rank >= 10) value = 10;
  else value = card.rank;

  if (card.enhancement?.bonusChips) {
    value += card.enhancement.bonusChips;
  }
  return value;
}

export function sumCardChips(cards: Card[]): number {
  return cards.reduce((sum, card) => sum + getCardChipValue(card), 0);
}

export interface BossScoreNote {
  chips: number;
  mult: number;
  xMult: number;
  cardChips: number;
  note?: string;
}

/**
 * Scoring pipeline (Balatro-style phases):
 *
 * 1. Base hand chips/mult — hand type table + hand level bonuses
 * 2. Card chip contributions — sum of scoring card values added to chips
 * 3. Joker additive chips/mult — flat, suit, hand-type, last-hand bonuses; neighbor copy
 * 4. Joker xMult — multiplicative stack (×1.5, ×2, …) applied after additive mult
 * 5. Boss debuffs — glass/flush weaken mult; gold strips black-suit card chips
 *
 * Final score: total = chips × mult × xMult
 */
export function applyBossScoring(
  blind: BlindDefinition,
  handType: HandType,
  scoringCards: Card[],
  chips: number,
  mult: number,
  xMult: number,
  cardChips: number,
): BossScoreNote {
  const effect = blind.bossEffect;
  if (!effect) {
    return { chips, mult, xMult, cardChips };
  }

  if (effect.type === 'glass' && handType === effect.weakenedHand) {
    const newMult = Math.max(1, Math.floor(mult * effect.multMultiplier));
    return {
      chips,
      mult: newMult,
      xMult,
      cardChips,
      note: `Cam Boss: çarpan ${mult} → ${newMult}`,
    };
  }

  if (effect.type === 'flush' && effect.weakenedHands.includes(handType)) {
    const newMult = Math.max(1, Math.floor(mult * effect.multMultiplier));
    return {
      chips,
      mult: newMult,
      xMult,
      cardChips,
      note: `Floş Boss: çarpan ${mult} → ${newMult}`,
    };
  }

  if (effect.type === 'gold') {
    const allowedChips = scoringCards
      .filter((c) => !isBlackSuit(c.suit))
      .reduce((sum, card) => sum + getCardChipValue(card), 0);
    const removed = cardChips - allowedChips;
    if (removed > 0) {
      return {
        chips: chips - removed,
        mult,
        xMult,
        cardChips: allowedChips,
        note: `Altın Boss: -${removed} chip (sine/maça)`,
      };
    }
  }

  return { chips, mult, xMult, cardChips };
}

export function calculateScore(
  handType: HandType,
  selectedCards: Card[],
  scoringCards: Card[],
  jokerManager: JokerManager,
  handsPlayedThisBlind: number,
  handLevels: HandLevels,
  blind?: BlindDefinition,
  handsRemaining = 1,
  scoreRoll?: number,
): ScoreResult {
  const data = getHandData(handType, handLevels);
  const baseChips = data.chips;
  const baseMult = data.mult;
  const cardChips = sumCardChips(scoringCards);
  const stoneChips = getStoneCards(selectedCards).length * STONE_CHIP_VALUE;

  const initialCtx: ScoreContext = {
    handType,
    selectedCards,
    scoringCards,
    baseChips,
    baseMult,
    cardChips: cardChips + stoneChips,
    chips: baseChips + cardChips + stoneChips,
    mult: baseMult,
    xMult: 1,
    handsPlayedThisBlind,
    handsRemaining,
    ownedJokerCount: jokerManager.count,
    contributions: [],
    scoreRoll,
  };

  const finalCtx = jokerManager.applyAll(initialCtx);

  let chips = finalCtx.chips;
  let mult = finalCtx.mult;
  let xMult = finalCtx.xMult;
  let finalCardChips = cardChips;
  let bossNote: string | undefined;

  if (blind?.bossEffect) {
    const adjusted = applyBossScoring(
      blind,
      handType,
      scoringCards,
      chips,
      mult,
      xMult,
      cardChips,
    );
    chips = adjusted.chips;
    mult = adjusted.mult;
    xMult = adjusted.xMult;
    finalCardChips = adjusted.cardChips;
    bossNote = adjusted.note;
  }

  return {
    handType,
    name: data.name,
    handLevel: data.level,
    baseChips,
    baseMult,
    cardChips: finalCardChips,
    chips,
    mult,
    xMult,
    total: Math.floor(chips * mult * xMult),
    jokerContributions: finalCtx.contributions,
    bossNote,
  };
}
