import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { UIButton } from '../ui/UIButton';
import type { TestExplorationScene } from './TestExplorationScene';

export class PauseScene extends Phaser.Scene {
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x120d0b, 0.72);

    const panel = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 540, 520, 0x2a1f1a, 0.96)
      .setStrokeStyle(4, HUE_PALETTE.gold);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, panel.width - 18, panel.height - 18).setStrokeStyle(1, HUE_PALETTE.goldBright, 0.45);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 196, 'TẠM DỪNG', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 140, 'Hoàng thành Huế — Chương 01', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        color: HUE_PALETTE.goldBrightHex,
      })
      .setOrigin(0.5);

    const cx = GAME_WIDTH / 2;
    const baseY = GAME_HEIGHT / 2 - 55;

    new UIButton(this, {
      x: cx,
      y: baseY,
      width: 360,
      height: 62,
      label: 'Tiếp tục khám phá',
      onClick: () => this.resumeGame(),
    });

    new UIButton(this, {
      x: cx,
      y: baseY + 80,
      width: 360,
      height: 62,
      label: 'Lưu tiến trình',
      onClick: async () => {
        const exp = this.scene.get(SCENE_KEYS.TEST_EXPLORATION) as TestExplorationScene;
        await exp.saveProgress();
        this.statusText.setText('Đã lưu tiến trình thành công!');
      },
    });

    new UIButton(this, {
      x: cx,
      y: baseY + 160,
      width: 360,
      height: 62,
      label: 'Cài đặt',
      onClick: () => {
        this.scene.launch(SCENE_KEYS.SETTINGS, { callerScene: SCENE_KEYS.PAUSE });
        this.scene.pause(SCENE_KEYS.PAUSE);
      },
    });

    new UIButton(this, {
      x: cx,
      y: baseY + 240,
      width: 360,
      height: 62,
      label: 'Về Màn hình Chính',
      onClick: () => {
        this.scene.stop(SCENE_KEYS.HUD);
        this.scene.stop(SCENE_KEYS.TEST_EXPLORATION);
        this.scene.stop(SCENE_KEYS.PAUSE);
        this.scene.start(SCENE_KEYS.MAIN_MENU);
      },
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      this.resumeGame();
    });
  }

  private resumeGame(): void {
    this.scene.resume(SCENE_KEYS.TEST_EXPLORATION);
    this.scene.stop(SCENE_KEYS.PAUSE);
  }
}
