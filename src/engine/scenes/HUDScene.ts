import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { UIButton } from '../ui/UIButton';

export class HUDScene extends Phaser.Scene {
  private locationText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private promptContainer!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private toastText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.HUD);
  }

  create(): void {
    // Khối góc trên-trái tối giản: Địa điểm + Mục tiêu hiện tại
    const leftBg = this.add.rectangle(24, 22, 540, 88, HUE_PALETTE.darkWood, 0.84).setOrigin(0, 0);
    leftBg.setStrokeStyle(2, HUE_PALETTE.gold, 0.9);

    this.locationText = this.add.text(44, 34, 'Hoàng thành Huế — Trục Dũng Đạo', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '23px',
      fontStyle: 'bold',
      color: HUE_PALETTE.ivoryHex,
    });

    this.objectiveText = this.add.text(44, 66, 'Mục tiêu: Khám phá Ngọ Môn & gặp Cô Lan Hương', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '16px',
      color: HUE_PALETTE.goldBrightHex,
    });

    // Cụm nút gọn góc trên-phải
    new UIButton(this, {
      x: GAME_WIDTH - 125,
      y: 56,
      width: 200,
      height: 52,
      fontSize: 18,
      label: 'Tạm dừng [Esc]',
      onClick: () => {
        if (!this.scene.isActive(SCENE_KEYS.PAUSE)) {
          this.scene.launch(SCENE_KEYS.PAUSE);
          this.scene.pause(SCENE_KEYS.TEST_EXPLORATION);
        }
      },
    });

    // Gợi ý phím điều khiển gọn góc dưới-trái
    this.add
      .text(28, GAME_HEIGHT - 28, 'WASD / Mũi tên: Di chuyển  •  Shift: Chạy  •  E: Tương tác  •  Esc: Tạm dừng', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: HUE_PALETTE.ivoryHex,
        backgroundColor: 'rgba(43, 31, 26, 0.72)',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0, 1);

    // Gợi ý tương tác ngữ cảnh [E]
    this.promptContainer = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 86).setVisible(false);
    const promptBg = this.add.rectangle(0, 0, 380, 50, HUE_PALETTE.darkWood, 0.92).setStrokeStyle(2, HUE_PALETTE.goldBright);
    this.promptText = this.add
      .text(0, 0, '[E] Tương tác', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);
    this.promptContainer.add([promptBg, this.promptText]);

    // Thông báo lưu thành công nhỏ gọn
    this.toastText = this.add
      .text(GAME_WIDTH - 28, GAME_HEIGHT - 28, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#d9f2e4',
        backgroundColor: 'rgba(63, 106, 88, 0.9)',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(1, 1)
      .setVisible(false);

    gameEvents.on(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
    gameEvents.on(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
    gameEvents.on(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
    gameEvents.on(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
    gameEvents.on(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
      gameEvents.off(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
      gameEvents.off(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
      gameEvents.off(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
      gameEvents.off(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);
    });
  }

  private onLocationChanged(location: string): void {
    this.locationText.setText(location);
  }

  private onObjectiveChanged(objective: string): void {
    this.objectiveText.setText(`Mục tiêu: ${objective}`);
  }

  private onPromptChanged(payload: { id: string; label: string } | null): void {
    if (!payload) {
      this.promptContainer.setVisible(false);
      return;
    }
    this.promptText.setText(`[E] ${payload.label}`);
    this.promptContainer.setVisible(true);
  }

  private onDialogueOpened(): void {
    this.promptContainer.setVisible(false);
  }

  private onSaveCompleted(): void {
    this.toastText.setText('Đã lưu tiến trình vào IndexedDB').setVisible(true);
    this.time.delayedCall(2000, () => {
      if (this.toastText.active) this.toastText.setVisible(false);
    });
  }
}
