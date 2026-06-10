import Phaser from 'phaser';

import type { JokerDefinition } from '../core/jokers';

import { clampW, dim, fs } from './layout';

import { THEME } from './theme';



export class JokerTooltip extends Phaser.GameObjects.Container {

  private panel!: Phaser.GameObjects.Rectangle;

  private nameText!: Phaser.GameObjects.Text;

  private descText!: Phaser.GameObjects.Text;

  private panelW: number;



  constructor(scene: Phaser.Scene) {

    super(scene, 0, 0);

    this.panelW = clampW(scene, 240, 0.85);

    const wrapW = this.panelW - dim(scene, 20);



    this.panel = scene.add

      .rectangle(0, 0, this.panelW, dim(scene, 72), THEME.panel, 0.96)

      .setStrokeStyle(2, THEME.accent);

    this.add(this.panel);



    this.nameText = scene.add

      .text(0, -dim(scene, 14), '', {

        fontSize: fs(scene, 14),

        color: THEME.textGold,

        fontStyle: 'bold',

        align: 'center',

        wordWrap: { width: wrapW },

      })

      .setOrigin(0.5);

    this.add(this.nameText);



    this.descText = scene.add

      .text(0, dim(scene, 12), '', {

        fontSize: fs(scene, 12),

        color: THEME.textPrimary,

        align: 'center',

        wordWrap: { width: wrapW },

        lineSpacing: dim(scene, 2),

      })

      .setOrigin(0.5);

    this.add(this.descText);



    this.setVisible(false);

    this.setDepth(50);

    scene.add.existing(this);

  }



  show(joker: JokerDefinition, worldX: number, worldY: number): void {

    const wrapW = this.panelW - dim(this.scene, 20);

    this.nameText.setText(joker.name);

    this.nameText.setWordWrapWidth(wrapW);

    this.descText.setText(joker.description);

    this.descText.setWordWrapWidth(wrapW);



    const panelH = Math.max(

      dim(this.scene, 56),

      this.nameText.height + this.descText.height + dim(this.scene, 24),

    );

    this.panel.setSize(this.panelW, panelH);

    this.nameText.setY(-panelH / 2 + dim(this.scene, 18));

    this.descText.setY(-panelH / 2 + dim(this.scene, 18) + this.nameText.height + dim(this.scene, 6));



    // Keep tooltip on screen

    const halfW = this.panelW / 2;

    const margin = dim(this.scene, 12);

    const clampedX = Phaser.Math.Clamp(

      worldX,

      halfW + margin,

      this.scene.scale.width - halfW - margin,

    );

    const clampedY = Math.min(worldY, this.scene.scale.height - panelH / 2 - margin);



    this.setPosition(clampedX, clampedY);

    this.setVisible(true);

    this.setAlpha(0);

    this.scene.tweens.add({

      targets: this,

      alpha: 1,

      duration: 120,

      ease: 'Quad.easeOut',

    });

  }



  hide(): void {

    if (!this.visible) return;

    this.scene.tweens.add({

      targets: this,

      alpha: 0,

      duration: 80,

      onComplete: () => {

        this.setVisible(false);

        this.setAlpha(1);

      },

    });

  }

}

