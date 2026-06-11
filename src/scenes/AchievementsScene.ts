import Phaser from 'phaser';
import {
  getAchievementDefinitions,
  getPersistentStats,
  isAchievementUnlocked,
} from '../core/achievements';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { THEME } from '../ui/theme';

export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AchievementsScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor(THEME.bg);
    this.add.rectangle(width / 2, height / 2, width, height, THEME.feltDark, 0.85);

    this.add
      .text(width / 2, 36, 'Başarımlar', {
        fontSize: '36px',
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const stats = getPersistentStats();
    const unlockedCount = stats.unlockedIds.length;
    const totalCount = getAchievementDefinitions().length;

    this.add
      .text(
        width / 2,
        78,
        `${unlockedCount} / ${totalCount} açıldı  ·  Koşu: ${stats.totalRuns}  ·  Zafer: ${stats.totalWins}  ·  Blind: ${stats.totalBlindsBeaten}  ·  Boss: ${stats.totalBossesBeaten}`,
        {
          fontSize: '13px',
          color: THEME.textMuted,
          align: 'center',
          wordWrap: { width: width - 80 },
        },
      )
      .setOrigin(0.5);

    this.renderAchievementList(width, height);

    this.createButton(width / 2, height - 44, 'Ana Menü', THEME.accentPink, () => {
      this.scene.start('MenuScene');
    });
    createSoundToggleButton(this);
    BGM.setMenu();
    BGM.start();
  }

  private renderAchievementList(width: number, height: number): void {
    const defs = getAchievementDefinitions();
    const startY = 118;
    const rowH = 52;
    const panelW = Math.min(680, width - 48);

    defs.forEach((def, index) => {
      const y = startY + index * rowH;
      if (y > height - 100) return;

      const unlocked = isAchievementUnlocked(def.id);
      const hidden = def.hidden && !unlocked;
      const name = hidden ? '???' : def.name;
      const desc = hidden ? 'Gizli başarım' : def.description;

      this.add
        .rectangle(width / 2, y, panelW, rowH - 6, unlocked ? 0x1e3a2f : THEME.panel, 0.92)
        .setStrokeStyle(1, unlocked ? THEME.accentGreen : 0x3a3a4e);

      this.add
        .text(width / 2 - panelW / 2 + 28, y, unlocked ? '🏆' : '🔒', {
          fontSize: '22px',
        })
        .setOrigin(0.5);

      this.add
        .text(width / 2 - panelW / 2 + 56, y - 10, name, {
          fontSize: '16px',
          color: unlocked ? THEME.textGold : THEME.textMuted,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);

      this.add
        .text(width / 2 - panelW / 2 + 56, y + 12, desc, {
          fontSize: '12px',
          color: unlocked ? THEME.textPrimary : '#666677',
        })
        .setOrigin(0, 0.5);
    });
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
