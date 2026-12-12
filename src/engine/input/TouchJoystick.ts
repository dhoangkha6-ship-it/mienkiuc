import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';

/**
 * TouchJoystick — Hệ thống điều khiển MOBA-style 360° Virtual Joystick (góc dưới-trái)
 * & Cụm nút hành động ngữ cảnh (góc dưới-phải): Tương tác [E], Quan sát [O], Chụp ảnh [C], Nhiệm vụ [Q].
 *
 * Hoạt động mượt mà bằng cả chuột kéo thả lẫn cảm ứng, đồng thời song song với WASD / Mũi tên / Shift.
 */
export class TouchJoystick {
  private container: Phaser.GameObjects.Container;
  private baseCenter = { x: 118, y: GAME_HEIGHT - 118 };
  private readonly maxRadius = 56;
  private readonly deadzoneRatio = 0.14;
  private thumb: Phaser.GameObjects.Arc;
  private directionGlow: Phaser.GameObjects.Arc;
  private activePointerId: number | null = null;
  private interactCircle!: Phaser.GameObjects.Arc;
  private interactSubText!: Phaser.GameObjects.Text;
  private questBadgeDot!: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, visible: boolean) {
    this.container = scene.add.container(0, 0).setDepth(8000).setVisible(visible);

    // 1. Cần điều hướng ảo 360 độ góc dưới-trái (phong cách Ngọc Bích — Vàng Champagne)
    const baseOuter = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, this.maxRadius + 14, 0x153128, 0.56)
      .setStrokeStyle(2, 0xe4c18c, 0.82)
      .setInteractive({ useHandCursor: true });

    const baseRing = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, this.maxRadius, 0x1e4437, 0.25)
      .setStrokeStyle(1, 0xe4c18c, 0.35);

    this.directionGlow = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, 18, 0xffe49c, 0.26)
      .setVisible(false);

    this.thumb = scene.add
      .circle(this.baseCenter.x, this.baseCenter.y, 26, 0xfdf5e2, 0.9)
      .setStrokeStyle(2.5, 0xd4a857, 1);

    const joyHint = scene.add
      .text(this.baseCenter.x, this.baseCenter.y + this.maxRadius + 24, 'Di chuyển 360°', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#EDE2CB',
      })
      .setOrigin(0.5)
      .setAlpha(0.86);

    this.container.add([baseOuter, baseRing, this.directionGlow, this.thumb, joyHint]);

    // 2. Cụm nút hành động ngữ cảnh MOBA góc dưới-phải
    // Nút chính lớn nhất: Tương tác [E]
    const interactBtn = this.createActionCircle(
      scene,
      GAME_WIDTH - 92,
      GAME_HEIGHT - 96,
      40,
      'E',
      'Tương tác',
      true,
      () => gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'interact')
    );
    this.interactCircle = interactBtn.circle;
    this.interactSubText = interactBtn.subText;

    // 3 nút phụ xếp vòng cung tự nhiên quanh nút Tương tác: Quan sát [O], Chụp ảnh [C], Nhiệm vụ [Q]
    const observeBtn = this.createActionCircle(
      scene,
      GAME_WIDTH - 196,
      GAME_HEIGHT - 74,
      30,
      'O',
      'Quan sát',
      false,
      () => gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'observe')
    );

    const photoBtn = this.createActionCircle(
      scene,
      GAME_WIDTH - 170,
      GAME_HEIGHT - 166,
      30,
      'C',
      'Chụp ảnh',
      false,
      () => gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'photograph')
    );

    const questBtn = this.createActionCircle(
      scene,
      GAME_WIDTH - 80,
      GAME_HEIGHT - 194,
      30,
      'Q',
      'Nhiệm vụ',
      false,
      () => gameEvents.emit(GAME_EVENTS.TOUCH_ACTION, 'quest')
    );

    this.questBadgeDot = scene.add
      .circle(GAME_WIDTH - 56, GAME_HEIGHT - 216, 6.5, 0xffd25a, 1)
      .setStrokeStyle(1.8, 0x153128, 1)
      .setVisible(false);

    this.container.add([
      interactBtn.container,
      observeBtn.container,
      photoBtn.container,
      questBtn.container,
      this.questBadgeDot,
    ]);

    // 3. Kéo thả 360° (chuột & cảm ứng) + tự hồi tâm mượt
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

    scene.input.on('gameout', () => {
      if (this.activePointerId !== null) {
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
    isPrimary: boolean,
    onPress: () => void
  ): {
    container: Phaser.GameObjects.Container;
    circle: Phaser.GameObjects.Arc;
    subText: Phaser.GameObjects.Text;
  } {
    const c = scene.add.container(x, y);
    const fill = isPrimary ? 0x1e4b3c : 0x16332a;
    const stroke = isPrimary ? 0xf2cf8a : 0xdcb982;

    const circle = scene.add
      .circle(0, 0, radius, fill, 0.84)
      .setStrokeStyle(isPrimary ? 2.5 : 1.8, stroke, 0.94)
      .setInteractive({ useHandCursor: true });

    const txt = scene.add
      .text(0, isPrimary ? -7 : -6, keyLabel, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: isPrimary ? '19px' : '15px',
        fontStyle: 'bold',
        color: '#FFE7A8',
      })
      .setOrigin(0.5);

    const subText = scene.add
      .text(0, isPrimary ? 13 : 11, subLabel, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: isPrimary ? '11px' : '10px',
        fontStyle: 'bold',
        color: '#F5EFE0',
      })
      .setOrigin(0.5);

    circle.on('pointerdown', () => {
      circle.setScale(0.92);
      circle.setFillStyle(0x2d6d58, 0.96);
      onPress();
    });
    const resetVisual = () => {
      circle.setScale(1);
      circle.setFillStyle(fill, 0.84);
    };
    circle.on('pointerup', resetVisual);
    circle.on('pointerout', resetVisual);

    c.add([circle, txt, subText]);
    return { container: c, circle, subText };
  }

  public setInteractHighlight(hasTarget: boolean, shortVerb?: string): void {
    this.interactCircle.setStrokeStyle(hasTarget ? 3 : 2.5, hasTarget ? 0xffe896 : 0xf2cf8a, 1);
    this.interactCircle.setFillStyle(hasTarget ? 0x2a6952 : 0x1e4b3c, hasTarget ? 0.94 : 0.84);
    this.interactSubText.setText(shortVerb ?? 'Tương tác');
  }

  public setQuestBadgeVisible(hasActiveOrReady: boolean): void {
    this.questBadgeDot.setVisible(hasActiveOrReady);
  }

  private updateThumb(px: number, py: number): void {
    const dx = px - this.baseCenter.x;
    const dy = py - this.baseCenter.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.maxRadius);
    const angle = Math.atan2(dy, dx);

    const tx = this.baseCenter.x + Math.cos(angle) * clamped;
    const ty = this.baseCenter.y + Math.sin(angle) * clamped;
    this.thumb.setPosition(tx, ty);
    this.directionGlow.setPosition(tx, ty).setVisible(clamped > this.maxRadius * this.deadzoneRatio);

    const ratio = clamped / this.maxRadius;
    if (ratio <= this.deadzoneRatio) {
      gameEvents.emit(GAME_EVENTS.TOUCH_MOVE, { x: 0, y: 0, isRunning: false });
      return;
    }

    // Analog speed scaling mượt mà sau deadzone; đẩy sát mép ngoài tự động chạy nhanh
    const scaledMag = (ratio - this.deadzoneRatio) / (1 - this.deadzoneRatio);
    const nx = Math.cos(angle) * scaledMag;
    const ny = Math.sin(angle) * scaledMag;
    const isRunning = ratio > 0.88;
    gameEvents.emit(GAME_EVENTS.TOUCH_MOVE, { x: nx, y: ny, isRunning });
  }

  private resetThumb(): void {
    this.activePointerId = null;
    this.thumb.setPosition(this.baseCenter.x, this.baseCenter.y);
    this.directionGlow.setVisible(false);
    gameEvents.emit(GAME_EVENTS.TOUCH_MOVE, { x: 0, y: 0, isRunning: false });
  }

  public setVisible(visible: boolean): void {
    this.container.setVisible(visible);
    if (!visible) {
      this.resetThumb();
    }
  }
}
