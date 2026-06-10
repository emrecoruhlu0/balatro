import Phaser from 'phaser';

/** Design reference resolution — all base numbers are relative to this. */
export const BASE_W = 1024;
export const BASE_H = 640;

/** Uniform UI scale factor (preserves aspect, never upscales past 1.25). */
export function uiScale(scene: Phaser.Scene): number {
  const sx = scene.scale.width / BASE_W;
  const sy = scene.scale.height / BASE_H;
  return Math.min(sx, sy, 1.25);
}

export function dim(scene: Phaser.Scene, base: number): number {
  return Math.max(1, Math.round(base * uiScale(scene)));
}

export function fs(scene: Phaser.Scene, basePx: number): string {
  return `${dim(scene, basePx)}px`;
}

export function pctX(scene: Phaser.Scene, pct: number): number {
  return scene.scale.width * pct;
}

export function pctY(scene: Phaser.Scene, pct: number): number {
  return scene.scale.height * pct;
}

export function clampW(scene: Phaser.Scene, base: number, maxPct = 0.92): number {
  return Math.min(dim(scene, base), Math.floor(scene.scale.width * maxPct));
}

export interface CardMetrics {
  width: number;
  height: number;
  gap: number;
  cornerRadius: number;
  rankFont: string;
  suitFont: string;
  centerSuitFont: string;
  badgeFont: string;
}

export function computeCardMetrics(scene: Phaser.Scene, handCount: number): CardMetrics {
  const width = scene.scale.width;
  const gap = dim(scene, 10);
  const maxHandW = width * 0.9;
  const count = Math.max(handCount, 5);
  let cardW = dim(scene, 90);

  const needed = count * cardW + (count - 1) * gap;
  if (needed > maxHandW) {
    cardW = Math.max(dim(scene, 56), Math.floor((maxHandW - (count - 1) * gap) / count));
  }

  const cardH = Math.round(cardW * (130 / 90));
  return {
    width: cardW,
    height: cardH,
    gap,
    cornerRadius: Math.max(4, dim(scene, 10)),
    rankFont: fs(scene, 20),
    suitFont: fs(scene, 18),
    centerSuitFont: fs(scene, 36),
    badgeFont: fs(scene, 11),
  };
}

export interface GameLayout {
  width: number;
  height: number;
  hudBarW: number;
  hudBarH: number;
  hudBarY: number;
  runScoreBgW: number;
  runScoreBgH: number;
  runScoreY: number;
  jokerSlotW: number;
  jokerSlotH: number;
  jokerSlotGap: number;
  jokerRowY: number;
  consumableSlotW: number;
  consumableSlotH: number;
  consumableSlotGap: number;
  consumableLabelY: number;
  consumableRowY: number;
  infoY: number;
  previewY: number;
  previewPanelW: number;
  handY: number;
  btnY: number;
  btnW: number;
  btnH: number;
  btnGap: number;
  popupY: number;
  toastY: number;
  cardMetrics: CardMetrics;
}

export function computeGameLayout(scene: Phaser.Scene, handCount: number, _maxJokerSlots = 5): GameLayout {
  const width = scene.scale.width;
  const height = scene.scale.height;
  const cardMetrics = computeCardMetrics(scene, handCount);

  const hudBarH = dim(scene, 108);
  const hudBarY = dim(scene, 60);
  const jokerSlotW = dim(scene, 72);
  const jokerSlotH = dim(scene, 56);
  const jokerSlotGap = dim(scene, 6);
  const consumableSlotW = dim(scene, 64);
  const consumableSlotH = dim(scene, 56);

  // Push hand area down on short screens
  const topBlock = dim(scene, 168);
  const bottomBlock = dim(scene, 80);
  const handY = Math.min(
    height * 0.55,
    height - bottomBlock - cardMetrics.height / 2,
  );
  const handYClamped = Math.max(handY, topBlock + cardMetrics.height / 2);

  return {
    width,
    height,
    hudBarW: width - dim(scene, 24),
    hudBarH,
    hudBarY,
    runScoreBgW: dim(scene, 160),
    runScoreBgH: dim(scene, 44),
    runScoreY: dim(scene, 48),
    jokerSlotW,
    jokerSlotH,
    jokerSlotGap,
    jokerRowY: dim(scene, 108),
    consumableSlotW,
    consumableSlotH,
    consumableSlotGap: dim(scene, 6),
    consumableLabelY: dim(scene, 132),
    consumableRowY: dim(scene, 152),
    infoY: dim(scene, 168),
    previewY: Math.min(dim(scene, 228), handYClamped - cardMetrics.height / 2 - dim(scene, 52)),
    previewPanelW: clampW(scene, 320, 0.88),
    handY: handYClamped,
    btnY: height - dim(scene, 60),
    btnW: dim(scene, 160),
    btnH: dim(scene, 50),
    btnGap: dim(scene, 110),
    popupY: height * 0.3,
    toastY: dim(scene, 90),
    cardMetrics,
  };
}

