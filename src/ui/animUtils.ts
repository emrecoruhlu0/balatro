import {
  getAnimationDurationMultiplier,
  shouldSkipAnimations,
} from '../core/settings';

const TWEEN_PROPS = ['x', 'y', 'alpha', 'scaleX', 'scaleY'] as const;

export function scaleDuration(ms: number): number {
  if (shouldSkipAnimations()) return 0;
  const scaled = Math.round(ms * getAnimationDurationMultiplier());
  return Math.max(1, scaled);
}

export function tweenOrInstant(
  scene: Phaser.Scene,
  config: Phaser.Types.Tweens.TweenBuilderConfig,
): Phaser.Tweens.Tween | null {
  const duration = scaleDuration(config.duration ?? 0);

  if (duration <= 0) {
    const targets = config.targets;
    if (targets) {
      const list = Array.isArray(targets) ? targets : [targets];
      const cfg = config as Record<string, unknown>;
      for (const target of list) {
        const obj = target as Phaser.GameObjects.GameObject & Record<string, number>;
        for (const key of TWEEN_PROPS) {
          if (typeof cfg[key] === 'number') {
            obj[key] = cfg[key] as number;
          }
        }
      }
    }
    if (typeof config.onComplete === 'function') {
      config.onComplete(
        undefined as unknown as Phaser.Tweens.Tween,
        config.onCompleteParams ?? [],
      );
    }
    return null;
  }

  return scene.tweens.add({ ...config, duration });
}

export function shouldPlayScreenShake(): boolean {
  return !shouldSkipAnimations();
}

/** Puanlama sırasında fare basılı tutulunca uygulanan hız çarpanı */
export const SCORING_FAST_FORWARD_SCALE = 3.5;

export function setScoringFastForward(scene: Phaser.Scene, active: boolean): void {
  const scale = active ? SCORING_FAST_FORWARD_SCALE : 1;
  scene.time.timeScale = scale;
  scene.tweens.timeScale = scale;
}
