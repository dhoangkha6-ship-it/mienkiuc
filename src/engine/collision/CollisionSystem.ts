import Phaser from 'phaser';
import type { InteractableTarget } from '../interaction/InteractionManager';

export interface CollisionZoneDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind?: 'obstacle' | 'water' | 'locked';
  lockedMessage?: string;
  polygon?: Array<{ x: number; y: number }>;
}

export interface WalkableZoneDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class CollisionSystem {
  private scene: Phaser.Scene;
  private staticGroup: Phaser.Physics.Arcade.StaticGroup;
  private lockedGroup: Phaser.Physics.Arcade.StaticGroup;
  private debugGraphics: Phaser.GameObjects.Graphics | null = null;
  private debugLegend: Phaser.GameObjects.Text | null = null;
  private zones: CollisionZoneDef[] = [];
  private walkableZones: WalkableZoneDef[] = [];
  private doorwayMarkers: WalkableZoneDef[] = [];
  private debugVisible = false;
  private onLockedTouch?: (message: string) => void;
  private lastLockedNoticeTime = 0;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number, onLockedTouch?: (msg: string) => void) {
    this.scene = scene;
    this.onLockedTouch = onLockedTouch;
    this.scene.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.staticGroup = this.scene.physics.add.staticGroup();
    this.lockedGroup = this.scene.physics.add.staticGroup();
  }

  addZones(zoneDefs: CollisionZoneDef[]): void {
    for (const z of zoneDefs) {
      this.zones.push(z);
      const blocker = this.scene.add.zone(z.x + z.width / 2, z.y + z.height / 2, z.width, z.height);
      blocker.setData('lockedMessage', z.lockedMessage ?? 'Khu vực di sản đang khóa.');
      this.scene.physics.add.existing(blocker, true);

      if (z.kind === 'locked') {
        this.lockedGroup.add(blocker);
      } else {
        this.staticGroup.add(blocker);
      }
    }
  }

  replaceDebugZones(zoneDefs: CollisionZoneDef[]): void {
    this.zones = [...zoneDefs];
  }

  getZones(): CollisionZoneDef[] {
    return [...this.zones];
  }

  addWalkableZones(walkables: WalkableZoneDef[]): void {
    this.walkableZones.push(...walkables);
  }

  addDoorwayMarkers(markers: WalkableZoneDef[]): void {
    this.doorwayMarkers.push(...markers);
  }

  registerCollider(target: Phaser.GameObjects.GameObject): void {
    this.scene.physics.add.collider(target, this.staticGroup);
    this.scene.physics.add.collider(target, this.lockedGroup, (_player, zoneObj) => {
      const now = this.scene.time.now;
      if (now - this.lastLockedNoticeTime > 1600) {
        this.lastLockedNoticeTime = now;
        const msg = (zoneObj as Phaser.GameObjects.Zone).getData('lockedMessage') as string;
        this.onLockedTouch?.(msg);
      }
    });
  }

  isDebugVisible(): boolean {
    return this.debugVisible;
  }

  toggleDebug(): void {
    this.debugVisible = !this.debugVisible;
    if (!this.debugVisible) {
      this.debugGraphics?.clear();
      this.debugLegend?.setVisible(false);
    }
  }

  renderDebug(interactionTargets: InteractableTarget[], playerFootBounds: Phaser.Geom.Rectangle): void {
    if (!this.debugVisible) return;

    if (!this.debugGraphics) {
      this.debugGraphics = this.scene.add.graphics().setDepth(9200);
    }
    if (!this.debugLegend) {
      this.debugLegend = this.scene.add
        .text(
          28,
          126,
          'CHẾ ĐỘ GỠ LỖI [F9]:  ■ Xanh lá: Vùng đi lại  |  ■ Đỏ: Vật cản/Nước  |  ■ Tím: Cổng Vua / Khu vực khóa  |  ○ Vàng: Tương tác  |  ■ Lam: Hitbox chân',
          {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#FFFFFF',
            backgroundColor: 'rgba(20, 15, 13, 0.88)',
            padding: { x: 10, y: 6 },
          }
        )
        .setScrollFactor(0)
        .setDepth(9600);
    }
    this.debugLegend.setVisible(true);

    const g = this.debugGraphics;
    g.clear();

    // 1. Vùng đi lại được (Walkable Areas — Xanh lá)
    g.lineStyle(2, 0x52c41a, 0.8);
    g.fillStyle(0x52c41a, 0.14);
    for (const w of this.walkableZones) {
      g.fillRect(w.x, w.y, w.width, w.height);
      g.strokeRect(w.x, w.y, w.width, w.height);
    }

    // 2. Vùng va chạm vật lý, nước & khu vực khóa (hỗ trợ vẽ chính xác đa giác polygon)
    for (const z of this.zones) {
      const color = z.kind === 'locked' ? 0xb37feb : z.kind === 'water' ? 0x1890ff : 0xff4d4f;
      g.lineStyle(2, color, 0.92);
      g.fillStyle(color, 0.24);
      if (z.polygon && z.polygon.length >= 3) {
        g.fillPoints(z.polygon, true);
        g.strokePoints(z.polygon, true);
      } else {
        g.fillRect(z.x, z.y, z.width, z.height);
        g.strokeRect(z.x, z.y, z.width, z.height);
      }
    }

    // 2b. Vùng cửa chuyển cảnh (Doorway Triggers — Cam sáng)
    g.lineStyle(3, 0xff9c6e, 0.95);
    g.fillStyle(0xff9c6e, 0.22);
    for (const d of this.doorwayMarkers) {
      g.fillRect(d.x, d.y, d.width, d.height);
      g.strokeRect(d.x, d.y, d.width, d.height);
    }

    // 3. Vùng tương tác ngữ cảnh (Interaction Regions — Vàng)
    g.lineStyle(2, 0xfaad14, 0.95);
    g.fillStyle(0xfaad14, 0.1);
    for (const t of interactionTargets) {
      g.fillCircle(t.x, t.y, t.radius);
      g.strokeCircle(t.x, t.y, t.radius);
    }

    // 4. Hộp va chạm bàn chân nhân vật (Foot Hitbox — Xanh lam)
    g.lineStyle(3, 0x13c2c2, 1);
    g.fillStyle(0x13c2c2, 0.35);
    g.fillRect(playerFootBounds.x, playerFootBounds.y, playerFootBounds.width, playerFootBounds.height);
    g.strokeRect(playerFootBounds.x, playerFootBounds.y, playerFootBounds.width, playerFootBounds.height);
  }
}
