import Phaser from 'phaser';
import type { FootBody, PhysicsWorld } from '../collision/PhysicsWorld';
import type { NavGrid, NavPoint } from '../navigation/NavGrid';
import { PALACE_BUILDINGS, type AmbientNpcScheduleDef } from '../world/ImperialPalaceData';
import { ensureAmbientNpcTexture } from './NpcSpriteFactory';

export type NpcAiState =
  | 'idle'
  | 'walk'
  | 'explore'
  | 'observe_monument'
  | 'take_photograph'
  | 'talk'
  | 'rest'
  | 'follow_group'
  | 'guide_visitors'
  | 'return_home';

/**
 * SmartNpcAgent — NPC tham quan thông minh với máy trạng thái 10 trạng thái,
 * dẫn đường A* trên NavGrid chung (tự động đi qua lối bên Ngọ Môn, không bao giờ xuyên cổng Vua/tường/hồ),
 * tránh va chạm lẫn nhau và tương tác tự nhiên với người chơi.
 */
export class SmartNpcAgent {
  public readonly def: AmbientNpcScheduleDef;
  public readonly sprite: Phaser.GameObjects.Sprite;
  private scene: Phaser.Scene;
  private shadow: Phaser.GameObjects.Ellipse;
  private nameLabel: Phaser.GameObjects.Text;
  private activityBadge: Phaser.GameObjects.Text;
  private footBody: FootBody;
  private physics: PhysicsWorld;
  private navGrid: NavGrid;

  private state: NpcAiState = 'idle';
  private stateTimerMs = 1500;
  private path: NavPoint[] = [];
  private pathIdx = 0;
  private routeCursor = 0;
  private walkAnimTimer = 0;
  private walkFrame = 0;
  private readonly moveSpeed: number;
  private isConversing = false;
  private proximityFocused = false;
  private leaderRef: SmartNpcAgent | null = null;
  private repathCooldownMs = 0;

  constructor(
    scene: Phaser.Scene,
    def: AmbientNpcScheduleDef,
    physics: PhysicsWorld,
    navGrid: NavGrid
  ) {
    this.scene = scene;
    this.def = def;
    this.physics = physics;
    this.navGrid = navGrid;
    this.moveSpeed =
      def.archetype === 'security'
        ? 64
        : def.archetype === 'student' || def.archetype === 'tourist'
          ? 86
          : 74;

    const safe = physics.ensureSafePosition(def.homeX, def.homeY, 15, 9, -5);
    this.footBody = {
      x: safe.x,
      y: safe.y,
      halfW: 15,
      halfH: 9,
      offsetY: -5,
    };

    const texKey = ensureAmbientNpcTexture(scene, def);
    this.shadow = scene.add.ellipse(safe.x, safe.y - 2, 34, 12, 0x1a2722, 0.3).setDepth(998 + safe.y);
    this.sprite = scene.add
      .sprite(safe.x, safe.y, texKey, 0)
      .setOrigin(0.5, 0.96)
      .setScale(1.0)
      .setDepth(1000 + safe.y);

    this.nameLabel = scene.add
      .text(safe.x, safe.y - 134, `${def.name} · ${def.role}`, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#FFF6E5',
        backgroundColor: 'rgba(26, 58, 48, 0.88)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(5490)
      .setAlpha(0)
      .setVisible(false);

    this.activityBadge = scene.add
      .text(safe.x, safe.y - 124, '', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '11.5px',
        color: '#FFE8A3',
        backgroundColor: 'rgba(22, 48, 40, 0.72)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(5489)
      .setVisible(false);

    // Khởi tạo hành vi ban đầu tùy nhóm nhân vật
    this.stateTimerMs = 800 + Math.random() * 2000;
    if (def.followLeaderId) {
      this.state = 'follow_group';
    } else if (def.archetype === 'heritage_guide' || def.archetype === 'teacher') {
      this.state = 'guide_visitors';
    } else {
      this.state = 'explore';
    }
  }

  public setLeader(leader: SmartNpcAgent | null): void {
    this.leaderRef = leader;
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.footBody.x, y: this.footBody.y };
  }

  public getState(): NpcAiState {
    return this.state;
  }

  public setProximityFocus(isNear: boolean): void {
    this.proximityFocused = isNear;
  }

  public setConversing(active: boolean, playerX?: number): void {
    this.isConversing = active;
    if (active) {
      this.state = 'talk';
      this.sprite.setFrame(0);
      if (playerX !== undefined) {
        this.sprite.setFlipX(playerX < this.footBody.x);
      }
    } else {
      this.state = this.def.followLeaderId ? 'follow_group' : 'explore';
      this.stateTimerMs = 1200;
    }
  }

  public update(
    deltaMs: number,
    cameraView: Phaser.Geom.Rectangle,
    dynamicNeighbors: Array<{ x: number; y: number; radius: number }>,
    reducedMotion: boolean
  ): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    if (this.repathCooldownMs > 0) this.repathCooldownMs -= deltaMs;

    // Tối ưu hiệu năng: NPC ngoài vùng camera mở rộng chỉ cập nhật trạng thái nhẹ
    const isNearCamera =
      this.footBody.x >= cameraView.x - 420 &&
      this.footBody.x <= cameraView.right + 420 &&
      this.footBody.y >= cameraView.y - 420 &&
      this.footBody.y <= cameraView.bottom + 420;

    if (this.isConversing) {
      this.activityBadge.setVisible(false);
      this.syncVisuals(false, dt, reducedMotion);
      return;
    }

    let isMoving = false;

    if (this.def.followLeaderId && this.leaderRef) {
      isMoving = this.updateFollowGroup(dt);
    } else if (this.path.length > 0 && this.pathIdx < this.path.length) {
      isMoving = this.followCurrentPath(dt);
    } else {
      this.stateTimerMs -= deltaMs;
      if (this.stateTimerMs <= 0) {
        this.pickNextBehavior();
      }
    }

    // Tách va chạm mềm giữa các NPC & người chơi (chỉ chạy trong vùng camera để nhẹ CPU)
    if (isNearCamera && dynamicNeighbors.length > 0) {
      this.physics.resolveDynamicSeparation(this.footBody, dynamicNeighbors, 18);
    }

    this.syncVisuals(isMoving, dt, reducedMotion);
  }

