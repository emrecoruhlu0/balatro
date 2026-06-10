import Phaser from 'phaser';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  type Difficulty,
} from '../core/difficulty';
import { generateRandomSeed } from '../core/rng';
import { clearRunSave, hasRunSave, loadRunSave } from '../core/runSave';
import { isTutorialSeen } from '../core/tutorial';
import { THEME } from '../ui/theme';

export class MenuScene extends Phaser.Scene {
  private difficulty: Difficulty = 'normal';
  private seedValue = '';
  private seedInput?: HTMLInputElement;
  private difficultyButtons: Map<Difficulty, Phaser.GameObjects.Rectangle> = new Map();

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor(THEME.bg);

    this.add
      .rectangle(width / 2, height / 2, width, height, THEME.feltDark, 0.6);

    for (let i = 0; i < 12; i++) {
      const x = Phaser.Math.Between(40, width - 40);
      const y = Phaser.Math.Between(40, height - 40);
      const size = Phaser.Math.Between(4, 10);
      this.add.circle(x, y, size, THEME.accent, 0.08);
    }

    this.add
      .text(width / 2, height * 0.2, 'BALATRO', {
        fontSize: '64px',
        color: THEME.textGold,
        fontStyle: 'bold',
        stroke: '#1a1428',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.3, 'Roguelike Poker', {
        fontSize: '22px',
        color: THEME.textMuted,
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.36, '3 ante × 3 blind — joker topla, bossları yen', {
        fontSize: '15px',
        color: THEME.textGreen,
      })
      .setOrigin(0.5);

    this.createDifficultySelector(width, height);
    this.createSeedSection(width, height);
    if (hasRunSave()) {
      this.createContinueButton(width, height);
    }
    this.createStartButton(width, height, hasRunSave());
    this.createSettingsButton(width, height);
    this.createAchievementsButton(width, height);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroySeedInput());
  }

