import { CONSUMABLE_CATALOG } from './consumables';
import type { ConsumableDefinition } from './consumables';
import {
  pickRandomDeckUpgrade,
  type DeckUpgradeDefinition,
  type RunUpgradeFlags,
} from './deckUpgrades';
import type { DifficultyAxes } from './difficultyAxes';
import { applyShopPrice, type Difficulty, type InterestConfig } from './difficulty';
import { HAND_LEVEL_UP_PRICE } from './handLevels';
import { ABSOLUTE_MAX_JOKER_SLOTS, JOKER_CATALOG } from './jokers';
import type { JokerDefinition, JokerManager } from './jokers';
import type { ConsumableInventory } from './consumables';
import type { RunRng } from './rng';

export const REROLL_COST = 2;
export const INTEREST_CAP = 5;
export const INTEREST_DIVISOR = 5;

export function calculateSellPrice(buyPrice: number): number {
  return Math.max(1, Math.floor(buyPrice / 2));
}

export function calculateInterest(
  money: number,
  config: InterestConfig = { cap: INTEREST_CAP, divisor: INTEREST_DIVISOR },
): number {
  return Math.min(Math.floor(money / config.divisor), config.cap);
}

export function sellJokerAt(
  slotIndex: number,
  jokerManager: JokerManager,
): { success: boolean; sellPrice: number } {
  const joker = jokerManager.removeAt(slotIndex);
  if (!joker) {
    return { success: false, sellPrice: 0 };
  }
  return { success: true, sellPrice: calculateSellPrice(joker.price) };
}

export interface JokerShopOffer {
  kind: 'joker';
  joker: JokerDefinition;
  sold: boolean;
  isCurse?: boolean;
}

export interface HandLevelShopOffer {
  kind: 'hand_level';
  price: number;
  sold: boolean;
}

export interface ConsumableShopOffer {
  kind: 'consumable';
  consumable: ConsumableDefinition;
  sold: boolean;
}

export interface DeckUpgradeShopOffer {
  kind: 'deck_upgrade';
  upgrade: DeckUpgradeDefinition;
  sold: boolean;
}

export type ShopOffer =
  | JokerShopOffer
  | HandLevelShopOffer
  | ConsumableShopOffer
  | DeckUpgradeShopOffer;

export class Shop {
  offers: ShopOffer[];

  constructor(offers: ShopOffer[]) {
    this.offers = offers;
  }

  static generateJokerOffers(
    jokerManager: JokerManager,
    rng: RunRng,
    jokerCount = 3,
  ): JokerShopOffer[] {
    const ownedIds = new Set(jokerManager.owned.map((j) => j.id));
    const pool = JOKER_CATALOG.filter((j) => !j.cursed && !ownedIds.has(j.id));
    const shuffled = rng.shuffle(pool);
    const picked = shuffled.slice(0, Math.min(jokerCount, shuffled.length));

    return picked.map((joker) => ({
      kind: 'joker' as const,
      joker,
      sold: false,
    }));
  }

  static generateCurseOffer(
    jokerManager: JokerManager,
    rng: RunRng,
  ): JokerShopOffer | null {
    const ownedIds = new Set(jokerManager.owned.map((j) => j.id));
    const pool = JOKER_CATALOG.filter((j) => j.cursed && !ownedIds.has(j.id));
    if (pool.length === 0) return null;
    const joker = rng.pick(pool);
    return { kind: 'joker', joker, sold: false, isCurse: true };
  }

  static generateConsumableOffer(rng: RunRng): ConsumableShopOffer {
    const picked = rng.pick(CONSUMABLE_CATALOG);
    return {
      kind: 'consumable',
      consumable: picked,
      sold: false,
    };
  }

  static generateDeckUpgradeOffer(
    flags: RunUpgradeFlags,
    rng: RunRng,
  ): DeckUpgradeShopOffer {
    const upgrade = pickRandomDeckUpgrade(flags, rng);
    return {
      kind: 'deck_upgrade',
      upgrade,
      sold: false,
    };
  }

  static generate(
    jokerManager: JokerManager,
    upgradeFlags: RunUpgradeFlags,
    rng: RunRng,
    difficulty: Difficulty,
    jokerCount = 3,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): Shop {
    const handLevelPrice = applyShopPrice(
      HAND_LEVEL_UP_PRICE,
      difficulty,
      axes,
      hunterShopTax,
    );
    const offers: ShopOffer[] = [
      ...Shop.generateJokerOffers(jokerManager, rng, jokerCount),
      Shop.generateConsumableOffer(rng),
      Shop.generateDeckUpgradeOffer(upgradeFlags, rng),
      {
        kind: 'hand_level',
        price: handLevelPrice,
        sold: false,
      },
    ];
    const curse = Shop.generateCurseOffer(jokerManager, rng);
    if (curse) offers.push(curse);

    return new Shop(offers);
  }

  rerollOffers(
    jokerManager: JokerManager,
    upgradeFlags: RunUpgradeFlags,
    rng: RunRng,
    difficulty: Difficulty,
    jokerCount = 3,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): void {
    const handLevelOffer = this.offers.find((o) => o.kind === 'hand_level');
    const consumableOffer = this.offers.find((o) => o.kind === 'consumable');
    const deckUpgradeOffer = this.offers.find((o) => o.kind === 'deck_upgrade');
    const curseOffer = this.offers.find(
      (o): o is JokerShopOffer => o.kind === 'joker' && !!o.isCurse,
    );
    const newJokerOffers = Shop.generateJokerOffers(jokerManager, rng, jokerCount);
    const handLevelPrice = applyShopPrice(
      HAND_LEVEL_UP_PRICE,
      difficulty,
      axes,
      hunterShopTax,
    );
    this.offers = [
      ...newJokerOffers,
      consumableOffer?.sold
        ? Shop.generateConsumableOffer(rng)
        : (consumableOffer ?? Shop.generateConsumableOffer(rng)),
      deckUpgradeOffer?.sold
        ? Shop.generateDeckUpgradeOffer(upgradeFlags, rng)
        : (deckUpgradeOffer ?? Shop.generateDeckUpgradeOffer(upgradeFlags, rng)),
      handLevelOffer ?? {
        kind: 'hand_level',
        price: handLevelPrice,
        sold: false,
      },
    ];
    if (curseOffer && !curseOffer.sold) {
      this.offers.push(curseOffer);
    } else if (!curseOffer?.sold) {
      const curse = Shop.generateCurseOffer(jokerManager, rng);
      if (curse) this.offers.push(curse);
    }
  }

