import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_PALACE_NPCS,
  NGO_MON_ROYAL_GATE,
  PALACE_BUILDINGS,
  PALACE_ROADS,
  PALACE_WORLD_HEIGHT,
  PALACE_WORLD_WIDTH,
  buildPalaceColliders,
} from '../src/engine/world/ImperialPalaceData';
import { PhysicsWorld, type FootBody } from '../src/engine/collision/PhysicsWorld';
import { NavGrid } from '../src/engine/navigation/NavGrid';
import { QuestEngine } from '../src/systems/QuestEngine';
import { CH01_QUESTS } from '../src/content/ch01Data';
import { GAME_EVENTS, gameEvents } from '../src/systems/EventBus';

const solids = buildPalaceColliders();
const physics = new PhysicsWorld(PALACE_WORLD_WIDTH, PALACE_WORLD_HEIGHT, solids);
const nav = new NavGrid(physics, 40, 14);

test('Spatial fidelity matches Hue Imperial City visitor map (North-South axis, West & East sectors, Đường 1–10)', () => {
  const byId = new Map(PALACE_BUILDINGS.map((b) => [b.id, b]));

  const ngoMon = byId.get('bld_ngo_mon')!;
  const thaiHoa = byId.get('bld_dien_thai_hoa')!;
  const canChanh = byId.get('bld_nen_can_chanh')!;
  const kienTrung = byId.get('bld_dien_kien_trung')!;
  const hoaBinh = byId.get('bld_cua_hoa_binh')!;

  assert.ok(ngoMon && thaiHoa && canChanh && kienTrung && hoaBinh);

  // Strict South (large Y) -> North (small Y) central ceremonial axis
  assert.ok(ngoMon.y > thaiHoa.y, 'Ngọ Môn must be south of Điện Thái Hòa');
  assert.ok(thaiHoa.y > canChanh.y, 'Điện Thái Hòa must be south of Nền điện Cần Chánh');
  assert.ok(canChanh.y > kienTrung.y, 'Nền điện Cần Chánh must be south of Điện Kiến Trung');
  assert.ok(kienTrung.y > hoaBinh.y, 'Điện Kiến Trung must be south of Cửa Hòa Bình');

  // Historical status accuracy
  assert.equal(canChanh.status, 'foundation_ruin', 'Nền điện Cần Chánh must be archaeological foundation_ruin');
  assert.equal(kienTrung.status, 'restored', 'Điện Kiến Trung must be marked restored');

  // West sector landmarks must be on the West (left) side
  for (const westId of ['bld_the_mieu', 'bld_hung_mieu', 'bld_cua_chuong_duc', 'bld_cung_dien_tho', 'bld_cung_truong_sanh']) {
    const b = byId.get(westId);
    assert.ok(b && b.x < 1600, `${westId} must be located in the West sector`);
  }

  // East sector landmarks must be on the East (right) side
  for (const eastId of ['bld_thai_mieu', 'bld_trieu_mieu', 'bld_cua_hien_nhon', 'bld_phu_noi_vu', 'bld_duyet_thi_duong', 'bld_vuon_co_ha']) {
    const b = byId.get(eastId);
    assert.ok(b && b.x > 2800, `${eastId} must be located in the East sector`);
  }

  // Official numbered roads Đường số 1 -> Đường số 10 must all be present
  const roadIds = new Set(PALACE_ROADS.map((r) => r.id));
  for (let i = 1; i <= 10; i++) {
    const key = `road_${String(i).padStart(2, '0')}`;
    assert.ok(roadIds.has(key), `Official visitor road ${key} must exist`);
  }
});

