import Phaser from 'phaser';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  type Difficulty,
} from '../core/difficulty';
import { buildBoardKey, type DifficultyAxes } from '../core/difficultyAxes';
import {
  GAME_MODE_LABELS,
  GAME_MODE_ORDER,
  type GameMode,
} from '../core/gameMode';
import { fetchLeaderboard, type LeaderboardEntry } from '../core/leaderboard';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { THEME } from '../ui/theme';

export class LeaderboardScene extends Phaser.Scene {
  private selectedMode: GameMode = 'standard';
  private selectedDifficulty: Difficulty = 'normal';
  private listText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'LeaderboardScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(THEME.bg);

    this.add
      .rectangle(width / 2, height / 2, width, height, THEME.feltDark, 0.85);

    this.add
      .text(width / 2, 48, 'Skor Tablosu', {
        fontSize: '36px',
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 88, 'Zafer skoru (accumulated) · Top 50', {
        fontSize: '14px',
        color: THEME.textMuted,
      })
      .setOrigin(0.5);

    this.createFilterRow(width, 130, 'Mod', GAME_MODE_ORDER, GAME_MODE_LABELS, (m) => {
      this.selectedMode = m as GameMode;
      void this.refreshList();
    });

    this.createFilterRow(width, 175, 'Zorluk', DIFFICULTY_ORDER, DIFFICULTY_LABELS, (d) => {
      this.selectedDifficulty = d as Difficulty;
      void this.refreshList();
    });

    this.statusText = this.add
      .text(width / 2, 220, 'Yükleniyor...', {
        fontSize: '14px',
        color: THEME.textGreen,
      })
      .setOrigin(0.5);

    this.listText = this.add
      .text(width / 2, 250, '', {
        fontSize: '16px',
        color: THEME.textPrimary,
        align: 'center',
        lineSpacing: 6,
        fontFamily: 'monospace',
      })
      .setOrigin(0.5, 0);

    const backBtn = this.add
      .rectangle(width / 2, height - 56, 200, 44, THEME.accentPink)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(width / 2, height - 56, 'Ana Menü', {
        fontSize: '18px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    createSoundToggleButton(this);
    BGM.setMenu();
    BGM.start();
    void this.refreshList();
  }

  private createFilterRow<T extends string>(
    width: number,
    y: number,
    label: string,
    options: readonly T[],
    labels: Record<string, string>,
    onPick: (value: T) => void,
  ): void {
    this.add
      .text(width / 2 - 200, y, label, {
        fontSize: '14px',
        color: THEME.textMuted,
      })
      .setOrigin(0, 0.5);

    const btnW = 100;
    const gap = 8;
    const total = options.length * btnW + (options.length - 1) * gap;
    let x = width / 2 - total / 2 + btnW / 2;

    for (const opt of options) {
      const btn = this.add
        .rectangle(x, y, btnW, 32, THEME.panel)
        .setInteractive({ useHandCursor: true })
        .setStrokeStyle(1, THEME.panelBorder);
      this.add
        .text(x, y, labels[opt] ?? opt, { fontSize: '13px', color: '#fff' })
        .setOrigin(0.5);
      btn.on('pointerdown', () => onPick(opt));
      x += btnW + gap;
    }
  }

  private getBoardKey(): string {
    const axes: DifficultyAxes = { score: 1, economy: 1, boss: 1 };
    if (this.selectedDifficulty === 'easy') {
      axes.score = 0;
      axes.economy = 0;
      axes.boss = 0;
    } else if (this.selectedDifficulty === 'hard') {
      axes.score = 2;
      axes.economy = 2;
      axes.boss = 1;
    }
    return buildBoardKey(this.selectedMode, this.selectedDifficulty, axes);
  }

  private async refreshList(): Promise<void> {
    if (!this.listText || !this.statusText) return;
    this.statusText.setText('Yükleniyor...');
    this.listText.setText('');

    try {
      const entries = await fetchLeaderboard(this.getBoardKey());
      this.statusText.setText(`Tablo: ${this.getBoardKey()}`);
      this.listText.setText(this.formatEntries(entries));
    } catch {
      this.statusText.setText('API bağlantısı yok — sunucu çalışıyor mu?');
      this.listText.setText('');
    }
  }

  private formatEntries(entries: LeaderboardEntry[]): string {
    if (entries.length === 0) {
      return 'Henüz skor yok.\nİlk zaferi sen kaydet!';
    }
    return entries
      .slice(0, 50)
      .map((e) => `${String(e.rank).padStart(2, ' ')}. ${e.initials}  ${e.score}`)
      .join('\n');
  }
}
