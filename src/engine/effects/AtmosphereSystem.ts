import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE, QUALITY_PRESETS, type UserSettings } from '../../config/qualityPresets';

interface BirdEntity {
  graphics: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
}

interface ButterflyEntity {
  graphics: Phaser.GameObjects.Graphics;
  homeX: number;
  homeY: number;
  phase: number;
  speed: number;
  color: number;
}

interface PetalMote {
  dot: Phaser.GameObjects.Ellipse;
  vx: number;
  vy: number;
  swayPhase: number;
}

interface LotusPadEntity {
  container: Phaser.GameObjects.Container;
  baseY: number;
  phase: number;
}

/**
 * Hệ thống Khí quyển & Kể chuyện Môi trường 2D cao cấp (Phase 11 AAA Visual Polish):
 * - Tia nắng sớm vàng dịu & hào quang lồng đèn mềm (blend ADD)
 * - Bướm vườn ngự uyển, chim én lượn, cánh hoa sen/sứ rơi
 * - Lá sen, nụ sen & gợn phản chiếu kiến trúc trên mặt hồ
 * - Hỗ trợ chuyển đổi tức thì giữa chế độ Cao (High) và Tối ưu (Optimized) cho máy trường học.
 */
export class AtmosphereSystem {
  private scene: Phaser.Scene;
  private worldWidth: number;
  private worldHeight: number;
  private birds: BirdEntity[] = [];
  private butterflies: ButterflyEntity[] = [];
  private motes: PetalMote[] = [];
  private ripples: Phaser.GameObjects.Ellipse[] = [];
  private waterReflections: Phaser.GameObjects.Ellipse[] = [];
  private lotusPads: LotusPadEntity[] = [];
  private sunbeams: Phaser.GameObjects.Polygon[] = [];
  private lanternGlows: Phaser.GameObjects.Arc[] = [];
  private softVignette!: Phaser.GameObjects.Graphics;
  private flags: Phaser.GameObjects.Container[] = [];
  private foliage: Phaser.GameObjects.Image[] = [];

  private particlesEnabled = true;
  private wildlifeEnabled = true;
  private sunbeamsEnabled = true;
  private reflectionsEnabled = true;
  private reducedMotion = false;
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

