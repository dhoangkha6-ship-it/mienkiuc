import Phaser from 'phaser';
import type { UserSettings } from '../../config/qualityPresets';
import {
  PALACE_BUILDINGS,
  PALACE_WATERS,
  PALACE_WORLD_HEIGHT,
  PALACE_WORLD_WIDTH,
  type PalaceWaterDef,
} from '../world/ImperialPalaceData';

interface KoiFish {
  pond: PalaceWaterDef;
  x: number;
  y: number;
  angle: number;
  targetAngle: number;
  speed: number;
  size: number;
  bodyColor: number;
  accentColor: number;
  phase: number;
  turnTimer: number;
  wakeTimer: number;
}

interface WaterWake {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  active: boolean;
}

interface BirdAgent {
  species: 'egret' | 'swallow';
  x: number;
  y: number;
  vx: number;
  vy: number;
  altitude: number;
  wingPhase: number;
  wingSpeed: number;
  state: 'flying' | 'descending' | 'perched';
  stateTimer: number;
  perchTarget: { x: number; y: number } | null;
  scale: number;
  tint: number;
}

interface ButterflyAgent {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  angle: number;
  wingPhase: number;
  color: number;
  state: 'flutter' | 'landed';
  timer: number;
}

interface CloudShadowCluster {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  rx: number;
  ry: number;
  alpha: number;
  lobes: Array<{ dx: number; dy: number; r: number }>;
}

interface CeremonialFlag {
  x: number;
  y: number;
  poleHeight: number;
  colorMain: number;
  colorTrim: number;
  phase: number;
  waveSpeed: number;
}

interface DriftingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: number;
  size: number;
  phase: number;
}

interface MoatFlowStreak {
  water: PalaceWaterDef;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  length: number;
  phase: number;
}

export interface LivingWorldStats {
  active: boolean;
  quality: 'high' | 'optimized';
  reducedMotion: boolean;
  koiCount: number;
  birdCount: number;
  perchedBirds: number;
  butterflyCount: number;
  cloudShadowCount: number;
  flagCount: number;
  petalCount: number;
}

/**
 * Hệ thống Môi trường Sống động Hoàng cung Huế (Part C):
 * - Cá Koi bơi mềm mại có vệt sóng tròn trong lòng Hồ Thái Dịch, Hậu hồ & Hồ Vườn Cơ Hạ (tuyệt đối không tràn bờ).
 * - Dòng chảy hào nước ngoại thành & phản chiếu mái ngói cung đình nhẹ nhàng trên mặt nước.
 * - Chim sẻ/cò trắng bay lượn theo đàn & cá thể, có bóng mặt đất theo độ cao, biết đậu nghỉ trên mái cung điện/tán cây rồi cất cánh.
 * - Bướm vườn cung đình bay quanh cụm sen/vườn hoa và đậu nghỉ ngắn trên cánh hoa.
 * - Bóng mây trôi dịu nhẹ từ góc nhìn trên cao, cờ hội cung đình bay theo gió, cánh hoa rơi tự nhiên.
 * - Tối ưu hóa bằng camera culling, pooling vệt nước, hỗ trợ High/Optimized và Reduced Motion.
 */
export class LivingPalaceEffects {
  private settings: UserSettings;
  private clockSec = 0;

  // Graphics layers sorted carefully in world depth
  private waterFXGraphics: Phaser.GameObjects.Graphics;
  private reflectionGraphics: Phaser.GameObjects.Graphics;
  private flagGraphics: Phaser.GameObjects.Graphics;
  private butterflyGraphics: Phaser.GameObjects.Graphics;
  private petalGraphics: Phaser.GameObjects.Graphics;
  private cloudShadowGraphics: Phaser.GameObjects.Graphics;
  private birdShadowGraphics: Phaser.GameObjects.Graphics;
  private birdGraphics: Phaser.GameObjects.Graphics;

  private kois: KoiFish[] = [];
  private wakes: WaterWake[] = [];
  private moatStreaks: MoatFlowStreak[] = [];
  private birds: BirdAgent[] = [];
  private butterflies: ButterflyAgent[] = [];
  private cloudShadows: CloudShadowCluster[] = [];
  private flags: CeremonialFlag[] = [];
  private petals: DriftingPetal[] = [];
  private perchPoints: Array<{ x: number; y: number }> = [];

