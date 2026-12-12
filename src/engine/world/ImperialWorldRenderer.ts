import Phaser from 'phaser';
import {
  NGO_MON_ROYAL_GATE,
  PALACE_BUILDINGS,
  PALACE_PROPS,
  PALACE_ROADS,
  PALACE_TREES,
  PALACE_WATERS,
  PALACE_WORLD_HEIGHT,
  PALACE_WORLD_WIDTH,
  type PalaceBuildingDef,
  type PalacePropDef,
  type PalaceTreeDef,
} from './ImperialPalaceData';

export interface RenderedOcclusionRegion {
  target: Phaser.GameObjects.Image | Phaser.GameObjects.Container;
  fadeBounds: Phaser.Geom.Rectangle;
  minAlpha: number;
}

export interface ImperialWorldRenderResult {
  occlusionRegions: RenderedOcclusionRegion[];
  swayingCanopies: Array<{ obj: Phaser.GameObjects.Container; baseRot: number; phase: number }>;
  waterRipples: Array<{ obj: Phaser.GameObjects.Ellipse; phase: number; baseAlpha: number }>;
  lotusClusters: Array<{ obj: Phaser.GameObjects.Container; baseY: number; phase: number }>;
  royalGateGuideContainer: Phaser.GameObjects.Container;
  royalGateGuideArrow: Phaser.GameObjects.Container;
}

/**
 * ImperialWorldRenderer — Trình dựng thế giới Hoàng cung Huế phong cách Hand-Painted 2D Living World RPG.
 *
 * Khác hoàn toàn phong cách "ảnh dán lên mặt phẳng":
 * - Tự sinh các bề mặt vẽ tay có chiều sâu (cỏ nắng sớm, gạch Bát Tràng, đá thanh, mặt hồ sen, tường thành rêu phong).
 * - Tách mỗi công trình thành nhiều lớp độ sâu: Shadow → Foundation/Steps → Walls/Columns → Roof → Foreground Occlusion.
 * - Tách mỗi cây xanh thành: Bóng đổ + Gốc cây (Y-sort tại gốc) và Tán lá đung đưa (che khuất tự nhiên khi nhân vật đi phía sau).
 * - Nền điện Cần Chánh và Thái Miếu được thể hiện chuẩn khảo cổ là nền móng đá thanh + hàng chân tảng cột, không vẽ giả như điện còn nguyên vẹn.
 */
export class ImperialWorldRenderer {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public build(): ImperialWorldRenderResult {
    this.ensurePainterlyTextures();

    const occlusionRegions: RenderedOcclusionRegion[] = [];
    const swayingCanopies: ImperialWorldRenderResult['swayingCanopies'] = [];
    const waterRipples: ImperialWorldRenderResult['waterRipples'] = [];
    const lotusClusters: ImperialWorldRenderResult['lotusClusters'] = [];

    // 1. GROUND & TERRAIN LAYER (Nền cỏ vườn Hoàng cung phủ ánh sáng sớm ấm dịu)
    this.scene.add
      .tileSprite(
        PALACE_WORLD_WIDTH / 2,
        PALACE_WORLD_HEIGHT / 2,
        PALACE_WORLD_WIDTH,
        PALACE_WORLD_HEIGHT,
        'tex_imperial_grass'
      )
      .setDepth(5);

    // 2. WATER LAYER (Hào ngoại thành, Hồ Thái Dịch, Hậu hồ, Hồ Vườn Cơ Hạ)
    this.renderWaters(waterRipples, lotusClusters);

    // 3. ROAD & COURTYARD LAYER (Đường số 1–10, Sân Đại Triều Nghi, Cầu Trung Đạo, Lối vào Ngọ Môn)
    this.renderRoadsAndCourtyards();

    // 4. CITADEL PERIMETER WALLS & ENCLOSURE WALLS (Tường thành Hoàng thành + Tường khu Thế Miếu & Thái Miếu)
    this.renderCitadelWalls();

    // 5. ARCHITECTURE LAYER (Tách Shadow / Foundation / Walls / Roof / Foreground Occlusion)
    for (const b of PALACE_BUILDINGS) {
      if (b.id === 'bld_ngo_mon') {
        const ngoMonOcc = this.renderNgoMonComplex(b);
        occlusionRegions.push(ngoMonOcc);
      } else {
        const occ = this.renderPalaceBuilding(b);
        if (occ) occlusionRegions.push(occ);
      }
    }

    // 6. BRIDGE RAILINGS (Lan can Cầu Trung Đạo Y-sort hai bên lòng cầu)
    this.renderCauTrungDaoRailings();

    // 7. PROPS & HERITAGE ARTIFACTS (Bia đá, Cửu Đỉnh, Bình phong, Bonsai, Đèn đá, Ghế nghỉ)
    for (const p of PALACE_PROPS) {
      this.renderProp(p);
    }

    // 8. VEGETATION LAYER (Tách bóng + thân ở chân và tán lá đung đưa Y-sort che khuất)
    for (const t of PALACE_TREES) {
      const canopy = this.renderTree(t);
      swayingCanopies.push(canopy);
    }

    // 9. NGỌ MÔN ROYAL GATE GUIDE ARROW (Ẩn mặc định; bật ngay sau khi học sinh đóng thông báo "Đã hiểu")
    const { container: royalGateGuideContainer, arrow: royalGateGuideArrow } = this.createRoyalGateGuide();

    return {
      occlusionRegions,
      swayingCanopies,
      waterRipples,
      lotusClusters,
      royalGateGuideContainer,
      royalGateGuideArrow,
    };
  }