export interface ShopLayout {
  titleY: number;
  moneyY: number;
  ownedJokersLabelY: number;
  ownedJokersY: number;
  sellHintY: number;
  consumablesLabelY: number;
  consumablesY: number;
  offersLabelY: number;
  offersStartY: number;
  offersPerRow: number;
  offerGap: number;
  offerRowGap: number;
  offerCardH: number;
  offerCardMinW: number;
  offerCardMaxW: number;
  footerBtnY: number;
  footerBtnH: number;
  footerBtnW: number;
  ownedJokerSlotW: number;
  ownedJokerSlotH: number;
  fontTitle: string;
  fontMoney: string;
  fontLabel: string;
  fontOfferName: string;
  fontOfferDesc: string;
  fontBtn: string;
}

export function computeShopLayout(scene: Phaser.Scene): ShopLayout {
  const width = scene.scale.width;
  const height = scene.scale.height;
  const h = (pct: number) => Math.round(height * pct);
  const offerCardH = Phaser.Math.Clamp(dim(scene, 178), dim(scene, 140), Math.floor(height * 0.3));
  const offersStartY = h(0.33);
  const footerBtnY = dim(scene, 36);

  return {
    titleY: h(0.034),
    moneyY: h(0.078),
    ownedJokersLabelY: h(0.106),
    ownedJokersY: h(0.144),
    sellHintY: h(0.194),
    consumablesLabelY: h(0.216),
    consumablesY: h(0.247),
    offersLabelY: h(0.3),
    offersStartY,
    offersPerRow: width < dim(scene, 700) ? 2 : 3,
    offerGap: dim(scene, 14),
    offerRowGap: dim(scene, 12),
    offerCardH,
    offerCardMinW: dim(scene, 160),
    offerCardMaxW: dim(scene, 240),
    footerBtnY,
    footerBtnH: dim(scene, 44),
    footerBtnW: dim(scene, 200),
    ownedJokerSlotW: dim(scene, 76),
    ownedJokerSlotH: dim(scene, 56),
    fontTitle: fs(scene, 30),
    fontMoney: fs(scene, 20),
    fontLabel: fs(scene, 13),
    fontOfferName: fs(scene, 15),
    fontOfferDesc: fs(scene, 12),
    fontBtn: fs(scene, 13),
  };
}

export interface PanelLayout {
  panelW: number;
  wrapW: number;
  fontTitle: string;
  fontBody: string;
  fontSmall: string;
  fontLarge: string;
}

export function computePanelLayout(scene: Phaser.Scene, basePanelW = 380): PanelLayout {
  const panelW = clampW(scene, basePanelW, 0.9);
  return {
    panelW,
    wrapW: panelW - dim(scene, 40),
    fontTitle: fs(scene, 28),
    fontBody: fs(scene, 17),
    fontSmall: fs(scene, 12),
    fontLarge: fs(scene, 24),
  };
}

/** Re-run layout when the browser window is resized. */
export function bindSceneResize(scene: Phaser.Scene, onResize: () => void): void {
  scene.scale.on('resize', onResize);
  scene.events.once('shutdown', () => {
    scene.scale.off('resize', onResize);
  });
}