  constructor(scene: Phaser.Scene, settings: UserSettings) {
    this.settings = { ...settings };

    // Depth hierarchy matching ImperialWorldRenderer:
    // Water surface is around depth 24-30; ground props 40+; buildings/trees/player 1000+y; overhead sky effects 5400+
    this.reflectionGraphics = scene.add.graphics().setDepth(27);
    this.waterFXGraphics = scene.add.graphics().setDepth(28);
    this.flagGraphics = scene.add.graphics().setDepth(4900);
    this.butterflyGraphics = scene.add.graphics().setDepth(5280);
    this.petalGraphics = scene.add.graphics().setDepth(5320);
    this.cloudShadowGraphics = scene.add.graphics().setDepth(5360);
    this.birdShadowGraphics = scene.add.graphics().setDepth(5370);
    this.birdGraphics = scene.add.graphics().setDepth(5480);

    this.buildPerchPoints();
    this.spawnKoiAndWakes();
    this.spawnMoatFlow();
    this.spawnCeremonialFlags();
    this.spawnBirds();
    this.spawnButterflies();
    this.spawnCloudShadows();
    this.spawnPetals();
  }

  public applySettings(settings: UserSettings): void {
    this.settings = { ...settings };
  }

  private buildPerchPoints(): void {
    for (const b of PALACE_BUILDINGS) {
      if (b.status === 'foundation_ruin') continue;
      this.perchPoints.push(
        { x: b.x + b.w * 0.25, y: b.y + b.h * 0.28 },
        { x: b.x + b.w * 0.75, y: b.y + b.h * 0.32 }
      );
    }
  }

  private spawnKoiAndWakes(): void {
    const innerPonds = PALACE_WATERS.filter(
      (w) =>
        w.id === 'ho_thai_dich_west' ||
        w.id === 'ho_thai_dich_east' ||
        w.id === 'hau_ho_north' ||
        w.id === 'ho_co_ha'
    );
    const palettes = [
      { body: 0xe8642c, accent: 0xfff5e4 }, // Koi cam-trắng Kohaku
      { body: 0xf4a534, accent: 0xffe49c }, // Koi vàng hoàng kim Yamabuki
      { body: 0xd94832, accent: 0x262220 }, // Koi tam sắc Sanke
      { body: 0xfff3de, accent: 0xe04f2a }, // Koi trắng điểm son Tancho
    ];

    for (const pond of innerPonds) {
      const count = pond.id.startsWith('ho_thai_dich') ? 5 : 3;
      const pad = 38;
      for (let i = 0; i < count; i++) {
        const pal = palettes[(i + pond.id.length) % palettes.length];
        const angle = (i * 1.45 + 0.4) % (Math.PI * 2);
        this.kois.push({
          pond,
          x: pond.x + pad + Math.random() * Math.max(40, pond.w - pad * 2),
          y: pond.y + pad + Math.random() * Math.max(40, pond.h - pad * 2),
          angle,
          targetAngle: angle,
          speed: 18 + Math.random() * 14,
          size: 7.5 + Math.random() * 3.2,
          bodyColor: pal.body,
          accentColor: pal.accent,
          phase: Math.random() * Math.PI * 2,
          turnTimer: 2 + Math.random() * 3.5,
          wakeTimer: 0.4 + Math.random() * 1.2,
        });
      }
    }

    // Object pool cho vệt nước tròn phía sau cá Koi
    for (let i = 0; i < 36; i++) {
      this.wakes.push({ x: 0, y: 0, radius: 3, maxRadius: 16, alpha: 0, active: false });
    }
  }

