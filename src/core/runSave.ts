import type { ContractChoice } from './contracts';
import type { DifficultyAxes } from './difficultyAxes';
import type { Difficulty } from './difficulty';
import type { GameMode } from './gameMode';
import type { HunterDebuffType } from './hunterDebuffs';
import type { Card } from './deck';
import { Deck } from './deck';
import { DECK_UPGRADE_CATALOG } from './deckUpgrades';
import type { RunUpgradeFlags } from './deckUpgrades';
import {
  GameState,
  type BlindOutcome,
  type RunStats,
} from './gameState';
import type { HandLevels } from './handLevels';
import { getJokerById } from './jokers';
import { JokerManager } from './jokers';
import { ConsumableInventory } from './consumables';
import { getConsumableById } from './consumables';
import { AnteManager } from './anteManager';
import { RunRng } from './rng';
import { Shop, type ShopOffer } from './shop';
import type { TagType } from './tags';
import { getTagDefinition } from './tags';

export const RUN_SAVE_VERSION = 2;
const STORAGE_KEY = 'balatro_run_save_v2';

export type RunScene = 'game' | 'shop';

type SerializedShopOffer =
  | { kind: 'joker'; jokerId: string; sold: boolean; isCurse?: boolean }
  | { kind: 'hand_level'; price: number; sold: boolean }
  | { kind: 'consumable'; consumableId: string; sold: boolean }
  | { kind: 'deck_upgrade'; upgradeId: string; sold: boolean };

export interface RunSaveData {
  version: number;
  scene: RunScene;
  savedAt: number;
  difficulty: Difficulty;
  gameMode: GameMode;
  axes: DifficultyAxes;
  hunterDebuffs: HunterDebuffType[];
  contractChoice: ContractChoice | null;
  contractTargetMult: number;
  contractRewardMult: number;
  seed: string;
  rngState: number;
  bossOrder: string[];
  blindIndex: number;
  accumulatedRunScore: number;
  runDeck: Card[];
  drawPileIds: string[];
  hand: Card[];
  selectedIds: string[];
  jokerIds: string[];
  maxJokerSlots: number;
  consumableSlots: (string | null)[];
  handLevels: HandLevels;
  handSize: number;
  runUpgradeFlags: RunUpgradeFlags;
  money: number;
  runScore: number;
  handsRemaining: number;
  discardsRemaining: number;
  handsPlayedThisBlind: number;
  blindOutcome: BlindOutcome;
  lastReward: number;
  currentSkipTagId: string | null;
  stats: RunStats;
  shopOffers?: SerializedShopOffer[];
}

export interface LoadedRunSave {
  state: GameState;
  scene: RunScene;
  shop?: Shop;
}

function serializeShopOffers(offers: ShopOffer[]): SerializedShopOffer[] {
  return offers.map((offer) => {
    switch (offer.kind) {
      case 'joker':
        return {
          kind: 'joker',
          jokerId: offer.joker.id,
          sold: offer.sold,
          isCurse: offer.isCurse,
        };
      case 'hand_level':
        return { kind: 'hand_level', price: offer.price, sold: offer.sold };
      case 'consumable':
        return { kind: 'consumable', consumableId: offer.consumable.id, sold: offer.sold };
      case 'deck_upgrade':
        return { kind: 'deck_upgrade', upgradeId: offer.upgrade.id, sold: offer.sold };
    }
  });
}

function deserializeShopOffers(serialized: SerializedShopOffer[]): ShopOffer[] {
  const offers: ShopOffer[] = [];
  for (const item of serialized) {
    switch (item.kind) {
      case 'joker': {
        const joker = getJokerById(item.jokerId);
        if (joker) {
          offers.push({
            kind: 'joker',
            joker,
            sold: item.sold,
            isCurse: item.isCurse,
          });
        }
        break;
      }
      case 'hand_level':
        offers.push({ kind: 'hand_level', price: item.price, sold: item.sold });
        break;
      case 'consumable': {
        const consumable = getConsumableById(item.consumableId);
        if (consumable) offers.push({ kind: 'consumable', consumable, sold: item.sold });
        break;
      }
      case 'deck_upgrade': {
        const upgrade = DECK_UPGRADE_CATALOG.find((u) => u.id === item.upgradeId);
        if (upgrade) offers.push({ kind: 'deck_upgrade', upgrade, sold: item.sold });
        break;
      }
    }
  }
  return offers;
}

