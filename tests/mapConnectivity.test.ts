import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CH01_NPCS } from '../src/content/ch01Data';

interface Rect {
  name: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const mapPath = path.resolve(process.cwd(), 'public/assets/chapters/ch01_hoang_thanh/maps/ch01_imperial_courtyard.json');
const mapJson = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));

const worldW: number = mapJson.properties.find((p: { name: string }) => p.name === 'worldWidth').value;
const worldH: number = mapJson.properties.find((p: { name: string }) => p.name === 'worldHeight').value;

const colLayer = mapJson.layers.find((l: { name: string }) => l.name === '09_Collision');
const collisions: Rect[] = colLayer.objects.map(
  (o: { name: string; type: string; x: number; y: number; width: number; height: number }) => ({
    name: o.name,
    type: o.type,
    x: o.x,
    y: o.y,
    w: o.width,
    h: o.height,
  })
);

const CELL = 20;
const HALF_W = 24; // Player foot-level half-width (~52*0.42/2 = 11, using generous 24px clearance)
const HALF_H = 12;

const cols = Math.floor(worldW / CELL);
const rows = Math.floor(worldH / CELL);

function isWalkablePoint(x: number, y: number): boolean {
  if (x < HALF_W || x > worldW - HALF_W || y < HALF_H || y > worldH - HALF_H) return false;
  for (const r of collisions) {
    if (x + HALF_W > r.x && x - HALF_W < r.x + r.w && y + HALF_H > r.y && y - HALF_H < r.y + r.h) {
      return false;
    }
  }
  return true;
}

function runBfsFrom(startX: number, startY: number): Uint8Array {
  const visited = new Uint8Array(cols * rows);
  const sx = Math.floor(startX / CELL);
  const sy = Math.floor(startY / CELL);
  assert.equal(isWalkablePoint(sx * CELL + CELL / 2, sy * CELL + CELL / 2), true, 'Start point must be walkable');

  const queue: number[] = [sy * cols + sx];
  visited[sy * cols + sx] = 1;
  let head = 0;

  while (head < queue.length) {
    const idx = queue[head++];
    const cx = idx % cols;
    const cy = Math.floor(idx / cols);
    const neighbors = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (visited[nIdx]) continue;
      if (!isWalkablePoint(nx * CELL + CELL / 2, ny * CELL + CELL / 2)) continue;
      visited[nIdx] = 1;
      queue.push(nIdx);
    }
  }
  return visited;
}

test('Chapter 01 Imperial City map has continuous walkable path from Arrival through Ngo Mon, Cau Trung Dao, San Dai Trieu Nghi to Dien Thai Hoa', () => {
  const spawnLayer = mapJson.layers.find((l: { name: string }) => l.name === '11_NPC_Spawn_Points');
  const arrival = spawnLayer.objects.find((o: { name: string }) => o.name === 'spawn_arrival');
  assert.ok(arrival, 'spawn_arrival must exist');

  const reachable = runBfsFrom(arrival.x, arrival.y);
  const isReachable = (x: number, y: number) => {
    const gx = Math.floor(x / CELL);
    const gy = Math.floor(y / CELL);
    return reachable[gy * cols + gx] === 1;
  };

  // Verify every player spawn and NPC spawn is reachable
  for (const sp of spawnLayer.objects as Array<{ name: string; x: number; y: number }>) {
    assert.equal(isReachable(sp.x, sp.y), true, `Spawn ${sp.name} at (${sp.x}, ${sp.y}) must be reachable from spawn_arrival`);
  }

  // Verify every hotspot is reachable
  const hsLayer = mapJson.layers.find((l: { name: string }) => l.name === '07_Interactive_Objects');
  for (const hs of hsLayer.objects as Array<{ name: string; x: number; y: number }>) {
    assert.equal(isReachable(hs.x, hs.y), true, `Hotspot ${hs.name} at (${hs.x}, ${hs.y}) must be reachable`);
  }

  // Verify Dien Thai Hoa doorway is reachable
  const doorLayer = mapJson.layers.find((l: { name: string }) => l.name === '10_Doorway_Triggers');
  const thaiHoaDoor = doorLayer.objects.find((o: { name: string }) => o.name === 'door_thaihoa_enter');
  assert.ok(thaiHoaDoor, 'door_thaihoa_enter must exist');
  assert.equal(isReachable(thaiHoaDoor.x, thaiHoaDoor.y), true, 'door_thaihoa_enter must be reachable');

  // Verify all NPC patrol waypoints stay strictly on walkable reachable ground
  for (const npc of CH01_NPCS) {
    if (!npc.patrolRoute) continue;
    for (const wp of npc.patrolRoute) {
      assert.equal(isReachable(wp.x, wp.y), true, `Patrol waypoint (${wp.x}, ${wp.y}) for ${npc.id} must be walkable & reachable`);
    }
  }
});

test('Ho Thai Dich water ponds, Ngo Mon citadel walls, and Royal Center Gate strictly block player movement', () => {
  // Water pond centers (west and east of Cau Trung Dao)
  assert.equal(isWalkablePoint(1950, 3320), false, 'West Ho Thai Dich pond must block player');
  assert.equal(isWalkablePoint(2850, 3320), false, 'East Ho Thai Dich pond must block player');

  // Continuous citadel walls west and east of Ngo Mon
  assert.equal(isWalkablePoint(1000, 3760), false, 'West citadel wall must block player');
  assert.equal(isWalkablePoint(3800, 3760), false, 'East citadel wall must block player');

  // Ngo Mon Royal Center Gate (reserved for the Emperor) must block passage
  assert.equal(isWalkablePoint(2400, 3810), false, 'Ngo Mon center Royal Gate must block player');

  // Ngo Mon side visitor passages must stay open and walkable
  assert.equal(isWalkablePoint(2234, 3810), true, 'Ngo Mon west side visitor gate must be walkable');
  assert.equal(isWalkablePoint(2566, 3810), true, 'Ngo Mon east side visitor gate must be walkable');

  // Dien Thai Hoa palace body collision
  assert.equal(isWalkablePoint(2400, 2480), false, 'Dien Thai Hoa palace body must block player');
});
