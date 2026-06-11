import type { GameState } from '../core/gameState';

export interface BgmRunContext {
  progressIndex: number;
  totalBlinds: number;
  isBoss: boolean;
}

export function bgmContextFromState(state: GameState): BgmRunContext {
  const am = state.anteManager;
  const total = am.totalBlinds;
  const progressIndex =
    state.blindOutcome === 'won'
      ? Math.min(state.stats.blindsBeaten, total - 1)
      : am.currentBlindIndex;

  return {
    progressIndex,
    totalBlinds: total,
    isBoss: am.blindTypeWithinAnte === 'boss',
  };
}

/** 0 = parlak başlangıç, 1 = son ante / boss karanlığı */
export function darknessFromContext(ctx: BgmRunContext): number {
  const base = ctx.progressIndex / Math.max(1, ctx.totalBlinds - 1);
  const bossBoost = ctx.isBoss ? 0.14 : 0;
  return Math.min(1, base + bossBoost);
}