  private updateFollowGroup(dt: number): boolean {
    if (!this.leaderRef) return false;
    const leaderPos = this.leaderRef.getPosition();
    const offsetAngle = this.def.id.endsWith('1') ? 2.4 : 0.7;
    const desiredX = leaderPos.x + Math.cos(offsetAngle) * 58;
    const desiredY = leaderPos.y + Math.sin(offsetAngle) * 46;
    const dist = Math.hypot(desiredX - this.footBody.x, desiredY - this.footBody.y);

    if (dist > 78 && this.repathCooldownMs <= 0) {
      this.path = this.navGrid.findPath(this.footBody.x, this.footBody.y, desiredX, desiredY, true);
      this.pathIdx = 0;
      this.repathCooldownMs = 1100;
    }

    if (this.path.length > 0 && this.pathIdx < this.path.length && dist > 38) {
      this.state = 'follow_group';
      return this.followCurrentPath(dt);
    }

    this.state = this.leaderRef.getState() === 'observe_monument' ? 'observe_monument' : 'idle';
    return false;
  }

  private followCurrentPath(dt: number): boolean {
    const target = this.path[this.pathIdx];
    const dx = target.x - this.footBody.x;
    const dy = target.y - this.footBody.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 10) {
      this.pathIdx += 1;
      if (this.pathIdx >= this.path.length) {
        this.path = [];
        this.onArrivedAtDestination();
      }
      return false;
    }

    const step = Math.min(dist, this.moveSpeed * dt);
    const res = this.physics.moveBody(this.footBody, (dx / dist) * step, (dy / dist) * step);
    if (Math.abs(dx) > 2) {
      this.sprite.setFlipX(dx < 0);
    }

