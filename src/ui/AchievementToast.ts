import Phaser from 'phaser';

import type { AchievementUnlock } from '../core/achievements';

import { clampW, dim, fs } from './layout';

import { THEME } from './theme';



/** Brief popup when an achievement unlocks mid-run. */

export class AchievementToast extends Phaser.GameObjects.Container {

  constructor(scene: Phaser.Scene, unlock: AchievementUnlock) {

    const toastY = dim(scene, 90);

    super(scene, scene.scale.width / 2, toastY);



    const panelW = clampW(scene, 420, 0.92);

    const panelH = dim(scene, 72);



    const bg = scene.add

      .rectangle(0, 0, panelW, panelH, THEME.panel, 0.96)

      .setStrokeStyle(2, THEME.accent);

    this.add(bg);



    const badge = scene.add

      .text(-panelW * 0.42, 0, '🏆', { fontSize: fs(scene, 28) })

      .setOrigin(0.5);

    this.add(badge);



    const textX = -panelW * 0.32;

    const title = scene.add

      .text(textX, -dim(scene, 12), 'Başarım Açıldı!', {

        fontSize: fs(scene, 13),

        color: THEME.textGold,

        fontStyle: 'bold',

      })

      .setOrigin(0, 0.5);

    this.add(title);



    const name = scene.add

      .text(textX, dim(scene, 10), unlock.name, {

        fontSize: fs(scene, 17),

        color: THEME.textPrimary,

        fontStyle: 'bold',

        wordWrap: { width: panelW * 0.62 },

      })

      .setOrigin(0, 0.5);

    this.add(name);



    this.setAlpha(0);

    this.setY(dim(scene, 60));

    scene.add.existing(this);



    scene.tweens.add({

      targets: this,

      alpha: 1,

      y: toastY,

      duration: 350,

      ease: 'Back.easeOut',

      onComplete: () => {

        scene.time.delayedCall(2200, () => {

          scene.tweens.add({

            targets: this,

            alpha: 0,

            y: dim(scene, 50),

            duration: 400,

            onComplete: () => this.destroy(),

          });

        });

      },

    });

  }

}

