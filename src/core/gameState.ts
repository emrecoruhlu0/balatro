import { AnteManager } from './anteManager';
import {
  DEFAULT_MAX_SELECTION,
  getBossPlayBlockReason,
  getMaxSelection,
  isSkippableBlind,
} from './blinds';
import {
  CONTRACT_REWARD_MULT,
  CONTRACT_TARGET_MULT,
  type ContractChoice,
} from './contracts';
import {
  axesFromPreset,
  type DifficultyAxes,
} from './difficultyAxes';
import { getInterestConfig, getStartingMoney, type Difficulty } from './difficulty';
import {
  applyStoneToDeck,
  countDebuff,
  pickRandomHunterDebuff,
  type HunterDebuffType,
} from './hunterDebuffs';
import { type GameMode } from './gameMode';
import { RunRng } from './rng';
import {
  applyRiskyContractReward,
  applyTagReward,
  pickRandomTag,
  type TagDefinition,
} from './tags';
import { Deck, type Card } from './deck';
import type { HandType } from './handEvaluator';
import {
  createDefaultHandLevels,
  levelUpHand,
  type HandLevels,
} from './handLevels';
import {
  applyConsumableEffect,
  ConsumableInventory,
  type ConsumableDefinition,
  type ConsumableTargetPayload,
} from './consumables';
import { getBlindBonuses, JokerManager, MAX_JOKER_SLOTS } from './jokers';
import { calculateInterest, sellJokerAt } from './shop';
import {
  applyDeckUpgrade,
  type DeckUpgradeDefinition,
  type RunUpgradeFlags,
} from './deckUpgrades';

export const DEFAULT_HAND_SIZE = 8;
/** @deprecated Use GameState.handSize */
export const HAND_SIZE = DEFAULT_HAND_SIZE;
export const MIN_PLAY = 1;
export const MAX_PLAY = DEFAULT_MAX_SELECTION;

export type BlindOutcome = 'playing' | 'won' | 'lost' | 'run_complete';

export interface RunOptions {
  difficulty?: Difficulty;
  seed?: string;
  gameMode?: GameMode;
  axes?: DifficultyAxes;
  useCustomAxes?: boolean;
}

export interface RunStats {
  moneyEarned: number;
  blindsBeaten: number;
  jokersCollected: number;
  moneySpent: number;
  bossesBeaten: string[];
  bestHandScore: number;
  bestHandType?: HandType;
  bestHandMult: number;
  antesCompleted?: number;
  totalAntes?: number;
  currentAnte?: number;
}

export class GameState {
  difficulty: Difficulty;
  gameMode: GameMode;
  axes: DifficultyAxes;
  seed: string;
  rng: RunRng;
  deck: Deck;
  hand: Card[] = [];
  selectedIds: Set<string> = new Set();
  anteManager: AnteManager;
  jokerManager = new JokerManager();
  consumableInventory = new ConsumableInventory();
  handLevels: HandLevels = createDefaultHandLevels();
  handSize = DEFAULT_HAND_SIZE;
  maxJokerSlots = MAX_JOKER_SLOTS;
  runUpgradeFlags: RunUpgradeFlags = {
    handSizeUpgraded: false,
    jokerSlotUpgraded: false,
  };
  runScore = 0;
  money = 0;
  handsRemaining = 0;
  discardsRemaining = 0;
  handsPlayedThisBlind = 0;
  blindOutcome: BlindOutcome = 'playing';
  lastReward = 0;
  currentSkipTag: TagDefinition | null = null;
  contractChoice: ContractChoice | null = null;
  contractTargetMult = 1;
  contractRewardMult = 1;
  hunterDebuffs: HunterDebuffType[] = [];
  stats: RunStats = {
    moneyEarned: 0,
    blindsBeaten: 0,
    jokersCollected: 0,
    moneySpent: 0,
    bossesBeaten: [],
    bestHandScore: 0,
    bestHandMult: 0,
  };

