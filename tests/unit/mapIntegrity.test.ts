import { describe, expect, it } from 'vitest';
import courtyardJson from '../../public/assets/chapters/ch01_hoang_thanh/maps/ch01_imperial_courtyard.json';
import thaiHoaHallJson from '../../public/assets/chapters/ch01_hoang_thanh/maps/ch01_thaihoa_hall.json';
import type { TiledMapData } from '../../src/engine/map/TiledMapLoader';

const REQUIRED_11_LAYERS = [
  '01_Ground',
  '02_Walkable_Paths',
  '03_Water',
  '04_Buildings',
  '05_Vegetation',
  '06_Decorations',
  '07_Interactive_Objects',
  '08_Foreground',
  '09_Collision',
  '10_Doorway_Triggers',
  '11_NPC_Spawn_Points',
];

describe('Tính toàn vẹn Bản đồ Tiled JSON 11 lớp — Chương 01', () => {
  const maps: Record<string, TiledMapData> = {
    ch01_imperial_courtyard: courtyardJson as unknown as TiledMapData,
    ch01_thaihoa_hall: thaiHoaHallJson as unknown as TiledMapData,
  };

  it('cả 2 bản đồ đều có đủ 11 lớp chuẩn và ghi chú phục dựng giáo dục', () => {
    for (const map of Object.values(maps)) {
      const layerNames = map.layers.map((l) => l.name);
      for (const req of REQUIRED_11_LAYERS) {
        expect(layerNames).toContain(req);
      }
      const note = map.properties?.find((p) => p.name === 'adaptationNote')?.value;
      expect(typeof note).toBe('string');
      expect(String(note).length).toBeGreaterThan(15);
    }
  });

  it('mọi điểm xuất phát (spawn) và NPC đều nằm hoàn toàn ngoài vùng va chạm', () => {
    for (const map of Object.values(maps)) {
      const colObjs = map.layers.find((l) => l.name === '09_Collision')?.objects ?? [];
      const spawnObjs = map.layers.find((l) => l.name === '11_NPC_Spawn_Points')?.objects ?? [];

      expect(spawnObjs.length).toBeGreaterThan(0);

      for (const sp of spawnObjs) {
        for (const col of colObjs) {
          const cx = col.x;
          const cy = col.y;
          const cw = col.width ?? 0;
          const ch = col.height ?? 0;
          const inside = sp.x >= cx && sp.x <= cx + cw && sp.y >= cy && sp.y <= cy + ch;
          expect(inside, `Spawn ${sp.name} không được nằm trong vùng va chạm ${col.name}`).toBe(false);
        }
      }
    }
  });

  it('mọi cửa chuyển cảnh (doorway) đều trỏ đến bản đồ và điểm spawn tồn tại hợp lệ', () => {
    for (const map of Object.values(maps)) {
      const doors = map.layers.find((l) => l.name === '10_Doorway_Triggers')?.objects ?? [];
      for (const d of doors) {
        if (d.type !== 'doorway') continue;
        const targetMap = String(d.properties?.find((p) => p.name === 'targetMap')?.value ?? '');
        const targetSpawn = String(d.properties?.find((p) => p.name === 'targetSpawn')?.value ?? '');
        expect(maps[targetMap]).toBeDefined();
        const targetSpawns = maps[targetMap].layers.find((l) => l.name === '11_NPC_Spawn_Points')?.objects ?? [];
        expect(targetSpawns.some((s) => s.name === targetSpawn)).toBe(true);
      }
    }
  });
});
