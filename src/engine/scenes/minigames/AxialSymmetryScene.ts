import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface AxisMilestone {
  id: string;
  orderIndex: number; // 0 (Nam - Ngoài cùng) -> 4 (Bắc - Sâu nhất)
  label: string;
  shortDesc: string;
  texture: string;
  fact: string;
}

const AXIS_MILESTONES: AxisMilestone[] = [
  {
    id: 'ax_minhlau',
    orderIndex: 3,
    label: 'Minh Lâu (Hồ Trừng Minh)',
    shortDesc: 'Lầu 2 tầng 8 mái soi bóng mặt hồ',
    texture: 'ch02_minh_lau',
    fact: 'Minh Lâu đứng thứ 4 trên trục, kết nối hài hòa giữa khu tẩm điện và cảnh quan đồi thông – mặt nước.',
  },
  {
    id: 'ax_baidinh',
    orderIndex: 0,
    label: 'Sân Bái Đình (Tượng đá)',
    shortDesc: 'Hai hàng tượng quan, voi, ngựa đá',
    texture: 'ch02_baidinh_statues',
    fact: 'Sân Bái Đình là lớp nghi lễ đầu tiên ngay sau Đại Hồng Môn, mở đầu trục Thần Đạo đối xứng.',
  },
  {
    id: 'ax_buuthanh',
    orderIndex: 4,
    label: 'Bửu Thành (Vòng tường mộ)',
    shortDesc: 'Điểm kết thúc tĩnh lặng sau Cầu Thông Minh',
    texture: 'ch02_buuthanh_gate',
    fact: 'Bửu Thành nằm cuối cùng trên đồi Khải Trạch, khép lại trục Thần Đạo dài ~700m của Hiếu Lăng.',
  },
  {
    id: 'ax_bidinh',
    orderIndex: 1,
    label: 'Bi Đình (Bia Thánh Đức)',
    shortDesc: 'Nhà bia đặt tấm bia đá trên lưng rùa',
    texture: 'ch02_bi_dinh',
    fact: 'Bi Đình đứng thứ 2 ngay sau Sân Bái Đình, lưu giữ bài văn bia "Thánh Đức Thần Công".',
  },
  {
    id: 'ax_sungan',
    orderIndex: 2,
    label: 'Điện Sùng Ân (Tẩm điện)',
    shortDesc: 'Trung tâm thờ tự sau Hiển Đức Môn',
    texture: 'ch02_dien_sungan',
    fact: 'Điện Sùng Ân là trái tim khu tẩm điện, nằm chính giữa trục Thần Đạo sau cổng Hiển Đức Môn.',
  },
];

/**
 * Mini-game chuyên biệt của Chương 02: Lăng Minh Mạng (Hiếu Lăng)
 * Học sinh tự tay sắp xếp 5 lớp công trình tiêu biểu theo đúng trình tự
 * Trục Thần Đạo đối xứng từ Ngoài vào Trong (Nam -> Bắc).
 */
export class AxialSymmetryScene extends BaseMiniGameScene {
  private nextExpectedOrder = 0;
  private placedIds = new Set<string>();
  private cardButtons = new Map<string, Phaser.GameObjects.Container>();
  private slotMarkers: Phaser.GameObjects.Text[] = [];

  constructor() {
    super(SCENE_KEYS.MG_AXIAL_SYMMETRY);
  }

  create(): void {
    this.nextExpectedOrder = 0;
    this.placedIds.clear();
    this.cardButtons.clear();
    this.slotMarkers = [];

    this.buildFrame(
      'KIẾN TẠO TRỤC THẦN ĐẠO HIẾU LĂNG (CHƯƠNG 02)',
      'Chọn từng công trình ở bảng bên phải để đặt đúng thứ tự từ Ngoài vào Trong (Lớp 1 → Lớp 5) dọc Trục Thần Đạo đối xứng của Lăng Minh Mạng.'
    );

    // Khung sơ đồ Trục Thần Đạo bên trái
    const mapX = 685;
    const mapY = 530;
    const mapW = 1090;
    const mapH = 620;
    this.add.rectangle(mapX, mapY, mapW + 8, mapH + 8, HUE_PALETTE.darkWood).setStrokeStyle(3, HUE_PALETTE.gold);
    this.add.rectangle(mapX, mapY, mapW, mapH, 0xede3cf);

    // Đường trục đối xứng trung tâm (Trục Thần Đạo)
    this.add.rectangle(mapX, mapY + 12, mapW - 140, 8, HUE_PALETTE.gold, 0.85);
    this.add
      .text(mapX - mapW / 2 + 44, mapY - 265, 'PHƯƠNG NAM (CỔNG VÀO)  →  TRỤC THẦN ĐẠO ĐỐI XỨNG  →  PHƯƠNG BẮC (BỬU THÀNH)', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      });

