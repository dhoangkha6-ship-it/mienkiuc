import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { UIButton } from '../../ui/UIButton';
import { BaseMiniGameScene } from './BaseMiniGameScene';

interface ArtifactHotspot {
  id: string;
  viewIndex: number; // 0 = Bia đá Phẩm trật, 1 = Bình phong Khảm sành sứ Huế
  label: string;
  dx: number; // lệch tương đối so với tâm hiện vật ở zoom 1.0
  dy: number;
  hint: string;
  finding: string;
}

interface ArtifactViewDef {
  title: string;
  texture: string;
  baseScale: number;
  caption: string;
}

const VIEWS: ArtifactViewDef[] = [
  {
    title: 'Góc nhìn 1: Bia đá Phẩm trật Sân Đại Triều Nghi',
    texture: 'prop_mandarin_stele',
    baseScale: 2.0,
    caption: 'Bia đá thanh chạm nổi hoa sen ở trán bia, đặt thành hai hàng Văn giai – Võ giai trên Sân Đại Triều Nghi.',
  },
  {
    title: 'Góc nhìn 2: Bình phong Khảm sành sứ Huế',
    texture: 'prop_binh_phong',
    baseScale: 1.9,
    caption: 'Bình phong cung đình lợp mái lưu ly thu nhỏ và khảm hoa sen nhiều màu sắc ở chính giữa.',
  },
];

const HOTSPOTS: ArtifactHotspot[] = [
  {
    id: 'art_stele_top',
    viewIndex: 0,
    label: 'Trán bia chạm hoa sen & vân mây',
    dx: 0,
    dy: -165,
    hint: 'Ở Góc nhìn 1 (Bia đá), hãy soi phần đỉnh vòm cong phía trên cùng của tấm bia.',
    finding: 'Trán bia đá phẩm trật được chạm khắc hoa sen và vân mây thanh nhã — biểu trưng sự thanh cao trong Nho giáo và văn hóa Huế.',
  },
  {
    id: 'art_stele_base',
    viewIndex: 0,
    label: 'Đế đá thanh hai bậc vững chãi',
    dx: 0,
    dy: 160,
    hint: 'Ở Góc nhìn 1 (Bia đá), hãy kiểm tra phần chân đế đá khắc cánh sen nâng đỡ thân bia.',
    finding: 'Chân đế đá thanh đẽo gọt chắc chắn giúp hàng bia phẩm trật đứng vững qua hàng trăm năm mưa nắng miền Trung.',
  },
  {
    id: 'art_screen_lotus',
    viewIndex: 1,
    label: 'Ô trung tâm khảm hoa sen trên Bình phong',
    dx: 0,
    dy: 10,
    hint: 'Chuyển sang Góc nhìn 2 (Bình phong) và soi chính giữa mặt bình phong nơi có họa tiết hoa sen.',
    finding: 'Ô trung tâm bình phong khảm mảnh sành sứ hình hoa sen rực rỡ, mang ý nghĩa phong thủy chắn gió xấu và tôn vẻ tao nhã cho không gian cung đình.',
  },
];

export class ArtifactInvestigationScene extends BaseMiniGameScene {
  private currentView = 0;
  private zoomLevel = 1.0;
  private inspectedIds = new Set<string>();
  private stageContainer!: Phaser.GameObjects.Container;
  private viewTitleText!: Phaser.GameObjects.Text;
  private zoomLabelText!: Phaser.GameObjects.Text;
  private checklistTexts = new Map<string, Phaser.GameObjects.Text>();

  constructor() {
    super(SCENE_KEYS.MG_ARTIFACT_INVESTIGATION);
  }

