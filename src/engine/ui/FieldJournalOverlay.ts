import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { CH01_HOTSPOTS } from '../../content/ch01Data';
import { CH02_HOTSPOTS } from '../../content/ch02Data';
import { CHAPTER_DESCRIPTORS } from '../../content/chapters/chapterRegistry';
import type { QuestStatus } from '../../content/types';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { triggerTeacherReportDownload } from '../../systems/LearningReportExporter';
import { questEngine } from '../../systems/QuestEngine';
import {
  saveSystem,
  type ExploredLocationEntry,
  type ReflectionNoteEntry,
} from '../../systems/SaveSystem';
import { audioManager } from '../audio/AudioManager';

export type JournalTabId =
  | 'quests'
  | 'locations'
  | 'photos'
  | 'architecture'
  | 'evidence'
  | 'artifacts'
  | 'notes'
  | 'progress';

const JOURNAL_TABS: Array<{ id: JournalTabId; label: string }> = [
  { id: 'locations', label: '1. Địa điểm' },
  { id: 'photos', label: '2. Ảnh tư liệu' },
  { id: 'architecture', label: '3. Kiến trúc' },
  { id: 'evidence', label: '4. Chứng cứ' },
  { id: 'artifacts', label: '5. Hiện vật' },
  { id: 'quests', label: '6. Nhiệm vụ' },
  { id: 'notes', label: '7. Suy ngẫm' },
  { id: 'progress', label: '8. Tiến độ' },
];

const QUEST_TO_MINIGAME: Record<string, { id: string; label: string }> = {
  q01_bi_mat_nam_loi_di: { id: 'mg_hidden_object', label: 'Mở Mini-game: Tìm chi tiết Ngọ Môn' },
  q02_nguoi_tho_cung_dinh: { id: 'mg_pattern_restoration', label: 'Mở Mini-game: Phục chế Gốm & Pháp lam' },
  q03_khong_gian_quyen_luc: { id: 'mg_artifact_investigation', label: 'Mở Mini-game: Soi Hiện vật Di sản' },
  q04_dau_vet_thoi_gian: { id: 'mg_historical_timeline', label: 'Mở Mini-game: Dòng thời gian Lịch sử' },
  q05_bao_ve_hoang_cung: { id: 'mg_architecture_reconstruction', label: 'Mở Mini-game: Phục dựng Ngọ Môn' },
  q06_goc_nhin_nha_nghien_cuu: { id: 'mg_photo_hunt', label: 'Mở Mini-game: Săn ảnh Kiến trúc' },
  q_ch02_03_bo_cuc_hieu_lang: { id: 'mg_axial_symmetry', label: 'Mở Mini-game: Kiến tạo Trục Thần Đạo' },
};

const ARTIFACT_CATALOG = [
  {
    id: 'art_hoang_luu_ly',
    name: 'Ngói ống Hoàng lưu ly & Thanh lưu ly',
    texture: 'motif_hoang_luu_ly',
    unlockHint: 'Khám phá Ngọ Môn hoặc hoàn thành Mini-game Phục chế',
    unlockHotspot: 'hs_ngo_mon',
    desc: 'Ngói tráng men vàng (Hoàng lưu ly) lợp trên các công trình trung tâm dành cho Vua; ngói xanh (Thanh lưu ly) lợp hai mái cánh Lầu Ngũ Phụng.',
  },
  {
    id: 'art_phap_lam',
    name: 'Mảng trang trí Pháp lam Huế',
    texture: 'motif_phap_lam_panel',
    unlockHint: 'Khám phá Điện Thái Hòa hoặc hoàn thành Phục chế Pháp lam',
    unlockHotspot: 'hs_thai_hoa',
    desc: 'Kỹ thuật tráng men ngũ sắc trên cốt đồng xuất hiện rực rỡ từ thời Minh Mạng, nổi tiếng với hoa văn "Nhất thi nhất họa" (Di sản Tư liệu UNESCO 2016).',
  },
  {
    id: 'art_binh_phong',
    name: 'Bình phong khảm sành sứ cung đình',
    texture: 'prop_binh_phong',
    unlockHint: 'Khám phá Bình phong hoặc Mini-game Giám định Hiện vật',
    unlockHotspot: 'hs_cau_trung_dao',
    desc: 'Vừa có chức năng che chắn phong thủy trước sân điện, vừa là tác phẩm ghép mảnh sành sứ tinh xảo đặc trưng mỹ thuật Huế.',
  },
  {
    id: 'art_bia_hieu_lang',
    name: 'Bia Thánh Đức Thần Công (Hiếu Lăng)',
    texture: 'ch02_bi_dinh',
    unlockHint: 'Khám phá Bi Đình tại Chương 02: Lăng Minh Mạng',
    unlockHotspot: 'hs_ch02_bidinh',
    desc: 'Tấm bia đá đặt trên lưng rùa trong Bi Đình, do vua Thiệu Trị soạn thảo ghi lại công đức và tư tưởng trị quốc của vua Minh Mạng.',
  },
];

