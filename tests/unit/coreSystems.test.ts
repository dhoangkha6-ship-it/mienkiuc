import { describe, expect, it } from 'vitest';
import { CH01_HOTSPOTS, CH01_NPCS, CH01_QUESTS } from '../../src/content/ch01Data';
import { QuestEngine } from '../../src/systems/QuestEngine';
import { saveSystem } from '../../src/systems/SaveSystem';

describe('QuestEngine — 6 trạng thái nhiệm vụ bền vững & 6 nhiệm vụ Chương 01', () => {
  it('chuyển đúng 6 trạng thái locked -> available -> active -> evidence_collected -> ready_to_submit -> completed và tự mở khóa nhiệm vụ phụ thuộc', () => {
    const engine = new QuestEngine();
    engine.registerQuests(CH01_QUESTS);

    expect(CH01_QUESTS.length).toBe(6);
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('available');
    expect(engine.getStatus('q04_dau_vet_thoi_gian')).toBe('locked');

    expect(engine.startQuest('q01_bi_mat_nam_loi_di')).toBe(true);
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('active');

    engine.recordWorldAction('explore_hotspot', 'hs_ngomon');
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('evidence_collected');

    engine.recordWorldAction('take_photo', 'zone_ngomon');
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('evidence_collected');

    engine.recordWorldAction('talk_npc', 'npc_minh_quan');
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('ready_to_submit');

    expect(engine.completeQuest('q01_bi_mat_nam_loi_di')).toBe(true);
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('completed');
    expect(engine.getUnlockedJournalRecords().length).toBe(1);

    // Tự động mở khóa Quest 4 ("Dấu vết thời gian") sau khi Quest 1 hoàn thành
    expect(engine.getStatus('q04_dau_vet_thoi_gian')).toBe('available');

    // Không cho phép khởi động lại nhiệm vụ đã hoàn thành
    expect(engine.startQuest('q01_bi_mat_nam_loi_di')).toBe(false);
    expect(engine.getStatus('q01_bi_mat_nam_loi_di')).toBe('completed');
  });
});

describe('SaveSystem — Lưu & tải trạng thái hành trình và ảnh thực địa', () => {
  it('lưu và khôi phục dữ liệu người chơi, ảnh chụp và nhiệm vụ chính xác', async () => {
    await saveSystem.init();
    await saveSystem.saveAdventure({
      characterId: 'thao_nguyen',
      chapterId: 'ch01_hoang_thanh',
      mapId: 'ch01_imperial_courtyard',
      playerX: 1200,
      playerY: 1320,
      discoveredHotspotIds: ['hs_ngomon'],
      capturedPhotos: [{ zoneId: 'zone_ngomon', zoneName: 'Ngọ Môn', capturedAt: '2026-12-11T00:00:00Z' }],
      quests: {},
    });

    const loaded = await saveSystem.loadAdventure();
    expect(loaded).not.toBeNull();
    expect(loaded?.characterId).toBe('thao_nguyen');
    expect(loaded?.capturedPhotos?.length).toBe(1);
    expect(loaded?.discoveredHotspotIds).toContain('hs_ngomon');
  });
});

describe('Dữ liệu di sản Chương 01 — Tính xác thực và nguồn trích dẫn', () => {
  it('mọi nhiệm vụ và hotspot đều có tiếng Việt có dấu, nguồn trích dẫn và nhãn phân loại hợp lệ', () => {
    const titles = CH01_QUESTS.map((q) => q.title);
    expect(titles).toEqual([
      'Bí mật năm lối đi',
      'Người thợ cung đình',
      'Không gian quyền lực',
      'Dấu vết thời gian',
      'Bảo vệ Hoàng cung',
      'Góc nhìn nhà nghiên cứu',
    ]);

    for (const q of CH01_QUESTS) {
      expect(q.citations.length).toBeGreaterThan(0);
      expect(q.objectives.length).toBeGreaterThanOrEqual(2);
      expect(q.educationalFeedback.length).toBeGreaterThan(30);
    }

    for (const hs of CH01_HOTSPOTS) {
      expect(['verified', 'educational_reconstruction', 'fictional_gameplay']).toContain(hs.authenticityLevel);
      expect(hs.citations.length).toBeGreaterThan(0);
    }
    expect(CH01_NPCS.length).toBe(6);
  });
});
