import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { UIButton } from '../../ui/UIButton';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface TimelineCardDef {
  id: string;
  orderIndex: number; // 0..3 theo thứ tự thời gian đúng
  yearLabel: string;
  title: string;
  desc: string;
  texture: string;
  clue: string;
}

// Thứ tự ban đầu được xáo trộn và ẩn năm để học sinh tự suy luận theo mạch lịch sử
const TIMELINE_CARDS: TimelineCardDef[] = [
  {
    id: 'card_1993',
    orderIndex: 2,
    yearLabel: 'Năm 1993',
    title: 'Di sản Văn hóa Thế giới UNESCO',
    desc: 'Quần thể Di tích Cố đô Huế trở thành Di sản Thế giới đầu tiên của Việt Nam.',
    texture: 'bg_title_hue',
    clue: 'Sự kiện UNESCO công nhận Quần thể Di tích Cố đô Huế diễn ra cuối thế kỷ XX (trước danh hiệu 2016).',
  },
  {
    id: 'card_1805',
    orderIndex: 0,
    yearLabel: 'Năm 1805',
    title: 'Khởi công Điện Thái Hòa',
    desc: 'Vua Gia Long khởi công xây dựng ngôi điện chính đặt nền móng cho Hoàng thành.',
    texture: 'arch_thaihoa_palace',
    clue: 'Triều vua Gia Long là vị vua đầu tiên của triều Nguyễn — đây là mốc khởi đầu sớm nhất.',
  },
  {
    id: 'card_2016',
    orderIndex: 3,
    yearLabel: 'Năm 2016',
    title: 'Di sản Tư liệu "Nhất thi nhất họa"',
    desc: 'Hệ thống thơ văn trên kiến trúc cung đình Huế được UNESCO ghi danh.',
    texture: 'motif_phap_lam_panel',
    clue: 'Danh hiệu Di sản Tư liệu khu vực Châu Á – Thái Bình Dương cho thơ văn cung đình là mốc mới nhất.',
  },
  {
    id: 'card_1833',
    orderIndex: 1,
    yearLabel: 'Năm 1833',
    title: 'Xây Ngọ Môn & Tái thiết Điện Thái Hòa',
    desc: 'Vua Minh Mạng dựng cổng Ngọ Môn 5 lối đi và tái thiết Điện Thái Hòa uy nghi.',
    texture: 'arch_ngomon_base',
    clue: 'Vua Minh Mạng nối ngôi vua Gia Long, mở rộng quy hoạch Hoàng thành sau mốc khởi công đầu tiên.',
  },
];

export class HistoricalTimelineScene extends BaseMiniGameScene {
  private selectedCard: TimelineCardDef | null = null;
  private slotAssignments: Array<TimelineCardDef | null> = [null, null, null, null];
  private lockedSlots = new Set<number>();
  private slotVisuals: Array<{
    bg: Phaser.GameObjects.Rectangle;
    title: Phaser.GameObjects.Text;
    year: Phaser.GameObjects.Text;
    img: Phaser.GameObjects.Image | null;
  }> = [];
  private cardContainers = new Map<string, Phaser.GameObjects.Container>();
  private cardBorders = new Map<string, Phaser.GameObjects.Rectangle>();

  constructor() {
    super(SCENE_KEYS.MG_HISTORICAL_TIMELINE);
  }