    // Nếu bị kẹt đột ngột do vật cản động, bỏ đường cũ và chọn mục tiêu kế tiếp
    if (res.blockedX && res.blockedY) {
      this.path = [];
      this.stateTimerMs = 900;
      return false;
    }
    return true;
  }

  private onArrivedAtDestination(): void {
    if (this.def.archetype === 'photographer' || this.def.archetype === 'tourist') {
      this.state = Math.random() < 0.55 ? 'take_photograph' : 'observe_monument';
      this.stateTimerMs = 3400 + Math.random() * 2200;
      if (this.state === 'take_photograph') {
        this.spawnMiniCameraSpark();
      }
    } else if (this.def.archetype === 'heritage_guide' || this.def.archetype === 'teacher') {
      this.state = 'guide_visitors';
      this.stateTimerMs = 4200 + Math.random() * 2400;
    } else if (this.def.archetype === 'security') {
      this.state = 'idle';
      this.stateTimerMs = 3800 + Math.random() * 2000;
    } else {
      this.state = Math.random() < 0.35 ? 'rest' : 'observe_monument';
      this.stateTimerMs = 3200 + Math.random() * 2500;
    }
  }

  private pickNextBehavior(): void {
    const routes = this.def.routeLandmarkIds;
    if (routes.length === 0) {
      this.state = 'idle';
      this.stateTimerMs = 3000;
      return;
    }

    // Quay về vị trí công tác hoặc đi sang điểm tham quan tiếp theo trên NavGrid
    if (this.routeCursor >= routes.length) {
      this.routeCursor = 0;
      this.state = 'return_home';
      this.path = this.navGrid.findPath(this.footBody.x, this.footBody.y, this.def.homeX, this.def.homeY, true);
      this.pathIdx = 0;
      this.stateTimerMs = 2600;
      return;
    }

    const bldId = routes[this.routeCursor++];
    const bld = PALACE_BUILDINGS.find((b) => b.id === bldId);
    if (!bld) {
      this.stateTimerMs = 1500;
      return;
    }

    const jitterX = (Math.random() - 0.5) * 90;
    const jitterY = (Math.random() - 0.5) * 55;
    const goalX = bld.visitPoint.x + jitterX;
    const goalY = bld.visitPoint.y + jitterY;

    this.path = this.navGrid.findPath(this.footBody.x, this.footBody.y, goalX, goalY, true);
    this.pathIdx = 0;
    this.state = 'walk';
    if (this.path.length === 0) {
      this.state = 'idle';
      this.stateTimerMs = 2000;
    }
  }

  private spawnMiniCameraSpark(): void {
    const flash = this.scene.add
      .circle(this.footBody.x, this.footBody.y - 54, 8, 0xfff8dc, 0.72)
      .setDepth(4500);
    this.scene.tweens.add({
      targets: flash,
      scale: 2.2,
      alpha: 0,
      duration: 280,
      onComplete: () => flash.destroy(),
    });
  }

  private syncVisuals(isMoving: boolean, dt: number, reducedMotion: boolean): void {
    const x = this.footBody.x;
    const y = this.footBody.y;

    this.sprite.setPosition(x, y).setDepth(1000 + y);
    this.shadow.setPosition(x, y - 2).setDepth(998 + y);

    if (isMoving && !reducedMotion) {
      this.walkAnimTimer += dt;
      if (this.walkAnimTimer >= 0.16) {
        this.walkAnimTimer = 0;
        this.walkFrame = (this.walkFrame + 1) % 4;
        this.sprite.setFrame(this.walkFrame);
      }
    } else {
      this.walkFrame = 0;
      this.sprite.setFrame(0);
    }

    // Nhãn tên chỉ hiển thị khi người chơi lại gần
    const targetAlpha = this.proximityFocused || this.isConversing ? 1 : 0;
    const nextAlpha = Phaser.Math.Linear(this.nameLabel.alpha, targetAlpha, 0.18);
    this.nameLabel
      .setAlpha(nextAlpha < 0.02 ? 0 : nextAlpha)
      .setVisible(nextAlpha > 0.02)
      .setPosition(x, y - 134);

    // Biểu tượng hoạt động tinh tế khi chụp ảnh hoặc thuyết minh (ẩn khi tên đang hiện để tránh rối)
    const showBadge =
      !this.nameLabel.visible &&
      (this.state === 'take_photograph' || this.state === 'guide_visitors');
    if (showBadge) {
      this.activityBadge
        .setText(this.state === 'take_photograph' ? 'Chụp ảnh' : 'Thuyết minh')
        .setPosition(x, y - 124)
        .setVisible(true);
    } else {
      this.activityBadge.setVisible(false);
    }
  }
}