  constructor(options: RunOptions = {}) {
    this.difficulty = options.difficulty ?? 'normal';
    this.gameMode = options.gameMode ?? 'standard';
    this.axes =
      options.useCustomAxes && options.axes
        ? options.axes
        : axesFromPreset(this.difficulty);
    this.rng = new RunRng(options.seed);
    this.seed = this.rng.seed;
    this.anteManager = new AnteManager(
      undefined,
      this.difficulty,
      this.rng,
      undefined,
      this.gameMode,
      this.axes,
    );
    this.deck = new Deck();
    this.money = getStartingMoney(this.difficulty, this.axes);
    this.startBlind();
  }

  get hunterShopTax(): number {
    return countDebuff(this.hunterDebuffs, 'shop_tax');
  }

  getEffectiveTargetScore(): number {
    return Math.round(
      this.anteManager.currentBlind.targetScore * this.contractTargetMult,
    );
  }

  /** Leaderboard / koşu toplamı: geçilen blind skorları + bu blind. */
  getTotalRunScore(): number {
    return this.anteManager.accumulatedRunScore + this.runScore;
  }

  applyContract(choice: ContractChoice): string {
    this.contractChoice = choice;
    this.contractTargetMult = CONTRACT_TARGET_MULT[choice];
    this.contractRewardMult = CONTRACT_REWARD_MULT[choice];
    if (choice === 'risky') {
      return applyRiskyContractReward(this);
    }
    return 'Güvenli sözleşme: düşük hedef, düşük ödül';
  }

  clearContract(): void {
    this.contractChoice = null;
    this.contractTargetMult = 1;
    this.contractRewardMult = 1;
  }

  onBossDefeated(): string | null {
    if (this.gameMode !== 'boss_hunt') return null;
    const debuff = pickRandomHunterDebuff(this.hunterDebuffs, this.rng);
    this.hunterDebuffs.push(debuff.type);
    if (debuff.type === 'add_stone') {
      applyStoneToDeck(this.deck);
    }
    return debuff.label;
  }

  get ownedJokers() {
    return this.jokerManager.owned;
  }

  get ownedConsumables() {
    return this.consumableInventory.slots.map((id, i) => ({
      slotIndex: i,
      consumable: id ? this.consumableInventory.getAt(i) : undefined,
    }));
  }

  get maxSelectable(): number {
    return getMaxSelection(this.anteManager.currentBlind, MAX_PLAY);
  }

  startBlind(): void {
    const blind = this.anteManager.currentBlind;
    const { extraHands, extraDiscards } = getBlindBonuses(this.jokerManager);
    const hunterDiscardPenalty = countDebuff(this.hunterDebuffs, 'lose_discard');
    this.runScore = 0;
    this.handsRemaining = blind.handsLimit + extraHands;
    this.discardsRemaining = Math.max(
      0,
      blind.discardsLimit + extraDiscards - hunterDiscardPenalty,
    );
    this.handsPlayedThisBlind = 0;
    this.blindOutcome = 'playing';
    this.lastReward = 0;
    this.clearContract();
    this.rollSkipTagForCurrentBlind();
    this.deck.reset();
    this.hand = [];
    this.selectedIds.clear();
    this.dealHand();
  }

  rollSkipTagForCurrentBlind(): void {
    if (this.canSkipCurrentBlind()) {
      this.currentSkipTag = pickRandomTag(this.rng);
    } else {
      this.currentSkipTag = null;
    }
  }

  canSkipCurrentBlind(): boolean {
    return isSkippableBlind(this.anteManager.currentBlind);
  }

  getPlayBlockReason(): string | null {
    return getBossPlayBlockReason(
      this.anteManager.currentBlind,
      this.getSelectedCards(),
    );
  }

  skipCurrentBlind(): { success: boolean; message: string; runComplete: boolean } {
    if (!this.canSkipCurrentBlind() || !this.currentSkipTag) {
      return { success: false, message: 'Bu blind atlanamaz', runComplete: false };
    }

    const message = applyTagReward(this.currentSkipTag, this);
    this.currentSkipTag = null;
    const runComplete = this.anteManager.advance();
    if (runComplete) {
      this.blindOutcome = 'run_complete';
      this.syncJokerStats();
      return { success: true, message, runComplete: true };
    }
    this.startBlind();
    return { success: true, message, runComplete: false };
  }

  dealHand(): void {
    const needed = this.handSize - this.hand.length;
    if (needed > 0) {
      this.hand.push(...this.deck.draw(needed));
    }
    this.selectedIds.clear();
  }

