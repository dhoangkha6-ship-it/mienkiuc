import Phaser from 'phaser';
import { audioManager } from '../audio/AudioManager';

export interface UIButtonOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  fontSize?: number;
  disabled?: boolean;
  variant?: 'jade' | 'ghost';
  onClick: () => void;
}

export class UIButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private isDisabled: boolean;
  private readonly btnW: number;
  private readonly btnH: number;
  private readonly variant: 'jade' | 'ghost';

  constructor(scene: Phaser.Scene, opts: UIButtonOptions) {
    super(scene, opts.x, opts.y);
    this.isDisabled = Boolean(opts.disabled);
    this.btnW = opts.width;
    this.btnH = opts.height;
    this.variant = opts.variant ?? 'jade';

    this.bg = scene.add.graphics();
    this.drawSurface('normal');

    this.labelText = scene.add
      .text(0, 0, opts.label, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", system-ui, sans-serif',
        fontSize: `${opts.fontSize ?? 20}px`,
        fontStyle: 'bold',
        color: this.isDisabled ? '#98a69f' : '#FFF6E5',
      })
      .setOrigin(0.5);

    this.add([this.bg, this.labelText]);
    this.setSize(opts.width, opts.height);

    if (!this.isDisabled) {
      this.setInteractive({ useHandCursor: true });

      this.on('pointerover', () => {
        this.drawSurface('hover');
        this.labelText.setColor('#FFFDF6');
      });

      this.on('pointerout', () => {
        this.drawSurface('normal');
        this.labelText.setColor('#FFF6E5');
      });

      this.on('pointerdown', () => {
        audioManager.playUIClick();
        opts.onClick();
      });
    }

    scene.add.existing(this);
  }

  private drawSurface(state: 'normal' | 'hover'): void {
    const g = this.bg;
    const hw = this.btnW / 2;
    const hh = this.btnH / 2;
    const radius = Math.min(12, Math.floor(this.btnH * 0.24));

    g.clear();

    if (this.isDisabled) {
      g.fillStyle(0x223831, 0.45);
      g.fillRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);
      g.lineStyle(1.5, 0x8a8e86, 0.55);
      g.strokeRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);
      return;
    }

    if (this.variant === 'ghost') {
      g.fillStyle(state === 'hover' ? 0x2a5446 : 0x19362d, state === 'hover' ? 0.88 : 0.76);
      g.fillRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);
      g.lineStyle(1.5, state === 'hover' ? 0xf6dca9 : 0xe4c18c, state === 'hover' ? 0.98 : 0.72);
      g.strokeRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);
      return;
    }

    // Imperial Jade artistic cartouche
    const fill = state === 'hover' ? 0x356958 : 0x264e41;
    const border = state === 'hover' ? 0xfae2b0 : 0xe4c18c;
    g.fillStyle(fill, state === 'hover' ? 0.96 : 0.9);
    g.fillRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);
    g.lineStyle(2, border, state === 'hover' ? 1 : 0.9);
    g.strokeRoundedRect(-hw, -hh, this.btnW, this.btnH, radius);

    // Subtle inner champagne hairline
    g.lineStyle(1, 0xfff0cf, state === 'hover' ? 0.34 : 0.2);
    g.strokeRoundedRect(-hw + 4, -hh + 4, this.btnW - 8, this.btnH - 8, Math.max(4, radius - 3));
  }

  setLabel(newLabel: string): void {
    this.labelText.setText(newLabel);
  }
}
