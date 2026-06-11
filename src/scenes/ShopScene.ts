import Phaser from 'phaser';
import type { GameState } from '../core/gameState';
import type { HandType } from '../core/handEvaluator';
import {
  getHandLevel,
  getHandTypeName,
  getLeveledHandStats,
  HAND_LEVEL_UP_PRICE,
  HAND_TYPES,
} from '../core/handLevels';
import { applyShopPrice } from '../core/difficulty';
import {
  calculateSellPrice,
  REROLL_COST,
  Shop,
  type ShopOffer,
} from '../core/shop';
import { MAX_CONSUMABLE_SLOTS } from '../core/consumables';
import { ABSOLUTE_MAX_JOKER_SLOTS, type JokerDefinition } from '../core/jokers';
import { formatCardLabel } from '../core/deckUpgrades';
import { clearRunSave, saveRunInShop } from '../core/runSave';
import { ConsumableSlot } from '../ui/ConsumableSlot';
import { JokerSlot } from '../ui/JokerSlot';
import { JokerTooltip } from '../ui/JokerTooltip';
import { bindSceneResize, computeShopLayout, dim } from '../ui/layout';
import { BGM } from '../ui/bgm';
import { createSoundToggleButton } from '../ui/SoundToggleButton';
import { THEME } from '../ui/theme';

export class ShopScene extends Phaser.Scene {
  private state!: GameState;
  private shop!: Shop;
  private moneyText!: Phaser.GameObjects.Text;
  private ownedSlots: JokerSlot[] = [];
  private consumableSlots: ConsumableSlot[] = [];
  private offerContainers: Phaser.GameObjects.Container[] = [];
  private continueFooter!: Phaser.GameObjects.Container;
  private pickerOverlay?: Phaser.GameObjects.Container;
  private interestOverlay?: Phaser.GameObjects.Container;
  private rerollBtn!: Phaser.GameObjects.Rectangle;
  private rerollLabel!: Phaser.GameObjects.Text;
  private sellHintText!: Phaser.GameObjects.Text;
  private leavingShop = false;
  private ownedLabelText!: Phaser.GameObjects.Text;
  private consumablesLabelText!: Phaser.GameObjects.Text;
  private offersLabelText!: Phaser.GameObjects.Text;
  private jokerTooltip!: JokerTooltip;
  private onResize = () => this.applyShopLayout();

  constructor() {
    super({ key: 'ShopScene' });
  }

  init(data: { state: GameState; shop?: Shop }): void {
    this.state = data.state;
    this.shop =
      data.shop ??
      Shop.generate(
        this.state.jokerManager,
        this.state.runUpgradeFlags,
        this.state.rng,
        this.state.difficulty,
        3,
        this.state.axes,
        this.state.hunterShopTax,
      );
  }

  private shopPrice(base: number): number {
    return applyShopPrice(
      base,
      this.state.difficulty,
      this.state.axes,
      this.state.hunterShopTax,
    );
  }

  private layout() {
    return computeShopLayout(this);
  }

