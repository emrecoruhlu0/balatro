import Phaser from 'phaser';
import type { Difficulty } from '../core/difficulty';
import { DIFFICULTY_LABELS } from '../core/difficulty';
import {
  buildMidRunContext,
  checkMidRunAchievements,
  recordRunStart,
} from '../core/achievements';
import { GameState } from '../core/gameState';
import { evaluateHand } from '../core/handEvaluator';
import { getTopHandLevels } from '../core/handLevels';
import { calculateScore } from '../core/scoring';
import type { BlindDefinition } from '../core/blinds';
import { getBossDramaHints } from '../core/bossDrama';
import {
  canOfferContract,
  getContractPreview,
  type ContractChoice,
} from '../core/contracts';
import { getBossRuleText, isBossBlind } from '../core/blinds';
import type { GameMode } from '../core/gameMode';
import type { DifficultyAxes } from '../core/difficultyAxes';
import type { ConsumableDefinition } from '../core/consumables';
import { MAX_CONSUMABLE_SLOTS } from '../core/consumables';
import type { Suit } from '../core/deck';
import { getPlayBlindPreview, getSkipBlindPreview } from '../core/tags';
import { SUIT_SYMBOLS } from '../core/deck';
import { ABSOLUTE_MAX_JOKER_SLOTS } from '../core/jokers';
import {
  getHandLevel,
  getHandTypeName,
  getLeveledHandStats,
  HAND_TYPES,
} from '../core/handLevels';
import type { HandType } from '../core/handEvaluator';
import { CardSprite } from '../ui/CardSprite';
import { playHandScoreAnimation } from '../ui/HandScoreAnimator';
import { ConsumableSlot } from '../ui/ConsumableSlot';
import { HandPreview } from '../ui/HandPreview';
import { JokerSlot } from '../ui/JokerSlot';
import { JokerTooltip } from '../ui/JokerTooltip';
import { ScorePopup } from '../ui/ScorePopup';
import { AchievementToast } from '../ui/AchievementToast';
import type { ScoreResult } from '../core/scoring';
import type { JokerDefinition } from '../core/jokers';
import { clearRunSave, saveRunInGame, saveRunInShop } from '../core/runSave';
import { Shop } from '../core/shop';
import { markTutorialSeen, TUTORIAL_STEPS } from '../core/tutorial';
import { setScoringFastForward, shouldPlayScreenShake, tweenOrInstant } from '../ui/animUtils';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { Sounds } from '../ui/sounds';
import {
  bossPortraitTextureReady,
  playBossPortraitAnim,
} from '../ui/bossPortraits';
import { getBossTheme, hexColor } from '../ui/bossThemes';
import { THEME } from '../ui/theme';
import {
  bindSceneResize,
  clampW,
  computeGameLayout,
  dim,
  fs,
  type GameLayout,
} from '../ui/layout';
import type { GameOverData } from './GameOverScene';
import type { Card } from '../core/deck';

export class GameScene extends Phaser.Scene {
  private state!: GameState;
  private cardSprites: CardSprite[] = [];
  private jokerSlots: JokerSlot[] = [];
  private consumableSlots: ConsumableSlot[] = [];
  private consumableUseState?: {
    slotIndex: number;
    def: ConsumableDefinition;
    phase: 'card' | 'suit' | 'second_card';
    firstCardId?: string;
  };
  private playButton!: Phaser.GameObjects.Rectangle;
  private discardButton!: Phaser.GameObjects.Rectangle;
  private anteText!: Phaser.GameObjects.Text;
  private blindNameText!: Phaser.GameObjects.Text;
  private bossRuleText!: Phaser.GameObjects.Text;
  private targetText!: Phaser.GameObjects.Text;
  private runScoreText!: Phaser.GameObjects.Text;
  private totalRunScoreText!: Phaser.GameObjects.Text;
  private runScoreBg!: Phaser.GameObjects.Rectangle;
  private handsText!: Phaser.GameObjects.Text;
  private discardsText!: Phaser.GameObjects.Text;
  private moneyText!: Phaser.GameObjects.Text;
  private handLevelsText!: Phaser.GameObjects.Text;
  private seedText!: Phaser.GameObjects.Text;
  private infoText!: Phaser.GameObjects.Text;
  private handPreview!: HandPreview;
  private jokerTooltip!: JokerTooltip;
  private popup?: ScorePopup;
  private overlay?: Phaser.GameObjects.Container;
  private inputLocked = false;
  private showBlindIntro = false;
  private showTutorial = false;
  private previousHandIds: string[] = [];
  private feltBg!: Phaser.GameObjects.Rectangle;
  private hudBar!: Phaser.GameObjects.Rectangle;
  private bossPortraitFrame!: Phaser.GameObjects.Rectangle;
  private bossPortrait!: Phaser.GameObjects.Sprite;
  private playLabel!: Phaser.GameObjects.Text;
  private discardLabel!: Phaser.GameObjects.Text;
  private tarotLabel!: Phaser.GameObjects.Text;
  private gameLayout!: GameLayout;
  private onResize = () => this.applyLayout();
  private scoringSequenceActive = false;
  private scoringFastForwardHeld = false;
  private onScoringPointerDown = () => this.handleScoringFastForward(true);
  private onScoringPointerUp = () => this.handleScoringFastForward(false);
  private onBackgroundPointerDown = (
    _pointer: Phaser.Input.Pointer,
    objects: Phaser.GameObjects.GameObject[],
  ) => {
    if (this.inputLocked || this.state.blindOutcome !== 'playing') return;
    if (this.overlay || this.consumableUseState) return;
    if (this.state.selectedIds.size === 0) return;
    if (this.isPointerOverCard(objects)) return;
    if (objects.length > 0) return;
    this.clearCardSelection();
  };

  constructor() {
    super({ key: 'GameScene' });
  }

  init(
    data: {
      state?: GameState;
      showBlindIntro?: boolean;
      showTutorial?: boolean;
      difficulty?: Difficulty;
      seed?: string;
      gameMode?: GameMode;
      axes?: DifficultyAxes;
      useCustomAxes?: boolean;
    } = {},
  ): void {
    // Phaser reuses this scene instance; without an explicit state, start a fresh run.
    this.state =
      data.state ??
      new GameState({
        difficulty: data.difficulty,
        seed: data.seed,
        gameMode: data.gameMode,
        axes: data.axes,
        useCustomAxes: data.useCustomAxes,
      });
    this.showBlindIntro = data.showBlindIntro ?? !data.state;
    this.showTutorial = data.showTutorial ?? false;
    if (!data.state) {
      recordRunStart();
    }
  }