  private createDifficultySelector(width: number, height: number): void {
    const y = height * 0.46;

    this.add
      .text(width / 2, y - 36, 'Zorluk', {
        fontSize: '18px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const btnW = 120;
    const gap = 14;
    const totalW = DIFFICULTY_ORDER.length * btnW + (DIFFICULTY_ORDER.length - 1) * gap;
    const startX = width / 2 - totalW / 2 + btnW / 2;

    DIFFICULTY_ORDER.forEach((diff, index) => {
      const x = startX + index * (btnW + gap);
      const btn = this.add
        .rectangle(x, y, btnW, 40, this.getDifficultyColor(diff, false))
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(2, THEME.panelBorder);

      this.add
        .text(x, y, DIFFICULTY_LABELS[diff], {
          fontSize: '16px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      btn.on('pointerdown', () => this.setDifficulty(diff));
      this.difficultyButtons.set(diff, btn);
    });

    this.refreshDifficultyButtons();
  }

  private createSeedSection(width: number, height: number): void {
    const y = height * 0.58;

    this.add
      .text(width / 2 - 180, y - 4, 'Seed', {
        fontSize: '16px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5);

    const inputStyle = [
      'width: 200px',
      'height: 32px',
      'font-size: 16px',
      'font-family: monospace',
      'text-align: center',
      'border: 2px solid #0f3460',
      'border-radius: 6px',
      'background: #16213e',
      'color: #e0e0e0',
      'outline: none',
    ].join(';');

    const dom = this.add.dom(width / 2 - 20, y, 'input', inputStyle);
    dom.setOrigin(0.5, 0.5);

    const el = dom.node as HTMLInputElement;
    el.placeholder = 'boş = rastgele';
    el.maxLength = 16;
    el.addEventListener('input', () => {
      this.seedValue = el.value.trim().toUpperCase();
    });
    this.seedInput = el;

    const randomBtn = this.add
      .rectangle(width / 2 + 150, y, 110, 36, THEME.accent)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.panelBorder);

    this.add
      .text(width / 2 + 150, y, 'Rastgele', {
        fontSize: '14px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    randomBtn.on('pointerover', () => randomBtn.setFillStyle(0x3d5a80));
    randomBtn.on('pointerout', () => randomBtn.setFillStyle(THEME.accent));
    randomBtn.on('pointerdown', () => {
      const seed = generateRandomSeed();
      this.seedValue = seed;
      if (this.seedInput) this.seedInput.value = seed;
    });
  }

  private createContinueButton(width: number, height: number): void {
    const btn = this.add
      .rectangle(width / 2, height * 0.64, 240, 50, THEME.accentGreen)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.accent);

    this.add
      .text(width / 2, height * 0.64, 'Devam Et', {
        fontSize: '24px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0x6ee7b7));
    btn.on('pointerout', () => btn.setFillStyle(THEME.accentGreen));
    btn.on('pointerdown', () => this.continueRun());
  }

  private createStartButton(width: number, height: number, hasSave: boolean): void {
    const y = hasSave ? height * 0.72 : height * 0.7;
    const btn = this.add
      .rectangle(width / 2, y, 240, 58, THEME.accentPink)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.accent);

    this.add
      .text(width / 2, y, 'Yeni Koşu', {
        fontSize: '26px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0xff6b81));
    btn.on('pointerout', () => btn.setFillStyle(THEME.accentPink));
    btn.on('pointerdown', () => this.startRun());
  }

  private createSettingsButton(width: number, height: number): void {
    const btn = this.add
      .rectangle(width / 2, height * 0.8, 200, 44, THEME.panel)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.accent);

    this.add
      .text(width / 2, height * 0.8, 'Ayarlar', {
        fontSize: '18px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0x2a3a4e));
    btn.on('pointerout', () => btn.setFillStyle(THEME.panel));
    btn.on('pointerdown', () => {
      this.destroySeedInput();
      this.scene.start('SettingsScene');
    });
  }

  private createAchievementsButton(width: number, height: number): void {
    const btn = this.add
      .rectangle(width / 2, height * 0.88, 200, 44, THEME.panel)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(2, THEME.accentGreen);

    this.add
      .text(width / 2, height * 0.88, 'Başarımlar', {
        fontSize: '18px',
        color: THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0x2a3a4e));
    btn.on('pointerout', () => btn.setFillStyle(THEME.panel));
    btn.on('pointerdown', () => {
      this.destroySeedInput();
      this.scene.start('AchievementsScene');
    });
  }

  private setDifficulty(diff: Difficulty): void {
    this.difficulty = diff;
    this.refreshDifficultyButtons();
  }

  private refreshDifficultyButtons(): void {
    for (const [diff, btn] of this.difficultyButtons) {
      const selected = diff === this.difficulty;
      btn.setFillStyle(this.getDifficultyColor(diff, selected));
      btn.setStrokeStyle(2, selected ? 0xf1c40f : THEME.panelBorder);
    }
  }

  private getDifficultyColor(diff: Difficulty, selected: boolean): number {
    if (!selected) return 0x2a2a3e;
    switch (diff) {
      case 'easy':
        return 0x2d6a4f;
      case 'hard':
        return 0x9d0208;
      default:
        return THEME.accent;
    }
  }

  private startRun(): void {
    const seed = (this.seedInput?.value.trim() || this.seedValue || '').toUpperCase();
    this.destroySeedInput();
    clearRunSave();
    this.scene.start('GameScene', {
      showBlindIntro: true,
      showTutorial: !isTutorialSeen(),
      difficulty: this.difficulty,
      seed: seed || undefined,
    });
  }

  private continueRun(): void {
    const loaded = loadRunSave();
    this.destroySeedInput();
    if (!loaded) return;

    if (loaded.scene === 'shop' && loaded.shop) {
      this.scene.start('ShopScene', { state: loaded.state, shop: loaded.shop });
      return;
    }

    this.scene.start('GameScene', {
      state: loaded.state,
      showBlindIntro: false,
    });
  }

  private destroySeedInput(): void {
    this.seedInput = undefined;
  }
}
