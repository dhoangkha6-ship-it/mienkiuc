import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import type { QuestStatus } from '../../content/types';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { questEngine } from '../../systems/QuestEngine';
import { audioManager } from '../audio/AudioManager';

const QUEST_TO_MINIGAME: Record<string, { id: string; label: string }> = {
  q01_bi_mat_nam_loi_di: { id: 'mg_hidden_object', label: 'Mở Mini-game: Tìm chi tiết Ngọ Môn' },
  q02_nguoi_tho_cung_dinh: { id: 'mg_pattern_restoration', label: 'Mở Mini-game: Phục chế Gốm & Pháp lam' },
  q03_khong_gian_quyen_luc: { id: 'mg_artifact_investigation', label: 'Mở Mini-game: Soi Hiện vật Di sản' },
  q04_dau_vet_thoi_gian: { id: 'mg_historical_timeline', label: 'Mở Mini-game: Dòng thời gian Lịch sử' },
  q05_bao_ve_hoang_cung: { id: 'mg_architecture_reconstruction', label: 'Mở Mini-game: Phục dựng Ngọ Môn' },
  q06_goc_nhin_nha_nghien_cuu: { id: 'mg_photo_hunt', label: 'Mở Mini-game: Săn ảnh Kiến trúc' },
  q_ch02_03_bo_cuc_hieu_lang: { id: 'mg_axial_symmetry', label: 'Mở Mini-game: Kiến tạo Trục Thần Đạo' },
};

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

export class FieldJournalOverlay {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container | null = null;
  private selectedIndex = 0;
  private visible = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public isOpen(): boolean {
    return this.visible;
  }

  public open(photos: CapturedPhotoEntry[], onClose: () => void): void {
    this.visible = true;
    this.render(photos, onClose);
  }

  public close(): void {
    this.visible = false;
    this.container?.destroy();
    this.container = null;
  }

  private render(photos: CapturedPhotoEntry[], onClose: () => void): void {
    this.container?.destroy();

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const bookW = 1520;
    const bookH = 840;

    const c = this.scene.add.container(cx, cy).setScrollFactor(0).setDepth(9600);

    // Nền tối mờ
    const backdrop = this.scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x120d0b, 0.78)
      .setInteractive();

    // Bìa vải gấm tím Huế & gáy sổ
    const cover = this.scene.add
      .rectangle(0, 0, bookW + 28, bookH + 28, HUE_PALETTE.violet, 1)
      .setStrokeStyle(4, HUE_PALETTE.gold, 1);

    // Hai trang giấy dó ngà ấm
    const leftPage = this.scene.add
      .rectangle(-bookW / 4 - 4, 0, bookW / 2 - 12, bookH - 12, HUE_PALETTE.ivory, 1)
      .setStrokeStyle(2, 0xcab58f, 1);
    const rightPage = this.scene.add
      .rectangle(bookW / 4 + 4, 0, bookW / 2 - 12, bookH - 12, 0xf7f1e1, 1)
      .setStrokeStyle(2, 0xcab58f, 1);
    const spine = this.scene.add.rectangle(0, 0, 12, bookH + 10, 0x4b3352, 1);

    c.add([backdrop, cover, leftPage, rightPage, spine]);

    // Tiêu đề trang trái
    const leftX = -bookW / 2 + 42;
    const topY = -bookH / 2 + 34;

    c.add(
      this.scene.add.text(leftX, topY, 'SỔ TAY THỰC ĐỊA — CHƯƠNG 01', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
    );

    const quests = questEngine.getAllQuests();
    const completedCount = questEngine.getCompletedCount();
    c.add(
      this.scene.add.text(
        leftX,
        topY + 40,
        `Hoàng thành Huế • Hoàn thành: ${completedCount}/${quests.length} nhiệm vụ • Ảnh thực địa: ${photos.length}`,
        {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#6b5344',
        }
      )
    );

    // Danh sách 6 nhiệm vụ bên trang trái
    let rowY = topY + 102;
    quests.forEach((item, idx) => {
      const isSelected = idx === this.selectedIndex;
      const badge = STATUS_DISPLAY[item.progress.status];
      const cardW = bookW / 2 - 84;
      const cardH = 92;

      const cardBg = this.scene.add
        .rectangle(leftX + cardW / 2, rowY + cardH / 2, cardW, cardH, isSelected ? 0xe9dbc0 : 0xfbf7ec, 1)
        .setStrokeStyle(isSelected ? 3 : 1.5, isSelected ? HUE_PALETTE.vermilion : 0xcab58f, 1)
        .setInteractive({ useHandCursor: true });

      cardBg.on('pointerdown', () => {
        audioManager.playUIClick();
        this.selectedIndex = idx;
        this.render(photos, onClose);
      });

      const titleTxt = this.scene.add.text(leftX + 16, rowY + 14, `${idx + 1}. ${item.def.title}`, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: item.progress.status === 'locked' ? '#78716c' : HUE_PALETTE.darkWoodHex,
      });

      const shortTxt = this.scene.add.text(leftX + 16, rowY + 46, item.def.objectiveShort, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        color: '#5c4738',
        wordWrap: { width: cardW - 150 },
      });

      const statusBadge = this.scene.add
        .text(leftX + cardW - 14, rowY + 16, badge.label, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#FFFFFF',
          backgroundColor: badge.color,
          padding: { x: 8, y: 4 },
        })
        .setOrigin(1, 0);

