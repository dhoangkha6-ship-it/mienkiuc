import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { saveSystem } from '../../systems/SaveSystem';
import { UIButton } from '../ui/UIButton';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  create(): void {
    this.cameras.main.fadeIn(350, 28, 21, 18);

    // Nền tranh minh họa Ngọ Môn toàn màn hình 1920x1080
    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_title_hue');
    bg.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    // Lớp phủ chuyển sắc nhẹ phía trên-trái giữ trọn ánh nắng sớm Ngọ Môn
    const overlay = this.add.graphics();
    overlay.fillGradientStyle(0x1f1612, 0x1f1612, 0x1f1612, 0x1f1612, 0.52, 0.06, 0.22, 0.04);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Khối tiêu đề chính ở góc trên-trái (khoảng trời thoáng đã thiết kế sẵn)
    this.add.text(110, 96, 'HUẾ: MIỀN KÝ ỨC', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '78px',
      fontStyle: 'bold',
      color: HUE_PALETTE.ivoryHex,
      stroke: '#2b1b16',
      strokeThickness: 8,
    });

    this.add
      .text(114, 192, 'HUE: ECHOES OF THE IMPERIAL CITY', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldBrightHex,
        stroke: '#2b1b16',
        strokeThickness: 4,
      })
      .setLetterSpacing(3);

    this.add.text(114, 236, 'Phiêu lưu Khám phá Di sản Cố đô Huế — Phiên bản Giai đoạn 03', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '20px',
      color: '#f2e8d5',
      stroke: '#2b1b16',
      strokeThickness: 3,
    });

    void this.buildMenuButtons();
  }

  private async buildMenuButtons(): Promise<void> {
    const hasSave = await saveSystem.hasAdventure();
    const btnX = 290;
    const startY = 380;

    new UIButton(this, {
      x: btnX,
      y: startY,
      width: 360,
      height: 68,
      label: 'Bắt đầu hành trình mới',
      onClick: () => {
        this.scene.start(SCENE_KEYS.CHARACTER_SELECT);
      },
    });

    new UIButton(this, {
      x: btnX,
      y: startY + 88,
      width: 360,
      height: 68,
      label: 'Tiếp tục hành trình',
      disabled: !hasSave,
      onClick: async () => {
        const saved = await saveSystem.loadAdventure();
        if (saved) {
          if (saved.chapterId && saved.chapterId !== 'ch01_hoang_thanh') {
            this.scene.start(SCENE_KEYS.CHAPTER_TRANSITION, {
              characterId: saved.characterId,
              chapterId: saved.chapterId,
              mapId: saved.mapId,
              resumeData: saved,
            });
          } else {
            this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
              characterId: saved.characterId,
              chapterId: saved.chapterId ?? 'ch01_hoang_thanh',
              mapId: saved.mapId ?? 'ch01_imperial_courtyard',
              resumeData: saved,
            });
          }
        }
      },
    });

    new UIButton(this, {
      x: btnX,
      y: startY + 176,
      width: 360,
      height: 68,
      label: 'Cài đặt',
      onClick: () => {
        this.scene.launch(SCENE_KEYS.SETTINGS, { callerScene: SCENE_KEYS.MAIN_MENU });
        this.scene.pause(SCENE_KEYS.MAIN_MENU);
      },
    });

    // Nhãn phiên bản gọn nhẹ góc dưới-phải
    this.add
      .text(GAME_WIDTH - 48, GAME_HEIGHT - 34, 'Phaser 3.87 • 1920×1080 • Chương 01 & 02: Hoàng thành Huế – Lăng Minh Mạng', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        color: '#e5d8bc',
        stroke: '#1e1511',
        strokeThickness: 3,
      })
      .setOrigin(1, 1);
  }
}