const QUICK_REFLECTION_PROMPTS = [
  'Em ấn tượng nhất với bố cục đối xứng chuẩn mực của kiến trúc cung đình Huế.',
  'Nghệ thuật pháp lam và ngói lưu ly thể hiện bàn tay tài hoa của nghệ nhân xưa.',
  'Di sản Cố đô Huế cần được giữ gìn bằng ý thức tham quan văn minh của thế hệ trẻ.',
];

const STATUS_DISPLAY: Record<QuestStatus, { label: string; color: string }> = {
  locked: { label: 'KHÓA', color: '#78716c' },
  available: { label: 'CÓ SẴN', color: '#b47b2b' },
  active: { label: 'ĐANG LÀM', color: '#4A7C8C' },
  evidence_collected: { label: 'CÓ CHỨNG CỨ', color: '#7D5E82' },
  ready_to_submit: { label: 'SẴN SÀNG NỘP', color: '#c99738' },
  completed: { label: 'HOÀN THÀNH', color: '#3F6A58' },
};

export interface CapturedPhotoEntry {
  zoneId: string;
  zoneName: string;
  capturedAt: string;
}

export interface FieldJournalContext {
  playerDisplayName?: string;
  exploredLocations: ExploredLocationEntry[];
  discoveredHotspotIds: string[];
  photos: CapturedPhotoEntry[];
  completedMiniGames: string[];
  reflectionNotes: ReflectionNoteEntry[];
  currentChapterId: string;
  onAddReflectionNote: (text: string) => void;
  onManualSave: () => Promise<void>;
}

const ALL_HOTSPOTS = [...CH01_HOTSPOTS, ...CH02_HOTSPOTS];

export class FieldJournalOverlay {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container | null = null;
  private activeTab: JournalTabId = 'quests';
  private selectedQuestIndex = 0;
  private visible = false;
  private statusMessage = '';
  private ctx!: FieldJournalContext;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public isOpen(): boolean {
    return this.visible;
  }

  public getActiveTab(): JournalTabId {
    return this.activeTab;
  }

  public open(ctx: FieldJournalContext, initialTab?: JournalTabId): void {
    this.ctx = ctx;
    if (initialTab) this.activeTab = initialTab;
    this.visible = true;
    this.statusMessage = '';
    this.render();
    audioManager.playUIClick();
    this.publishJournalState();
  }

  public setTab(tab: JournalTabId): void {
    this.activeTab = tab;
    this.statusMessage = '';
    if (this.visible) {
      this.render();
      this.publishJournalState();
    }
  }

  public close(): void {
    this.visible = false;
    this.destroy();
    this.publishJournalState();
  }

  public destroy(): void {
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
  }

  private render(): void {
    this.destroy();

    const c = this.scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2).setScrollFactor(0).setDepth(9200);
    this.container = c;

