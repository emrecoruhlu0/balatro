import Phaser from 'phaser';

import type { Card } from '../core/deck';
import type { ScoreResult } from '../core/scoring';
import { getCardChipValue } from '../core/scoring';
import { scaleDuration } from './animUtils';
import type { CardSprite } from './CardSprite';
import { dim, fs } from './layout';
import { Sounds } from './sounds';
import { THEME } from './theme';

interface HandScoreAnimationParams {
  scene: Phaser.Scene;
  scoringSprites: CardSprite[];
  scoringCards: Card[];
  nonScoringPlayed: CardSprite[];
  score: ScoreResult;
  fallbackCenter: { x: number; y: number };
  onComplete: () => void;
}

function after(scene: Phaser.Scene, ms: number, fn: () => void): void {
  const delay = scaleDuration(ms);
  if (delay <= 0) fn();
  else scene.time.delayedCall(delay, fn);
}

function runSequential(
  steps: Array<(next: () => void) => void>,
  onDone: () => void,
): void {
  let i = 0;
  const next = () => {
    if (i >= steps.length) {
      onDone();
      return;
    }
    steps[i++]!(next);
  };
  next();
}

function showWorldFloat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color: string,
  fontSize: string,
  onComplete?: () => void,
): void {
  const duration = scaleDuration(850);
  const label = scene.add
    .text(x, y, text, {
      fontSize,
      color,
      fontStyle: 'bold',
      stroke: '#0d1b2a',
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(45);

  if (duration <= 0) {
    label.destroy();
    onComplete?.();
    return;
  }

  scene.tweens.add({
    targets: label,
    y: y - dim(scene, 36),
    alpha: 0,
    scale: 1.25,
    duration,
    ease: 'Cubic.easeOut',
    onComplete: () => {
      label.destroy();
      onComplete?.();
    },
  });
}

function centerOfSprites(
  sprites: CardSprite[],
  fallback: { x: number; y: number },
): { x: number; y: number } {
  if (sprites.length === 0) return fallback;
  const x = sprites.reduce((sum, s) => sum + s.x, 0) / sprites.length;
  const y =
    sprites.reduce((sum, s) => sum + s.y, 0) / sprites.length -
    sprites[0]!.metrics.height * 0.75;
  return { x, y };
}

export function playHandScoreAnimation(params: HandScoreAnimationParams): void {
  const {
    scene,
    scoringSprites,
    scoringCards,
    nonScoringPlayed,
    score,
    fallbackCenter,
    onComplete,
  } = params;

  if (scaleDuration(1) <= 0) {
    onComplete();
    return;
  }

  const chipById = new Map(scoringCards.map((c) => [c.id, getCardChipValue(c)]));
  const orderedSprites = scoringSprites.filter((s) => chipById.has(s.cardData.id));
  const floatAt = () => centerOfSprites(orderedSprites, fallbackCenter);

  nonScoringPlayed.forEach((s) => s.setDimmed(true));

  const steps: Array<(next: () => void) => void> = [];

  if (orderedSprites.length > 0) {
    steps.push((next) => {
      let done = 0;
      const finish = () => {
        done += 1;
        if (done >= orderedSprites.length) after(scene, 160, next);
      };
      orderedSprites.forEach((sprite, index) => {
        after(scene, index * scaleDuration(180), () => {
          const chips = chipById.get(sprite.cardData.id) ?? 0;
          Sounds.scoreChip(index);
          sprite.showFloatingLabel(`+${chips}`, THEME.textGreen, finish);
        });
      });
    });
  }

  steps.push((next) => {
    const { x, y } = floatAt();
    Sounds.scoreBonus();
    showWorldFloat(scene, x, y, `+${score.baseChips} el`, THEME.textGold, fs(scene, 18), next);
  });

  const jokerChipTotal = score.jokerContributions.reduce((sum, c) => sum + c.chipsDelta, 0);
  if (jokerChipTotal > 0) {
    steps.push((next) => {
      const { x, y } = floatAt();
      Sounds.scoreBonus();
      showWorldFloat(
        scene,
        x,
        y,
        `+${jokerChipTotal} joker`,
        THEME.textGold,
        fs(scene, 16),
        next,
      );
    });
  }

  steps.push((next) => {
    let done = 0;
    const finish = () => {
      done += 1;
      if (done >= orderedSprites.length) after(scene, 220, next);
    };
    if (orderedSprites.length === 0) {
      next();
      return;
    }
    orderedSprites.forEach((sprite, i) => {
      after(scene, i * scaleDuration(130), () => {
        Sounds.scoreMult();
        sprite.pulseMultHit(score.baseMult, finish);
      });
    });
  });

  const jokerMultTotal = score.jokerContributions.reduce((sum, c) => sum + c.multDelta, 0);
  if (jokerMultTotal > 0) {
    steps.push((next) => {
      const { x, y } = floatAt();
      Sounds.scoreBonus();
      showWorldFloat(
        scene,
        x,
        y,
        `+${jokerMultTotal} çarpan`,
        THEME.textPink,
        fs(scene, 16),
        next,
      );
    });
  }

  if (score.mult !== score.baseMult || jokerMultTotal > 0) {
    steps.push((next) => {
      if (orderedSprites.length === 0) {
        next();
        return;
      }
      let done = 0;
      const finish = () => {
        done += 1;
        if (done >= orderedSprites.length) after(scene, 200, next);
      };
      orderedSprites.forEach((sprite, i) => {
        after(scene, i * scaleDuration(110), () => {
          Sounds.scoreMult();
          sprite.pulseMultHit(score.mult, finish);
        });
      });
    });
  }

  if (score.xMult > 1) {
    steps.push((next) => {
      const { x, y } = floatAt();
      Sounds.scoreXMult();
      showWorldFloat(
        scene,
        x,
        y,
        `×${score.xMult} xÇarpan`,
        THEME.textPink,
        fs(scene, 20),
        () => {
          if (orderedSprites.length === 0) {
            after(scene, 260, next);
            return;
          }
          let done = 0;
          const finish = () => {
            done += 1;
            if (done >= orderedSprites.length) after(scene, 260, next);
          };
          Sounds.scoreMult();
          orderedSprites.forEach((sprite) => sprite.pulseMultHit(score.xMult, finish));
        },
      );
    });
  }

  steps.push((next) => {
    const { x, y } = floatAt();
    Sounds.scoreConfirm();
    showWorldFloat(
      scene,
      x,
      y - dim(scene, 20),
      `= ${score.total}`,
      THEME.textGreen,
      fs(scene, 26),
      next,
    );
  });

  runSequential(steps, () => {
    orderedSprites.forEach((s) => s.setDimmed(false));
    nonScoringPlayed.forEach((s) => s.setDimmed(false));
    onComplete();
  });
}
