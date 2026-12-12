import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface HiddenDetailTarget {
  id: string;
  label: string;
  hint: string;
  fact: string;
  // Tọa độ tương đối (0..1) trên bức tranh bg_title_hue (Ngọ Môn nắng sớm)
  rx: number;
  ry: number;
  radius: number;
}

const HIDDEN_TARGETS: HiddenDetailTarget[] = [
  {
    id: 'hoang_luu_ly',
    label: 'Mái giữa ngói Hoàng lưu ly (vàng)',
    hint: 'Hãy quan sát bộ mái cao nằm chính giữa tầng trên của Lầu Ngũ Phụng.',
    fact: 'Mái chính giữa lợp ngói hoàng lưu ly màu vàng cổ, biểu trưng cho vị thế tối cao của Hoàng đế triều Nguyễn.',
    rx: 0.51,
    ry: 0.42,
    radius: 78,
  },
  {
    id: 'thanh_luu_ly',
    label: 'Mái cánh ngói Thanh lưu ly (xanh lục)',
    hint: 'Nhìn sang hai cánh trái/phải của Lầu Ngũ Phụng — những mái ngói màu xanh lục bảo.',
    fact: 'Các mái cánh hai bên lợp ngói thanh lưu ly màu xanh ngọc, tạo nên tổng thể 9 bộ mái thanh thoát như chim phượng dang cánh.',
    rx: 0.72,
    ry: 0.41,
    radius: 82,
  },
  {
    id: 'king_gate',
    label: 'Cửa chính giữa dành cho Vua',
    hint: 'Quan sát phần nền đài đá ở chính giữa bức tranh — lối đi hình chữ nhật trang trọng nhất.',
    fact: 'Lối đi chính giữa Ngọ Môn (cánh cửa vàng) chỉ dành riêng cho Hoàng đế triều Nguyễn ngự giá.',
    rx: 0.50,
    ry: 0.67,
    radius: 62,
  },
  {
    id: 'side_arch_gate',
    label: 'Cửa vòm cánh bên (binh lính & voi ngựa)',
    hint: 'Tìm lối đi hình vòm uốn cong ở phần cánh chữ U phía bên trái nền đài Ngọ Môn.',
    fact: 'Hai cửa vòm ở hai cánh chữ U (Tả/Hữu Dịch Môn) dành cho binh lính và voi ngựa theo hầu.',
    rx: 0.315,
    ry: 0.68,
    radius: 64,
  },
];

export class HiddenObjectScene extends BaseMiniGameScene {
  private foundIds = new Set<string>();
  private checklistTexts = new Map<string, Phaser.GameObjects.Text>();
  private foundMarkers: Phaser.GameObjects.GameObject[] = [];
  private imgRect = new Phaser.Geom.Rectangle(110, 212, 1180, 664);

  constructor() {
    super(SCENE_KEYS.MG_HIDDEN_OBJECT);
  }

