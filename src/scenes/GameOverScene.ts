import Phaser from 'phaser';
import { DIFFICULTY_LABELS, type Difficulty } from '../core/difficulty';
import { GAME_MODE_LABELS, type GameMode } from '../core/gameMode';
import {
  getSavedInitials,
  makeBoardKey,
  saveInitials,
  submitScore,
  validateInitialsClient,
} from '../core/leaderboard';
import type { RunStats } from '../core/gameState';
import {
  buildRunEndContext,
  processRunEnd,
  type AchievementUnlock,
} from '../core/achievements';
import type { GameState } from '../core/gameState';
import { clearRunSave } from '../core/runSave';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { THEME } from '../ui/theme';

export interface GameOverData {
  victory: boolean;
  reason?: string;
  seed?: string;
  difficulty?: Difficulty;
  gameMode?: GameMode;
  /** When set, achievements are processed from this state. */
  state?: GameState;
  stats: RunStats & {
    blindsReached: number;
    totalBlinds: number;
    antesCompleted?: number;
    totalAntes?: number;
    currentAnte?: number;
    finalMoney: number;
    finalScore?: number;
    targetScore?: number;
  };
}

export class GameOverScene extends Phaser.Scene {
  private data_!: GameOverData;
  private newAchievements: AchievementUnlock[] = [];
  private initialsInput?: HTMLInputElement;
  private scoreSubmitStatus?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: GameOverData): void {
    this.data_ = data;
    clearRunSave();
    if (data.state) {
      this.newAchievements = processRunEnd(buildRunEndContext(data.state, data.victory));
    }
  }

  create(): void {
    const { width, height } = this.scale;
    const { victory, reason, stats } = this.data_;

    this.cameras.main.setBackgroundColor(THEME.bg);

    this.add
      .rectangle(width / 2, height / 2, width, height, THEME.feltDark, 0.85);

    const panel = this.add
      .rectangle(width / 2, height / 2, 480, victory ? 460 : 420, THEME.panel)
      .setStrokeStyle(3, victory ? THEME.accent : THEME.accentPink);

    const title = victory ? 'Zafer!' : 'Koşu Bitti';
    const titleColor = victory ? THEME.textGold : THEME.textPink;

    this.add
      .text(width / 2, height / 2 - 150, title, {
        fontSize: '42px',
        color: titleColor,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const subtitle = victory
      ? `Tüm anteleri tamamladın! (${stats.antesCompleted ?? stats.totalAntes ?? 3}/${stats.totalAntes ?? 3})`
      : reason ?? 'Hedef skora ulaşamadın.';

    this.add
      .text(width / 2, height / 2 - 100, subtitle, {
        fontSize: '18px',
        color: THEME.textPrimary,
        align: 'center',
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5);

    const statLines = victory
      ? [
          `Tamamlanan ante: ${stats.antesCompleted ?? stats.totalAntes ?? 3} / ${stats.totalAntes ?? 3}`,
          `Geçilen blind: ${stats.blindsBeaten} / ${stats.totalBlinds}`,
          `Koşu skoru: ${stats.finalScore ?? 0}`,
          `Kazanılan para: $${stats.moneyEarned}`,
          `Toplam bakiye: $${stats.finalMoney}`,
          `Toplanan joker: ${stats.jokersCollected}`,
        ]
      : [
          `Ulaşılan ante: ${stats.currentAnte ?? 1} / ${stats.totalAntes ?? 3}`,
          `Ulaşılan blind: ${stats.blindsReached} / ${stats.totalBlinds}`,
          stats.finalScore !== undefined
            ? `Skor: ${stats.finalScore} / ${stats.targetScore}`
            : '',
          `Toplanan joker: ${stats.jokersCollected}`,
          `Kazanılan para: $${stats.moneyEarned}`,
        ].filter(Boolean);

    this.add
      .text(width / 2, height / 2 - 20, statLines.join('\n'), {
        fontSize: '17px',
        color: THEME.textMuted,
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5);

    const diffLabel = this.data_.difficulty
      ? DIFFICULTY_LABELS[this.data_.difficulty]
      : 'Normal';
    const seedLine = this.data_.seed
      ? `Seed: ${this.data_.seed} (${diffLabel})`
      : '';

    if (seedLine) {
      this.add
        .text(width / 2, height / 2 + 72, seedLine, {
          fontSize: '14px',
          color: THEME.textGreen,
          fontFamily: 'monospace',
        })
        .setOrigin(0.5);

      this.add
        .text(width / 2, height / 2 + 96, 'Seed\'i paylaşarak aynı koşuyu tekrarlayabilirsin', {
          fontSize: '12px',
          color: THEME.textMuted,
        })
        .setOrigin(0.5);
    }

    if (this.newAchievements.length > 0) {
      const achLines = this.newAchievements.map((a) => `🏆 ${a.name}`).join('\n');
      this.add
        .text(width / 2, height / 2 + (seedLine ? 130 : 88), `Yeni başarımlar:\n${achLines}`, {
          fontSize: '14px',
          color: THEME.textGold,
          align: 'center',
          lineSpacing: 4,
        })
        .setOrigin(0.5);
    }

    let btnY = height / 2 + (this.newAchievements.length > 0 ? 175 : 140);
    if (victory && stats.finalScore !== undefined && this.data_.state) {
      btnY += 40;
      this.createScoreSubmitSection(width, height / 2 + (this.newAchievements.length > 0 ? 130 : 95), stats.finalScore);
    }

    this.createButton(width / 2 - 120, btnY, 'Ana Menü', THEME.accentPink, () => {
      this.destroyInitialsInput();
      this.scene.start('MenuScene');
    });

    this.createButton(width / 2 + 120, btnY, 'Yeni Koşu', THEME.accentGreen, () => {
      this.destroyInitialsInput();
      this.scene.start('GameScene', {
        showBlindIntro: true,
        difficulty: this.data_.difficulty,
        gameMode: this.data_.state?.gameMode,
        axes: this.data_.state?.axes,
      });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroyInitialsInput());

    createSoundToggleButton(this);
    if (this.data_.state) {
      BGM.setRunFromState(this.data_.state);
    } else {
      BGM.setMenu();
    }
    BGM.start();

    panel.setAlpha(0);
    this.tweens.add({ targets: panel, alpha: 1, duration: 350 });
  }

  private createScoreSubmitSection(width: number, y: number, score: number): void {
    const state = this.data_.state;
    if (!state) return;

    this.add
      .text(width / 2, y - 28, 'Skor tablosuna gönder (3 harf)', {
        fontSize: '14px',
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const inputStyle = [
      'width: 72px',
      'height: 36px',
      'font-size: 20px',
      'font-family: monospace',
      'text-align: center',
      'text-transform: uppercase',
      'border: 2px solid #0f3460',
      'border-radius: 6px',
      'background: #16213e',
      'color: #e0e0e0',
    ].join(';');

    const dom = this.add.dom(width / 2 - 60, y, 'input', inputStyle);
    dom.setOrigin(0.5, 0.5);
    const el = dom.node as HTMLInputElement;
    el.maxLength = 3;
    el.value = getSavedInitials();
    el.placeholder = 'ABC';
    this.initialsInput = el;

    const submitBtn = this.add
      .rectangle(width / 2 + 70, y, 120, 36, THEME.accentGreen)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(width / 2 + 70, y, 'Gönder', {
        fontSize: '16px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.scoreSubmitStatus = this.add
      .text(width / 2, y + 32, '', {
        fontSize: '12px',
        color: THEME.textMuted,
        align: 'center',
        wordWrap: { width: 360 },
      })
      .setOrigin(0.5);

    submitBtn.on('pointerdown', () => {
      void this.handleScoreSubmit(score, state);
    });
  }

  private async handleScoreSubmit(score: number, state: GameState): Promise<void> {
    const raw = this.initialsInput?.value ?? '';
    const clientErr = validateInitialsClient(raw);
    if (clientErr) {
      this.scoreSubmitStatus?.setText(clientErr);
      return;
    }
    const initials = raw.trim().toUpperCase();
    const boardKey = makeBoardKey(state.gameMode, state.difficulty, state.axes);
    this.scoreSubmitStatus?.setText('Gönderiliyor...');
    try {
      await submitScore(initials, score, boardKey);
      saveInitials(initials);
      this.scoreSubmitStatus?.setText(`Skor kaydedildi! (${GAME_MODE_LABELS[state.gameMode]})`);
    } catch (err) {
      this.scoreSubmitStatus?.setText(
        err instanceof Error ? err.message : 'Gönderim başarısız',
      );
    }
  }

  private destroyInitialsInput(): void {
    this.initialsInput = undefined;
  }

  private createButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): void {
    const btn = this.add
      .rectangle(x, y, 200, 48, color)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(x, y, label, {
        fontSize: '20px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const hover = Phaser.Display.Color.IntegerToColor(color);
    const lighter = Phaser.Display.Color.GetColor(
      Math.min(255, hover.red + 30),
      Math.min(255, hover.green + 30),
      Math.min(255, hover.blue + 30),
    );

    btn.on('pointerover', () => btn.setFillStyle(lighter));
    btn.on('pointerout', () => btn.setFillStyle(color));
    btn.on('pointerdown', onClick);
  }
}
