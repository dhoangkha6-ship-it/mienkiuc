import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE, TEXT_SIZE_SCALE, type TextSizePreset } from '../../config/qualityPresets';
import { AUTHENTICITY_BADGE_LABELS } from '../../content/ch01Data';
import type { AuthenticityLevel } from '../../content/types';
import type { DialogueChoice } from '../../systems/DialogueEngine';
import { audioManager } from '../audio/AudioManager';

export interface DialogueBoxRenderOptions {
  speaker: string;
  role: string;
  isFictionalGuide?: boolean;
  portraitKey?: string;
  authenticityLevel: AuthenticityLevel;
  line: string;
  pageIndex: number;
  totalPages: number;
  citations?: string;
  choices?: DialogueChoice[];
  textSize: TextSizePreset;
  onAdvance: () => void;
  onSelectChoice: (choice: DialogueChoice) => void;
}

export class DialogueBox {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container | null = null;
  private currentChoices: DialogueChoice[] = [];
  private onChoiceCb: ((c: DialogueChoice) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public show(opts: DialogueBoxRenderOptions): void {
    this.destroy();
    const scale = TEXT_SIZE_SCALE[opts.textSize];
    const hasChoices = Boolean(opts.choices && opts.choices.length > 0 && opts.pageIndex === opts.totalPages - 1);
    this.currentChoices = hasChoices ? opts.choices! : [];
    this.onChoiceCb = opts.onSelectChoice;

    const boxW = 1480;
    const choiceAreaH = hasChoices ? this.currentChoices.length * 46 + 14 : 0;
    const boxH = 216 + choiceAreaH;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 74 - boxH / 2;

    const container = this.scene.add.container(cx, cy).setScrollFactor(0).setDepth(9500);

    // Nền giấy dó ngà ấm & khung sơn mài viền vàng cổ
    const panel = this.scene.add.rectangle(0, 0, boxW, boxH, HUE_PALETTE.ivory, 0.98);
    panel.setStrokeStyle(5, HUE_PALETTE.darkWood, 1);

    const innerGold = this.scene.add.rectangle(0, 0, boxW - 14, boxH - 14);
    innerGold.setStrokeStyle(2, HUE_PALETTE.gold, 0.9);

    container.add([panel, innerGold]);

    let textStartX = -boxW / 2 + 44;

    if (opts.portraitKey) {
      const slotX = -boxW / 2 + 122;
      const slotY = -choiceAreaH / 2;
      const portraitFrame = this.scene.add
        .rectangle(slotX, slotY, 174, 184, 0xeadcc0, 1)
        .setStrokeStyle(3, HUE_PALETTE.gold, 1);
      const portrait = this.scene.add.image(slotX, slotY + 2, opts.portraitKey).setScale(0.49);
      container.add([portraitFrame, portrait]);
      textStartX = -boxW / 2 + 240;
    }

    // Tiêu đề người nói
    const speakerText = this.scene.add.text(textStartX, -boxH / 2 + 22, `${opts.speaker} — ${opts.role}`, {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: `${Math.round(25 * scale)}px`,
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    // Nhãn phân định rõ Nhân vật hướng dẫn hư cấu vs. Thông tin lịch sử xác thực
    const badgeInfo = AUTHENTICITY_BADGE_LABELS[opts.authenticityLevel];
    const badgeLabel =
      opts.isFictionalGuide && opts.authenticityLevel === 'fictional_gameplay'
        ? 'NHÂN VẬT HƯỚNG DẪN (HƯ CẤU)'
        : badgeInfo.label;

    const badge = this.scene.add
      .text(boxW / 2 - 34, -boxH / 2 + 24, badgeLabel, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#FFFFFF',
        backgroundColor: badgeInfo.color,
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0);

    // Nội dung lời thoại
    const wrapW = boxW - (textStartX + boxW / 2) - 44;
    const bodyText = this.scene.add.text(textStartX, -boxH / 2 + 62, opts.line, {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: `${Math.round(21 * scale)}px`,
      color: HUE_PALETTE.darkWoodHex,
      wordWrap: { width: wrapW },
      lineSpacing: 6,
    });

    container.add([speakerText, badge, bodyText]);

    // Nếu ở trang cuối và có lựa chọn phân nhánh -> vẽ các nút lựa chọn
    if (hasChoices) {
      let choiceY = -boxH / 2 + 158;
      this.currentChoices.forEach((choice, idx) => {
        const btnW = wrapW;
        const btnH = 38;
        const btnX = textStartX + btnW / 2;

        const btnBg = this.scene.add
          .rectangle(btnX, choiceY, btnW, btnH, 0x3e2723, 0.9)
          .setStrokeStyle(2, HUE_PALETTE.gold, 0.95)
          .setInteractive({ useHandCursor: true });

        const btnTxt = this.scene.add
          .text(textStartX + 16, choiceY, `[${idx + 1}]  ${choice.label}`, {
            fontFamily: '"Segoe UI", system-ui, sans-serif',
            fontSize: `${Math.round(17 * scale)}px`,
            fontStyle: 'bold',
            color: HUE_PALETTE.ivoryHex,
          })
          .setOrigin(0, 0.5);

        btnBg.on('pointerover', () => {
          btnBg.setFillStyle(0x5d372c, 0.98).setStrokeStyle(2, HUE_PALETTE.goldBright, 1);
          btnTxt.setColor('#FFF8E7');
        });
        btnBg.on('pointerout', () => {
          btnBg.setFillStyle(0x3e2723, 0.9).setStrokeStyle(2, HUE_PALETTE.gold, 0.95);
          btnTxt.setColor(HUE_PALETTE.ivoryHex);
        });
        btnBg.on('pointerdown', () => {
          audioManager.playUIClick();
          opts.onSelectChoice(choice);
        });

        container.add([btnBg, btnTxt]);
        choiceY += 46;
      });
    } else {
      panel.setInteractive({ useHandCursor: true }).on('pointerdown', () => opts.onAdvance());
    }

    // Dòng chân hộp thoại: Nguồn lịch sử hoặc hướng dẫn phím
    const footerLeft = opts.citations
      ? `Nguồn đối chiếu: ${opts.citations}`
      : hasChoices
        ? 'Chọn câu trả lời bằng chuột hoặc phím [1], [2], [3]'
        : 'Nhấn [E] hoặc nhấp vào hộp thoại để tiếp tục';

    const footerText = this.scene.add.text(textStartX, boxH / 2 - 30, footerLeft, {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '14px',
      color: '#6b5344',
    });

    const rightHint = hasChoices ? '[1–3] Chọn' : `${opts.pageIndex + 1}/${opts.totalPages}  [E] Tiếp tục ▸`;
    const pageIndicator = this.scene.add
      .text(boxW / 2 - 34, boxH / 2 - 30, rightHint, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: HUE_PALETTE.jadeHex,
      })
      .setOrigin(1, 0);

    container.add([footerText, pageIndicator]);
    this.container = container;
  }

  public selectChoiceByIndex(index: number): boolean {
    if (index < 0 || index >= this.currentChoices.length || !this.onChoiceCb) return false;
    audioManager.playUIClick();
    this.onChoiceCb(this.currentChoices[index]);
    return true;
  }

  public hasActiveChoices(): boolean {
    return this.currentChoices.length > 0;
  }

  public destroy(): void {
    this.container?.destroy();
    this.container = null;
    this.currentChoices = [];
    this.onChoiceCb = null;
  }
}
