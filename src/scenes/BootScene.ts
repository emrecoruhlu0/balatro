import Phaser from 'phaser';

import { BOSS_PORTRAIT_KEYS } from '../ui/bossThemes';



const BOSS_FILES: Record<string, string> = {
  boss_glass: '/bosses/glass.png',
  boss_steel: '/bosses/steel.png',
  boss_gold: '/bosses/gold.png',
  boss_flush: '/bosses/flush.png',
  boss_ace: '/bosses/ace.png',
  boss_speed: '/bosses/speed.png',
};



export class BootScene extends Phaser.Scene {

  constructor() {

    super({ key: 'BootScene' });

  }



  preload(): void {

    for (const key of BOSS_PORTRAIT_KEYS) {

      const url = BOSS_FILES[key];

      if (url) this.load.image(key, url);
    }
  }

  create(): void {
    for (const key of BOSS_PORTRAIT_KEYS) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }

    this.scene.start('MenuScene');

  }

}

