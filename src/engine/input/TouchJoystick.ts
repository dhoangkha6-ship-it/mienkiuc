import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';

export class TouchJoystick {
  private container: Phaser.GameObjects.Container;
  private baseCenter = { x: 165, y: GAME_HEIGHT - 165 };
  private readonly maxRadius = 68;
  private thumb: Phaser.GameObjects.Arc;
  private activePointerId: number | null = null;
  private runHeld = false;
  private runBadge: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, visible: boolean) {
    this.container = scene.add.container(0, 0).setDepth(8000).setVisible(visible);

    // Vòng đế cần điều hướng ảo
    const baseOuter = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, this.maxRadius + 16, HUE_PALETTE.darkWood, 0.58)
      .setStrokeStyle(3, HUE_PALETTE.gold, 0.85)
      .setInteractive({ useHandCursor: true });

    const baseInner = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, this.maxRadius * 0.48, HUE_PALETTE.gold, 0.14);

    this.thumb = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, 32, HUE_PALETTE.ivory, 0.88)
      .setStrokeStyle(3, HUE_PALETTE.gold, 1);

    const joyLabel = scene.add
      .text(this.baseCenter.x, this.baseCenter.y + this.maxRadius + 30, 'Cần điều hướng', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.container.add([baseOuter, baseInner, this.thumb, joyLabel]);

    // Cụm nút hành động cảm ứng bên phải
    const interactBtn = this.createActionCircle(scene, GAME_WIDTH - 110, GAME_HEIGHT - 145, 44, 'E', 'Tương tác', () => {
      gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'interact');
    });

    const photoBtn = this.createActionCircle(scene, GAME_WIDTH - 220, GAME_HEIGHT - 115, 38, 'C', 'Chụp ảnh', () => {
      gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'photograph');
    });

    const runBtnBg = scene.add
      .circle(GAME_WIDTH - 195, GAME_HEIGHT - 225, 36, HUE_PALETTE.darkWood, 0.78)
      .setStrokeStyle(3, HUE_PALETTE.gold, 0.9)
      .setInteractive({ useHandCursor: true });

    this.runBadge = scene.add
      .text(GAME_WIDTH - 195, GAME_HEIGHT - 225, 'Chạy', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    runBtnBg.on('pointerdown', () => {
      this.runHeld = !this.runHeld;
      runBtnBg.setFillStyle(this.runHeld ? HUE_PALETTE.jade : HUE_PALETTE.darkWood, 0.9);
      this.runBadge.setText(this.runHeld ? 'Chạy ✓' : 'Chạy');
    });

    this.container.add([interactBtn, photoBtn, runBtnBg, this.runBadge]);

    // Xử lý kéo thả cần điều hướng
    baseOuter.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.activePointerId = pointer.id;
      this.updateThumb(pointer.x, pointer.y);
    });

    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.activePointerId !== null && pointer.id === this.activePointerId && pointer.isDown) {
        this.updateThumb(pointer.x, pointer.y);
      }
    });

    scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.activePointerId !== null && pointer.id === this.activePointerId) {
        this.resetThumb();
      }
    });
  }

  private createActionCircle(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    keyLabel: string,
    subLabel: string,
    onPress: () => void
  ): Phaser.GameObjects.Container {
    const c = scene.add.container(x, y);
    const circle = scene.add
      .circle(0, 0, radius, HUE_PALETTE.darkWood, 0.8)
      .setStrokeStyle(3, HUE_PALETTE.goldBright, 0.95)
      .setInteractive({ useHandCursor: true });

    const txt = scene.add
      .text(0, -6, keyLabel, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldBrightHex,
      })
      .setOrigin(0.5);

    const sub = scene.add
      .text(0, 14, subLabel, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '12px',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    circle.on('pointerdown', () => {
      circle.setFillStyle(0x5a352c, 0.95);
      onPress();
    });
    circle.on('pointerup', () => circle.setFillStyle(HUE_PALETTE.darkWood, 0.8));
    circle.on('pointerout', () => circle.setFillStyle(HUE_PALETTE.darkWood, 0.8));

    c.add([circle, txt, sub]);
    return c;
  }

  private updateThumb(px: number, py: number): void {
    const dx = px - this.baseCenter.x;
    const dy = py - this.baseCenter.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxRadius);
    const angle = Math.atan2(dy, dx);

    this.thumb.setPosition(
      this.baseCenter.x + Math.cos(angle) * clamped,
      this.baseCenter.y + Math.sin(angle) * clamped
    );

    const nx = dist > 6 ? (Math.cos(angle) * clamped) / this.maxRadius : 0;
    const ny = dist > 6 ? (Math.sin(angle) * clamped) / this.maxRadius : 0;
    gameEvents.emit(GAME_EVENTS.TOUCH_MOVE, { x: nx, y: ny, isRunning: this.runHeld });
  }

  private resetThumb(): void {
    this.activePointerId = null;
    this.thumb.setPosition(this.baseCenter.x, this.baseCenter.y);
    gameEvents.emit(GAME_EVENTS.TOUCH_MOVE, { x: 0, y: 0, isRunning: false });
  }

  public setVisible(visible: boolean): void {
    this.container.setVisible(visible);
    if (!visible) {
      this.resetThumb();
    }
  }
}
