import Phaser from 'phaser';
import { getSettings, saveSettings } from '../core/settings';
import { BGM } from './bgm';
import { dim } from './layout';
import { THEME } from './theme';

export type SoundToggleCorner = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface SoundToggleButton {
  container: Phaser.GameObjects.Container;
  refresh: () => void;
  reposition: () => void;
  destroy: () => void;
}

export interface SoundToggleOptions {
  corner?: SoundToggleCorner;
  onChange?: (enabled: boolean) => void;
  /** Overrides corner placement when set (e.g. below HUD bar). */
  position?: (scene: Phaser.Scene) => { x: number; y: number };
}

export function createSoundToggleButton(
  scene: Phaser.Scene,
  options: SoundToggleCorner | SoundToggleOptions = 'top-right',
): SoundToggleButton {
  const { corner = 'top-right', onChange, position } =
    typeof options === 'string' ? { corner: options } : options;
  const container = scene.add.container(0, 0).setDepth(2000);
  const size = dim(scene, 40);
  const half = size / 2;

  const bg = scene.add
    .rectangle(0, 0, size, size, THEME.panel, 0.92)
    .setStrokeStyle(2, THEME.accentGreen)
    .setInteractive({ useHandCursor: true });

  const icon = scene.add
    .text(0, 0, '', { fontSize: `${dim(scene, 20)}px` })
    .setOrigin(0.5);

  container.add([bg, icon]);

  const refresh = (): void => {
    const on = getSettings().soundEnabled;
    icon.setText(on ? '🔊' : '🔇');
    bg.setFillStyle(on ? 0x1e3a2f : 0x3a2a2e);
    bg.setStrokeStyle(2, on ? THEME.accentGreen : 0x6b7280);
  };

  const reposition = (): void => {
    const margin = dim(scene, 12);
    const { width, height } = scene.scale;
    let x = margin + half;
    let y = margin + half;

    if (position) {
      const pos = position(scene);
      container.setPosition(pos.x, pos.y);
      icon.setFontSize(`${dim(scene, 20)}px`);
      bg.setSize(dim(scene, 40), dim(scene, 40));
      return;
    }

    switch (corner) {
      case 'top-right':
        x = width - margin - half;
        y = margin + half;
        break;
      case 'bottom-right':
        x = width - margin - half;
        y = height - margin - half;
        break;
      case 'bottom-left':
        x = margin + half;
        y = height - margin - half;
        break;
      default:
        break;
    }

    container.setPosition(x, y);
    icon.setFontSize(`${dim(scene, 20)}px`);
    bg.setSize(dim(scene, 40), dim(scene, 40));
  };

  bg.on('pointerdown', () => {
    const on = !getSettings().soundEnabled;
    saveSettings({ soundEnabled: on });
    BGM.syncEnabled();
    refresh();
    onChange?.(on);
  });

  bg.on('pointerover', () => bg.setAlpha(0.75));
  bg.on('pointerout', () => {
    bg.setAlpha(1);
    refresh();
  });

  refresh();
  reposition();

  scene.scale.on('resize', reposition);
  scene.events.once('shutdown', () => {
    scene.scale.off('resize', reposition);
  });

  return {
    container,
    refresh,
    reposition,
    destroy: () => {
      scene.scale.off('resize', reposition);
      container.destroy();
    },
  };
}
