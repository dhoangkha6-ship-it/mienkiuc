import Phaser from 'phaser';
import { HUE_PALETTE } from '../../config/qualityPresets';
import type { NPCData, QuestStatus } from '../../content/types';

export class NPCEntity {
  public readonly data: NPCData;
  public readonly sprite: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Ellipse;
  private nameLabel: Phaser.GameObjects.Text;
  private questMarker: Phaser.GameObjects.Text;

  private readonly baseScale = 0.24;
  private readonly walkSpeed = 58;
  private idlePhase = Math.random() * Math.PI * 2;
  private waypointIndex = 0;
  private pauseTimer = 0;
  private isConversing = false;

  constructor(scene: Phaser.Scene, data: NPCData, startX: number, startY: number) {
    this.data = data;

    this.shadow = scene.add.ellipse(startX, startY - 4, 46, 16, HUE_PALETTE.shadow, 0.3).setDepth(999 + startY);

    this.sprite = scene.add
      .image(startX, startY, data.spriteKey)
      .setOrigin(0.5, 0.92)
      .setScale(this.baseScale)
      .setDepth(1000 + startY);

    this.nameLabel = scene.add
      .text(startX, startY - 140, data.name, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
        backgroundColor: 'rgba(62, 39, 35, 0.82)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(4500);

    this.questMarker = scene.add
      .text(startX, startY - 170, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldBrightHex,
        backgroundColor: 'rgba(62, 39, 35, 0.9)',
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(4501)
      .setVisible(false);
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y };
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
      this.questMarker.setText('!').setColor('#FFE58F').setVisible(true);
    } else if (status === 'active' || status === 'evidence_collected') {
      this.questMarker.setText('?').setColor('#D9D9D9').setVisible(true);
    } else if (status === 'ready_to_submit') {
      this.questMarker.setText('?').setColor('#FFD666').setVisible(true);
    } else if (status === 'completed') {
      this.questMarker.setText('✓').setColor('#95DE64').setVisible(true);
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
      const bobAmp = isWalking ? 0.025 : 0.012;
      const freq = isWalking ? 3.2 : 1.0;
      const sy = this.baseScale * (1 + Math.sin(this.idlePhase * freq) * bobAmp);
      this.sprite.setScale(this.baseScale, sy);
    } else {
      this.sprite.setScale(this.baseScale, this.baseScale);
    }

    // Đồng bộ Y-sorting & nhãn tên
    const x = this.sprite.x;
    const y = this.sprite.y;
    this.sprite.setDepth(1000 + y);
    this.shadow.setPosition(x, y - 4).setDepth(999 + y);
    this.nameLabel.setPosition(x, y - 140);
    const markerBob = reducedMotion ? 0 : Math.sin(this.idlePhase * 1.4) * 3;
    this.questMarker.setPosition(x, y - 172 + markerBob);
  }
}