  /**
   * Tạo các bộ texture vẽ tay giàu sắc thái (brushstroke painterly) trên Canvas 2D một lần duy nhất.
   */
  private ensurePainterlyTextures(): void {
    // 1. Cỏ vườn ngự uyển Huế (xanh rêu ấm pha nắng sớm, không lặp ô thô)
    if (!this.scene.textures.exists('tex_imperial_grass')) {
      const c = this.scene.textures.createCanvas('tex_imperial_grass', 256, 256)!;
      const ctx = c.getContext();
      ctx.fillStyle = '#5c7c4f';
      ctx.fillRect(0, 0, 256, 256);

      // Các vệt cọ mềm tạo độ sâu thảm cỏ tự nhiên
      const shades = ['#688a56', '#537247', '#75965e', '#4c6941', '#819f64'];
      for (let i = 0; i < 420; i++) {
        const rx = (i * 73) % 256;
        const ry = (i * 137) % 256;
        const rw = 10 + (i % 18);
        const rh = 4 + (i % 8);
        ctx.fillStyle = shades[i % shades.length];
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rw, rh, (i % 5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lốm đốm lá khô & nắng sớm nhẹ
      ctx.globalAlpha = 0.32;
      for (let i = 0; i < 85; i++) {
        const x = (i * 97 + 13) % 256;
        const y = (i * 53 + 29) % 256;
        ctx.fillStyle = i % 3 === 0 ? '#a8be7a' : '#3d5836';
        ctx.fillRect(x, y, 2, 5);
      }
      ctx.globalAlpha = 1;
      c.refresh();
    }

    // 2. Đường đá thanh Huế (Đường số 1–10 & trục Dũng Đạo)
    if (!this.scene.textures.exists('tex_hue_bluestone')) {
      const c = this.scene.textures.createCanvas('tex_hue_bluestone', 128, 128)!;
      const ctx = c.getContext();
      ctx.fillStyle = '#b9b2a1';
      ctx.fillRect(0, 0, 128, 128);
      const stones = ['#c6bfb0', '#b2aa99', '#bdb6a6', '#a9a190', '#cdc6b7'];
      const rows = 4;
      const rh = 32;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 22;
        for (let col = -1; col < 4; col++) {
          const sx = col * 42 + offset;
          const sy = r * rh;
          ctx.fillStyle = stones[(r * 3 + col + 8) % stones.length];
          ctx.fillRect(sx + 1.5, sy + 1.5, 39, rh - 3);
          ctx.strokeStyle = 'rgba(84, 78, 66, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx + 1.5, sy + 1.5, 39, rh - 3);
        }
      }
      // Chút rêu xanh mờ ở khe đá
      ctx.fillStyle = 'rgba(88, 114, 74, 0.18)';
      ctx.fillRect(0, 31, 128, 2);
      ctx.fillRect(0, 95, 128, 2);
      c.refresh();
    }

    // 3. Sân gạch Bát Tràng ấm áp (Quảng trường Ngọ Môn, sân các miếu & cung)
    if (!this.scene.textures.exists('tex_hue_battrang')) {
      const c = this.scene.textures.createCanvas('tex_hue_battrang', 128, 128)!;
      const ctx = c.getContext();
      ctx.fillStyle = '#c49d79';
      ctx.fillRect(0, 0, 128, 128);
      const tones = ['#cb9f7b', '#bf926d', '#cfa884', '#b68966', '#c59974'];
      const size = 32;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = tones[(x * 5 + y * 3) % tones.length];
          ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
          ctx.strokeStyle = 'rgba(104, 74, 52, 0.28)';
          ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
        }
      }
      c.refresh();
    }

