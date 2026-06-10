const STORAGE_KEY = 'balatro_settings_v1';

export type AnimationSpeed = '0.5x' | '1x' | '2x' | 'skip';

export interface GameSettings {
  soundEnabled: boolean;
  animationSpeed: AnimationSpeed;
}

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  animationSpeed: '1x',
};

let cached: GameSettings | null = null;

function parseSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const obj = raw as Partial<GameSettings>;
  const animationSpeed = obj.animationSpeed;
  const validSpeed =
    animationSpeed === '0.5x' ||
    animationSpeed === '1x' ||
    animationSpeed === '2x' ||
    animationSpeed === 'skip'
      ? animationSpeed
      : DEFAULT_SETTINGS.animationSpeed;

  return {
    soundEnabled: obj.soundEnabled !== false,
    animationSpeed: validSpeed,
  };
}

export function getSettings(): GameSettings {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cached = { ...DEFAULT_SETTINGS };
      return cached;
    }
    cached = parseSettings(JSON.parse(raw));
    return cached;
  } catch {
    cached = { ...DEFAULT_SETTINGS };
    return cached;
  }
}

export function saveSettings(partial: Partial<GameSettings>): GameSettings {
  const next = { ...getSettings(), ...partial };
  cached = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function isSoundEnabled(): boolean {
  return getSettings().soundEnabled;
}

export function shouldSkipAnimations(): boolean {
  return getSettings().animationSpeed === 'skip';
}

/** Duration multiplier: 0.5x = slower (2× duration), 2x = faster (½ duration). */
export function getAnimationDurationMultiplier(): number {
  const speed = getSettings().animationSpeed;
  if (speed === 'skip') return 0;
  if (speed === '0.5x') return 2;
  if (speed === '2x') return 0.5;
  return 1;
}

export const ANIMATION_SPEED_LABELS: Record<AnimationSpeed, string> = {
  '0.5x': 'Yavaş',
  '1x': 'Normal',
  '2x': 'Hızlı',
  skip: 'Kapalı',
};

export const ANIMATION_SPEED_ORDER: AnimationSpeed[] = ['0.5x', '1x', '2x', 'skip'];
