import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE, type UserSettings } from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { saveSystem } from '../../systems/SaveSystem';
import { TouchJoystick } from '../input/TouchJoystick';
import { MiniMapWidget, type MiniMapInitPayload } from '../ui/MiniMapWidget';
import { UIButton } from '../ui/UIButton';

export class HUDScene extends Phaser.Scene {
  private locationText!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private promptContainer!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private toastText!: Phaser.GameObjects.Text;
  private lockedNoticeText!: Phaser.GameObjects.Text;
  private touchJoystick!: TouchJoystick;
  private miniMap!: MiniMapWidget;

  constructor() {
    super(SCENE_KEYS.HUD);
  }

  create(): void {
    const settings = saveSystem.getCachedSettings();

    // Khối góc trên-trái tối giản: Địa điểm + Mục tiêu hiện tại
    const leftBg = this.add.rectangle(24, 22, 560, 88, HUE_PALETTE.darkWood, 0.84).setOrigin(0, 0);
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
      x: GAME_WIDTH - 472,
      y: 56,
      width: 150,
      height: 52,
      fontSize: 17,
      label: 'Sổ tay [J]',
      onClick: () => {
        gameEvents.emit(GAME_EVENTS.JOURNAL_TOGGLE);
      },
    });

    new UIButton(this, {
      x: GAME_WIDTH - 310,
      y: 56,
      width: 150,
      height: 52,
      fontSize: 17,
      label: 'Bản đồ [M]',
      onClick: () => {
        this.miniMap.toggle();
      },
    });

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

    this.miniMap = new MiniMapWidget(this);

    // Gợi ý phím điều khiển gọn góc dưới-trái
    this.add
      .text(
        28,
        GAME_HEIGHT - 24,
        'WASD / Mũi tên: Di chuyển  •  Shift: Chạy  •  E: Tương tác  •  J: Sổ tay  •  M: Bản đồ  •  C: Chụp ảnh  •  F9: Gỡ lỗi  •  Esc: Tạm dừng',
        {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '15px',
          color: HUE_PALETTE.ivoryHex,
          backgroundColor: 'rgba(43, 31, 26, 0.74)',
          padding: { x: 12, y: 6 },
        }
      )
      .setOrigin(0, 1);

    // Gợi ý tương tác ngữ cảnh [E]
    this.promptContainer = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 86).setVisible(false);
    const promptBg = this.add.rectangle(0, 0, 390, 50, HUE_PALETTE.darkWood, 0.92).setStrokeStyle(2, HUE_PALETTE.goldBright);
    this.promptText = this.add
      .text(0, 0, '[E] Tương tác', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);
    this.promptContainer.add([promptBg, this.promptText]);

    // Thông báo khu vực khóa ở giữa phía trên
    this.lockedNoticeText = this.add
      .text(GAME_WIDTH / 2, 130, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FFF8E7',
        backgroundColor: 'rgba(125, 94, 130, 0.94)',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Thông báo lưu thành công nhỏ gọn
    this.toastText = this.add
      .text(GAME_WIDTH - 28, GAME_HEIGHT - 24, '', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#d9f2e4',
        backgroundColor: 'rgba(63, 106, 88, 0.9)',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(1, 1)
      .setVisible(false);

    // Cần điều hướng cảm ứng ảo (bật trong Cài đặt hoặc trên thiết bị cảm ứng)
    const isTouchDevice = this.sys.game.device.input.touch;
    this.touchJoystick = new TouchJoystick(this, Boolean(settings.touchControls || isTouchDevice));

    gameEvents.on(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
    gameEvents.on(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
    gameEvents.on(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
    gameEvents.on(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
    gameEvents.on(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);
    gameEvents.on(GAME_EVENTS.LOCKED_AREA_NOTICE, this.onLockedAreaNotice, this);
    gameEvents.on(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_INIT, this.onMiniMapInit, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_UPDATE, this.onMiniMapUpdate, this);
    gameEvents.on(GAME_EVENTS.MINIMAP_TOGGLE, this.onMiniMapToggle, this);
    gameEvents.on(GAME_EVENTS.TOAST_NOTICE, this.onToastNotice, this);
    gameEvents.on(GAME_EVENTS.OVERLAY_OPEN_CHANGED, this.onOverlayOpenChanged, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off(GAME_EVENTS.LOCATION_CHANGED, this.onLocationChanged, this);
      gameEvents.off(GAME_EVENTS.OBJECTIVE_CHANGED, this.onObjectiveChanged, this);
      gameEvents.off(GAME_EVENTS.INTERACT_PROMPT_CHANGED, this.onPromptChanged, this);
      gameEvents.off(GAME_EVENTS.DIALOGUE_OPENED, this.onDialogueOpened, this);
      gameEvents.off(GAME_EVENTS.SAVE_COMPLETED, this.onSaveCompleted, this);
      gameEvents.off(GAME_EVENTS.LOCKED_AREA_NOTICE, this.onLockedAreaNotice, this);
      gameEvents.off(GAME_EVENTS.SETTINGS_UPDATED, this.onSettingsUpdated, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_INIT, this.onMiniMapInit, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_UPDATE, this.onMiniMapUpdate, this);
      gameEvents.off(GAME_EVENTS.MINIMAP_TOGGLE, this.onMiniMapToggle, this);
      gameEvents.off(GAME_EVENTS.TOAST_NOTICE, this.onToastNotice, this);
      gameEvents.off(GAME_EVENTS.OVERLAY_OPEN_CHANGED, this.onOverlayOpenChanged, this);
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

  private onLockedAreaNotice(message: string): void {
    this.lockedNoticeText.setText(message).setVisible(true);
    this.time.delayedCall(2400, () => {
      if (this.lockedNoticeText.active) this.lockedNoticeText.setVisible(false);
    });
  }

  private onSettingsUpdated(updated: UserSettings): void {
    this.touchJoystick.setVisible(Boolean(updated.touchControls));
  }

  private onMiniMapInit(payload: MiniMapInitPayload): void {
    this.miniMap.initMap(payload);
  }

  private onMiniMapUpdate(pos: { x: number; y: number }): void {
    this.miniMap.updatePlayer(pos.x, pos.y);
  }

  private onMiniMapToggle(): void {
    this.miniMap.toggle();
  }

  private onToastNotice(message: string): void {
    this.toastText.setText(message).setVisible(true);
    this.time.delayedCall(2600, () => {
      if (this.toastText.active) this.toastText.setVisible(false);
    });
  }

  private onOverlayOpenChanged(isOpen: boolean): void {
    this.scene.setVisible(!isOpen);
  }
}
