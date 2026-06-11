const FRAME_SIZE = 128;

export interface BossPortraitAsset {
  key: string;
  sheetUrl: string;
  frameCount: number;
}

/** Admurin — Pixel Art Bosses (CC0), idle spritesheet'ler. */
export const BOSS_PORTRAIT_ASSETS: BossPortraitAsset[] = [
  { key: 'boss_glass', sheetUrl: '/bosses/glass_idle.png', frameCount: 5 },
  { key: 'boss_steel', sheetUrl: '/bosses/steel_idle.png', frameCount: 5 },
  { key: 'boss_gold', sheetUrl: '/bosses/gold_idle.png', frameCount: 5 },
  { key: 'boss_flush', sheetUrl: '/bosses/flush_idle.png', frameCount: 5 },
  { key: 'boss_ace', sheetUrl: '/bosses/ace_idle.png', frameCount: 5 },
  // Dino Tri kaynağında boş sütunlar var; speed_idle.png 6 ardışık kareye indirgenmiş hali.
  { key: 'boss_speed', sheetUrl: '/bosses/speed_idle.png', frameCount: 6 },
];

export function bossPortraitAnimKey(portraitKey: string): string {
  return `${portraitKey}_idle`;
}

export function registerBossPortraitPreload(scene: Phaser.Scene): void {
  for (const asset of BOSS_PORTRAIT_ASSETS) {
    scene.load.spritesheet(asset.key, asset.sheetUrl, {
      frameWidth: FRAME_SIZE,
      frameHeight: FRAME_SIZE,
    });
  }
}

export function setupBossPortraitAnims(scene: Phaser.Scene): void {
  for (const asset of BOSS_PORTRAIT_ASSETS) {
    if (!scene.textures.exists(asset.key)) continue;

    scene.textures.get(asset.key).setFilter(Phaser.Textures.FilterMode.NEAREST);

    const animKey = bossPortraitAnimKey(asset.key);
    if (scene.anims.exists(animKey)) continue;

    scene.anims.create({
      key: animKey,
      frames: scene.anims.generateFrameNumbers(asset.key, {
        start: 0,
        end: asset.frameCount - 1,
      }),
      frameRate: 8,
      repeat: -1,
    });
  }
}

export function playBossPortraitAnim(
  sprite: Phaser.GameObjects.Sprite,
  portraitKey: string,
): void {
  const animKey = bossPortraitAnimKey(portraitKey);
  if (sprite.scene.anims.exists(animKey)) {
    sprite.play(animKey);
  }
}

export function bossPortraitTextureReady(scene: Phaser.Scene, portraitKey: string): boolean {
  return scene.textures.exists(portraitKey);
}
