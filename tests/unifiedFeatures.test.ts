import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HAIR_COLORS,
  generateUniquePlayerId,
  getDefaultAvatarConfig,
  normalizeAvatarConfig,
  personalizeDialogueLine,
  validateDisplayName,
} from '../src/systems/CharacterCustomization';
import {
  buildCsvDocument,
  buildPlayersCsv,
  escapeCsvCell,
} from '../src/admin/AdminCsvExporter';
import { validateNpcWalkablePosition } from '../src/services/UnifiedDataService';
import { saveSystem } from '../src/systems/SaveSystem';

test('validateDisplayName accepts valid Vietnamese names and rejects invalid input', () => {
  assert.equal(validateDisplayName('').valid, false);
  assert.equal(validateDisplayName('A').valid, false);
  assert.equal(validateDisplayName('   ').valid, false);
  assert.equal(validateDisplayName('<script>alert(1)</script>').valid, false);
  assert.equal(validateDisplayName('Tên Quá Dài Hơn Ba Mươi Ký Tự Cho Phép').valid, false);

  const ok = validateDisplayName('  Nguyễn Thảo Linh  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized, 'Nguyễn Thảo Linh');

  const ok2 = validateDisplayName('Trần Minh Khôi 8A');
  assert.equal(ok2.valid, true);
  assert.equal(ok2.sanitized, 'Trần Minh Khôi 8A');
});

test('generateUniquePlayerId creates distinct IDs so duplicate display names never collide', () => {
  const ids = new Set<string>();
  for (let i = 0; i < 40; i++) {
    ids.add(generateUniquePlayerId());
  }
  assert.equal(ids.size, 40);
});

test('normalizeAvatarConfig enforces gender-matched hair and outfits', () => {
  const secondHairColor = HAIR_COLORS[1].id;
  const female = normalizeAvatarConfig({
    gender: 'female',
    hairStyle: 'short_neat', // male-only hairstyle
    outfit: 'ao_dai_scholar', // male-only outfit
    hairColor: secondHairColor,
    backpack: 'canvas_tan',
    accessory: 'glasses',
    skinTone: 'light_warm',
  });
  assert.equal(female.gender, 'female');
  assert.notEqual(female.hairStyle, 'short_neat');
  assert.notEqual(female.outfit, 'ao_dai_scholar');
  assert.equal(female.hairColor, secondHairColor);
  assert.equal(female.accessory, 'glasses');
});

test('personalizeDialogueLine replaces {playerName} and adds natural greeting when present', () => {
  assert.equal(
    personalizeDialogueLine('Chào {playerName}, mừng bạn tới Ngọ Môn!', 'Nguyễn Thảo Linh'),
    'Chào Nguyễn Thảo Linh, mừng bạn tới Ngọ Môn!'
  );
  assert.equal(
    personalizeDialogueLine('Chào {playerName}, mừng bạn tới Ngọ Môn!', ''),
    'Chào em, mừng bạn tới Ngọ Môn!'
  );
  assert.equal(
    personalizeDialogueLine('Chào em, hôm nay ta bắt đầu khám phá Hoàng thành nhé!', 'Nguyễn Thảo Linh'),
    'Chào em, Nguyễn Thảo Linh, hôm nay ta bắt đầu khám phá Hoàng thành nhé!'
  );
});

test('validateNpcWalkablePosition blocks Royal Gate, water, and building footprints while allowing open plaza', () => {
  // Open plaza south of Ngo Mon
  const openPlaza = validateNpcWalkablePosition(2560, 4030);
  assert.equal(openPlaza.valid, true);

  // Ngo Mon Royal Center Gate (forbidden)
  const royalGate = validateNpcWalkablePosition(2400, 3810);
  assert.equal(royalGate.valid, false);

  // Ho Thai Dich West water
  const pond = validateNpcWalkablePosition(1950, 3300);
  assert.equal(pond.valid, false);

  // Dien Thai Hoa building solid interior
  const hall = validateNpcWalkablePosition(2400, 2500);
  assert.equal(hall.valid, false);

  // Out of bounds
  const out = validateNpcWalkablePosition(40, 40);
  assert.equal(out.valid, false);
});

test('AdminCsvExporter produces UTF-8 BOM RFC 4180 CSV and neutralizes formula injection', () => {
  assert.equal(escapeCsvCell('Nguyễn, "Thảo" Linh'), '"Nguyễn, ""Thảo"" Linh"');
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+SUM(A1)'), "'+SUM(A1)");

  const doc = buildCsvDocument(['Tên', 'Điểm'], [['Nguyễn Thảo Linh', 95]]);
  assert.ok(doc.startsWith('\uFEFF'));
  assert.ok(doc.includes('Nguyễn Thảo Linh,95'));

  const playersCsv = buildPlayersCsv([
    {
      playerId: 'plr_01',
      ownerUid: 'uid_1',
      displayName: 'Nguyễn Thảo Linh',
      characterGender: 'female',
      avatarConfiguration: getDefaultAvatarConfig('female'),
      status: 'active',
      currentChapterId: 'ch01_hoang_thanh',
      currentLocation: 'Quảng trường Ngọ Môn',
      completedQuestsCount: 2,
      exploredLocationsCount: 4,
      discoveredHotspotsCount: 3,
      averageScore: 95,
      totalPlaySeconds: 420,
      exploredLocations: [],
      discoveredHotspotIds: [],
      npcTalkCounts: {},
      completedMiniGames: [],
      questProgress: {},
      createdAt: '2026-12-11T10:00:00.000Z',
      lastPlayedAt: '2026-12-11T10:30:00.000Z',
      source: 'local',
    },
  ]);
  assert.ok(playersCsv.startsWith('\uFEFF'));
  assert.ok(playersCsv.includes('plr_01,Nguyễn Thảo Linh,Nữ,Đang hoạt động'));
});

test('SaveSystem updatePlayerProfileCustomization preserves all exploration progress', async () => {
  const created = await saveSystem.createPlayerProfile({
    displayName: 'Minh Anh',
    avatarConfiguration: getDefaultAvatarConfig('female'),
  });
  await saveSystem.saveAdventure(
    {
      characterId: 'thao_nguyen',
      chapterId: 'ch01_hoang_thanh',
      mapId: 'ch01_imperial_courtyard',
      playerX: 2520,
      playerY: 3600,
      exploredLocations: [
        {
          chapterId: 'ch01_hoang_thanh',
          zoneId: 'zone_arrival',
          zoneLabel: 'Lối vào Ngọ Môn',
          firstVisitedAt: '2026-12-11T10:00:00.000Z',
        },
      ],
      discoveredHotspotIds: ['hs_ngo_mon'],
      npcTalkCounts: { npc_co_lan_huong: 2 },
      capturedPhotos: [{ zoneId: 'zone_arrival', zoneName: 'Ngọ Môn', capturedAt: '2026-12-11T10:02:00.000Z' }],
      completedMiniGames: ['mg_hidden_object'],
      reflectionNotes: [],
      rewardedQuestIds: ['q01_bi_mat_nam_loi_di'],
      quests: {
        q01_bi_mat_nam_loi_di: {
          questId: 'q01_bi_mat_nam_loi_di',
          status: 'completed',
          collectedEvidenceIds: ['hs_ngo_mon'],
        },
      },
    },
    created.playerId
  );

  const edited = await saveSystem.updatePlayerProfileCustomization(created.playerId, {
    displayName: 'Nguyễn Minh Anh',
    avatarConfiguration: {
      ...getDefaultAvatarConfig('male'),
      hairColor: 'chestnut',
      accessory: 'glasses',
    },
  });

  assert.ok(edited);
  assert.equal(edited.displayName, 'Nguyễn Minh Anh');
  assert.equal(edited.characterGender, 'male');
  assert.equal(edited.discoveredHotspotIds.includes('hs_ngo_mon'), true);
  assert.equal(edited.quests.q01_bi_mat_nam_loi_di?.status, 'completed');
  assert.equal(edited.completedMiniGames?.includes('mg_hidden_object'), true);
  assert.equal(edited.playerX, 2520);
});
