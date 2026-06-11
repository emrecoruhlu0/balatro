import antesData from '../data/antes.json';
import {
  BlindManager,
  generateRunBlinds,
  type AnteConfig,
  type BlindDefinition,
} from './blinds';
import {
  getBossAxisBonus,
  getScoreAxisMultiplier,
  type DifficultyAxes,
} from './difficultyAxes';
import { getTargetScoreMultiplier, type Difficulty } from './difficulty';
import { getModeTargetMultiplier, type GameMode } from './gameMode';
import type { RunRng } from './rng';
import { defaultRunScaling, type RunScalingOptions } from './blinds';

export type { AnteConfig };

export type BlindTypeWithinAnte = 'small' | 'big' | 'boss';

export class AnteManager {
  private config: AnteConfig;
  private blindManager: BlindManager;
  private bossOrder: string[];

  constructor(
    config: AnteConfig = antesData as AnteConfig,
    difficulty: Difficulty = 'normal',
    rng?: RunRng,
    bossOrder?: string[],
    gameMode: GameMode = 'standard',
    axes?: DifficultyAxes,
  ) {
    this.config = config;
    this.bossOrder = bossOrder ?? (rng ? rng.shuffle(config.bossOrder) : [...config.bossOrder]);
    const runConfig: AnteConfig = { ...config, bossOrder: this.bossOrder };
    const scaling: RunScalingOptions = {
      ...defaultRunScaling(getTargetScoreMultiplier(difficulty)),
      scoreAxisMult: axes ? getScoreAxisMultiplier(axes) : 1,
      modeMult: getModeTargetMultiplier(gameMode),
      bossAxisBonus: axes ? getBossAxisBonus(axes) : 0,
    };
    this.blindManager = new BlindManager(generateRunBlinds(runConfig, scaling));
  }

  getBossOrder(): string[] {
    return [...this.bossOrder];
  }

  restoreProgress(blindIndex: number, accumulatedRunScore: number): void {
    this.blindManager.restore(blindIndex, accumulatedRunScore);
  }

  get totalAntes(): number {
    return this.config.totalAntes;
  }

  get blindsPerAnte(): number {
    return this.config.blindsPerAnte;
  }

  get currentAnte(): number {
    return Math.floor(this.blindManager.currentBlindIndex / this.config.blindsPerAnte) + 1;
  }

  get blindIndexWithinAnte(): number {
    return this.blindManager.currentBlindIndex % this.config.blindsPerAnte;
  }

  get blindTypeWithinAnte(): BlindTypeWithinAnte {
    const types: BlindTypeWithinAnte[] = ['small', 'big', 'boss'];
    return types[this.blindIndexWithinAnte];
  }

  get blindNumberWithinAnte(): number {
    return this.blindIndexWithinAnte + 1;
  }

  get globalBlindNumber(): number {
    return this.blindManager.currentBlindIndex + 1;
  }

  get totalBlinds(): number {
    return this.blindManager.totalBlinds;
  }

  get currentBlind(): BlindDefinition {
    return this.blindManager.currentBlind;
  }

  get currentBlindIndex(): number {
    return this.blindManager.currentBlindIndex;
  }

  get isRunComplete(): boolean {
    return this.blindManager.isRunComplete;
  }

  get accumulatedRunScore(): number {
    return this.blindManager.accumulatedRunScore;
  }

  /** Antes fully cleared (boss beaten and advanced past). */
  get antesCompleted(): number {
    const idx = this.blindManager.currentBlindIndex;
    if (idx === 0) return 0;
    if (idx % this.config.blindsPerAnte === 0) {
      return idx / this.config.blindsPerAnte;
    }
    return Math.floor(idx / this.config.blindsPerAnte);
  }

  getProgressLabel(): string {
    return `Ante ${this.currentAnte}/${this.totalAntes}`;
  }

  getBlindLabel(): string {
    return `${this.currentBlind.name} (${this.blindNumberWithinAnte}/${this.config.blindsPerAnte})`;
  }

  advance(): boolean {
    return this.blindManager.advance();
  }

  addAccumulatedScore(score: number): void {
    this.blindManager.accumulatedRunScore += score;
  }

  reset(): void {
    this.blindManager.reset();
  }
}
