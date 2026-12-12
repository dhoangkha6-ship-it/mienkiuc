import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';
import { audioManager } from '../audio/AudioManager';

export type MiniGameId = 'ceramic_matching' | 'timeline_order' | 'conservation_decision';

interface MiniGameStep {
  prompt: string;
  options: Array<{
    label: string;
    correct: boolean;
    feedback: string;
  }>;
}

const MINIGAME_DATA: Record<MiniGameId, { title: string; subtitle: string; steps: MiniGameStep[] }> = {
  ceramic_matching: {
    title: 'PHÂN LOẠI VẬT LIỆU THỦ CÔNG CUNG ĐÌNH HUẾ',
    subtitle: 'Nhiệm vụ "Người thợ cung đình" — Chọn đúng công dụng của từng kỹ nghệ triều Nguyễn',
    steps: [
      {
        prompt: '1/2 — Loại ngói tráng men màu vàng óng chỉ dùng cho Điện Thái Hòa và mái chính giữa Lầu Ngũ Phụng gọi là gì?',
        options: [
          {
            label: 'Ngói hoàng lưu ly (men vàng biểu trưng Hoàng đế)',
            correct: true,
            feedback: 'Chính xác! Ngói hoàng lưu ly dành riêng cho các công trình quan trọng nhất của Hoàng đế triều Nguyễn.',
          },
          {
            label: 'Ngói thanh lưu ly (men xanh lục cho mái phụ)',
            correct: false,
            feedback: 'Chưa đúng — ngói thanh lưu ly có màu xanh lục bảo, dùng cho mái hai bên Lầu Ngũ Phụng và các công trình thứ bậc kế tiếp.',
          },
        ],
      },
      {
        prompt: '2/2 — Kỹ nghệ tráng men màu lên cốt đồng rồi nung ở nhiệt độ cao để trang trí ô hộc cung điện Huế là gì?',
        options: [
          {
            label: 'Sơn công nghiệp tổng hợp',
            correct: false,
            feedback: 'Chưa đúng — sơn công nghiệp không phải kỹ nghệ thủ công truyền thống triều Nguyễn và nhanh bong tróc ngoài trời.',
          },
          {
            label: 'Pháp lam Huế (bền màu hàng trăm năm trước nắng mưa)',
            correct: true,
            feedback: 'Tuyệt vời! Pháp lam Huế kết hợp cốt đồng và men khoáng vật nung nhiệt độ cao nên rực rỡ bền lâu.',
          },
        ],
      },
    ],
  },
  timeline_order: {
    title: 'DÒNG THỜI GIAN HOÀNG THÀNH HUẾ (1805 – 2016)',
    subtitle: 'Nhiệm vụ "Dấu vết thời gian" — Xác định đúng trình tự các mốc lịch sử trọng đại',
    steps: [
      {
        prompt: '1/2 — Công trình nào được vua Gia Long khởi công năm 1805, rồi vua Minh Mạng dời và tái thiết cùng năm xây Ngọ Môn (1833)?',
        options: [
          {
            label: 'Điện Thái Hòa (1805 khởi công → 1833 tái thiết đồng bộ với Ngọ Môn)',
            correct: true,
            feedback: 'Chính xác! Theo Đại Nam Thực Lục, Điện Thái Hòa khởi công năm 1805 và tái thiết quy mô lớn năm 1833 cùng Ngọ Môn.',
          },
          {
            label: 'Quần thể Di tích Cố đô Huế được UNESCO ghi danh năm 1833',
            correct: false,
            feedback: 'Chưa đúng — UNESCO công nhận Quần thể Di tích Cố đô Huế là Di sản Văn hóa Thế giới vào năm 1993.',
          },
        ],
      },
      {
        prompt: '2/2 — Đâu là trình tự thời gian CHÍNH XÁC của hai danh hiệu UNESCO dành cho di sản Huế?',
        options: [
          {
            label: '1993: Quần thể Di tích Cố đô Huế → 2016: Thơ văn trên kiến trúc cung đình ("Nhất thi nhất họa")',
            correct: true,
            feedback: 'Chuẩn xác! 1993 là Di sản Văn hóa Thế giới đầu tiên của Việt Nam, và 2016 là Di sản Tư liệu khu vực Châu Á – Thái Bình Dương.',
          },
          {
            label: '2016: Quần thể Di tích Cố đô Huế → 1993: Thơ văn trên kiến trúc cung đình',
            correct: false,
            feedback: 'Ngược mốc thời gian rồi! Quần thể Di tích Cố đô Huế được ghi danh năm 1993, còn hệ thống "Nhất thi nhất họa" được ghi danh năm 2016.',
          },
        ],
      },
    ],
  },
  conservation_decision: {
    title: 'QUYẾT ĐỊNH BẢO TỒN DI SẢN ĐIỆN THÁI HÒA',
    subtitle: 'Nhiệm vụ "Bảo vệ Hoàng cung" — Chọn phương án trùng tu đúng nguyên tắc khoa học',
    steps: [
      {
        prompt: 'Tình huống: Một cột gỗ lim sơn son thếp vàng tại Điện Thái Hòa bị ẩm mục phần chân cột. Phương án nào đúng nguyên tắc bảo tồn di sản?',
        options: [
          {
            label: 'Thay toàn bộ cột gỗ cổ bằng trụ bê tông rồi phủ sơn đỏ bóng công nghiệp cho mới',
            correct: false,
            feedback: 'Không phù hợp! Thay bê tông và sơn công nghiệp sẽ làm mất giá trị nguyên gốc (authenticity) của di tích hơn 200 năm tuổi.',
          },
          {
            label: 'Nối ghép cục bộ phần gỗ hỏng bằng gỗ lim tương thích và phục hồi sơn son thếp vàng theo kỹ thuật truyền thống',
            correct: true,
            feedback: 'Quyết định chuẩn xác! Giữ tối đa chất liệu gốc và dùng vật liệu – kỹ thuật truyền thống là nguyên tắc cốt lõi khi trùng tu Điện Thái Hòa.',
          },
        ],
      },
    ],
  },
};