    // 4. Sân lát đá sáng (Sân Đại Triều Nghi & Điện Kiến Trung)
    if (!this.scene.textures.exists('tex_hue_courtyard')) {
      const c = this.scene.textures.createCanvas('tex_hue_courtyard', 128, 128)!;
      const ctx = c.getContext();
      ctx.fillStyle = '#d4cab6';
      ctx.fillRect(0, 0, 128, 128);
      const tones = ['#ddd4c2', '#cec4b0', '#d8cfbd', '#c7bda8'];
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = tones[(x + y * 2) % tones.length];
          ctx.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29);
          ctx.strokeStyle = 'rgba(110, 100, 84, 0.25)';
          ctx.strokeRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29);
        }
      }
      c.refresh();
    }

    // 5. Mặt nước hồ ngọc bích sâu dịu (Hồ Thái Dịch, Hậu hồ, Hào thành — tuyệt đối không xoáy lặp!)
    if (!this.scene.textures.exists('tex_hue_water')) {
      const c = this.scene.textures.createCanvas('tex_hue_water', 256, 256)!;
      const ctx = c.getContext();
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#366f6d');
      grad.addColorStop(0.5, '#3e7d79');
      grad.addColorStop(1, '#346a68');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 90; i++) {
        const wx = (i * 67) % 256;
        const wy = (i * 41) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 198, 190, 0.14)' : 'rgba(26, 58, 56, 0.16)';
        ctx.fillRect(wx, wy, 24 + (i % 20), 3);
      }
      c.refresh();
    }
  }

  private renderWaters(
    waterRipples: ImperialWorldRenderResult['waterRipples'],
    lotusClusters: ImperialWorldRenderResult['lotusClusters']
  ): void {
    for (const w of PALACE_WATERS) {
      // Kè đá thanh bao quanh bờ hồ
      const bank = this.scene.add.graphics().setDepth(14);
      bank.fillStyle(0x7c7465, 1);
      bank.fillRoundedRect(w.x - 10, w.y - 10, w.w + 20, w.h + 20, 6);
      bank.lineStyle(3, 0xbab09d, 0.9);
      bank.strokeRoundedRect(w.x - 8, w.y - 8, w.w + 16, w.h + 16, 5);

      // Lòng nước
      this.scene.add.tileSprite(w.x + w.w / 2, w.y + w.h / 2, w.w, w.h, 'tex_hue_water').setDepth(16);

      // Bóng sâu dọc mép kè phía Bắc (ánh sáng chiếu từ Nam-Đông)
      const innerShadow = this.scene.add.graphics().setDepth(17);
      innerShadow.fillStyle(0x183836, 0.36);
      innerShadow.fillRect(w.x, w.y, w.w, 16);
      innerShadow.fillRect(w.x, w.y, 12, w.h);

      // Gợn sóng sáng nhẹ động theo thời gian
      const rippleCount = Math.min(8, Math.max(3, Math.floor((w.w * w.h) / 48000)));
      for (let i = 0; i < rippleCount; i++) {
        const rx = w.x + 48 + ((i * 157 + w.x) % Math.max(40, w.w - 96));
        const ry = w.y + 34 + ((i * 89 + w.y) % Math.max(30, w.h - 68));
        const rip = this.scene.add.ellipse(rx, ry, 34 + (i % 3) * 10, 6, 0xddf4f0, 0.18).setDepth(18);
        waterRipples.push({ obj: rip, phase: i * 1.1, baseAlpha: 0.18 });
      }

      // Cụm lá sen & hoa sen Huế trên Hồ Thái Dịch, Hậu hồ & Vườn Cơ Hạ
      if (w.hasLotus && w.w < 1600) {
        const padCount = Math.min(10, Math.max(4, Math.floor((w.w * w.h) / 28000)));
        for (let i = 0; i < padCount; i++) {
          const lx = w.x + 54 + ((i * 193 + 37) % Math.max(40, w.w - 108));
          const ly = w.y + 44 + ((i * 113 + 23) % Math.max(36, w.h - 88));
          const cluster = this.scene.add.container(lx, ly).setDepth(19);
          const g = this.scene.add.graphics();
          // Lá sen xanh đậm có khía tự nhiên
          g.fillStyle(0x28563c, 0.55);
          g.fillEllipse(2, 4, 34, 20);
          g.fillStyle(0x3f7b52, 0.92);
          g.fillEllipse(0, 0, 32, 19);
          g.fillStyle(0x569666, 0.88);
          g.fillEllipse(18, 7, 22, 13);
          g.fillEllipse(-14, 9, 18, 11);
          if (i % 2 === 0) {
            // Búp sen hồng Huế
            g.fillStyle(0xe88ca3, 0.96);
            g.fillEllipse(4, -5, 11, 13);
            g.fillStyle(0xf9cdd7, 0.95);
            g.fillEllipse(4, -7, 6, 8);
          }
          cluster.add(g);
          lotusClusters.push({ obj: cluster, baseY: ly, phase: i * 0.85 });
        }
      }
    }
  }

  private renderRoadsAndCourtyards(): void {
    const borderG = this.scene.add.graphics().setDepth(21);

    for (const r of PALACE_ROADS) {
      const tex =
        r.style === 'battrang'
          ? 'tex_hue_battrang'
          : r.style === 'courtyard'
            ? 'tex_hue_courtyard'
            : 'tex_hue_bluestone';

      // Viền bó vỉa đá mềm giúp đường ăn khớp tự nhiên vào nền cỏ
      borderG.fillStyle(0x7d7564, 0.82);
      borderG.fillRoundedRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10, 4);

      const depth = r.style === 'bridge' ? 28 : r.style === 'courtyard' ? 24 : 22;
      this.scene.add.tileSprite(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, tex).setDepth(depth);

      // Dải đá trung tâm nhấn trục Dũng Đạo cho Cầu Trung Đạo & Sân Đại Triều Nghi
      if (r.id === 'bridge_trung_dao' || r.id === 'plaza_dai_trieu' || r.id === 'road_approach') {
        const stripe = this.scene.add.graphics().setDepth(depth + 1);
        stripe.fillStyle(0xe2d8c5, 0.42);
        stripe.fillRect(2340, r.y, 120, r.h);
        stripe.lineStyle(2, 0x9b8f7a, 0.55);
        stripe.strokeRect(2340, r.y, 120, r.h);
      }

      // Biển chỉ dẫn nhẹ trên mặt đường cho Đường số 1–10 (giúp học sinh định hướng theo Sơ đồ tham quan)
      if (r.labelX !== undefined && r.labelY !== undefined) {
        this.scene.add
          .text(r.labelX, r.labelY, r.label, {
            fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#f7efd8',
            backgroundColor: 'rgba(32, 62, 52, 0.72)',
            padding: { x: 10, y: 4 },
          })
          .setOrigin(0.5)
          .setDepth(32);
      }
    }
  }

  private renderCitadelWalls(): void {
    const drawWallSegment = (x: number, y: number, w: number, h: number, depthY: number, isOuter = true) => {
      const g = this.scene.add.graphics().setDepth(1000 + depthY);
      // Bóng đổ hướng Tây Bắc nhẹ
      g.fillStyle(0x1f2b22, 0.28);
      g.fillRect(x - 10, y + 8, w + 16, h + 10);

      // Thân tường gạch cổ Hoàng thành rêu phong
      g.fillStyle(isOuter ? 0x8f7964 : 0xa38569, 1);
      g.fillRect(x, y, w, h);

      // Lớp mặt tường trên (đỉnh tường thành)
      g.fillStyle(isOuter ? 0xb49f88 : 0xc3a88a, 1);
      g.fillRect(x + 4, y + 4, Math.max(4, w - 8), Math.max(4, h * 0.42));

      // Mái ngói bờ tường / lan can gạch son nhẹ
      g.lineStyle(2, 0x5c4a3c, 0.72);
      g.strokeRect(x, y, w, h);

      if (isOuter && w > 200) {
        // Nhịp lỗ châu mai / trụ thành tinh tế dọc tường ngang
        g.fillStyle(0x6d5a49, 0.45);
        for (let cx = x + 32; cx < x + w - 24; cx += 64) {
          g.fillRect(cx, y + 6, 22, 10);
        }
      }
    };

    // Tường thành 4 mặt chính của Hoàng thành Huế
    drawWallSegment(240, 230, 2070, 95, 325, true);
    drawWallSegment(2490, 230, 2070, 95, 325, true);
    drawWallSegment(235, 325, 95, 1895, 2220, true);
    drawWallSegment(235, 2335, 95, 1595, 3920, true);
    drawWallSegment(4470, 325, 95, 1895, 2220, true);
    drawWallSegment(4470, 2335, 95, 1595, 3920, true);
    drawWallSegment(235, 3715, 1787, 205, 3920, true);
    drawWallSegment(2778, 3715, 1787, 205, 3920, true);

    // Tường bao khu Thế Miếu (Tây Nam) & Thái Miếu (Đông Nam)
    drawWallSegment(615, 2530, 745, 26, 2556, false);
    drawWallSegment(615, 2530, 26, 940, 3470, false);
    drawWallSegment(615, 3445, 305, 26, 3471, false);
    drawWallSegment(1060, 3445, 300, 26, 3471, false);
    drawWallSegment(1334, 2530, 26, 410, 2940, false);
    drawWallSegment(1334, 3050, 26, 420, 3470, false);

    drawWallSegment(3440, 2530, 745, 26, 2556, false);
    drawWallSegment(4160, 2530, 26, 940, 3470, false);
    drawWallSegment(3440, 3445, 300, 26, 3471, false);
    drawWallSegment(3880, 3445, 305, 26, 3471, false);
    drawWallSegment(3440, 2530, 26, 410, 2940, false);
    drawWallSegment(3440, 3050, 26, 420, 3470, false);
  }

  /**
   * Dựng Ngọ Môn & Lầu Ngũ Phụng dạng tổ hợp nhiều lớp thực thụ:
   * - Nền đài chữ U bằng đá thanh & gạch vồ với 5 lối đi tách biệt rõ ràng.
   * - Cửa chính giữa sơn vàng son (đóng dây ngăn lễ nghi + biển "Lối dành cho Vua").
   * - Hai cửa bên & hai cửa vòm ngoài mở thông thoáng có ánh sáng dẫn lối tham quan.
   * - Lầu Ngũ Phụng (mái giữa hoàng lưu ly vàng, mái bên thanh lưu ly xanh lục) đặt ở lớp tiền cảnh
   *   để nhân vật đi XUYÊN DƯỚI cổng được mái che tự nhiên và mờ nhẹ mượt mà!
   */
  private renderNgoMonComplex(b: PalaceBuildingDef): RenderedOcclusionRegion {
    const baseDepth = 1000 + b.y + b.h;
    const baseG = this.scene.add.graphics().setDepth(baseDepth - 2);

    // Các trụ đài đá thanh & gạch vồ xen giữa 5 lối đi (khớp 100% compound collider — đổ bóng từng trụ, không che lòng lối đi!)
    const piers = [
      { x: 1960, w: 62, brick: true },
      { x: 2106, w: 68, brick: true },
      { x: 2294, w: 54, brick: false },
      { x: 2452, w: 54, brick: false },
      { x: 2626, w: 68, brick: true },
      { x: 2778, w: 62, brick: true },
    ];

    for (const p of piers) {
      // Bóng đổ mềm ngay sát chân từng trụ thành
      baseG.fillStyle(0x1e2923, 0.24);
      baseG.fillRect(p.x - 6, b.y + 32, p.w + 14, b.h - 22);

      baseG.fillStyle(p.brick ? 0x9b775c : 0xb2b3ae, 1);
      baseG.fillRect(p.x, b.y + 25, p.w, b.h - 25);
      baseG.fillStyle(p.brick ? 0xb89376 : 0xcccac3, 1);
      baseG.fillRect(p.x + 4, b.y + 29, p.w - 8, 22);
      baseG.lineStyle(1.8, 0x5c4a3a, 0.8);
      baseG.strokeRect(p.x, b.y + 25, p.w, b.h - 25);
    }

    // Cửa chính giữa (Dành riêng cho Vua — sơn vàng rực rỡ & rào dây bảo tồn màu vàng ngọc)
    baseG.fillStyle(0xc89a32, 0.96);
    baseG.fillRect(2352, b.y + 150, 96, 62);
    baseG.lineStyle(3, 0x6f4b16, 1);
    baseG.strokeRect(2352, b.y + 150, 96, 62);
    // Đường chia 2 cánh cửa Hoàng đế
    baseG.lineBetween(2400, b.y + 150, 2400, b.y + 212);
    // Dây chắn tham quan phía trước cửa chính (khớp trực quan với blocker!)
    baseG.lineStyle(3.5, 0xd4a243, 0.95);
    baseG.lineBetween(2348, b.y + 226, 2452, b.y + 226);
    baseG.fillStyle(0x284d41, 1);
    baseG.fillCircle(2348, b.y + 226, 6);
    baseG.fillCircle(2452, b.y + 226, 6);

    // Ký hiệu lối tham quan thanh lịch trên nền đá hai cửa bên (x: 2234 và x: 2566)
    const groundSignG = this.scene.add.graphics().setDepth(35);
    for (const side of NGO_MON_ROYAL_GATE.sideVisitorPassages) {
      groundSignG.fillStyle(0x245546, 0.84);
      groundSignG.fillRoundedRect(side.x - 42, b.y + 206, 84, 22, 6);
      groundSignG.lineStyle(1.4, 0xe4c18c, 0.9);
      groundSignG.strokeRoundedRect(side.x - 42, b.y + 206, 84, 22, 6);
      this.scene.add
        .text(side.x, b.y + 217, '▲ Lối đi', {
          fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
          fontSize: '11.5px',
          fontStyle: 'bold',
          color: '#FFF4DE',
        })
        .setOrigin(0.5)
        .setDepth(36);
    }

    // LẦU NGŨ PHỤNG (Lớp mái tiền cảnh che khuất mượt mà khi nhân vật đi qua cổng bên)
    const roofContainer = this.scene.add.container(2400, b.y + 92).setDepth(5200);
    const rg = this.scene.add.graphics();

    // Hàng cột gỗ son nâng Lầu Ngũ Phụng
    rg.fillStyle(0x7e231e, 0.92);
    for (let cx = -390; cx <= 390; cx += 65) {
      rg.fillRect(cx - 4, -22, 8, 56);
    }
    // Lan can vàng tầng 2
    rg.fillStyle(0xc5933b, 0.95);
    rg.fillRect(-410, -28, 820, 12);

    // Hai cánh mái bên lợp ngói THANH LƯU LY (xanh ngọc lục bảo)
    this.drawTieredRoofShape(rg, -315, -36, 210, 62, 0x2c6e58, 0x1e4e3e, 0xe4c18c);
    this.drawTieredRoofShape(rg, 315, -36, 210, 62, 0x2c6e58, 0x1e4e3e, 0xe4c18c);
    this.drawTieredRoofShape(rg, -165, -48, 175, 58, 0x337b63, 0x225544, 0xe4c18c);
    this.drawTieredRoofShape(rg, 165, -48, 175, 58, 0x337b63, 0x225544, 0xe4c18c);

    // Mái trung tâm 2 tầng lợp ngói HOÀNG LƯU LY (vàng hoàng gia)
    this.drawTieredRoofShape(rg, 0, -40, 290, 68, 0xd89e2e, 0xa87119, 0xffe4a0);
    this.drawTieredRoofShape(rg, 0, -78, 225, 54, 0xe5ae3a, 0xb2791c, 0xfff0be);

    // Biển tên công trình tinh tế trên mái
    const badge = this.scene.add
      .text(0, -118, 'NGỌ MÔN — LẦU NGŨ PHỤNG (1833)', {
        fontFamily: '"Lora", Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#FFF5DF',
        backgroundColor: 'rgba(26, 54, 45, 0.85)',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5);

    roofContainer.add([rg, badge]);

    return {
      target: roofContainer,
      fadeBounds: new Phaser.Geom.Rectangle(b.x + 20, b.y - 10, b.w - 40, b.h + 30),
      minAlpha: 0.42,
    };
  }

  /**
   * Dựng các công trình kiến trúc khác (Điện Thái Hòa, Nền điện Cần Chánh, Điện Kiến Trung,
   * Thế Miếu, Hưng Miếu, Cung Diên Thọ, Cung Trường Sanh, Duyệt Thị Đường, Phủ Nội Vụ, Vườn Cơ Hạ, 3 Cổng còn lại).
   */
  private renderPalaceBuilding(b: PalaceBuildingDef): RenderedOcclusionRegion | null {
    const cx = b.x + b.w / 2;
    const footY = b.y + b.h;
    const baseDepth = 1000 + footY;

    // 1. Trường hợp NỀN MÓNG DI TÍCH KHẢO CỔ (Nền điện Cần Chánh & Thái Miếu)
    if (b.roofStyle === 'foundation_stone') {
      const g = this.scene.add.graphics().setDepth(baseDepth - 5);
      // Bóng mềm nền đài
      g.fillStyle(0x1f2b22, 0.24);
      g.fillRoundedRect(b.x - 8, b.y + 8, b.w + 16, b.h + 10, 6);

      // Nền đá thanh hai cấp (không có mái giả!)
      g.fillStyle(0x9b9587, 1);
      g.fillRoundedRect(b.x, b.y, b.w, b.h, 4);
      g.fillStyle(0xb9b1a1, 1);
      g.fillRoundedRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28, 3);

      // Lát gạch cổ phong hóa và hàng chân tảng đá kê cột
      g.lineStyle(1.5, 0x766e60, 0.65);
      g.strokeRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28);

      const cols = Math.max(4, Math.floor((b.w - 70) / 62));
      const rows = Math.max(2, Math.floor((b.h - 60) / 58));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = b.x + 48 + c * ((b.w - 96) / Math.max(1, cols - 1));
          const py = b.y + 44 + r * ((b.h - 88) / Math.max(1, rows - 1));
          // Chân tảng đá hình vuông + vòng tròn lõi cột xưa
          g.fillStyle(0x847d6f, 0.95);
          g.fillRect(px - 10, py - 10, 20, 20);
          g.fillStyle(0xd2cab9, 0.9);
          g.fillCircle(px, py, 6);
        }
      }

      // Bậc tam cấp ở mặt Nam
      g.fillStyle(0xcac2b2, 1);
      g.fillRect(cx - 48, footY - 12, 96, 20);
      g.lineStyle(1.5, 0x746d60, 0.8);
      g.lineBetween(cx - 48, footY - 4, cx + 48, footY - 4);
      g.lineBetween(cx - 48, footY + 3, cx + 48, footY + 3);

      // Nhãn phân biệt rõ NỀN MÓNG DI TÍCH
      this.scene.add
        .text(cx, b.y - 12, `${b.shortName} (Nền móng di tích)`, {
          fontFamily: '"Lora", Georgia, serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#FFF4DE',
          backgroundColor: 'rgba(72, 62, 48, 0.86)',
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(baseDepth + 40);

      return null;
    }

    // 2. CÔNG TRÌNH KIẾN TRÚC HIỆN HỮU / PHỤC DỰNG (Tách Shadow + Foundation + Wall + Multi-tier Roof)
    const bodyG = this.scene.add.graphics().setDepth(baseDepth);

    // Bóng đổ hướng Tây Bắc nhất quán
    bodyG.fillStyle(0x1b2620, 0.3);
    bodyG.fillRoundedRect(b.x - 14, b.y + 12, b.w + 26, b.h + 14, 8);

    // Nền đài đá thanh & bậc thềm mặt Nam
    bodyG.fillStyle(0xbeb6a5, 1);
    bodyG.fillRoundedRect(b.x, b.y + b.h * 0.28, b.w, b.h * 0.72, 4);
    bodyG.lineStyle(2, 0x786f60, 0.8);
    bodyG.strokeRoundedRect(b.x, b.y + b.h * 0.28, b.w, b.h * 0.72, 4);

    // Bậc tam cấp mặt tiền phía Nam
    const stepW = Math.min(130, b.w * 0.28);
    bodyG.fillStyle(0xd8d0bf, 1);
    bodyG.fillRect(cx - stepW / 2, footY - 12, stepW, 18);
    bodyG.lineStyle(1.5, 0x857c6c, 0.9);
    bodyG.lineBetween(cx - stepW / 2, footY - 6, cx + stepW / 2, footY - 6);
    bodyG.lineBetween(cx - stepW / 2, footY, cx + stepW / 2, footY);

    // Tường vôi ấm / hàng cột gỗ sơn son mặt tiền
    const wallTop = b.y + b.h * 0.38;
    const wallH = b.h * 0.5;
    bodyG.fillStyle(b.id === 'bld_dien_kien_trung' ? 0xe7c86e : 0x8d2b24, 1);
    bodyG.fillRect(b.x + 14, wallTop, b.w - 28, wallH);

    // Hàng cột gỗ son & cửa bức bàn
    const colCount = Math.max(4, Math.floor((b.w - 40) / 48));
    for (let i = 0; i < colCount; i++) {
      const px = b.x + 26 + i * ((b.w - 52) / Math.max(1, colCount - 1));
      bodyG.fillStyle(0x631914, 0.95);
      bodyG.fillRect(px - 4, wallTop, 8, wallH);
      // Cửa gỗ chạm vàng xen kẽ
      if (i < colCount - 1) {
        bodyG.fillStyle(b.id === 'bld_dien_kien_trung' ? 0x6f231e : 0xb88635, 0.75);
        bodyG.fillRect(px + 6, wallTop + 8, Math.max(8, (b.w - 52) / colCount - 12), wallH - 14);
      }
    }

    // Mái ngói lưu ly / ngói cổ 2 tầng (trùng thiềm điệp ốc)
    const roofColors =
      b.roofStyle === 'hoang_luu_ly'
        ? { main: 0xd99f2c, dark: 0x9e6914, ridge: 0xffe6a3 }
        : b.roofStyle === 'thanh_luu_ly'
          ? { main: 0x2f755d, dark: 0x1d4d3d, ridge: 0xe6c88e }
          : { main: 0xa4543c, dark: 0x713422, ridge: 0xebd0a3 };

    const roofContainer = this.scene.add.container(cx, b.y + b.h * 0.36).setDepth(baseDepth + 15);
    const rg = this.scene.add.graphics();
    // Mái dưới (rộng ôm lấy hàng hiên)
    this.drawTieredRoofShape(rg, 0, 12, b.w + 26, Math.min(110, b.h * 0.56), roofColors.main, roofColors.dark, roofColors.ridge);
    // Mái trên (trùng thiềm uy nghi)
    if (b.w >= 260) {
      this.drawTieredRoofShape(
        rg,
        0,
        -24,
        b.w * 0.76,
        Math.min(78, b.h * 0.4),
        roofColors.main,
        roofColors.dark,
        roofColors.ridge
      );
    }

    // Nhãn công trình gọn thanh lịch
    const labelColor = b.status === 'restored' ? '#FFE9A8' : '#FFF6E5';
    const tagBg = b.status === 'restored' ? 'rgba(42, 68, 56, 0.86)' : 'rgba(26, 54, 45, 0.82)';
    const label = this.scene.add
      .text(0, -Math.min(68, b.h * 0.36), b.shortName, {
        fontFamily: '"Lora", Georgia, serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: labelColor,
        backgroundColor: tagBg,
        padding: { x: 9, y: 3 },
      })
      .setOrigin(0.5);

    roofContainer.add([rg, label]);

    // Nếu có độ nhô mái phía Bắc, mờ nhẹ mái khi nhân vật đi sát sau lưng công trình
    if (b.roofOverhangY) {
      return {
        target: roofContainer,
        fadeBounds: new Phaser.Geom.Rectangle(b.x, b.y - b.roofOverhangY, b.w, b.roofOverhangY + 35),
        minAlpha: 0.58,
      };
    }

    return null;
  }

  private drawTieredRoofShape(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    w: number,
    h: number,
    mainColor: number,
    darkColor: number,
    ridgeColor: number
  ): void {
    const hw = w / 2;
    const hh = h / 2;
    const topInset = Math.min(34, w * 0.12);

    // Bóng hắt dưới mái hiên
    g.fillStyle(0x16221d, 0.32);
    g.fillRect(cx - hw + 6, cy + hh - 2, w - 12, 10);

    // Thân mái hình thang cong nhẹ (kiến trúc mái Huế)
    g.fillStyle(mainColor, 1);
    g.beginPath();
    g.moveTo(cx - hw + topInset, cy - hh);
    g.lineTo(cx + hw - topInset, cy - hh);
    g.lineTo(cx + hw, cy + hh);
    g.lineTo(cx - hw, cy + hh);
    g.closePath();
    g.fillPath();

    // Đường ống ngói lưu ly dọc tinh tế
    g.lineStyle(1.4, darkColor, 0.45);
    const step = 14;
    for (let x = cx - hw + topInset + 8; x < cx + hw - topInset; x += step) {
      const ratio = (x - cx) / Math.max(1, hw - topInset);
      g.lineBetween(x, cy - hh + 3, cx + ratio * (hw - 4), cy + hh - 2);
    }

    // Dải diềm ngói & bờ nóc rồng/pháp lam
    g.lineStyle(2.6, darkColor, 0.9);
    g.strokePoints(
      [
        { x: cx - hw + topInset, y: cy - hh },
        { x: cx + hw - topInset, y: cy - hh },
        { x: cx + hw, y: cy + hh },
        { x: cx - hw, y: cy + hh },
      ],
      true
    );

    // Bờ nóc sáng màu vàng champagne + đầu đao cong nhẹ hai góc
    g.fillStyle(ridgeColor, 0.96);
    g.fillRect(cx - hw + topInset - 4, cy - hh - 4, w - topInset * 2 + 8, 7);
    g.fillCircle(cx - hw + topInset - 4, cy - hh - 3, 5);
    g.fillCircle(cx + hw - topInset + 4, cy - hh - 3, 5);
    // Họa tiết lưỡng long / mặt trời đỉnh nóc
    g.fillCircle(cx, cy - hh - 5, 5.5);
  }

  private renderCauTrungDaoRailings(): void {
    const drawRail = (x: number) => {
      const g = this.scene.add.graphics().setDepth(1000 + 3530);
      // Lan can đá chạm trổ dọc hai mép Cầu Trung Đạo
      g.fillStyle(0x9a9385, 1);
      g.fillRect(x, 3112, 18, 422);
      g.fillStyle(0xd8d0c0, 1);
      g.fillRect(x + 3, 3112, 12, 422);
      g.lineStyle(1.5, 0x5f584d, 0.85);
      g.strokeRect(x, 3112, 18, 422);
      // Trụ búp sen dọc lan can
      for (let py = 3120; py <= 3525; py += 58) {
        g.fillStyle(0xe8dfc9, 1);
        g.fillRect(x - 2, py - 7, 22, 14);
        g.lineStyle(1.5, 0x736a5c, 0.9);
        g.strokeRect(x - 2, py - 7, 22, 14);
      }
    };
    drawRail(2264);
    drawRail(2518);
  }

  private renderProp(p: PalacePropDef): void {
    const depth = 1000 + p.y;
    // Bóng tiếp xúc chân hiện vật
    this.scene.add.ellipse(p.x - 4, p.y + 3, 44, 15, 0x1b2822, 0.3).setDepth(depth - 2);

    const g = this.scene.add.graphics().setDepth(depth);
    if (p.kind === 'stele') {
      // Bia đá Văn Giai / Võ Giai
      g.fillStyle(0x888175, 1);
      g.fillRoundedRect(p.x - 14, p.y - 6, 28, 12, 3);
      g.fillStyle(0xb9b2a4, 1);
      g.fillRoundedRect(p.x - 10, p.y - 44, 20, 40, 5);
      g.lineStyle(1.5, 0x5c5549, 0.85);
      g.strokeRoundedRect(p.x - 10, p.y - 44, 20, 40, 5);
    } else if (p.kind === 'cauldron') {
      // Đỉnh đồng / Cửu Đỉnh
      g.fillStyle(0x4b574d, 1);
      g.fillCircle(p.x, p.y - 16, 15);
      g.fillStyle(0x6c7c6f, 0.9);
      g.fillEllipse(p.x, p.y - 24, 24, 9);
      g.lineStyle(2, 0xc9ab6d, 0.8);
      g.strokeCircle(p.x, p.y - 16, 15);
    } else if (p.kind === 'binh_phong') {
      // Bình phong khảm sành sứ Huế
      g.fillStyle(0xc9b99c, 1);
      g.fillRoundedRect(p.x - 36, p.y - 52, 72, 54, 4);
      g.fillStyle(0x3a6f62, 0.88);
      g.fillRect(p.x - 28, p.y - 44, 56, 36);
      g.lineStyle(2.5, 0xe4c18c, 0.95);
      g.strokeRect(p.x - 28, p.y - 44, 56, 36);
      g.fillStyle(0xf5d98e, 0.9);
      g.fillCircle(p.x, p.y - 26, 10);
    } else if (p.kind === 'bonsai') {
      // Chậu sứ pháp lam & cây cảnh bonsai
      g.fillStyle(0x2f637a, 1);
      g.fillRoundedRect(p.x - 16, p.y - 18, 32, 18, 4);
      g.lineStyle(1.5, 0xe4c18c, 0.9);
      g.strokeRoundedRect(p.x - 16, p.y - 18, 32, 18, 4);
      g.fillStyle(0x3c7648, 1);
      g.fillCircle(p.x, p.y - 30, 15);
      g.fillStyle(0x5da062, 0.9);
      g.fillCircle(p.x - 7, p.y - 34, 10);
    } else if (p.kind === 'lantern') {
      // Đèn đá sân vườn
      g.fillStyle(0x9d9689, 1);
      g.fillRect(p.x - 5, p.y - 28, 10, 28);
      g.fillStyle(0xffe9a6, 0.92);
      g.fillRect(p.x - 7, p.y - 38, 14, 12);
      g.fillStyle(0x7c7669, 1);
      g.fillTriangle(p.x - 12, p.y - 38, p.x, p.y - 48, p.x + 12, p.y - 38);
    } else if (p.kind === 'bench') {
      // Ghế gỗ đá nghỉ chân
      g.fillStyle(0x7a5136, 1);
      g.fillRoundedRect(p.x - 28, p.y - 16, 56, 16, 3);
      g.lineStyle(1.5, 0x4b2f1e, 0.85);
      g.strokeRoundedRect(p.x - 28, p.y - 16, 56, 16, 3);
    }
  }

  /**
   * Dựng cây xanh 2 lớp tách biệt:
   * - Bóng + gốc ở depth gốc (nhân vật đứng phía Nam cây sẽ nằm TRƯỚC thân cây).
   * - Tán lá nhiều tầng vẽ tay đung đưa ở depth cao hơn thân một chút (nhân vật đi phía Bắc gốc cây sẽ được tán che tự nhiên!).
   */
  private renderTree(t: PalaceTreeDef): { obj: Phaser.GameObjects.Container; baseRot: number; phase: number } {
    const s = t.scale;
    const baseDepth = 1000 + t.y;

    // 1. Bóng đổ mềm & thân cây tại gốc
    const trunkG = this.scene.add.graphics().setDepth(baseDepth - 1);
    trunkG.fillStyle(0x1b2b20, 0.28);
    trunkG.fillEllipse(t.x - 12 * s, t.y + 4, 118 * s, 40 * s);
    trunkG.fillStyle(0x634836, 1);
    trunkG.fillRoundedRect(t.x - 10 * s, t.y - 54 * s, 20 * s, 56 * s, 6);
    trunkG.fillStyle(0x7c5c46, 0.8);
    trunkG.fillRect(t.x - 4 * s, t.y - 50 * s, 7 * s, 48 * s);

    // 2. Tán lá nhiều lớp mềm mại (đung đưa nhẹ trong gió)
    const canopy = this.scene.add.container(t.x, t.y - 52 * s).setDepth(baseDepth + 45);
    const cg = this.scene.add.graphics();

    const palette =
      t.kind === 'poinciana'
        ? { dark: 0x2f5e36, mid: 0x458046, light: 0x6ba65a, flower: 0xd94d3b }
        : t.kind === 'frangipani'
          ? { dark: 0x2d5b3b, mid: 0x447e4f, light: 0x6ea668, flower: 0xfff3d1 }
          : t.kind === 'pine'
            ? { dark: 0x204736, mid: 0x2f644a, light: 0x488563, flower: 0x7cb07e }
            : { dark: 0x285432, mid: 0x3b7242, light: 0x5c9654, flower: 0x87b86a };

    const puffs = [
      { x: -28 * s, y: 8 * s, r: 34 * s, c: palette.dark },
      { x: 28 * s, y: 8 * s, r: 34 * s, c: palette.dark },
      { x: 0, y: 12 * s, r: 38 * s, c: palette.dark },
      { x: -22 * s, y: -10 * s, r: 32 * s, c: palette.mid },
      { x: 22 * s, y: -12 * s, r: 32 * s, c: palette.mid },
      { x: 0, y: -22 * s, r: 36 * s, c: palette.mid },
      { x: 10 * s, y: -28 * s, r: 24 * s, c: palette.light },
      { x: -12 * s, y: -22 * s, r: 20 * s, c: palette.light },
    ];

    for (const pf of puffs) {
      cg.fillStyle(pf.c, 0.96);
      cg.fillCircle(pf.x, pf.y, pf.r);
    }

    // Điểm hoa sứ trắng vàng hoặc hoa phượng đỏ Huế
    if (t.kind === 'frangipani' || t.kind === 'poinciana') {
      cg.fillStyle(palette.flower, 0.94);
      const blossoms = [
        [-24, -14],
        [18, -22],
        [4, -34],
        [28, -4],
        [-10, 4],
        [-30, 4],
      ];
      for (const [bx, by] of blossoms) {
        cg.fillCircle(bx * s, by * s, 4.5 * s);
      }
    }

    canopy.add(cg);

    return {
      obj: canopy,
      baseRot: 0,
      phase: (t.x + t.y) * 0.01,
    };
  }

  private createRoyalGateGuide(): {
    container: Phaser.GameObjects.Container;
    arrow: Phaser.GameObjects.Container;
  } {
    const container = this.scene.add.container(0, 0).setDepth(5600).setVisible(false);
    const arrow = this.scene.add.container(2234, 3960);

    const g = this.scene.add.graphics();
    g.fillStyle(0xffe184, 0.96);
    g.lineStyle(2.5, 0x1e4337, 1);
    g.fillTriangle(0, -24, 18, 6, -18, 6);
    g.strokeTriangle(0, -24, 18, 6, -18, 6);
    g.fillRect(-7, 6, 14, 16);
    g.strokeRect(-7, 6, 14, 16);

    const txt = this.scene.add
      .text(0, 34, 'Lối tham quan hợp lệ', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#FFF6E5',
        backgroundColor: 'rgba(26, 60, 49, 0.92)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);

    arrow.add([g, txt]);
    container.add(arrow);

    return { container, arrow };
  }
}
