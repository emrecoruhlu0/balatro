import type { BlindDefinition } from '../core/blinds';

export type BossThemeKey = 'glass' | 'steel' | 'gold' | 'flush' | 'ace' | 'speed';

export interface BossTheme {
  key: BossThemeKey;
  portraitKey: string;
  hudAccent: number;
  hudGlow: number;
  feltTint: number;
  feltAlpha: number;
  panelStroke: number;
  tagline: string;
}

const THEMES: Record<BossThemeKey, BossTheme> = {
  glass: {
    key: 'glass',
    portraitKey: 'boss_glass',
    hudAccent: 0x7fdbda,
    hudGlow: 0x48cae4,
    feltTint: 0x1a3a4a,
    feltAlpha: 0.45,
    panelStroke: 0x7fdbda,
    tagline: 'Kırılgan ama keskin',
  },
  steel: {
    key: 'steel',
    portraitKey: 'boss_steel',
    hudAccent: 0xadb5bd,
    hudGlow: 0x6c757d,
    feltTint: 0x2b2d42,
    feltAlpha: 0.5,
    panelStroke: 0xced4da,
    tagline: 'Demir irade',
  },
  gold: {
    key: 'gold',
    portraitKey: 'boss_gold',
    hudAccent: 0xffd166,
    hudGlow: 0xf4a261,
    feltTint: 0x3d2c1e,
    feltAlpha: 0.42,
    panelStroke: 0xffd166,
    tagline: 'Her şeyin bir bedeli var',
  },
  flush: {
    key: 'flush',
    portraitKey: 'boss_flush',
    hudAccent: 0x90be6d,
    hudGlow: 0x43aa8b,
    feltTint: 0x1b4332,
    feltAlpha: 0.4,
    panelStroke: 0x90be6d,
    tagline: 'Aynı renk, aynı kader',
  },
  ace: {
    key: 'ace',
    portraitKey: 'boss_ace',
    hudAccent: 0xe63946,
    hudGlow: 0xd62828,
    feltTint: 0x3d0c11,
    feltAlpha: 0.42,
    panelStroke: 0xe63946,
    tagline: 'Aslar yasak',
  },
  speed: {
    key: 'speed',
    portraitKey: 'boss_speed',
    hudAccent: 0xf72585,
    hudGlow: 0xb5179e,
    feltTint: 0x3a0ca3,
    feltAlpha: 0.38,
    panelStroke: 0xf72585,
    tagline: 'Zaman daralıyor',
  },
};

export function getBossTheme(blind: BlindDefinition): BossTheme | null {
  const type = blind.bossEffect?.type;
  if (!type || !(type in THEMES)) return null;
  return THEMES[type as BossThemeKey];
}

export const BOSS_PORTRAIT_KEYS = Object.values(THEMES).map((t) => t.portraitKey);

export function hexColor(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}