  create(): void {
    this.jokerSlots = [];
    this.consumableSlots = [];
    this.consumableUseState = undefined;
    this.cardSprites = [];
    this.overlay = undefined;
    this.popup = undefined;
    this.inputLocked = false;
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor(THEME.bg);
    this.feltBg = this.add.rectangle(width / 2, height / 2, width, height, THEME.felt, 0.35);

    this.runScoreBg = this.add
      .rectangle(width / 2, 48, 160, 44, THEME.panel, 0.9)
      .setStrokeStyle(2, THEME.panelBorder);

    this.hudBar = this.add
      .rectangle(width / 2, 60, width - 24, 108, THEME.panel, 0.85)
      .setStrokeStyle(2, THEME.panelBorder);

    this.bossPortraitFrame = this.add
      .rectangle(0, 0, 56, 56, THEME.panel, 0.95)
      .setStrokeStyle(2, THEME.panelBorder)
      .setDepth(12)
      .setVisible(false);

    this.bossPortrait = this.add
      .sprite(0, 0, 'boss_glass', 0)
      .setDisplaySize(48, 48)
      .setDepth(13)
      .setVisible(false);

    this.anteText = this.add.text(32, 10, '', {
      fontSize: fs(this, 14),
      color: THEME.textMuted,
      fontStyle: 'bold',
    });

    this.blindNameText = this.add.text(32, 28, '', {
      fontSize: fs(this, 20),
      color: THEME.textGold,
      fontStyle: 'bold',
    });

    this.bossRuleText = this.add.text(32, 52, '', {
      fontSize: fs(this, 13),
      color: '#ff6b6b',
      wordWrap: { width: width * 0.45 },
    });

    this.targetText = this.add.text(32, 72, '', {
      fontSize: fs(this, 15),
      color: THEME.textMuted,
    });

    this.runScoreText = this.add.text(width / 2, 48, '', {
      fontSize: fs(this, 26),
      color: THEME.textGreen,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.totalRunScoreText = this.add.text(width / 2, 58, '', {
      fontSize: fs(this, 11),
      color: THEME.textMuted,
    }).setOrigin(0.5);

    this.handsText = this.add.text(width - 32, 14, '', {
      fontSize: fs(this, 16),
      color: THEME.textPrimary,
    }).setOrigin(1, 0);

    this.discardsText = this.add.text(width - 32, 40, '', {
      fontSize: fs(this, 16),
      color: THEME.textPrimary,
    }).setOrigin(1, 0);

    this.moneyText = this.add.text(width - 32, 66, '', {
      fontSize: fs(this, 17),
      color: THEME.textGold,
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    this.handLevelsText = this.add.text(32, 88, '', {
      fontSize: fs(this, 12),
      color: THEME.textGreen,
    });

    this.seedText = this.add.text(width - 32, height - 12, '', {
      fontSize: fs(this, 11),
      color: THEME.textMuted,
      fontFamily: 'monospace',
    }).setOrigin(1, 1);

    this.jokerTooltip = new JokerTooltip(this);

    const jokerHover = {
      onEnter: (joker: JokerDefinition, x: number, y: number) =>
        this.jokerTooltip.show(joker, x, y),
      onLeave: () => this.jokerTooltip.hide(),
    };

    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = new JokerSlot(
        this,
        0,
        0,
        this.state.ownedJokers[i],
        true,
        i,
        jokerHover,
      );
      slot.setVisible(i < this.state.maxJokerSlots);
      this.jokerSlots.push(slot);
    }

    for (let i = 0; i < MAX_CONSUMABLE_SLOTS; i++) {
      const slot = new ConsumableSlot(
        this,
        0,
        0,
        this.state.consumableInventory.getAt(i),
        i,
      );
      slot.on('pointerdown', () => this.onConsumableSlotClick(i));
      this.consumableSlots.push(slot);
    }

    this.tarotLabel = this.add
      .text(width / 2, 132, 'Tarot', {
        fontSize: fs(this, 11),
        color: '#a78bfa',
      })
      .setOrigin(0.5);

    const maxSel = this.state.maxSelectable;
    this.infoText = this.add.text(width / 2, 168, `1–${maxSel} kart seç`, {
      fontSize: fs(this, 16),
      color: THEME.textMuted,
    }).setOrigin(0.5);

    this.handPreview = new HandPreview(this, width / 2, 228);

    this.discardButton = this.add
      .rectangle(0, 0, 160, 50, 0x555555)
      .setInteractive({ useHandCursor: true });

    this.discardLabel = this.add
      .text(0, 0, 'At', {
        fontSize: fs(this, 22),
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.playButton = this.add
      .rectangle(0, 0, 160, 50, 0x555555)
      .setInteractive({ useHandCursor: true });

    this.playLabel = this.add
      .text(0, 0, 'Oyna', {
        fontSize: fs(this, 22),
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.discardButton.on('pointerdown', () => this.onDiscard());
    this.discardButton.on('pointerover', () => {
      if (this.state.canDiscard()) this.discardButton.setFillStyle(0x7f8c8d);
    });
    this.discardButton.on('pointerout', () => this.updateActionButtons());

    this.playButton.on('pointerdown', () => this.onPlay());
    this.playButton.on('pointerover', () => {
      if (this.state.canPlay()) this.playButton.setFillStyle(0x6ee7b7);
    });
    this.playButton.on('pointerout', () => this.updateActionButtons());

    createSoundToggleButton(this, {
      position: () => {
        const L = computeGameLayout(
          this,
          this.state.hand.length || this.state.handSize,
          this.state.maxJokerSlots,
        );
        const half = dim(this, 20);
        const margin = dim(this, 12);
        return {
          x: this.scale.width - margin - half,
          y: L.hudBarY + L.hudBarH / 2 + margin + half,
        };
      },
    });
    BGM.setRunFromState(this.state);
    BGM.start();
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', this.onBackgroundPointerDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.onBackgroundPointerDown);
    });
    bindSceneResize(this, this.onResize);
    this.applyLayout();
    this.updateHud();
    this.previousHandIds = this.state.hand.map((c) => c.id);
    this.renderHand(false);
    this.updateActionButtons();
    this.updateHandPreview();

    if (this.showTutorial) {
      this.inputLocked = true;
      this.time.delayedCall(150, () => this.showTutorialOverlay(() => this.afterTutorial()));
    } else if (this.state.blindOutcome === 'won') {
      this.inputLocked = true;
      this.time.delayedCall(150, () => this.showBlindWinOverlay());
    } else if (this.showBlindIntro) {
      this.time.delayedCall(150, () => this.showBlindStartOverlay());
    }
  }

  private applyLayout(): void {
    const { width, height } = this.scale;
    this.gameLayout = computeGameLayout(
      this,
      this.state.hand.length || this.state.handSize,
      this.state.maxJokerSlots,
    );
    const L = this.gameLayout;
    const margin = dim(this, 32);
    const leftX = this.layoutBossHud(margin, L.hudBarY, L.hudBarH);

    this.feltBg.setPosition(width / 2, height / 2);
    this.feltBg.setSize(width, height);

    this.hudBar.setPosition(width / 2, L.hudBarY);
    this.hudBar.setSize(L.hudBarW, L.hudBarH);

    const runScoreCenterY = (L.runScoreY + L.runScoreTotalY) / 2;
    this.runScoreBg.setPosition(width / 2, runScoreCenterY);
    this.runScoreBg.setSize(L.runScoreBgW, L.runScoreBgH);
    this.runScoreText.setPosition(width / 2, L.runScoreY);
    this.runScoreText.setFontSize(fs(this, 26));
    this.totalRunScoreText.setPosition(width / 2, L.runScoreTotalY);
    this.totalRunScoreText.setFontSize(fs(this, 11));

    this.anteText.setPosition(leftX, dim(this, 10));
    this.anteText.setFontSize(fs(this, 14));
    this.blindNameText.setPosition(leftX, dim(this, 28));
    this.blindNameText.setFontSize(fs(this, 20));
    this.bossRuleText.setPosition(leftX, dim(this, 52));
    this.bossRuleText.setFontSize(fs(this, 13));
    this.bossRuleText.setWordWrapWidth(width * 0.45 - (leftX - margin));
    this.targetText.setPosition(leftX, dim(this, 72));
    this.targetText.setFontSize(fs(this, 15));
    this.handLevelsText.setPosition(leftX, dim(this, 88));
    this.handLevelsText.setFontSize(fs(this, 12));

    this.handsText.setPosition(width - margin, dim(this, 14));
    this.handsText.setFontSize(fs(this, 16));
    this.discardsText.setPosition(width - margin, dim(this, 40));
    this.discardsText.setFontSize(fs(this, 16));
    this.moneyText.setPosition(width - margin, dim(this, 66));
    this.moneyText.setFontSize(fs(this, 17));
    this.seedText.setPosition(width - margin, height - dim(this, 12));
    this.seedText.setFontSize(fs(this, 11));

    const maxSlots = this.state.maxJokerSlots;
    const slotsTotalW =
      maxSlots * L.jokerSlotW + (maxSlots - 1) * L.jokerSlotGap;
    const slotsStartX = (width - slotsTotalW) / 2 + L.jokerSlotW / 2;

    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = this.jokerSlots[i];
      if (!slot) continue;
      slot.setVisible(i < maxSlots);
      slot.setPosition(slotsStartX + i * (L.jokerSlotW + L.jokerSlotGap), L.jokerRowY);
      slot.setCompactSize(L.jokerSlotW, L.jokerSlotH);
    }

    const consTotalW =
      MAX_CONSUMABLE_SLOTS * L.consumableSlotW +
      (MAX_CONSUMABLE_SLOTS - 1) * L.consumableSlotGap;
    const consStartX = (width - consTotalW) / 2 + L.consumableSlotW / 2;

    this.tarotLabel.setPosition(width / 2, L.consumableLabelY);
    this.tarotLabel.setFontSize(fs(this, 11));

    for (let i = 0; i < MAX_CONSUMABLE_SLOTS; i++) {
      const slot = this.consumableSlots[i];
      if (!slot) continue;
      slot.setPosition(
        consStartX + i * (L.consumableSlotW + L.consumableSlotGap),
        L.consumableRowY,
      );
      slot.setDimensions(L.consumableSlotW, L.consumableSlotH);
      slot.setInteractive(
        new Phaser.Geom.Rectangle(0, 0, L.consumableSlotW, L.consumableSlotH),
        Phaser.Geom.Rectangle.Contains,
      );
    }

    this.infoText.setPosition(width / 2, L.infoY);
    this.infoText.setFontSize(fs(this, 16));
    this.handPreview.relayout(width / 2, L.previewY, L.previewPanelW);

    this.discardButton.setPosition(width / 2 - L.btnGap, L.btnY);
    this.discardButton.setSize(L.btnW, L.btnH);
    this.discardLabel.setPosition(width / 2 - L.btnGap, L.btnY);
    this.discardLabel.setFontSize(fs(this, 22));

    this.playButton.setPosition(width / 2 + L.btnGap, L.btnY);
    this.playButton.setSize(L.btnW, L.btnH);
    this.playLabel.setPosition(width / 2 + L.btnGap, L.btnY);
    this.playLabel.setFontSize(fs(this, 22));

    if (this.cardSprites.length > 0 && !this.inputLocked) {
      this.renderHand(false);
    }
  }

  private afterTutorial(): void {
    markTutorialSeen();
    if (this.showBlindIntro) {
      this.showBlindStartOverlay();
    } else {
      this.inputLocked = false;
      this.updateActionButtons();
    }
  }

  private showTutorialOverlay(onComplete: () => void): void {
    const { width, height } = this.scale;
    let step = 0;

    const renderStep = () => {
      this.clearOverlay();
      const current = TUTORIAL_STEPS[step];
      const container = this.add.container(0, 0);
      container.setDepth(500);

      const dimBg = this.add
        .rectangle(width / 2, height / 2, width, height, 0x000000, 0.72)
        .setInteractive();
      container.add(dimBg);

      const panelW = clampW(this, 460, 0.9);
      const panel = this.add
        .rectangle(width / 2, height / 2, panelW, dim(this, 240), THEME.panel)
        .setStrokeStyle(3, THEME.accent);
      container.add(panel);

      const stepLabel = this.add
        .text(width / 2, height / 2 - dim(this, 78), `Adım ${step + 1} / ${TUTORIAL_STEPS.length}`, {
          fontSize: fs(this, 14),
          color: THEME.textMuted,
        })
        .setOrigin(0.5);
      container.add(stepLabel);

      const title = this.add
        .text(width / 2, height / 2 - 48, current.title, {
          fontSize: '28px',
          color: THEME.textGold,
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      container.add(title);

      const body = this.add
        .text(width / 2, height / 2 + 4, current.body, {
          fontSize: '18px',
          color: THEME.textPrimary,
          align: 'center',
          wordWrap: { width: 380 },
        })
        .setOrigin(0.5);
      container.add(body);

      const skipBtn = this.add
        .rectangle(width / 2 - 110, height / 2 + 78, 140, 42, 0x555555)
        .setInteractive({ useHandCursor: true });
      const skipLabel = this.add
        .text(width / 2 - 110, height / 2 + 78, 'Atla', {
          fontSize: '16px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      container.add([skipBtn, skipLabel]);

      const isLast = step >= TUTORIAL_STEPS.length - 1;
      const nextBtn = this.add
        .rectangle(width / 2 + 110, height / 2 + 78, 140, 42, THEME.accentGreen)
        .setInteractive({ useHandCursor: true });
      const nextLabel = this.add
        .text(width / 2 + 110, height / 2 + 78, isLast ? 'Başla' : 'Devam', {
          fontSize: '16px',
          color: '#1a1a2e',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      container.add([nextBtn, nextLabel]);

      skipBtn.on('pointerdown', () => {
        this.clearOverlay();
        onComplete();
      });

      nextBtn.on('pointerdown', () => {
        if (isLast) {
          this.clearOverlay();
          onComplete();
          return;
        }
        step += 1;
        renderStep();
      });

      this.overlay = container;
    };

    renderStep();
  }

  private buildGameOverData(victory: boolean, reason?: string): GameOverData {
    this.state.syncJokerStats();
    const am = this.state.anteManager;
    return {
      victory,
      reason,
      seed: this.state.seed,
      difficulty: this.state.difficulty,
      state: this.state,
      stats: {
        moneyEarned: this.state.stats.moneyEarned,
        blindsBeaten: this.state.stats.blindsBeaten,
        jokersCollected: this.state.stats.jokersCollected,
        moneySpent: this.state.stats.moneySpent,
        bossesBeaten: this.state.stats.bossesBeaten,
        bestHandScore: this.state.stats.bestHandScore,
        bestHandMult: this.state.stats.bestHandMult,
        blindsReached: victory ? am.totalBlinds : am.globalBlindNumber,
        totalBlinds: am.totalBlinds,
        antesCompleted: victory ? am.totalAntes : am.antesCompleted,
        totalAntes: am.totalAntes,
        currentAnte: am.currentAnte,
        finalMoney: this.state.money,
        finalScore: victory
          ? this.state.getTotalRunScore()
          : this.state.runScore,
        targetScore: victory ? undefined : this.state.getEffectiveTargetScore(),
      },
    };
  }

  private updateHud(): void {
    const am = this.state.anteManager;
    const blind = am.currentBlind;
    const bossRule = getBossRuleText(blind);

    this.anteText.setText(am.getProgressLabel());
    this.blindNameText.setText(am.getBlindLabel());
    this.bossRuleText.setText(bossRule ?? '');
    this.bossRuleText.setVisible(!!bossRule);
    this.targetText.setText(`Hedef: ${this.state.getEffectiveTargetScore()}`);
    this.runScoreText.setText(`${this.state.runScore}`);
    this.totalRunScoreText.setText(`Toplam ${this.state.getTotalRunScore()}`);
    this.handsText.setText(`Kalan el: ${this.state.handsRemaining}`);
    this.discardsText.setText(`Kalan atış: ${this.state.discardsRemaining}`);
    this.moneyText.setText(`$ ${this.state.money}`);

    this.seedText.setText(
      `${DIFFICULTY_LABELS[this.state.difficulty]} · Seed: ${this.state.seed}`,
    );

    const topLevels = getTopHandLevels(this.state.handLevels, 3);
    if (topLevels.length > 0) {
      const levelLine = topLevels
        .map((entry) => `${entry.name} Lv.${entry.level}`)
        .join('  ·  ');
      this.handLevelsText.setText(`El seviyeleri: ${levelLine}`);
      this.handLevelsText.setVisible(true);
    } else {
      this.handLevelsText.setVisible(false);
    }

    const L = this.gameLayout ?? computeGameLayout(this, this.state.hand.length, this.state.maxJokerSlots);
    const maxSlots = this.state.maxJokerSlots;
    const slotsTotalW = maxSlots * L.jokerSlotW + (maxSlots - 1) * L.jokerSlotGap;
    const slotsStartX = (this.scale.width - slotsTotalW) / 2 + L.jokerSlotW / 2;

    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = this.jokerSlots[i];
      if (!slot) continue;
      slot.setVisible(i < maxSlots);
      slot.setPosition(
        slotsStartX + i * (L.jokerSlotW + L.jokerSlotGap),
        L.jokerRowY,
      );
      slot.setCompactSize(L.jokerSlotW, L.jokerSlotH);
      slot.setJoker(this.state.ownedJokers[i], true);
    }

    this.applyBossVisuals(blind);
    for (let i = 0; i < MAX_CONSUMABLE_SLOTS; i++) {
      this.consumableSlots[i]?.setConsumable(this.state.consumableInventory.getAt(i));
    }
  }

  private layoutBossHud(margin: number, hudBarY: number, hudBarH: number): number {
    const blind = this.state.anteManager.currentBlind;
    const theme = getBossTheme(blind);
    const portraitSize = Math.min(dim(this, 84), hudBarH - dim(this, 12));
    const innerSize = portraitSize - dim(this, 8);
    const showPortrait = !!theme && bossPortraitTextureReady(this, theme.portraitKey);

    if (showPortrait && theme) {
      const px = margin + portraitSize / 2;
      const py = hudBarY;
      this.bossPortraitFrame
        .setPosition(px, py)
        .setSize(portraitSize, portraitSize)
        .setStrokeStyle(2, theme.hudAccent)
        .setVisible(true);
      this.bossPortrait
        .setTexture(theme.portraitKey, 0)
        .setPosition(px, py)
        .setDisplaySize(innerSize, innerSize)
        .setVisible(true);
      playBossPortraitAnim(this.bossPortrait, theme.portraitKey);
      return margin + portraitSize + dim(this, 12);
    }

    this.bossPortrait.anims.stop();
    this.bossPortraitFrame.setVisible(false);
    this.bossPortrait.setVisible(false);
    return margin;
  }

  private applyBossVisuals(blind: BlindDefinition): void {
    const theme = getBossTheme(blind);
    const L = this.gameLayout ?? computeGameLayout(this, this.state.hand.length, this.state.maxJokerSlots);
    const margin = dim(this, 32);
    const leftX = this.layoutBossHud(margin, L.hudBarY, L.hudBarH);

    this.anteText.setX(leftX);
    this.blindNameText.setX(leftX);
    this.bossRuleText.setX(leftX);
    this.targetText.setX(leftX);
    this.handLevelsText.setX(leftX);
    this.bossRuleText.setWordWrapWidth(this.scale.width * 0.45 - (leftX - margin));

    if (theme) {
      this.feltBg.setFillStyle(theme.feltTint, theme.feltAlpha);
      this.hudBar.setStrokeStyle(3, theme.hudAccent);
      this.runScoreBg.setStrokeStyle(2, theme.hudGlow);
      this.blindNameText.setColor(hexColor(theme.hudAccent));
    } else {
      this.feltBg.setFillStyle(THEME.felt, 0.35);
      this.hudBar.setStrokeStyle(2, THEME.panelBorder);
      this.runScoreBg.setStrokeStyle(2, THEME.panelBorder);
      this.blindNameText.setColor(THEME.textGold);
    }
  }

  private updateHandPreview(): void {
    if (this.state.selectedIds.size === 0) {
      this.handPreview.updatePreview(null);
      return;
    }

    const selected = this.state.getSelectedCards();
    const handResult = evaluateHand(selected);
    const score = calculateScore(
      handResult.type,
      selected,
      handResult.cards,
      this.state.jokerManager,
      this.state.handsPlayedThisBlind,
      this.state.handLevels,
      this.state.anteManager.currentBlind,
      this.state.handsRemaining,
    );
    this.handPreview.updatePreview(score);
  }

  private flashRunScore(): void {
    this.runScoreBg.setFillStyle(THEME.accentGreen, 1);
    tweenOrInstant(this, {
      targets: [this.runScoreText, this.totalRunScoreText, this.runScoreBg],
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.runScoreText.setColor('#ffffff');
    this.time.delayedCall(350, () => {
      this.runScoreText.setColor(THEME.textGreen);
      this.runScoreBg.setFillStyle(THEME.panel, 0.9);
      this.runScoreText.setScale(1);
      this.totalRunScoreText.setScale(1);
      this.runScoreBg.setScale(1);
    });
  }

  private renderHand(animateNew: boolean): void {
    const oldIds = new Set(this.previousHandIds);
    this.cardSprites.forEach((s) => s.destroy());
    this.cardSprites = [];

    const { width, height } = this.scale;
    const L = this.gameLayout ?? computeGameLayout(this, this.state.hand.length, this.state.maxJokerSlots);
    const { width: cardW, gap } = L.cardMetrics;
    const totalW = this.state.hand.length * cardW + (this.state.hand.length - 1) * gap;
    const startX = (width - totalW) / 2 + cardW / 2;
    const baseY = L.handY;
    const dealFromY = height + dim(this, 60);

    this.state.hand.forEach((card, i) => {
      const x = startX + i * (cardW + gap);
      const sprite = new CardSprite(
        this,
        x,
        baseY,
        card,
        (c) => this.onCardToggle(c),
        L.cardMetrics,
        (c) => this.onCardRightClick(c),
      );
      const selected = this.state.selectedIds.has(card.id);
      sprite.setSelected(selected, baseY);

      if (animateNew && !oldIds.has(card.id)) {
        sprite.animateDealIn(dealFromY, i * 50);
      }

      this.cardSprites.push(sprite);
    });

    this.previousHandIds = this.state.hand.map((c) => c.id);
  }

  private isPointerOverCard(objects: Phaser.GameObjects.GameObject[]): boolean {
    for (const obj of objects) {
      let node: Phaser.GameObjects.GameObject | null = obj;
      while (node) {
        if (this.cardSprites.includes(node as CardSprite)) return true;
        node = node.parentContainer ?? null;
      }
    }
    return false;
  }

  private clearCardSelection(): void {
    if (this.state.selectedIds.size === 0) return;
    this.state.selectedIds.clear();
    const baseY = this.gameLayout?.handY ?? this.scale.height * 0.55;
    for (const sprite of this.cardSprites) {
      sprite.setSelected(false, baseY);
    }
    const playBlock = this.state.getPlayBlockReason();
    if (playBlock) {
      this.infoText.setText(playBlock);
    } else {
      this.infoText.setText(`1–${this.state.maxSelectable} kart seç`);
    }
    this.updateActionButtons();
    this.updateHandPreview();
  }

  private onCardToggle(card: Card): void {
    if (this.inputLocked || this.state.blindOutcome !== 'playing') return;

    if (this.consumableUseState) {
      this.onConsumableCardTarget(card);
      return;
    }

    const wasSelected = this.state.selectedIds.has(card.id);
    const ok = this.state.toggleSelect(card.id);
    if (!ok) {
      this.infoText.setText(`En fazla ${this.state.maxSelectable} kart seçebilirsin`);
      return;
    }

    const playBlock = this.state.getPlayBlockReason();
    if (playBlock) {
      this.infoText.setText(playBlock);
    }

    Sounds.cardSelect();
    if (!playBlock) {
      this.infoText.setText(
        this.state.selectedIds.size === 0
          ? `1–${this.state.maxSelectable} kart seç`
          : `${this.state.selectedIds.size} kart seçildi`,
      );
    }
    const baseY = this.gameLayout?.handY ?? this.scale.height * 0.55;
    const sprite = this.cardSprites.find((s) => s.cardData.id === card.id);
    sprite?.setSelected(this.state.selectedIds.has(card.id), baseY);
    if (!wasSelected) sprite?.playBounce();
    this.updateActionButtons();
    this.updateHandPreview();
  }

  private onCardRightClick(_card: Card): void {
    if (this.inputLocked || this.state.blindOutcome !== 'playing') return;
    if (this.consumableUseState || this.overlay) return;
    if (this.state.selectedIds.size === 0) return;
    if (!this.state.canDiscard()) {
      if (this.state.discardsRemaining <= 0) {
        this.infoText.setText('Atış hakkın kalmadı');
      } else {
        this.infoText.setText(`Atmak için 1–${this.state.maxSelectable} kart seç`);
      }
      return;
    }
    this.showDiscardConfirmOverlay();
  }

  private showDiscardConfirmOverlay(): void {
    this.clearOverlay();
    const { width, height } = this.scale;
    const count = this.state.selectedIds.size;
    const container = this.add.container(0, 0).setDepth(200);

    const dimBg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.75);
    container.add(dimBg);

    const panel = this.add
      .rectangle(width / 2, height / 2, 420, 240, THEME.panel)
      .setStrokeStyle(3, 0x7f8c8d);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - 60, 'Kartları At', {
        fontSize: '28px',
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const body = this.add
      .text(
        width / 2,
        height / 2 - 8,
        count === 1
          ? 'Seçili kartı atmak istiyor musun?'
          : `${count} seçili kartı atmak istiyor musun?`,
        {
          fontSize: '18px',
          color: THEME.textPrimary,
          align: 'center',
          wordWrap: { width: 360 },
        },
      )
      .setOrigin(0.5);
    container.add(body);

    const confirmBtn = this.add
      .rectangle(width / 2 - 110, height / 2 + 70, 140, 44, 0x7f8c8d)
      .setInteractive({ useHandCursor: true });
    const confirmLabel = this.add
      .text(width / 2 - 110, height / 2 + 70, 'At', {
        fontSize: '20px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add([confirmBtn, confirmLabel]);

    const cancelBtn = this.add
      .rectangle(width / 2 + 110, height / 2 + 70, 140, 44, 0x555555)
      .setInteractive({ useHandCursor: true });
    const cancelLabel = this.add
      .text(width / 2 + 110, height / 2 + 70, 'İptal', {
        fontSize: '20px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add([cancelBtn, cancelLabel]);

    confirmBtn.on('pointerover', () => confirmBtn.setFillStyle(0x95a5a6));
    confirmBtn.on('pointerout', () => confirmBtn.setFillStyle(0x7f8c8d));
    cancelBtn.on('pointerover', () => cancelBtn.setFillStyle(0x666666));
    cancelBtn.on('pointerout', () => cancelBtn.setFillStyle(0x555555));

    let confirmListener: ((pointer: Phaser.Input.Pointer) => void) | undefined;

    const cleanupConfirmListener = () => {
      if (confirmListener) {
        this.input.off('pointerdown', confirmListener);
        confirmListener = undefined;
      }
    };

    const confirmDiscard = () => {
      cleanupConfirmListener();
      this.clearOverlay();
      this.executeDiscard();
    };

    const cancelDiscard = () => {
      cleanupConfirmListener();
      this.clearOverlay();
    };

    confirmListener = (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        confirmDiscard();
      }
    };
    this.input.on('pointerdown', confirmListener);

    cancelBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) cancelDiscard();
    });
    confirmBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown()) confirmDiscard();
    });

    container.setAlpha(0);
    tweenOrInstant(this, { targets: container, alpha: 1, duration: 200 });
    this.overlay = container;
  }

  private updateActionButtons(): void {
    const canPlay = this.state.canPlay() && !this.inputLocked;
    this.playButton.setFillStyle(canPlay ? THEME.accentGreen : 0x555555);
    this.playButton.disableInteractive();
    if (canPlay) this.playButton.setInteractive({ useHandCursor: true });

    const canDiscard = this.state.canDiscard() && !this.inputLocked;
    this.discardButton.setFillStyle(canDiscard ? 0x7f8c8d : 0x555555);
    this.discardButton.disableInteractive();
    if (canDiscard) this.discardButton.setInteractive({ useHandCursor: true });
  }

  private onPlay(): void {
    if (!this.state.canPlay() || this.inputLocked) return;

    const selected = this.state.getSelectedCards();
    const handResult = evaluateHand(selected);
    const blind = this.state.anteManager.currentBlind;
    const handsBefore = this.state.handsPlayedThisBlind;
    const score = calculateScore(
      handResult.type,
      selected,
      handResult.cards,
      this.state.jokerManager,
      handsBefore,
      this.state.handLevels,
      blind,
      this.state.handsRemaining,
      this.state.rng.float(),
    );
    const playedIds = selected.map((c) => c.id);
    const scoringIds = new Set(handResult.cards.map((c) => c.id));
    const playedSprites = this.cardSprites.filter((s) =>
      this.state.selectedIds.has(s.cardData.id),
    );
    const scoringSprites = playedSprites.filter((s) => scoringIds.has(s.cardData.id));
    const nonScoringPlayed = playedSprites.filter((s) => !scoringIds.has(s.cardData.id));

    this.inputLocked = true;
    this.handPreview.updatePreview(null);
    this.updateActionButtons();
    this.beginScoringSequence();
    Sounds.playHand();

    const finishPlay = () => {
      this.previousHandIds = this.state.hand
        .filter((c) => !playedIds.includes(c.id))
        .map((c) => c.id);

      this.state.playHand(score.total, playedIds);
      this.state.recordHandPlayed(handResult.type, score.total, score.mult);
      this.checkAndShowAchievements();
      this.updateHud();
      this.flashRunScore();
      if (score.mult >= 4 || score.total > 500) {
        this.playBigHandEffects(score);
      }
      this.showScorePopup(score);
    };

    const playOutCards = () => {
      if (playedSprites.length === 0) {
        finishPlay();
        return;
      }

      let completed = 0;
      playedSprites.forEach((sprite) => {
        sprite.animatePlayOut(() => {
          completed += 1;
          if (completed >= playedSprites.length) finishPlay();
        });
      });
    };

    const L = this.gameLayout ?? computeGameLayout(this, this.state.hand.length, this.state.maxJokerSlots);
    playHandScoreAnimation({
      scene: this,
      scoringSprites,
      scoringCards: handResult.cards,
      nonScoringPlayed,
      score,
      fallbackCenter: { x: this.scale.width / 2, y: L.previewY },
      onComplete: playOutCards,
    });
  }

  private onDiscard(): void {
    if (!this.state.canDiscard() || this.inputLocked) return;
    this.executeDiscard();
  }

  private executeDiscard(): void {
    if (!this.state.canDiscard() || this.inputLocked) return;

    const discardedSprites = this.cardSprites.filter((s) =>
      this.state.selectedIds.has(s.cardData.id),
    );

    this.inputLocked = true;
    this.updateActionButtons();

    const finishDiscard = () => {
      this.previousHandIds = this.state.hand
        .filter((c) => !this.state.selectedIds.has(c.id))
        .map((c) => c.id);
      this.state.discardSelected();
      this.updateHud();
      this.infoText.setText('Kartlar atıldı');
      this.time.delayedCall(300, () => this.afterAction(true));
    };

    if (discardedSprites.length === 0) {
      finishDiscard();
      return;
    }

    let done = 0;
    discardedSprites.forEach((sprite) => {
      sprite.animatePlayOut(() => {
        done += 1;
        if (done >= discardedSprites.length) finishDiscard();
      });
    });
  }

  private checkAndShowAchievements(): void {
    const unlocked = checkMidRunAchievements(buildMidRunContext(this.state));
    for (const ach of unlocked) {
      new AchievementToast(this, ach);
      Sounds.achievement();
    }
  }

  private playBigHandEffects(score: ScoreResult): void {
    if (shouldPlayScreenShake()) {
      const intensity = score.total > 800 ? 0.012 : 0.008;
      this.cameras.main.shake(280, intensity);
    }

    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height * 0.3;
    const colors = [THEME.accent, THEME.accentGreen, THEME.accentPink, 0xffffff];

    for (let i = 0; i < 14; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(40, 120);
      const size = Phaser.Math.Between(3, 7);
      const color = Phaser.Utils.Array.GetRandom(colors);
      const particle = this.add.circle(cx, cy, size, color, 0.9);
      particle.setDepth(200);

      tweenOrInstant(this, {
        targets: particle,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(350, 600),
        ease: 'Cubic.easeOut',
        onComplete: () => particle.destroy(),
      });
    }

    Sounds.bigHand();
  }

  private showScorePopup(score: ReturnType<typeof calculateScore>): void {
    this.popup?.destroy();
    this.handPreview.updatePreview(null);
    const { width, height } = this.scale;

    const popupY = this.gameLayout?.popupY ?? height * 0.3;
    this.popup = new ScorePopup(
      this,
      width / 2,
      popupY,
      score,
      () => {
        if (!this.popup) return;
        this.popup.destroy();
        this.popup = undefined;
        this.afterAction(true);
      },
    );
  }

  private beginScoringSequence(): void {
    this.scoringSequenceActive = true;
    this.scoringFastForwardHeld = false;
    setScoringFastForward(this, false);
    this.input.on('pointerdown', this.onScoringPointerDown);
    this.input.on('pointerup', this.onScoringPointerUp);
    this.input.on('pointerupoutside', this.onScoringPointerUp);
  }

  private endScoringSequence(): void {
    this.scoringSequenceActive = false;
    this.scoringFastForwardHeld = false;
    setScoringFastForward(this, false);
    this.input.off('pointerdown', this.onScoringPointerDown);
    this.input.off('pointerup', this.onScoringPointerUp);
    this.input.off('pointerupoutside', this.onScoringPointerUp);
  }

  private handleScoringFastForward(held: boolean): void {
    if (!this.scoringSequenceActive) return;
    if (held === this.scoringFastForwardHeld) return;
    this.scoringFastForwardHeld = held;
    setScoringFastForward(this, held);
  }

  private afterAction(animateDeal: boolean): void {
    if (!this.inputLocked) return;
    this.endScoringSequence();
    this.inputLocked = false;

    if (this.state.blindOutcome === 'won') {
      Sounds.blindWin();
      this.checkAndShowAchievements();
      saveRunInGame(this.state);
      this.renderHand(animateDeal);
      this.showBlindWinOverlay();
      return;
    }
    if (this.state.blindOutcome === 'lost') {
      Sounds.defeat();
      clearRunSave();
      this.scene.start('GameOverScene', this.buildGameOverData(false, 'Hedef skora ulaşamadın.'));
      return;
    }

    if (this.state.blindOutcome === 'playing') {
      saveRunInGame(this.state);
    }

    this.renderHand(animateDeal);
    this.updateActionButtons();
    this.infoText.setText(`1–${this.state.maxSelectable} kart seç`);
    this.updateHandPreview();
  }

  private clearOverlay(): void {
    this.overlay?.destroy();
    this.overlay = undefined;
  }

  private showBlindStartOverlay(): void {
    this.clearOverlay();
    const { width, height } = this.scale;
    const am = this.state.anteManager;
    const blind = am.currentBlind;
    const bossRule = getBossRuleText(blind);
    const isBoss = isBossBlind(blind);
    const canSkip = this.state.canSkipCurrentBlind();
    const canContract = canOfferContract(blind);
    const skipTag = this.state.currentSkipTag;
    const drama = getBossDramaHints(blind, this.state.jokerManager.owned);

    const container = this.add.container(0, 0).setDepth(90);
    this.inputLocked = true;

    const dimBg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.75);
    container.add(dimBg);

    const bossTheme = getBossTheme(blind);
    const hasPortrait = bossTheme && bossPortraitTextureReady(this, bossTheme.portraitKey);
    const portraitSize = dim(this, 104);

    const panelW = clampW(this, 480, 0.92);
    const panelPad = dim(this, 22);
    const innerW = panelW - panelPad * 2;
    const centerX = width / 2;
    const hasActionRow = canContract || (canSkip && skipTag);
    const dramaLineCount = drama.threats.length + drama.opportunities.length;

    let contentH = dim(this, 18) + dim(this, 20) + dim(this, 36) + dim(this, 8);
    if (bossRule) contentH += dim(this, 32);
    contentH += dramaLineCount * dim(this, 22);
    contentH += dim(this, 22);
    if (canContract) {
      contentH += dim(this, 20) + dim(this, 40) + dim(this, 58) + dim(this, 12);
    }
    if (hasActionRow) {
      contentH += dim(this, 48);
      if (canSkip && skipTag) contentH += dim(this, 58);
    } else {
      contentH += dim(this, 36);
    }

    const panelH = contentH + panelPad * 2;
    const panelCenterY = height / 2;
    const panelTop = panelCenterY - panelH / 2;
    const panelStroke = bossTheme?.panelStroke ?? (isBoss ? THEME.accentPink : THEME.accent);
    const panel = this.add
      .rectangle(centerX, panelCenterY, panelW, panelH, THEME.panel)
      .setStrokeStyle(3, panelStroke);
    container.add(panel);

    if (hasPortrait && bossTheme) {
      const portraitY = panelTop - dim(this, 10) - portraitSize / 2;
      const portrait = this.add
        .sprite(centerX, portraitY, bossTheme.portraitKey, 0)
        .setDisplaySize(portraitSize, portraitSize);
      playBossPortraitAnim(portrait, bossTheme.portraitKey);
      container.add(portrait);

      const tagline = this.add
        .text(centerX, portraitY + portraitSize / 2 + dim(this, 10), bossTheme.tagline, {
          fontSize: fs(this, 12),
          color: '#aaaaaa',
          fontStyle: 'italic',
        })
        .setOrigin(0.5, 0);
      container.add(tagline);
    }

    let layoutY = panelTop + panelPad;

    const anteLabel = this.add
      .text(centerX, layoutY, am.getProgressLabel(), {
        fontSize: fs(this, 16),
        color: THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0);
    container.add(anteLabel);
    layoutY += dim(this, 18);

    const title = this.add
      .text(centerX, layoutY, `Blind ${am.globalBlindNumber}/${am.totalBlinds}`, {
        fontSize: fs(this, 14),
        color: THEME.textMuted,
      })
      .setOrigin(0.5, 0);
    container.add(title);
    layoutY += dim(this, 20);

    const nameColor = bossTheme
      ? hexColor(bossTheme.hudAccent)
      : isBoss
        ? THEME.textPink
        : THEME.textGold;
    const nameText = this.add
      .text(centerX, layoutY, blind.name, {
        fontSize: fs(this, 32),
        color: nameColor,
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0);
    container.add(nameText);
    layoutY += dim(this, 36);

    if (bossRule) {
      const ruleText = this.add
        .text(centerX, layoutY, bossRule, {
          fontSize: fs(this, 15),
          color: '#ff8c8c',
          align: 'center',
          wordWrap: { width: innerW },
        })
        .setOrigin(0.5, 0);
      container.add(ruleText);
      layoutY += dim(this, 32);
    }

    for (const threat of drama.threats) {
      const t = this.add
        .text(centerX, layoutY, `⚠ ${threat}`, {
          fontSize: fs(this, 12),
          color: '#ff8c8c',
          align: 'center',
          wordWrap: { width: innerW },
        })
        .setOrigin(0.5, 0);
      container.add(t);
      layoutY += dim(this, 22);
    }
    for (const opp of drama.opportunities) {
      const o = this.add
        .text(centerX, layoutY, `✦ ${opp}`, {
          fontSize: fs(this, 12),
          color: THEME.textGreen,
          align: 'center',
          wordWrap: { width: innerW },
        })
        .setOrigin(0.5, 0);
      container.add(o);
      layoutY += dim(this, 22);
    }

    layoutY += dim(this, 8);
    const targetHint = this.add
      .text(
        centerX,
        layoutY,
        canContract
          ? `Hedef skor: ${blind.targetScore} (sözleşme ile değişir)`
          : `Hedef skor: ${this.state.getEffectiveTargetScore()}`,
        {
          fontSize: fs(this, 15),
          color: THEME.textMuted,
          align: 'center',
          wordWrap: { width: innerW },
        },
      )
      .setOrigin(0.5, 0);
    container.add(targetHint);
    layoutY += dim(this, 22);

    container.setAlpha(0);
    tweenOrInstant(this, { targets: container, alpha: 1, duration: 250 });

    const dismiss = (onDone?: () => void) => {
      tweenOrInstant(this, {
        targets: container,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          container.destroy();
          this.overlay = undefined;
          onDone?.();
        },
      });
    };

    const finishIntro = () => {
      this.inputLocked = false;
      this.updateActionButtons();
    };

    const pickContract = (choice: ContractChoice) => {
      const msg = this.state.applyContract(choice);
      this.infoText.setText(msg);
      this.updateHud();
      dismiss(finishIntro);
    };

    if (canContract || (canSkip && skipTag)) {
      const btnW = dim(this, 148);
      const btnHContract = dim(this, 40);
      const btnHAction = dim(this, 48);
      const colGap = dim(this, 16);
      const leftX = centerX - (btnW + colGap) / 2;
      const rightX = centerX + (btnW + colGap) / 2;
      const hintW = btnW - dim(this, 4);

      const addButton = (
        x: number,
        y: number,
        w: number,
        h: number,
        fill: number,
        label: string,
        labelOpts: Phaser.Types.GameObjects.Text.TextStyle,
        onClick: () => void,
        hoverFill?: number,
      ) => {
        const btn = this.add
          .rectangle(x, y, w, h, fill)
          .setInteractive({ useHandCursor: true });
        const text = this.add
          .text(x, y, label, {
            fontSize: labelOpts.fontSize ?? '16px',
            color: labelOpts.color ?? '#ffffff',
            fontStyle: labelOpts.fontStyle ?? 'bold',
            align: 'center',
          })
          .setOrigin(0.5);
        container.add([btn, text]);
        if (hoverFill !== undefined) {
          btn.on('pointerover', () => btn.setFillStyle(hoverFill));
          btn.on('pointerout', () => btn.setFillStyle(fill));
        }
        btn.on('pointerdown', onClick);
        return btn;
      };

      if (canContract) {
        const contractLabel = this.add
          .text(centerX, layoutY, 'Sözleşme seç', {
            fontSize: fs(this, 12),
            color: THEME.textMuted,
          })
          .setOrigin(0.5, 0);
        container.add(contractLabel);
        layoutY += dim(this, 22);

        const contractBtnY = layoutY + btnHContract / 2;
        addButton(
          leftX,
          contractBtnY,
          btnW,
          btnHContract,
          0x2d6a4f,
          'Güvenli',
          { fontSize: '14px', color: '#fff' },
          () => pickContract('safe'),
          0x3d8a6f,
        );
        addButton(
          rightX,
          contractBtnY,
          btnW,
          btnHContract,
          0x9d0208,
          'Riskli',
          { fontSize: '14px', color: '#fff' },
          () => pickContract('risky'),
          0xb52a2a,
        );
        layoutY += btnHContract + dim(this, 10);

        const safeHint = this.add
          .text(leftX, layoutY, getContractPreview('safe', blind), {
            fontSize: fs(this, 11),
            color: '#8fd4b0',
            align: 'center',
            wordWrap: { width: hintW },
            lineSpacing: dim(this, 2),
          })
          .setOrigin(0.5, 0);
        container.add(safeHint);

        const riskyHint = this.add
          .text(rightX, layoutY, getContractPreview('risky', blind), {
            fontSize: fs(this, 11),
            color: '#ffb4b4',
            align: 'center',
            wordWrap: { width: hintW },
            lineSpacing: dim(this, 2),
          })
          .setOrigin(0.5, 0);
        container.add(riskyHint);
        layoutY += dim(this, 52);
      }

      layoutY += dim(this, 10);
      const actionBtnY = layoutY + btnHAction / 2;

      const twoCol = canSkip && !!skipTag;
      const playX = twoCol ? leftX : centerX;
      const playW = twoCol ? btnW : dim(this, 200);

      addButton(
        playX,
        actionBtnY,
        playW,
        btnHAction,
        THEME.accentGreen,
        'Oyna',
        { fontSize: '20px', color: '#1a1a2e' },
        () => dismiss(finishIntro),
        0x6ee7b7,
      );

      if (canSkip && skipTag) {
        addButton(
          rightX,
          actionBtnY,
          btnW,
          btnHAction,
          0x6a4c93,
          'Atla',
          { fontSize: '18px', color: '#ffffff' },
          () => {
            const result = this.state.skipCurrentBlind();
            dismiss(() => {
              if (!result.success) {
                this.infoText.setText(result.message);
                finishIntro();
                return;
              }
              if (result.runComplete) {
                clearRunSave();
                this.scene.start('GameOverScene', this.buildGameOverData(true));
                return;
              }
              BGM.setRunFromState(this.state);
              this.updateHud();
              this.previousHandIds = this.state.hand.map((c) => c.id);
              this.renderHand(false);
              this.updateHandPreview();
              this.infoText.setText(result.message);
              this.time.delayedCall(900, () => this.showBlindStartOverlay());
            });
          },
          0x8b6bb8,
        );

        layoutY += btnHAction + dim(this, 10);

        const playHint = this.add
          .text(playX, layoutY, getPlayBlindPreview(blind), {
            fontSize: fs(this, 11),
            color: '#8fd4b0',
            align: 'center',
            wordWrap: { width: hintW },
            lineSpacing: dim(this, 2),
          })
          .setOrigin(0.5, 0);
        container.add(playHint);

        const skipHint = this.add
          .text(rightX, layoutY, getSkipBlindPreview(blind, skipTag), {
            fontSize: fs(this, 11),
            color: '#c4b5fd',
            align: 'center',
            wordWrap: { width: hintW },
            lineSpacing: dim(this, 2),
          })
          .setOrigin(0.5, 0);
        container.add(skipHint);
      }
    } else {
      const hint = this.add
        .text(centerX, layoutY + dim(this, 12), 'Devam etmek için tıkla', {
          fontSize: '14px',
          color: THEME.textMuted,
        })
        .setOrigin(0.5);
      container.add(hint);

      dimBg.setInteractive();
      dimBg.on('pointerdown', () => dismiss(finishIntro));

      this.time.delayedCall(2200, () => {
        if (this.overlay === container) dismiss(finishIntro);
      });
    }

    this.overlay = container;
  }

  private showOverlayPanel(
    title: string,
    subtitle: string,
    buttonLabel: string,
    onClick: () => void,
    buttonColor = THEME.accentGreen,
  ): void {
    this.clearOverlay();
    const { width, height } = this.scale;

    const container = this.add.container(0, 0).setDepth(100);

    const dimBg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    container.add(dimBg);

    const panel = this.add
      .rectangle(width / 2, height / 2, 420, 260, THEME.panel)
      .setStrokeStyle(3, THEME.accentPink);
    container.add(panel);

    const titleText = this.add
      .text(width / 2, height / 2 - 70, title, {
        fontSize: '32px',
        color: THEME.textPink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(titleText);

    const subText = this.add
      .text(width / 2, height / 2 - 10, subtitle, {
        fontSize: '18px',
        color: THEME.textPrimary,
        align: 'center',
        wordWrap: { width: 360 },
      })
      .setOrigin(0.5);
    container.add(subText);

    const btn = this.add
      .rectangle(width / 2, height / 2 + 70, 200, 50, buttonColor)
      .setInteractive({ useHandCursor: true });
    container.add(btn);

    const btnLabel = this.add
      .text(width / 2, height / 2 + 70, buttonLabel, {
        fontSize: '22px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(btnLabel);

    btn.on('pointerover', () => btn.setFillStyle(0x6ee7b7));
    btn.on('pointerout', () => btn.setFillStyle(buttonColor));
    btn.on('pointerdown', onClick);

    container.setAlpha(0);
    tweenOrInstant(this, { targets: container, alpha: 1, duration: 200 });
    this.overlay = container;
  }

  private onConsumableSlotClick(slotIndex: number): void {
    if (this.inputLocked || this.state.blindOutcome !== 'playing') return;

    const def = this.state.consumableInventory.getAt(slotIndex);
    if (!def) return;

    if (this.consumableUseState?.slotIndex === slotIndex) {
      this.cancelConsumableUse();
      return;
    }

    if (!this.state.canUseConsumable(def)) {
      this.infoText.setText('Bu kart şu an kullanılamaz');
      return;
    }

    if (def.targetMode === 'none') {
      this.finishConsumableUse(slotIndex);
      return;
    }

    if (def.targetMode === 'hand_type') {
      this.showConsumableHandPicker(slotIndex, def);
      return;
    }

    this.consumableUseState = {
      slotIndex,
      def,
      phase: def.targetMode === 'two_cards' ? 'card' : 'card',
    };
    this.state.selectedIds.clear();
    this.renderHand(false);
    this.updateHandPreview();

    const hint =
      def.targetMode === 'two_cards'
        ? `${def.name}: ilk kartı seç (iptal: tekrar tıkla)`
        : `${def.name}: hedef kart seç (iptal: tekrar tıkla)`;
    this.infoText.setText(hint);
  }

  private cancelConsumableUse(): void {
    this.consumableUseState = undefined;
    this.clearOverlay();
    this.state.selectedIds.clear();
    this.renderHand(false);
    this.updateHandPreview();
    this.infoText.setText(`1–${this.state.maxSelectable} kart seç`);
  }

  private onConsumableCardTarget(card: Card): void {
    const useState = this.consumableUseState;
    if (!useState) return;

    const { slotIndex, def, phase, firstCardId } = useState;

    if (phase === 'card') {
      if (def.targetMode === 'two_cards') {
        this.consumableUseState = {
          slotIndex,
          def,
          phase: 'second_card',
          firstCardId: card.id,
        };
        this.infoText.setText(`${def.name}: ikinci kartı seç`);
        return;
      }

      if (def.targetMode === 'card_then_suit') {
        this.consumableUseState = {
          slotIndex,
          def,
          phase: 'suit',
          firstCardId: card.id,
        };
        this.showSuitPicker(slotIndex, card.id);
        return;
      }

      this.finishConsumableUse(slotIndex, { cardId: card.id });
      return;
    }

    if (phase === 'second_card' && firstCardId) {
      this.finishConsumableUse(slotIndex, {
        cardId: firstCardId,
        secondCardId: card.id,
      });
    }
  }

  private finishConsumableUse(
    slotIndex: number,
    target?: { cardId: string; newSuit?: Suit; secondCardId?: string } | { handType: HandType },
  ): void {
    const result = this.state.useConsumable(slotIndex, target);
    this.consumableUseState = undefined;
    this.clearOverlay();

    if (!result.success) {
      this.infoText.setText(result.message ?? 'Kullanılamadı');
      return;
    }

    this.updateHud();
    if (result.needsRedraw) {
      this.renderHand(false);
    }
    this.state.selectedIds.clear();
    this.updateActionButtons();
    this.updateHandPreview();
    this.infoText.setText(result.message ?? 'Kart kullanıldı');
    this.time.delayedCall(1200, () => {
      if (!this.consumableUseState && this.infoText?.active) {
        this.infoText.setText(`1–${this.state.maxSelectable} kart seç`);
      }
    });
  }

  private showSuitPicker(slotIndex: number, cardId: string): void {
    this.clearOverlay();
    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(2000);

    const dimBg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.75);
    container.add(dimBg);

    const panel = this.add
      .rectangle(width / 2, height / 2, 320, 200, THEME.panel)
      .setStrokeStyle(3, 0x6a4c93);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - 60, 'Yeni renk seç', {
        fontSize: '20px',
        color: '#c4b5fd',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
    const suitNames: Record<Suit, string> = {
      hearts: 'Kupa',
      diamonds: 'Karo',
      clubs: 'Sinek',
      spades: 'Maça',
    };

    suits.forEach((suit, i) => {
      const x = width / 2 - 120 + i * 80;
      const y = height / 2 + 10;
      const btn = this.add.rectangle(x, y, 64, 48, 0x2a1f3d).setStrokeStyle(2, 0x6a4c93);
      const label = this.add
        .text(x, y, `${SUIT_SYMBOLS[suit]}\n${suitNames[suit]}`, {
          fontSize: '14px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5);
      container.add([btn, label]);

      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setFillStyle(0x4a3570));
      btn.on('pointerout', () => btn.setFillStyle(0x2a1f3d));
      btn.on('pointerdown', () => {
        this.finishConsumableUse(slotIndex, { cardId, newSuit: suit });
      });
    });

    const cancelBtn = this.add.rectangle(width / 2, height / 2 + 70, 100, 32, 0x555555);
    const cancelLabel = this.add
      .text(width / 2, height / 2 + 70, 'İptal', {
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    container.add([cancelBtn, cancelLabel]);

    cancelBtn.setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.cancelConsumableUse());

    this.overlay = container;
  }

  private showConsumableHandPicker(slotIndex: number, def: ConsumableDefinition): void {
    this.clearOverlay();
    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(2000);

    const dimBg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    container.add(dimBg);

    const panelH = 420;
    const panel = this.add
      .rectangle(width / 2, height / 2, 400, panelH, THEME.panel)
      .setStrokeStyle(3, 0x6a4c93);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - panelH / 2 + 36, `${def.name} — El Seç`, {
        fontSize: '22px',
        color: '#c4b5fd',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const listTop = height / 2 - panelH / 2 + 90;
    const rowH = 32;

    HAND_TYPES.forEach((handType, i) => {
      const level = getHandLevel(this.state.handLevels, handType);
      const name = getHandTypeName(handType);
      const next = getLeveledHandStats(handType, level + 1);
      const y = listTop + i * rowH;

      const rowBg = this.add
        .rectangle(width / 2, y, 360, 28, 0x1a1a2e)
        .setStrokeStyle(1, 0x6a4c93);
      container.add(rowBg);

      const label = this.add
        .text(width / 2 - 170, y, `${name}  Lv.${level} → Lv.${level + 1}`, {
          fontSize: '13px',
          color: '#f8f9fa',
        })
        .setOrigin(0, 0.5);
      container.add(label);

      const stats = this.add
        .text(width / 2 + 170, y, `${next.chips} / ×${next.mult}`, {
          fontSize: '12px',
          color: '#d4a017',
        })
        .setOrigin(1, 0.5);
      container.add(stats);

      rowBg.setInteractive({ useHandCursor: true });
      rowBg.on('pointerover', () => rowBg.setFillStyle(0x4a3570, 0.5));
      rowBg.on('pointerout', () => rowBg.setFillStyle(0x1a1a2e));
      rowBg.on('pointerdown', () => {
        this.finishConsumableUse(slotIndex, { handType });
      });
    });

    const cancelBtn = this.add.rectangle(width / 2, height / 2 + panelH / 2 - 36, 120, 36, 0x555555);
    const cancelLabel = this.add
      .text(width / 2, height / 2 + panelH / 2 - 36, 'İptal', {
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    container.add([cancelBtn, cancelLabel]);

    cancelBtn.setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.cancelConsumableUse());

    this.overlay = container;
  }

  private showBlindWinOverlay(): void {
    const reward = this.state.lastReward;

    this.showOverlayPanel(
      'Blind Geçildi!',
      `+$${reward} kazandın\nToplam: $${this.state.money}`,
      'Mağazaya Git',
      () => {
        this.clearOverlay();
        const shop = Shop.generate(
          this.state.jokerManager,
          this.state.runUpgradeFlags,
          this.state.rng,
          this.state.difficulty,
          3,
          this.state.axes,
          this.state.hunterShopTax,
        );
        saveRunInShop(this.state, shop);
        this.scene.start('ShopScene', { state: this.state, shop });
      },
    );
  }
}
