import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface ArchComponentDef {
  id: string;
  stepOrder: number; // 0 -> 1 -> 2 -> 3 (phải lắp đúng trình tự kết cấu từ nền đến mái)
  label: string;
  desc: string;
  texture: string;
  targetX: number;
  targetY: number;
  targetScale: number;
  targetDepth: number;
  fact: string;
}

const COMPONENTS: ArchComponentDef[] = [
  {
    id: 'comp_roof',
    stepOrder: 2,
    label: 'Lầu Ngũ Phụng (9 mái lưu ly)',
    desc: 'Tầng gỗ sơn son 2 tầng dựng phía trên nền đài chữ U',
    texture: 'fg_nguphung_pavilion_roof',
    targetX: 705,
    targetY: 465,
    targetScale: 0.7,
    targetDepth: 140,
    fact: 'Lầu Ngũ Phụng gồm 2 tầng, 9 bộ mái lợp ngói hoàng lưu ly ở giữa và thanh lưu ly ở hai bên.',
  },
  {
    id: 'comp_path',
    stepOrder: 0,
    label: 'Trục đường đá thanh Dũng Đạo',
    desc: 'Nền đường đá thanh lát thẳng theo trục Nam – Bắc',
    texture: 'ground_bluestone_path',
    targetX: 690,
    targetY: 695,
    targetScale: 1.12,
    targetDepth: 110,
    fact: 'Trục Dũng Đạo lát đá thanh định hướng toàn bộ không gian nghi lễ từ Ngọ Môn tới Điện Thái Hòa.',
  },
  {
    id: 'comp_bridge',
    stepOrder: 3,
    label: 'Cầu Trung Đạo (phía sau Ngọ Môn)',
    desc: 'Cầu đá lan can hoa chanh bắc qua Hồ Thái Dịch nối tiếp vào trong',
    texture: 'bridge_cau_trungdao',
    targetX: 695,
    targetY: 360,
    targetScale: 0.68,
    targetDepth: 105,
    fact: 'Đi qua cổng Ngọ Môn là Cầu Trung Đạo bắc qua hồ sen Thái Dịch dẫn thẳng vào Sân Đại Triều Nghi.',
  },
  {
    id: 'comp_base',
    stepOrder: 1,
    label: 'Nền đài Ngọ Môn chữ U (5 lối đi)',
    desc: 'Khối nền đá thanh & gạch vồ có 3 cửa giữa và 2 cửa vòm cánh bên',
    texture: 'arch_ngomon_base',
    targetX: 690,
    targetY: 595,
    targetScale: 0.75,
    targetDepth: 125,
    fact: 'Nền đài hình chữ U vững chắc mở 5 lối đi phân bậc rõ ràng cho Vua, quan văn – võ và binh lính.',
  },
];

