import type { Card, Rank, Suit } from './deck';
import { RANK_LABELS, SUIT_SYMBOLS } from './deck';
import type { Deck } from './deck';
import type { RunRng } from './rng';

export type DeckUpgradeEffect =
  | { type: 'add_card'; suit: Suit; rank: Rank }
  | { type: 'enhance_card'; bonusChips: number }
  | { type: 'hand_size'; amount: number }
  | { type: 'joker_slot'; amount: number };

export interface DeckUpgradeDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  effect: DeckUpgradeEffect;
  /** Only one purchase of this upgrade type per run (hand size, joker slot). */
  oncePerRun?: boolean;
}

export interface RunUpgradeFlags {
  handSizeUpgraded: boolean;
  jokerSlotUpgraded: boolean;
}

export const DECK_UPGRADE_CATALOG: DeckUpgradeDefinition[] = [
  {
    id: 'lucky_ace',
    name: 'Şanslı As',
    description: 'Desteye kalıcı +1 Maça Ası ekle',
    price: 4,
    effect: { type: 'add_card', suit: 'spades', rank: 14 },
  },
  {
    id: 'golden_card',
    name: 'Altın Kart',
    description: 'Desteye kalıcı +1 Kupa Ası ekle',
    price: 5,
    effect: { type: 'add_card', suit: 'hearts', rank: 14 },
  },
  {
    id: 'power_enhance',
    name: 'Güçlendirme',
    description: 'Bir karta kalıcı +30 chip bonusu ver',
    price: 4,
    effect: { type: 'enhance_card', bonusChips: 30 },
  },
  {
    id: 'wide_pocket',
    name: 'Geniş Cep',
    description: 'El boyutu +1 (9 kart çek)',
    price: 7,
    effect: { type: 'hand_size', amount: 1 },
    oncePerRun: true,
  },
  {
    id: 'joker_pocket',
    name: 'Joker Cebi',
    description: 'Maksimum joker slotu +1 (5→6)',
    price: 10,
    effect: { type: 'joker_slot', amount: 1 },
    oncePerRun: true,
  },
];

export function getDeckUpgradeById(id: string): DeckUpgradeDefinition | undefined {
  return DECK_UPGRADE_CATALOG.find((u) => u.id === id);
}

export function getAvailableDeckUpgrades(flags: RunUpgradeFlags): DeckUpgradeDefinition[] {
  return DECK_UPGRADE_CATALOG.filter((upgrade) => {
    if (!upgrade.oncePerRun) return true;
    if (upgrade.effect.type === 'hand_size') return !flags.handSizeUpgraded;
    if (upgrade.effect.type === 'joker_slot') return !flags.jokerSlotUpgraded;
    return true;
  });
}

export function pickRandomDeckUpgrade(
  flags: RunUpgradeFlags,
  rng: RunRng,
): DeckUpgradeDefinition {
  const pool = getAvailableDeckUpgrades(flags);
  if (pool.length === 0) {
    return DECK_UPGRADE_CATALOG[0];
  }
  return rng.pick(pool);
}

export function formatCardLabel(card: Card): string {
  return `${RANK_LABELS[card.rank]}${SUIT_SYMBOLS[card.suit]}`;
}

export interface ApplyDeckUpgradeResult {
  success: boolean;
  message?: string;
  needsCardTarget?: boolean;
}

export interface DeckUpgradeApplyContext {
  deck: Deck;
  handSize: number;
  maxJokerSlots: number;
  flags: RunUpgradeFlags;
}

export interface DeckUpgradeApplyOutcome {
  handSize: number;
  maxJokerSlots: number;
  flags: RunUpgradeFlags;
}

export function applyDeckUpgrade(
  upgrade: DeckUpgradeDefinition,
  ctx: DeckUpgradeApplyContext,
  targetCardId?: string,
): { result: ApplyDeckUpgradeResult; outcome: DeckUpgradeApplyOutcome } {
  const outcome: DeckUpgradeApplyOutcome = {
    handSize: ctx.handSize,
    maxJokerSlots: ctx.maxJokerSlots,
    flags: { ...ctx.flags },
  };

  switch (upgrade.effect.type) {
    case 'add_card': {
      const added = ctx.deck.addCardToRunDeck(upgrade.effect.suit, upgrade.effect.rank);
      if (!added) {
        return {
          result: { success: false, message: 'Kart eklenemedi' },
          outcome,
        };
      }
      return {
        result: {
          success: true,
          message: `${formatCardLabel(added)} desteye eklendi`,
        },
        outcome,
      };
    }

    case 'enhance_card': {
      if (!targetCardId) {
        return {
          result: { success: false, needsCardTarget: true },
          outcome,
        };
      }
      const updated = ctx.deck.setCardEnhancement(targetCardId, {
        bonusChips: upgrade.effect.bonusChips,
      });
      if (!updated) {
        return {
          result: { success: false, message: 'Kart bulunamadı' },
          outcome,
        };
      }
      return {
        result: {
          success: true,
          message: `${formatCardLabel(updated)} +${upgrade.effect.bonusChips} chip`,
        },
        outcome,
      };
    }

    case 'hand_size': {
      if (ctx.flags.handSizeUpgraded) {
        return {
          result: { success: false, message: 'El boyutu zaten yükseltildi' },
          outcome,
        };
      }
      outcome.handSize = ctx.handSize + upgrade.effect.amount;
      outcome.flags.handSizeUpgraded = true;
      return {
        result: {
          success: true,
          message: `El boyutu ${outcome.handSize} oldu`,
        },
        outcome,
      };
    }

    case 'joker_slot': {
      if (ctx.flags.jokerSlotUpgraded) {
        return {
          result: { success: false, message: 'Joker slotu zaten yükseltildi' },
          outcome,
        };
      }
      outcome.maxJokerSlots = ctx.maxJokerSlots + upgrade.effect.amount;
      outcome.flags.jokerSlotUpgraded = true;
      return {
        result: {
          success: true,
          message: `Maksimum joker: ${outcome.maxJokerSlots}`,
        },
        outcome,
      };
    }

    default:
      return {
        result: { success: false, message: 'Bilinmeyen yükseltme' },
        outcome,
      };
  }
}
