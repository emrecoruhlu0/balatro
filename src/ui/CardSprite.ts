import Phaser from 'phaser';

import {

  type Card,

  isRedSuit,
  isStoneCard,
  RANK_LABELS,
  SUIT_SYMBOLS,
} from '../core/deck';

import { scaleDuration } from './animUtils';

import type { CardMetrics } from './layout';

import { computeCardMetrics } from './layout';

import { THEME } from './theme';



export class CardSprite extends Phaser.GameObjects.Container {

  readonly cardData: Card;

  readonly metrics: CardMetrics;

  private face: Phaser.GameObjects.Graphics;

  private rankText: Phaser.GameObjects.Text;

  private suitText: Phaser.GameObjects.Text;

  private centerSuit: Phaser.GameObjects.Text;

  private badge?: Phaser.GameObjects.Text;

  private selected = false;

  private baseY = 0;

  private onToggle: (card: Card) => void;

  private onRightClick?: (card: Card) => void;



  constructor(

    scene: Phaser.Scene,

    x: number,

    y: number,

    card: Card,

    onToggle: (card: Card) => void,

    metrics?: CardMetrics,

    onRightClick?: (card: Card) => void,

  ) {

    super(scene, x, y);

    this.cardData = card;

    this.metrics = metrics ?? computeCardMetrics(scene, 8);

    this.baseY = y;

    this.onToggle = onToggle;

    this.onRightClick = onRightClick;



    const { width: cw, height: ch } = this.metrics;

    const color = isRedSuit(card.suit) ? THEME.suitRed : THEME.suitBlack;



    this.face = scene.add.graphics();

    this.add(this.face);



    this.rankText = scene.add.text(-cw / 2 + cw * 0.16, -ch / 2 + ch * 0.1, RANK_LABELS[card.rank], {

      fontSize: this.metrics.rankFont,

      color,

      fontStyle: 'bold',

    });

    this.add(this.rankText);



    this.suitText = scene.add.text(-cw / 2 + cw * 0.16, -ch / 2 + ch * 0.28, SUIT_SYMBOLS[card.suit], {

      fontSize: this.metrics.suitFont,

      color,

    });

    this.add(this.suitText);



    this.centerSuit = scene.add

      .text(0, ch * 0.06, SUIT_SYMBOLS[card.suit], {

        fontSize: this.metrics.centerSuitFont,

        color,

      })

      .setOrigin(0.5);

    this.add(this.centerSuit);



    if (isStoneCard(card)) {
      this.rankText.setText('TAŞ');
      this.suitText.setText('');
      this.centerSuit.setText('🪨');
      this.badge = scene.add
        .text(0, ch * 0.28, '+50', {
          fontSize: this.metrics.badgeFont,
          color: '#bdc3c7',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      this.add(this.badge);
    } else if (card.enhancement?.bonusChips) {
      const bonus = card.enhancement.bonusChips;
      this.badge = scene.add
        .text(cw / 2 - cw * 0.14, -ch / 2 + ch * 0.1, `+${bonus}`, {
          fontSize: this.metrics.badgeFont,
          color: '#f1c40f',
          fontStyle: 'bold',
          backgroundColor: '#1a1a2e',
        })
        .setOrigin(0.5);
      this.add(this.badge);
    }



    this.applySize();

    this.drawFace(false);

    this.bindPointerEvents();

    scene.add.existing(this);

  }



  private applySize(): void {

    const { width: cw, height: ch } = this.metrics;

    this.setSize(cw, ch);

    this.setInteractive(

      new Phaser.Geom.Rectangle(0, 0, cw, ch),

      Phaser.Geom.Rectangle.Contains,

    );

  }



  private bindPointerEvents(): void {

    this.off('pointerover');

    this.off('pointerout');

    this.off('pointerdown');



    this.on('pointerover', () => {

      if (!this.selected) {

        const duration = scaleDuration(100);

        const lift = Math.round(this.metrics.height * 0.08);

        if (duration <= 0) {

          this.setY(this.baseY - lift);

          return;

        }

        this.scene.tweens.add({

          targets: this,

          y: this.baseY - lift,

          duration,

        });

      }

    });

    this.on('pointerout', () => {

      if (!this.selected) {

        const duration = scaleDuration(100);

        if (duration <= 0) {

          this.setY(this.baseY);

          return;

        }

        this.scene.tweens.add({

          targets: this,

          y: this.baseY,

          duration,

        });

      }

    });

    this.on('pointerdown', (pointer: Phaser.Input.Pointer) => {

      if (pointer.rightButtonDown()) {

        this.onRightClick?.(this.cardData);

        return;

      }

      if (pointer.leftButtonDown()) {

        this.onToggle(this.cardData);

      }

    });

  }



  private drawFace(isSelected: boolean): void {

    const { width: cw, height: ch, cornerRadius: r } = this.metrics;

    const fill = isSelected ? THEME.cardSelect : THEME.cardFace;

    const stroke = isSelected ? THEME.accent : 0x3d405b;

    const strokeW = isSelected ? 3 : 2;



    this.face.clear();

    this.face.fillStyle(fill, 1);

    this.face.lineStyle(strokeW, stroke, 1);

    this.face.fillRoundedRect(-cw / 2, -ch / 2, cw, ch, r);

    this.face.strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, r);

  }



  setSelected(value: boolean, baseY: number): void {

    this.selected = value;

    this.baseY = baseY;

    this.drawFace(value);



    const lift = Math.round(this.metrics.height * 0.17);

    const targetY = value ? baseY - lift : baseY;

    const duration = scaleDuration(120);

    if (duration <= 0) {

      this.setY(targetY);

      this.setScale(value ? 1.06 : 1);

      return;

    }

    this.scene.tweens.add({

      targets: this,

      y: targetY,

      scaleX: value ? 1.06 : 1,

      scaleY: value ? 1.06 : 1,

      duration,

      ease: 'Back.easeOut',

    });

  }



  playBounce(): void {

    const duration = scaleDuration(70);

    if (duration <= 0) return;

    this.scene.tweens.add({

      targets: this,

      scaleX: 1.1,

      scaleY: 1.1,

      duration,

      yoyo: true,

      ease: 'Quad.easeOut',

    });

  }



  animateDealIn(fromY: number, delay = 0): void {

    const duration = scaleDuration(280);

    if (duration <= 0) {

      this.setY(this.baseY);

      this.setAlpha(1);

      return;

    }

    this.setY(fromY);

    this.setAlpha(0);

    this.scene.tweens.add({

      targets: this,

      y: this.baseY,

      alpha: 1,

      duration,

      delay: scaleDuration(delay),

      ease: 'Cubic.easeOut',

    });

  }



  setDimmed(dimmed: boolean): void {
    this.setAlpha(dimmed ? 0.42 : 1);
  }

  showFloatingLabel(text: string, color: string, onComplete?: () => void): void {
    const duration = scaleDuration(800);
    const localY = -this.metrics.height * 0.58;
    const label = this.scene.add
      .text(0, localY, text, {
        fontSize: this.metrics.badgeFont,
        color,
        fontStyle: 'bold',
        stroke: '#0d1b2a',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.add(label);
    this.playBounce();

    if (duration <= 0) {
      label.destroy();
      onComplete?.();
      return;
    }

    this.scene.tweens.add({
      targets: label,
      y: localY - this.metrics.height * 0.22,
      alpha: 0,
      scale: 1.2,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        label.destroy();
        onComplete?.();
      },
    });
  }

  pulseMultHit(mult: number, onComplete?: () => void): void {
    const duration = scaleDuration(600);
    const localY = -this.metrics.height * 0.62;
    const label = this.scene.add
      .text(0, localY, `×${mult}`, {
        fontSize: this.metrics.rankFont,
        color: '#e94560',
        fontStyle: 'bold',
        stroke: '#0d1b2a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScale(0.6);
    this.add(label);

    if (duration <= 0) {
      label.destroy();
      onComplete?.();
      return;
    }

    this.scene.tweens.add({
      targets: this,
      scaleX: 1.14,
      scaleY: 1.14,
      duration: duration * 0.35,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    this.scene.tweens.add({
      targets: label,
      y: localY - this.metrics.height * 0.18,
      scale: 1.35,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        label.destroy();
        onComplete?.();
      },
    });
  }

  animatePlayOut(onComplete?: () => void): void {

    const duration = scaleDuration(280);

    if (duration <= 0) {

      onComplete?.();

      return;

    }

    this.scene.tweens.add({

      targets: this,

      y: this.y - this.metrics.height * 0.7,

      alpha: 0,

      scaleX: 0.85,

      scaleY: 0.85,

      duration,

      ease: 'Cubic.easeIn',

      onComplete: () => onComplete?.(),

    });

  }



  static get width(): number {

    return 90;

  }



  static get height(): number {

    return 130;

  }

}

