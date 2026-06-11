export type GameMode = 'standard' | 'boss_hunt';

export const GAME_MODE_ORDER: GameMode[] = ['standard', 'boss_hunt'];

export const GAME_MODE_LABELS: Record<GameMode, string> = {
  standard: 'Standart',
  boss_hunt: 'Boss Avcılığı',
};

export const GAME_MODE_DESCRIPTIONS: Record<GameMode, string> = {
  standard: 'Klasik koşu: hedef skorlar normal ölçekte.',
  boss_hunt: 'Düşük hedefler; her boss yenilince kalıcı avcı debuffı.',
};

export function getModeTargetMultiplier(mode: GameMode): number {
  return mode === 'boss_hunt' ? 0.7 : 1;
}
