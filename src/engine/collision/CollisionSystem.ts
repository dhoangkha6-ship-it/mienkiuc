import Phaser from 'phaser';

export interface CollisionZoneDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class CollisionSystem {
  private scene: Phaser.Scene;
  private staticGroup: Phaser.Physics.Arcade.StaticGroup;
  private debugGraphics: Phaser.GameObjects.Graphics | null = null;
  private zones: CollisionZoneDef[] = [];
  private debugVisible = false;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number) {
    this.scene = scene;
    this.scene.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.staticGroup = this.scene.physics.add.staticGroup();
  }

  addZones(zoneDefs: CollisionZoneDef[]): void {
    for (const z of zoneDefs) {
      this.zones.push(z);
      const blocker = this.scene.add.zone(z.x + z.width / 2, z.y + z.height / 2, z.width, z.height);
      this.scene.physics.add.existing(blocker, true);
      this.staticGroup.add(blocker);
    }
  }

  registerCollider(target: Phaser.GameObjects.GameObject): void {
    this.scene.physics.add.collider(target, this.staticGroup);
  }

  // Đồ họa gỡ lỗi chỉ tồn tại ở chế độ DEV và ẩn mặc định (bật bằng F9)
  toggleDevDebug(): void {
    if (!import.meta.env.DEV) return;
    this.debugVisible = !this.debugVisible;

    if (!this.debugGraphics) {
      this.debugGraphics = this.scene.add.graphics().setDepth(9999);
    }

    this.debugGraphics.clear();
    if (!this.debugVisible) return;

    this.debugGraphics.lineStyle(2, 0xff4d4f, 0.85);
    this.debugGraphics.fillStyle(0xff4d4f, 0.16);
    for (const z of this.zones) {
      this.debugGraphics.fillRect(z.x, z.y, z.width, z.height);
      this.debugGraphics.strokeRect(z.x, z.y, z.width, z.height);
    }
  }
}