    // 5 ô vị trí từ trái sang phải (Lớp 1 -> Lớp 5)
    const startX = 250;
    const gapX = 216;
    for (let i = 0; i < 5; i++) {
      const sx = startX + i * gapX;
      const sy = mapY + 12;
      this.add.rectangle(sx, sy, 188, 250, 0xfaf4e6, 0.94).setStrokeStyle(2.5, HUE_PALETTE.gold);
      const marker = this.add
        .text(sx, sy - 98, `LỚP ${i + 1}`, {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#7a5e44',
        })
        .setOrigin(0.5);
      this.slotMarkers.push(marker);
    }

    // Bảng 5 công trình cần sắp xếp bên phải
    const sideX = 1270;
    const sideW = 530;
    this.add.rectangle(sideX + sideW / 2, mapY, sideW, mapH, 0xf8f3e5).setStrokeStyle(2, HUE_PALETTE.gold);
    this.add.text(sideX + 24, 240, 'CHỌN CÔNG TRÌNH ĐẶT LÊN TRỤC:', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '21px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    AXIS_MILESTONES.forEach((m, idx) => {
      const cy = 330 + idx * 102;
      const container = this.add.container(0, 0).setDepth(200);
      const bg = this.add
        .rectangle(sideX + sideW / 2, cy, sideW - 36, 86, 0xffffff)
        .setStrokeStyle(2, 0xc9b48d)
        .setInteractive({ useHandCursor: true });

      const thumb = this.add.image(sideX + 68, cy, m.texture).setOrigin(0.5);
      const scale = Math.min(72 / thumb.width, 64 / thumb.height);
      thumb.setScale(scale);

      const title = this.add.text(sideX + 120, cy - 26, m.label, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#2b1e16',
      });
      const desc = this.add.text(sideX + 120, cy + 4, m.shortDesc, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        color: '#5a4636',
      });

      container.add([bg, thumb, title, desc]);
      this.cardButtons.set(m.id, container);

      bg.on('pointerdown', () => this.tryPlaceMilestone(m));
    });

    this.showFeedback(
      'Hãy bắt đầu bằng công trình nằm ở Lớp 1 (Ngoài cùng phía Nam) của Trục Thần Đạo Hiếu Lăng!',
      'info'
    );
    this.publishMiniGameState({ placedCount: 0, totalMilestones: 5 });
  }

  private tryPlaceMilestone(m: AxisMilestone): void {
    if (this.isCompleted || this.placedIds.has(m.id)) return;
    this.attemptCount += 1;

    if (m.orderIndex !== this.nextExpectedOrder) {
      audioManager.playUIClick();
      this.showFeedback(
        `Chưa đúng trình tự! "${m.label}" không nằm ở Lớp ${this.nextExpectedOrder + 1}. Hãy thử nhớ hành trình em vừa đi qua nhé!`,
        'warn'
      );
      return;
    }

    // Đặt đúng vị trí trên trục!
    this.placedIds.add(m.id);
    const sx = 250 + m.orderIndex * 216;
    const sy = 542;

    const spr = this.add.image(sx, sy - 6, m.texture).setDepth(160).setAlpha(0);
    const targetScale = Math.min(156 / spr.width, 130 / spr.height);
    spr.setScale(targetScale * 0.7);
    this.tweens.add({
      targets: spr,
      alpha: 1,
      scaleX: targetScale,
      scaleY: targetScale,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.add
      .text(sx, sy + 88, m.label, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#1b6b45',
        align: 'center',
        wordWrap: { width: 170 },
      })
      .setOrigin(0.5)
      .setDepth(165);

    this.slotMarkers[m.orderIndex].setText(`LỚP ${m.orderIndex + 1} ✓`).setColor('#1b6b45');

    const btn = this.cardButtons.get(m.id);
    if (btn) btn.setAlpha(0.35);

    this.nextExpectedOrder += 1;
    audioManager.playDiscoveryChime();

    if (this.nextExpectedOrder >= AXIS_MILESTONES.length) {
      this.markCompleted(
        'Em đã dựng chuẩn xác 5 lớp Trục Thần Đạo Hiếu Lăng: Bái Đình → Bi Đình → Điện Sùng Ân → Minh Lâu → Bửu Thành!'
      );
    } else {
      this.showFeedback(`✓ Chính xác Lớp ${m.orderIndex + 1}! ${m.fact}`, 'success');
    }

    this.publishMiniGameState({
      placedCount: this.placedIds.size,
      totalMilestones: AXIS_MILESTONES.length,
    });
  }

  protected getContextHint(): string {
    const hints = [
      'Lớp 1 là sân chầu mở đầu có hai hàng tượng quan văn, quan võ và voi đá.',
      'Lớp 2 là nhà bia lưu giữ tấm bia đá "Thánh Đức Thần Công".',
      'Lớp 3 là khu tẩm điện thờ chính nằm sau cổng Hiển Đức Môn.',
      'Lớp 4 là ngôi lầu 2 tầng 8 mái soi bóng xuống Hồ Trừng Minh.',
      'Lớp 5 là vòng tường gạch tròn khép lại trục Thần Đạo trên đồi Khải Trạch.',
    ];
    return hints[Math.min(this.nextExpectedOrder, hints.length - 1)];
  }

  protected resetActivity(): void {
    this.scene.restart({
      returnScene: this.returnScene,
      miniGameId: this.miniGameId,
    });
  }
}
