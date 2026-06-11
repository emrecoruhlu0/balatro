import Phaser from 'phaser';

import { BootScene } from './scenes/BootScene';

import { MenuScene } from './scenes/MenuScene';

import { GameScene } from './scenes/GameScene';

import { ShopScene } from './scenes/ShopScene';

import { GameOverScene } from './scenes/GameOverScene';

import { AchievementsScene } from './scenes/AchievementsScene';

import { SettingsScene } from './scenes/SettingsScene';
import { LeaderboardScene } from './scenes/LeaderboardScene';

import { BASE_H, BASE_W } from './ui/layout';



const config: Phaser.Types.Core.GameConfig = {

  type: Phaser.AUTO,

  parent: 'game-container',

  width: BASE_W,

  height: BASE_H,

  backgroundColor: '#0d1b2a',

  dom: {

    createContainer: true,

  },

  scale: {

    mode: Phaser.Scale.RESIZE,

    autoCenter: Phaser.Scale.CENTER_BOTH,

    width: BASE_W,

    height: BASE_H,

    min: {

      width: 800,

      height: 500,

    },

  },

  scene: [
    BootScene,
    MenuScene,
    GameScene,
    ShopScene,
    GameOverScene,
    AchievementsScene,
    SettingsScene,
    LeaderboardScene,
  ],

};



new Phaser.Game(config);

