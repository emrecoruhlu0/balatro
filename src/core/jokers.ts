import type { Card, Suit } from './deck';
import { isBlackSuit, isRedSuit } from './deck';
import type { HandType } from './handEvaluator';
import jokersData from '../data/jokers.json';

export const MAX_JOKER_SLOTS = 5;
export const ABSOLUTE_MAX_JOKER_SLOTS = 6;

export interface JokerContribution {
  jokerId: string;
  jokerName: string;
  chipsDelta: number;
  multDelta: number;
  /** Present when this joker multiplied xMult (e.g. 1.5 means ×1.5). */
  xMultFactor?: number;
}

export interface ScoreContext {
  handType: HandType;
  selectedCards: Card[];
  scoringCards: Card[];
  baseChips: number;
  baseMult: number;
  cardChips: number;
  chips: number;
  mult: number;
  xMult: number;
  handsPlayedThisBlind: number;
  handsRemaining: number;
  ownedJokerCount: number;
  contributions: JokerContribution[];
  /** 0–1 roll for cursed gamble jokers (seeded per el). */
  scoreRoll?: number;
}

type JokerEffect =
  | { type: 'flat_chips'; value: number }
  | { type: 'flat_mult'; value: number }
  | { type: 'hand_type_mult'; handType: HandType; value: number }
  | { type: 'hand_type_chips'; handType: HandType; value: number }
  | { type: 'suit_chips'; suit: Suit; value: number }
  | { type: 'red_chips'; value: number }
  | { type: 'black_chips'; value: number }
  | { type: 'first_hand_mult'; value: number }
  | { type: 'rank_chips'; rank: number; value: number }
  | { type: 'last_hand_chips'; value: number }
  | { type: 'last_hand_mult'; value: number }
  | { type: 'xmult_hand_type'; handType: HandType; value: number }
  | { type: 'xmult_per_joker'; value: number }
  | { type: 'xmult_last_hand'; value: number }
  | { type: 'neighbor_copy'; ratio: number }
  | { type: 'blind_bonus_hands'; value: number }
  | { type: 'blind_bonus_discards'; value: number }
  | { type: 'non_first_hand_mult'; value: number }
  | { type: 'cursed_coin_chips'; win: number; lose: number }
  | { type: 'cursed_coin_mult'; win: number; lose: number }
  | { type: 'cursed_coin_xmult'; win: number; loseMult: number };

export interface JokerDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  cursed?: boolean;
  effect: JokerEffect;
  cursePenalty?: JokerEffect;
  apply: (ctx: ScoreContext) => ScoreContext;
}

interface JokerJsonEntry {
  id: string;
  name: string;
  description: string;
  price: number;
  cursed?: boolean;
  effect: JokerEffect;
  cursePenalty?: JokerEffect;
}

function isPassiveBlindBonus(effect: JokerEffect): boolean {
  return effect.type === 'blind_bonus_hands' || effect.type === 'blind_bonus_discards';
}

function isXMultEffect(effect: JokerEffect): boolean {
  return (
    effect.type === 'xmult_hand_type' ||
    effect.type === 'xmult_per_joker' ||
    effect.type === 'xmult_last_hand'
  );
}

function isNeighborEffect(effect: JokerEffect): boolean {
  return effect.type === 'neighbor_copy';
}

