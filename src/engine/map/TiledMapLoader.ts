import Phaser from 'phaser';
import { HUE_PALETTE } from '../../config/qualityPresets';
import type { CollisionSystem, CollisionZoneDef } from '../collision/CollisionSystem';

export interface TiledProperty {
  name: string;
  type: string;
  value: string | number | boolean;
}

export interface TiledObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  polygon?: Array<{ x: number; y: number }>;
  properties?: TiledProperty[];
}

export interface TiledLayer {
  id: number;
  name: string;
  type: string;
  visible: boolean;
  opacity: number;
  objects?: TiledObject[];
}

export interface TiledMapData {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  properties?: TiledProperty[];
  layers: TiledLayer[];
}

export interface LocalZoneRegion {
  id: string;
  label: string;
  rect: Phaser.Geom.Rectangle;
}

export interface DoorwayTrigger {
  id: string;
  type: 'doorway' | 'exit_menu';
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  targetMap?: string;
  targetSpawn?: string;
}

export interface OcclusionLayerItem {
  sprite: Phaser.GameObjects.Image;
  fadeBounds: Phaser.Geom.Rectangle;
}

export interface LoadedMapResult {
  mapId: string;
  displayName: string;
  worldWidth: number;
  worldHeight: number;
  localZones: LocalZoneRegion[];
  doorways: DoorwayTrigger[];
  spawnPoints: Record<string, { x: number; y: number }>;
  npcSpawns: Array<{ id: string; x: number; y: number }>;
  hotspotIds: Array<{ hotspotId: string; x: number; y: number }>;
  waterTiles: Phaser.GameObjects.TileSprite[];
  waterRects: Phaser.Geom.Rectangle[];
  occlusionItems: OcclusionLayerItem[];
  animatedFoliage: Phaser.GameObjects.Image[];
  flags: Phaser.GameObjects.Container[];
  buildingMiniRects: Array<{ x: number; y: number; w: number; h: number }>;
  paintedMapTexture?: string;
  rendererMode?: string;
}

export function getProp<T>(props: TiledProperty[] | undefined, name: string, fallback: T): T {
  const found = props?.find((p) => p.name === name);
  return found !== undefined ? (found.value as T) : fallback;
}

