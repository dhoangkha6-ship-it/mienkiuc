import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { GAME_EVENTS, gameEvents } from '../../../systems/EventBus';
import { audioManager } from '../../audio/AudioManager';
import { UIButton } from '../../ui/UIButton';

export interface MiniGameLaunchData {
  miniGameId: string;
  returnScene?: string;
}

export abstract class BaseMiniGameScene extends Phaser.Scene {
  protected miniGameId = '';
  protected returnScene: string = SCENE_KEYS.TEST_EXPLORATION;
  protected statusText!: Phaser.GameObjects.Text;
  protected feedbackBox!: Phaser.GameObjects.Container;
  protected feedbackBg!: Phaser.GameObjects.Rectangle;
  protected feedbackText!: Phaser.GameObjects.Text;
  protected isCompleted = false;
  protected attemptCount = 0;

  init(data?: MiniGameLaunchData): void {
    this.miniGameId = data?.miniGameId ?? this.scene.key;
    this.returnScene = data?.returnScene ?? SCENE_KEYS.TEST_EXPLORATION;
    this.isCompleted = false;
    this.attemptCount = 0;
  }

  protected buildFrame(title: string, instruction: string): void {
    this.cameras.main.fadeIn(220, 28, 21, 18);

    // Nền bàn nghiên cứu gỗ sơn mài Huế
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1c1411, 0.96);

    // Khung giấy dó chính ở giữa
    const frameW = 1780;
    const frameH = 980;
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, frameW, frameH, HUE_PALETTE.ivory, 0.99)
      .setStrokeStyle(5, HUE_PALETTE.darkWood, 1);
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, frameW - 18, frameH - 18)
      .setStrokeStyle(2, HUE_PALETTE.gold, 0.9);

    // Thanh tiêu đề phía trên
    this.add.rectangle(GAME_WIDTH / 2, 108, frameW - 24, 92, HUE_PALETTE.darkWood, 0.96);
    this.add.text(106, 76, title, {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: HUE_PALETTE.ivoryHex,
    });

    this.add.text(106, 118, instruction, {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '17px',
      color: HUE_PALETTE.goldBrightHex,
    });

    // Cụm nút chuẩn: Gợi ý | Làm lại | Quay lại
    new UIButton(this, {
      x: 1350,
      y: 108,
      width: 150,
      height: 48,
      fontSize: 17,
      label: 'Gợi ý',
      onClick: () => {
        this.showFeedback(this.getContextHint(), 'hint');
      },
    });

    new UIButton(this, {
      x: 1520,
      y: 108,
      width: 150,
      height: 48,
      fontSize: 17,
      label: 'Làm lại',
      onClick: () => {
        this.resetActivity();
      },
    });

    new UIButton(this, {
      x: 1710,
      y: 108,
      width: 190,
      height: 48,
      fontSize: 17,
      label: 'Quay lại [Esc]',
      onClick: () => {
        this.exitToExploration();
      },
    });

    // Nhãn tiến độ gọn góc trên-trái vùng làm việc
    this.statusText = this.add.text(108, 174, '', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    // Hộp phản hồi giáo dục phía dưới
    this.feedbackBox = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 110).setDepth(500);
    this.feedbackBg = this.add
      .rectangle(0, 0, frameW - 80, 96, 0xefe5ce, 1)
      .setStrokeStyle(2, HUE_PALETTE.gold, 0.9);
    this.feedbackText = this.add
      .text(-(frameW - 120) / 2, 0, 'Hãy tương tác trực tiếp với các thành phần trên màn hình để khám phá!', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: frameW - 160 },
      })
      .setOrigin(0, 0.5);
    this.feedbackBox.add([this.feedbackBg, this.feedbackText]);

    this.input.keyboard?.on('keydown-ESC', () => {
      this.exitToExploration();
    });

    this.publishMiniGameState();
  }

  protected showFeedback(message: string, kind: 'info' | 'hint' | 'warn' | 'success'): void {
    const styles = {
      info: { bg: 0xefe5ce, border: HUE_PALETTE.gold, color: HUE_PALETTE.darkWoodHex },
      hint: { bg: 0xf1eaf6, border: HUE_PALETTE.violet, color: '#4d3654' },
      warn: { bg: 0xfcf0e8, border: 0xc97b38, color: '#7a3e14' },
      success: { bg: 0xe3f3ea, border: HUE_PALETTE.jade, color: '#204a38' },
    }[kind];

    this.feedbackBg.setFillStyle(styles.bg, 1).setStrokeStyle(2.5, styles.border, 1);
    this.feedbackText.setText(message).setColor(styles.color);
  }

  protected markCompleted(educationalFeedback: string): void {
    if (this.isCompleted) return;
    this.isCompleted = true;
    audioManager.playDiscoveryChime();
    // Thu gọn chiều rộng wordWrap để không bao giờ đè lên nút Lưu & Quay lại bên phải
    this.feedbackText.setWordWrapWidth(1300);
    this.showFeedback(`✓ HOÀN THÀNH! ${educationalFeedback}`, 'success');

    // Nút hoàn tất & quay về đúng vị trí khám phá
    new UIButton(this, {
      x: GAME_WIDTH - 245,
      y: GAME_HEIGHT - 110,
      width: 280,
      height: 56,
      fontSize: 18,
      label: 'Lưu & Quay lại khám phá ✓',
      onClick: () => this.exitToExploration(),
    }).setDepth(600);

    gameEvents.emit(GAME_EVENTS.MINIGAME_COMPLETED, { miniGameId: this.miniGameId });
    this.publishMiniGameState();
  }

  protected exitToExploration(): void {
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);
    this.scene.resume(this.returnScene);
    this.scene.stop(this.scene.key);
  }

  protected publishMiniGameState(extra: Record<string, unknown> = {}): void {
    (window as unknown as Record<string, unknown>).__HUE_MINIGAME_STATE__ = {
      sceneKey: this.scene.key,
      miniGameId: this.miniGameId,
      completed: this.isCompleted,
      attempts: this.attemptCount,
      ...extra,
    };
  }

  protected abstract getContextHint(): string;
  protected abstract resetActivity(): void;
}
