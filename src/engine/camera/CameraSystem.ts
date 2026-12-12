import Phaser from 'phaser';
import { QUALITY_PRESETS, type UserSettings } from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';

/**
 * CameraSystem — Camera kiểu game MOBA góc nhìn oblique top-down 2D:
 * - Bám nhân vật mượt mà với dead zone & look-ahead theo hướng di chuyển.
 * - Giới hạn tuyệt đối theo ranh giới bản đồ, không rung lắc, không zoom quá xa.
 * - Hỗ trợ kéo camera (chuột phải/giữa hoặc kéo trên vùng trống) để quan sát cung điện xung quanh
 *   và nút/phím [Space] đưa camera trượt êm về lại nhân vật.
 */
export class CameraSystem {
  private scene: Phaser.Scene;
  private camera: Phaser.Cameras.Scene2D.Camera;
  private fadeDurationMs = 360;
  private followTarget: Phaser.GameObjects.Components.Transform | null = null;
  private followLerp = 0.12;
  private worldWidth: number;
  private worldHeight: number;

  private lookAheadX = 0;
  private lookAheadY = 0;
  private isFreePan = false;
  private isDraggingPan = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number, settings: UserSettings) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.camera = scene.cameras.main;
    this.camera.setBounds(0, 0, worldWidth, worldHeight);
    this.camera.setZoom(1.0);
    this.applySettings(settings);
    this.bindFreePanGestures();
  }

  applySettings(settings: UserSettings): void {
    const preset = QUALITY_PRESETS[settings.graphicsQuality];
    this.reducedMotion = settings.reducedMotion;
    this.fadeDurationMs = settings.reducedMotion ? 80 : preset.fadeDurationMs;
    this.followLerp = settings.reducedMotion ? 0.35 : Math.max(0.1, preset.cameraLerp);
  }

  follow(target: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform, settings: UserSettings): void {
    this.followTarget = target;
    this.applySettings(settings);
    this.isFreePan = false;
    this.camera.centerOn(target.x, target.y);
    gameEvents.emit(GAME_EVENTS.CAMERA_PAN_CHANGED, false);
  }

  public recenter(): void {
    if (!this.isFreePan) return;
    this.isFreePan = false;
    this.isDraggingPan = false;
    gameEvents.emit(GAME_EVENTS.CAMERA_PAN_CHANGED, false);
  }

  public isPannedAway(): boolean {
    return this.isFreePan;
  }

  public update(deltaMs: number, velocity: { vx: number; vy: number }, inputLocked: boolean): void {
    if (!this.followTarget) return;
    const dt = Math.min(deltaMs, 50) / 1000;

    // Nếu người chơi bắt đầu di chuyển khi đang kéo camera tự do, tự động quay lại bám nhân vật êm ái
    const speed = Math.hypot(velocity.vx, velocity.vy);
    if (this.isFreePan && !this.isDraggingPan && speed > 45) {
      this.recenter();
    }

    if (this.isFreePan || inputLocked) return;

    // Look-ahead mượt theo hướng di chuyển (tối đa 68px phía trước hướng đi)
    const maxLook = this.reducedMotion ? 0 : 68;
    const desiredLookX = speed > 20 ? (velocity.vx / Math.max(speed, 260)) * maxLook : 0;
    const desiredLookY = speed > 20 ? (velocity.vy / Math.max(speed, 260)) * maxLook : 0;
    const lookAlpha = Math.min(1, dt * 4.5);
    this.lookAheadX = Phaser.Math.Linear(this.lookAheadX, desiredLookX, lookAlpha);
    this.lookAheadY = Phaser.Math.Linear(this.lookAheadY, desiredLookY, lookAlpha);

    const targetCenterX = this.followTarget.x + this.lookAheadX;
    const targetCenterY = this.followTarget.y + this.lookAheadY;

    const currentCenterX = this.camera.scrollX + this.camera.width / 2;
    const currentCenterY = this.camera.scrollY + this.camera.height / 2;

    // Vùng dead zone gọn giúp không giật camera khi chỉnh hướng nhẹ
    const deadW = 36;
    const deadH = 24;
    let goalX = currentCenterX;
    let goalY = currentCenterY;

    if (Math.abs(targetCenterX - currentCenterX) > deadW) {
      goalX = targetCenterX - Math.sign(targetCenterX - currentCenterX) * deadW;
    }
    if (Math.abs(targetCenterY - currentCenterY) > deadH) {
      goalY = targetCenterY - Math.sign(targetCenterY - currentCenterY) * deadH;
    }

    const smooth = 1 - Math.pow(1 - this.followLerp, dt * 60);
    const nextX = Phaser.Math.Linear(currentCenterX, goalX, smooth);
    const nextY = Phaser.Math.Linear(currentCenterY, goalY, smooth);

    this.setClampedCenter(nextX, nextY);
  }

  private setClampedCenter(cx: number, cy: number): void {
    const halfW = this.camera.width / (2 * this.camera.zoom);
    const halfH = this.camera.height / (2 * this.camera.zoom);
    const clampedX = Phaser.Math.Clamp(cx, halfW, Math.max(halfW, this.worldWidth - halfW));
    const clampedY = Phaser.Math.Clamp(cy, halfH, Math.max(halfH, this.worldHeight - halfH));
    this.camera.scrollX = clampedX - this.camera.width / 2;
    this.camera.scrollY = clampedY - this.camera.height / 2;
  }

  private bindFreePanGestures(): void {
    this.scene.input.mouse?.disableContextMenu();

    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Không xung đột vùng joystick góc dưới-trái, cụm nút góc dưới-phải, hoặc thanh trên
      const inHudZone =
        pointer.y < 110 ||
        (pointer.x < 340 && pointer.y > 760) ||
        (pointer.x > 1520 && pointer.y > 760) ||
        (pointer.x > 1650 && pointer.y < 370);
      if (inHudZone && !pointer.rightButtonDown() && !pointer.middleButtonDown()) return;

      this.isDraggingPan = true;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartScrollX = this.camera.scrollX;
      this.camStartScrollY = this.camera.scrollY;
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingPan || !pointer.isDown) return;
      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 14 && !this.isFreePan) {
        this.isFreePan = true;
        gameEvents.emit(GAME_EVENTS.CAMERA_PAN_CHANGED, true);
      }
      if (this.isFreePan) {
        const nextCx = this.camStartScrollX - dx + this.camera.width / 2;
        const nextCy = this.camStartScrollY - dy + this.camera.height / 2;
        this.setClampedCenter(nextCx, nextCy);
      }
    });

    this.scene.input.on('pointerup', () => {
      this.isDraggingPan = false;
    });
  }

  public getWorldView(): Phaser.Geom.Rectangle {
    return this.camera.worldView;
  }

  fadeIn(): void {
    this.camera.fadeIn(this.fadeDurationMs, 24, 38, 34);
  }

  fadeOut(onComplete: () => void): void {
    this.camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onComplete);
    this.camera.fadeOut(this.fadeDurationMs, 24, 38, 34);
  }
}
