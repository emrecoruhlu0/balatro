import type { Card, Suit } from './deck';
import type { HandType } from './handEvaluator';
import { levelUpHand, type HandLevels } from './handLevels';
import consumablesData from '../data/consumables.json';

export const MAX_CONSUMABLE_SLOTS = 2;

export type ConsumableEffect =
  | { type: 'remove_card' }
  | { type: 'change_suit' }
  | { type: 'extra_hand' }
  | { type: 'extra_discard' }
  | { type: 'level_up_hand' }
  | { type: 'upgrade_two_cards' };

export type ConsumableTargetMode =
  | 'none'
  | 'card'
  | 'card_then_suit'
  | 'hand_type'
  | 'two_cards';

export interface ConsumableDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  effect: ConsumableEffect;
  targetMode: ConsumableTargetMode;
}

interface ConsumableJsonEntry {
  id: string;
  name: string;
  description: string;
  price: number;
  effect: ConsumableEffect;
}

function getTargetMode(effect: ConsumableEffect): ConsumableTargetMode {
  switch (effect.type) {
    case 'remove_card':
      return 'card';
    case 'change_suit':
      return 'card_then_suit';
    case 'level_up_hand':
      return 'hand_type';
    case 'upgrade_two_cards':
      return 'two_cards';
    default:
      return 'none';
  }
}

function buildDefinition(entry: ConsumableJsonEntry): ConsumableDefinition {
  return {
    ...entry,
    targetMode: getTargetMode(entry.effect),
  };
}

export const CONSUMABLE_CATALOG: ConsumableDefinition[] = (
  consumablesData as ConsumableJsonEntry[]
).map(buildDefinition);

export function getConsumableById(id: string): ConsumableDefinition | undefined {
  return CONSUMABLE_CATALOG.find((c) => c.id === id);
}

export interface ConsumableUseContext {
  handsRemaining: number;
  discardsRemaining: number;
  handLevels: HandLevels;
}

export interface ConsumableUseResult {
  success: boolean;
  message?: string;
  handsRemaining?: number;
  discardsRemaining?: number;
  handLevels?: HandLevels;
  /** Card ids removed from hand (caller refreshes UI). */
  removedCardIds?: string[];
  /** Card ids modified in hand (caller refreshes UI). */
  modifiedCardIds?: string[];
}

export interface CardTargetPayload {
  cardId: string;
  newSuit?: Suit;
  secondCardId?: string;
}

export interface HandTypeTargetPayload {
  handType: HandType;
}

export type ConsumableTargetPayload = CardTargetPayload | HandTypeTargetPayload;

export function isCardTarget(
  payload: ConsumableTargetPayload,
): payload is CardTargetPayload {
  return 'cardId' in payload;
}

export function applyConsumableEffect(
  def: ConsumableDefinition,
  target: ConsumableTargetPayload | undefined,
  ctx: ConsumableUseContext,
  deckOps: {
    removeCardPermanently: (cardId: string) => boolean;
    updateCard: (cardId: string, updates: Partial<Pick<Card, 'suit' | 'rank'>>) => Card | null;
    getCard: (cardId: string) => Card | undefined;
  },
): ConsumableUseResult {
  switch (def.effect.type) {
    case 'extra_hand':
      return {
        success: true,
        handsRemaining: ctx.handsRemaining + 1,
        message: '+1 el hakkı',
      };

    case 'extra_discard':
      return {
        success: true,
        discardsRemaining: ctx.discardsRemaining + 1,
        message: '+1 atış hakkı',
      };

    case 'level_up_hand': {
      if (!target || !('handType' in target)) {
        return { success: false, message: 'El tipi seçilmedi' };
      }
      return {
        success: true,
        handLevels: levelUpHand(ctx.handLevels, target.handType),
        message: 'El seviyesi yükseltildi',
      };
    }

    case 'remove_card': {
      if (!target || !isCardTarget(target)) {
        return { success: false, message: 'Kart seçilmedi' };
      }
      const removed = deckOps.removeCardPermanently(target.cardId);
      if (!removed) {
        return { success: false, message: 'Kart bulunamadı' };
      }
      return {
        success: true,
        removedCardIds: [target.cardId],
        message: 'Kart silindi',
      };
    }

    case 'change_suit': {
      if (!target || !isCardTarget(target) || !target.newSuit) {
        return { success: false, message: 'Kart veya renk seçilmedi' };
      }
      const updated = deckOps.updateCard(target.cardId, { suit: target.newSuit });
      if (!updated) {
        return { success: false, message: 'Kart bulunamadı' };
      }
      return {
        success: true,
        modifiedCardIds: [target.cardId],
        message: 'Renk değiştirildi',
      };
    }

    case 'upgrade_two_cards': {
      if (!target || !isCardTarget(target) || !target.secondCardId) {
        return { success: false, message: 'İki kart seçilmedi' };
      }
      if (target.cardId === target.secondCardId) {
        return { success: false, message: 'Farklı iki kart seç' };
      }
      const modified: string[] = [];
      for (const cardId of [target.cardId, target.secondCardId]) {
        const card = deckOps.getCard(cardId);
        if (!card) {
          return { success: false, message: 'Kart bulunamadı' };
        }
        if (card.rank >= 14) {
          return { success: false, message: 'As kartı yükseltilemez' };
        }
        const updated = deckOps.updateCard(cardId, {
          rank: (card.rank + 1) as Card['rank'],
        });
        if (!updated) {
          return { success: false, message: 'Kart güncellenemedi' };
        }
        modified.push(cardId);
      }
      return {
        success: true,
        modifiedCardIds: modified,
        message: 'Kartlar yükseltildi',
      };
    }

    default:
      return { success: false, message: 'Bilinmeyen efekt' };
  }
}

export class ConsumableInventory {
  slots: (string | null)[];

  constructor(slots?: (string | null)[]) {
    this.slots = slots ?? Array.from({ length: MAX_CONSUMABLE_SLOTS }, () => null);
  }

  hasRoom(): boolean {
    return this.slots.some((s) => s === null);
  }

  add(consumableId: string): boolean {
    const emptyIndex = this.slots.findIndex((s) => s === null);
    if (emptyIndex < 0) return false;
    this.slots[emptyIndex] = consumableId;
    return true;
  }

  getAt(index: number): ConsumableDefinition | undefined {
    const id = this.slots[index];
    if (!id) return undefined;
    return getConsumableById(id);
  }

  removeAt(index: number): string | null {
    const id = this.slots[index];
    if (!id) return null;
    this.slots[index] = null;
    return id;
  }

  ownedDefinitions(): ConsumableDefinition[] {
    return this.slots
      .filter((id): id is string => id !== null)
      .map((id) => getConsumableById(id))
      .filter((c): c is ConsumableDefinition => c !== undefined);
  }
}