export class QuestMiniGameOverlay {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container | null = null;
  private visible = false;
  private stepIdx = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public isOpen(): boolean {
    return this.visible;
  }

  public open(miniGameId: MiniGameId, onSuccess: () => void, onCancel: () => void): void {
    this.visible = true;
    this.stepIdx = 0;
    this.render(miniGameId, null, false, onSuccess, onCancel);
  }

  public close(): void {
    this.visible = false;
    this.container?.destroy();
    this.container = null;
  }

  private render(
    miniGameId: MiniGameId,
    feedback: string | null,
    stepPassed: boolean,
    onSuccess: () => void,
    onCancel: () => void
  ): void {
    this.container?.destroy();
    const data = MINIGAME_DATA[miniGameId];
    const step = data.steps[this.stepIdx];

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const w = 1120;
    const h = 620;

    const c = this.scene.add.container(cx, cy).setScrollFactor(0).setDepth(9650);
    const backdrop = this.scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x120d0b, 0.8).setInteractive();
    const panel = this.scene.add.rectangle(0, 0, w, h, HUE_PALETTE.ivory, 0.99).setStrokeStyle(5, HUE_PALETTE.darkWood);
    const border = this.scene.add.rectangle(0, 0, w - 16, h - 16).setStrokeStyle(2, HUE_PALETTE.gold);

    c.add([backdrop, panel, border]);

    c.add(
      this.scene.add
        .text(0, -h / 2 + 44, data.title, {
          fontFamily: '"Times New Roman", "Segoe UI", serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: HUE_PALETTE.vermilionHex,
        })
        .setOrigin(0.5)
    );

