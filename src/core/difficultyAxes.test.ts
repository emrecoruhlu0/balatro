import { describe, expect, it } from 'vitest';
import {
  axesFromPreset,
  buildBoardKey,
  getBossAxisBonus,
  getEconomyInterestCap,
  getScoreAxisMultiplier,
} from './difficultyAxes';

describe('difficultyAxes', () => {
  it('maps presets to axis levels', () => {
    expect(axesFromPreset('easy')).toEqual({ score: 0, economy: 0, boss: 0 });
    expect(axesFromPreset('normal')).toEqual({ score: 1, economy: 1, boss: 1 });
    expect(axesFromPreset('hard')).toEqual({ score: 2, economy: 2, boss: 1 });
  });

  it('scales score and boss targets', () => {
    const hard = axesFromPreset('hard');
    expect(getScoreAxisMultiplier(hard)).toBe(1.15);
    expect(getBossAxisBonus(hard)).toBe(0.1);
  });

  it('reduces interest cap on hard economy axis', () => {
    const hard = axesFromPreset('hard');
    expect(getEconomyInterestCap(hard, 'hard')).toBe(2);
    expect(getEconomyInterestCap(axesFromPreset('easy'), 'easy')).toBe(5);
  });

  it('builds stable board keys', () => {
    expect(buildBoardKey('standard', 'normal', axesFromPreset('normal'))).toBe(
      'standard:normal:1:1:1',
    );
    expect(buildBoardKey('boss_hunt', 'hard', axesFromPreset('hard'))).toBe(
      'boss_hunt:hard:2:2:1',
    );
  });
});
