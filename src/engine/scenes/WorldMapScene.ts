import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE, type CharacterId } from '../../config/qualityPresets';
import {
  CHAPTER_DESCRIPTORS,
  getChapterDescriptor,
  type ChapterDescriptor,
} from '../../content/chapters/chapterRegistry';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { questEngine } from '../../systems/QuestEngine';
import { audioManager } from '../audio/AudioManager';
import { UIButton } from '../ui/UIButton';

export interface WorldMapInitData {
  characterId: CharacterId;
  currentChapterId: string;
  returnScene?: string;
}

export class WorldMapScene extends Phaser.Scene {
  private characterId: CharacterId = 'minh_khoi';
  private currentChapterId = 'ch01_hoang_thanh';
  private returnScene: string | null = null;
  private selectedChapter!: ChapterDescriptor;

  private pinHighlights = new Map<string, Phaser.GameObjects.Arc>();
  private panelTitle!: Phaser.GameObjects.Text;
  private panelEra!: Phaser.GameObjects.Text;
  private panelSubtitle!: Phaser.GameObjects.Text;
  private panelDesc!: Phaser.GameObjects.Text;
  private panelFocus!: Phaser.GameObjects.Text;
  private panelStatusBadge!: Phaser.GameObjects.Text;
  private panelProgressText!: Phaser.GameObjects.Text;
  private travelBtnContainer!: Phaser.GameObjects.Container;
  private upcomingNotice!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.WORLD_MAP);
  }

  init(data: WorldMapInitData): void {
    this.characterId = data?.characterId ?? 'minh_khoi';
    this.currentChapterId = data?.currentChapterId ?? 'ch01_hoang_thanh';
    this.returnScene = data?.returnScene ?? null;
    this.selectedChapter = getChapterDescriptor(this.currentChapterId);
    this.pinHighlights.clear();
  }

  create(): void {
    this.scene.bringToTop();
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, true);

    // Nền bản đồ minh họa Sông Hương & Di sản Huế
    if (this.textures.exists('hue_world_map')) {
      const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'hue_world_map');
      const scale = Math.max(GAME_WIDTH / bg.width, GAME_HEIGHT / bg.height);
      bg.setScale(scale);
    } else {
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, HUE_PALETTE.ivory);
    }

    // Lớp viền nhẹ phía trên và dưới để thanh tiêu đề nổi bật
    this.add.rectangle(GAME_WIDTH / 2, 48, GAME_WIDTH, 96, HUE_PALETTE.darkWood, 0.92).setDepth(50);
    this.add.rectangle(GAME_WIDTH / 2, 96, GAME_WIDTH, 3, HUE_PALETTE.gold, 0.95).setDepth(51);

    this.add
      .text(44, 24, 'BẢN ĐỒ HÀNH TRÌNH DI SẢN HUẾ — SÔNG HƯƠNG', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldHex,
      })
      .setDepth(52);

    this.add
      .text(44, 60, 'Chọn di tích trên bản đồ để khởi hành. Di chuyển giữa các di tích xa bằng chuyến đi minh họa (không đi bộ vượt sông).', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: '#eadcc3',
      })
      .setDepth(52);

    if (this.returnScene) {
      new UIButton(this, {
        x: GAME_WIDTH - 145,
        y: 48,
        width: 220,
        height: 46,
        fontSize: 16,
        label: 'Quay lại khám phá [Esc]',
        onClick: () => this.closeWorldMap(),
      }).setDepth(60);
    }

    // Dựng ghim cho cả 10 chương trên bản đồ (vùng bản đồ bên trái, bảng thông tin bên phải)
    for (const ch of CHAPTER_DESCRIPTORS) {
      this.createChapterPin(ch);
    }

    // Bảng thông tin chi tiết điểm đến bên phải
    this.buildSidePanel();
    this.selectChapter(this.selectedChapter);

    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.returnScene) this.closeWorldMap();
    });

    this.publishState();
  }

  private createChapterPin(ch: ChapterDescriptor): void {
    // Dịch tọa độ bản đồ nhẹ sang trái một chút nếu nằm vùng panel phải (x > 1360)
    const pinX = Math.min(ch.mapX, 1345);
    const pinY = Phaser.Math.Clamp(ch.mapY, 145, 990);
    const isPlayable = ch.status === 'playable';

    const ring = this.add
      .circle(pinX, pinY, isPlayable ? 28 : 19, ch.accentColor, 0.22)
      .setStrokeStyle(isPlayable ? 3 : 2, isPlayable ? HUE_PALETTE.gold : 0x8b7e74)
      .setDepth(30);
    this.pinHighlights.set(ch.id, ring);

    if (isPlayable) {
      this.tweens.add({
        targets: ring,
        scaleX: 1.24,
        scaleY: 1.24,
        alpha: 0.55,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const core = this.add
      .circle(pinX, pinY, isPlayable ? 18 : 13, isPlayable ? ch.accentColor : 0x5c534c, 0.96)
      .setStrokeStyle(2.5, isPlayable ? 0xfff5db : 0xc7bba8)
      .setDepth(32)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(pinX, pinY, String(ch.order).padStart(2, '0'), {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: isPlayable ? '14px' : '11px',
        fontStyle: 'bold',
        color: '#fff8ea',
      })
      .setOrigin(0.5)
      .setDepth(33);

    // Nhãn tên di tích gọn gàng dưới ghim
    const tagBg = this.add
      .rectangle(pinX, pinY + 32, isPlayable ? 170 : 138, 24, HUE_PALETTE.darkWood, isPlayable ? 0.9 : 0.72)
      .setStrokeStyle(1, isPlayable ? HUE_PALETTE.gold : 0x8a7d6d)
      .setDepth(31);

    this.add
      .text(pinX, pinY + 32, ch.shortTitle, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: isPlayable ? '13px' : '11px',
        fontStyle: isPlayable ? 'bold' : 'normal',
        color: isPlayable ? '#f9e7b2' : '#d8cfc0',
      })
      .setOrigin(0.5)
      .setDepth(32);

    core.on('pointerdown', () => {
      audioManager.playUIClick();
      this.selectChapter(ch);
    });
    tagBg.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      audioManager.playUIClick();
      this.selectChapter(ch);
    });
  }

  private buildSidePanel(): void {
    const panelX = 1655;
    const panelY = 585;
    const panelW = 470;
    const panelH = 910;

    this.add
      .rectangle(panelX, panelY, panelW, panelH, HUE_PALETTE.ivory, 0.96)
      .setStrokeStyle(3, HUE_PALETTE.gold)
      .setDepth(40);

    const left = panelX - panelW / 2 + 26;

    this.panelStatusBadge = this.add
      .text(left, 155, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#1b6b45',
      })
      .setDepth(42);

    this.panelTitle = this.add
      .text(left, 190, '', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
        wordWrap: { width: panelW - 52 },
      })
      .setDepth(42);

    this.panelEra = this.add
      .text(left, 265, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#6b5344',
      })
      .setDepth(42);

    this.panelSubtitle = this.add
      .text(left, 298, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#2b1e16',
        wordWrap: { width: panelW - 52 },
      })
      .setDepth(42);

    this.panelDesc = this.add
      .text(left, 365, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        color: '#3b2d23',
        lineSpacing: 6,
        wordWrap: { width: panelW - 52 },
      })
      .setDepth(42);

    this.add
      .text(left, 535, 'TRỌNG TÂM HỌC TẬP:', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      })
      .setDepth(42);

    this.panelFocus = this.add
      .text(left, 562, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: '#2d211a',
        lineSpacing: 5,
        wordWrap: { width: panelW - 52 },
      })
      .setDepth(42);

    this.panelProgressText = this.add
      .text(left, 675, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#1b6b45',
        wordWrap: { width: panelW - 52 },
      })
      .setDepth(42);

    // Chú thích phân loại 10 chương
    this.add
      .text(
        left,
        740,
        'Lưu ý: 10 chương là hành trình trải nghiệm trong trò chơi (không phải bảng phân loại chính thức của UNESCO). Mỗi chương được chế tác mỹ thuật riêng từng giai đoạn.',
        {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '13px',
          color: '#6e5c4f',
          lineSpacing: 4,
          wordWrap: { width: panelW - 52 },
        }
      )
      .setDepth(42);

    this.travelBtnContainer = this.add.container(0, 0).setDepth(45);
    const travelBtn = new UIButton(this, {
      x: panelX,
      y: 940,
      width: 390,
      height: 62,
      fontSize: 20,
      label: 'Khởi hành tới di tích →',
      onClick: () => this.travelToSelectedChapter(),
    });
    this.travelBtnContainer.add(travelBtn);

    this.upcomingNotice = this.add
      .text(panelX, 940, 'Đang chế tác mỹ thuật 2D & thẩm định tư liệu\n(Sẽ mở khóa ở bản mở rộng kế tiếp)', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#7a6554',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(45);
  }

  private selectChapter(ch: ChapterDescriptor): void {
    this.selectedChapter = ch;

    for (const [id, ring] of this.pinHighlights.entries()) {
      const isSelected = id === ch.id;
      ring.setStrokeStyle(isSelected ? 4 : 2.5, isSelected ? 0xffffff : HUE_PALETTE.gold);
    }

    const isPlayable = ch.status === 'playable';
    const isCurrent = ch.id === this.currentChapterId;

    this.panelStatusBadge.setText(
      isPlayable
        ? isCurrent
          ? '● ĐANG CÓ MẶT TẠI DI TÍCH NÀY'
          : '★ SẴN SÀNG KHÁM PHÁ (BẢN ĐẦY ĐỦ)'
        : '◌ ĐANG HOÀN THIỆN MỸ THUẬT & TƯ LIỆU'
    );
    this.panelStatusBadge.setColor(isPlayable ? '#1b6b45' : '#7a6554');

    this.panelTitle.setText(ch.title);
    this.panelEra.setText(`Niên đại / Địa điểm: ${ch.era}`);
    this.panelSubtitle.setText(ch.subtitle);
    this.panelDesc.setText(ch.description);
    this.panelFocus.setText(ch.learningFocus);

    if (isPlayable) {
      const chQuests = questEngine.getAllQuests().filter((q) => q.def.chapterId === ch.id);
      const doneCount = chQuests.filter((q) => q.progress.status === 'completed').length;
      this.panelProgressText.setText(
        chQuests.length > 0
          ? `Tiến độ nhiệm vụ chương này: ${doneCount}/${chQuests.length} hoàn thành`
          : 'Chưa có dữ liệu nhiệm vụ'
      );
      this.travelBtnContainer.setVisible(true);
      this.upcomingNotice.setVisible(false);
    } else {
      this.panelProgressText.setText('Tiến độ: Chưa mở khóa');
      this.travelBtnContainer.setVisible(false);
      this.upcomingNotice.setVisible(true);
    }

    this.publishState();
  }

  private travelToSelectedChapter(): void {
    if (this.selectedChapter.status !== 'playable') return;
    audioManager.playDiscoveryChime();

    // Đóng cảnh khám phá cũ nếu đang tạm dừng
    if (this.returnScene && this.scene.isActive(this.returnScene)) {
      this.scene.stop(this.returnScene);
    } else if (this.returnScene && this.scene.isPaused(this.returnScene)) {
      this.scene.stop(this.returnScene);
    }
    if (this.scene.isActive(SCENE_KEYS.HUD)) {
      this.scene.stop(SCENE_KEYS.HUD);
    }

    this.scene.start(SCENE_KEYS.CHAPTER_TRANSITION, {
      characterId: this.characterId,
      chapterId: this.selectedChapter.id,
      mapId: this.selectedChapter.defaultMapId,
      spawnName: this.selectedChapter.defaultSpawnName,
    });
  }

  private closeWorldMap(): void {
    if (!this.returnScene) return;
    audioManager.playUIClick();
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
    this.scene.resume(this.returnScene);
    this.scene.stop(SCENE_KEYS.WORLD_MAP);
  }

  private publishState(): void {
    (window as unknown as Record<string, unknown>).__HUE_WORLDMAP_STATE__ = {
      active: true,
      selectedChapterId: this.selectedChapter.id,
      playableChapters: CHAPTER_DESCRIPTORS.filter((c) => c.status === 'playable').map((c) => c.id),
      totalChapters: CHAPTER_DESCRIPTORS.length,
    };
  }
}
