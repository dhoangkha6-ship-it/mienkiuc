import Phaser from 'phaser';
import type { CharacterId } from '../../config/qualityPresets';
import {
  getAnimKey,
  getSheetKey,
  registerCharacterAnimations,
  type CharacterAnimState,
  type FacingDirection,
  type OneShotActionState,
} from '../animation/CharacterAnimator';
import { audioManager } from '../audio/AudioManager';
import type { MovementVector } from '../input/InputManager';

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private scene: Phaser.Scene;
  private characterId: CharacterId;
  private facing: FacingDirection = 'up';
  private state: CharacterAnimState = 'idle';
  private isActionLocked = false;

  // Vận tốc & gia tốc mượt mà (px/s và px/s²)
  private readonly walkSpeed = 235;
  private readonly runSpeed = 385;
  private readonly acceleration = 2100;
  private readonly deceleration = 2900;
  private readonly stopThreshold = 18;

  private currentVx = 0;
  private currentVy = 0;
  private stepTimer = 0;
  private readonly baseScale = 0.34;
  private shadow: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, y: number, characterId: CharacterId) {
    this.scene = scene;
    this.characterId = characterId;

    registerCharacterAnimations(scene.anims);

    this.shadow = scene.add.ellipse(x, y - 3, 42, 15, 0x2b2d42, 0.32);
    this.shadow.setDepth(999 + y);

    const sheetKey = getSheetKey(characterId);
    this.sprite = scene.physics.add.sprite(x, y, sheetKey, 4); // Mặc định hướng lên Ngọ Môn
    this.sprite.setOrigin(0.5, 0.96);
    this.sprite.setScale(this.baseScale);
    this.sprite.setCollideWorldBounds(true);

    // Hộp va chạm gọn tại bàn chân (Foot-level hitbox) giúp đi mượt qua cổng hẹp và hành lang
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(68, 30);
    body.setOffset(62, 316);

    this.sprite.setDepth(1000 + y);
    this.playLoopAnimation('idle', this.facing);
  }

  public getState(): CharacterAnimState {
    return this.state;
  }

  public getFacing(): FacingDirection {
    return this.facing;
  }

  public getVelocity(): { vx: number; vy: number } {
    return { vx: Math.round(this.currentVx), vy: Math.round(this.currentVy) };
  }

  public getFootBounds(): Phaser.Geom.Rectangle {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    return new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
  }

  public playAction(action: OneShotActionState, onComplete?: () => void): void {
    this.isActionLocked = true;
    this.state = action;
    this.currentVx = 0;
    this.currentVy = 0;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    const animKey = getAnimKey(this.characterId, action, this.facing);
    this.sprite.play(animKey, true);

    if (action === 'photograph') {
      audioManager.playUIClick();
      this.spawnCameraFlash();
    } else if (action === 'celebrate') {
      audioManager.playDiscoveryChime();
      this.spawnCelebrationBurst();
    }

    this.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.isActionLocked = false;
      this.state = 'idle';
      this.playLoopAnimation('idle', this.facing);
      onComplete?.();
    });
  }

  public forceStop(): void {
    this.currentVx = 0;
    this.currentVy = 0;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    if (!this.isActionLocked) {
      this.state = 'idle';
      this.playLoopAnimation('idle', this.facing);
    }
  }

  public update(deltaMs: number, movement: MovementVector, reducedMotion: boolean): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.isActionLocked) {
      body.setVelocity(0, 0);
      this.syncDepthAndShadow();
      return;
    }

    const hasInput = Math.abs(movement.x) > 0.01 || Math.abs(movement.y) > 0.01;
    const targetSpeed = movement.isRunning ? this.runSpeed : this.walkSpeed;

    if (hasInput) {
      const targetVx = movement.x * targetSpeed;
      const targetVy = movement.y * targetSpeed;

      // Gia tốc mượt mà
      this.currentVx = this.approach(this.currentVx, targetVx, this.acceleration * dt);
      this.currentVy = this.approach(this.currentVy, targetVy, this.acceleration * dt);

      // Cập nhật hướng nhìn chính xác theo trục chiếm ưu thế
      if (Math.abs(movement.x) > Math.abs(movement.y)) {
        this.facing = movement.x < 0 ? 'left' : 'right';
      } else {
        this.facing = movement.y < 0 ? 'up' : 'down';
      }

      const nextState: CharacterAnimState = movement.isRunning ? 'run' : 'walk';
      this.state = nextState;
      this.playLoopAnimation(nextState, this.facing, reducedMotion);

      // Nhịp tiếng bước chân đồng bộ vận tốc
      this.stepTimer += deltaMs;
      const stepInterval = movement.isRunning ? 250 : 370;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        audioManager.playFootstep();
      }
    } else {
      // Dừng hoạt ảnh bước đi ngay khi người chơi thả phím (không để hoạt ảnh tiếp diễn sau khi dừng)
      this.stepTimer = 0;
      if (this.state !== 'idle') {
        this.state = 'idle';
        this.playLoopAnimation('idle', this.facing, reducedMotion);
      }

      // Giảm tốc nhanh và dừng dứt khoát — tuyệt đối không trượt khi đứng yên
      this.currentVx = this.approach(this.currentVx, 0, this.deceleration * dt);
      this.currentVy = this.approach(this.currentVy, 0, this.deceleration * dt);

      if (Math.hypot(this.currentVx, this.currentVy) <= this.stopThreshold) {
        this.currentVx = 0;
        this.currentVy = 0;
      }
    }

    body.setVelocity(this.currentVx, this.currentVy);
    this.syncDepthAndShadow();
  }

  private playLoopAnimation(state: 'idle' | 'walk' | 'run', dir: FacingDirection, reducedMotion = false): void {
    const key = getAnimKey(this.characterId, state, dir);
    if (reducedMotion && state === 'idle') {
      const dirIndex = dir === 'down' ? 0 : dir === 'up' ? 1 : dir === 'left' ? 2 : 3;
      this.sprite.stop();
      this.sprite.setFrame(dirIndex * 4);
      return;
    }
    if (this.sprite.anims.currentAnim?.key !== key || !this.sprite.anims.isPlaying) {
      this.sprite.play(key, true);
    }
  }

  private approach(current: number, target: number, maxDelta: number): number {
    if (current < target) return Math.min(current + maxDelta, target);
    if (current > target) return Math.max(current - maxDelta, target);
    return target;
  }

  private syncDepthAndShadow(): void {
    this.sprite.setDepth(1000 + this.sprite.y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y - 3);
    this.shadow.setDepth(999 + this.sprite.y);
  }

  private spawnCameraFlash(): void {
    const ring = this.scene.add
      .circle(this.sprite.x, this.sprite.y - 62, 18, 0xfff8e7, 0.7)
      .setStrokeStyle(3, 0xe0b85c, 1)
      .setDepth(6000);
    this.scene.tweens.add({
      targets: ring,
      scale: 2.8,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });
  }

  private spawnCelebrationBurst(): void {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6;
      const star = this.scene.add
        .star(this.sprite.x, this.sprite.y - 75, 4, 4, 10, 0xe0b85c, 0.95)
        .setDepth(6000);
      this.scene.tweens.add({
        targets: star,
        x: this.sprite.x + Math.cos(angle) * 52,
        y: this.sprite.y - 95 + Math.sin(angle) * 38,
        alpha: 0,
        scale: 0.4,
        duration: 520,
        onComplete: () => star.destroy(),
      });
    }
  }

  public getPosition(): { x: number; y: number } {
    return { x: Math.round(this.sprite.x), y: Math.round(this.sprite.y) };
  }
}