test('Zero wall/water/object tunneling under walk, sprint, diagonal, and sustained collision stress', () => {
  // 1. Sustained sprint North directly into Ngọ Môn Royal Center Gate
  const body: FootBody = { x: 2400, y: 4050, halfW: 17, halfH: 9, offsetY: -6 };
  let hitRoyal = false;
  for (let i = 0; i < 180; i++) {
    const res = physics.moveBody(body, 0, -435 / 60);
    if (res.hitLocked?.id === NGO_MON_ROYAL_GATE.blocker.id) hitRoyal = true;
    assert.equal(physics.overlapsSolid(body.x, body.y, body.halfW, body.halfH, body.offsetY), null, 'Foot body must never penetrate solid colliders');
  }
  assert.equal(hitRoyal, true, 'Sprinting North into center Ngọ Môn must hit ngomon_royal_center_gate');
  assert.ok(body.y >= NGO_MON_ROYAL_GATE.blocker.y + NGO_MON_ROYAL_GATE.blocker.h, 'Player must never cross King center gate');

  // 2. Sustained West & diagonal sprint on Cầu Trung Đạo into Hồ Thái Dịch water pond
  const waterBody: FootBody = { x: 2340, y: 3380, halfW: 17, halfH: 9, offsetY: -6 };
  for (let i = 0; i < 60; i++) {
    physics.moveBody(waterBody, -320 / 60, -90 / 60);
    assert.equal(physics.overlapsSolid(waterBody.x, waterBody.y, waterBody.halfW, waterBody.halfH, waterBody.offsetY), null, 'Diagonal sprint must not tunnel into Hồ Thái Dịch');
  }
  assert.ok(waterBody.y > 3120 && waterBody.x >= 2265, 'Bridge railing and water collider must keep player on Cầu Trung Đạo');

  // 3. Sustained sprint into Điện Thái Hòa palace foundation
  const hallBody: FootBody = { x: 2400, y: 2740, halfW: 17, halfH: 9, offsetY: -6 };
  for (let i = 0; i < 150; i++) {
    physics.moveBody(hallBody, 0, -450 / 60);
    assert.equal(physics.overlapsSolid(hallBody.x, hallBody.y, hallBody.halfW, hallBody.halfH, hallBody.offsetY), null, 'Sprint must not penetrate Điện Thái Hòa');
  }
  assert.ok(hallBody.y >= 2600, 'Player must stop cleanly outside Điện Thái Hòa footprint');
});

test('Shared A* NavGrid routes from Arrival to all 19 landmarks & 12 ambient NPCs without crossing King center gate', () => {
  const start = { x: 2400, y: 4090 };
  const rg = NGO_MON_ROYAL_GATE.blocker;

  for (const b of PALACE_BUILDINGS) {
    const path = nav.findPath(start.x, start.y, b.visitPoint.x, b.visitPoint.y);
    assert.ok(path.length >= 2, `A* must find valid tour route to ${b.id} (${b.name})`);

    // Verify no waypoint enters the blocked Ngọ Môn center Royal Gate
    for (const pt of path) {
      const insideRoyalGate =
        pt.x > rg.x + 2 && pt.x < rg.x + rg.w - 2 && pt.y > rg.y + 2 && pt.y < rg.y + rg.h - 2;
      assert.equal(insideRoyalGate, false, `A* route to ${b.id} must never cross Ngọ Môn Royal Center Gate`);
    }
  }

  // Verify 12 ambient NPCs cover all 10 archetypes and have valid safe home positions
  const archetypes = new Set(AMBIENT_PALACE_NPCS.map((n) => n.archetype));
  assert.equal(AMBIENT_PALACE_NPCS.length, 12, 'Must define 12 smart ambient touring NPCs');
  assert.equal(archetypes.size, 10, 'Ambient NPCs must cover all 10 required heritage visitor archetypes');

  for (const npc of AMBIENT_PALACE_NPCS) {
    const safe = physics.ensureSafePosition(npc.homeX, npc.homeY, 15, 9, -5);
    assert.equal(
      physics.overlapsSolid(safe.x, safe.y, 15, 9, -5),
      null,
      `Ambient NPC ${npc.id} must spawn on collision-free ground`
    );
  }
});

test('QuestEngine emits QUEST_ACCEPTED immediately and preserves active quest state across save/reload', () => {
  const qe = new QuestEngine();
  qe.registerQuests(CH01_QUESTS);

  let acceptedEventFired = false;
  const onAccepted = (payload: { questId: string }) => {
    if (payload.questId === 'q01_bi_mat_nam_loi_di') acceptedEventFired = true;
  };
  gameEvents.on(GAME_EVENTS.QUEST_ACCEPTED, onAccepted);

  const started = qe.startQuest('q01_bi_mat_nam_loi_di');
  gameEvents.off(GAME_EVENTS.QUEST_ACCEPTED, onAccepted);

  assert.equal(started, true);
  assert.equal(acceptedEventFired, true, 'Accepting a quest must immediately emit QUEST_ACCEPTED');
  assert.equal(qe.getActiveQuestId(), 'q01_bi_mat_nam_loi_di');

  const summary = qe.getActiveQuestSummary();
  assert.ok(summary && summary.title.includes('Bí mật năm lối đi'));

  // Serialize & rehydrate (simulating zone transition / reload)
  const serialized = qe.serialize();
  const qeReloaded = new QuestEngine();
  qeReloaded.registerQuests(CH01_QUESTS);
  qeReloaded.hydrate(serialized);

  assert.equal(qeReloaded.getStatus('q01_bi_mat_nam_loi_di'), 'active');
  assert.equal(qeReloaded.getActiveQuestId(), 'q01_bi_mat_nam_loi_di');
  assert.ok(qeReloaded.getActiveQuestSummary()?.title.includes('Bí mật năm lối đi'));
});
