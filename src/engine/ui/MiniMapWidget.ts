import Phaser from 'phaser';
import { GAME_WIDTH } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';

export interface MiniMapInitPayload {
  mapId: string;
  title: string;
  worldWidth: number;
  worldHeight: number;
  waterRects: Array<{ x: number; y: number; w: number; h: number }>;
  buildings: Array<{ x: number; y: number; w: number; h: number }>;
  doorways: Array<{ x: number; y: number }>;
  npcs: Array<{ x: number; y: number }>;
  hotspots: Array<{ x: number; y: number }>;
}

export class MiniMapWidget {
  private container: Phaser.GameObjects.Container;
  private staticLayer: Phaser.GameObjects.Graphics;
  private playerDot: Phaser.GameObjects.Arc;
  private titleText: Phaser.GameObjects.Text;
  private readonly boxW = 240;
  private readonly boxH = 190;
  private worldWidth = 2400;
  private worldHeight = 2000;
  private visible = true;

  constructor(scene: Phaser.Scene) {
    const x = GAME_WIDTH - this.boxW - 24;
    const y = 94;

    this.container = scene.add.container(x, y).setDepth(7500);

    const bg = scene.add
      .rectangle(0, 0, this.boxW, this.boxH + 28, HUE_PALETTE.darkWood, 0.86)
      .setOrigin(0, 0)
      .setStrokeStyle(2, HUE_PALETTE.gold, 0.95);

    this.titleText = scene.add.text(10, 6, 'Bản đồ nhỏ [M]', {
      fontFamily: '"Segoe UI", system-ui, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: HUE_PALETTE.goldBrightHex,
    });

    this.staticLayer = scene.add.graphics({ x: 8, y: 26 });
    this.playerDot = scene.add.circle(8, 26, 4.5, 0xff4d4f, 1).setStrokeStyle(2, 0xffffff, 1);

    this.container.add([bg, this.titleText, this.staticLayer, this.playerDot]);
  }

  public initMap(data: MiniMapInitPayload): void {
    this.worldWidth = Math.max(1, data.worldWidth);
    this.worldHeight = Math.max(1, data.worldHeight);
    const shortLabel =
      data.mapId === 'ch01_thaihoa_hall'
        ? 'Điện Thái Hòa'
        : data.mapId.startsWith('ch02_')
          ? 'Lăng Minh Mạng'
          : 'Hoàng thành Huế';
    this.titleText.setText(`${shortLabel} [M]`);

    const innerW = this.boxW - 16;
    const innerH = this.boxH - 10;
    const sx = innerW / this.worldWidth;
    const sy = innerH / this.worldHeight;

    const g = this.staticLayer;
    g.clear();

    // Nền sân gạch
    g.fillStyle(0xd9b38c, 0.35);
    g.fillRect(0, 0, innerW, innerH);
    g.lineStyle(1, HUE_PALETTE.gold, 0.55);
    g.strokeRect(0, 0, innerW, innerH);

    // Mặt nước Hồ Thái Dịch
    g.fillStyle(HUE_PALETTE.riverBlue, 0.85);
    for (const w of data.waterRects) {
      g.fillRect(w.x * sx, w.y * sy, w.w * sx, w.h * sy);
    }

    // Công trình kiến trúc
    g.fillStyle(HUE_PALETTE.gold, 0.9);
    for (const b of data.buildings) {
      g.fillRect(b.x * sx, b.y * sy, Math.max(6, b.w * sx), Math.max(5, b.h * sy));
    }

    // Cửa chuyển cảnh (màu xanh lá sáng)
    g.fillStyle(0x52c41a, 1);
    for (const d of data.doorways) {
      g.fillRect(d.x * sx - 4, d.y * sy - 3, 8, 6);
    }

    // Điểm quan sát di sản (vàng nhạt)
    g.fillStyle(0xffe58f, 0.95);
    for (const hs of data.hotspots) {
      g.fillCircle(hs.x * sx, hs.y * sy, 2.5);
    }

    // NPC (tím Huế sáng)
    g.fillStyle(0xd3adf7, 1);
    for (const npc of data.npcs) {
      g.fillCircle(npc.x * sx, npc.y * sy, 3);
    }
  }

  public updatePlayer(px: number, py: number): void {
    const innerW = this.boxW - 16;
    const innerH = this.boxH - 10;
    const nx = Phaser.Math.Clamp(px / this.worldWidth, 0, 1);
    const ny = Phaser.Math.Clamp(py / this.worldHeight, 0, 1);
    this.playerDot.setPosition(8 + nx * innerW, 26 + ny * innerH);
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