  canReroll(money: number): boolean {
    return money >= REROLL_COST;
  }

  reroll(
    money: number,
    jokerManager: JokerManager,
    upgradeFlags: RunUpgradeFlags,
    rng: RunRng,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): { success: boolean; money: number } {
    if (!this.canReroll(money)) {
      return { success: false, money };
    }
    this.rerollOffers(jokerManager, upgradeFlags, rng, difficulty, 3, axes, hunterShopTax);
    return { success: true, money: money - REROLL_COST };
  }

  sellJoker(
    slotIndex: number,
    jokerManager: JokerManager,
  ): { success: boolean; sellPrice: number } {
    return sellJokerAt(slotIndex, jokerManager);
  }

  canBuyJoker(
    offerIndex: number,
    money: number,
    jokerManager: JokerManager,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): boolean {
    const offer = this.offers[offerIndex];
    if (!offer || offer.kind !== 'joker' || offer.sold) return false;
    if (!jokerManager.hasRoom()) return false;
    if (!offer.isCurse && jokerManager.owns(offer.joker.id)) return false;
    return money >= applyShopPrice(offer.joker.price, difficulty, axes, hunterShopTax);
  }

  buyJoker(
    offerIndex: number,
    money: number,
    jokerManager: JokerManager,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): { success: boolean; money: number } {
    if (!this.canBuyJoker(offerIndex, money, jokerManager, difficulty, axes, hunterShopTax)) {
      return { success: false, money };
    }

    const offer = this.offers[offerIndex] as JokerShopOffer;
    const price = applyShopPrice(offer.joker.price, difficulty, axes, hunterShopTax);
    const added = jokerManager.add(offer.joker);
    if (!added) {
      return { success: false, money };
    }

    offer.sold = true;
    return { success: true, money: money - price };
  }

  canBuyHandLevel(offerIndex: number, money: number): boolean {
    const offer = this.offers[offerIndex];
    if (!offer || offer.kind !== 'hand_level' || offer.sold) return false;
    return money >= offer.price;
  }

  buyHandLevel(offerIndex: number, money: number): { success: boolean; money: number } {
    if (!this.canBuyHandLevel(offerIndex, money)) {
      return { success: false, money };
    }

    const offer = this.offers[offerIndex] as HandLevelShopOffer;
    offer.sold = true;
    return { success: true, money: money - offer.price };
  }

  canBuyConsumable(
    offerIndex: number,
    money: number,
    inventory: ConsumableInventory,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): boolean {
    const offer = this.offers[offerIndex];
    if (!offer || offer.kind !== 'consumable' || offer.sold) return false;
    if (!inventory.hasRoom()) return false;
    return money >= applyShopPrice(offer.consumable.price, difficulty, axes, hunterShopTax);
  }

  buyConsumable(
    offerIndex: number,
    money: number,
    inventory: ConsumableInventory,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): { success: boolean; money: number; consumableId?: string } {
    if (!this.canBuyConsumable(offerIndex, money, inventory, difficulty, axes, hunterShopTax)) {
      return { success: false, money };
    }

    const offer = this.offers[offerIndex] as ConsumableShopOffer;
    const price = applyShopPrice(offer.consumable.price, difficulty, axes, hunterShopTax);
    const added = inventory.add(offer.consumable.id);
    if (!added) {
      return { success: false, money };
    }

    offer.sold = true;
    return {
      success: true,
      money: money - price,
      consumableId: offer.consumable.id,
    };
  }

  canBuyDeckUpgrade(
    offerIndex: number,
    money: number,
    flags: RunUpgradeFlags,
    currentMaxJokerSlots: number,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): boolean {
    const offer = this.offers[offerIndex];
    if (!offer || offer.kind !== 'deck_upgrade' || offer.sold) return false;
    if (offer.upgrade.effect.type === 'hand_size' && flags.handSizeUpgraded) return false;
    if (
      offer.upgrade.effect.type === 'joker_slot' &&
      (flags.jokerSlotUpgraded || currentMaxJokerSlots >= ABSOLUTE_MAX_JOKER_SLOTS)
    ) {
      return false;
    }
    return money >= applyShopPrice(offer.upgrade.price, difficulty, axes, hunterShopTax);
  }

  buyDeckUpgrade(
    offerIndex: number,
    money: number,
    difficulty: Difficulty,
    axes?: DifficultyAxes,
    hunterShopTax = 0,
  ): { success: boolean; money: number; upgrade?: DeckUpgradeDefinition } {
    const offer = this.offers[offerIndex];
    if (!offer || offer.kind !== 'deck_upgrade' || offer.sold) {
      return { success: false, money };
    }
    const price = applyShopPrice(offer.upgrade.price, difficulty, axes, hunterShopTax);
    if (money < price) {
      return { success: false, money };
    }

    offer.sold = true;
    return {
      success: true,
      money: money - price,
      upgrade: offer.upgrade,
    };
  }

  skip(): void {
    // Shop visit ends; caller advances game state.
  }
}