  toggleSelect(cardId: string): boolean {
    if (this.blindOutcome !== 'playing') return false;
    if (this.selectedIds.has(cardId)) {
      this.selectedIds.delete(cardId);
      return true;
    }
    if (this.selectedIds.size >= this.maxSelectable) {
      return false;
    }
    this.selectedIds.add(cardId);
    return true;
  }

  getSelectedCards(): Card[] {
    return this.hand.filter((c) => this.selectedIds.has(c.id));
  }

  canPlay(): boolean {
    return (
      this.blindOutcome === 'playing' &&
      this.handsRemaining > 0 &&
      this.selectedIds.size >= MIN_PLAY &&
      this.selectedIds.size <= this.maxSelectable &&
      !this.getPlayBlockReason()
    );
  }

  canDiscard(): boolean {
    return (
      this.blindOutcome === 'playing' &&
      this.discardsRemaining > 0 &&
      this.selectedIds.size >= MIN_PLAY &&
      this.selectedIds.size <= this.maxSelectable
    );
  }

  playHand(score: number, playedIds: string[]): void {
    if (!this.canPlay()) return;

    this.runScore += score;
    this.handsRemaining -= 1;
    this.handsPlayedThisBlind += 1;
    this.removeCardsAndDraw(playedIds);
    this.checkBlindEnd();
  }

  discardSelected(): boolean {
    if (!this.canDiscard()) return false;

    const discardedIds = [...this.selectedIds];
    this.discardsRemaining -= 1;
    this.removeCardsAndDraw(discardedIds);
    return true;
  }

  private removeCardsAndDraw(removedIds: string[]): void {
    this.hand = this.hand.filter((c) => !removedIds.includes(c.id));
    this.selectedIds.clear();
    const drawCount = this.handSize - this.hand.length;
    if (drawCount > 0) {
      this.hand.push(...this.deck.draw(drawCount));
    }
  }

  recordSpending(amount: number): void {
    if (amount > 0) {
      this.stats.moneySpent += amount;
    }
  }

  recordHandPlayed(handType: HandType, handScore: number, handMult: number): void {
    if (handScore > this.stats.bestHandScore) {
      this.stats.bestHandScore = handScore;
      this.stats.bestHandType = handType;
    }
    if (handMult > this.stats.bestHandMult) {
      this.stats.bestHandMult = handMult;
    }
  }

  checkBlindEnd(): void {
    const blind = this.anteManager.currentBlind;
    const targetScore = this.getEffectiveTargetScore();
    if (this.runScore >= targetScore) {
      this.blindOutcome = 'won';
      this.lastReward = Math.round(blind.rewardMoney * this.contractRewardMult);
      this.money += this.lastReward;
      this.stats.moneyEarned += this.lastReward;
      this.stats.blindsBeaten += 1;
      if (blind.bossEffect?.type) {
        this.stats.bossesBeaten.push(blind.bossEffect.type);
        this.onBossDefeated();
      }
      return;
    }
    if (this.handsRemaining <= 0) {
      this.blindOutcome = 'lost';
    }
  }

  syncJokerStats(): void {
    this.stats.jokersCollected = Math.max(
      this.stats.jokersCollected,
      this.jokerManager.owned.length,
    );
  }

  upgradeHandLevel(handType: HandType): void {
    this.handLevels = levelUpHand(this.handLevels, handType);
  }

  applyDeckUpgrade(
    upgrade: DeckUpgradeDefinition,
    targetCardId?: string,
  ): { success: boolean; message?: string; needsCardTarget?: boolean } {
    const { result, outcome } = applyDeckUpgrade(upgrade, {
      deck: this.deck,
      handSize: this.handSize,
      maxJokerSlots: this.maxJokerSlots,
      flags: this.runUpgradeFlags,
    }, targetCardId);

    if (!result.success) {
      return result;
    }

    this.handSize = outcome.handSize;
    this.maxJokerSlots = outcome.maxJokerSlots;
    this.runUpgradeFlags = outcome.flags;
    this.jokerManager.setMaxSlots(this.maxJokerSlots);

    if (targetCardId && upgrade.effect.type === 'enhance_card') {
      const handCard = this.hand.find((c) => c.id === targetCardId);
      const updated = this.deck.findInRunDeck(targetCardId);
      if (handCard && updated?.enhancement) {
        handCard.enhancement = { ...updated.enhancement };
      }
    }

    return result;
  }

