import Phaser from 'phaser';

import {
  registerBossPortraitPreload,
  setupBossPortraitAnims,
} from '../ui/bossPortraits';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    registerBossPortraitPreload(this);
  }

  create(): void {
    setupBossPortraitAnims(this);
    this.scene.start('MenuScene');
  }
}
