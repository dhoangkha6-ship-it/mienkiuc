import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface CeramicSlotDef {
  id: string;
  slotTitle: string;
  slotDesc: string;
  expectedTexture: string;
  x: number;
  y: number;
  hint: string;
  fact: string;
}

interface CeramicFragmentDef {
  id: string;
  texture: string;
  label: string;
  trayX: number;
  trayY: number;
}

const SLOTS: CeramicSlotDef[] = [
  {
    id: 'slot_hoang',
    slotTitle: 'Vị trí 1: Mái chính Điện Thái Hòa',
    slotDesc: 'Ngói tráng men vàng dành riêng cho Hoàng đế',
    expectedTexture: 'motif_hoang_luu_ly',
    x: 340,
    y: 390,
    hint: 'Mái chính Điện Thái Hòa và mái giữa Lầu Ngũ Phụng dùng mảnh ngói men vàng óng.',
    fact: 'Ngói hoàng lưu ly (men vàng) là biểu tượng tối cao của kiến trúc cung đình nhà Nguyễn.',
  },
  {
    id: 'slot_thanh',
    slotTitle: 'Vị trí 2: Mái cánh Lầu Ngũ Phụng',
    slotDesc: 'Ngói tráng men xanh lục bảo hài hòa thiên nhiên',
    expectedTexture: 'motif_thanh_luu_ly',
    x: 750,
    y: 390,
    hint: 'Các mái cánh hai bên dùng ngói men xanh lục bảo (thanh lưu ly).',
    fact: 'Ngói thanh lưu ly màu xanh ngọc giúp công trình cung đình hòa điệu cùng cây xanh và hồ sen Huế.',
  },
  {
    id: 'slot_phaplam',
    slotTitle: 'Vị trí 3: Ô hộc liên ba trang trí',
    slotDesc: 'Cốt đồng tráng men màu hoa sen bền bỉ trước mưa nắng',
    expectedTexture: 'motif_phap_lam_panel',
    x: 1160,
    y: 390,
    hint: 'Tìm tấm ô hộc hình chữ nhật có nền lam và hoa sen ở giữa — đó là pháp lam Huế.',
    fact: 'Pháp lam Huế dùng cốt đồng phủ men khoáng vật nung nhiệt độ cao nên bền màu hàng trăm năm.',
  },
  {
    id: 'slot_dragon',
    slotTitle: 'Vị trí 4: Trang trí bờ nóc cung điện',
    slotDesc: 'Linh vật rồng khảm mảnh sành sứ đa sắc tinh xảo',
    expectedTexture: 'motif_ceramic_dragon',
    x: 1570,
    y: 390,
    hint: 'Trên bờ nóc cung điện đặt hình tượng rồng khảm sành sứ uốn lượn.',
    fact: 'Nghệ thuật khảm sành sứ Huế tạo nên những linh vật rồng mây sống động, lấp lánh dưới nắng.',
  },
];

const FRAGMENTS: CeramicFragmentDef[] = [
  { id: 'frag_dragon', texture: 'motif_ceramic_dragon', label: 'Rồng khảm sành sứ', trayX: 390, trayY: 740 },
  { id: 'frag_thanh', texture: 'motif_thanh_luu_ly', label: 'Ngói Thanh lưu ly', trayX: 770, trayY: 740 },
  { id: 'frag_hoang', texture: 'motif_hoang_luu_ly', label: 'Ngói Hoàng lưu ly', trayX: 1150, trayY: 740 },
  { id: 'frag_phaplam', texture: 'motif_phap_lam_panel', label: 'Ô hộc Pháp lam Huế', trayX: 1530, trayY: 740 },
];

export class PatternRestorationScene extends BaseMiniGameScene {
  private selectedFrag: CeramicFragmentDef | null = null;
  private placedSlots = new Set<string>();
  private fragContainers = new Map<string, Phaser.GameObjects.Container>();
  private fragBorders = new Map<string, Phaser.GameObjects.Rectangle>();
  private slotBorders = new Map<string, Phaser.GameObjects.Rectangle>();

  constructor() {
    super(SCENE_KEYS.MG_PATTERN_RESTORATION);
  }