  create(): void {
    this.selectedCard = null;
    this.slotAssignments = [null, null, null, null];
    this.lockedSlots.clear();
    this.slotVisuals = [];
    this.cardContainers.clear();
    this.cardBorders.clear();

    this.buildFrame(
      'DÒNG THỜI GIAN HOÀNG THÀNH HUẾ (HISTORICAL TIMELINE)',
      'Chọn từng thẻ sự kiện lịch sử bên dưới và đặt vào 4 mốc thời gian (Sớm nhất → Mới nhất), sau đó nhấn "Kiểm tra Trình tự".'
    );

    // Trục thời gian nối 4 mốc
    this.add.rectangle(960, 405, 1460, 6, HUE_PALETTE.gold, 0.85);

    const slotXs = [330, 750, 1170, 1590];
    slotXs.forEach((sx, idx) => {
      const bg = this.add
        .rectangle(sx, 405, 360, 250, 0xf6eedb, 1)
        .setStrokeStyle(3, HUE_PALETTE.gold, 0.95)
        .setInteractive({ useHandCursor: true });

      const year = this.add
        .text(sx, 302, `MỐC ${idx + 1} (Chưa mở năm)`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        })
        .setOrigin(0.5);

      const title = this.add
        .text(sx, 470, 'Nhấp để đặt thẻ sự kiện', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#7a6554',
          align: 'center',
          wordWrap: { width: 324 },
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => this.placeSelectedIntoSlot(idx));
      this.slotVisuals.push({ bg, title, year, img: null });
    });

