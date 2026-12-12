import Phaser from 'phaser';
import { SCENE_KEYS } from '../../../config/gameConfig';
import { HUE_PALETTE } from '../../../config/qualityPresets';
import { audioManager } from '../../audio/AudioManager';
import { UIButton } from '../../ui/UIButton';
import { BaseMiniGameScene, type MiniGameLaunchData } from './BaseMiniGameScene';

interface PhotoTargetDef {
  id: string;
  zoneId: string;
  title: string;
  characteristic: string;
  texture: string;
  // Tọa độ tương đối tâm đặc điểm cần căn khung ngắm
  targetRx: number;
  targetRy: number;
  hint: string;
  fact: string;
}

const PHOTO_TARGETS: PhotoTargetDef[] = [
  {
    id: 'ph_ngomon',
    zoneId: 'zone_ngomon',
    title: '1. Ngọ Môn & Lầu Ngũ Phụng',
    characteristic: 'Căn khung ngắm vào 5 lối đi & 9 bộ mái hoàng – thanh lưu ly',
    texture: 'bg_title_hue',
    targetRx: 0.52,
    targetRy: 0.50,
    hint: 'Hãy đưa khung ngắm máy ảnh về trung tâm bức ảnh nơi thấy rõ cả nền đài 5 cửa và Lầu Ngũ Phụng.',
    fact: 'Góc chụp chính diện Ngọ Môn thể hiện rõ bố cục chữ U vững chãi và tầng mái uy nghi xây năm 1833.',
  },
  {
    id: 'ph_bridge',
    zoneId: 'zone_bridge',
    title: '2. Cầu Trung Đạo & Hồ Thái Dịch',
    characteristic: 'Căn khung ngắm vào lan can hoa chanh truyền thống trên cầu đá',
    texture: 'bridge_cau_trungdao',
    targetRx: 0.50,
    targetRy: 0.50,
    hint: 'Căn khung ngắm vào chính giữa nhịp cầu đá nơi nổi bật họa tiết hoa chanh Huế.',
    fact: 'Cầu Trung Đạo nối Ngọ Môn với Sân Đại Triều Nghi qua hồ sen Thái Dịch theo trục đối xứng Nam – Bắc.',
  },
  {
    id: 'ph_thaihoa',
    zoneId: 'zone_daitrieu',
    title: '3. Mái Trùng thiềm điệp ốc Điện Thái Hòa',
    characteristic: 'Căn khung ngắm vào bộ mái kép lợp ngói hoàng lưu ly & lưỡng long chầu nhật',
    texture: 'arch_thaihoa_palace',
    targetRx: 0.48,
    targetRy: 0.36,
    hint: 'Hướng khung ngắm lên phần mái vàng hai tầng (trùng thiềm điệp ốc) của Điện Thái Hòa.',
    fact: 'Kiến trúc "trùng thiềm điệp ốc" của Điện Thái Hòa lợp ngói hoàng lưu ly là đỉnh cao mỹ thuật cung đình Huế.',
  },
];

export interface PhotoHuntLaunchData extends MiniGameLaunchData {
  worldCapturedZoneIds?: string[];
}

export class PhotoHuntScene extends BaseMiniGameScene {
  private capturedIds = new Set<string>();
  private activeIndex = 0;
  private viewfinderRect = new Phaser.Geom.Rectangle(140, 224, 1080, 620);
  private aimX = 500;
  private aimY = 500;

  private subjectImg: Phaser.GameObjects.Image | null = null;
  private reticle!: Phaser.GameObjects.Container;
  private listTexts: Phaser.GameObjects.Text[] = [];

  constructor() {
    super(SCENE_KEYS.MG_PHOTO_HUNT);
  }

  init(data?: PhotoHuntLaunchData): void {
    super.init(data);
    this.capturedIds = new Set<string>();
    // Tự động ghi nhận các vùng người chơi đã tự đi bộ chụp bằng phím [C] trong thế giới chính!
    for (const zId of data?.worldCapturedZoneIds ?? []) {
      const match = PHOTO_TARGETS.find((t) => t.zoneId === zId);
      if (match) this.capturedIds.add(match.id);
    }
    this.activeIndex = Math.max(
      0,
      PHOTO_TARGETS.findIndex((t) => !this.capturedIds.has(t.id))
    );
  }

