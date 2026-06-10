import achievementsData from '../data/achievements.json';
import type { Difficulty } from './difficulty';
import type { HandType } from './handEvaluator';
import type { GameState } from './gameState';

const STORAGE_KEY = 'balatro_achievements_v1';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: 'run' | 'boss' | 'hand' | 'lifetime';
  hidden?: boolean;
}

export interface PersistentStats {
  totalRuns: number;
  totalWins: number;
  totalBlindsBeaten: number;
  totalBossesBeaten: number;
  unlockedIds: string[];
}

export interface AchievementUnlock {
  id: string;
  name: string;
  description: string;
}

export interface RunEndContext {
  victory: boolean;
  difficulty: Difficulty;
  moneySpent: number;
  jokersCollected: number;
  bossesBeatenThisRun: string[];
  bestHandScore: number;
  bestHandType?: HandType;
  bestHandMult: number;
  blindsBeatenThisRun: number;
}

export interface MidRunContext {
  jokersCollected: number;
  bestHandScore: number;
  bestHandType?: HandType;
  bestHandMult: number;
  bossesBeatenThisRun: string[];
}

const ACHIEVEMENTS = achievementsData as AchievementDefinition[];

const DEFAULT_STATS: PersistentStats = {
  totalRuns: 0,
  totalWins: 0,
  totalBlindsBeaten: 0,
  totalBossesBeaten: 0,
  unlockedIds: [],
};

function loadRawStats(): PersistentStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS, unlockedIds: [] };
    const parsed = JSON.parse(raw) as Partial<PersistentStats>;
    return {
      totalRuns: parsed.totalRuns ?? 0,
      totalWins: parsed.totalWins ?? 0,
      totalBlindsBeaten: parsed.totalBlindsBeaten ?? 0,
      totalBossesBeaten: parsed.totalBossesBeaten ?? 0,
      unlockedIds: Array.isArray(parsed.unlockedIds) ? [...parsed.unlockedIds] : [],
    };
  } catch {
    return { ...DEFAULT_STATS, unlockedIds: [] };
  }
}

function saveRawStats(stats: PersistentStats): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

export function getAchievementDefinitions(): AchievementDefinition[] {
  return ACHIEVEMENTS;
}

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function getPersistentStats(): PersistentStats {
  return loadRawStats();
}

export function isAchievementUnlocked(id: string): boolean {
  return loadRawStats().unlockedIds.includes(id);
}

export function recordRunStart(): void {
  const stats = loadRawStats();
  stats.totalRuns += 1;
  saveRawStats(stats);
}

function unlockAchievement(
  stats: PersistentStats,
  id: string,
  newlyUnlocked: AchievementUnlock[],
): void {
  if (stats.unlockedIds.includes(id)) return;
  const def = getAchievementById(id);
  if (!def) return;
  stats.unlockedIds.push(id);
  newlyUnlocked.push({ id: def.id, name: def.name, description: def.description });
}

function checkHandAchievements(
  stats: PersistentStats,
  ctx: MidRunContext,
  newlyUnlocked: AchievementUnlock[],
): void {
  if (ctx.bestHandScore >= 800) {
    unlockAchievement(stats, 'big_hand', newlyUnlocked);
  }
  if (ctx.bestHandMult >= 8) {
    unlockAchievement(stats, 'high_mult', newlyUnlocked);
  }
  if (
    (ctx.bestHandType === 'flush' || ctx.bestHandType === 'straight_flush') &&
    ctx.bestHandScore >= 1000
  ) {
    unlockAchievement(stats, 'flush_thousand', newlyUnlocked);
  }
}

function checkBossAchievements(
  stats: PersistentStats,
  bossesBeaten: string[],
  newlyUnlocked: AchievementUnlock[],
): void {
  if (bossesBeaten.includes('glass')) {
    unlockAchievement(stats, 'beat_glass_boss', newlyUnlocked);
  }
  if (bossesBeaten.includes('flush')) {
    unlockAchievement(stats, 'beat_flush_boss', newlyUnlocked);
  }
}

function checkLifetimeAchievements(
  stats: PersistentStats,
  newlyUnlocked: AchievementUnlock[],
): void {
  if (stats.totalBlindsBeaten >= 10) {
    unlockAchievement(stats, 'ten_blinds', newlyUnlocked);
  }
  if (stats.totalBossesBeaten >= 3) {
    unlockAchievement(stats, 'three_bosses', newlyUnlocked);
  }
  if (stats.totalRuns >= 10) {
    unlockAchievement(stats, 'ten_runs', newlyUnlocked);
  }
}

/** Check achievements that can unlock during a run (hand, joker count, boss beat). */
export function checkMidRunAchievements(ctx: MidRunContext): AchievementUnlock[] {
  const stats = loadRawStats();
  const newlyUnlocked: AchievementUnlock[] = [];

  if (ctx.jokersCollected >= 5) {
    unlockAchievement(stats, 'five_jokers', newlyUnlocked);
  }

  checkHandAchievements(stats, ctx, newlyUnlocked);
  checkBossAchievements(stats, ctx.bossesBeatenThisRun, newlyUnlocked);

  if (newlyUnlocked.length > 0) {
    saveRawStats(stats);
  }
  return newlyUnlocked;
}

/** Process run end: update lifetime stats and check run/lifetime achievements. */
export function processRunEnd(ctx: RunEndContext): AchievementUnlock[] {
  const stats = loadRawStats();
  const newlyUnlocked: AchievementUnlock[] = [];

  stats.totalBlindsBeaten += ctx.blindsBeatenThisRun;
  stats.totalBossesBeaten += ctx.bossesBeatenThisRun.length;

  if (ctx.victory) {
    stats.totalWins += 1;
    unlockAchievement(stats, 'first_win', newlyUnlocked);
    if (ctx.difficulty === 'hard') {
      unlockAchievement(stats, 'hard_win', newlyUnlocked);
    }
    if (ctx.moneySpent === 0) {
      unlockAchievement(stats, 'zero_spending', newlyUnlocked);
    }
  }

  if (ctx.jokersCollected >= 5) {
    unlockAchievement(stats, 'five_jokers', newlyUnlocked);
  }

  checkHandAchievements(stats, ctx, newlyUnlocked);
  checkBossAchievements(stats, ctx.bossesBeatenThisRun, newlyUnlocked);
  checkLifetimeAchievements(stats, newlyUnlocked);

  saveRawStats(stats);
  return newlyUnlocked;
}

export function buildMidRunContext(state: GameState): MidRunContext {
  state.syncJokerStats();
  return {
    jokersCollected: state.stats.jokersCollected,
    bestHandScore: state.stats.bestHandScore,
    bestHandType: state.stats.bestHandType,
    bestHandMult: state.stats.bestHandMult,
    bossesBeatenThisRun: [...state.stats.bossesBeaten],
  };
}

export function buildRunEndContext(state: GameState, victory: boolean): RunEndContext {
  state.syncJokerStats();
  return {
    victory,
    difficulty: state.difficulty,
    moneySpent: state.stats.moneySpent,
    jokersCollected: state.stats.jokersCollected,
    bossesBeatenThisRun: [...state.stats.bossesBeaten],
    bestHandScore: state.stats.bestHandScore,
    bestHandType: state.stats.bestHandType,
    bestHandMult: state.stats.bestHandMult,
    blindsBeatenThisRun: state.stats.blindsBeaten,
  };
}