function buildSingleApply(effect: JokerEffect): (ctx: ScoreContext) => ScoreContext {
  switch (effect.type) {
    case 'flat_chips':
      return (ctx) => ({ ...ctx, chips: ctx.chips + effect.value });
    case 'flat_mult':
      return (ctx) => ({ ...ctx, mult: ctx.mult + effect.value });
    case 'hand_type_mult':
      return (ctx) =>
        ctx.handType === effect.handType
          ? { ...ctx, mult: ctx.mult + effect.value }
          : ctx;
    case 'hand_type_chips':
      return (ctx) =>
        ctx.handType === effect.handType
          ? { ...ctx, chips: ctx.chips + effect.value }
          : ctx;
    case 'suit_chips':
      return (ctx) => {
        const bonus =
          ctx.selectedCards.filter((c) => c.suit === effect.suit).length * effect.value;
        return bonus > 0 ? { ...ctx, chips: ctx.chips + bonus } : ctx;
      };
    case 'red_chips':
      return (ctx) => {
        const bonus =
          ctx.selectedCards.filter((c) => isRedSuit(c.suit)).length * effect.value;
        return bonus > 0 ? { ...ctx, chips: ctx.chips + bonus } : ctx;
      };
    case 'black_chips':
      return (ctx) => {
        const bonus =
          ctx.selectedCards.filter((c) => isBlackSuit(c.suit)).length * effect.value;
        return bonus > 0 ? { ...ctx, chips: ctx.chips + bonus } : ctx;
      };
    case 'first_hand_mult':
      return (ctx) =>
        ctx.handsPlayedThisBlind === 0
          ? { ...ctx, mult: ctx.mult + effect.value }
          : ctx;
    case 'rank_chips':
      return (ctx) =>
        ctx.selectedCards.some((c) => c.rank === effect.rank)
          ? { ...ctx, chips: ctx.chips + effect.value }
          : ctx;
    case 'last_hand_chips':
      return (ctx) =>
        ctx.handsRemaining <= 1
          ? { ...ctx, chips: ctx.chips + effect.value }
          : ctx;
    case 'last_hand_mult':
      return (ctx) =>
        ctx.handsRemaining <= 1
          ? { ...ctx, mult: ctx.mult + effect.value }
          : ctx;
    case 'xmult_hand_type':
      return (ctx) =>
        ctx.handType === effect.handType
          ? { ...ctx, xMult: ctx.xMult * effect.value }
          : ctx;
    case 'xmult_per_joker':
      return (ctx) => ({
        ...ctx,
        xMult: ctx.xMult * Math.pow(effect.value, ctx.ownedJokerCount),
      });
    case 'xmult_last_hand':
      return (ctx) =>
        ctx.handsRemaining <= 1
          ? { ...ctx, xMult: ctx.xMult * effect.value }
          : ctx;
    case 'non_first_hand_mult':
      return (ctx) =>
        ctx.handsPlayedThisBlind > 0
          ? { ...ctx, mult: ctx.mult + effect.value }
          : ctx;
    case 'cursed_coin_chips': {
      return (ctx) => {
        const roll = ctx.scoreRoll ?? 0.5;
        const delta = roll < 0.5 ? effect.win : -effect.lose;
        return { ...ctx, chips: ctx.chips + delta };
      };
    }
    case 'cursed_coin_mult': {
      return (ctx) => {
        const roll = ctx.scoreRoll ?? 0.5;
        const delta = roll < 0.5 ? effect.win : -effect.lose;
        return { ...ctx, mult: ctx.mult + delta };
      };
    }
    case 'cursed_coin_xmult': {
      return (ctx) => {
        const roll = ctx.scoreRoll ?? 0.5;
        return roll < 0.5
          ? { ...ctx, xMult: ctx.xMult * effect.win }
          : { ...ctx, mult: ctx.mult - effect.loseMult };
      };
    }
    case 'neighbor_copy':
    case 'blind_bonus_hands':
    case 'blind_bonus_discards':
      return (ctx) => ctx;
    default:
      return (ctx) => ctx;
  }
}

function buildApply(effect: JokerEffect, cursePenalty?: JokerEffect): (ctx: ScoreContext) => ScoreContext {
  const primary = buildSingleApply(effect);
  const penalty = cursePenalty ? buildSingleApply(cursePenalty) : (ctx: ScoreContext) => ctx;
  return (ctx) => penalty(primary(ctx));
}

function loadJokerDefinitions(): JokerDefinition[] {
  return (jokersData as JokerJsonEntry[]).map((entry) => ({
    id: entry.id,
    name: entry.name,
    description: entry.description,
    price: entry.price,
    cursed: entry.cursed,
    effect: entry.effect,
    cursePenalty: entry.cursePenalty,
    apply: buildApply(entry.effect, entry.cursePenalty),
  }));
}

export const JOKER_CATALOG: JokerDefinition[] = loadJokerDefinitions();

export function getJokerById(id: string): JokerDefinition | undefined {
  return JOKER_CATALOG.find((j) => j.id === id);
}

export interface BlindBonuses {
  extraHands: number;
  extraDiscards: number;
}

/** Passive joker bonuses applied when a blind starts (not part of score pipeline). */
export function getBlindBonuses(jokerManager: JokerManager): BlindBonuses {
  let extraHands = 0;
  let extraDiscards = 0;

  for (const joker of jokerManager.owned) {
    for (const effect of [joker.effect, joker.cursePenalty]) {
      if (!effect) continue;
      if (effect.type === 'blind_bonus_hands') extraHands += effect.value;
      if (effect.type === 'blind_bonus_discards') extraDiscards += effect.value;
    }
  }

  return { extraHands, extraDiscards };
}