  create(): void {
    this.selectedFrag = null;
    this.placedSlots.clear();
    this.fragContainers.clear();
    this.fragBorders.clear();
    this.slotBorders.clear();

    this.buildFrame(
      'PHỤC CHẾ HỌA TIẾT GỐM & PHÁP LAM HUẾ (PATTERN RESTORATION)',
      'Chọn một mảnh gốm ở khay dưới rồi nhấp vào vị trí kiến trúc tương ứng phía trên để phục chế hoàn chỉnh.'
    );

    // 4 vị trí phục chế trên bản vẽ kiến trúc
    for (const slot of SLOTS) {
      const box = this.add
        .rectangle(slot.x, slot.y, 350, 260, 0xf6eedb, 1)
        .setStrokeStyle(3, HUE_PALETTE.gold, 0.9)
        .setInteractive({ useHandCursor: true });

      this.add
        .text(slot.x, slot.y - 104, slot.slotTitle, {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '19px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        })
        .setOrigin(0.5);

      this.add
        .text(slot.x, slot.y + 94, slot.slotDesc, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '14px',
          color: '#5c4738',
          align: 'center',
          wordWrap: { width: 316 },
        })
        .setOrigin(0.5);

      // Khung rỗng chờ đặt mảnh gốm
      this.add.rectangle(slot.x, slot.y - 4, 240, 130, 0xe8dcc0, 0.75).setStrokeStyle(2, 0xb89f74, 0.9);

      box.on('pointerdown', () => this.tryPlaceIntoSlot(slot));
      this.slotBorders.set(slot.id, box);
    }

    // Khay chứa 4 mảnh họa tiết gốm vẽ tay
    this.add
      .rectangle(960, 740, 1560, 210, 0x3e2723, 0.12)
      .setStrokeStyle(2, 0xcab58f, 0.9);

    for (const frag of FRAGMENTS) {
      const c = this.add.container(frag.trayX, frag.trayY);
      const border = this.add
        .rectangle(0, 0, 310, 170, 0xfffaf0, 1)
        .setStrokeStyle(3, HUE_PALETTE.darkWood, 0.85)
        .setInteractive({ useHandCursor: true });

      const img = this.add.image(0, -14, frag.texture);
      const maxScale = Math.min(220 / img.width, 105 / img.height);
      img.setScale(maxScale);

      const lbl = this.add
        .text(0, 62, frag.label, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: HUE_PALETTE.darkWoodHex,
        })
        .setOrigin(0.5);

      c.add([border, img, lbl]);

      border.on('pointerdown', () => {
        if (this.isCompleted) return;
        audioManager.playUIClick();
        this.selectedFrag = frag;
        this.refreshSelectionHighlight();
        this.showFeedback(`Đã chọn "${frag.label}". Giờ hãy nhấp vào ô vị trí kiến trúc phù hợp phía trên!`, 'info');
      });

      this.fragContainers.set(frag.id, c);
      this.fragBorders.set(frag.id, border);
    }

    this.refreshProgress();
  }

  private tryPlaceIntoSlot(slot: CeramicSlotDef): void {
    if (this.isCompleted || this.placedSlots.has(slot.id)) return;
    if (!this.selectedFrag) {
      this.showFeedback('Hãy chọn một mảnh họa tiết ở khay bên dưới trước khi đặt vào ô nhé!', 'info');
      return;
    }

    this.attemptCount += 1;
    if (this.selectedFrag.texture === slot.expectedTexture) {
      this.placedSlots.add(slot.id);
      audioManager.playDiscoveryChime();

      // Đặt hình ảnh gốm vào đúng ô phục chế
      const placedImg = this.add.image(slot.x, slot.y - 4, this.selectedFrag.texture);
      const scale = Math.min(225 / placedImg.width, 118 / placedImg.height);
      placedImg.setScale(scale);

      this.slotBorders.get(slot.id)?.setStrokeStyle(4, HUE_PALETTE.jade, 1).setFillStyle(0xeaf5ee, 1);

      // Ẩn mảnh đã đặt khỏi khay
      const fragC = this.fragContainers.get(this.selectedFrag.id);
      fragC?.setVisible(false);
      this.selectedFrag = null;
      this.refreshSelectionHighlight();

      this.showFeedback(`Chuẩn xác! ${slot.fact}`, 'success');
      this.refreshProgress();

      if (this.placedSlots.size === SLOTS.length) {
        this.markCompleted(
          'Em đã phục chế thành công bộ họa tiết cung đình Huế: ngói hoàng/thanh lưu ly, pháp lam cốt đồng và rồng khảm sành sứ!'
        );
      }
    } else {
      audioManager.playUIClick();
      this.showFeedback(
        `"${this.selectedFrag.label}" chưa khớp với ${slot.slotTitle}. Gợi ý: ${slot.hint}`,
        'warn'
      );
      this.publishMiniGameState({ placedCount: this.placedSlots.size });
    }
  }

  private refreshSelectionHighlight(): void {
    for (const frag of FRAGMENTS) {
      const border = this.fragBorders.get(frag.id);
      const active = this.selectedFrag?.id === frag.id;
      border?.setStrokeStyle(active ? 5 : 2.5, active ? HUE_PALETTE.vermilion : HUE_PALETTE.darkWood, 1);
      border?.setFillStyle(active ? 0xfff0d4 : 0xfffaf0, 1);
    }
  }

  private refreshProgress(): void {
    this.statusText.setText(`Tiến độ phục chế: ${this.placedSlots.size}/${SLOTS.length} họa tiết gốm & pháp lam`);
    this.publishMiniGameState({ placedCount: this.placedSlots.size, total: SLOTS.length });
  }

  protected getContextHint(): string {
    const next = SLOTS.find((s) => !this.placedSlots.has(s.id));
    if (!next) return 'Em đã phục chế xong toàn bộ 4 vị trí rồi!';
    return `Gợi ý cho ${next.slotTitle}: ${next.hint}`;
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene });
  }
}
