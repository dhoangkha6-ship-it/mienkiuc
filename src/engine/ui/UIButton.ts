import Phaser from 'phaser';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { audioManager } from '../audio/AudioManager';

export interface UIButtonOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  fontSize?: number;
  disabled?: boolean;
  onClick: () => void;
}

export class UIButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private innerBorder: Phaser.GameObjects.Rectangle;
  private labelText: Phaser.GameObjects.Text;
  private isDisabled: boolean;

  constructor(scene: Phaser.Scene, opts: UIButtonOptions) {
    super(scene, opts.x, opts.y);
    this.isDisabled = Boolean(opts.disabled);

    this.bg = scene.add.rectangle(0, 0, opts.width, opts.height, HUE_PALETTE.darkWood, this.isDisabled ? 0.45 : 0.92);
    this.bg.setStrokeStyle(3, this.isDisabled ? 0x77685c : HUE_PALETTE.gold, 1);

    this.innerBorder = scene.add.rectangle(0, 0, opts.width - 10, opts.height - 10);
    this.innerBorder.setStrokeStyle(1, HUE_PALETTE.goldBright, this.isDisabled ? 0.2 : 0.5);

    this.labelText = scene.add
      .text(0, 0, opts.label, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: `${opts.fontSize ?? 24}px`,
        fontStyle: 'bold',
        color: this.isDisabled ? '#9c9286' : HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.add([this.bg, this.innerBorder, this.labelText]);
    this.setSize(opts.width, opts.height);

    if (!this.isDisabled) {
      this.setInteractive({ useHandCursor: true });

      this.on('pointerover', () => {
        this.bg.setFillStyle(0x5a352c, 0.98);
        this.bg.setStrokeStyle(3, HUE_PALETTE.goldBright, 1);
        this.labelText.setColor('#FFF8E7');
      });

      this.on('pointerout', () => {
        this.bg.setFillStyle(HUE_PALETTE.darkWood, 0.92);
        this.bg.setStrokeStyle(3, HUE_PALETTE.gold, 1);
        this.labelText.setColor(HUE_PALETTE.ivoryHex);
      });

      this.on('pointerdown', () => {
        audioManager.playUIClick();
        opts.onClick();
      });
    }

    scene.add.existing(this);
  }

  setLabel(newLabel: string): void {
    this.labelText.setText(newLabel);
  }
}
