import Phaser from 'phaser';
import {
  ANIMATION_SPEED_LABELS,
  ANIMATION_SPEED_ORDER,
  getSettings,
  saveSettings,
  type AnimationSpeed,
} from '../core/settings';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { THEME } from '../ui/theme';

export class SettingsScene extends Phaser.Scene {
  private soundEnabled = true;
  private animationSpeed: AnimationSpeed = '1x';
  private speedButtons: Map<AnimationSpeed, Phaser.GameObjects.Rectangle> = new Map();

  constructor() {
    super({ key: 'SettingsScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    const settings = getSettings();
    this.soundEnabled = settings.soundEnabled;
    this.animationSpeed = settings.animationSpeed;

    this.cameras.main.setBackgroundColor(THEME.bg);
    this.add.rectangle(width / 2, height / 2, width, height, THEME.feltDark, 0.85);

    this.add
      .text(width / 2, 48, 'Ayarlar', {
        fontSize: '36px',
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 88, 'Dil: Türkçe', {
        fontSize: '15px',
        color: THEME.textMuted,
      })
      .setOrigin(0.5);

    let refreshCornerSound = (): void => undefined;
    const refreshSoundPanel = this.createSoundToggle(width, 160, () => refreshCornerSound());
    this.createAnimationSelector(width, 250);
    this.createButton(width / 2, height - 52, 'Ana Menü', THEME.accentPink, () => {
      this.persistAndExit();
    });
    const cornerSound = createSoundToggleButton(this, {
      onChange: (enabled) => {
        this.soundEnabled = enabled;
        refreshSoundPanel();
      },
    });
    refreshCornerSound = () => cornerSound.refresh();
  }

  private createSoundToggle(width: number, y: number, onCornerSync?: () => void): () => void {
    this.add
      .text(width / 2, y - 28, 'Ses', {
        fontSize: '18px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const btn = this.add
      .rectangle(width / 2, y + 8, 220, 44, THEME.panel)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.accentGreen);

    const label = this.add
      .text(width / 2, y + 8, '', {
        fontSize: '17px',
        color: THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const refresh = () => {
      label.setText(this.soundEnabled ? 'Ses: Açık' : 'Ses: Kapalı');
      btn.setFillStyle(this.soundEnabled ? 0x1e3a2f : 0x3a2a2e);
    };

    btn.on('pointerdown', () => {
      this.soundEnabled = !this.soundEnabled;
      refresh();
      saveSettings({ soundEnabled: this.soundEnabled });
      BGM.syncEnabled();
      onCornerSync?.();
    });

    refresh();
    return refresh;
  }

  private createAnimationSelector(width: number, y: number): void {
    this.add
      .text(width / 2, y - 36, 'Animasyon Hızı', {
        fontSize: '18px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const btnW = 110;
    const gap = 10;
    const totalW = ANIMATION_SPEED_ORDER.length * btnW + (ANIMATION_SPEED_ORDER.length - 1) * gap;
    const startX = width / 2 - totalW / 2 + btnW / 2;

    ANIMATION_SPEED_ORDER.forEach((speed, index) => {
      const x = startX + index * (btnW + gap);
      const btn = this.add
        .rectangle(x, y, btnW, 40, 0x2a2a3e)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, THEME.panelBorder);

      this.add
        .text(x, y, ANIMATION_SPEED_LABELS[speed], {
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      btn.on('pointerdown', () => {
        this.animationSpeed = speed;
        this.refreshSpeedButtons();
        saveSettings({ animationSpeed: speed });
      });

      this.speedButtons.set(speed, btn);
    });

    this.refreshSpeedButtons();
  }

  private refreshSpeedButtons(): void {
    for (const [speed, btn] of this.speedButtons) {
      const selected = speed === this.animationSpeed;
      btn.setFillStyle(selected ? THEME.accent : 0x2a2a3e);
      btn.setStrokeStyle(2, selected ? 0xf1c40f : THEME.panelBorder);
    }
  }

  private persistAndExit(): void {
    saveSettings({
      soundEnabled: this.soundEnabled,
      animationSpeed: this.animationSpeed,
    });
    this.scene.start('MenuScene');
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): void {
    const btn = this.add
      .rectangle(x, y, 200, 44, color)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(x, y, label, {
        fontSize: '18px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0xff6b81));
    btn.on('pointerout', () => btn.setFillStyle(color));
    btn.on('pointerdown', onClick);
  }
}