  addConsumable(consumableId: string): boolean {
    return this.consumableInventory.add(consumableId);
  }

  useConsumable(
    slotIndex: number,
    target?: ConsumableTargetPayload,
  ): {
    success: boolean;
    message?: string;
    needsRedraw?: boolean;
  } {
    if (this.blindOutcome !== 'playing') {
      return { success: false, message: 'Blind bitmiş' };
    }

    const def = this.consumableInventory.getAt(slotIndex);
    if (!def) {
      return { success: false, message: 'Slot boş' };
    }

    const result = applyConsumableEffect(
      def,
      target,
      {
        handsRemaining: this.handsRemaining,
        discardsRemaining: this.discardsRemaining,
        handLevels: this.handLevels,
      },
      {
        removeCardPermanently: (cardId) => {
          const inHand = this.hand.some((c) => c.id === cardId);
          if (!inHand) return false;
          const ok = this.deck.removeCardPermanently(cardId);
          if (ok) {
            this.hand = this.hand.filter((c) => c.id !== cardId);
            this.selectedIds.delete(cardId);
          }
          return ok;
        },
        updateCard: (cardId, updates) => {
          const updated = this.deck.updateCard(cardId, updates);
          if (!updated) return null;
          const handCard = this.hand.find((c) => c.id === cardId);
          if (handCard) {
            if (updates.suit !== undefined) handCard.suit = updates.suit;
            if (updates.rank !== undefined) handCard.rank = updates.rank;
          }
          return updated;
        },
        getCard: (cardId) =>
          this.hand.find((c) => c.id === cardId) ?? this.deck.findInRunDeck(cardId),
      },
    );

    if (!result.success) {
      return { success: false, message: result.message };
    }

    if (result.handsRemaining !== undefined) {
      this.handsRemaining = result.handsRemaining;
    }
    if (result.discardsRemaining !== undefined) {
      this.discardsRemaining = result.discardsRemaining;
    }
    if (result.handLevels !== undefined) {
      this.handLevels = result.handLevels;
    }

    this.consumableInventory.removeAt(slotIndex);
    return {
      success: true,
      message: result.message,
      needsRedraw: !!(result.removedCardIds?.length || result.modifiedCardIds?.length),
    };
  }

  canUseConsumable(def: ConsumableDefinition): boolean {
    if (this.blindOutcome !== 'playing') return false;
    if (def.effect.type === 'upgrade_two_cards' && this.hand.length < 2) return false;
    if (
      (def.effect.type === 'remove_card' ||
        def.effect.type === 'change_suit' ||
        def.effect.type === 'upgrade_two_cards') &&
      this.hand.length < 1
    ) {
      return false;
    }
    return true;
  }

  sellJoker(slotIndex: number): { success: boolean; sellPrice: number } {
    const result = sellJokerAt(slotIndex, this.jokerManager);
    if (!result.success) return result;
    this.money += result.sellPrice;
    this.stats.moneyEarned += result.sellPrice;
    return result;
  }

  /** Apply interest bonus when leaving shop. Returns amount earned. */
  applyInterest(): number {
    const config = getInterestConfig(this.difficulty, this.axes);
    const bonus = calculateInterest(this.money, config);
    if (bonus <= 0) return 0;
    this.money += bonus;
    this.stats.moneyEarned += bonus;
    return bonus;
  }

  /** Advance to next blind after shop. Returns true when the full run is complete. */
  proceedAfterShop(): boolean {
    return this.resetForNextBlind();
  }

  /** Advance to next blind after win. Returns true when the full run is complete. */
  resetForNextBlind(): boolean {
    this.anteManager.addAccumulatedScore(this.runScore);
    const runComplete = this.anteManager.advance();
    if (runComplete) {
      this.blindOutcome = 'run_complete';
      this.syncJokerStats();
      return true;
    }
    this.startBlind();
    return false;
  }
}
