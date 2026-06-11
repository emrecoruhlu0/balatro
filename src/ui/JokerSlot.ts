import Phaser from 'phaser';

import type { JokerDefinition } from '../core/jokers';

import { THEME } from './theme';

const JOKER_COLORS = [0x5c4d7d, 0x2d6a4f, 0x9b2226, 0x0077b6, 0xbc6c25];

export interface JokerSlotHoverCallbacks {
  onEnter: (joker: JokerDefinition, worldX: number, worldY: number) => void;
  onLeave: () => void;
}

export interface JokerSlotCallbacks extends Partial<JokerSlotHoverCallbacks> {
  onPress?: () => void;
}

export class JokerSlot extends Phaser.GameObjects.Container {
  static readonly width = 88;
  static readonly height = 72;

  private bg: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private slotW: number;
  private slotH: number;
  private slotIndex: number;
  private currentJoker?: JokerDefinition;
  private callbacks?: JokerSlotCallbacks;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    joker?: JokerDefinition,
    compact = false,
    slotIndex = 0,
    callbacks?: JokerSlotCallbacks,
  ) {
    super(scene, x, y);
    this.slotIndex = slotIndex;
    this.currentJoker = joker;
    this.callbacks = callbacks;
    this.slotW = compact ? 76 : JokerSlot.width;
    this.slotH = compact ? 56 : JokerSlot.height;

    this.bg = scene.add.rectangle(0, 0, this.slotW, this.slotH, 0x1a1428);
    this.add(this.bg);

    this.label = scene.add
      .text(0, 0, joker ? joker.name : 'Boş', {
        fontSize: '11px',
        color: joker ? THEME.textPrimary : '#666688',
        align: 'center',
        wordWrap: { width: this.slotW - 8 },
      })
      .setOrigin(0.5);
    this.add(this.label);

    this.applyDimensions();
    this.refreshVisual();
    scene.add.existing(this);
  }

  private applyDimensions(): void {
    this.setSize(this.slotW, this.slotH);
    this.bg.setSize(this.slotW, this.slotH);
    this.label.setWordWrapWidth(this.slotW - 8);
    this.label.setFontSize(`${Math.max(9, Math.round(this.slotH * 0.2))}px`);
    this.syncInteractivity();
  }

  setHoverCallbacks(callbacks?: JokerSlotHoverCallbacks): void {
    this.callbacks = callbacks;
    this.syncInteractivity();
  }

  setCallbacks(callbacks?: JokerSlotCallbacks): void {
    this.callbacks = callbacks;
    this.syncInteractivity();
  }

  private syncInteractivity(): void {
    this.removeAllListeners();
    this.removeInteractive();
    this.bg.disableInteractive();

    if (!this.currentJoker) return;

    const hasHover = !!(this.callbacks?.onEnter && this.callbacks?.onLeave);
    const hasPress = !!this.callbacks?.onPress;
    if (!hasHover && !hasPress) return;

    if (hasHover) {
      this.on('pointerover', () => {
        if (!this.currentJoker) return;
        const bounds = this.getBounds();
        this.callbacks?.onEnter?.(
          this.currentJoker,
          bounds.centerX,
          bounds.bottom + 8,
        );
      });
      this.on('pointerout', () => this.callbacks?.onLeave?.());
    }

    if (hasPress) {
      this.on('pointerdown', () => this.callbacks?.onPress?.());
    }

    this.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, this.slotW, this.slotH),
      Phaser.Geom.Rectangle.Contains,
    );
  }

  setCompactSize(w: number, h: number): void {
    this.slotW = w;
    this.slotH = h;
    this.applyDimensions();
    this.refreshVisual();
  }

  private refreshVisual(): void {
    const joker = this.currentJoker;
    const borderColor = joker
      ? JOKER_COLORS[this.slotIndex % JOKER_COLORS.length]
      : 0x444466;

    this.bg.setFillStyle(joker ? 0x2d3561 : 0x1a1428);
    this.bg.setStrokeStyle(joker ? 3 : 2, borderColor);
    this.label.setText(joker ? joker.name : 'Boş');
    this.label.setColor(joker ? THEME.textPrimary : '#666688');
    this.syncInteractivity();
  }

  setJoker(joker?: JokerDefinition, _compact = false): void {
    this.currentJoker = joker;
    this.refreshVisual();
  }
}
