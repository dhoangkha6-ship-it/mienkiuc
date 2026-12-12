import Phaser from 'phaser';
import { GAME_WIDTH } from '../../config/gameConfig';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import type { FacingDirection } from '../animation/CharacterAnimator';
import type { NavPoint } from '../navigation/NavGrid';
import {
  NGO_MON_ROYAL_GATE,
  PALACE_BUILDINGS,
  PALACE_ROADS,
  PALACE_WATERS,
  type LandmarkHistoricalStatus,
} from '../world/ImperialPalaceData';

export interface MiniMapInitPayload {
  mapId: string;
  title: string;
  worldWidth: number;
  worldHeight: number;
  paintedMapTexture?: string;
  waterRects: Array<{ x: number; y: number; w: number; h: number }>;
  buildings: Array<{ x: number; y: number; w: number; h: number }>;
  doorways: Array<{ x: number; y: number }>;
  npcs: Array<{ x: number; y: number }>;
  hotspots: Array<{ x: number; y: number }>;
}

const MINIMAP_STATUS_COLOR: Record<LandmarkHistoricalStatus, number> = {
  existing: 0xd9a84e,
  restored: 0xf4cc64,
  foundation_ruin: 0xa49d8d,
  garden: 0x52a373,
  gate: 0xcc5940,
  water: 0x458e9b,
};

export class MiniMapWidget {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private bgFrame: Phaser.GameObjects.Graphics;
  private mapThumb: Phaser.GameObjects.Image | null = null;
  private overlayLayer: Phaser.GameObjects.Graphics;
  private routeLayer: Phaser.GameObjects.Graphics;
  private playerArrow: Phaser.GameObjects.Triangle;
  private titleText: Phaser.GameObjects.Text;
  private compassText: Phaser.GameObjects.Text;
  private expandHint: Phaser.GameObjects.Text;
  private hitZone: Phaser.GameObjects.Rectangle;

  private readonly boxW = 208;
  private readonly headerH = 28;
  private readonly footerH = 18;
  private readonly pad = 8;
  private innerW = 192;
  private innerH = 176;
  private worldWidth = 4800;
  private worldHeight = 4400;
  private visible = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const x = GAME_WIDTH - this.boxW - 22;
    const y = 78;

    this.container = scene.add.container(x, y).setDepth(7500);

    this.bgFrame = scene.add.graphics();
    this.titleText = scene.add.text(10, 6, 'Hoàng cung Huế', {
      fontFamily: '"Lora", Georgia, serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#FFF4DE',
    });

