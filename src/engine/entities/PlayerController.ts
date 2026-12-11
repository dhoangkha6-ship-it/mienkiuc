import Phaser from 'phaser';
import type { CharacterId } from '../../config/qualityPresets';
import type { MovementVector } from '../input/InputManager';
import { audioManager } from '../audio/AudioManager';

export type FacingDirection = 'front' | 'back' | 'left' | 'right';

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private characterId: CharacterId;
  private facing: FacingDirection = 'back';
  private walkSpeed = 240;
  private runSpeed = 380;
  private stepTimer = 0;
  private bobPhase = 0;
  private baseScale = 0.34;
  private shadow: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, y: number, characterId: CharacterId) {
    this.characterId = characterId;

    this.shadow = scene.add.ellipse(x, y - 4, 44, 16, 0x2b2d42, 0.3);
    this.shadow.setDepth(999 + y);

    this.sprite = scene.physics.add.sprite(x, y, this.getTextureKey('back'));
    this.sprite.setOrigin(0.5, 0.92);
    this.sprite.setScale(this.baseScale);
    this.sprite.setCollideWorldBounds(true);

    // Hộp va chạm đặt đúng vùng bàn chân (foot-level hitbox)
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(96, 54);
    body.setOffset(40, 278);

    this.sprite.setDepth(1000 + y);
  }

  private getTextureKey(dir: FacingDirection): string {
    const prefix = this.characterId === 'minh_khoi' ? 'char_minhkhoi' : 'char_thaonguyen';
    return `${prefix}_${dir}`;
  }

  update(deltaMs: number, movement: MovementVector, reducedMotion: boolean): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const speed = movement.isRunning ? this.runSpeed : this.walkSpeed;

    body.setVelocity(movement.x * speed, movement.y * speed);

    const isMoving = movement.x !== 0 || movement.y !== 0;

    if (isMoving) {
      if (Math.abs(movement.x) > Math.abs(movement.y)) {
        this.facing = movement.x < 0 ? 'left' : 'right';
      } else {
        this.facing = movement.y < 0 ? 'back' : 'front';
      }

      const key = this.getTextureKey(this.facing);
      if (this.sprite.texture.key !== key) {
        this.sprite.setTexture(key);
      }

      if (!reducedMotion) {
        this.bobPhase += (deltaMs / 1000) * (movement.isRunning ? 15 : 10);
        const bobScaleY = this.baseScale * (1 + Math.sin(this.bobPhase) * 0.028);
        this.sprite.setScale(this.baseScale, bobScaleY);
      }

      this.stepTimer += deltaMs;
      const stepInterval = movement.isRunning ? 260 : 380;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        audioManager.playFootstep();
      }
    } else {
      this.bobPhase = 0;
      this.sprite.setScale(this.baseScale, this.baseScale);
    }

    // Sắp xếp chiều sâu động theo tọa độ Y bàn chân (Y-sorting)
    this.sprite.setDepth(1000 + this.sprite.y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y - 4);
    this.shadow.setDepth(999 + this.sprite.y);
  }

  getPosition(): { x: number; y: number } {
    return { x: Math.round(this.sprite.x), y: Math.round(this.sprite.y) };
  }
}
