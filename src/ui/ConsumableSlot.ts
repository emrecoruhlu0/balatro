import Phaser from 'phaser';
import type { ConsumableDefinition } from '../core/consumables';
import { fs } from './layout';
import { THEME } from './theme';

const CONSUMABLE_COLORS = [0x6a4c93, 0x1982c4];

export class ConsumableSlot extends Phaser.GameObjects.Container {
  static readonly width = 64;
  static readonly height = 56;

  private bg: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private slotIndex: number;
  private currentConsumable?: ConsumableDefinition;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    consumable?: ConsumableDefinition,
    slotIndex = 0,
  ) {
    super(scene, x, y);
    this.slotIndex = slotIndex;
    this.currentConsumable = consumable;

    this.bg = scene.add
      .rectangle(0, 0, ConsumableSlot.width, ConsumableSlot.height, consumable ? 0x3d2c5e : 0x1a1428)
      .setStrokeStyle(2, consumable ? CONSUMABLE_COLORS[slotIndex % CONSUMABLE_COLORS.length] : 0x444466);
    this.add(this.bg);

    this.label = scene.add
      .text(0, 0, consumable ? consumable.name : '—', {
        fontSize: '9px',
        color: consumable ? THEME.textPrimary : '#666688',
        align: 'center',
        wordWrap: { width: ConsumableSlot.width - 6 },
      })
      .setOrigin(0.5);
    this.add(this.label);

    scene.add.existing(this);
  }

  setConsumable(consumable?: ConsumableDefinition): void {
    this.currentConsumable = consumable;
    const borderColor = consumable
      ? CONSUMABLE_COLORS[this.slotIndex % CONSUMABLE_COLORS.length]
      : 0x444466;

    this.bg.setFillStyle(consumable ? 0x3d2c5e : 0x1a1428);
    this.bg.setStrokeStyle(consumable ? 3 : 2, borderColor);
    this.label.setText(consumable ? consumable.name : '—');
    this.label.setColor(consumable ? THEME.textPrimary : '#666688');
  }

  get consumable(): ConsumableDefinition | undefined {
    return this.currentConsumable;
  }

  setDimensions(w: number, h: number): void {
    this.bg.setSize(w, h);
    this.setSize(w, h);
    this.label.setFontSize(fs(this.scene, 9));
    this.label.setWordWrapWidth(w - 6);
  }
}