    // Khay 4 thẻ sự kiện đã xáo trộn
    const cardXs = [330, 750, 1170, 1590];
    TIMELINE_CARDS.forEach((card, i) => {
      const c = this.add.container(cardXs[i], 705);
      const border = this.add
        .rectangle(0, 0, 350, 196, 0xfffaf0, 1)
        .setStrokeStyle(3, HUE_PALETTE.darkWood, 0.9)
        .setInteractive({ useHandCursor: true });

      const img = this.add.image(0, -34, card.texture);
      img.setScale(Math.min(180 / img.width, 80 / img.height));

      const title = this.add
        .text(0, 26, card.title, {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        })
        .setOrigin(0.5);

      const desc = this.add
        .text(0, 62, card.desc, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '13px',
          color: HUE_PALETTE.darkWoodHex,
          align: 'center',
          wordWrap: { width: 320 },
        })
        .setOrigin(0.5);

      c.add([border, img, title, desc]);

      border.on('pointerdown', () => {
        if (this.isCompleted) return;
        audioManager.playUIClick();
        this.selectedCard = card;
        this.refreshHighlights();
        this.showFeedback(`Đã chọn thẻ "${card.title}". Nhấp vào Mốc 1, 2, 3 hoặc 4 trên trục thời gian để đặt!`, 'info');
      });

      this.cardContainers.set(card.id, c);
      this.cardBorders.set(card.id, border);
    });

    // Nút Kiểm tra Trình tự
    new UIButton(this, {
      x: 960,
      y: 850,
      width: 340,
      height: 54,
      fontSize: 19,
      label: 'Kiểm tra Trình tự Lịch sử',
      onClick: () => this.verifyTimeline(),
    });

    this.refreshProgress();
  }

  private placeSelectedIntoSlot(slotIdx: number): void {
    if (this.isCompleted || this.lockedSlots.has(slotIdx)) return;

    // Nếu không chọn thẻ nào nhưng ô đang có thẻ -> trả thẻ về khay
    if (!this.selectedCard) {
      const existing = this.slotAssignments[slotIdx];
      if (existing) {
        this.slotAssignments[slotIdx] = null;
        this.cardContainers.get(existing.id)?.setVisible(true);
        this.renderSlot(slotIdx);
        this.refreshProgress();
      }
      return;
    }

    // Trả thẻ cũ trong ô (nếu có) về khay
    const prev = this.slotAssignments[slotIdx];
    if (prev) {
      this.cardContainers.get(prev.id)?.setVisible(true);
    }

    this.slotAssignments[slotIdx] = this.selectedCard;
    this.cardContainers.get(this.selectedCard.id)?.setVisible(false);
    this.selectedCard = null;
    audioManager.playUIClick();

    this.renderSlot(slotIdx);
    this.refreshHighlights();
    this.refreshProgress();
  }

  private renderSlot(idx: number): void {
    const vis = this.slotVisuals[idx];
    const card = this.slotAssignments[idx];
    vis.img?.destroy();
    vis.img = null;

    if (!card) {
      vis.bg.setFillStyle(0xf6eedb, 1).setStrokeStyle(3, HUE_PALETTE.gold, 0.95);
      vis.year.setText(`MỐC ${idx + 1} (Chưa mở năm)`);
      vis.title.setText('Nhấp để đặt thẻ sự kiện').setColor('#7a6554');
      return;
    }

    const locked = this.lockedSlots.has(idx);
    vis.bg
      .setFillStyle(locked ? 0xe6f4ec : 0xfff8e7, 1)
      .setStrokeStyle(locked ? 4 : 3, locked ? HUE_PALETTE.jade : HUE_PALETTE.darkWood, 1);

    vis.year.setText(locked ? `MỐC ${idx + 1} — ${card.yearLabel} ✓` : `MỐC ${idx + 1} (Đã đặt thẻ)`);
    vis.title.setText(card.title).setColor(locked ? HUE_PALETTE.jadeHex : HUE_PALETTE.darkWoodHex);

    const sx = vis.bg.x;
    vis.img = this.add.image(sx, 392, card.texture);
    vis.img.setScale(Math.min(200 / vis.img.width, 108 / vis.img.height));
  }

  private verifyTimeline(): void {
    if (this.isCompleted) return;
    if (this.slotAssignments.some((c) => c === null)) {
      this.showFeedback('Em hãy đặt đủ cả 4 thẻ sự kiện lên trục thời gian trước khi kiểm tra nhé!', 'warn');
      return;
    }

    this.attemptCount += 1;
    let correctCount = 0;
    const wrongClues: string[] = [];

    for (let i = 0; i < 4; i++) {
      const card = this.slotAssignments[i]!;
      if (card.orderIndex === i) {
        this.lockedSlots.add(i);
        correctCount += 1;
      } else {
        wrongClues.push(card.clue);
        this.slotAssignments[i] = null;
        this.cardContainers.get(card.id)?.setVisible(true);
      }
      this.renderSlot(i);
    }

    this.refreshProgress();

    if (correctCount === 4) {
      this.markCompleted(
        'Trình tự chuẩn xác: 1805 (Gia Long khởi công Điện Thái Hòa) → 1833 (Minh Mạng dựng Ngọ Môn & tái thiết Điện Thái Hòa) → 1993 (UNESCO Di sản Thế giới) → 2016 (UNESCO Di sản Tư liệu Nhất thi nhất họa).'
      );
    } else {
      audioManager.playUIClick();
      this.showFeedback(
        `Đã khóa đúng ${correctCount}/4 mốc! Các thẻ chưa đúng đã được đưa lại về khay. Gợi ý: ${wrongClues[0]}`,
        'warn'
      );
    }
  }

  private refreshHighlights(): void {
    for (const card of TIMELINE_CARDS) {
      const active = this.selectedCard?.id === card.id;
      this.cardBorders
        .get(card.id)
        ?.setStrokeStyle(active ? 5 : 2.5, active ? HUE_PALETTE.vermilion : HUE_PALETTE.darkWood)
        .setFillStyle(active ? 0xfff0d4 : 0xfffaf0, 1);
    }
  }

  private refreshProgress(): void {
    const placed = this.slotAssignments.filter(Boolean).length;
    this.statusText.setText(`Trục thời gian: Đã đặt ${placed}/4 thẻ • Khóa đúng ${this.lockedSlots.size}/4 mốc`);
    this.publishMiniGameState({ placedCount: placed, lockedCount: this.lockedSlots.size });
  }

  protected getContextHint(): string {
    const firstUnlocked = [0, 1, 2, 3].find((i) => !this.lockedSlots.has(i));
    if (firstUnlocked === undefined) return 'Em đã hoàn thành trọn vẹn dòng thời gian!';
    const targetCard = TIMELINE_CARDS.find((c) => c.orderIndex === firstUnlocked)!;
    return `Gợi ý cho Mốc ${firstUnlocked + 1}: ${targetCard.clue}`;
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene });
  }
}
