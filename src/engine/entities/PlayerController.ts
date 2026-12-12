import Phaser from 'phaser';
import type { CharacterId } from '../../config/qualityPresets';
import type { AvatarConfiguration } from '../../systems/CharacterCustomization';
import {
  getAnimKey,
  getSheetKey,
  registerCharacterAnimations,
  type CharacterAnimState,
  type FacingDirection,
  type OneShotActionState,
} from '../animation/CharacterAnimator';
import {
  ensureCustomCharacterSprites,
  getCustomAnimKey,
} from '../animation/CustomCharacterSpriteFactory';
import { audioManager, type FootstepSurface } from '../audio/AudioManager';
import { FIXED_PHYSICS_DT, type FootBody, type MoveResult, type PhysicsWorld } from '../collision/PhysicsWorld';
import type { MovementVector } from '../input/InputManager';

export type EightWayFacing = 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private scene: Phaser.Scene;
  private characterId: CharacterId;
  private customHandle: ReturnType<typeof ensureCustomCharacterSprites> | null = null;
  private avatarConfig: AvatarConfiguration | null = null;
  private facing: FacingDirection = 'up';
  private eightWayFacing: EightWayFacing = 'N';
  private state: CharacterAnimState = 'idle';
  private isActionLocked = false;

  // Vận tốc & gia tốc mượt mà (px/s và px/s²), đồng bộ fixed-step 60Hz
  private readonly walkSpeed = 265;
  private readonly runSpeed = 435;
  private readonly acceleration = 2600;
  private readonly deceleration = 3400;
  private readonly stopThreshold = 16;

  private currentVx = 0;
  private currentVy = 0;
  private physicsAccumulator = 0;
  private stepTimer = 0;
  private readonly baseScale = 0.42;
  private shadow: Phaser.GameObjects.Ellipse;

  // Bộ giải va chạm swept/sub-step tại bàn chân (nguồn sự thật vật lý duy nhất)
  private physicsWorld: PhysicsWorld | null = null;
  private footBody: FootBody;
  private lastMoveResult: MoveResult = { x: 0, y: 0, blockedX: false, blockedY: false, hitIds: [] };

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    characterId: CharacterId,
    physicsWorld?: PhysicsWorld,
    avatarConfig?: AvatarConfiguration | null
  ) {
    this.scene = scene;
    this.characterId = characterId;
    this.physicsWorld = physicsWorld ?? null;

    registerCharacterAnimations(scene.anims);

    if (avatarConfig) {
      this.avatarConfig = avatarConfig;
      this.customHandle = ensureCustomCharacterSprites(scene, avatarConfig);
    }

    const safePos = this.physicsWorld ? this.physicsWorld.ensureSafePosition(x, y, 17, 9, -6) : { x, y };
    this.footBody = {
      x: safePos.x,
      y: safePos.y,
      halfW: 17,
      halfH: 9,
      offsetY: -6,
    };

    this.shadow = scene.add.ellipse(safePos.x, safePos.y - 3, 44, 15, 0x1a2822, 0.34);
    this.shadow.setDepth(999 + safePos.y);

    const sheetKey = this.customHandle ? this.customHandle.idleSheetKey : getSheetKey(characterId);
    this.sprite = scene.physics.add.sprite(safePos.x, safePos.y, sheetKey, 4); // Mặc định hướng Bắc về Ngọ Môn
    this.sprite.setOrigin(0.5, 0.96);
    this.sprite.setScale(this.baseScale);
    this.sprite.setCollideWorldBounds(true);

    // Hitbox đặt gọn tại bàn chân; khi PhysicsWorld quản lý va chạm thì tắt Arcade body để tránh ghi đè tọa độ
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(48, 22);
    body.setOffset(72, 326);
    if (this.physicsWorld) {
      body.enable = false;
    }

    this.sprite.setDepth(1000 + safePos.y);
    this.playLoopAnimation('idle', this.facing);
  }

  public applyAvatarConfiguration(cfg: AvatarConfiguration): void {
    this.avatarConfig = cfg;
    this.characterId = cfg.gender === 'female' ? 'thao_nguyen' : 'minh_khoi';
    this.customHandle = ensureCustomCharacterSprites(this.scene, cfg);
    this.sprite.setTexture(this.customHandle.idleSheetKey, 0);
    if (!this.isActionLocked) {
      const loopState = this.state === 'walk' || this.state === 'run' ? this.state : 'idle';
      this.playLoopAnimation(loopState, this.facing);
    }
  }

  public getAvatarConfiguration(): AvatarConfiguration | null {
    return this.avatarConfig;
  }

  private resolveAnimKey(state: CharacterAnimState, dir: FacingDirection): string {
    if (this.customHandle) {
      return getCustomAnimKey(this.customHandle.animPrefix, state, dir);
    }
    return getAnimKey(this.characterId, state, dir);
  }

  public getState(): CharacterAnimState {
    return this.state;
  }

  public getFacing(): FacingDirection {
    return this.facing;
  }

  public getEightWayFacing(): EightWayFacing {
    return this.eightWayFacing;
  }

  public getVelocity(): { vx: number; vy: number } {
    return { vx: Math.round(this.currentVx), vy: Math.round(this.currentVy) };
  }

  public getLastMoveResult(): MoveResult {
    return this.lastMoveResult;
  }

  public getFootBounds(): Phaser.Geom.Rectangle {
    if (this.physicsWorld) {
      const box = this.physicsWorld.getFootBox(this.footBody);
      return new Phaser.Geom.Rectangle(box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY);
    }
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    return new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
  }

  public setPositionSafe(x: number, y: number): void {
    const safe = this.physicsWorld ? this.physicsWorld.ensureSafePosition(x, y, 17, 9, -6) : { x, y };
    this.footBody.x = safe.x;
    this.footBody.y = safe.y;
    this.sprite.setPosition(safe.x, safe.y);
    this.syncDepthAndShadow();
  }

  public playAction(action: OneShotActionState, onComplete?: () => void): void {
    this.isActionLocked = true;
    this.state = action;
    this.currentVx = 0;
    this.currentVy = 0;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    const animKey = this.resolveAnimKey(action, this.facing);
    this.sprite.anims.timeScale = 1;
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
    this.physicsAccumulator = 0;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    if (!this.isActionLocked) {
      this.state = 'idle';
      this.sprite.anims.timeScale = 1;
      this.playLoopAnimation('idle', this.facing);
    }
  }

  public update(
    deltaMs: number,
    movement: MovementVector,
    reducedMotion: boolean,
    dynamicObstacles: Array<{ x: number; y: number; radius: number }> = [],
    surface: FootstepSurface = 'stone'
  ): MoveResult {
    const clampedDt = Math.min(deltaMs, 50) / 1000;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.isActionLocked) {
      body.setVelocity(0, 0);
      this.syncDepthAndShadow();
      this.lastMoveResult = { x: this.footBody.x, y: this.footBody.y, blockedX: false, blockedY: false, hitIds: [] };
      return this.lastMoveResult;
    }

    const inputMag = Math.hypot(movement.x, movement.y);
    const hasInput = inputMag > 0.04;
    const targetSpeed = movement.isRunning ? this.runSpeed : this.walkSpeed;

    if (hasInput) {
      const targetVx = movement.x * targetSpeed;
      const targetVy = movement.y * targetSpeed;

      this.currentVx = this.approach(this.currentVx, targetVx, this.acceleration * clampedDt);
      this.currentVy = this.approach(this.currentVy, targetVy, this.acceleration * clampedDt);

      // Cập nhật hướng 8 chiều thực tế + ánh xạ mượt sang 4 bộ sprite hướng chất lượng cao
      this.updateEightWayFacing(movement.x, movement.y);

      const isFastMove = movement.isRunning || (inputMag > 0.88 && movement.isRunning);
      const nextState: CharacterAnimState = isFastMove ? 'run' : 'walk';
      this.state = nextState;
      this.playLoopAnimation(nextState, this.facing, reducedMotion);

      // Đồng bộ nhịp animation theo vận tốc thực tế (không trượt chân khi đi chậm bằng joystick!)
      const actualSpeed = Math.hypot(this.currentVx, this.currentVy);
      const refSpeed = isFastMove ? this.runSpeed : this.walkSpeed;
      this.sprite.anims.timeScale = Phaser.Math.Clamp(actualSpeed / refSpeed, 0.55, 1.25);

      this.stepTimer += deltaMs;
      const stepInterval = isFastMove ? 245 : 365;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        audioManager.playFootstep(surface);
      }
    } else {
      this.stepTimer = 0;
      if (this.state !== 'idle') {
        this.state = 'idle';
        this.sprite.anims.timeScale = 1;
        this.playLoopAnimation('idle', this.facing, reducedMotion);
      }

      this.currentVx = this.approach(this.currentVx, 0, this.deceleration * clampedDt);
      this.currentVy = this.approach(this.currentVy, 0, this.deceleration * clampedDt);

      if (Math.hypot(this.currentVx, this.currentVy) <= this.stopThreshold) {
        this.currentVx = 0;
        this.currentVy = 0;
      }
    }

    if (this.physicsWorld) {
      // Fixed-step 60Hz sub-stepped swept collision resolution — chống xuyên vật thể tuyệt đối!
      body.setVelocity(0, 0);
      this.physicsAccumulator += clampedDt;
      let mergedBlockedX = false;
      let mergedBlockedY = false;
      const mergedHitIds = new Set<string>();
      let mergedLocked: MoveResult['hitLocked'];

      // Đảm bảo chạy ít nhất 1 bước giải ngay cả trên thiết bị FPS cao hoặc FPS thấp
      const stepCount = Math.max(1, Math.min(4, Math.floor(this.physicsAccumulator / FIXED_PHYSICS_DT) || 1));
      const subDt = clampedDt / stepCount;
      this.physicsAccumulator = Math.max(0, this.physicsAccumulator - stepCount * FIXED_PHYSICS_DT);

      for (let s = 0; s < stepCount; s++) {
        const res = this.physicsWorld.moveBody(
          this.footBody,
          this.currentVx * subDt,
          this.currentVy * subDt
        );
        if (res.blockedX) {
          mergedBlockedX = true;
          this.currentVx = 0;
        }
        if (res.blockedY) {
          mergedBlockedY = true;
          this.currentVy = 0;
        }
        for (const id of res.hitIds) mergedHitIds.add(id);
        if (res.hitLocked && !mergedLocked) mergedLocked = res.hitLocked;
      }

      if (dynamicObstacles.length > 0) {
        this.physicsWorld.resolveDynamicSeparation(this.footBody, dynamicObstacles, 19);
      }

      this.sprite.setPosition(this.footBody.x, this.footBody.y);
      this.lastMoveResult = {
        x: this.footBody.x,
        y: this.footBody.y,
        blockedX: mergedBlockedX,
        blockedY: mergedBlockedY,
        hitIds: Array.from(mergedHitIds),
        hitLocked: mergedLocked,
      };
    } else {
      body.setVelocity(this.currentVx, this.currentVy);
      this.footBody.x = this.sprite.x;
      this.footBody.y = this.sprite.y;
      this.lastMoveResult = { x: this.sprite.x, y: this.sprite.y, blockedX: false, blockedY: false, hitIds: [] };
    }

    this.syncDepthAndShadow();
    return this.lastMoveResult;
  }

  private updateEightWayFacing(mx: number, my: number): void {
    const angle = Math.atan2(my, mx); // 0 = East, -PI/2 = North, PI/2 = South
    const deg = (angle * 180) / Math.PI;

    if (deg >= -22.5 && deg < 22.5) this.eightWayFacing = 'E';
    else if (deg >= 22.5 && deg < 67.5) this.eightWayFacing = 'SE';
    else if (deg >= 67.5 && deg < 112.5) this.eightWayFacing = 'S';
    else if (deg >= 112.5 && deg < 157.5) this.eightWayFacing = 'SW';
    else if (deg >= 157.5 || deg < -157.5) this.eightWayFacing = 'W';
    else if (deg >= -157.5 && deg < -112.5) this.eightWayFacing = 'NW';
    else if (deg >= -112.5 && deg < -67.5) this.eightWayFacing = 'N';
    else this.eightWayFacing = 'NE';

    if (Math.abs(mx) > Math.abs(my) * 1.08) {
      this.facing = mx < 0 ? 'left' : 'right';
    } else {
      this.facing = my < 0 ? 'up' : 'down';
    }
  }

  private playLoopAnimation(state: 'idle' | 'walk' | 'run', dir: FacingDirection, reducedMotion = false): void {
    const key = this.resolveAnimKey(state, dir);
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
    return { x: Math.round(this.footBody.x), y: Math.round(this.footBody.y) };
  }
}