  create(): void {
    this.currentView = 0;
    this.zoomLevel = 1.0;
    this.inspectedIds.clear();
    this.checklistTexts.clear();

    this.buildFrame(
      'SOI HIỆN VẬT DI SẢN (ARTIFACT INVESTIGATION)',
      'Sử dụng nút Phóng to/Thu nhỏ và chuyển Đổi góc nhìn hiện vật, sau đó nhấp vào các điểm sáng để giám định đủ 3 chi tiết.'
    );

    // Bàn soi hiện vật trung tâm
    const stageX = 680;
    const stageY = 535;
    const stageW = 1080;
    const stageH = 620;

    this.add.rectangle(stageX, stageY, stageW + 10, stageH + 10, HUE_PALETTE.darkWood).setStrokeStyle(3, HUE_PALETTE.gold);
    this.add.rectangle(stageX, stageY, stageW, stageH, 0x2a201b, 1);

    // Mask cắt gọn khi phóng to 2.0x
    const maskShape = this.make.graphics({});
    maskShape.fillRect(stageX - stageW / 2, stageY - stageH / 2, stageW, stageH);
    const mask = maskShape.createGeometryMask();

    this.stageContainer = this.add.container(stageX, stageY).setMask(mask);

    this.viewTitleText = this.add
      .text(stageX, 246, '', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldBrightHex,
        backgroundColor: 'rgba(28, 20, 17, 0.85)',
        padding: { x: 14, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(250);

    // Bảng điều khiển kính lúp & chuyển góc nhìn bên phải
    const sideX = 1270;
    const sideW = 530;
    this.add.rectangle(sideX + sideW / 2, stageY, sideW, stageH, 0xf8f3e5, 1).setStrokeStyle(2, HUE_PALETTE.gold);

    this.add.text(sideX + 24, 244, 'CÔNG CỤ GIÁM ĐỊNH:', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    this.zoomLabelText = this.add.text(sideX + 24, 282, 'Độ phóng đại: 1.0×', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: HUE_PALETTE.darkWoodHex,
    });

    new UIButton(this, {
      x: sideX + 135,
      y: 338,
      width: 210,
      height: 46,
      fontSize: 16,
      label: 'Phóng to (+)',
      onClick: () => this.setZoom(Math.min(2.0, Number((this.zoomLevel + 0.5).toFixed(1)))),
    });

    new UIButton(this, {
      x: sideX + 385,
      y: 338,
      width: 210,
      height: 46,
      fontSize: 16,
      label: 'Thu nhỏ (-)',
      onClick: () => this.setZoom(Math.max(1.0, Number((this.zoomLevel - 0.5).toFixed(1)))),
    });

    new UIButton(this, {
      x: sideX + sideW / 2,
      y: 404,
      width: 460,
      height: 48,
      fontSize: 17,
      label: 'Đổi góc nhìn Hiện vật (Bia đá ↔ Bình phong)',
      onClick: () => {
        this.currentView = (this.currentView + 1) % VIEWS.length;
        this.renderCurrentView();
      },
    });

    this.add.text(sideX + 24, 456, 'HỒ SƠ CHI TIẾT CẦN SOI (3 MỤC):', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    let ly = 498;
    for (const hs of HOTSPOTS) {
      const txt = this.add.text(sideX + 24, ly, `○  ${hs.label} (Góc nhìn ${hs.viewIndex + 1})`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: sideW - 48 },
      });
      this.checklistTexts.set(hs.id, txt);
      ly += 62;
    }

    this.renderCurrentView();
    this.refreshProgress();
  }

  private setZoom(nextZoom: number): void {
    this.zoomLevel = nextZoom;
    this.zoomLabelText.setText(`Độ phóng đại: ${this.zoomLevel.toFixed(1)}×`);
    this.tweens.add({
      targets: this.stageContainer,
      scale: this.zoomLevel,
      duration: 220,
      ease: 'Sine.easeOut',
    });
    this.publishMiniGameState({ zoomLevel: this.zoomLevel, currentView: this.currentView, inspectedCount: this.inspectedIds.size });
  }

  private renderCurrentView(): void {
    this.stageContainer.removeAll(true);
    const view = VIEWS[this.currentView];
    this.viewTitleText.setText(view.title);

    const img = this.add.image(0, 0, view.texture).setScale(view.baseScale);
    this.stageContainer.add(img);

    const viewHotspots = HOTSPOTS.filter((h) => h.viewIndex === this.currentView);
    for (const hs of viewHotspots) {
      const done = this.inspectedIds.has(hs.id);
      const ring = this.add
        .circle(hs.dx, hs.dy, 26, done ? 0x52c41a : HUE_PALETTE.goldBright, done ? 0.35 : 0.28)
        .setStrokeStyle(3.5, done ? 0x95de64 : HUE_PALETTE.goldBright, 1)
        .setInteractive({ useHandCursor: true });

      const icon = this.add
        .text(hs.dx, hs.dy, done ? '✓' : '🔍', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#FFFFFF',
        })
        .setOrigin(0.5);

      ring.on('pointerdown', () => {
        if (this.isCompleted) return;
        this.attemptCount += 1;
        this.inspectedIds.add(hs.id);
        audioManager.playDiscoveryChime();
        this.checklistTexts
          .get(hs.id)
          ?.setText(`✓  ${hs.label}`)
          .setColor(HUE_PALETTE.jadeHex)
          .setFontStyle('bold');

        this.showFeedback(`Giám định "${hs.label}": ${hs.finding}`, 'success');
        this.renderCurrentView();
        this.refreshProgress();

        if (this.inspectedIds.size === HOTSPOTS.length) {
          this.markCompleted(
            'Em đã hoàn thành giám định cả hai hiện vật tiêu biểu (Bia đá Phẩm trật Sân Đại Triều & Bình phong Khảm sành sứ Huế)!'
          );
        }
      });

      this.stageContainer.add([ring, icon]);
    }

    this.showFeedback(view.caption, 'info');
    this.publishMiniGameState({ zoomLevel: this.zoomLevel, currentView: this.currentView, inspectedCount: this.inspectedIds.size });
  }

  private refreshProgress(): void {
    this.statusText.setText(`Tiến độ giám định: ${this.inspectedIds.size}/${HOTSPOTS.length} chi tiết hiện vật`);
    this.publishMiniGameState({
      zoomLevel: this.zoomLevel,
      currentView: this.currentView,
      inspectedCount: this.inspectedIds.size,
      total: HOTSPOTS.length,
    });
  }

  protected getContextHint(): string {
    const next = HOTSPOTS.find((h) => !this.inspectedIds.has(h.id));
    if (!next) return 'Em đã giám định đủ cả 3 chi tiết hiện vật rồi!';
    return next.hint;
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene });
  }
}
