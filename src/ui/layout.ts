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
  runScoreTotalY: number;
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
  const hudBottom = hudBarY + hudBarH / 2;
  const sectionGap = dim(scene, 10);
  const jokerSlotW = dim(scene, 72);
  const jokerSlotH = dim(scene, 56);
  const jokerSlotGap = dim(scene, 6);
  const consumableSlotW = dim(scene, 64);
  const consumableSlotH = dim(scene, 56);

  const jokerRowY = hudBottom + sectionGap + jokerSlotH / 2;
  const afterJokers = jokerRowY + jokerSlotH / 2 + sectionGap;
  const consumableLabelY = afterJokers + dim(scene, 8);
  const consumableRowY = consumableLabelY + dim(scene, 12) + consumableSlotH / 2;
  const infoY = consumableRowY + consumableSlotH / 2 + sectionGap + dim(scene, 8);
  const infoLineH = dim(scene, 20);
  const previewPanelH = dim(scene, 130);
  const previewGap = dim(scene, 12);
  const previewY = infoY + infoLineH + previewGap + previewPanelH / 2;

  const bottomBlock = dim(scene, 80);
  const topBlock = previewY + previewPanelH / 2 + dim(scene, 16);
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
    runScoreBgW: dim(scene, 176),
    runScoreBgH: dim(scene, 58),
    runScoreY: dim(scene, 42),
    runScoreTotalY: dim(scene, 58),
    jokerSlotW,
    jokerSlotH,
    jokerSlotGap,
    jokerRowY,
    consumableSlotW,
    consumableSlotH,
    consumableSlotGap: dim(scene, 6),
    consumableLabelY,
    consumableRowY,
    infoY,
    previewY,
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

const SHOP_OFFER_COUNT = 6;

export function computeShopLayout(scene: Phaser.Scene): ShopLayout {
  const width = scene.scale.width;
  const height = scene.scale.height;
  const h = (pct: number) => Math.round(height * pct);
  const footerBtnY = dim(scene, 36);
  const footerBtnH = dim(scene, 44);
  const footerReserve = footerBtnY + footerBtnH + dim(scene, 32);
  const consumableSlotH = dim(scene, 56);

  const titleY = h(0.034);
  const moneyY = h(0.078);
  const ownedJokersLabelY = h(0.106);
  const ownedJokersY = h(0.144);
  const sellHintY = h(0.194);
  const consumablesLabelY = h(0.216);
  const consumablesY = h(0.247);
  const minOffersStartY = consumablesY + consumableSlotH / 2 + dim(scene, 12) + dim(scene, 18);

  const offersPerRow = width < dim(scene, 700) ? 2 : 3;
  const offerRowGap = dim(scene, 12);
  const offerRows = Math.ceil(SHOP_OFFER_COUNT / offersPerRow);
  const offersBottom = height - footerReserve;
  const offersLabelY = Math.max(minOffersStartY - dim(scene, 20), h(0.275));
  let offersStartY = offersLabelY + dim(scene, 20);
  const availableH = offersBottom - offersStartY;
  const rowOverhead = (offerRows - 1) * offerRowGap;
  const fitCardH = Math.floor((availableH - rowOverhead) / offerRows);
  const preferredCardH = dim(scene, 136);
  const offerCardH = Phaser.Math.Clamp(
    Math.min(preferredCardH, fitCardH),
    dim(scene, 118),
    dim(scene, 160),
  );
  const totalGridH = offerRows * offerCardH + rowOverhead;
  if (offersStartY + totalGridH > offersBottom) {
    offersStartY = Math.max(minOffersStartY, offersBottom - totalGridH);
  }

  return {
    titleY,
    moneyY,
    ownedJokersLabelY,
    ownedJokersY,
    sellHintY,
    consumablesLabelY,
    consumablesY,
    offersLabelY,
    offersStartY,
    offersPerRow,
    offerGap: dim(scene, 14),
    offerRowGap,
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