export class JokerManager {
  private jokers: JokerDefinition[] = [];
  private maxSlots = MAX_JOKER_SLOTS;

  get owned(): readonly JokerDefinition[] {
    return this.jokers;
  }

  get count(): number {
    return this.jokers.length;
  }

  getMaxSlots(): number {
    return this.maxSlots;
  }

  setMaxSlots(n: number): void {
    this.maxSlots = n;
  }

  hasRoom(): boolean {
    return this.jokers.length < this.maxSlots;
  }

  owns(id: string): boolean {
    return this.jokers.some((j) => j.id === id);
  }

  add(joker: JokerDefinition): boolean {
    if (!this.hasRoom() || this.owns(joker.id)) return false;
    this.jokers.push(joker);
    return true;
  }

  removeAt(index: number): JokerDefinition | undefined {
    if (index < 0 || index >= this.jokers.length) return undefined;
    return this.jokers.splice(index, 1)[0];
  }

  getOwnedIds(): string[] {
    return this.jokers.map((j) => j.id);
  }

  static fromOwnedIds(ids: string[], maxSlots = MAX_JOKER_SLOTS): JokerManager {
    const manager = new JokerManager();
    manager.setMaxSlots(maxSlots);
    for (const id of ids) {
      const joker = getJokerById(id);
      if (joker) manager.add(joker);
    }
    return manager;
  }

  /**
   * Applies joker scoring in documented pipeline phases (additive → neighbor → xMult).
   * Phases 1–2 (base hand + card chips) are set on ctx before this call.
   */
  applyAll(ctx: ScoreContext): ScoreContext {
    let current: ScoreContext = {
      ...ctx,
      xMult: ctx.xMult ?? 1,
      contributions: [...ctx.contributions],
    };

    for (const joker of this.jokers) {
      if (isPassiveBlindBonus(joker.effect)) continue;
      if (isXMultEffect(joker.effect)) continue;
      if (isNeighborEffect(joker.effect)) continue;
      current = this.applyAdditiveJoker(current, joker);
    }

    for (let i = 0; i < this.jokers.length; i++) {
      const joker = this.jokers[i];
      if (joker.effect.type !== 'neighbor_copy') continue;
      current = this.applyNeighborCopy(current, joker, joker.effect.ratio, i);
    }

    for (const joker of this.jokers) {
      if (!isXMultEffect(joker.effect)) continue;
      current = this.applyXMultJoker(current, joker);
    }

    return current;
  }

  private applyAdditiveJoker(ctx: ScoreContext, joker: JokerDefinition): ScoreContext {
    const chipsBefore = ctx.chips;
    const multBefore = ctx.mult;
    const next = joker.apply(ctx);
    const chipsDelta = next.chips - chipsBefore;
    const multDelta = next.mult - multBefore;

    if (chipsDelta !== 0 || multDelta !== 0) {
      next.contributions.push({
        jokerId: joker.id,
        jokerName: joker.name,
        chipsDelta,
        multDelta,
      });
    }

    return next;
  }

  private applyNeighborCopy(
    ctx: ScoreContext,
    joker: JokerDefinition,
    ratio: number,
    index: number,
  ): ScoreContext {
    if (index === 0) return ctx;

    const leftJoker = this.jokers[index - 1];
    const leftContrib = ctx.contributions.find((c) => c.jokerId === leftJoker.id);
    if (!leftContrib) return ctx;

    const chipsDelta = Math.floor(leftContrib.chipsDelta * ratio);
    const multDelta = Math.floor(leftContrib.multDelta * ratio);
    if (chipsDelta === 0 && multDelta === 0) return ctx;

    const next: ScoreContext = {
      ...ctx,
      chips: ctx.chips + chipsDelta,
      mult: ctx.mult + multDelta,
      contributions: [...ctx.contributions],
    };
    next.contributions.push({
      jokerId: joker.id,
      jokerName: joker.name,
      chipsDelta,
      multDelta,
    });
    return next;
  }

  private applyXMultJoker(ctx: ScoreContext, joker: JokerDefinition): ScoreContext {
    const xMultBefore = ctx.xMult;
    const next = joker.apply(ctx);
    const factor = next.xMult / xMultBefore;

    if (factor !== 1) {
      next.contributions = [...next.contributions];
      next.contributions.push({
        jokerId: joker.id,
        jokerName: joker.name,
        chipsDelta: 0,
        multDelta: 0,
        xMultFactor: factor,
      });
    }

    return next;
  }

  reset(): void {
    this.jokers = [];
  }
}
