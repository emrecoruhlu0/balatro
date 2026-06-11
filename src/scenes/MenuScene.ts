import Phaser from 'phaser';

import {

  DIFFICULTY_LABELS,

  DIFFICULTY_ORDER,

  type Difficulty,

} from '../core/difficulty';

import {

  AXIS_LABELS,

  axesFromPreset,

  DEFAULT_AXES,

  type AxisLevel,

  type DifficultyAxes,

} from '../core/difficultyAxes';

import {

  GAME_MODE_LABELS,

  GAME_MODE_ORDER,

  type GameMode,

} from '../core/gameMode';

import { generateRandomSeed } from '../core/rng';

import { clearRunSave, hasRunSave, loadRunSave } from '../core/runSave';

import { isTutorialSeen } from '../core/tutorial';

import { BGM } from '../ui/bgm';

import { createSoundToggleButton } from '../ui/SoundToggleButton';

import { THEME } from '../ui/theme';



export class MenuScene extends Phaser.Scene {

  private difficulty: Difficulty = 'normal';

  private gameMode: GameMode = 'standard';

  private axes: DifficultyAxes = { ...DEFAULT_AXES };

  private useCustomAxes = false;

  private seedValue = '';

  private seedInput?: HTMLInputElement;

  private difficultyButtons: Map<Difficulty, Phaser.GameObjects.Rectangle> = new Map();

  private modeButtons: Map<GameMode, Phaser.GameObjects.Rectangle> = new Map();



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

      .text(width / 2, height * 0.12, 'BALATRO', {

        fontSize: '56px',

        color: THEME.textGold,

        fontStyle: 'bold',

        stroke: '#1a1428',

        strokeThickness: 6,

      })

      .setOrigin(0.5);



    this.add

      .text(width / 2, height * 0.2, 'Roguelike Poker', {

        fontSize: '20px',

        color: THEME.textMuted,

        fontStyle: 'italic',

      })

      .setOrigin(0.5);



    this.createModeSelector(width, height * 0.28);

    this.createDifficultySelector(width, height * 0.36);

    this.createCustomAxesToggle(width, height * 0.44);

    this.createSeedSection(width, height * 0.54);



    if (hasRunSave()) {

      this.createContinueButton(width, height * 0.6);

    }

    this.createStartButton(width, height, hasRunSave());

    this.createLeaderboardButton(width, height * 0.78);

    this.createSettingsButton(width, height * 0.85);

    this.createAchievementsButton(width, height * 0.92);