    this.initWaterDetails(waterRects);
    this.initBirds();
    this.initButterflies(waterRects);
    this.initAtmosphericMotes();
    this.initLanternGlows();
    this.initMorningSunbeamsAndVignette();
    this.applySettings(settings);
  }

  public applySettings(settings: UserSettings): void {
    const preset = QUALITY_PRESETS[settings.graphicsQuality];
    this.reducedMotion = settings.reducedMotion;
    this.particlesEnabled = preset.enableAmbientParticles && !settings.reducedMotion;
    this.wildlifeEnabled = preset.enableButterfliesAndBirds && !settings.reducedMotion;
    this.sunbeamsEnabled = preset.enableSunbeamsAndGlow;
    this.reflectionsEnabled = preset.enableWaterReflections;

    for (const m of this.motes) m.dot.setVisible(this.particlesEnabled);
    for (const b of this.birds) b.graphics.setVisible(this.wildlifeEnabled);
    for (const bf of this.butterflies) bf.graphics.setVisible(this.wildlifeEnabled);
    for (const s of this.sunbeams) s.setVisible(this.sunbeamsEnabled);
    for (const g of this.lanternGlows) g.setVisible(this.sunbeamsEnabled);
    for (const r of this.waterReflections) r.setVisible(this.reflectionsEnabled);
    if (this.softVignette) this.softVignette.setVisible(this.sunbeamsEnabled);
  }

  public getActiveAtmosphereStats(): {
    mode: string;
    activeDecorObjects: number;
    sunbeamsVisible: boolean;
    wildlifeVisible: boolean;
  } {
    let active = this.ripples.length + this.lotusPads.length;
    if (this.particlesEnabled) active += this.motes.length;
    if (this.wildlifeEnabled) active += this.birds.length + this.butterflies.length;
    if (this.sunbeamsEnabled) active += this.sunbeams.length + this.lanternGlows.length + 1;
    if (this.reflectionsEnabled) active += this.waterReflections.length;
    return {
      mode: this.sunbeamsEnabled ? 'high' : 'optimized',
      activeDecorObjects: active,
      sunbeamsVisible: this.sunbeamsEnabled,
      wildlifeVisible: this.wildlifeEnabled,
    };
  }

  private initWaterDetails(waterRects: Phaser.Geom.Rectangle[]): void {
    for (const rect of waterRects) {
      // 1. Gợn sóng lấp lánh
      for (let i = 0; i < 6; i++) {
        const rx = rect.x + 56 + Math.random() * Math.max(40, rect.width - 112);
        const ry = rect.y + 36 + Math.random() * Math.max(40, rect.height - 72);
        const ripple = this.scene.add
          .ellipse(rx, ry, 30 + Math.random() * 24, 8 + Math.random() * 4, 0xedf8fb, 0.24)
          .setDepth(27);
        this.ripples.push(ripple);
      }

      // 2. Phản chiếu sắc vàng hổ phách & đỏ son mềm mại của kiến trúc trên mặt nước
      for (let i = 0; i < 3; i++) {
        const rx = rect.x + rect.width * (0.25 + i * 0.25);
        const ry = rect.y + rect.height * 0.32;
        const refl = this.scene.add
          .ellipse(rx, ry, 120 + i * 24, 34, i % 2 === 0 ? 0xe9c46a : 0xc86452, 0.13)
          .setDepth(26);
        this.waterReflections.push(refl);
      }

      // 3. Cụm lá sen xanh ngọc & nụ sen hồng đặc trưng Huế
      const padCount = Math.min(5, Math.max(2, Math.floor(rect.width / 150)));
      for (let i = 0; i < padCount; i++) {
        const lx = rect.x + 65 + Math.random() * Math.max(40, rect.width - 130);
        const ly = rect.y + 42 + Math.random() * Math.max(36, rect.height - 84);
        const c = this.scene.add.container(lx, ly).setDepth(28);
        const pad1 = this.scene.add.ellipse(0, 0, 32, 18, 0x3b7a57, 0.86).setStrokeStyle(1, 0x26523a, 0.7);
        const pad2 = this.scene.add.ellipse(18, 6, 22, 13, 0x4b8f68, 0.82);
        c.add([pad1, pad2]);
        if (i % 2 === 0) {
          const bud = this.scene.add.ellipse(6, -6, 11, 13, 0xf2a7b8, 0.95).setStrokeStyle(1, 0xd86f86, 0.8);
          c.add(bud);
        }
        this.lotusPads.push({ container: c, baseY: ly, phase: Math.random() * Math.PI * 2 });
      }
    }
  }

  private initBirds(): void {
    for (let i = 0; i < 4; i++) {
      const g = this.scene.add.graphics().setDepth(6500);
      this.birds.push({
        graphics: g,
        x: Math.random() * this.worldWidth,
        y: 260 + Math.random() * (this.worldHeight * 0.55),
        vx: 44 + Math.random() * 26,
        vy: -5 + Math.random() * 10,
        wingPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private initButterflies(waterRects: Phaser.Geom.Rectangle[]): void {
    const anchors: Array<{ x: number; y: number }> = [];
    for (const t of this.foliage.slice(0, 4)) {
      anchors.push({ x: t.x, y: t.y - 60 });
    }
    for (const r of waterRects.slice(0, 2)) {
      anchors.push({ x: r.centerX, y: r.centerY });
    }
    if (anchors.length === 0) {
      anchors.push({ x: this.worldWidth * 0.45, y: this.worldHeight * 0.65 });
      anchors.push({ x: this.worldWidth * 0.55, y: this.worldHeight * 0.45 });
    }

    const colors = [0xf7e188, 0xfff5d6, 0xf5b8c8];
    anchors.slice(0, 5).forEach((anchor, idx) => {
      const g = this.scene.add.graphics().setDepth(6600);
      this.butterflies.push({
        graphics: g,
        homeX: anchor.x,
        homeY: anchor.y,
        phase: idx * 1.4,
        speed: 1.3 + (idx % 3) * 0.25,
        color: colors[idx % colors.length],
      });
    });
  }

  private initAtmosphericMotes(): void {
    for (let i = 0; i < 26; i++) {
      const isPetal = i % 3 === 0;
      const dot = this.scene.add
        .ellipse(
          Math.random() * this.worldWidth,
          Math.random() * this.worldHeight,
          isPetal ? 7 : 4,
          isPetal ? 4 : 4,
          isPetal ? 0xf6c6d0 : HUE_PALETTE.goldBright,
          isPetal ? 0.68 : 0.42
        )
        .setDepth(6800);

      this.motes.push({
        dot,
        vx: 10 + Math.random() * 14,
        vy: 8 + Math.random() * 12,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private initLanternGlows(): void {
    // Hào quang ánh đèn ấm dịu quanh các trụ cờ / lối vào nghi lễ
    for (const flag of this.flags) {
      const glow = this.scene.add
        .circle(flag.x, flag.y - 54, 42, 0xffd17a, 0.14)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(6400);
      this.lanternGlows.push(glow);
    }
  }

  private initMorningSunbeamsAndVignette(): void {
    // 3 luồng nắng sớm vàng dịu xiên góc Đông Nam -> Tây Bắc (gắn camera, rất nhẹ, không che tầm nhìn)
    const beamConfigs = [
      { x: 340, wTop: 150, wBot: 340, alpha: 0.055 },
      { x: 980, wTop: 180, wBot: 420, alpha: 0.065 },
      { x: 1560, wTop: 140, wBot: 320, alpha: 0.05 },
    ];
    for (const cfg of beamConfigs) {
      const poly = this.scene.add
        .polygon(
          0,
          0,
          [
            cfg.x,
            0,
            cfg.x + cfg.wTop,
            0,
            cfg.x - 280 + cfg.wBot,
            GAME_HEIGHT,
            cfg.x - 280,
            GAME_HEIGHT,
          ],
          0xffe59e,
          cfg.alpha
        )
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(6900);
      this.sunbeams.push(poly);
    }

    // Viền chiều sâu mềm (warm Hue vignette) cực nhẹ ở 4 góc giúp kiến trúc trung tâm nổi khối
    const v = this.scene.add.graphics().setScrollFactor(0).setDepth(6910);
    v.fillStyle(0x1f1410, 0.16);
    v.fillRect(0, 0, GAME_WIDTH, 28);
    v.fillRect(0, GAME_HEIGHT - 28, GAME_WIDTH, 28);
    v.fillRect(0, 0, 26, GAME_HEIGHT);
    v.fillRect(GAME_WIDTH - 26, 0, 26, GAME_HEIGHT);
    this.softVignette = v;
  }

  public update(deltaMs: number): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.elapsed += dt;

    if (this.reducedMotion) return;

    // 1. Tán cây đung đưa nhẹ theo gió
    for (let i = 0; i < this.foliage.length; i++) {
      this.foliage[i].rotation = Math.sin(this.elapsed * 1.4 + i * 1.3) * 0.018;
    }

    // 2. Cờ cung đình bay nhẹ
    for (let i = 0; i < this.flags.length; i++) {
      const cloth = this.flags[i].getData('cloth') as Phaser.GameObjects.Graphics | undefined;
      if (cloth) {
        cloth.scaleX = 0.92 + Math.sin(this.elapsed * 4.2 + i) * 0.12;
        cloth.rotation = Math.sin(this.elapsed * 3.1 + i) * 0.04;
      }
    }

    // 3. Gợn sáng, lá sen nhấp nhô & phản chiếu mặt nước
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      r.alpha = 0.11 + (Math.sin(this.elapsed * 2.1 + i * 0.9) + 1) * 0.14;
      r.scaleX = 0.9 + Math.sin(this.elapsed * 1.6 + i) * 0.15;
    }
    for (const lp of this.lotusPads) {
      lp.container.y = lp.baseY + Math.sin(this.elapsed * 1.5 + lp.phase) * 1.6;
    }
    if (this.reflectionsEnabled) {
      for (let i = 0; i < this.waterReflections.length; i++) {
        this.waterReflections[i].scaleX = 0.94 + Math.sin(this.elapsed * 1.8 + i * 1.2) * 0.09;
      }
    }

    // 4. Hào quang lồng đèn & tia nắng sớm thở nhẹ
    if (this.sunbeamsEnabled) {
      for (let i = 0; i < this.lanternGlows.length; i++) {
        this.lanternGlows[i].alpha = 0.11 + (Math.sin(this.elapsed * 2.6 + i) + 1) * 0.05;
      }
      for (let i = 0; i < this.sunbeams.length; i++) {
        this.sunbeams[i].alpha = 0.04 + (Math.sin(this.elapsed * 0.7 + i * 1.5) + 1) * 0.018;
      }
    }

    // 5. Chim én & bướm vườn ngự uyển
    if (this.wildlifeEnabled) {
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

      for (const bf of this.butterflies) {
        bf.phase += dt * bf.speed;
        const bx = bf.homeX + Math.cos(bf.phase) * 58 + Math.sin(bf.phase * 2.1) * 18;
        const by = bf.homeY + Math.sin(bf.phase * 1.3) * 34;
        const flap = 3 + Math.abs(Math.sin(bf.phase * 11)) * 5;
        bf.graphics.clear();
        bf.graphics.fillStyle(bf.color, 0.9);
        bf.graphics.fillEllipse(bx - flap * 0.6, by, flap, 6);
        bf.graphics.fillEllipse(bx + flap * 0.6, by, flap, 6);
      }
    }

    // 6. Hạt nắng & cánh hoa rơi nhẹ
    if (this.particlesEnabled) {
      for (const m of this.motes) {
        m.swayPhase += dt * 1.9;
        m.dot.x += (m.vx + Math.sin(m.swayPhase) * 10) * dt;
        m.dot.y += m.vy * dt;
        m.dot.rotation += dt * 0.9;

        if (m.dot.x > this.worldWidth + 30) m.dot.x = -20;
        if (m.dot.y > this.worldHeight + 30) {
          m.dot.y = -20;
          m.dot.x = Math.random() * this.worldWidth;
        }
      }
    }
  }
}
