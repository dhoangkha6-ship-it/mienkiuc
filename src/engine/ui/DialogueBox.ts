import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { TEXT_SIZE_SCALE, type TextSizePreset } from '../../config/qualityPresets';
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

    const boxW = 1420;
    const choiceAreaH = hasChoices ? this.currentChoices.length * 46 + 16 : 0;
    const boxH = 212 + choiceAreaH;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 56 - boxH / 2;

    const container = this.scene.add.container(cx, cy).setScrollFactor(0).setDepth(9500);

    // Khung hộp thoại nghệ thuật: giấy ngà ấm + viền Ngọc bích & Vàng champagne thanh mảnh
    const frameGfx = this.scene.add.graphics();
    frameGfx.fillStyle(0xfff8eb, 0.97);
    frameGfx.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 16);
    frameGfx.lineStyle(3, 0x2b5548, 0.96);
    frameGfx.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 16);
    frameGfx.lineStyle(1.5, 0xd8b578, 0.9);
    frameGfx.strokeRoundedRect(-boxW / 2 + 7, -boxH / 2 + 7, boxW - 14, boxH - 14, 12);

    const hitArea = this.scene.add.rectangle(0, 0, boxW, boxH, 0x000000, 0);
    container.add([frameGfx, hitArea]);

    let textStartX = -boxW / 2 + 44;

    if (opts.portraitKey) {
      const slotX = -boxW / 2 + 120;
      const slotY = -choiceAreaH / 2;
      const portraitFrame = this.scene.add.graphics();
      portraitFrame.fillStyle(0xf2e7cf, 1);
      portraitFrame.fillRoundedRect(slotX - 84, slotY - 88, 168, 176, 12);
      portraitFrame.lineStyle(2, 0xc7a368, 0.95);
      portraitFrame.strokeRoundedRect(slotX - 84, slotY - 88, 168, 176, 12);
      const portrait = this.scene.add.image(slotX, slotY + 2, opts.portraitKey).setScale(0.47);
      container.add([portraitFrame, portrait]);
      textStartX = -boxW / 2 + 234;
    }

    // Tiêu đề người nói (Lora thanh lịch, xanh ngọc cung đình)
    const speakerText = this.scene.add.text(textStartX, -boxH / 2 + 22, `${opts.speaker} — ${opts.role}`, {
      fontFamily: '"Lora", Georgia, serif',
      fontSize: `${Math.round(23 * scale)}px`,
      fontStyle: 'bold',
      color: '#254C3F',
    });

    // Nhãn phân định nguồn thông tin lịch sử
    const badgeInfo = AUTHENTICITY_BADGE_LABELS[opts.authenticityLevel];
    const badgeLabel =
      opts.isFictionalGuide && opts.authenticityLevel === 'fictional_gameplay'
        ? 'NHÂN VẬT HƯỚNG DẪN'
        : badgeInfo.label;

    const badge = this.scene.add
      .text(boxW / 2 - 34, -boxH / 2 + 24, badgeLabel, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#FFFDF7',
        backgroundColor: badgeInfo.color,
        padding: { x: 10, y: 4 },
      })
      .setOrigin(1, 0);

    // Nội dung lời thoại
    const wrapW = boxW - (textStartX + boxW / 2) - 44;
    const bodyText = this.scene.add.text(textStartX, -boxH / 2 + 60, opts.line, {
      fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
      fontSize: `${Math.round(19 * scale)}px`,
      color: '#2B2622',
      wordWrap: { width: wrapW },
      lineSpacing: 6,
    });

    container.add([speakerText, badge, bodyText]);

    // Nút lựa chọn phân nhánh theo tông Ngọc bích + Vàng champagne
    if (hasChoices) {
      let choiceY = -boxH / 2 + 154;
      this.currentChoices.forEach((choice, idx) => {
        const btnW = wrapW;
        const btnH = 38;
        const btnX = textStartX + btnW / 2;

        const btnGfx = this.scene.add.graphics();
        const drawChoice = (hover: boolean) => {
          btnGfx.clear();
          btnGfx.fillStyle(hover ? 0x356958 : 0x264e41, hover ? 0.98 : 0.92);
          btnGfx.fillRoundedRect(textStartX, choiceY - btnH / 2, btnW, btnH, 9);
          btnGfx.lineStyle(1.5, hover ? 0xfbe2ad : 0xe4c18c, 0.94);
          btnGfx.strokeRoundedRect(textStartX, choiceY - btnH / 2, btnW, btnH, 9);
        };
        drawChoice(false);

        const btnHit = this.scene.add
          .rectangle(btnX, choiceY, btnW, btnH, 0x000000, 0)
          .setInteractive({ useHandCursor: true });

        const btnTxt = this.scene.add
          .text(textStartX + 16, choiceY, `[${idx + 1}]  ${choice.label}`, {
            fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
            fontSize: `${Math.round(16 * scale)}px`,
            fontStyle: 'bold',
            color: '#FFF6E5',
          })
          .setOrigin(0, 0.5);

        btnHit.on('pointerover', () => {
          drawChoice(true);
          btnTxt.setColor('#FFFDF6');
        });
        btnHit.on('pointerout', () => {
          drawChoice(false);
          btnTxt.setColor('#FFF6E5');
        });
        btnHit.on('pointerdown', () => {
          audioManager.playUIClick();
          opts.onSelectChoice(choice);
        });

        container.add([btnGfx, btnHit, btnTxt]);
        choiceY += 46;
      });
    } else {
      hitArea.setInteractive({ useHandCursor: true }).on('pointerdown', () => opts.onAdvance());
    }

    // Dòng chân hộp thoại: Nguồn lịch sử hoặc hướng dẫn phím
    const footerLeft = opts.citations
      ? `Nguồn đối chiếu: ${opts.citations}`
      : hasChoices
        ? 'Chọn câu trả lời bằng chuột hoặc phím [1], [2], [3]'
        : 'Nhấn [E] hoặc nhấp vào hộp thoại để tiếp tục';

    const footerText = this.scene.add.text(textStartX, boxH / 2 - 29, footerLeft, {
      fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
      fontSize: '13px',
      color: '#5B6760',
    });

    const rightHint = hasChoices ? '[1–3] Chọn  •  [Esc] Đóng' : `${opts.pageIndex + 1}/${opts.totalPages}  [E] Tiếp tục ▸`;
    const pageIndicator = this.scene.add
      .text(boxW / 2 - 34, boxH / 2 - 29, rightHint, {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#2B594B',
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