  create(): void {
    const { width, height } = this.scale;
    const L = this.layout();
    this.leavingShop = false;
    saveRunInShop(this.state, this.shop);
    this.ownedSlots = [];
    this.consumableSlots = [];

    this.add
      .text(width / 2, L.titleY, 'Mağaza', {
        fontSize: L.fontTitle,
        color: THEME.textPink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.moneyText = this.add
      .text(width / 2, L.moneyY, '', {
        fontSize: L.fontMoney,
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.ownedLabelText = this.add
      .text(width / 2, L.ownedJokersLabelY, `Jokerlerin (max ${this.state.maxJokerSlots})`, {
        fontSize: L.fontLabel,
        color: THEME.textMuted,
      })
      .setOrigin(0.5);

    const slotGap = dim(this, 10);
    const slotW = L.ownedJokerSlotW;
    const slotH = L.ownedJokerSlotH;
    const maxSlots = this.state.maxJokerSlots;
    const slotsTotalW = maxSlots * slotW + (maxSlots - 1) * slotGap;
    const slotsStartX = (width - slotsTotalW) / 2 + slotW / 2;

    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = new JokerSlot(
        this,
        slotsStartX + i * (slotW + slotGap),
        L.ownedJokersY,
        this.state.ownedJokers[i],
        true,
        i,
      );
      slot.setCompactSize(slotW, slotH);
      slot.setVisible(i < maxSlots);
      this.ownedSlots.push(slot);
    }

    this.sellHintText = this.add
      .text(width / 2, L.sellHintY, '', {
        fontSize: L.fontLabel,
        color: THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.consumablesLabelText = this.add
      .text(width / 2, L.consumablesLabelY, 'Kullanılabilir Kartlar (max 2)', {
        fontSize: L.fontLabel,
        color: '#a78bfa',
      })
      .setOrigin(0.5);

    const consGap = 12;
    const consW = ConsumableSlot.width;
    const consTotalW = MAX_CONSUMABLE_SLOTS * consW + (MAX_CONSUMABLE_SLOTS - 1) * consGap;
    const consStartX = (width - consTotalW) / 2 + consW / 2;

    for (let i = 0; i < MAX_CONSUMABLE_SLOTS; i++) {
      const slot = new ConsumableSlot(
        this,
        consStartX + i * (consW + consGap),
        L.consumablesY,
        this.state.consumableInventory.getAt(i),
        i,
      );
      this.consumableSlots.push(slot);
    }

    this.offersLabelText = this.add
      .text(width / 2 - dim(this, 100), L.offersLabelY, 'Satılık Teklifler', {
        fontSize: L.fontOfferName,
        color: THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.jokerTooltip = new JokerTooltip(this);
    this.jokerTooltip.setDepth(500);
    this.createRerollButton(width);
    this.wireOwnedJokerSlots();
    this.renderOffers();
    this.createContinueButton(width, height);
    this.updateHud();
    createSoundToggleButton(this);
    BGM.setRunFromState(this.state);
    BGM.start();
    bindSceneResize(this, this.onResize);
  }

  private applyShopLayout(): void {
    const { width, height } = this.scale;
    const L = this.layout();

    this.moneyText.setPosition(width / 2, L.moneyY);
    this.moneyText.setFontSize(L.fontMoney);
    this.ownedLabelText.setPosition(width / 2, L.ownedJokersLabelY);
    this.sellHintText.setPosition(width / 2, L.sellHintY);
    this.consumablesLabelText.setPosition(width / 2, L.consumablesLabelY);
    this.offersLabelText.setPosition(width / 2 - dim(this, 100), L.offersLabelY);

    const slotGap = dim(this, 10);
    const slotW = L.ownedJokerSlotW;
    const maxSlots = this.state.maxJokerSlots;
    const slotsTotalW = maxSlots * slotW + (maxSlots - 1) * slotGap;
    const slotsStartX = (width - slotsTotalW) / 2 + slotW / 2;

    for (let i = 0; i < this.ownedSlots.length; i++) {
      const slot = this.ownedSlots[i];
      slot.setPosition(slotsStartX + i * (slotW + slotGap), L.ownedJokersY);
      slot.setCompactSize(slotW, L.ownedJokerSlotH);
    }

    const consGap = dim(this, 12);
    const consW = dim(this, 64);
    const consTotalW = MAX_CONSUMABLE_SLOTS * consW + (MAX_CONSUMABLE_SLOTS - 1) * consGap;
    const consStartX = (width - consTotalW) / 2 + consW / 2;
    for (let i = 0; i < this.consumableSlots.length; i++) {
      this.consumableSlots[i].setPosition(
        consStartX + i * (consW + consGap),
        L.consumablesY,
      );
      this.consumableSlots[i].setDimensions(consW, dim(this, 56));
    }

    if (this.rerollBtn) {
      const rerollX = width - dim(this, 100);
      this.rerollBtn.setPosition(rerollX, L.offersLabelY);
      this.rerollLabel.setPosition(rerollX, L.offersLabelY);
    }

    if (this.continueFooter) {
      this.continueFooter.setPosition(width / 2, height - L.footerBtnY);
    }

    this.renderOffers();
  }

  private createContinueButton(width: number, height: number): void {
    const L = this.layout();
    this.continueFooter = this.add
      .container(width / 2, height - L.footerBtnY)
      .setDepth(1000);

    const continueBtn = this.add.rectangle(
      0,
      0,
      L.footerBtnW,
      L.footerBtnH,
      0x4ecca3,
    );
    const continueLabel = this.add
      .text(0, 0, 'Devam', {
        fontSize: '20px',
        color: '#1a1a2e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.continueFooter.add([continueBtn, continueLabel]);
    continueBtn.setInteractive({ useHandCursor: true });
    continueBtn.on('pointerover', () => continueBtn.setFillStyle(0x6ee7b7));
    continueBtn.on('pointerout', () => continueBtn.setFillStyle(0x4ecca3));
    continueBtn.on('pointerdown', () => this.onContinue());
  }

  private bringContinueToFront(): void {
    if (!this.continueFooter) return;
    this.continueFooter.setDepth(1000);
    this.children.bringToTop(this.continueFooter);
  }

  private updateHud(): void {
    this.moneyText.setText(`$ ${this.state.money}`);
    const L = this.layout();
    const maxSlots = this.state.maxJokerSlots;
    const slotGap = dim(this, 10);
    const slotW = L.ownedJokerSlotW;
    const { width } = this.scale;
    const slotsTotalW = maxSlots * slotW + (maxSlots - 1) * slotGap;
    const slotsStartX = (width - slotsTotalW) / 2 + slotW / 2;

    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = this.ownedSlots[i];
      if (!slot) continue;
      slot.setVisible(i < maxSlots);
      slot.setX(slotsStartX + i * (slotW + slotGap));
      slot.setJoker(this.state.ownedJokers[i]);
    }
    for (let i = 0; i < MAX_CONSUMABLE_SLOTS; i++) {
      this.consumableSlots[i]?.setConsumable(this.state.consumableInventory.getAt(i));
    }
    this.updateRerollButton();
    this.wireOwnedJokerSlots();
  }

  private createRerollButton(width: number): void {
    const L = this.layout();
    const canReroll = this.shop.canReroll(this.state.money);
    const btnColor = canReroll ? 0x0f3460 : 0x555555;
    const rerollX = width - dim(this, 100);

    this.rerollBtn = this.add
      .rectangle(rerollX, L.offersLabelY, dim(this, 168), dim(this, 34), btnColor)
      .setStrokeStyle(2, canReroll ? 0x4ecca3 : 0x444444)
      .setDepth(10);

    this.rerollLabel = this.add
      .text(rerollX, L.offersLabelY, `Yenile ($${REROLL_COST})`, {
        fontSize: L.fontBtn,
        color: canReroll ? '#ffffff' : '#888888',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(11);

    if (canReroll) {
      this.rerollBtn.setInteractive({ useHandCursor: true });
      this.rerollBtn.on('pointerover', () => this.rerollBtn.setFillStyle(0x1a4a7a));
      this.rerollBtn.on('pointerout', () => this.rerollBtn.setFillStyle(btnColor));
      this.rerollBtn.on('pointerdown', () => this.onReroll());
    }
  }

  private updateRerollButton(): void {
    if (!this.rerollBtn || !this.rerollLabel) return;

    const canReroll = this.shop.canReroll(this.state.money);
    const btnColor = canReroll ? 0x0f3460 : 0x555555;

    this.rerollBtn.setFillStyle(btnColor);
    this.rerollBtn.setStrokeStyle(2, canReroll ? 0x4ecca3 : 0x444444);
    this.rerollLabel.setColor(canReroll ? '#ffffff' : '#888888');
    this.rerollBtn.removeAllListeners();

    if (canReroll) {
      this.rerollBtn.setInteractive({ useHandCursor: true });
      this.rerollBtn.on('pointerover', () => this.rerollBtn.setFillStyle(0x1a4a7a));
      this.rerollBtn.on('pointerout', () => this.rerollBtn.setFillStyle(btnColor));
      this.rerollBtn.on('pointerdown', () => this.onReroll());
    } else {
      this.rerollBtn.disableInteractive();
    }
  }

  private wireOwnedJokerSlots(): void {
    for (let i = 0; i < ABSOLUTE_MAX_JOKER_SLOTS; i++) {
      const slot = this.ownedSlots[i];
      const joker = this.state.ownedJokers[i];
      if (!slot || i >= this.state.maxJokerSlots) {
        slot?.setCallbacks(undefined);
        continue;
      }

      if (!joker) {
        slot.setCallbacks(undefined);
        continue;
      }

      const sellPrice = calculateSellPrice(joker.price);
      slot.setCallbacks({
        onEnter: (owned, worldX, worldY) => {
          this.jokerTooltip.show(owned, worldX, worldY);
          this.sellHintText.setText(`Sat ($${sellPrice}) — tıkla`);
        },
        onLeave: () => {
          this.jokerTooltip.hide();
          this.sellHintText.setText('');
        },
        onPress: () => this.onSellJoker(i),
      });
    }
  }

  private showShopHint(message: string, durationMs = 1800): void {
    this.sellHintText.setText(message);
    this.time.delayedCall(durationMs, () => {
      if (this.sellHintText?.active) this.sellHintText.setText('');
    });
  }

  private getJokerBuyBlockReason(offerIndex: number): string | null {
    const offer = this.shop.offers[offerIndex];
    if (!offer || offer.kind !== 'joker' || offer.sold) return null;
    if (!this.state.jokerManager.hasRoom()) return 'Joker slotu dolu';
    if (this.state.jokerManager.owns(offer.joker.id)) {
      return 'Bu jokere zaten sahipsin';
    }
    const price = this.shopPrice(offer.joker.price);
    if (this.state.money < price) {
      return `Yetersiz para ($${price} gerekli)`;
    }
    return null;
  }

  private onSellJoker(slotIndex: number): void {
    const result = this.state.sellJoker(slotIndex);
    if (!result.success) return;

    this.sellHintText.setText(`+$${result.sellPrice}`);
    this.time.delayedCall(600, () => {
      if (this.sellHintText?.active) this.sellHintText.setText('');
    });
    this.updateHud();
    this.renderOffers();
    this.persistShopSave();
  }

  private applyPurchase(newMoney: number): void {
    const spent = this.state.money - newMoney;
    if (spent > 0) {
      this.state.recordSpending(spent);
    }
    this.state.money = newMoney;
    this.persistShopSave();
  }

  private onReroll(): void {
    const result = this.shop.reroll(
      this.state.money,
      this.state.jokerManager,
      this.state.runUpgradeFlags,
      this.state.rng,
      this.state.difficulty,
      this.state.axes,
      this.state.hunterShopTax,
    );
    if (!result.success) return;

    this.applyPurchase(result.money);
    this.updateHud();
    this.renderOffers();
    this.persistShopSave();
  }

  private clearOffers(): void {
    this.offerContainers.forEach((c) => c.destroy());
    this.offerContainers = [];
  }

  private getOfferCardWidth(screenWidth: number): number {
    const { offersPerRow, offerGap, offerCardMinW, offerCardMaxW } = this.layout();
    const horizontalPad = 40;
    const fitted = Math.floor(
      (screenWidth - horizontalPad - (offersPerRow - 1) * offerGap) / offersPerRow,
    );
    return Phaser.Math.Clamp(fitted, offerCardMinW, offerCardMaxW);
  }

  private getOfferPosition(
    index: number,
    count: number,
    screenWidth: number,
    cardW: number,
  ): { x: number; y: number } {
    const { offersPerRow, offerGap, offerRowGap, offerCardH, offersStartY } = this.layout();
    const row = Math.floor(index / offersPerRow);
    const col = index % offersPerRow;
    const rowStart = row * offersPerRow;
    const rowCount = Math.min(offersPerRow, count - rowStart);
    const rowTotalW = rowCount * cardW + (rowCount - 1) * offerGap;
    const rowStartX = (screenWidth - rowTotalW) / 2 + cardW / 2;
    const x = rowStartX + col * (cardW + offerGap);
    const y = offersStartY + offerCardH / 2 + row * (offerCardH + offerRowGap);
    return { x, y };
  }

  private renderOffers(): void {
    this.clearOffers();
    const { width } = this.scale;
    const cardW = this.getOfferCardWidth(width);
    const cardH = this.layout().offerCardH;
    const count = this.shop.offers.length;

    this.shop.offers.forEach((offer, index) => {
      const { x, y } = this.getOfferPosition(index, count, width, cardW);
      const container = this.renderOfferCard(offer, index, x, y, cardW, cardH);
      this.offerContainers.push(container);
    });

    if (count === 0) {
      const empty = this.add
        .text(width / 2, this.layout().offersStartY + cardH / 2, 'Satılık teklif kalmadı', {
          fontSize: '15px',
          color: THEME.textMuted,
        })
        .setOrigin(0.5);
      this.offerContainers.push(this.add.container(0, 0, [empty]));
    }

    this.bringContinueToFront();
  }

  private renderOfferCard(
    offer: ShopOffer,
    index: number,
    x: number,
    y: number,
    cardW: number,
    cardH: number,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y).setDepth(50);
    const sold = offer.sold;

    if (offer.kind === 'joker') {
      this.renderJokerOffer(container, offer, index, cardW, cardH, sold);
    } else if (offer.kind === 'consumable') {
      this.renderConsumableOffer(container, offer, index, cardW, cardH, sold);
    } else if (offer.kind === 'deck_upgrade') {
      this.renderDeckUpgradeOffer(container, offer, index, cardW, cardH, sold);
    } else {
      this.renderHandLevelOffer(container, offer, index, cardW, cardH, sold);
    }

    return container;
  }

  private addOfferBuyButton(
    container: Phaser.GameObjects.Container,
    cardW: number,
    cardH: number,
    label: string,
    btnColor: number,
    canBuy: boolean,
    onBuy: () => void,
    labelColor = '#ffffff',
    alwaysClickable = false,
  ): void {
    const btnY = cardH / 2 - dim(this, 22);
    const btnW = Math.min(cardW - dim(this, 24), dim(this, 150));
    const btn = this.add.rectangle(0, btnY, btnW, dim(this, 32), btnColor);
    const btnLabel = this.add
      .text(0, btnY, label, {
        fontSize: this.layout().fontBtn,
        color: canBuy ? labelColor : '#888888',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    container.add([btn, btnLabel]);

    if (canBuy || alwaysClickable) {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setAlpha(0.82));
      btn.on('pointerout', () => btn.setAlpha(1));
      btn.on('pointerdown', onBuy);
    }
  }

  private wireJokerOfferHover(
    target: Phaser.GameObjects.Rectangle,
    joker: JokerDefinition,
  ): void {
    target.setInteractive({ useHandCursor: true });
    target.on('pointerover', () => {
      const bounds = target.getBounds();
      this.jokerTooltip.show(joker, bounds.centerX, bounds.bottom + 8);
    });
    target.on('pointerout', () => this.jokerTooltip.hide());
  }

  private renderJokerOffer(
    container: Phaser.GameObjects.Container,
    offer: Extract<ShopOffer, { kind: 'joker' }>,
    index: number,
    cardW: number,
    cardH: number,
    sold: boolean,
  ): void {
    const L = this.layout();
    const pad = dim(this, 14);
    const textW = cardW - pad * 2;
    const top = -cardH / 2;

    const isCurse = offer.isCurse || offer.joker.cursed;
    const bg = this.add
      .rectangle(0, 0, cardW, cardH, sold ? 0x2a2a3e : isCurse ? 0x2a1520 : 0x16213e)
      .setStrokeStyle(2, sold ? 0x555555 : isCurse ? 0x9d0208 : 0x0f3460);
    container.add(bg);

    if (isCurse && !sold) {
      const curseBadge = this.add
        .text(0, top + dim(this, 4), 'LANET', {
          fontSize: '11px',
          color: '#ff6b81',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0);
      container.add(curseBadge);
    }

    const name = this.add
      .text(0, top + dim(this, isCurse ? 20 : 12), offer.joker.name, {
        fontSize: L.fontOfferName,
        color: sold ? '#888888' : isCurse ? '#ff8c8c' : THEME.textGold,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: textW },
      })
      .setOrigin(0.5, 0);
    container.add(name);

    const desc = this.add
      .text(0, top + dim(this, 38), offer.joker.description, {
        fontSize: L.fontOfferDesc,
        color: sold ? '#666666' : THEME.textMuted,
        align: 'center',
        wordWrap: { width: textW },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0);
    container.add(desc);

    const price = this.add
      .text(0, cardH / 2 - 54, sold ? 'Satıldı' : `$${this.shopPrice(offer.joker.price)}`, {
        fontSize: '15px',
        color: sold ? '#888888' : THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(price);

    if (!sold) {
      this.wireJokerOfferHover(bg, offer.joker);
      const canBuy = this.shop.canBuyJoker(
        index,
        this.state.money,
        this.state.jokerManager,
        this.state.difficulty,
        this.state.axes,
        this.state.hunterShopTax,
      );
      this.addOfferBuyButton(
        container,
        cardW,
        cardH,
        'Satın Al',
        canBuy ? 0xe94560 : 0x555555,
        canBuy,
        () => this.tryBuyJoker(index),
        '#ffffff',
        true,
      );
    }
  }

  private tryBuyJoker(offerIndex: number): void {
    const blockReason = this.getJokerBuyBlockReason(offerIndex);
    if (blockReason) {
      this.showShopHint(blockReason);
      return;
    }
    this.onBuyJoker(offerIndex);
  }

  private renderConsumableOffer(
    container: Phaser.GameObjects.Container,
    offer: Extract<ShopOffer, { kind: 'consumable' }>,
    index: number,
    cardW: number,
    cardH: number,
    sold: boolean,
  ): void {
    const pad = 14;
    const textW = cardW - pad * 2;
    const top = -cardH / 2;

    const bg = this.add
      .rectangle(0, 0, cardW, cardH, sold ? 0x2a2a3e : 0x2a1f3d)
      .setStrokeStyle(2, sold ? 0x555555 : 0x6a4c93);
    container.add(bg);

    const name = this.add
      .text(0, top + 12, offer.consumable.name, {
        fontSize: '15px',
        color: sold ? '#888888' : '#c4b5fd',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: textW },
      })
      .setOrigin(0.5, 0);
    container.add(name);

    const desc = this.add
      .text(0, top + 38, offer.consumable.description, {
        fontSize: '12px',
        color: sold ? '#666666' : THEME.textMuted,
        align: 'center',
        wordWrap: { width: textW },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0);
    container.add(desc);

    const price = this.add
      .text(0, cardH / 2 - 54, sold ? 'Satıldı' : `$${this.shopPrice(offer.consumable.price)}`, {
        fontSize: '15px',
        color: sold ? '#888888' : THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(price);

    if (!sold) {
      const canBuy = this.shop.canBuyConsumable(
        index,
        this.state.money,
        this.state.consumableInventory,
        this.state.difficulty,
        this.state.axes,
        this.state.hunterShopTax,
      );
      this.addOfferBuyButton(
        container,
        cardW,
        cardH,
        'Satın Al',
        canBuy ? 0x6a4c93 : 0x555555,
        canBuy,
        () => this.onBuyConsumable(index),
      );
    }
  }

  private onBuyConsumable(offerIndex: number): void {
    const result = this.shop.buyConsumable(
      offerIndex,
      this.state.money,
      this.state.consumableInventory,
      this.state.difficulty,
      this.state.axes,
      this.state.hunterShopTax,
    );
    if (!result.success) return;

    this.applyPurchase(result.money);
    this.updateHud();
    this.renderOffers();
  }

  private renderDeckUpgradeOffer(
    container: Phaser.GameObjects.Container,
    offer: Extract<ShopOffer, { kind: 'deck_upgrade' }>,
    index: number,
    cardW: number,
    cardH: number,
    sold: boolean,
  ): void {
    const pad = 14;
    const textW = cardW - pad * 2;
    const top = -cardH / 2;

    const bg = this.add
      .rectangle(0, 0, cardW, cardH, sold ? 0x2a2a3e : 0x2a2418)
      .setStrokeStyle(2, sold ? 0x555555 : 0xd4a017);
    container.add(bg);

    const typeLabel = this.add
      .text(0, top + 8, 'Deste Yükseltmesi', {
        fontSize: '10px',
        color: sold ? '#666666' : THEME.textGold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0);
    container.add(typeLabel);

    const name = this.add
      .text(0, top + 24, offer.upgrade.name, {
        fontSize: '14px',
        color: sold ? '#888888' : THEME.textGold,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: textW },
      })
      .setOrigin(0.5, 0);
    container.add(name);

    const desc = this.add
      .text(0, top + 50, offer.upgrade.description, {
        fontSize: '12px',
        color: sold ? '#666666' : THEME.textMuted,
        align: 'center',
        wordWrap: { width: textW },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0);
    container.add(desc);

    const price = this.add
      .text(0, cardH / 2 - 54, sold ? 'Satıldı' : `$${this.shopPrice(offer.upgrade.price)}`, {
        fontSize: '15px',
        color: sold ? '#888888' : THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(price);

    if (!sold) {
      const canBuy = this.shop.canBuyDeckUpgrade(
        index,
        this.state.money,
        this.state.runUpgradeFlags,
        this.state.maxJokerSlots,
        this.state.difficulty,
        this.state.axes,
        this.state.hunterShopTax,
      );
      const needsPicker = offer.upgrade.effect.type === 'enhance_card';
      this.addOfferBuyButton(
        container,
        cardW,
        cardH,
        needsPicker ? 'Seç ve Al' : 'Satın Al',
        canBuy ? 0xd4a017 : 0x555555,
        canBuy,
        () => this.onBuyDeckUpgrade(index),
        '#1a1a2e',
      );
    }
  }

  private onBuyDeckUpgrade(offerIndex: number): void {
    const offer = this.shop.offers[offerIndex];
    if (!offer || offer.kind !== 'deck_upgrade' || offer.sold) return;

    if (offer.upgrade.effect.type === 'enhance_card') {
      this.showDeckCardPicker(offerIndex);
      return;
    }

    this.completeDeckUpgradePurchase(offerIndex);
  }

  private completeDeckUpgradePurchase(offerIndex: number, targetCardId?: string): void {
    const offer = this.shop.offers[offerIndex];
    if (!offer || offer.kind !== 'deck_upgrade' || offer.sold) return;
    if (
      !this.shop.canBuyDeckUpgrade(
        offerIndex,
        this.state.money,
        this.state.runUpgradeFlags,
        this.state.maxJokerSlots,
        this.state.difficulty,
        this.state.axes,
        this.state.hunterShopTax,
      )
    ) {
      return;
    }

    const applyResult = this.state.applyDeckUpgrade(offer.upgrade, targetCardId);
    if (!applyResult.success) return;

    const buyResult = this.shop.buyDeckUpgrade(
      offerIndex,
      this.state.money,
      this.state.difficulty,
      this.state.axes,
      this.state.hunterShopTax,
    );
    if (!buyResult.success) return;

    this.applyPurchase(buyResult.money);
    this.updateHud();
    this.renderOffers();
  }

  private showDeckCardPicker(offerIndex: number): void {
    if (this.pickerOverlay) return;

    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(2000);
    const cards = [...this.state.deck.getRunDeck()];

    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    container.add(dim);

    const panelH = Math.min(520, height - 80);
    const panel = this.add
      .rectangle(width / 2, height / 2, 420, panelH, 0x16213e)
      .setStrokeStyle(3, 0xd4a017);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - panelH / 2 + 36, 'Güçlendirilecek Kart', {
        fontSize: '22px',
        color: '#f1c40f',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const listTop = height / 2 - panelH / 2 + 72;
    const rowH = 28;
    const maxRows = Math.floor((panelH - 120) / rowH);
    const visibleCards = cards.slice(0, maxRows);

    visibleCards.forEach((card, i) => {
      const y = listTop + i * rowH;
      const bonus = card.enhancement?.bonusChips ?? 0;
      const label = `${formatCardLabel(card)}${bonus > 0 ? ` (+${bonus})` : ''}`;

      const rowBg = this.add
        .rectangle(width / 2, y, 380, 24, 0x1a1a2e)
        .setStrokeStyle(1, 0xd4a017);
      container.add(rowBg);

      const rowText = this.add
        .text(width / 2 - 180, y, label, {
          fontSize: '13px',
          color: '#f8f9fa',
        })
        .setOrigin(0, 0.5);
      container.add(rowText);

      rowBg.setInteractive({ useHandCursor: true });
      rowBg.on('pointerover', () => rowBg.setFillStyle(0xd4a017, 0.25));
      rowBg.on('pointerout', () => rowBg.setFillStyle(0x1a1a2e));
      rowBg.on('pointerdown', () => {
        this.closeHandPicker();
        this.completeDeckUpgradePurchase(offerIndex, card.id);
      });
    });

    if (cards.length > maxRows) {
      const more = this.add
        .text(width / 2, listTop + maxRows * rowH + 8, `+${cards.length - maxRows} kart daha…`, {
          fontSize: '12px',
          color: '#a0a0b0',
        })
        .setOrigin(0.5);
      container.add(more);
    }

    const cancelBtn = this.add.rectangle(width / 2, height / 2 + panelH / 2 - 36, 120, 36, 0x555555);
    const cancelLabel = this.add
      .text(width / 2, height / 2 + panelH / 2 - 36, 'İptal', {
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    container.add([cancelBtn, cancelLabel]);

    cancelBtn.setInteractive({ useHandCursor: true });
    cancelBtn.on('pointerdown', () => this.closeHandPicker());

    this.pickerOverlay = container;
  }

  private renderHandLevelOffer(
    container: Phaser.GameObjects.Container,
    offer: Extract<ShopOffer, { kind: 'hand_level' }>,
    index: number,
    cardW: number,
    cardH: number,
    sold: boolean,
  ): void {
    const pad = 14;
    const textW = cardW - pad * 2;
    const top = -cardH / 2;

    const bg = this.add
      .rectangle(0, 0, cardW, cardH, sold ? 0x2a2a3e : 0x1a2a3a)
      .setStrokeStyle(2, sold ? 0x555555 : 0x2d6a4f);
    container.add(bg);

    const name = this.add
      .text(0, top + 12, 'El Yükseltme', {
        fontSize: '15px',
        color: sold ? '#888888' : THEME.textGreen,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: textW },
      })
      .setOrigin(0.5, 0);
    container.add(name);

    const desc = this.add
      .text(0, top + 38, 'Bir el tipinin seviyesini +1 artır', {
        fontSize: '12px',
        color: sold ? '#666666' : THEME.textMuted,
        align: 'center',
        wordWrap: { width: textW },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0);
    container.add(desc);

    const price = this.add
      .text(0, cardH / 2 - 54, sold ? 'Satıldı' : `$${offer.price}`, {
        fontSize: '15px',
        color: sold ? '#888888' : THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(price);

    if (!sold) {
      const canBuy = this.shop.canBuyHandLevel(index, this.state.money);
      this.addOfferBuyButton(
        container,
        cardW,
        cardH,
        'Seç ve Al',
        canBuy ? 0x2d6a4f : 0x555555,
        canBuy,
        () => this.showHandPicker(index),
      );
    }
  }

  private showHandPicker(offerIndex: number): void {
    if (this.pickerOverlay) return;

    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(2000);

    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.8);
    container.add(dim);

    const panelW = 460;
    const panelH = Math.min(500, height - 72);
    const panel = this.add
      .rectangle(width / 2, height / 2, panelW, panelH, 0x16213e)
      .setStrokeStyle(3, 0x52b788);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - panelH / 2 + 32, 'El Tipi Seç', {
        fontSize: '24px',
        color: THEME.textGreen,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const subtitle = this.add
      .text(width / 2, height / 2 - panelH / 2 + 62, `Yükseltme ücreti: $${HAND_LEVEL_UP_PRICE}`, {
        fontSize: '14px',
        color: THEME.textMuted,
      })
      .setOrigin(0.5);
    container.add(subtitle);

    const listTop = height / 2 - panelH / 2 + 96;
    const rowH = 34;
    const rowW = panelW - 40;

    HAND_TYPES.forEach((handType, i) => {
      const level = getHandLevel(this.state.handLevels, handType);
      const name = getHandTypeName(handType);
      const next = getLeveledHandStats(handType, level + 1);
      const y = listTop + i * rowH;

      const rowBg = this.add
        .rectangle(width / 2, y, rowW, 30, 0x1a1a2e)
        .setStrokeStyle(1, 0x2d6a4f);
      container.add(rowBg);

      const label = this.add
        .text(width / 2 - rowW / 2 + 12, y, `${name}  Lv.${level} → Lv.${level + 1}`, {
          fontSize: '14px',
          color: THEME.textPrimary,
          wordWrap: { width: rowW - 130 },
        })
        .setOrigin(0, 0.5);
      container.add(label);

      const stats = this.add
        .text(width / 2 + rowW / 2 - 12, y, `${next.chips} / ×${next.mult}`, {
          fontSize: '13px',
          color: THEME.textGold,
          fontStyle: 'bold',
        })
        .setOrigin(1, 0.5);
      container.add(stats);

      rowBg.setInteractive({ useHandCursor: true });
      rowBg.on('pointerover', () => rowBg.setFillStyle(0x2d6a4f, 0.4));
      rowBg.on('pointerout', () => rowBg.setFillStyle(0x1a1a2e));
      rowBg.on('pointerdown', () => this.onHandLevelChosen(offerIndex, handType));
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
    cancelBtn.on('pointerdown', () => this.closeHandPicker());

    this.pickerOverlay = container;
  }

  private closeHandPicker(): void {
    this.pickerOverlay?.destroy();
    this.pickerOverlay = undefined;
  }

  private onHandLevelChosen(offerIndex: number, handType: HandType): void {
    const result = this.shop.buyHandLevel(offerIndex, this.state.money);
    if (!result.success) return;

    this.applyPurchase(result.money);
    this.state.upgradeHandLevel(handType);
    this.closeHandPicker();
    this.updateHud();
    this.renderOffers();
  }

  private onBuyJoker(offerIndex: number): void {
    const result = this.shop.buyJoker(
      offerIndex,
      this.state.money,
      this.state.jokerManager,
      this.state.difficulty,
      this.state.axes,
      this.state.hunterShopTax,
    );
    if (!result.success) {
      const blockReason = this.getJokerBuyBlockReason(offerIndex);
      if (blockReason) this.showShopHint(blockReason);
      return;
    }

    this.applyPurchase(result.money);
    this.state.syncJokerStats();
    this.updateHud();
    this.renderOffers();
  }

  private onContinue(): void {
    if (this.leavingShop) return;
    this.leavingShop = true;

    const interest = this.state.applyInterest();
    if (interest > 0) {
      this.showInterestPopup(interest, () => this.finishLeaveShop());
      return;
    }

    this.finishLeaveShop();
  }

  private showInterestPopup(interest: number, onDone: () => void): void {
    const { width, height } = this.scale;
    const container = this.add.container(0, 0).setDepth(3000);

    const dim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.75);
    container.add(dim);

    const panel = this.add
      .rectangle(width / 2, height / 2, 320, 140, 0x16213e)
      .setStrokeStyle(3, 0xf1c40f);
    container.add(panel);

    const title = this.add
      .text(width / 2, height / 2 - 24, 'Faiz', {
        fontSize: '22px',
        color: '#f1c40f',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(title);

    const amount = this.add
      .text(width / 2, height / 2 + 16, `+$${interest}`, {
        fontSize: '28px',
        color: '#4ecca3',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    container.add(amount);

    this.moneyText.setText(`$ ${this.state.money}`);
    this.interestOverlay = container;

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      this.interestOverlay?.destroy();
      this.interestOverlay = undefined;
      onDone();
    };

    dim.setInteractive();
    dim.on('pointerdown', dismiss);
    this.time.delayedCall(1200, dismiss);
  }

  private persistShopSave(): void {
    saveRunInShop(this.state, this.shop);
  }

  private finishLeaveShop(): void {
    this.shop.skip();
    const runComplete = this.state.proceedAfterShop();
    if (runComplete) {
      clearRunSave();
      this.state.syncJokerStats();
      const am = this.state.anteManager;
      this.scene.start('GameOverScene', {
        victory: true,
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
          blindsReached: am.totalBlinds,
          totalBlinds: am.totalBlinds,
          antesCompleted: am.totalAntes,
          totalAntes: am.totalAntes,
          finalMoney: this.state.money,
          finalScore: am.accumulatedRunScore,
        },
      });
      return;
    }
    this.scene.start('GameScene', { state: this.state, showBlindIntro: true });
  }
}