  create(): void {
    this.listTexts = [];
    this.buildFrame(
      'SĂN ẢNH KIẾN TRÚC THỰC ĐỊA (PHOTO HUNT)',
      'Di chuyển khung ngắm máy ảnh vào đúng đặc điểm kiến trúc yêu cầu (hoặc chụp bằng phím [C] khi khám phá thế giới) rồi nhấn "Chụp ảnh".'
    );

    // Khung ống ngắm máy ảnh
    this.add
      .rectangle(
        this.viewfinderRect.centerX,
        this.viewfinderRect.centerY,
        this.viewfinderRect.width + 12,
        this.viewfinderRect.height + 12,
        0x221a16
      )
      .setStrokeStyle(4, HUE_PALETTE.gold);

    const viewportBg = this.add
      .rectangle(
        this.viewfinderRect.centerX,
        this.viewfinderRect.centerY,
        this.viewfinderRect.width,
        this.viewfinderRect.height,
        0xeadfc8
      )
      .setInteractive({ useHandCursor: true });

    viewportBg.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.isCompleted) return;
      this.aimX = Phaser.Math.Clamp(p.x, this.viewfinderRect.left + 90, this.viewfinderRect.right - 90);
      this.aimY = Phaser.Math.Clamp(p.y, this.viewfinderRect.top + 70, this.viewfinderRect.bottom - 70);
      this.reticle.setPosition(this.aimX, this.aimY);
    });

    // Khung ngắm máy ảnh (Viewfinder Reticle)
    this.aimX = this.viewfinderRect.left + 210;
    this.aimY = this.viewfinderRect.top + 170;
    this.reticle = this.add.container(this.aimX, this.aimY).setDepth(300);
    const frame = this.add.rectangle(0, 0, 220, 150).setStrokeStyle(3, HUE_PALETTE.goldBright, 0.95);
    const crossH = this.add.rectangle(0, 0, 26, 2, HUE_PALETTE.goldBright, 0.9);
    const crossV = this.add.rectangle(0, 0, 2, 26, HUE_PALETTE.goldBright, 0.9);
    this.reticle.add([frame, crossH, crossV]);

    // Bảng danh sách 3 góc ảnh bên phải
    const sideX = 1270;
    const sideW = 530;
    this.add
      .rectangle(sideX + sideW / 2, this.viewfinderRect.centerY, sideW, this.viewfinderRect.height, 0xf8f3e5, 1)
      .setStrokeStyle(2, HUE_PALETTE.gold);

    this.add.text(sideX + 24, 246, 'NHIỆM VỤ ỐNG KÍNH (3 GÓC ẢNH):', {
      fontFamily: '"Times New Roman", "Segoe UI", serif',
      fontSize: '23px',
      fontStyle: 'bold',
      color: HUE_PALETTE.vermilionHex,
    });

    let ty = 304;
    PHOTO_TARGETS.forEach((t, idx) => {
      const card = this.add
        .rectangle(sideX + sideW / 2, ty + 46, sideW - 36, 98, 0xfffaf0, 1)
        .setStrokeStyle(2, 0xcab58f)
        .setInteractive({ useHandCursor: true });

      card.on('pointerdown', () => {
        audioManager.playUIClick();
        this.activeIndex = idx;
        this.loadActiveSubject();
      });

      const txt = this.add.text(sideX + 34, ty + 10, `${t.title}\n${t.characteristic}`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '15px',
        color: HUE_PALETTE.darkWoodHex,
        wordWrap: { width: sideW - 72 },
        lineSpacing: 4,
      });
      this.listTexts.push(txt);
      ty += 112;
    });

    // Nút Chụp ảnh
    new UIButton(this, {
      x: sideX + sideW / 2,
      y: 770,
      width: 340,
      height: 60,
      fontSize: 20,
      label: 'Chụp ảnh Tư liệu [C]',
      onClick: () => this.takePhotoAttempt(),
    });

    this.input.keyboard?.on('keydown-C', () => this.takePhotoAttempt());

    this.loadActiveSubject();
    this.refreshList();
  }

  private loadActiveSubject(): void {
    this.subjectImg?.destroy();
    const target = PHOTO_TARGETS[this.activeIndex];
    this.subjectImg = this.add.image(this.viewfinderRect.centerX, this.viewfinderRect.centerY, target.texture).setDepth(100);
    const scale = Math.min(
      (this.viewfinderRect.width - 40) / this.subjectImg.width,
      (this.viewfinderRect.height - 40) / this.subjectImg.height
    );
    this.subjectImg.setScale(scale);
    this.showFeedback(`Đang ngắm: ${target.title} — ${target.characteristic}. Nhấp lên ảnh để chỉnh khung ngắm rồi nhấn "Chụp ảnh".`, 'info');
  }

  private takePhotoAttempt(): void {
    if (this.isCompleted) return;
    const target = PHOTO_TARGETS[this.activeIndex];
    if (this.capturedIds.has(target.id)) {
      this.showFeedback(`Em đã chụp xong "${target.title}" rồi! Hãy chọn góc ảnh chưa chụp ở danh sách bên phải.`, 'info');
      return;
    }

    this.attemptCount += 1;
    const tx = this.viewfinderRect.x + target.targetRx * this.viewfinderRect.width;
    const ty = this.viewfinderRect.y + target.targetRy * this.viewfinderRect.height;
    const dist = Math.hypot(this.aimX - tx, this.aimY - ty);

    // Chớp màn trập máy ảnh
    const flash = this.add
      .rectangle(this.viewfinderRect.centerX, this.viewfinderRect.centerY, this.viewfinderRect.width, this.viewfinderRect.height, 0xffffff, 0.75)
      .setDepth(400);
    this.tweens.add({ targets: flash, alpha: 0, duration: 240, onComplete: () => flash.destroy() });

    if (dist <= 165) {
      this.capturedIds.add(target.id);
      audioManager.playDiscoveryChime();
      this.showFeedback(`Bức ảnh chuẩn xác! ${target.fact}`, 'success');
      this.refreshList();

      const nextMissing = PHOTO_TARGETS.findIndex((t) => !this.capturedIds.has(t.id));
      if (nextMissing >= 0) {
        this.activeIndex = nextMissing;
        this.time.delayedCall(650, () => {
          if (this.scene.isActive()) this.loadActiveSubject();
        });
      } else {
        this.markCompleted(
          'Em đã hoàn thành trọn bộ 3 bức ảnh tư liệu kiến trúc đặc trưng của Hoàng thành Huế (Ngọ Môn, Cầu Trung Đạo, Điện Thái Hòa)!'
        );
      }
    } else {
      audioManager.playUIClick();
      this.showFeedback(`Khung ngắm hơi lệch khỏi đặc điểm chính. Gợi ý: ${target.hint}`, 'warn');
      this.publishMiniGameState({ capturedCount: this.capturedIds.size });
    }
  }

  private refreshList(): void {
    PHOTO_TARGETS.forEach((t, i) => {
      const done = this.capturedIds.has(t.id);
      this.listTexts[i]
        ?.setText(`${done ? '✓ ' : '○ '}${t.title}\n${t.characteristic}`)
        .setColor(done ? HUE_PALETTE.jadeHex : HUE_PALETTE.darkWoodHex)
        .setFontStyle(done ? 'bold' : 'normal');
    });
    this.statusText.setText(`Ảnh tư liệu đã đạt chuẩn: ${this.capturedIds.size}/${PHOTO_TARGETS.length}`);
    this.publishMiniGameState({ capturedCount: this.capturedIds.size, total: PHOTO_TARGETS.length });
  }

  protected getContextHint(): string {
    const target = PHOTO_TARGETS[this.activeIndex];
    return `Gợi ý chụp "${target.title}": ${target.hint}`;
  }

  protected resetActivity(): void {
    this.scene.restart({ miniGameId: this.miniGameId, returnScene: this.returnScene, worldCapturedZoneIds: [] });
  }
}