    // Phông mờ toàn màn hình
    const dimmer = this.scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x101f1a, 0.76)
      .setScrollFactor(0)
      .setInteractive();
    c.add(dimmer);

    // Bìa sổ tay nhà nghiên cứu điền dã (Ngọc bích cung đình + giấy ngà ấm + viền vàng champagne)
    const bookW = 1640;
    const bookH = 920;
    const cover = this.scene.add
      .rectangle(0, 0, bookW + 20, bookH + 20, 0x264c40, 1)
      .setStrokeStyle(3, 0xe4c18c, 0.96);
    const paper = this.scene.add
      .rectangle(0, 0, bookW, bookH, 0xfff8eb, 1)
      .setStrokeStyle(2, 0xd8b578, 0.9);
    c.add([cover, paper]);

    // Thanh tiêu đề sổ tay
    const headerBar = this.scene.add.rectangle(0, -bookH / 2 + 44, bookW, 88, 0x1e3f35, 0.98);
    const title = this.scene.add.text(-bookW / 2 + 36, -bookH / 2 + 16, 'SỔ TAY NGHIÊN CỨU ĐIỀN DÃ — MIỀN KÝ ỨC', {
      fontFamily: '"Lora", Georgia, serif',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#FCE6B4',
    });
    const explorerLabel = this.ctx.playerDisplayName?.trim() || saveSystem.getProfileLabel();
    const subtitle = this.scene.add.text(
      -bookW / 2 + 36,
      -bookH / 2 + 54,
      `Nhà thám hiểm: ${explorerLabel}  •  Tiến trình lưu đồng bộ an toàn`,
      {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '14px',
        color: '#DCE7E1',
      }
    );

    const closeBtn = this.scene.add
      .rectangle(bookW / 2 - 108, -bookH / 2 + 44, 170, 44, 0x315b4d, 1)
      .setStrokeStyle(1.5, 0xe4c18c)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    const closeLabel = this.scene.add
      .text(bookW / 2 - 108, -bookH / 2 + 44, 'Đóng [J / Esc]', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#FFF6E5',
      })
      .setOrigin(0.5);
    closeBtn.on('pointerdown', () => {
      audioManager.playUIClick();
      gameEvents.emit(GAME_EVENTS.JOURNAL_TOGGLE);
    });
    c.add([headerBar, title, subtitle, closeBtn, closeLabel]);

    // Thanh 8 thẻ mục lục (8 Journal Sections)
    const tabY = -bookH / 2 + 116;
    const tabW = 192;
    const startTabX = -bookW / 2 + 112;
    JOURNAL_TABS.forEach((tab, idx) => {
      const tx = startTabX + idx * (tabW + 8);
      const isSelected = tab.id === this.activeTab;
      const tBg = this.scene.add
        .rectangle(tx, tabY, tabW, 42, isSelected ? 0x2d584a : 0xf1e8d6, 1)
        .setStrokeStyle(1.5, isSelected ? 0xe4c18c : 0xc9b896)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      const tLabel = this.scene.add
        .text(tx, tabY, tab.label, {
          fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: isSelected ? '#FFF8EA' : '#2E433B',
        })
        .setOrigin(0.5);
      tBg.on('pointerdown', () => {
        audioManager.playUIClick();
        this.activeTab = tab.id;
        this.statusMessage = '';
        this.render();
        this.publishJournalState();
      });
      c.add([tBg, tLabel]);
    });

    // Đường phân tách dưới thanh tab
    c.add(this.scene.add.rectangle(0, tabY + 28, bookW - 48, 2, 0xd8b578, 0.78));

    const contentTop = tabY + 48;
    const contentLeft = -bookW / 2 + 38;
    const contentWidth = bookW - 76;

    // Nội dung theo từng mục trong 8 phần của Sổ tay
    switch (this.activeTab) {
      case 'locations':
        this.renderLocationsTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'photos':
        this.renderPhotosTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'architecture':
        this.renderArchitectureTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'evidence':
        this.renderEvidenceTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'artifacts':
        this.renderArtifactsTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'quests':
        this.renderQuestsTab(c, contentLeft, contentTop, bookW);
        break;
      case 'notes':
        this.renderNotesTab(c, contentLeft, contentTop, contentWidth);
        break;
      case 'progress':
        this.renderProgressTab(c, contentLeft, contentTop, contentWidth);
        break;
    }

    if (this.statusMessage) {
      c.add(
        this.scene.add
          .text(0, bookH / 2 - 26, this.statusMessage, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#1b6b45',
          })
          .setOrigin(0.5)
      );
    }
  }

  private renderLocationsTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    c.add(
      this.scene.add.text(left, top, `ĐỊA ĐIỂM DI SẢN ĐÃ KHÁM PHÁ (${this.ctx.exploredLocations.length} khu vực)`, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    // Hiển thị các chương đã mở khóa & khu vực đã đặt chân
    let y = top + 52;
    const visitedByChapter = new Map<string, ExploredLocationEntry[]>();
    for (const loc of this.ctx.exploredLocations) {
      const arr = visitedByChapter.get(loc.chapterId) ?? [];
      arr.push(loc);
      visitedByChapter.set(loc.chapterId, arr);
    }

    for (const ch of CHAPTER_DESCRIPTORS.slice(0, 4)) {
      const locs = visitedByChapter.get(ch.id) ?? [];
      const visited = locs.length > 0 || ch.id === this.ctx.currentChapterId;
      const card = this.scene.add
        .rectangle(left + width / 2, y + 62, width, 112, visited ? 0xf3ead4 : 0xeee8dc)
        .setStrokeStyle(2, visited ? HUE_PALETTE.gold : 0xc8bca8);
      c.add(card);

      c.add(
        this.scene.add.text(left + 20, y + 18, `${ch.title}  —  ${ch.era}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '19px',
          fontStyle: 'bold',
          color: visited ? HUE_PALETTE.darkWoodHex : '#7a6c5d',
        })
      );

      const zoneNames =
        locs.length > 0
          ? `Khu vực đã đi qua: ${locs.map((l) => l.zoneLabel).join(' • ')}`
          : ch.status === 'playable'
            ? 'Sẵn sàng khởi hành qua Bản đồ Thế giới.'
            : 'Đang chế tác mỹ thuật & tư liệu (chưa mở khóa).';

      c.add(
        this.scene.add.text(left + 20, y + 52, zoneNames, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: '#4e3b2e',
          wordWrap: { width: width - 40 },
        })
      );
      y += 128;
    }
  }

  private renderPhotosTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    c.add(
      this.scene.add.text(left, top, `BỘ SƯU TẬP ẢNH TƯ LIỆU ĐIỀN DÃ (${this.ctx.photos.length} ảnh)`, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    if (this.ctx.photos.length === 0) {
      c.add(
        this.scene.add.text(
          left,
          top + 60,
          'Chưa có ảnh tư liệu nào được ghi lại.\nHãy nhấn phím [C] khi đang khám phá Hoàng thành Huế hoặc Lăng Minh Mạng để chụp ảnh di tích!',
          {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '18px',
            color: '#5a4636',
            lineSpacing: 8,
          }
        )
      );
      return;
    }

    const colW = (width - 36) / 3;
    this.ctx.photos.slice(0, 6).forEach((p, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const px = left + col * (colW + 18) + colW / 2;
      const py = top + 150 + row * 225;

      c.add(this.scene.add.rectangle(px, py, colW, 200, 0xffffff).setStrokeStyle(2, HUE_PALETTE.gold));
      const thumbKey = p.zoneId.startsWith('ch02_') ? 'ch02_minh_lau' : 'arch_thaihoa_palace';
      if (this.scene.textures.exists(thumbKey)) {
        const img = this.scene.add.image(px, py - 24, thumbKey);
        const s = Math.min(200 / img.width, 105 / img.height);
        img.setScale(s);
        c.add(img);
      }
      c.add(
        this.scene.add
          .text(px, py + 54, p.zoneName, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: HUE_PALETTE.darkWoodHex,
          })
          .setOrigin(0.5)
      );
      c.add(
        this.scene.add
          .text(px, py + 78, `Ghi nhận: ${p.capturedAt}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '13px',
            color: '#6e5c4f',
          })
          .setOrigin(0.5)
      );
    });
  }

  private renderArchitectureTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    const discovered = ALL_HOTSPOTS.filter((h) => this.ctx.discoveredHotspotIds.includes(h.id));
    c.add(
      this.scene.add.text(
        left,
        top,
        `PHÁT HIỆN KIẾN TRÚC & ĐIỂM KHẢO SÁT (${discovered.length}/${ALL_HOTSPOTS.length})`,
        {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '26px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        }
      )
    );

    if (discovered.length === 0) {
      c.add(
        this.scene.add.text(
          left,
          top + 60,
          'Chưa có phát hiện kiến trúc nào.\nHãy tiến lại gần các vòng sáng vàng trong di tích và nhấn [E] để quan sát chi tiết!',
          { fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', color: '#5a4636', lineSpacing: 8 }
        )
      );
      return;
    }

    let y = top + 52;
    for (const hs of discovered.slice(0, 5)) {
      c.add(
        this.scene.add
          .rectangle(left + width / 2, y + 54, width, 96, 0xf8f3e5)
          .setStrokeStyle(1.5, HUE_PALETTE.gold)
      );
      c.add(
        this.scene.add.text(left + 18, y + 14, `${hs.name}  [Xác thực lịch sử]`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: HUE_PALETTE.jadeHex,
        })
      );
      c.add(
        this.scene.add.text(left + 18, y + 44, hs.summary, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: '#3a2a1e',
          wordWrap: { width: width - 36 },
        })
      );
      y += 108;
    }
  }

  private renderEvidenceTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    const allQuests = questEngine.getAllQuests();
    const collectedItems: Array<{ questTitle: string; desc: string }> = [];
    for (const q of allQuests) {
      for (const obj of q.def.objectives) {
        if (q.progress.collectedEvidenceIds.includes(obj.id) || q.progress.status === 'completed') {
          collectedItems.push({ questTitle: q.def.title, desc: obj.description });
        }
      }
    }

    c.add(
      this.scene.add.text(left, top, `CHỨNG CỨ LỊCH SỬ ĐÃ THU THẬP (${collectedItems.length} tư liệu)`, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    if (collectedItems.length === 0) {
      c.add(
        this.scene.add.text(
          left,
          top + 60,
          'Chưa có chứng cứ lịch sử nào được lưu.\nHãy nhận nhiệm vụ từ các NPC di sản và thực hiện khảo sát thực địa để thu thập chứng cứ!',
          { fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '18px', color: '#5a4636', lineSpacing: 8 }
        )
      );
      return;
    }

    let y = top + 52;
    for (const item of collectedItems.slice(0, 7)) {
      c.add(
        this.scene.add
          .rectangle(left + width / 2, y + 36, width, 64, 0xf3ead4)
          .setStrokeStyle(1.5, 0xc9b48d)
      );
      c.add(
        this.scene.add.text(left + 18, y + 12, `✓ ${item.desc}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#1b6b45',
        })
      );
      c.add(
        this.scene.add.text(left + 18, y + 38, `Thuộc chuyên đề: ${item.questTitle}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '13px',
          color: '#6b5344',
        })
      );
      y += 74;
    }
  }

  private renderArtifactsTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    c.add(
      this.scene.add.text(left, top, 'HỒ SƠ HIỆN VẬT & CHẤT LIỆU CUNG ĐÌNH HUẾ', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    const colW = (width - 24) / 2;
    ARTIFACT_CATALOG.forEach((art, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ax = left + col * (colW + 24);
      const ay = top + 54 + row * 250;
      const unlocked =
        this.ctx.discoveredHotspotIds.includes(art.unlockHotspot) ||
        this.ctx.completedMiniGames.length > 0;

      c.add(
        this.scene.add
          .rectangle(ax + colW / 2, ay + 112, colW, 224, unlocked ? 0xffffff : 0xefe9dd)
          .setStrokeStyle(2, unlocked ? HUE_PALETTE.gold : 0xc2b59b)
      );

      if (unlocked && this.scene.textures.exists(art.texture)) {
        const spr = this.scene.add.image(ax + 96, ay + 112, art.texture);
        const s = Math.min(140 / spr.width, 150 / spr.height);
        spr.setScale(s);
        c.add(spr);
      } else {
        c.add(
          this.scene.add
            .text(ax + 96, ay + 112, '?', {
              fontFamily: '"Times New Roman", serif',
              fontSize: '52px',
              fontStyle: 'bold',
              color: '#a89a84',
            })
            .setOrigin(0.5)
        );
      }

      c.add(
        this.scene.add.text(ax + 188, ay + 24, unlocked ? art.name : 'Hiện vật chưa giám định', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: unlocked ? HUE_PALETTE.darkWoodHex : '#7a6c5d',
          wordWrap: { width: colW - 210 },
        })
      );

      c.add(
        this.scene.add.text(ax + 188, ay + 66, unlocked ? art.desc : `Cách mở hồ sơ: ${art.unlockHint}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: '#4e3b2e',
          lineSpacing: 5,
          wordWrap: { width: colW - 210 },
        })
      );
    });
  }

  private renderQuestsTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    bookW: number
  ): void {
    const quests = questEngine.getAllQuests();
    if (this.selectedQuestIndex >= quests.length) this.selectedQuestIndex = 0;

    // Đường gấp giữa hai trang sổ
    c.add(this.scene.add.rectangle(0, top + 310, 3, 620, 0xc8b89a, 0.85));

    const leftW = bookW / 2 - 76;
    c.add(
      this.scene.add.text(left, top, `DANH SÁCH NHIỆM VỤ (${quests.length} chuyên đề)`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    let rowY = top + 34;
    quests.slice(0, 7).forEach((q, idx) => {
      const isSelected = idx === this.selectedQuestIndex;
      const badge = STATUS_DISPLAY[q.progress.status];
      const cardBg = this.scene.add
        .rectangle(left + leftW / 2, rowY + 34, leftW, 70, isSelected ? 0xf0e4c8 : 0xf9f5eb)
        .setStrokeStyle(isSelected ? 3 : 1.5, isSelected ? HUE_PALETTE.gold : 0xd0c1a3)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      cardBg.on('pointerdown', () => {
        audioManager.playUIClick();
        this.selectedQuestIndex = idx;
        this.render();
      });

      const titleTxt = this.scene.add.text(left + 14, rowY + 10, `${idx + 1}. ${q.def.title}`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: HUE_PALETTE.darkWoodHex,
      });
      const shortTxt = this.scene.add.text(left + 14, rowY + 38, q.def.objectiveShort, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '13px',
        color: '#5a4636',
        wordWrap: { width: leftW - 145 },
      });
      const statusBadge = this.scene.add
        .text(left + leftW - 12, rowY + 12, badge.label, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#FFFFFF',
          backgroundColor: badge.color,
          padding: { x: 7, y: 3 },
        })
        .setOrigin(1, 0);

      c.add([cardBg, titleTxt, shortTxt, statusBadge]);
      rowY += 78;
    });

    // Trang phải: chi tiết nhiệm vụ đang chọn
    const selected = quests[this.selectedQuestIndex];
    if (!selected) return;

    const rightX = 36;
    const rightW = bookW / 2 - 74;
    const badge = STATUS_DISPLAY[selected.progress.status];

    c.add(
      this.scene.add.text(rightX, top, selected.def.title, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: rightW - 140 },
      })
    );
    c.add(
      this.scene.add
        .text(rightX + rightW, top + 6, badge.label, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#FFFFFF',
          backgroundColor: badge.color,
          padding: { x: 10, y: 4 },
        })
        .setOrigin(1, 0)
    );

    let ry = top + 56;
    c.add(
      this.scene.add.text(rightX, ry, selected.def.narrativeIntro, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: '#4e3b2e',
        wordWrap: { width: rightW },
        lineSpacing: 4,
      })
    );
    ry += 76;

    c.add(
      this.scene.add.text(rightX, ry, 'MỤC TIÊU THỰC ĐỊA:', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );
    ry += 28;

    for (const obj of selected.def.objectives) {
      const done =
        selected.progress.collectedEvidenceIds.includes(obj.id) ||
        selected.progress.status === 'completed';
      c.add(
        this.scene.add.text(rightX + 8, ry, `${done ? '☑' : '☐'} ${obj.description}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: done ? HUE_PALETTE.jadeHex : HUE_PALETTE.darkWoodHex,
          wordWrap: { width: rightW - 16 },
        })
      );
      ry += 34;
    }

    ry += 12;
    if (selected.progress.status === 'completed') {
      c.add(
        this.scene.add
          .rectangle(rightX + rightW / 2, ry + 66, rightW, 132, 0xe8f3ec)
          .setStrokeStyle(2, HUE_PALETTE.jade)
      );
      c.add(
        this.scene.add.text(
          rightX + 14,
          ry + 12,
          `✓ ĐÃ HOÀN THÀNH (Không cần làm lại • Không cộng trùng thưởng)`,
          {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
            color: HUE_PALETTE.jadeHex,
          }
        )
      );
      c.add(
        this.scene.add.text(rightX + 14, ry + 40, selected.def.educationalFeedback, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '14px',
          color: HUE_PALETTE.darkWoodHex,
          wordWrap: { width: rightW - 28 },
          lineSpacing: 4,
        })
      );
    } else {
      const hint = questEngine.getMissingObjectiveHint(selected.def.id);
      c.add(
        this.scene.add.text(rightX, ry, `Gợi ý tiếp theo: ${hint}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'italic',
          color: HUE_PALETTE.violetHex,
          wordWrap: { width: rightW },
        })
      );
    }

    const mgMeta = QUEST_TO_MINIGAME[selected.def.id];
    if (mgMeta) {
      const btnY = top + 565;
      const mgBtn = this.scene.add
        .rectangle(rightX + 215, btnY, 430, 48, HUE_PALETTE.vermilion)
        .setStrokeStyle(2, HUE_PALETTE.goldBright)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      const mgLbl = this.scene.add
        .text(rightX + 215, btnY, mgMeta.label, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#fff8ea',
        })
        .setOrigin(0.5);
      mgBtn.on('pointerdown', () => {
        audioManager.playUIClick();
        gameEvents.emit(GAME_EVENTS.MINIGAME_LAUNCH, mgMeta.id);
      });
      c.add([mgBtn, mgLbl]);
    }
  }

  private renderNotesTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    c.add(
      this.scene.add.text(left, top, `NHẬT KÝ SUY NGẪM CÁ NHÂN (${this.ctx.reflectionNotes.length} ghi chú)`, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    c.add(
      this.scene.add.text(
        left,
        top + 38,
        'Ghi lại cảm nhận và bài học lịch sử của em (lưu cục bộ trên máy, chỉ hiển thị khi xuất báo cáo cho giáo viên):',
        { fontFamily: '"Segoe UI", system-ui, sans-serif', fontSize: '15px', color: '#5a4636' }
      )
    );

    // Các nút gợi ý ghi nhanh + nút tự viết ghi chú tùy chỉnh
    let qy = top + 78;
    QUICK_REFLECTION_PROMPTS.forEach((promptText, idx) => {
      const btn = this.scene.add
        .rectangle(left + width / 2, qy + 22, width, 44, 0xf3ead4)
        .setStrokeStyle(1.5, HUE_PALETTE.gold)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      const txt = this.scene.add.text(left + 16, qy + 11, `+ Lưu cảm nhận mẫu ${idx + 1}: "${promptText}"`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: HUE_PALETTE.darkWoodHex,
      });
      btn.on('pointerdown', () => {
        audioManager.playDiscoveryChime();
        this.ctx.onAddReflectionNote(promptText);
        this.statusMessage = '✓ Đã lưu ghi chú suy ngẫm vào IndexedDB!';
        this.render();
      });
      c.add([btn, txt]);
      qy += 52;
    });

    // Nút tự nhập cảm nhận bằng hộp thoại chuẩn trình duyệt (không thu thập thông tin cá nhân)
    const customBtn = this.scene.add
      .rectangle(left + 185, qy + 26, 370, 46, HUE_PALETTE.jade)
      .setStrokeStyle(2, HUE_PALETTE.goldBright)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    const customLbl = this.scene.add
      .text(left + 185, qy + 26, '✎ Tự viết ghi chú suy ngẫm mới', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#fff8ea',
      })
      .setOrigin(0.5);
    customBtn.on('pointerdown', () => {
      audioManager.playUIClick();
      const input = typeof window !== 'undefined' ? window.prompt('Nhập cảm nhận học tập của em (không ghi thông tin cá nhân nhạy cảm):') : null;
      if (input && input.trim().length > 0) {
        this.ctx.onAddReflectionNote(input.trim().slice(0, 240));
        this.statusMessage = '✓ Đã lưu ghi chú cá nhân của em vào Sổ tay!';
        this.render();
      }
    });
    c.add([customBtn, customLbl]);

    // Danh sách ghi chú đã lưu
    let listY = qy + 68;
    if (this.ctx.reflectionNotes.length === 0) {
      c.add(
        this.scene.add.text(left, listY + 12, 'Chưa có ghi chú suy ngẫm nào. Hãy chọn một cảm nhận mẫu hoặc tự viết cảm nhận ở trên!', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'italic',
          color: '#7a6554',
        })
      );
      return;
    }

    for (const note of this.ctx.reflectionNotes.slice(-4).reverse()) {
      c.add(
        this.scene.add
          .rectangle(left + width / 2, listY + 32, width, 56, 0xffffff)
          .setStrokeStyle(1.5, 0xc9b48d)
      );
      c.add(
        this.scene.add.text(left + 18, listY + 14, `"${note.text}"`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: HUE_PALETTE.darkWoodHex,
          wordWrap: { width: width - 190 },
        })
      );
      c.add(
        this.scene.add
          .text(left + width - 16, listY + 18, note.createdAt.slice(0, 10), {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '13px',
            color: '#7a6554',
          })
          .setOrigin(1, 0)
      );
      listY += 66;
    }
  }

  private renderProgressTab(
    c: Phaser.GameObjects.Container,
    left: number,
    top: number,
    width: number
  ): void {
    const allQuests = questEngine.getAllQuests();
    const completedCount = allQuests.filter((q) => q.progress.status === 'completed').length;

    c.add(
      this.scene.add.text(left, top, 'TỔNG QUAN TIẾN ĐỘ HỌC TẬP & LƯU TRỮ CỤC BỘ', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    const metrics = [
      { label: 'Khu vực đã khám phá', value: `${this.ctx.exploredLocations.length} khu vực` },
      { label: 'Phát hiện kiến trúc', value: `${this.ctx.discoveredHotspotIds.length} / ${ALL_HOTSPOTS.length}` },
      { label: 'Ảnh tư liệu điền dã', value: `${this.ctx.photos.length} ảnh` },
      { label: 'Mini-game hoàn thành', value: `${this.ctx.completedMiniGames.length} / 7` },
      { label: 'Nhiệm vụ hoàn thành', value: `${completedCount} / ${allQuests.length}` },
      { label: 'Ghi chú suy ngẫm', value: `${this.ctx.reflectionNotes.length} ghi chú` },
    ];

    const cardW = (width - 36) / 3;
    metrics.forEach((m, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = left + col * (cardW + 18) + cardW / 2;
      const cy = top + 115 + row * 130;
      c.add(this.scene.add.rectangle(cx, cy, cardW, 108, 0xffffff).setStrokeStyle(2, HUE_PALETTE.gold));
      c.add(
        this.scene.add
          .text(cx, cy - 22, m.label, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '15px',
            color: '#6b5344',
          })
          .setOrigin(0.5)
      );
      c.add(
        this.scene.add
          .text(cx, cy + 16, m.value, {
            fontFamily: '"Times New Roman", "Segoe UI", serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: HUE_PALETTE.vermilionHex,
          })
          .setOrigin(0.5)
      );
    });

    // Nút Lưu thủ công & Nút Xuất báo cáo Giáo viên
    const btnY = top + 395;
    const saveBtn = this.scene.add
      .rectangle(left + 215, btnY, 430, 58, HUE_PALETTE.jade)
      .setStrokeStyle(2, HUE_PALETTE.goldBright)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    const saveLbl = this.scene.add
      .text(left + 215, btnY, 'Lưu tiến trình thủ công ngay (IndexedDB)', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fff8ea',
      })
      .setOrigin(0.5);
    saveBtn.on('pointerdown', async () => {
      audioManager.playDiscoveryChime();
      await this.ctx.onManualSave();
      this.statusMessage = '✓ Đã lưu toàn bộ tiến trình thủ công vào IndexedDB!';
      this.render();
    });

    const exportBtn = this.scene.add
      .rectangle(left + 695, btnY, 470, 58, HUE_PALETTE.vermilion)
      .setStrokeStyle(2, HUE_PALETTE.goldBright)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    const exportLbl = this.scene.add
      .text(left + 695, btnY, 'Xuất Báo cáo Học tập cho Giáo viên (.html)', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fff8ea',
      })
      .setOrigin(0.5);
    exportBtn.on('pointerdown', async () => {
      audioManager.playDiscoveryChime();
      await this.ctx.onManualSave();
      const saved = await saveSystem.loadAdventure();
      if (saved) {
        const report = triggerTeacherReportDownload(
          saved,
          questEngine.getAllQuests().map((q) => q.def)
        );
        (window as unknown as Record<string, unknown>).__LAST_TEACHER_REPORT__ = report;
        this.statusMessage = `✓ Đã xuất báo cáo học tập cho giáo viên (${report.completedQuestsCount}/${report.totalQuestsCount} nhiệm vụ, ${report.reflectionNotesCount} ghi chú)!`;
        this.render();
      }
    });

    c.add([saveBtn, saveLbl, exportBtn, exportLbl]);

    // Cam kết bảo vệ quyền riêng tư học sinh
    c.add(
      this.scene.add
        .rectangle(left + width / 2, top + 515, width, 96, 0xeef5f0)
        .setStrokeStyle(2, HUE_PALETTE.jade)
    );
    c.add(
      this.scene.add.text(
        left + 20,
        top + 482,
        'CAM KẾT BẢO VỆ QUYỀN RIÊNG TƯ HỌC SINH:\nToàn bộ dữ liệu lưu (vị trí, nhiệm vụ, ảnh tư liệu, nhật ký suy ngẫm) được lưu phiên bản hóa (v2) ngay trong IndexedDB trên máy cục bộ. Trò chơi KHÔNG thu thập họ tên thật, email hay gửi dữ liệu ra máy chủ bên ngoài.',
        {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '14px',
          color: '#204a36',
          lineSpacing: 5,
          wordWrap: { width: width - 40 },
        }
      )
    );
  }

  private publishJournalState(): void {
    (window as unknown as Record<string, unknown>).__HUE_JOURNAL_STATE__ = {
      open: this.visible,
      activeTab: this.activeTab,
      tabsCount: JOURNAL_TABS.length,
      reflectionNotesCount: this.ctx?.reflectionNotes.length ?? 0,
      exploredLocationsCount: this.ctx?.exploredLocations.length ?? 0,
    };
  }
}