export class TiledMapLoader {
  public static buildFromJSON(
    scene: Phaser.Scene,
    mapData: TiledMapData,
    collisionSystem: CollisionSystem
  ): LoadedMapResult {
    const mapId = getProp<string>(mapData.properties, 'mapId', 'unknown_map');
    const displayName = getProp<string>(mapData.properties, 'displayName', 'Hoàng thành Huế');
    const worldWidth = getProp<number>(mapData.properties, 'worldWidth', mapData.width * mapData.tilewidth);
    const worldHeight = getProp<number>(mapData.properties, 'worldHeight', mapData.height * mapData.tileheight);
    const rendererMode = getProp<string>(mapData.properties, 'rendererMode', '');
    const isLayeredPalace = rendererMode === 'imperial_palace_layered';

    const result: LoadedMapResult = {
      mapId,
      displayName,
      worldWidth,
      worldHeight,
      localZones: [],
      doorways: [],
      spawnPoints: {},
      npcSpawns: [],
      hotspotIds: [],
      waterTiles: [],
      waterRects: [],
      occlusionItems: [],
      animatedFoliage: [],
      flags: [],
      buildingMiniRects: [],
      rendererMode: rendererMode || undefined,
    };

    const getLayer = (name: string) => mapData.layers.find((l) => l.name === name);

    // 1. 01_Ground (khi dùng imperial_palace_layered, ImperialWorldRenderer sẽ dựng nhiều lớp vẽ tay)
    if (!isLayeredPalace) {
      for (const obj of getLayer('01_Ground')?.objects ?? []) {
        const tex = getProp<string>(obj.properties, 'texture', 'ground_battrang_tiles');
        const w = obj.width ?? worldWidth;
        const h = obj.height ?? worldHeight;
        if (obj.type === 'painted_map' && scene.textures.exists(tex)) {
          scene.add.image(obj.x, obj.y, tex).setOrigin(0, 0).setDisplaySize(w, h).setDepth(10);
          result.paintedMapTexture = tex;
        } else {
          scene.add.tileSprite(obj.x + w / 2, obj.y + h / 2, w, h, tex).setDepth(10);
        }
      }
    }

    // 2. 02_Walkable_Paths & Local Zones
    for (const obj of getLayer('02_Walkable_Paths')?.objects ?? []) {
      if (obj.type === 'local_zone') {
        const label = getProp<string>(obj.properties, 'zoneLabel', displayName);
        const w = obj.width ?? 200;
        const h = obj.height ?? 200;
        result.localZones.push({
          id: obj.name,
          label,
          rect: new Phaser.Geom.Rectangle(obj.x, obj.y, w, h),
        });
        collisionSystem.addWalkableZones([{ id: obj.name, x: obj.x, y: obj.y, width: w, height: h }]);
      } else if (!isLayeredPalace && obj.type === 'path_strip') {
        const tex = getProp<string>(obj.properties, 'texture', 'ground_bluestone_path');
        const stepY = getProp<number>(obj.properties, 'stepY', 92);
        const h = obj.height ?? 400;
        for (let py = obj.y; py <= obj.y + h; py += stepY) {
          scene.add.image(obj.x, py, tex).setScale(0.95).setDepth(20);
        }
      } else if (!isLayeredPalace && obj.type === 'sprite') {
        const tex = getProp<string>(obj.properties, 'texture', '');
        const scale = getProp<number>(obj.properties, 'scale', 1);
        if (tex) {
          scene.add.image(obj.x, obj.y, tex).setScale(scale).setDepth(35);
        }
      }
    }

    // 3. 03_Water (hỗ trợ vùng lấp lánh water_shimmer trên mặt hồ vẽ tay)
    for (const obj of getLayer('03_Water')?.objects ?? []) {
      const w = obj.width ?? 300;
      const h = obj.height ?? 200;
      result.waterRects.push(new Phaser.Geom.Rectangle(obj.x, obj.y, w, h));
      if (isLayeredPalace || obj.type === 'water_shimmer') {
        continue;
      }
      const tex = getProp<string>(obj.properties, 'texture', 'water_thaidich_f1');
      const tile = scene.add.tileSprite(obj.x + w / 2, obj.y + h / 2, w, h, tex).setDepth(25);
      result.waterTiles.push(tile);
    }

    // 4. 04_Buildings (+ lớp bóng đổ mềm tím xanh)
    if (!isLayeredPalace) {
      for (const obj of getLayer('04_Buildings')?.objects ?? []) {
        const tex = getProp<string>(obj.properties, 'texture', '');
        if (!tex) continue;
        const scale = getProp<number>(obj.properties, 'scale', 1);
        const originY = getProp<number>(obj.properties, 'originY', 0.85);
        const depthY = getProp<number>(obj.properties, 'depthY', obj.y);
        const flipX = getProp<boolean>(obj.properties, 'flipX', false);
        const shadowW = getProp<number>(obj.properties, 'shadowW', 0);
        const shadowH = getProp<number>(obj.properties, 'shadowH', 0);

        if (shadowW > 0 && shadowH > 0) {
          scene.add.ellipse(obj.x - 16, obj.y + 8, shadowW, shadowH, HUE_PALETTE.shadow, 0.24).setDepth(42);
        }

        const img = scene.add
          .image(obj.x, obj.y, tex)
          .setOrigin(0.5, originY)
          .setScale(scale)
          .setFlipX(flipX)
          .setDepth(1000 + depthY);

        result.buildingMiniRects.push({
          x: obj.x - img.displayWidth * 0.4,
          y: obj.y - img.displayHeight * 0.5,
          w: img.displayWidth * 0.8,
          h: img.displayHeight * 0.55,
        });
      }
    }

    // 5. 05_Vegetation (kèm bóng đổ mềm + danh sách đung đưa theo gió)
    if (!isLayeredPalace) {
      for (const obj of getLayer('05_Vegetation')?.objects ?? []) {
        const tex = getProp<string>(obj.properties, 'texture', '');
        if (!tex) continue;
        const scale = getProp<number>(obj.properties, 'scale', 0.7);
        const sway = getProp<boolean>(obj.properties, 'sway', true);

        scene.add.ellipse(obj.x - 10, obj.y - 2, 130 * scale, 36 * scale, HUE_PALETTE.shadow, 0.26).setDepth(998 + obj.y);
        const sprite = scene.add
          .image(obj.x, obj.y, tex)
          .setOrigin(0.5, 0.9)
          .setScale(scale)
          .setDepth(1000 + obj.y);

        if (sway) {
          result.animatedFoliage.push(sprite);
        }
      }
    }

    // 6. 06_Decorations (bia đá, đỉnh đồng, bình phong & cờ lễ hội bay trong gió)
    for (const obj of getLayer('06_Decorations')?.objects ?? []) {
      if (obj.type === 'imperial_flag') {
        const flagContainer = TiledMapLoader.createImperialFlag(scene, obj.x, obj.y);
        result.flags.push(flagContainer);
        continue;
      }

      if (isLayeredPalace) continue;

      const tex = getProp<string>(obj.properties, 'texture', '');
      if (!tex) continue;
      const scale = getProp<number>(obj.properties, 'scale', 0.4);
      scene.add.ellipse(obj.x - 4, obj.y - 2, 62 * scale, 18 * scale, HUE_PALETTE.shadow, 0.28).setDepth(998 + obj.y);
      scene.add.image(obj.x, obj.y, tex).setOrigin(0.5, 0.88).setScale(scale).setDepth(1000 + obj.y);
    }

    // 7. 07_Interactive_Objects
    for (const obj of getLayer('07_Interactive_Objects')?.objects ?? []) {
      const hotspotId = getProp<string>(obj.properties, 'hotspotId', obj.name);
      result.hotspotIds.push({ hotspotId, x: obj.x, y: obj.y });
    }

    // 8. 08_Foreground (Mái Lầu Ngũ Phụng che khuất tiền cảnh, hỗ trợ lát cắt khớp từng pixel)
    if (!isLayeredPalace) {
      for (const obj of getLayer('08_Foreground')?.objects ?? []) {
        const tex = getProp<string>(obj.properties, 'texture', '');
        if (!tex || !scene.textures.exists(tex)) continue;

        if (obj.type === 'painted_occlusion_slice') {
          const sliceW = obj.width ?? 600;
          const sliceH = obj.height ?? 300;
          const sprite = scene.add.image(0, 0, tex).setOrigin(0, 0);
          const srcW = sprite.width;
          const srcH = sprite.height;
          const cropX = Math.round((obj.x / worldWidth) * srcW);
          const cropY = Math.round((obj.y / worldHeight) * srcH);
          const cropW = Math.round((sliceW / worldWidth) * srcW);
          const cropH = Math.round((sliceH / worldHeight) * srcH);
          sprite.setDisplaySize(worldWidth, worldHeight);
          sprite.setCrop(cropX, cropY, cropW, cropH);
          sprite.setDepth(5000);

          const minX = getProp<number>(obj.properties, 'fadeMinX', obj.x);
          const maxX = getProp<number>(obj.properties, 'fadeMaxX', obj.x + sliceW);
          const minY = getProp<number>(obj.properties, 'fadeMinY', obj.y);
          const maxY = getProp<number>(obj.properties, 'fadeMaxY', obj.y + sliceH);

          result.occlusionItems.push({
            sprite,
            fadeBounds: new Phaser.Geom.Rectangle(minX, minY, maxX - minX, maxY - minY),
          });
          continue;
        }

        const scale = getProp<number>(obj.properties, 'scale', 1);
        const sprite = scene.add.image(obj.x, obj.y, tex).setOrigin(0.5, 0.5).setScale(scale).setDepth(5000);
        const minX = getProp<number>(obj.properties, 'fadeMinX', obj.x - 200);
        const maxX = getProp<number>(obj.properties, 'fadeMaxX', obj.x + 200);
        const minY = getProp<number>(obj.properties, 'fadeMinY', obj.y - 100);
        const maxY = getProp<number>(obj.properties, 'fadeMaxY', obj.y + 150);

        result.occlusionItems.push({
          sprite,
          fadeBounds: new Phaser.Geom.Rectangle(minX, minY, maxX - minX, maxY - minY),
        });
      }
    }

    // 9. 09_Collision (hỗ trợ cả đa giác polygon & hình chữ nhật + khu vực khóa)
    const colZones: CollisionZoneDef[] = [];
    for (const obj of getLayer('09_Collision')?.objects ?? []) {
      const kind = (obj.type === 'water' || obj.type === 'locked' ? obj.type : 'obstacle') as CollisionZoneDef['kind'];
      const lockedMessage = getProp<string>(obj.properties, 'lockedMessage', '');
      const worldPoly = obj.polygon?.map((pt) => ({ x: obj.x + pt.x, y: obj.y + pt.y }));

      let bx = obj.x;
      let by = obj.y;
      let bw = obj.width ?? 64;
      let bh = obj.height ?? 64;

      if (worldPoly && worldPoly.length >= 3) {
        const xs = worldPoly.map((p) => p.x);
        const ys = worldPoly.map((p) => p.y);
        bx = Math.min(...xs);
        by = Math.min(...ys);
        bw = Math.max(...xs) - bx;
        bh = Math.max(...ys) - by;
      }

      colZones.push({
        id: obj.name,
        x: bx,
        y: by,
        width: bw,
        height: bh,
        kind,
        lockedMessage: lockedMessage || undefined,
        polygon: worldPoly,
      });
    }
    collisionSystem.addZones(colZones);

    // 10. 10_Doorway_Triggers
    for (const obj of getLayer('10_Doorway_Triggers')?.objects ?? []) {
      const trigger: DoorwayTrigger = {
        id: obj.name,
        type: obj.type === 'exit_menu' ? 'exit_menu' : 'doorway',
        label: getProp<string>(obj.properties, 'label', 'Chuyển cảnh'),
        x: obj.x,
        y: obj.y,
        width: obj.width ?? 140,
        height: obj.height ?? 64,
        targetMap: getProp<string>(obj.properties, 'targetMap', '') || undefined,
        targetSpawn: getProp<string>(obj.properties, 'targetSpawn', '') || undefined,
      };
      result.doorways.push(trigger);
      collisionSystem.addDoorwayMarkers([
        { id: trigger.id, x: trigger.x - trigger.width / 2, y: trigger.y - trigger.height / 2, width: trigger.width, height: trigger.height },
      ]);
    }

    // 11. 11_NPC_Spawn_Points
    for (const obj of getLayer('11_NPC_Spawn_Points')?.objects ?? []) {
      if (obj.type === 'player_spawn') {
        result.spawnPoints[obj.name] = { x: obj.x, y: obj.y };
      } else if (obj.type === 'npc_spawn') {
        result.npcSpawns.push({ id: obj.name, x: obj.x, y: obj.y });
      }
    }

    return result;
  }

  private static createImperialFlag(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
    const container = scene.add.container(x, y).setDepth(1000 + y);
    const shadow = scene.add.ellipse(-6, 0, 26, 10, HUE_PALETTE.shadow, 0.3);
    const pole = scene.add.rectangle(0, -54, 5, 112, 0x5c3a21).setStrokeStyle(1, 0x3e2723);
    const finial = scene.add.circle(0, -112, 5, HUE_PALETTE.goldBright);

    // Lá cờ cung đình (đỏ son viền vàng cổ)
    const cloth = scene.add.graphics();
    cloth.fillStyle(HUE_PALETTE.vermilion, 0.95);
    cloth.fillTriangle(3, -106, 52, -92, 3, -72);
    cloth.lineStyle(2, HUE_PALETTE.goldBright, 1);
    cloth.strokeTriangle(3, -106, 52, -92, 3, -72);

    container.add([shadow, pole, finial, cloth]);
    container.setData('cloth', cloth);
    return container;
  }
}