export class ArchitectureReconstructionScene extends BaseMiniGameScene {
  private nextStep = 0;
  private placedIds = new Set<string>();
  private btnContainers = new Map<string, Phaser.GameObjects.Container>();
  private blueprintHintText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENE_KEYS.MG_ARCHITECTURE_RECONSTRUCTION);
  }

  create(): void {
    this.nextStep = 0;
    this.placedIds.clear();
    this.btnContainers.clear();

    this.buildFrame(
      'PHỤC DỰNG KIẾN TRÚC NGỌ MÔN (RECONSTRUCTION)',
      'Lắp ghép 4 cấu phần kiến trúc theo đúng trình tự kết cấu (Từ trục nền đá → Nền đài chữ U → Lầu Ngũ Phụng → Cầu Trung Đạo phía sau).'
    );

    // Khung bản vẽ phục dựng bên trái
    const canvasX = 690;
    const canvasY = 530;
    const canvasW = 1090;
    const canvasH = 630;

    this.add.rectangle(canvasX, canvasY, canvasW + 10, canvasH + 10, HUE_PALETTE.darkWood).setStrokeStyle(3, HUE_PALETTE.gold);
    this.add.rectangle(canvasX, canvasY, canvasW, canvasH, 0xeadfc8, 1);

    // Lưới kỹ thuật mờ trên bản vẽ phục dựng
    const grid = this.add.graphics().setDepth(90);
    grid.lineStyle(1, 0xc9b48d, 0.45);
    for (let gx = canvasX - canvasW / 2; gx <= canvasX + canvasW / 2; gx += 64) {
      grid.lineBetween(gx, canvasY - canvasH / 2, gx, canvasY + canvasH / 2);
    }
    for (let gy = canvasY - canvasH / 2; gy <= canvasY + canvasH / 2; gy += 64) {
      grid.lineBetween(canvasX - canvasW / 2, gy, canvasX + canvasW / 2, gy);
    }

    this.blueprintHintText = this.add
      .text(canvasX, 234, 'Bản vẽ Phục dựng Mặt cắt Trục Ngọ Môn — Chọn bộ phận đúng ở bảng bên phải để lắp ghép', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#6b5344',
      })
      .setOrigin(0.5)
      .setDepth(200);

    // Bảng danh sách 4 bộ phận kiến trúc (đã xáo trộn) bên phải
    const sideX = 1275;
    const sideW = 525;
    this.add.rectangle(sideX + sideW / 2, canvasY, sideW, canvasH, 0xf8f3e5, 1).setStrokeStyle(2, HUE_PALETTE.gold);

    this.add.text(sideX + 24, 240, 'CẤU PHẦN KIẾN TRÚC CẦN LẮP:', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    let cy = 344;
    for (const comp of COMPONENTS) {
      const c = this.add.container(sideX + sideW / 2, cy);
      const bg = this.add
        .rectangle(0, 0, sideW - 36, 118, 0xfffaf0, 1)
        .setStrokeStyle(2.5, HUE_PALETTE.darkWood, 0.9)
        .setInteractive({ useHandCursor: true });

      const thumb = this.add.image(-178, 0, comp.texture);
      thumb.setScale(Math.min(110 / thumb.width, 82 / thumb.height));

      const lbl = this.add.text(-105, -36, comp.label, {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: HUE_PALETTE.vermilionHex,
      });

      const desc = this.add.text(-105, -4, comp.desc, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '14px',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: 325 },
      });

      c.add([bg, thumb, lbl, desc]);

      bg.on('pointerover', () => bg.setFillStyle(0xfff0d4, 1));
      bg.on('pointerout', () => bg.setFillStyle(0xfffaf0, 1));
      bg.on('pointerdown', () => this.tryAssemble(comp));

      this.btnContainers.set(comp.id, c);
      cy += 132;
    }

    this.refreshProgress();
  }

  private tryAssemble(comp: ArchComponentDef): void {
    if (this.isCompleted || this.placedIds.has(comp.id)) return;
    this.attemptCount += 1;

    if (comp.stepOrder === this.nextStep) {
      this.placedIds.add(comp.id);
      this.nextStep += 1;
      audioManager.playDiscoveryChime();

      // Dựng lớp kiến trúc lên bản vẽ với hiệu ứng đáp xuống mượt mà
      const placed = this.add
        .image(comp.targetX, comp.targetY - 30, comp.texture)
        .setScale(comp.targetScale)
        .setAlpha(0)
        .setDepth(comp.targetDepth);

      this.tweens.add({
        targets: placed,
        y: comp.targetY,
        alpha: 1,
        duration: 360,
        ease: 'Back.easeOut',
      });

      // Làm mờ nút đã lắp
      const btn = this.btnContainers.get(comp.id);
      btn?.setAlpha(0.42);

      this.showFeedback(`Lắp đúng bước ${this.nextStep}/4 ("${comp.label}")! ${comp.fact}`, 'success');
      this.refreshProgress();

      if (this.nextStep === COMPONENTS.length) {
        this.blueprintHintText.setText('✓ HOÀN THÀNH PHỤC DỰNG TỔNG THỂ NGỌ MÔN – LẦU NGŨ PHỤNG – CẦU TRUNG ĐẠO!');
        this.markCompleted(
          'Em đã phục dựng hoàn chỉnh trục kiến trúc Ngọ Môn từ nền đá Dũng Đạo, nền đài chữ U 5 lối đi, Lầu Ngũ Phụng 9 mái lưu ly tới Cầu Trung Đạo!'
        );
      }
    } else {
      audioManager.playUIClick();
      this.showFeedback(
        `Chưa đúng trình tự kết cấu! ${this.getContextHint()}`,
        'warn'
      );
      this.publishMiniGameState({ assembledCount: this.nextStep });
    }
  }

  private refreshProgress(): void {
    this.statusText.setText(`Tiến độ phục dựng: ${this.nextStep}/${COMPONENTS.length} lớp kiến trúc`);
    this.publishMiniGameState({ assembledCount: this.nextStep, total: COMPONENTS.length });
  }

  protected getContextHint(): string {
    const hints = [
      'Bước 1: Cần đặt phần nền lối đi dưới cùng (Trục đường đá thanh Dũng Đạo) trước tiên.',
      'Bước 2: Trên nền đường đá, hãy dựng khối nền đài chữ U 5 lối đi của Ngọ Môn.',
      'Bước 3: Sau khi có nền đài vững chắc, hãy dựng tầng gỗ 2 tầng 9 mái (Lầu Ngũ Phụng) lên trên.',
      'Bước 4: Cuối cùng, lắp Cầu Trung Đạo phía sau Ngọ Môn nối vào Sân Đại Triều Nghi.',
    ];
    return hints[this.nextStep] ?? 'Em đã hoàn thành phục dựng toàn bộ công trình!';
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene });
  }
}