      c.add([cardBg, titleTxt, shortTxt, statusBadge]);
      rowY += 104;
    });

    // Trang phải: Chi tiết nhiệm vụ đang chọn + Hồ sơ Sổ tay + Ảnh đã chụp
    const selected = quests[this.selectedIndex];
    if (selected) {
      const rightX = 42;
      const rightW = bookW / 2 - 84;
      const badge = STATUS_DISPLAY[selected.progress.status];

      c.add(
        this.scene.add.text(rightX, topY, selected.def.title, {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: HUE_PALETTE.darkWoodHex,
        })
      );

      c.add(
        this.scene.add
          .text(rightX + rightW, topY + 6, badge.label, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#FFFFFF',
            backgroundColor: badge.color,
            padding: { x: 10, y: 5 },
          })
          .setOrigin(1, 0)
      );

      let ry = topY + 52;
      c.add(
        this.scene.add.text(rightX, ry, selected.def.narrativeIntro, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          color: '#4e3b2e',
          wordWrap: { width: rightW },
          lineSpacing: 4,
        })
      );
      ry += 78;

      // Mục tiêu thực địa
      c.add(
        this.scene.add.text(rightX, ry, 'MỤC TIÊU THỰC ĐỊA:', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        })
      );
      ry += 28;

      for (const obj of selected.def.objectives) {
        const done =
          selected.progress.status === 'completed' ||
          selected.progress.collectedEvidenceIds.includes(obj.id);
        const mark = done ? '✓' : '○';
        c.add(
          this.scene.add.text(rightX + 8, ry, `${mark}  ${obj.description}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '16px',
            fontStyle: done ? 'bold' : 'normal',
            color: done ? HUE_PALETTE.jadeHex : HUE_PALETTE.darkWoodHex,
            wordWrap: { width: rightW - 16 },
          })
        );
        ry += 34;
      }

      ry += 12;
      if (selected.progress.status === 'locked') {
        c.add(
          this.scene.add.text(
            rightX,
            ry,
            '🔒 Nhiệm vụ này sẽ tự động mở khóa sau khi em hoàn thành nhiệm vụ "Bí mật năm lối đi".',
            {
              fontFamily: '"Segoe UI", system-ui, sans-serif',
              fontSize: '16px',
              fontStyle: 'bold',
              color: '#78716c',
              wordWrap: { width: rightW },
            }
          )
        );
      } else if (selected.progress.status === 'completed') {
        const jr = selected.def.journalRecord;
        const box = this.scene.add
          .rectangle(rightX + rightW / 2, ry + 86, rightW, 172, 0xe8f3ec, 1)
          .setStrokeStyle(2, HUE_PALETTE.jade, 0.9);
        c.add(box);
        c.add(
          this.scene.add.text(rightX + 16, ry + 14, `HỒ SƠ ĐÃ LƯU: ${jr.title}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: HUE_PALETTE.jadeHex,
          })
        );
        c.add(
          this.scene.add.text(rightX + 16, ry + 42, `${selected.def.educationalFeedback}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '15px',
            color: HUE_PALETTE.darkWoodHex,
            wordWrap: { width: rightW - 32 },
            lineSpacing: 4,
          })
        );
      } else {
        const hint = questEngine.getMissingObjectiveHint(selected.def.id);
        c.add(
          this.scene.add.text(rightX, ry, `Gợi ý tiếp theo: ${hint}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '16px',
            fontStyle: 'italic',
            color: HUE_PALETTE.violetHex,
            wordWrap: { width: rightW },
          })
        );
      }

      // Nút mở Mini-game tương tác gắn với nhiệm vụ đang chọn
      const mgMeta = QUEST_TO_MINIGAME[selected.def.id];
      if (mgMeta) {
        const mgBtn = this.scene.add
          .rectangle(rightX + 205, bookH / 2 - 28, 410, 42, HUE_PALETTE.jade, 0.96)
          .setStrokeStyle(2, HUE_PALETTE.goldBright)
          .setInteractive({ useHandCursor: true });
        const mgTxt = this.scene.add
          .text(rightX + 205, bookH / 2 - 28, mgMeta.label, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#FFFFFF',
          })
          .setOrigin(0.5);

        mgBtn.on('pointerdown', () => {
          audioManager.playUIClick();
          this.close();
          onClose();
          gameEvents.emit(GAME_EVENTS.MINIGAME_LAUNCH, mgMeta.id);
        });
        c.add([mgBtn, mgTxt]);
      }

      // Nguồn sử liệu kiểm chứng
      const cites = selected.def.citations.map((ct) => `[${ct.code}] ${ct.label}`).join(' • ');
      c.add(
        this.scene.add.text(rightX, bookH / 2 - 110, `Nguồn di sản: ${cites}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '14px',
          color: '#6b5344',
          wordWrap: { width: rightW },
        })
      );

      // Thư viện ảnh chụp thực địa
      const photoSummary =
        photos.length > 0
          ? `Ảnh thực địa đã lưu (${photos.length}): ${photos.map((p) => p.zoneName).join(' • ')}`
          : 'Ảnh thực địa: Nhấn [C] trong quá trình khám phá để lưu ảnh vào Sổ tay.';
      c.add(
        this.scene.add.text(rightX, bookH / 2 - 74, photoSummary, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: HUE_PALETTE.riverBlueHex,
          wordWrap: { width: rightW },
        })
      );
    }

    // Nút đóng Sổ tay
    const closeBtn = this.scene.add
      .rectangle(bookW / 2 - 110, bookH / 2 - 28, 175, 42, HUE_PALETTE.darkWood, 0.94)
      .setStrokeStyle(2, HUE_PALETTE.gold)
      .setInteractive({ useHandCursor: true });
    const closeTxt = this.scene.add
      .text(bookW / 2 - 110, bookH / 2 - 28, 'Đóng Sổ tay [J]', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    closeBtn.on('pointerdown', () => {
      audioManager.playUIClick();
      this.close();
      onClose();
    });

    c.add([closeBtn, closeTxt]);
    this.container = c;
  }
}