  private spawnMoatFlow(): void {
    const moats = PALACE_WATERS.filter((w) => w.id.startsWith('moat_'));
    for (const moat of moats) {
      const horizontal = moat.w > moat.h;
      const count = horizontal ? 12 : 10;
      for (let i = 0; i < count; i++) {
        this.moatStreaks.push({
          water: moat,
          x: moat.x + 24 + Math.random() * Math.max(20, moat.w - 48),
          y: moat.y + 24 + Math.random() * Math.max(20, moat.h - 48),
          dirX: horizontal ? 1 : 0,
          dirY: horizontal ? 0 : 1,
          length: 26 + Math.random() * 28,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  private spawnCeremonialFlags(): void {
    // Đặt cờ lễ hội truyền thống tại các vị trí nghi lễ hợp lý (sân Ngọ Môn, hai bên Cầu Trung Đạo, Sân Đại Triều Nghi)
    const placements: Array<{ x: number; y: number; colorMain: number; colorTrim: number }> = [
      { x: 2055, y: 3938, colorMain: 0xa6342a, colorTrim: 0xe4c18c },
      { x: 2745, y: 3938, colorMain: 0xa6342a, colorTrim: 0xe4c18c },
      { x: 2258, y: 3538, colorMain: 0xc98a2e, colorTrim: 0xfff2cf },
      { x: 2542, y: 3538, colorMain: 0xc98a2e, colorTrim: 0xfff2cf },
      { x: 1995, y: 2682, colorMain: 0xa6342a, colorTrim: 0xf4cf76 },
      { x: 2805, y: 2682, colorMain: 0xa6342a, colorTrim: 0xf4cf76 },
      { x: 2140, y: 1188, colorMain: 0x2f6856, colorTrim: 0xe4c18c },
      { x: 2660, y: 1188, colorMain: 0x2f6856, colorTrim: 0xe4c18c },
    ];
    placements.forEach((p, idx) => {
      this.flags.push({
        x: p.x,
        y: p.y,
        poleHeight: 54,
        colorMain: p.colorMain,
        colorTrim: p.colorTrim,
        phase: idx * 0.95,
        waveSpeed: 2.8 + (idx % 3) * 0.45,
      });
    });
  }

  private spawnBirds(): void {
    // 10 chim (đàn cò trắng + én nhỏ bay rải rác trên bầu trời Hoàng cung, một số biết đậu nghỉ trên mái cung điện)
    for (let i = 0; i < 10; i++) {
      const isEgret = i < 4;
      const startPerched = i === 1 || i === 5;
      const perch = this.perchPoints[(i * 3) % Math.max(1, this.perchPoints.length)] ?? { x: 2400, y: 3720 };
      const angle = (i * 0.72) % (Math.PI * 2);
      const speed = isEgret ? 66 + Math.random() * 20 : 92 + Math.random() * 26;
      this.birds.push({
        species: isEgret ? 'egret' : 'swallow',
        x: startPerched ? perch.x : 600 + Math.random() * (PALACE_WORLD_WIDTH - 1200),
        y: startPerched ? perch.y : 600 + Math.random() * (PALACE_WORLD_HEIGHT - 1200),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        altitude: startPerched ? 4 : 46 + Math.random() * 58,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: isEgret ? 6.2 : 10.5,
        state: startPerched ? 'perched' : 'flying',
        stateTimer: startPerched ? 3.5 + Math.random() * 4 : 7 + Math.random() * 10,
        perchTarget: startPerched ? perch : null,
        scale: isEgret ? 1.15 : 0.78,
        tint: isEgret ? 0xfffaf0 : 0x2e414d,
      });
    }
  }

  private spawnButterflies(): void {
    const gardenAnchors = [
      { x: 1960, y: 3320 },
      { x: 2820, y: 3310 },
      { x: 2150, y: 3985 },
      { x: 2645, y: 3995 },
      { x: 3680, y: 920 },
      { x: 3840, y: 1120 },
      { x: 2980, y: 980 },
      { x: 1020, y: 1580 },
      { x: 1080, y: 940 },
      { x: 3720, y: 2940 },
    ];
    const colors = [0xf7d76e, 0xf2b5c4, 0xfdf5e6, 0x99d6c4];
    gardenAnchors.forEach((a, idx) => {
      this.butterflies.push({
        homeX: a.x,
        homeY: a.y,
        x: a.x + (Math.random() - 0.5) * 80,
        y: a.y + (Math.random() - 0.5) * 80,
        angle: Math.random() * Math.PI * 2,
        wingPhase: Math.random() * Math.PI * 2,
        color: colors[idx % colors.length],
        state: 'flutter',
        timer: 2.5 + Math.random() * 4,
      });
    });
  }

  private spawnCloudShadows(): void {
    for (let i = 0; i < 6; i++) {
      this.cloudShadows.push({
        x: (i * 860) % (PALACE_WORLD_WIDTH + 400) - 200,
        y: 350 + ((i * 710) % (PALACE_WORLD_HEIGHT - 600)),
        speedX: 16 + (i % 3) * 6,
        speedY: 4 + (i % 2) * 3,
        rx: 260 + (i % 3) * 85,
        ry: 130 + (i % 2) * 45,
        alpha: 0.055 + (i % 3) * 0.012,
        lobes: [
          { dx: -110, dy: -22, r: 120 },
          { dx: 0, dy: -36, r: 150 },
          { dx: 118, dy: -10, r: 115 },
          { dx: -45, dy: 28, r: 110 },
          { dx: 64, dy: 26, r: 105 },
        ],
      });
    }
  }

  private spawnPetals(): void {
    const colors = [0xfff5dc, 0xf6c6cf, 0xfde8a9, 0xdbe8c5];
    for (let i = 0; i < 22; i++) {
      this.petals.push({
        x: Math.random() * PALACE_WORLD_WIDTH,
        y: Math.random() * PALACE_WORLD_HEIGHT,
        vx: 14 + Math.random() * 14,
        vy: 9 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.2,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private emitWake(x: number, y: number, maxRadius = 15): void {
    for (const w of this.wakes) {
      if (!w.active) {
        w.x = x;
        w.y = y;
        w.radius = 2.5;
        w.maxRadius = maxRadius;
        w.alpha = 0.42;
        w.active = true;
        return;
      }
    }
  }

  public update(deltaMs: number, camView: Phaser.Geom.Rectangle): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    const isOptimized = this.settings.graphicsQuality === 'optimized';
    const reduced = this.settings.reducedMotion;

    if (!reduced) {
      this.clockSec += dt;
    }

    const cullMargin = 260;
    const viewMinX = camView.x - cullMargin;
    const viewMaxX = camView.right + cullMargin;
    const viewMinY = camView.y - cullMargin;
    const viewMaxY = camView.bottom + cullMargin;

    this.updateAndDrawWaterReflections(viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawKoiAndMoat(dt, reduced, isOptimized, viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawFlags(reduced, viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawButterflies(dt, reduced, isOptimized, viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawPetals(dt, reduced, isOptimized, viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawCloudShadows(dt, reduced, isOptimized, viewMinX, viewMaxX, viewMinY, viewMaxY);
    this.updateAndDrawBirds(dt, reduced, isOptimized, viewMinX, viewMaxX, viewMinY, viewMaxY);
  }

  private updateAndDrawWaterReflections(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.reflectionGraphics;
    g.clear();

    // Phản chiếu mái vàng Hoàng lưu ly & bóng mây dịu trên mặt Hồ Thái Dịch (2 bên Cầu Trung Đạo)
    const thaiDichPonds = PALACE_WATERS.filter((w) => w.id.startsWith('ho_thai_dich'));
    for (const pond of thaiDichPonds) {
      if (pond.x + pond.w < minX || pond.x > maxX || pond.y + pond.h < minY || pond.y > maxY) continue;
      for (let i = 0; i < 6; i++) {
        const yBand = pond.y + 38 + i * 54;
        const swayX = Math.sin(this.clockSec * 1.4 + i * 0.9) * 14;
        const shimmerAlpha = 0.08 + 0.05 * Math.sin(this.clockSec * 1.9 + i * 1.3);
        g.fillStyle(i < 3 ? 0xf6d58b : 0xd6efe8, shimmerAlpha);
        g.fillRoundedRect(pond.x + 48 + swayX, yBand, pond.w - 96, 12, 6);
      }
    }
  }

  private updateAndDrawKoiAndMoat(
    dt: number,
    reduced: boolean,
    isOptimized: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.waterFXGraphics;
    g.clear();

    // 1. Dòng chảy nhẹ trên hào nước ngoại thành
    const streakLimit = isOptimized ? Math.ceil(this.moatStreaks.length * 0.55) : this.moatStreaks.length;
    for (let i = 0; i < streakLimit; i++) {
      const s = this.moatStreaks[i];
      if (!reduced) {
        s.x += s.dirX * 14 * dt;
        s.y += s.dirY * 14 * dt;
        if (s.x > s.water.x + s.water.w - 18) s.x = s.water.x + 18;
        if (s.y > s.water.y + s.water.h - 18) s.y = s.water.y + 18;
      }
      if (s.x < minX || s.x > maxX || s.y < minY || s.y > maxY) continue;
      const a = 0.14 + 0.08 * Math.sin(this.clockSec * 1.6 + s.phase);
      g.lineStyle(2, 0xe8f6ef, a);
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.lineTo(s.x + s.dirX * s.length, s.y + s.dirY * s.length);
      g.strokePath();
    }

    // 2. Cập nhật và vẽ vệt sóng nước từ hồ (object pooled)
    for (const w of this.wakes) {
      if (!w.active) continue;
      if (!reduced) {
        w.radius += dt * 15;
        w.alpha -= dt * 0.42;
        if (w.radius >= w.maxRadius || w.alpha <= 0.02) {
          w.active = false;
          continue;
        }
      }
      if (w.x < minX || w.x > maxX || w.y < minY || w.y > maxY) continue;
      g.lineStyle(1.4, 0xecf9f4, w.alpha);
      g.strokeCircle(w.x, w.y, w.radius);
    }

    // 3. Cá Koi bơi mượt mà trong đúng ranh giới mặt hồ
    const koiCount = isOptimized ? Math.ceil(this.kois.length * 0.65) : this.kois.length;
    for (let i = 0; i < koiCount; i++) {
      const k = this.kois[i];
      if (!reduced) {
        k.turnTimer -= dt;
        if (k.turnTimer <= 0) {
          k.turnTimer = 2.4 + Math.random() * 3.8;
          k.targetAngle = k.angle + (Math.random() - 0.5) * 1.5;
        }

        // Tránh bờ hồ mượt mà (tuyệt đối không bơi ra ngoài mặt nước)
        const margin = 34;
        const left = k.pond.x + margin;
        const right = k.pond.x + k.pond.w - margin;
        const top = k.pond.y + margin;
        const bottom = k.pond.y + k.pond.h - margin;
        if (k.x < left || k.x > right || k.y < top || k.y > bottom) {
          const cx = k.pond.x + k.pond.w / 2;
          const cy = k.pond.y + k.pond.h / 2;
          k.targetAngle = Math.atan2(cy - k.y, cx - k.x);
        }

        const diff = Phaser.Math.Angle.Wrap(k.targetAngle - k.angle);
        k.angle += diff * Math.min(1, dt * 1.8);
        k.x = Phaser.Math.Clamp(k.x + Math.cos(k.angle) * k.speed * dt, k.pond.x + 18, k.pond.x + k.pond.w - 18);
        k.y = Phaser.Math.Clamp(k.y + Math.sin(k.angle) * k.speed * dt, k.pond.y + 18, k.pond.y + k.pond.h - 18);

        k.wakeTimer -= dt;
        if (k.wakeTimer <= 0) {
          k.wakeTimer = 0.85 + Math.random() * 0.9;
          if (k.x >= minX && k.x <= maxX && k.y >= minY && k.y <= maxY) {
            this.emitWake(k.x - Math.cos(k.angle) * k.size, k.y - Math.sin(k.angle) * k.size, 13);
          }
        }
      }

      if (k.x < minX || k.x > maxX || k.y < minY || k.y > maxY) continue;

      const cos = Math.cos(k.angle);
      const sin = Math.sin(k.angle);
      const tailWag = Math.sin(this.clockSec * 7.5 + k.phase) * 0.42;

      // Bóng cá nhẹ dưới đáy nước
      g.fillStyle(0x132b26, 0.28);
      g.fillCircle(k.x + 2, k.y + 4, k.size * 0.56);

      // Thân cá Koi mềm mại (3 đốt thuôn dài)
      g.fillStyle(k.bodyColor, 0.92);
      g.fillCircle(k.x + cos * k.size * 0.35, k.y + sin * k.size * 0.35, k.size * 0.46);
      g.fillCircle(k.x, k.y, k.size * 0.4);
      g.fillStyle(k.accentColor, 0.88);
      g.fillCircle(k.x + cos * k.size * 0.14, k.y + sin * k.size * 0.14, k.size * 0.25);

      // Đuôi cá vẫy uyển chuyển
      const tailAngle = k.angle + Math.PI + tailWag;
      const tx = k.x + Math.cos(tailAngle) * k.size * 0.95;
      const ty = k.y + Math.sin(tailAngle) * k.size * 0.95;
      g.lineStyle(2.4, k.bodyColor, 0.85);
      g.beginPath();
      g.moveTo(k.x - cos * k.size * 0.2, k.y - sin * k.size * 0.2);
      g.lineTo(tx, ty);
      g.strokePath();
    }
  }

  private updateAndDrawFlags(
    reduced: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.flagGraphics;
    g.clear();

    for (const f of this.flags) {
      if (f.x < minX || f.x > maxX || f.y < minY || f.y > maxY) continue;

      // Bóng cột cờ trên sân
      g.fillStyle(0x1d2b24, 0.22);
      g.fillEllipse(f.x + 12, f.y + 3, 28, 7);

      // Cột cờ sơn son thếp vàng (đứng vững cố định)
      g.lineStyle(3.2, 0x5c3626, 1);
      g.beginPath();
      g.moveTo(f.x, f.y);
      g.lineTo(f.x, f.y - f.poleHeight);
      g.strokePath();
      g.fillStyle(0xe4c18c, 1);
      g.fillCircle(f.x, f.y - f.poleHeight - 2, 3.2);

      // Lá cờ hội bay phấp phới theo làn gió có pha lệch tự nhiên
      const wave1 = reduced ? 0 : Math.sin(this.clockSec * f.waveSpeed + f.phase) * 4.5;
      const wave2 = reduced ? 0 : Math.sin(this.clockSec * f.waveSpeed * 1.15 + f.phase + 1.1) * 7.2;
      const topY = f.y - f.poleHeight + 3;

      g.fillStyle(f.colorMain, 0.94);
      g.beginPath();
      g.moveTo(f.x + 1, topY);
      g.lineTo(f.x + 16, topY + 2 + wave1 * 0.45);
      g.lineTo(f.x + 32, topY + 5 + wave2 * 0.65);
      g.lineTo(f.x + 28, topY + 17 + wave2 * 0.55);
      g.lineTo(f.x + 14, topY + 16 + wave1 * 0.4);
      g.lineTo(f.x + 1, topY + 17);
      g.closePath();
      g.fillPath();

      // Viền vàng champagne & tua cờ
      g.lineStyle(1.4, f.colorTrim, 0.92);
      g.strokePath();
    }
  }

  private updateAndDrawButterflies(
    dt: number,
    reduced: boolean,
    isOptimized: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.butterflyGraphics;
    g.clear();

    const limit = isOptimized ? Math.ceil(this.butterflies.length * 0.55) : this.butterflies.length;
    for (let i = 0; i < limit; i++) {
      const b = this.butterflies[i];
      if (!reduced) {
        b.timer -= dt;
        if (b.state === 'flutter') {
          b.wingPhase += dt * 18;
          b.angle += Math.sin(this.clockSec * 2.2 + i) * dt * 2.1;
          // Kéo nhẹ về quanh vườn hoa/hồ sen
          const distHome = Math.hypot(b.homeX - b.x, b.homeY - b.y);
          if (distHome > 130) {
            const toHome = Math.atan2(b.homeY - b.y, b.homeX - b.x);
            b.angle += Phaser.Math.Angle.Wrap(toHome - b.angle) * dt * 2.4;
          }
          b.x += Math.cos(b.angle) * 28 * dt;
          b.y += Math.sin(b.angle) * 22 * dt;
          if (b.timer <= 0) {
            b.state = 'landed';
            b.timer = 1.6 + Math.random() * 2.4;
          }
        } else {
          b.wingPhase += dt * 2.8;
          if (b.timer <= 0) {
            b.state = 'flutter';
            b.timer = 3 + Math.random() * 4;
            b.angle = Math.random() * Math.PI * 2;
          }
        }
      }

      if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;

      const flap = b.state === 'landed' ? 0.45 + 0.25 * Math.sin(b.wingPhase) : 0.25 + 0.75 * Math.abs(Math.sin(b.wingPhase));
      const wingW = 5.2 * flap;
      g.fillStyle(b.color, 0.92);
      g.fillEllipse(b.x - wingW * 0.7, b.y - 1.5, wingW * 1.4, 4.2);
      g.fillEllipse(b.x + wingW * 0.7, b.y - 1.5, wingW * 1.4, 4.2);
      g.fillStyle(0x2c2520, 0.85);
      g.fillCircle(b.x, b.y, 1.3);
    }
  }

  private updateAndDrawPetals(
    dt: number,
    reduced: boolean,
    isOptimized: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.petalGraphics;
    g.clear();
    if (reduced) return;

    const count = isOptimized ? Math.ceil(this.petals.length * 0.5) : this.petals.length;
    for (let i = 0; i < count; i++) {
      const p = this.petals[i];
      p.x += (p.vx + Math.sin(this.clockSec * 1.1 + p.phase) * 10) * dt;
      p.y += (p.vy + Math.cos(this.clockSec * 1.4 + p.phase) * 5) * dt;
      p.rot += p.vRot * dt;

      if (p.x > PALACE_WORLD_WIDTH + 20) p.x = -20;
      if (p.y > PALACE_WORLD_HEIGHT + 20) p.y = -20;

      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      g.fillStyle(p.color, 0.78);
      g.fillEllipse(p.x, p.y, p.size * 1.8, p.size);
    }
  }

  private updateAndDrawCloudShadows(
    dt: number,
    reduced: boolean,
    isOptimized: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const g = this.cloudShadowGraphics;
    g.clear();

    const count = isOptimized ? 3 : this.cloudShadows.length;
    for (let i = 0; i < count; i++) {
      const c = this.cloudShadows[i];
      if (!reduced) {
        c.x += c.speedX * dt;
        c.y += c.speedY * dt;
        if (c.x - c.rx > PALACE_WORLD_WIDTH + 260) {
          c.x = -c.rx - 220;
        }
        if (c.y - c.ry > PALACE_WORLD_HEIGHT + 200) {
          c.y = -c.ry - 160;
        }
      }

      if (c.x + c.rx < minX || c.x - c.rx > maxX || c.y + c.ry < minY || c.y - c.ry > maxY) continue;
      g.fillStyle(0x162b26, c.alpha);
      for (const lobe of c.lobes) {
        g.fillEllipse(c.x + lobe.dx, c.y + lobe.dy, lobe.r * 2.1, lobe.r * 1.25);
      }
    }
  }

  private updateAndDrawBirds(
    dt: number,
    reduced: boolean,
    isOptimized: boolean,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void {
    const sg = this.birdShadowGraphics;
    const bg = this.birdGraphics;
    sg.clear();
    bg.clear();

    const count = isOptimized ? Math.ceil(this.birds.length * 0.6) : this.birds.length;
    for (let i = 0; i < count; i++) {
      const b = this.birds[i];
      if (!reduced) {
        b.stateTimer -= dt;
        if (b.state === 'flying') {
          b.wingPhase += dt * b.wingSpeed;
          // Lượn nhẹ tự nhiên trên bầu trời Hoàng cung
          const sway = Math.sin(this.clockSec * 0.7 + i * 1.7) * 0.22;
          const speed = Math.hypot(b.vx, b.vy);
          const heading = Math.atan2(b.vy, b.vx) + sway * dt;
          b.vx = Math.cos(heading) * speed;
          b.vy = Math.sin(heading) * speed;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.altitude = Phaser.Math.Linear(b.altitude, 52 + Math.sin(this.clockSec * 0.9 + i) * 20, dt * 1.5);

          // Vòng qua biên thế giới mềm mại
          if (b.x < -140) b.x = PALACE_WORLD_WIDTH + 120;
          if (b.x > PALACE_WORLD_WIDTH + 140) b.x = -120;
          if (b.y < -140) b.y = PALACE_WORLD_HEIGHT + 120;
          if (b.y > PALACE_WORLD_HEIGHT + 140) b.y = -120;

          if (b.stateTimer <= 0 && this.perchPoints.length > 0) {
            b.perchTarget = this.perchPoints[Math.floor(Math.random() * this.perchPoints.length)];
            b.state = 'descending';
            b.stateTimer = 8;
          }
        } else if (b.state === 'descending' && b.perchTarget) {
          b.wingPhase += dt * b.wingSpeed * 1.15;
          const dx = b.perchTarget.x - b.x;
          const dy = b.perchTarget.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 14 || b.stateTimer <= 0) {
            b.x = b.perchTarget.x;
            b.y = b.perchTarget.y;
            b.altitude = 4;
            b.state = 'perched';
            b.stateTimer = 3.5 + Math.random() * 4.5;
          } else {
            const step = Math.min(dist, 84 * dt);
            b.vx = (dx / dist) * 84;
            b.vy = (dy / dist) * 84;
            b.x += (dx / dist) * step;
            b.y += (dy / dist) * step;
            b.altitude = Phaser.Math.Linear(b.altitude, 6, dt * 2.4);
          }
        } else {
          // Đậu nghỉ trên mái ngói hoặc tán cây, thỉnh thoảng nghiêng đầu rồi cất cánh
          if (b.stateTimer <= 0) {
            const takeOffAngle = Math.random() * Math.PI * 2;
            const speed = b.species === 'egret' ? 70 : 96;
            b.vx = Math.cos(takeOffAngle) * speed;
            b.vy = Math.sin(takeOffAngle) * speed;
            b.state = 'flying';
            b.stateTimer = 9 + Math.random() * 10;
            b.perchTarget = null;
          }
        }
      }

      if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;

      const s = b.scale;
      // Bóng chim trên mặt đất lệch theo độ cao bay
      sg.fillStyle(0x13221d, b.state === 'perched' ? 0.24 : 0.14);
      sg.fillEllipse(b.x + b.altitude * 0.55, b.y + b.altitude * 0.65, 14 * s, 6 * s);

      const drawY = b.y - b.altitude * 0.45;
      if (b.state === 'perched') {
        bg.fillStyle(b.tint, 0.96);
        bg.fillEllipse(b.x, drawY, 8 * s, 5.5 * s);
        bg.fillCircle(b.x + 3.5 * s, drawY - 2.5 * s, 2.8 * s);
        bg.fillStyle(0xd99b38, 0.95);
        bg.fillCircle(b.x + 6 * s, drawY - 2.5 * s, 1.3 * s);
      } else {
        const heading = Math.atan2(b.vy, b.vx);
        const flap = Math.sin(b.wingPhase) * 7.5 * s;
        const wingSpan = (b.species === 'egret' ? 14 : 10) * s;
        const perpX = -Math.sin(heading);
        const perpY = Math.cos(heading);
        const fwdX = Math.cos(heading);
        const fwdY = Math.sin(heading);

        // Đôi cánh vỗ nhịp mềm mại
        bg.lineStyle(b.species === 'egret' ? 2.8 * s : 2.1 * s, b.tint, 0.94);
        bg.beginPath();
        bg.moveTo(b.x + perpX * wingSpan, drawY + perpY * wingSpan - flap);
        bg.lineTo(b.x + fwdX * 3 * s, drawY + fwdY * 3 * s);
        bg.lineTo(b.x - perpX * wingSpan, drawY - perpY * wingSpan - flap);
        bg.strokePath();

        // Thân chim thanh mảnh
        bg.fillStyle(b.tint, 0.95);
        bg.fillCircle(b.x, drawY, 2.4 * s);
      }
    }
  }

  public getStats(): LivingWorldStats {
    return {
      active: true,
      quality: this.settings.graphicsQuality,
      reducedMotion: this.settings.reducedMotion,
      koiCount: this.kois.length,
      birdCount: this.birds.length,
      perchedBirds: this.birds.filter((b) => b.state === 'perched').length,
      butterflyCount: this.butterflies.length,
      cloudShadowCount: this.cloudShadows.length,
      flagCount: this.flags.length,
      petalCount: this.petals.length,
    };
  }

  public destroy(): void {
    this.reflectionGraphics.destroy();
    this.waterFXGraphics.destroy();
    this.flagGraphics.destroy();
    this.butterflyGraphics.destroy();
    this.petalGraphics.destroy();
    this.cloudShadowGraphics.destroy();
    this.birdShadowGraphics.destroy();
    this.birdGraphics.destroy();
  }
}
