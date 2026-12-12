import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS, type SceneKey } from '../../config/gameConfig';
import {
  HUE_PALETTE,
  type TextSizePreset,
  type UserSettings,
} from '../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import { saveSystem } from '../../systems/SaveSystem';
import { audioManager } from '../audio/AudioManager';
import { UIButton } from '../ui/UIButton';

interface SettingsInitData {
  callerScene: SceneKey;
}

export class SettingsScene extends Phaser.Scene {
  private callerScene: SceneKey = SCENE_KEYS.MAIN_MENU;
  private draft!: UserSettings;

  constructor() {
    super(SCENE_KEYS.SETTINGS);
  }

  init(data: SettingsInitData): void {
    this.callerScene = data?.callerScene ?? SCENE_KEYS.MAIN_MENU;
    this.draft = saveSystem.getCachedSettings();
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x120d0b, 0.78);

    const panelW = 860;
    const panelH = 810;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.rectangle(cx, cy, panelW, panelH, 0x2a1f1a, 0.97).setStrokeStyle(4, HUE_PALETTE.gold);
    this.add.rectangle(cx, cy, panelW - 18, panelH - 18).setStrokeStyle(1, HUE_PALETTE.goldBright, 0.45);

    this.add
      .text(cx, cy - 345, 'CÀI ĐẶT TRÒ CHƠI & TIẾP CẬN', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '38px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    let rowY = cy - 245;
    const rowStep = 78;

    const qualityBtn = this.createToggleRow(
      cx,
      rowY,
      'Chất lượng đồ họa',
      this.draft.graphicsQuality === 'high' ? 'Chất lượng cao' : 'Tối ưu máy trường học',
      () => {
        this.draft.graphicsQuality = this.draft.graphicsQuality === 'high' ? 'optimized' : 'high';
        qualityBtn.setLabel(this.draft.graphicsQuality === 'high' ? 'Chất lượng cao' : 'Tối ưu máy trường học');
      }
    );

    rowY += rowStep;
    const audioBtn = this.createToggleRow(
      cx,
      rowY,
      'Âm thanh trò chơi',
      this.draft.muted ? 'Đang tắt tiếng' : `Bật (${Math.round(this.draft.masterVolume * 100)}%)`,
      () => {
        this.draft.muted = !this.draft.muted;
        audioBtn.setLabel(this.draft.muted ? 'Đang tắt tiếng' : `Bật (${Math.round(this.draft.masterVolume * 100)}%)`);
      }
    );

    rowY += rowStep;
    const textSizeOrder: TextSizePreset[] = ['normal', 'large', 'xlarge'];
    const textSizeLabel = (p: TextSizePreset) =>
      p === 'normal' ? 'Chuẩn (100%)' : p === 'large' ? 'Lớn (115%)' : 'Rất lớn (130%)';

    const textBtn = this.createToggleRow(cx, rowY, 'Cỡ chữ hội thoại', textSizeLabel(this.draft.textSize), () => {
      const idx = (textSizeOrder.indexOf(this.draft.textSize) + 1) % textSizeOrder.length;
      this.draft.textSize = textSizeOrder[idx];
      textBtn.setLabel(textSizeLabel(this.draft.textSize));
    });

    rowY += rowStep;
    const motionBtn = this.createToggleRow(
      cx,
      rowY,
      'Giảm chuyển động',
      this.draft.reducedMotion ? 'Đang bật' : 'Đang tắt',
      () => {
        this.draft.reducedMotion = !this.draft.reducedMotion;
        motionBtn.setLabel(this.draft.reducedMotion ? 'Đang bật' : 'Đang tắt');
      }
    );

    rowY += rowStep;
    const modeBtn = this.createToggleRow(
      cx,
      rowY,
      'Chế độ khám phá',
      this.draft.playMode === 'guided' ? 'Học tập có hướng dẫn' : 'Khám phá tự do',
      () => {
        this.draft.playMode = this.draft.playMode === 'guided' ? 'free' : 'guided';
        modeBtn.setLabel(this.draft.playMode === 'guided' ? 'Học tập có hướng dẫn' : 'Khám phá tự do');
      }
    );

    rowY += rowStep;
    const touchBtn = this.createToggleRow(
      cx,
      rowY,
      'Điều khiển cảm ứng (Touch Joystick)',
      this.draft.touchControls ? 'Đang bật' : 'Đang tắt',
      () => {
        this.draft.touchControls = !this.draft.touchControls;
        touchBtn.setLabel(this.draft.touchControls ? 'Đang bật' : 'Đang tắt');
      }
    );

    // Nút Lưu & Đóng
    new UIButton(this, {
      x: cx,
      y: cy + 325,
      width: 340,
      height: 64,
      label: 'Lưu & Quay lại',
      onClick: async () => {
        await saveSystem.saveSettings(this.draft);
        audioManager.applySettings(this.draft);
        gameEvents.emit(GAME_EVENTS.SETTINGS_UPDATED, this.draft);
        this.scene.resume(this.callerScene);
        this.scene.stop(SCENE_KEYS.SETTINGS);
      },
    });

    this.input.keyboard?.on('keydown-ESC', () => {
      this.scene.resume(this.callerScene);
      this.scene.stop(SCENE_KEYS.SETTINGS);
    });
  }

  private createToggleRow(
    cx: number,
    y: number,
    title: string,
    initialValue: string,
    onToggle: () => void
  ): UIButton {
    this.add
      .text(cx - 360, y, title, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0, 0.5);

    return new UIButton(this, {
      x: cx + 190,
      y,
      width: 330,
      height: 54,
      fontSize: 19,
      label: initialValue,
      onClick: onToggle,
    });
  }
}
