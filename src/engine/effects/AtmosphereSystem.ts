import Phaser from 'phaser';
import { HUE_PALETTE, QUALITY_PRESETS, type UserSettings } from '../../config/qualityPresets';

interface BirdEntity {
  graphics: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
}

interface PetalMote {
  dot: Phaser.GameObjects.Ellipse;
  vx: number;
  vy: number;
  swayPhase: number;
}

export class AtmosphereSystem {
  private scene: Phaser.Scene;
  private worldWidth: number;
  private worldHeight: number;
  private birds: BirdEntity[] = [];
  private motes: PetalMote[] = [];
  private ripples: Phaser.GameObjects.Ellipse[] = [];
  private flags: Phaser.GameObjects.Container[] = [];
  private foliage: Phaser.GameObjects.Image[] = [];
  private enabled = true;
  private elapsed = 0;

  constructor(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    waterRects: Phaser.Geom.Rectangle[],
    foliage: Phaser.GameObjects.Image[],
    flags: Phaser.GameObjects.Container[],
    settings: UserSettings
  ) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.foliage = foliage;
    this.flags = flags;

    this.applySettings(settings);
    this.initWaterRipples(waterRects);
    this.initBirds();
    this.initAtmosphericMotes();
  }

  public applySettings(settings: UserSettings): void {
    const preset = QUALITY_PRESETS[settings.graphicsQuality];
    this.enabled = preset.enableAmbientParticles && !settings.reducedMotion;

    for (const m of this.motes) {
      m.dot.setVisible(this.enabled);
    }
    for (const b of this.birds) {
      b.graphics.setVisible(this.enabled);
    }
  }

  private initWaterRipples(waterRects: Phaser.Geom.Rectangle[]): void {
    for (const rect of waterRects) {
      for (let i = 0; i < 6; i++) {
        const rx = rect.x + 60 + Math.random() * Math.max(40, rect.width - 120);
        const ry = rect.y + 40 + Math.random() * Math.max(40, rect.height - 80);
        const ripple = this.scene.add
          .ellipse(rx, ry, 28 + Math.random() * 24, 9 + Math.random() * 5, 0xe8f5f8, 0.22)
          .setDepth(27);
        this.ripples.push(ripple);
      }
    }
  }

  private initBirds(): void {
    for (let i = 0; i < 4; i++) {
      const g = this.scene.add.graphics().setDepth(6500);
      const bird: BirdEntity = {
        graphics: g,
        x: Math.random() * this.worldWidth,
        y: 260 + Math.random() * (this.worldHeight * 0.55),
        vx: 42 + Math.random() * 28,
        vy: -6 + Math.random() * 12,
        wingPhase: Math.random() * Math.PI * 2,
      };
      g.setVisible(this.enabled);
      this.birds.push(bird);
    }
  }

  private initAtmosphericMotes(): void {
    // Hạt nắng vàng sớm & cánh hoa sen/hoa sứ rơi nhẹ
    for (let i = 0; i < 24; i++) {
      const isPetal = i % 3 === 0;
      const dot = this.scene.add
        .ellipse(
          Math.random() * this.worldWidth,
          Math.random() * this.worldHeight,
          isPetal ? 7 : 4,
          isPetal ? 4 : 4,
          isPetal ? 0xf6c6d0 : HUE_PALETTE.goldBright,
          isPetal ? 0.65 : 0.35
        )
        .setDepth(6800)
        .setVisible(this.enabled);

      this.motes.push({
        dot,
        vx: 10 + Math.random() * 14,
        vy: 8 + Math.random() * 12,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public update(deltaMs: number): void {
    if (!this.enabled) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    this.elapsed += dt;

    // 1. Tán cây đung đưa nhẹ theo gió
    for (let i = 0; i < this.foliage.length; i++) {
      const tree = this.foliage[i];
      tree.rotation = Math.sin(this.elapsed * 1.4 + i * 1.3) * 0.018;
    }

    // 2. Cờ cung đình bay nhẹ
    for (let i = 0; i < this.flags.length; i++) {
      const cloth = this.flags[i].getData('cloth') as Phaser.GameObjects.Graphics | undefined;
      if (cloth) {
        cloth.scaleX = 0.92 + Math.sin(this.elapsed * 4.2 + i) * 0.12;
        cloth.rotation = Math.sin(this.elapsed * 3.1 + i) * 0.04;
      }
    }

    // 3. Gợn sáng lấp lánh trên mặt nước Hồ Thái Dịch
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      r.alpha = 0.1 + (Math.sin(this.elapsed * 2.1 + i * 0.9) + 1) * 0.14;
      r.scaleX = 0.9 + Math.sin(this.elapsed * 1.6 + i) * 0.15;
    }

    // 4. Chim én / cò trắng lượn nhẹ phía trên không gian Hoàng thành
    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.wingPhase += dt * 7.5;

      if (b.x > this.worldWidth + 80) {
        b.x = -60;
        b.y = 220 + Math.random() * (this.worldHeight * 0.65);
      }

      const wingY = Math.sin(b.wingPhase) * 6;
      b.graphics.clear();
      b.graphics.lineStyle(2.2, 0xf8f3e6, 0.85);
      b.graphics.beginPath();
      b.graphics.moveTo(b.x - 10, b.y + wingY);
      b.graphics.lineTo(b.x, b.y);
      b.graphics.lineTo(b.x + 10, b.y + wingY);
      b.graphics.strokePath();
    }

    // 5. Hạt nắng & cánh hoa bay chậm
    for (const m of this.motes) {
      m.swayPhase += dt * 1.8;
      m.dot.x += (m.vx + Math.sin(m.swayPhase) * 8) * dt;
      m.dot.y += m.vy * dt;

      if (m.dot.x > this.worldWidth + 20) m.dot.x = -20;
      if (m.dot.y > this.worldHeight + 20) m.dot.y = -20;
    }
  }
}