    this.compassText = scene.add
      .text(this.boxW - 10, 7, 'B ▲', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#E4C18C',
      })
      .setOrigin(1, 0);

    this.overlayLayer = scene.add.graphics({ x: this.pad, y: this.headerH });
    this.routeLayer = scene.add.graphics({ x: this.pad, y: this.headerH });

    this.playerArrow = scene.add
      .triangle(this.pad, this.headerH, 0, -7, 5.5, 6, -5.5, 6, 0xffe38f, 1)
      .setStrokeStyle(1.6, 0x163028, 1);

    this.expandHint = scene.add
      .text(this.boxW / 2, this.headerH + this.innerH + 9, 'Nhấn để mở Bản đồ lớn [M]', {
        fontFamily: '"Be Vietnam Pro", "Segoe UI", sans-serif',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#E6D4B2',
      })
      .setOrigin(0.5);

    this.hitZone = scene.add
      .rectangle(this.boxW / 2, (this.headerH + this.innerH + this.footerH) / 2, this.boxW, this.headerH + this.innerH + this.footerH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.hitZone.on('pointerdown', () => {
      gameEvents.emit(GAME_EVENTS.FULL_MAP_TOGGLE);
    });

    this.container.add([
      this.bgFrame,
      this.titleText,
      this.compassText,
      this.overlayLayer,
      this.routeLayer,
      this.playerArrow,
      this.expandHint,
      this.hitZone,
    ]);
    this.redrawFrame();
  }

  private redrawFrame(): void {
    const totalH = this.headerH + this.innerH + this.footerH + 4;
    this.bgFrame.clear();
    this.bgFrame.fillStyle(0x163128, 0.88);
    this.bgFrame.fillRoundedRect(0, 0, this.boxW, totalH, 12);
    this.bgFrame.lineStyle(1.5, 0xe4c18c, 0.9);
    this.bgFrame.strokeRoundedRect(0, 0, this.boxW, totalH, 12);
    this.expandHint.setY(this.headerH + this.innerH + 11);
    this.hitZone.setPosition(this.boxW / 2, totalH / 2);
    this.hitZone.setSize(this.boxW, totalH);
  }

  public initMap(data: MiniMapInitPayload): void {
    this.worldWidth = Math.max(1, data.worldWidth);
    this.worldHeight = Math.max(1, data.worldHeight);

    const aspect = this.worldHeight / this.worldWidth;
    this.innerW = this.boxW - this.pad * 2;
    this.innerH = Math.round(Phaser.Math.Clamp(this.innerW * aspect, 130, 198));
    this.redrawFrame();

    const shortLabel =
      data.mapId === 'ch01_thaihoa_hall'
        ? 'Điện Thái Hòa'
        : data.mapId.startsWith('ch02_')
          ? 'Lăng Minh Mạng'
          : 'Hoàng cung Huế';
    this.titleText.setText(shortLabel);

    if (this.mapThumb) {
      this.mapThumb.destroy();
      this.mapThumb = null;
    }

    const sx = this.innerW / this.worldWidth;
    const sy = this.innerH / this.worldHeight;
    const g = this.overlayLayer;
    g.clear();
    this.routeLayer.clear();

    if (data.mapId === 'ch01_imperial_courtyard') {
      // Vẽ trực tiếp địa hình Hoàng cung Huế chuẩn từ ImperialPalaceData
      g.fillStyle(0x3a644b, 0.92);
      g.fillRect(0, 0, this.innerW, this.innerH);

      // Hồ & hào nước
      g.fillStyle(0x4b9aa6, 0.94);
      for (const w of PALACE_WATERS) {
        g.fillRect(w.x * sx, w.y * sy, Math.max(2, w.w * sx), Math.max(2, w.h * sy));
      }

      // Hệ thống Đường số 1 → số 10 & sân lễ
      g.fillStyle(0xe5dbc4, 0.94);
      for (const r of PALACE_ROADS) {
        g.fillRect(r.x * sx, r.y * sy, Math.max(2, r.w * sx), Math.max(2, r.h * sy));
      }

      // Tường Hoàng thành
      g.lineStyle(1.4, 0xa86048, 0.95);
      g.strokeRect(320 * sx, 340 * sy, 4160 * sx, 3420 * sy);

      // 19 công trình di tích
      for (const b of PALACE_BUILDINGS) {
        g.fillStyle(MINIMAP_STATUS_COLOR[b.status] ?? 0xd9a84e, 0.96);
        g.fillRect(b.x * sx, b.y * sy, Math.max(4, b.w * sx), Math.max(3, b.h * sy));
      }

      // Chấm đỏ nhỏ thể hiện Cửa Vua Ngọ Môn bị chặn
      const rg = NGO_MON_ROYAL_GATE.blocker;
      g.fillStyle(0xe84d3d, 1);
      g.fillCircle((rg.x + rg.w / 2) * sx, (rg.y + rg.h / 2) * sy, 2.6);
    } else if (data.paintedMapTexture && this.scene.textures.exists(data.paintedMapTexture)) {
      this.mapThumb = this.scene.add
        .image(this.pad, this.headerH, data.paintedMapTexture)
        .setOrigin(0, 0)
        .setDisplaySize(this.innerW, this.innerH)
        .setAlpha(0.95);
      this.container.addAt(this.mapThumb, 1);
    } else {
      g.fillStyle(0x27473c, 0.72);
      g.fillRect(0, 0, this.innerW, this.innerH);

      g.fillStyle(0x478a88, 0.9);
      for (const w of data.waterRects) {
        g.fillRect(w.x * sx, w.y * sy, w.w * sx, w.h * sy);
      }

      g.fillStyle(0xd8b578, 0.92);
      for (const b of data.buildings) {
        g.fillRect(b.x * sx, b.y * sy, Math.max(5, b.w * sx), Math.max(4, b.h * sy));
      }
    }

    // Viền khung bản đồ bên trong
    g.lineStyle(1, 0xe4c18c, 0.7);
    g.strokeRect(0, 0, this.innerW, this.innerH);

    // Cửa chuyển cảnh (ngọc lục bảo sáng)
    for (const d of data.doorways) {
      g.fillStyle(0x7be8b3, 1);
      g.lineStyle(1, 0x163128, 0.9);
      g.fillCircle(d.x * sx, d.y * sy, 3.2);
      g.strokeCircle(d.x * sx, d.y * sy, 3.2);
    }

    // Điểm quan sát di sản (vàng champagne)
    for (const hs of data.hotspots) {
      g.fillStyle(0xffe8a3, 0.92);
      g.fillCircle(hs.x * sx, hs.y * sy, 2.2);
    }

    // Nhân vật NPC nhiệm vụ (tím Huế sáng)
    for (const npc of data.npcs) {
      g.fillStyle(0xe5d4f8, 1);
      g.lineStyle(1, 0x2a2338, 0.9);
      g.fillCircle(npc.x * sx, npc.y * sy, 2.8);
      g.strokeCircle(npc.x * sx, npc.y * sy, 2.8);
    }
  }

  public setRoute(points: NavPoint[]): void {
    this.routeLayer.clear();
    if (!points || points.length < 2) return;

    const sx = this.innerW / this.worldWidth;
    const sy = this.innerH / this.worldHeight;

    this.routeLayer.lineStyle(2.4, 0xffe46e, 0.96);
    this.routeLayer.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) this.routeLayer.moveTo(pt.x * sx, pt.y * sy);
      else this.routeLayer.lineTo(pt.x * sx, pt.y * sy);
    });
    this.routeLayer.strokePath();

    const last = points[points.length - 1];
    this.routeLayer.fillStyle(0xffe46e, 1);
    this.routeLayer.fillCircle(last.x * sx, last.y * sy, 4);
    this.routeLayer.lineStyle(1.4, 0x163128, 1);
    this.routeLayer.strokeCircle(last.x * sx, last.y * sy, 4);
  }

  public updatePlayer(px: number, py: number, facing?: FacingDirection, angleDeg?: number): void {
    const nx = Phaser.Math.Clamp(px / this.worldWidth, 0, 1);
    const ny = Phaser.Math.Clamp(py / this.worldHeight, 0, 1);
    this.playerArrow.setPosition(this.pad + nx * this.innerW, this.headerH + ny * this.innerH);

    if (typeof angleDeg === 'number') {
      this.playerArrow.setAngle(angleDeg);
      return;
    }

    if (facing === 'up') this.playerArrow.setAngle(0);
    else if (facing === 'right') this.playerArrow.setAngle(90);
    else if (facing === 'down') this.playerArrow.setAngle(180);
    else if (facing === 'left') this.playerArrow.setAngle(-90);
  }

  public toggle(): boolean {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);
    return this.visible;
  }

  public isVisible(): boolean {
    return this.visible;
  }
}
