import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE, type CharacterId, type PlayMode } from '../../config/qualityPresets';
import { questEngine } from '../../systems/QuestEngine';
import { saveSystem } from '../../systems/SaveSystem';
import { UIButton } from '../ui/UIButton';

export class CharacterSelectScene extends Phaser.Scene {
  private selectedCharacter: CharacterId = 'minh_khoi';
  private selectedMode: PlayMode = 'guided';
  private cardBorders: Record<CharacterId, Phaser.GameObjects.Rectangle> | null = null;
  private modeButton: UIButton | null = null;

  constructor() {
    super(SCENE_KEYS.CHARACTER_SELECT);
  }

  create(): void {
    this.cameras.main.fadeIn(300, 28, 21, 18);

    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_title_hue');
    bg.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    bg.setTint(0x6d5f57);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a1310, 0.72);

    this.add
      .text(GAME_WIDTH / 2, 92, 'CHỌN NHÂN VẬT THÁM HIỂM DI SẢN', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '46px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 146, 'Đồng hành cùng cuốn Sổ tay Thực địa khám phá Chương 01: Hoàng thành Huế', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '21px',
        color: HUE_PALETTE.goldBrightHex,
      })
      .setOrigin(0.5);

    const leftBorder = this.createCharacterCard({
      id: 'minh_khoi',
      x: GAME_WIDTH / 2 - 330,
      y: 480,
      name: 'Minh Khôi',
      role: 'Học sinh lớp 8 • Ghi chép Kiến trúc & Nhiếp ảnh',
      desc: 'Tò mò, yêu thích quan sát kết cấu mái ngói, cổng vòm và lưu lại những góc ảnh di sản quý giá.',
      spriteKey: 'char_minhkhoi_front',
      portraitKey: 'portrait_minhkhoi',
    });

    const rightBorder = this.createCharacterCard({
      id: 'thao_nguyen',
      x: GAME_WIDTH / 2 + 330,
      y: 480,
      name: 'Thảo Nguyên',
      role: 'Học sinh lớp 8 • Nghiên cứu Lịch sử & Ký họa',
      desc: 'Tinh tế, đam mê tìm hiểu câu chuyện sử liệu, họa tiết pháp lam và nghệ thuật cung đình Huế.',
      spriteKey: 'char_thaonguyen_front',
      portraitKey: 'portrait_thaonguyen',
    });

    this.cardBorders = {
      minh_khoi: leftBorder,
      thao_nguyen: rightBorder,
    };
    this.refreshSelectionVisuals();

    // Chế độ chơi
    this.modeButton = new UIButton(this, {
      x: GAME_WIDTH / 2,
      y: 830,
      width: 560,
      height: 58,
      fontSize: 20,
      label: 'Chế độ: Học tập có hướng dẫn (Nhấn để đổi)',
      onClick: () => {
        this.selectedMode = this.selectedMode === 'guided' ? 'free' : 'guided';
        this.modeButton?.setLabel(
          this.selectedMode === 'guided'
            ? 'Chế độ: Học tập có hướng dẫn (Nhấn để đổi)'
            : 'Chế độ: Khám phá tự do (Nhấn để đổi)'
        );
      },
    });

    new UIButton(this, {
      x: GAME_WIDTH / 2 - 210,
      y: 940,
      width: 280,
      height: 66,
      label: 'Quay lại',
      onClick: () => {
        this.scene.start(SCENE_KEYS.MAIN_MENU);
      },
    });

    new UIButton(this, {
      x: GAME_WIDTH / 2 + 160,
      y: 940,
      width: 380,
      height: 66,
      label: 'Vào Hoàng thành Huế',
      onClick: async () => {
        const settings = saveSystem.getCachedSettings();
        settings.playMode = this.selectedMode;
        await saveSystem.saveSettings(settings);
        await saveSystem.clearAdventure();
        questEngine.resetAll();
        this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
          characterId: this.selectedCharacter,
        });
      },
    });
  }

  private createCharacterCard(cfg: {
    id: CharacterId;
    x: number;
    y: number;
    name: string;
    role: string;
    desc: string;
    spriteKey: string;
    portraitKey: string;
  }): Phaser.GameObjects.Rectangle {
    const cardW = 560;
    const cardH = 540;

    const bg = this.add
      .rectangle(cfg.x, cfg.y, cardW, cardH, 0x2c201b, 0.94)
      .setStrokeStyle(4, HUE_PALETTE.gold)
      .setInteractive({ useHandCursor: true });

    bg.on('pointerdown', () => {
      this.selectedCharacter = cfg.id;
      this.refreshSelectionVisuals();
    });

    // Nền giấy dó phần trên
    this.add.rectangle(cfg.x, cfg.y - 80, cardW - 36, 300, HUE_PALETTE.ivory, 0.96);

    // Hiển thị cả sprite toàn thân và chân dung đã kiểm duyệt
    this.add.image(cfg.x - 105, cfg.y - 80, cfg.spriteKey).setScale(0.75);
    this.add.image(cfg.x + 110, cfg.y - 72, cfg.portraitKey).setScale(0.68);

    this.add
      .text(cfg.x, cfg.y + 106, cfg.name, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.add
      .text(cfg.x, cfg.y + 146, cfg.role, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldBrightHex,
      })
      .setOrigin(0.5);

    this.add
      .text(cfg.x, cfg.y + 204, cfg.desc, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        color: '#e5d8bc',
        align: 'center',
        wordWrap: { width: cardW - 56 },
      })
      .setOrigin(0.5);

    return bg;
  }

  private refreshSelectionVisuals(): void {
    if (!this.cardBorders) return;
    (['minh_khoi', 'thao_nguyen'] as CharacterId[]).forEach((id) => {
      const rect = this.cardBorders![id];
      const active = id === this.selectedCharacter;
      rect.setStrokeStyle(active ? 6 : 2, active ? HUE_PALETTE.goldBright : 0x77685c, 1);
      rect.setFillStyle(active ? 0x3b2821 : 0x241a16, 0.95);
    });
  }
}