    c.add(
      this.scene.add
        .text(0, -h / 2 + 84, data.subtitle, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#6b5344',
        })
        .setOrigin(0.5)
    );

    c.add(
      this.scene.add.text(-w / 2 + 56, -h / 2 + 130, step.prompt, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: w - 112 },
        lineSpacing: 6,
      })
    );

    // Các phương án tương tác
    let optY = -h / 2 + 250;
    step.options.forEach((opt, idx) => {
      const btnBg = this.scene.add
        .rectangle(0, optY, w - 112, 76, 0x3e2723, 0.92)
        .setStrokeStyle(2.5, HUE_PALETTE.gold, 1)
        .setInteractive({ useHandCursor: true });

      const btnTxt = this.scene.add
        .text(-w / 2 + 78, optY, `[${idx + 1}]  ${opt.label}`, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: HUE_PALETTE.ivoryHex,
          wordWrap: { width: w - 160 },
        })
        .setOrigin(0, 0.5);

      btnBg.on('pointerover', () => btnBg.setFillStyle(0x5b372c, 0.98));
      btnBg.on('pointerout', () => btnBg.setFillStyle(0x3e2723, 0.92));
      btnBg.on('pointerdown', () => {
        if (opt.correct) {
          audioManager.playDiscoveryChime();
          this.render(miniGameId, opt.feedback, true, onSuccess, onCancel);
        } else {
          audioManager.playUIClick();
          this.render(miniGameId, opt.feedback, false, onSuccess, onCancel);
        }
      });

      c.add([btnBg, btnTxt]);
      optY += 92;
    });

    // Hộp phản hồi giáo dục giải thích TẠI SAO phương án đúng/sai
    if (feedback) {
      const fbBg = this.scene.add
        .rectangle(0, h / 2 - 122, w - 112, 92, stepPassed ? 0xe5f4eb : 0xfcebe8, 1)
        .setStrokeStyle(2, stepPassed ? HUE_PALETTE.jade : HUE_PALETTE.vermilion, 1);

      const fbTxt = this.scene.add
        .text(-w / 2 + 76, h / 2 - 122, feedback, {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
          color: stepPassed ? HUE_PALETTE.jadeHex : HUE_PALETTE.vermilionHex,
          wordWrap: { width: w - 152 },
        })
        .setOrigin(0, 0.5);

      c.add([fbBg, fbTxt]);
    }

    // Nút hành động dưới cùng
    if (stepPassed) {
      const isLast = this.stepIdx + 1 >= data.steps.length;
      const nextBtn = this.scene.add
        .rectangle(0, h / 2 - 42, 340, 50, HUE_PALETTE.jade, 1)
        .setStrokeStyle(2, HUE_PALETTE.goldBright)
        .setInteractive({ useHandCursor: true });
      const nextTxt = this.scene.add
        .text(0, h / 2 - 42, isLast ? 'Hoàn thành & Lưu chứng cứ ✓' : 'Sang câu tiếp theo ▸', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#FFFFFF',
        })
        .setOrigin(0.5);

      nextBtn.on('pointerdown', () => {
        audioManager.playUIClick();
        if (isLast) {
          this.close();
          onSuccess();
        } else {
          this.stepIdx += 1;
          this.render(miniGameId, null, false, onSuccess, onCancel);
        }
      });

      c.add([nextBtn, nextTxt]);
    } else {
      const closeBtn = this.scene.add
        .rectangle(0, h / 2 - 42, 220, 44, 0x5c4738, 0.9)
        .setStrokeStyle(2, HUE_PALETTE.gold)
        .setInteractive({ useHandCursor: true });
      const closeTxt = this.scene.add
        .text(0, h / 2 - 42, 'Để sau [Esc]', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: HUE_PALETTE.ivoryHex,
        })
        .setOrigin(0.5);

      closeBtn.on('pointerdown', () => {
        this.close();
        onCancel();
      });

      c.add([closeBtn, closeTxt]);
    }

    this.container = c;
  }
}