function buildSavePayload(
  state: GameState,
  scene: RunScene,
  shop?: Shop,
): RunSaveData {
  const deckSnap = state.deck.exportSnapshot();
  const am = state.anteManager;
  const tagId = state.currentSkipTag?.id ?? null;

  return {
    version: RUN_SAVE_VERSION,
    scene,
    savedAt: Date.now(),
    difficulty: state.difficulty,
    gameMode: state.gameMode,
    axes: { ...state.axes },
    hunterDebuffs: [...state.hunterDebuffs],
    contractChoice: state.contractChoice,
    contractTargetMult: state.contractTargetMult,
    contractRewardMult: state.contractRewardMult,
    seed: state.seed,
    rngState: state.rng.getInternalState(),
    bossOrder: am.getBossOrder(),
    blindIndex: am.currentBlindIndex,
    accumulatedRunScore: am.accumulatedRunScore,
    runDeck: deckSnap.runDeck,
    drawPileIds: deckSnap.drawPileIds,
    hand: state.hand.map((c) => ({
      ...c,
      enhancement: c.enhancement ? { ...c.enhancement } : undefined,
    })),
    selectedIds: [...state.selectedIds],
    jokerIds: state.jokerManager.getOwnedIds(),
    maxJokerSlots: state.maxJokerSlots,
    consumableSlots: [...state.consumableInventory.slots],
    handLevels: { ...state.handLevels },
    handSize: state.handSize,
    runUpgradeFlags: { ...state.runUpgradeFlags },
    money: state.money,
    runScore: state.runScore,
    handsRemaining: state.handsRemaining,
    discardsRemaining: state.discardsRemaining,
    handsPlayedThisBlind: state.handsPlayedThisBlind,
    blindOutcome: state.blindOutcome,
    lastReward: state.lastReward,
    currentSkipTagId: tagId,
    stats: { ...state.stats, bossesBeaten: [...state.stats.bossesBeaten] },
    shopOffers: shop ? serializeShopOffers(shop.offers) : undefined,
  };
}

function writeSave(data: RunSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function hasRunSave(): boolean {
  try {
    return !!localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

export function clearRunSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function saveRunInGame(state: GameState): void {
  writeSave(buildSavePayload(state, 'game'));
}

export function saveRunInShop(state: GameState, shop: Shop): void {
  writeSave(buildSavePayload(state, 'shop', shop));
}

export function loadRunSave(): LoadedRunSave | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw) as RunSaveData;
    if (data.version !== RUN_SAVE_VERSION) {
      clearRunSave();
      return null;
    }

    const state = restoreGameState(data);
    if (!state) {
      clearRunSave();
      return null;
    }

    const shop =
      data.scene === 'shop' && data.shopOffers
        ? new Shop(deserializeShopOffers(data.shopOffers))
        : undefined;

    return { state, scene: data.scene, shop };
  } catch {
    clearRunSave();
    return null;
  }
}

function restoreGameState(data: RunSaveData): GameState | null {
  const rng = new RunRng(data.seed, data.rngState);
  const anteManager = new AnteManager(
    undefined,
    data.difficulty,
    undefined,
    data.bossOrder,
    data.gameMode ?? 'standard',
    data.axes,
  );
  anteManager.restoreProgress(data.blindIndex, data.accumulatedRunScore);

  const state = Object.create(GameState.prototype) as GameState;
  state.difficulty = data.difficulty;
  state.gameMode = data.gameMode ?? 'standard';
  state.axes = data.axes ?? { score: 1, economy: 1, boss: 1 };
  state.hunterDebuffs = [...(data.hunterDebuffs ?? [])];
  state.contractChoice = data.contractChoice ?? null;
  state.contractTargetMult = data.contractTargetMult ?? 1;
  state.contractRewardMult = data.contractRewardMult ?? 1;
  state.seed = data.seed;
  state.rng = rng;
  state.deck = Deck.fromSnapshot({ runDeck: data.runDeck, drawPileIds: data.drawPileIds });
  state.hand = data.hand.map((c) => ({
    ...c,
    enhancement: c.enhancement ? { ...c.enhancement } : undefined,
  }));
  state.selectedIds = new Set(data.selectedIds);
  state.anteManager = anteManager;
  state.jokerManager = JokerManager.fromOwnedIds(data.jokerIds, data.maxJokerSlots);
  state.consumableInventory = new ConsumableInventory(data.consumableSlots);
  state.handLevels = { ...data.handLevels };
  state.handSize = data.handSize;
  state.maxJokerSlots = data.maxJokerSlots;
  state.runUpgradeFlags = { ...data.runUpgradeFlags };
  state.runScore = data.runScore;
  state.money = data.money;
  state.handsRemaining = data.handsRemaining;
  state.discardsRemaining = data.discardsRemaining;
  state.handsPlayedThisBlind = data.handsPlayedThisBlind;
  state.blindOutcome = data.blindOutcome;
  state.lastReward = data.lastReward;
  state.currentSkipTag = data.currentSkipTagId
    ? getTagDefinition(data.currentSkipTagId as TagType)
    : null;
  state.stats = {
    ...data.stats,
    bossesBeaten: [...data.stats.bossesBeaten],
  };

  return state;
}
