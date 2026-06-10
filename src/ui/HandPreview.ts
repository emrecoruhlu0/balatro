import Phaser from 'phaser';

import type { ScoreResult } from '../core/scoring';

import type { JokerContribution } from '../core/jokers';

import { clampW, dim, fs } from './layout';

import { THEME } from './theme';



function formatJokerSummary(contributions: JokerContribution[]): string {

  if (contributions.length === 0) return '';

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



function formatFormula(score: ScoreResult): string {

  const base = `${score.chips} chip × ${score.mult} çarpan`;

  if (score.xMult > 1) {

    return `${base} × ${score.xMult} xÇarpan`;

  }

  return base;

}



export class HandPreview extends Phaser.GameObjects.Container {

  private panel!: Phaser.GameObjects.Rectangle;

  private handTypeText!: Phaser.GameObjects.Text;

  private formulaText!: Phaser.GameObjects.Text;

  private jokerText!: Phaser.GameObjects.Text;

  private bossText!: Phaser.GameObjects.Text;

  private totalText!: Phaser.GameObjects.Text;

  private panelW: number;



  constructor(scene: Phaser.Scene, x: number, y: number) {

    super(scene, x, y);

    this.panelW = clampW(scene, 320, 0.88);

    const wrapW = this.panelW - dim(scene, 20);



    this.panel = scene.add

      .rectangle(0, 0, this.panelW, dim(scene, 118), THEME.panel, 0.92)

      .setStrokeStyle(2, THEME.panelBorder);

    this.add(this.panel);



    this.handTypeText = scene.add

      .text(0, -dim(scene, 42), '', {

        fontSize: fs(scene, 18),

        color: THEME.textPink,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);

    this.add(this.handTypeText);



    this.formulaText = scene.add

      .text(0, -dim(scene, 16), '', {

        fontSize: fs(scene, 14),

        color: THEME.textMuted,

      })

      .setOrigin(0.5);

    this.add(this.formulaText);



    this.jokerText = scene.add

      .text(0, dim(scene, 8), '', {

        fontSize: fs(scene, 11),

        color: THEME.textGold,

        align: 'center',

        wordWrap: { width: wrapW },

        lineSpacing: dim(scene, 2),

      })

      .setOrigin(0.5);

    this.add(this.jokerText);



    this.bossText = scene.add

      .text(0, dim(scene, 28), '', {

        fontSize: fs(scene, 11),

        color: '#ff6b6b',

        align: 'center',

        wordWrap: { width: wrapW },

      })

      .setOrigin(0.5);

    this.add(this.bossText);



    this.totalText = scene.add

      .text(0, dim(scene, 46), '', {

        fontSize: fs(scene, 20),

        color: THEME.textGreen,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);

    this.add(this.totalText);



    this.setVisible(false);

    this.setDepth(20);

    scene.add.existing(this);

  }



  relayout(x: number, y: number, panelW?: number): void {

    this.setPosition(x, y);

    if (panelW) {

      this.panelW = panelW;

      const wrapW = panelW - dim(this.scene, 20);

      this.jokerText.setWordWrapWidth(wrapW);

      this.bossText.setWordWrapWidth(wrapW);

    }

  }



  updatePreview(score: ScoreResult | null): void {

    if (!score) {

      this.setVisible(false);

      return;

    }



    const title =

      score.handLevel > 1 ? `${score.name} Lv.${score.handLevel}` : score.name;

    this.handTypeText.setText(title);

    this.formulaText.setText(formatFormula(score));



    const jokerSummary = formatJokerSummary(score.jokerContributions);

    this.jokerText.setText(jokerSummary);

    this.jokerText.setVisible(jokerSummary.length > 0);



    this.bossText.setText(score.bossNote ?? '');

    this.bossText.setVisible(!!score.bossNote);



    this.totalText.setText(`≈ ${score.total} puan`);



    const hasExtras = jokerSummary.length > 0 || !!score.bossNote;

    let panelH = dim(this.scene, hasExtras ? 130 : 100);

    if (jokerSummary.length > 0) {

      panelH = Math.max(panelH, dim(this.scene, 90) + this.jokerText.height);

    }

    this.panel.setSize(this.panelW, panelH);

    this.totalText.setY(hasExtras ? panelH * 0.38 : dim(this.scene, 28));



    this.setVisible(true);

  }

}

