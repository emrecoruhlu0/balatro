import Phaser from 'phaser';

import type { ScoreResult } from '../core/scoring';

import type { JokerContribution } from '../core/jokers';

import { scaleDuration } from './animUtils';
import { computePanelLayout, dim, fs } from './layout';
import { Sounds } from './sounds';
import { THEME } from './theme';



function formatJokerLines(contributions: JokerContribution[]): string {

  return contributions

    .map((c) => {

      const parts: string[] = [];

      if (c.chipsDelta !== 0) parts.push(`+${c.chipsDelta} chip`);

      if (c.multDelta !== 0) parts.push(`+${c.multDelta} çarpan`);

      if (c.xMultFactor !== undefined && c.xMultFactor !== 1) {

        parts.push(`×${c.xMultFactor} xÇarpan`);

      }

      return `${c.jokerName}: ${parts.join(', ')}`;

    })

    .join('\n');

}



export class ScorePopup extends Phaser.GameObjects.Container {

  private chipsText!: Phaser.GameObjects.Text;

  private multText!: Phaser.GameObjects.Text;

  private totalText!: Phaser.GameObjects.Text;

  private onComplete?: () => void;



  constructor(

    scene: Phaser.Scene,

    x: number,

    y: number,

    score: ScoreResult,

    onComplete?: () => void,

  ) {

    super(scene, x, y);

    this.onComplete = onComplete;



    const panel = computePanelLayout(scene, 400);

    const hasJokers = score.jokerContributions.length > 0;

    const hasBoss = !!score.bossNote;

    const hasXMult = score.xMult > 1;

    const hasExtras = hasJokers || hasBoss || hasXMult;



    let panelH = dim(scene, hasExtras ? 260 : 180);

    if (hasJokers) {

      const lines = score.jokerContributions.length;

      panelH = Math.max(panelH, dim(scene, 160) + lines * dim(scene, 18));

    }



    const bg = scene.add

      .rectangle(0, 0, panel.panelW, panelH, THEME.panel, 0.96)

      .setStrokeStyle(3, THEME.accent);

    this.add(bg);



    const titleText = score.handLevel > 1 ? `${score.name} Lv.${score.handLevel}` : score.name;

    const titleY = hasExtras ? -panelH * 0.34 : -panelH * 0.3;



    const title = scene.add

      .text(0, titleY, titleText, {

        fontSize: panel.fontTitle,

        color: THEME.textPink,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);

    this.add(title);



    const baseLine =

      score.cardChips > 0

        ? `El ${score.baseChips} + Kart ${score.cardChips}`

        : `${score.baseChips}`;



    const formula = scene.add

      .text(0, titleY + dim(scene, 40), `${baseLine} × ${score.baseMult}`, {

        fontSize: panel.fontBody,

        color: THEME.textMuted,

      })

      .setOrigin(0.5);

    this.add(formula);



    let extraY = titleY + dim(scene, 72);

    if (hasJokers) {

      const jokerText = scene.add

        .text(0, extraY, formatJokerLines(score.jokerContributions), {

          fontSize: panel.fontSmall,

          color: THEME.textGold,

          align: 'center',

          wordWrap: { width: panel.wrapW },

          lineSpacing: dim(scene, 2),

        })

        .setOrigin(0.5, 0);

      this.add(jokerText);

      extraY += jokerText.height + dim(scene, 8);

    }



    if (hasBoss && score.bossNote) {

      const bossText = scene.add

        .text(0, extraY, score.bossNote, {

          fontSize: panel.fontSmall,

          color: '#ff6b6b',

          align: 'center',

          wordWrap: { width: panel.wrapW },

        })

        .setOrigin(0.5, 0);

      this.add(bossText);

      extraY += bossText.height + dim(scene, 6);

    }



    if (hasXMult) {

      const xMultText = scene.add

        .text(0, extraY, `xÇarpan: ×${score.xMult}`, {

          fontSize: fs(scene, 13),

          color: THEME.textPink,

          align: 'center',

        })

        .setOrigin(0.5, 0);

      this.add(xMultText);

      extraY += dim(scene, 22);

    }



    const countY = extraY + dim(scene, 12);

    this.chipsText = scene.add

      .text(-panel.panelW * 0.18, countY, 'Chip: 0', {

        fontSize: fs(scene, 20),

        color: THEME.textPrimary,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);

    this.add(this.chipsText);



    this.multText = scene.add

      .text(panel.panelW * 0.18, countY, '× 0', {

        fontSize: fs(scene, 20),

        color: THEME.textPrimary,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);

    this.add(this.multText);



    if (hasXMult) {

      const xMultLabel = scene.add

        .text(0, countY + dim(scene, 28), `× ${score.xMult} xÇarpan`, {

          fontSize: fs(scene, 14),

          color: THEME.textPink,

        })

        .setOrigin(0.5);

      this.add(xMultLabel);

    }



    const totalY = countY + dim(scene, 42);

    this.totalText = scene.add

      .text(0, totalY, '= 0', {

        fontSize: panel.fontLarge,

        color: THEME.textGreen,

        fontStyle: 'bold',

      })

      .setOrigin(0.5)

      .setAlpha(0);

    this.add(this.totalText);



    const sub = scene.add

      .text(0, totalY + dim(scene, 32), 'puan kazandın!', {

        fontSize: fs(scene, 15),

        color: THEME.textGreen,

      })

      .setOrigin(0.5)

      .setAlpha(0);

    this.add(sub);



    this.setScale(0.5);
    this.setDepth(50);

    const openDuration = scaleDuration(480);
    if (openDuration <= 0) {
      this.setScale(1);
      this.runCountUp(score, sub);
    } else {
      scene.tweens.add({
        targets: this,
        scale: 1,
        duration: openDuration,
        ease: 'Back.easeOut',
        onComplete: () => this.runCountUp(score, sub),
      });
    }

    scene.add.existing(this);

  }



  private runCountUp(score: ScoreResult, subLabel: Phaser.GameObjects.Text): void {

    const chipsTarget = score.chips;

    const multTarget = score.mult;

    const duration = scaleDuration(1200);
    const revealDuration = scaleDuration(420);
    const holdDuration = scaleDuration(500);
    const counter = { t: 0 };
    let lastTick = -1;

    const finish = () => {
      if (holdDuration <= 0) {
        this.onComplete?.();
        return;
      }
      this.scene.time.delayedCall(holdDuration, () => this.onComplete?.());
    };

    const revealTotal = () => {
      this.chipsText.setText(`Chip: ${chipsTarget}`);
      this.multText.setText(`× ${multTarget}`);
      this.totalText.setText(`= ${score.total}`);
      Sounds.scoreTotal();

      if (revealDuration <= 0) {
        this.totalText.setAlpha(1);
        subLabel.setAlpha(1);
        finish();
        return;
      }

      this.scene.tweens.add({
        targets: [this.totalText, subLabel],
        alpha: 1,
        scale: { from: 0.85, to: 1 },
        duration: revealDuration,
        ease: 'Back.easeOut',
        onComplete: finish,
      });
    };

    if (duration <= 0) {
      revealTotal();
      return;
    }

    this.scene.tweens.add({
      targets: counter,
      t: 1,
      duration,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const chips = Math.round(chipsTarget * counter.t);
        const mult = Math.max(1, Math.round(multTarget * counter.t));
        this.chipsText.setText(`Chip: ${chips}`);
        this.multText.setText(`× ${mult}`);
        const tick = Math.floor(counter.t * 16);
        if (tick !== lastTick) {
          lastTick = tick;
          Sounds.scoreCountTick();
        }
      },
      onComplete: revealTotal,
    });

  }

}

