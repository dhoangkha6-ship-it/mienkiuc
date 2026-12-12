import Phaser from 'phaser';
import type { NPCData, QuestStatus } from '../../content/types';

export class NPCEntity {
  public readonly data: NPCData;
  public readonly sprite: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Ellipse;
  private nameLabel: Phaser.GameObjects.Text;
  private questMarker: Phaser.GameObjects.Text;

  private readonly baseScale = 0.29;
  private readonly walkSpeed = 56;
  private idlePhase = Math.random() * Math.PI * 2;
  private waypointIndex = 0;
  private pauseTimer = 0;
  private isConversing = false;
  private proximityFocused = false;

  constructor(scene: Phaser.Scene, data: NPCData, startX: number, startY: number) {
    this.data = data;

    this.shadow = scene.add.ellipse(startX, startY - 4, 48, 16, 0x1c2b27, 0.3).setDepth(999 + startY);

    this.sprite = scene.add
      .image(startX, startY, data.spriteKey)
      .setOrigin(0.5, 0.92)
      .setScale(this.baseScale)
      .setDepth(1000 + startY);

    // Nhãn tên ẩn mặc định — chỉ hiện mượt mà khi người chơi tiến lại gần (xóa hoàn toàn khung nâu thô)
    this.nameLabel = scene.add
      .text(startX, startY - 156, data.name, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FFF6E5',
        backgroundColor: 'rgba(30, 62, 52, 0.86)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(5500)
      .setAlpha(0)
      .setVisible(false);

    // Ký hiệu nhiệm vụ tinh tế không nền nâu cục mịch
    this.questMarker = scene.add
      .text(startX, startY - 184, '', {
        fontFamily: '"Lora", Georgia, serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#FCE39D',
        stroke: '#1E3C32',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(5501)
      .setVisible(false);
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y };
  }

  public setProximityFocus(isNear: boolean): void {
    this.proximityFocused = isNear;
  }

  public setConversing(active: boolean, playerX?: number): void {
    this.isConversing = active;
    if (active && playerX !== undefined) {
      this.sprite.setFlipX(playerX < this.sprite.x);
    }
  }

  public updateQuestMarker(status: QuestStatus | null): void {
    if (!status || status === 'locked') {
      this.questMarker.setVisible(false);
      return;
    }

    if (status === 'available') {
      this.questMarker.setText('!').setColor('#FCE39D').setVisible(true);
    } else if (status === 'active' || status === 'evidence_collected') {
      this.questMarker.setText('?').setColor('#E6EDE9').setVisible(true);
    } else if (status === 'ready_to_submit') {
      this.questMarker.setText('?').setColor('#FFE28A').setVisible(true);
    } else if (status === 'completed') {
      this.questMarker.setText('✓').setColor('#A6E7BE').setVisible(true);
    }
  }

  public update(deltaMs: number, reducedMotion: boolean): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.idlePhase += dt * 3.0;

    let isWalking = false;

    // Lộ trình tuần tra tùy chọn (tạm dừng ngay khi đang trò chuyện)
    if (!this.isConversing && this.data.patrolRoute && this.data.patrolRoute.length > 1) {
      if (this.pauseTimer > 0) {
        this.pauseTimer -= deltaMs;
      } else {
        const target = this.data.patrolRoute[this.waypointIndex];
        const dx = target.x - this.sprite.x;
        const dy = target.y - this.sprite.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 4) {
          this.pauseTimer = target.pauseMs ?? 2000;
          this.waypointIndex = (this.waypointIndex + 1) % this.data.patrolRoute.length;
        } else {
          isWalking = true;
          const step = Math.min(dist, this.walkSpeed * dt);
          this.sprite.x += (dx / dist) * step;
          this.sprite.y += (dy / dist) * step;
          if (Math.abs(dx) > 2) {
            this.sprite.setFlipX(dx < 0);
          }
        }
      }
    }

    // Hoạt ảnh đứng yên (nhịp thở nhẹ) hoặc nhịp bước đi
    if (!reducedMotion) {
      const bobAmp = isWalking ? 0.022 : 0.01;
      const freq = isWalking ? 3.1 : 1.0;
      const sy = this.baseScale * (1 + Math.sin(this.idlePhase * freq) * bobAmp);
      this.sprite.setScale(this.baseScale, sy);
    } else {
      this.sprite.setScale(this.baseScale, this.baseScale);
    }

    // Đồng bộ Y-sorting & nhãn tên ngữ cảnh mượt mà
    const x = this.sprite.x;
    const y = this.sprite.y;
    this.sprite.setDepth(1000 + y);
    this.shadow.setPosition(x, y - 4).setDepth(999 + y);

    const targetAlpha = this.proximityFocused || this.isConversing ? 1 : 0;
    const nextAlpha = Phaser.Math.Linear(this.nameLabel.alpha, targetAlpha, 0.18);
    this.nameLabel.setAlpha(nextAlpha < 0.02 ? 0 : nextAlpha);
    this.nameLabel.setVisible(this.nameLabel.alpha > 0.02);
    this.nameLabel.setPosition(x, y - 156);

    const markerBob = reducedMotion ? 0 : Math.sin(this.idlePhase * 1.4) * 3;
    this.questMarker.setPosition(x, y - (this.nameLabel.visible ? 186 : 164) + markerBob);
  }
}