    createSoundToggleButton(this);



    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroySeedInput());



    BGM.setMenu();

    this.input.once('pointerdown', () => BGM.start());

    BGM.start();

  }



  private createModeSelector(width: number, y: number): void {

    this.add

      .text(width / 2, y - 28, 'Oyun Modu', {

        fontSize: '16px',

        color: THEME.textPrimary,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    const btnW = 150;

    const gap = 16;

    const totalW = GAME_MODE_ORDER.length * btnW + gap;

    const startX = width / 2 - totalW / 2 + btnW / 2;



    GAME_MODE_ORDER.forEach((mode, index) => {

      const x = startX + index * (btnW + gap);

      const btn = this.add

        .rectangle(x, y, btnW, 36, this.getModeColor(mode, false))

        .setInteractive({ useHandCursor: true })

        .setStrokeStyle(2, THEME.panelBorder);

      this.add

        .text(x, y, GAME_MODE_LABELS[mode], {

          fontSize: '14px',

          color: '#ffffff',

          fontStyle: 'bold',

        })

        .setOrigin(0.5);

      btn.on('pointerdown', () => this.setGameMode(mode));

      this.modeButtons.set(mode, btn);

    });

    this.refreshModeButtons();

  }



  private createDifficultySelector(width: number, y: number): void {

    this.add

      .text(width / 2, y - 28, 'Zorluk', {

        fontSize: '16px',

        color: THEME.textPrimary,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    const btnW = 110;

    const gap = 12;

    const totalW = DIFFICULTY_ORDER.length * btnW + (DIFFICULTY_ORDER.length - 1) * gap;

    const startX = width / 2 - totalW / 2 + btnW / 2;



    DIFFICULTY_ORDER.forEach((diff, index) => {

      const x = startX + index * (btnW + gap);

      const btn = this.add

        .rectangle(x, y, btnW, 34, this.getDifficultyColor(diff, false))

        .setInteractive({ useHandCursor: true })

        .setStrokeStyle(2, THEME.panelBorder);

      this.add

        .text(x, y, DIFFICULTY_LABELS[diff], {

          fontSize: '14px',

          color: '#ffffff',

          fontStyle: 'bold',

        })

        .setOrigin(0.5);

      btn.on('pointerdown', () => this.setDifficulty(diff));

      this.difficultyButtons.set(diff, btn);

    });

    this.refreshDifficultyButtons();

  }



  private createCustomAxesToggle(width: number, y: number): void {

    const toggleBtn = this.add

      .rectangle(width / 2, y, 220, 32, this.useCustomAxes ? THEME.accent : THEME.panel)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, THEME.panelBorder);

    this.add

      .text(width / 2, y, 'Özel eksenler', {

        fontSize: '14px',

        color: '#fff',

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    toggleBtn.on('pointerdown', () => {

      this.useCustomAxes = !this.useCustomAxes;

      toggleBtn.setFillStyle(this.useCustomAxes ? THEME.accent : THEME.panel);

      if (!this.useCustomAxes) {

        this.axes = axesFromPreset(this.difficulty);

      }

    });



    const axisKeys: (keyof DifficultyAxes)[] = ['score', 'economy', 'boss'];

    axisKeys.forEach((key, i) => {

      const ax = width / 2 - 120 + i * 120;

      this.add

        .text(ax, y + 28, AXIS_LABELS[key], { fontSize: '11px', color: THEME.textMuted })

        .setOrigin(0.5);

      const minus = this.add

        .rectangle(ax - 28, y + 48, 24, 24, 0x2a2a3e)

        .setInteractive({ useHandCursor: true });

      const plus = this.add

        .rectangle(ax + 28, y + 48, 24, 24, 0x2a2a3e)

        .setInteractive({ useHandCursor: true });

      const valText = this.add

        .text(ax, y + 48, String(this.axes[key]), {

          fontSize: '14px',

          color: THEME.textGold,

          fontStyle: 'bold',

        })

        .setOrigin(0.5);

      minus.on('pointerdown', () => {

        this.useCustomAxes = true;

        toggleBtn.setFillStyle(THEME.accent);

        this.axes[key] = Math.max(0, this.axes[key] - 1) as AxisLevel;

        valText.setText(String(this.axes[key]));

      });

      plus.on('pointerdown', () => {

        this.useCustomAxes = true;

        toggleBtn.setFillStyle(THEME.accent);

        this.axes[key] = Math.min(2, this.axes[key] + 1) as AxisLevel;

        valText.setText(String(this.axes[key]));

      });

    });

  }



  private createSeedSection(width: number, height: number): void {

    const y = height;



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

      .rectangle(width / 2, height, 220, 44, THEME.accentGreen)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, THEME.accent);



    this.add

      .text(width / 2, height, 'Devam Et', {

        fontSize: '22px',

        color: '#1a1a2e',

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    btn.on('pointerdown', () => this.continueRun());

  }



  private createStartButton(width: number, height: number, hasSave: boolean): void {

    const y = hasSave ? height * 0.66 : height * 0.64;

    const btn = this.add

      .rectangle(width / 2, y, 220, 50, THEME.accentPink)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, THEME.accent);



    this.add

      .text(width / 2, y, 'Yeni Koşu', {

        fontSize: '24px',

        color: '#ffffff',

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    btn.on('pointerdown', () => this.startRun());

  }



  private createLeaderboardButton(width: number, y: number): void {

    const btn = this.add

      .rectangle(width / 2, y, 200, 40, THEME.panel)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, 0xd4a017);



    this.add

      .text(width / 2, y, 'Skor Tablosu', {

        fontSize: '16px',

        color: THEME.textGold,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    btn.on('pointerdown', () => {

      this.destroySeedInput();

      this.scene.start('LeaderboardScene');

    });

  }



  private createSettingsButton(width: number, y: number): void {

    const btn = this.add

      .rectangle(width / 2, y, 200, 40, THEME.panel)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, THEME.accent);



    this.add

      .text(width / 2, y, 'Ayarlar', {

        fontSize: '16px',

        color: THEME.textPrimary,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    btn.on('pointerdown', () => {

      this.destroySeedInput();

      this.scene.start('SettingsScene');

    });

  }



  private createAchievementsButton(width: number, y: number): void {

    const btn = this.add

      .rectangle(width / 2, y, 200, 40, THEME.panel)

      .setInteractive({ useHandCursor: true })

      .setStrokeStyle(2, THEME.accentGreen);



    this.add

      .text(width / 2, y, 'Başarımlar', {

        fontSize: '16px',

        color: THEME.textGreen,

        fontStyle: 'bold',

      })

      .setOrigin(0.5);



    btn.on('pointerdown', () => {

      this.destroySeedInput();

      this.scene.start('AchievementsScene');

    });

  }



  private setDifficulty(diff: Difficulty): void {

    this.difficulty = diff;

    if (!this.useCustomAxes) {

      this.axes = axesFromPreset(diff);

    }

    this.refreshDifficultyButtons();

  }



  private setGameMode(mode: GameMode): void {

    this.gameMode = mode;

    this.refreshModeButtons();

  }



  private refreshDifficultyButtons(): void {

    for (const [diff, btn] of this.difficultyButtons) {

      const selected = diff === this.difficulty;

      btn.setFillStyle(this.getDifficultyColor(diff, selected));

      btn.setStrokeStyle(2, selected ? 0xf1c40f : THEME.panelBorder);

    }

  }



  private refreshModeButtons(): void {

    for (const [mode, btn] of this.modeButtons) {

      const selected = mode === this.gameMode;

      btn.setFillStyle(this.getModeColor(mode, selected));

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



  private getModeColor(mode: GameMode, selected: boolean): number {

    if (!selected) return 0x2a2a3e;

    return mode === 'boss_hunt' ? 0x6a4c93 : THEME.accent;

  }



  private startRun(): void {

    const seed = (this.seedInput?.value.trim() || this.seedValue || '').toUpperCase();

    this.destroySeedInput();

    clearRunSave();

    this.scene.start('GameScene', {

      showBlindIntro: true,

      showTutorial: !isTutorialSeen(),

      difficulty: this.difficulty,

      gameMode: this.gameMode,

      axes: this.axes,

      useCustomAxes: this.useCustomAxes,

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


