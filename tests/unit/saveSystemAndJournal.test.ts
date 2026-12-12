import { describe, expect, it } from 'vitest';
import { CH01_QUESTS_V2 } from '../../src/content/ch01Quests';
import {
  buildTeacherReportData,
  renderTeacherReportHTML,
} from '../../src/systems/LearningReportExporter';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  migrateSaveSlotData,
  saveSystem,
} from '../../src/systems/SaveSystem';

describe('Phase 10 — SaveSystem v2, Multi-Profile Isolation & Teacher Report Exporter', () => {
  it('migrates legacy v1 save data cleanly to schema v2 without losing progress', () => {
    const legacyV1 = {
      slotId: 'active_adventure',
      characterId: 'thao_nguyen' as const,
      chapterId: 'ch01_hoang_thanh',
      mapId: 'ch01_imperial_courtyard',
      playerX: 1180,
      playerY: 1420,
      discoveredHotspotIds: ['hs_ngo_mon'],
      quests: {
        q01_bi_mat_nam_loi_di: {
          questId: 'q01_bi_mat_nam_loi_di',
          status: 'completed' as const,
          collectedEvidenceIds: ['obj_q1_ngomon'],
          completedAt: '2026-12-12T00:00:00.000Z',
        },
      },
    };

    const migrated = migrateSaveSlotData(legacyV1);
    expect(migrated.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(migrated.slotId).toBe('profile_01');
    expect(migrated.characterId).toBe('thao_nguyen');
    expect(migrated.rewardedQuestIds).toContain('q01_bi_mat_nam_loi_di');
    expect(migrated.reflectionNotes).toEqual([]);
    expect(migrated.exploredLocations).toEqual([]);
  });

  it('isolates separate student profiles cleanly', async () => {
    await saveSystem.init();
    saveSystem.setActiveProfileId('profile_01');
    await saveSystem.saveAdventure({
      characterId: 'minh_khoi',
      chapterId: 'ch01_hoang_thanh',
      mapId: 'ch01_imperial_courtyard',
      playerX: 1200,
      playerY: 1700,
      exploredLocations: [],
      discoveredHotspotIds: ['hs_ngo_mon'],
      reflectionNotes: [
        { id: 'n1', chapterId: 'ch01_hoang_thanh', text: 'Ghi chú hồ sơ 1', createdAt: '2026-12-12' },
      ],
      rewardedQuestIds: [],
      quests: {},
    });

    saveSystem.setActiveProfileId('profile_02');
    await saveSystem.saveAdventure({
      characterId: 'thao_nguyen',
      chapterId: 'ch02_lang_minh_mang',
      mapId: 'ch02_minhmang_tomb',
      playerX: 1100,
      playerY: 2140,
      exploredLocations: [],
      discoveredHotspotIds: ['hs_ch02_baidinh', 'hs_ch02_bidinh'],
      reflectionNotes: [],
      rewardedQuestIds: [],
      quests: {},
    });

    const p1 = await saveSystem.loadAdventure('profile_01');
    const p2 = await saveSystem.loadAdventure('profile_02');

    expect(p1?.characterId).toBe('minh_khoi');
    expect(p1?.reflectionNotes.length).toBe(1);
    expect(p2?.characterId).toBe('thao_nguyen');
    expect(p2?.chapterId).toBe('ch02_lang_minh_mang');
    expect(p2?.discoveredHotspotIds.length).toBe(2);
  });

  it('builds a privacy-safe teacher-readable Vietnamese HTML report', () => {
    const sampleSave = migrateSaveSlotData({
      slotId: 'profile_02',
      characterId: 'minh_khoi',
      chapterId: 'ch01_hoang_thanh',
      discoveredHotspotIds: ['hs_ngo_mon'],
      capturedPhotos: [{ zoneId: 'zone_arrival', zoneName: 'Quảng trường Ngọ Môn', capturedAt: '2026-12-12' }],
      completedMiniGames: ['mg_hidden_object'],
      reflectionNotes: [
        { id: 'r1', chapterId: 'ch01_hoang_thanh', text: 'Em rất ấn tượng với Lầu Ngũ Phụng!', createdAt: '2026-12-12' },
      ],
      quests: {
        q01_bi_mat_nam_loi_di: {
          questId: 'q01_bi_mat_nam_loi_di',
          status: 'completed',
          collectedEvidenceIds: [],
        },
      },
    });

    const report = buildTeacherReportData(sampleSave, CH01_QUESTS_V2);
    expect(report.completedQuestsCount).toBe(1);
    expect(report.reflectionNotesCount).toBe(1);

    const html = renderTeacherReportHTML(report);
    expect(html).toContain('BÁO CÁO KẾT QUẢ HỌC TẬP');
    expect(html).toContain('Em rất ấn tượng với Lầu Ngũ Phụng!');
    expect(html).toContain('Không thu thập họ tên thật');
  });
});