  create(): void {
    this.foundIds.clear();
    this.checklistTexts.clear();
    this.foundMarkers = [];

    this.buildFrame(
      'TÌM CHI TIẾT KIẾN TRÚC NGỌ MÔN (HIDDEN OBJECT)',
      'Nhấp trực tiếp lên tranh minh họa Ngọ Môn để tìm đủ 4 đặc điểm kiến trúc triều Nguyễn xác thực.'
    );

    // Khung tranh minh họa độ phân giải cao Ngọ Môn
    this.add
      .rectangle(
        this.imgRect.centerX,
        this.imgRect.centerY,
        this.imgRect.width + 10,
        this.imgRect.height + 10,
        HUE_PALETTE.darkWood
      )
      .setStrokeStyle(3, HUE_PALETTE.gold);

    const art = this.add
      .image(this.imgRect.centerX, this.imgRect.centerY, 'bg_title_hue')
      .setDisplaySize(this.imgRect.width, this.imgRect.height)
      .setInteractive({ useHandCursor: true });

    art.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isCompleted) return;
      this.handleArtClick(pointer.x, pointer.y);
    });

    // Bảng danh sách mục tiêu bên phải
    const panelX = 1335;
    const panelW = 470;
    this.add
      .rectangle(panelX + panelW / 2, this.imgRect.centerY, panelW, this.imgRect.height, 0xf8f3e5, 1)
      .setStrokeStyle(2, HUE_PALETTE.gold);

    this.add.text(panelX + 24, 236, 'CHI TIẾT CẦN TÌM (4 MỤC):', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    let ly = 296;
    for (const t of HIDDEN_TARGETS) {
      const txt = this.add.text(panelX + 24, ly, `○  ${t.label}`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '19px',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: panelW - 48 },
      });
      this.checklistTexts.set(t.id, txt);
      ly += 92;
    }

    this.add.text(
      panelX + 24,
      this.imgRect.bottom - 96,
      'Mẹo: Quan sát kỹ sắc vàng – xanh của ngói lưu ly và sự khác biệt giữa cửa chữ nhật ở giữa với cửa vòm hai bên.',
      {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'italic',
        color: '#6b5344',
        wordWrap: { width: panelW - 48 },
      }
    );

    this.refreshProgress();
  }

  private handleArtClick(px: number, py: number): void {
    this.attemptCount += 1;
    for (const target of HIDDEN_TARGETS) {
      if (this.foundIds.has(target.id)) continue;
      const tx = this.imgRect.x + target.rx * this.imgRect.width;
      const ty = this.imgRect.y + target.ry * this.imgRect.height;
      if (Math.hypot(px - tx, py - ty) <= target.radius) {
        this.foundIds.add(target.id);
        audioManager.playDiscoveryChime();

        const ring = this.add
          .circle(tx, ty, 36, HUE_PALETTE.goldBright, 0.22)
          .setStrokeStyle(4, 0x52c41a, 1)
          .setDepth(200);
        const tick = this.add
          .text(tx, ty, '✓', {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#FFFFFF',
            stroke: '#204a38',
            strokeThickness: 5,
          })
          .setOrigin(0.5)
          .setDepth(201);
        this.foundMarkers.push(ring, tick);

        const row = this.checklistTexts.get(target.id);
        row?.setText(`✓  ${target.label}`).setColor(HUE_PALETTE.jadeHex).setFontStyle('bold');

        this.showFeedback(`Đã tìm thấy "${target.label}": ${target.fact}`, 'success');
        this.refreshProgress();

        if (this.foundIds.size === HIDDEN_TARGETS.length) {
          this.markCompleted(
            'Em đã nhận diện trọn vẹn cấu trúc 5 lối đi và hai màu ngói hoàng – thanh lưu ly đặc trưng của Ngọ Môn – Lầu Ngũ Phụng (1833).'
          );
        }
        return;
      }
    }

    // Phản hồi nhẹ nhàng khi nhấp chưa đúng vùng, không phạt nặng
    audioManager.playUIClick();
    const ripple = this.add.circle(px, py, 16, HUE_PALETTE.vermilion, 0.25).setStrokeStyle(2, HUE_PALETTE.vermilion);
    this.tweens.add({
      targets: ripple,
      scale: 2.0,
      alpha: 0,
      duration: 360,
      onComplete: () => ripple.destroy(),
    });
    this.showFeedback('Vị trí này chưa phải chi tiết cần tìm. Em thử quan sát kỹ lại hoặc nhấn nút "Gợi ý" nhé!', 'warn');
    this.publishMiniGameState({ foundCount: this.foundIds.size });
  }

  private refreshProgress(): void {
    this.statusText.setText(`Tiến độ tìm kiếm: ${this.foundIds.size}/${HIDDEN_TARGETS.length} chi tiết kiến trúc`);
    this.publishMiniGameState({ foundCount: this.foundIds.size, total: HIDDEN_TARGETS.length });
  }

  protected getContextHint(): string {
    const next = HIDDEN_TARGETS.find((t) => !this.foundIds.has(t.id));
    if (!next) return 'Em đã tìm đủ cả 4 chi tiết kiến trúc rồi!';
    return `Gợi ý cho "${next.label}": ${next.hint}`;
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene });
  }
}
