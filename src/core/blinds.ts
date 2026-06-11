import blindsData from '../data/blinds.json';
import type { Card } from './deck';
import type { HandType } from './handEvaluator';

export type GlassBossEffect = {
  type: 'glass';
  weakenedHand: HandType;
  multMultiplier: number;
  description: string;
};

export type SteelBossEffect = {
  type: 'steel';
  maxSelection: number;
  description: string;
};

export type GoldBossEffect = {
  type: 'gold';
  description: string;
};

export type FlushBossEffect = {
  type: 'flush';
  weakenedHands: HandType[];
  multMultiplier: number;
  description: string;
};

export type AceBossEffect = {
  type: 'ace';
  description: string;
};

export type SpeedBossEffect = {
  type: 'speed';
  description: string;
};

export type BossEffect =
  | GlassBossEffect
  | SteelBossEffect
  | GoldBossEffect
  | FlushBossEffect
  | AceBossEffect
  | SpeedBossEffect;

export interface BlindDefinition {
  id: string;
  name: string;
  targetScore: number;
  rewardMoney: number;
  handsLimit: number;
  discardsLimit: number;
  bossEffect?: BossEffect;
  ante?: number;
  blindType?: 'small' | 'big' | 'boss';
}

export interface BlindTemplate {
  id: string;
  name: string;
  baseTargetScore: number;
  baseRewardMoney: number;
  handsLimit: number;
  discardsLimit: number;
  bossEffect?: BossEffect;
}

export interface BlindsDataFile {
  blindTemplates: {
    small: BlindTemplate;
    big: BlindTemplate;
  };
  bossTemplates: Record<string, BlindTemplate>;
}

export interface AnteConfig {
  totalAntes: number;
  blindsPerAnte: number;
  anteTargetMultiplier: number;
  rewardBonusPerAnte: number;
  bossOrder: string[];
}

const blindsFile = blindsData as BlindsDataFile;

export const DEFAULT_MAX_SELECTION = 5;

export function isBossBlind(blind: BlindDefinition): boolean {
  return blind.bossEffect !== undefined;
}

export function getBossRuleText(blind: BlindDefinition): string | null {
  return blind.bossEffect?.description ?? null;
}

export function getMaxSelection(blind: BlindDefinition, defaultMax = DEFAULT_MAX_SELECTION): number {
  if (blind.bossEffect?.type === 'steel') {
    return blind.bossEffect.maxSelection;
  }
  return defaultMax;
}

export function getBossPlayBlockReason(
  blind: BlindDefinition,
  selectedCards: Card[],
): string | null {
  if (blind.bossEffect?.type === 'ace') {
    if (selectedCards.some((c) => c.rank === 14)) {
      return 'As Boss: As içeren el oynanamaz';
    }
  }
  return null;
}

export function isSkippableBlind(blind: BlindDefinition): boolean {
  return blind.blindType === 'small';
}

function scaleValue(base: number, anteIndex: number, multiplier: number): number {
  return Math.round(base * multiplier ** anteIndex);
}

export interface RunScalingOptions {
  difficultyMult: number;
  scoreAxisMult: number;
  modeMult: number;
  bossAxisBonus: number;
}

export function defaultRunScaling(difficultyMult = 1): RunScalingOptions {
  return {
    difficultyMult,
    scoreAxisMult: 1,
    modeMult: 1,
    bossAxisBonus: 0,
  };
}

function resolveTargetMultiplier(
  scaling: RunScalingOptions,
  blindType: 'small' | 'big' | 'boss',
): number {
  let mult = scaling.difficultyMult * scaling.scoreAxisMult * scaling.modeMult;
  if (blindType === 'boss') {
    mult *= 1 + scaling.bossAxisBonus;
  }
  return mult;
}

function buildBlindFromTemplate(
  template: BlindTemplate,
  ante: number,
  anteIndex: number,
  config: AnteConfig,
  blindType: 'small' | 'big' | 'boss',
  uniqueId: string,
  scaling: RunScalingOptions,
): BlindDefinition {
  const rewardBonus = config.rewardBonusPerAnte * anteIndex;
  const targetScoreMultiplier = resolveTargetMultiplier(scaling, blindType);
  return {
    id: uniqueId,
    name: template.name,
    targetScore: Math.round(
      scaleValue(template.baseTargetScore, anteIndex, config.anteTargetMultiplier) *
        targetScoreMultiplier,
    ),
    rewardMoney: template.baseRewardMoney + rewardBonus,
    handsLimit: template.handsLimit,
    discardsLimit: template.discardsLimit,
    bossEffect: template.bossEffect,
    ante,
    blindType,
  };
}

/** Generate the full run blind list: totalAntes × blindsPerAnte (default 3×3 = 9). */
export function generateRunBlinds(
  config: AnteConfig,
  scaling: RunScalingOptions = defaultRunScaling(1),
): BlindDefinition[] {
  const blinds: BlindDefinition[] = [];
  const { blindTemplates, bossTemplates } = blindsFile;

  for (let anteIndex = 0; anteIndex < config.totalAntes; anteIndex += 1) {
    const ante = anteIndex + 1;
    const bossKey = config.bossOrder[anteIndex % config.bossOrder.length];
    const bossTemplate = bossTemplates[bossKey];
    if (!bossTemplate) {
      throw new Error(`Bilinmeyen boss şablonu: ${bossKey}`);
    }

    blinds.push(
      buildBlindFromTemplate(
        blindTemplates.small,
        ante,
        anteIndex,
        config,
        'small',
        `ante${ante}_small`,
        scaling,
      ),
    );
    blinds.push(
      buildBlindFromTemplate(
        blindTemplates.big,
        ante,
        anteIndex,
        config,
        'big',
        `ante${ante}_big`,
        scaling,
      ),
    );
    blinds.push(
      buildBlindFromTemplate(
        bossTemplate,
        ante,
        anteIndex,
        config,
        'boss',
        `ante${ante}_${bossKey}`,
        scaling,
      ),
    );
  }

  return blinds;
}

export class BlindManager {
  private blinds: BlindDefinition[];
  private blindIndex = 0;
  accumulatedRunScore = 0;

  constructor(blinds: BlindDefinition[]) {
    this.blinds = blinds;
  }

  get currentBlind(): BlindDefinition {
    return this.blinds[this.blindIndex];
  }

  get currentBlindIndex(): number {
    return this.blindIndex;
  }

  get totalBlinds(): number {
    return this.blinds.length;
  }

  get isRunComplete(): boolean {
    return this.blindIndex >= this.blinds.length;
  }

  /** Advance after blind win. Returns true when all blinds are cleared. */
  advance(): boolean {
    this.blindIndex += 1;
    return this.isRunComplete;
  }

  reset(): void {
    this.blindIndex = 0;
    this.accumulatedRunScore = 0;
  }

  restore(blindIndex: number, accumulatedRunScore: number): void {
    this.blindIndex = blindIndex;
    this.accumulatedRunScore = accumulatedRunScore;
  }
}
