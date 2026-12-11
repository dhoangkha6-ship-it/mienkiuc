import { describe, expect, it } from 'vitest';
import { CH01_HOTSPOTS, CH01_NPCS, CH01_QUESTS } from '../../src/content/ch01Data';
import { QuestEngine } from '../../src/systems/QuestEngine';
import { saveSystem } from '../../src/systems/SaveSystem';

describe('QuestEngine — 5 trạng thái nhiệm vụ bền vững', () => {
  it('chuyển đúng vòng đời not_started -> active -> evidence_collected -> ready_for_submission -> completed và không ép làm lại', () => {
    const engine = new QuestEngine();
    engine.registerQuests(CH01_QUESTS);

    const qId = 'q_ch01_ngomon_observation';
    expect(engine.getStatus(qId)).toBe('not_started');

    expect(engine.startQuest(qId)).toBe(true);
    expect(engine.getStatus(qId)).toBe('active');

    engine.collectEvidence(qId, 'ev_ngomon_gates');
    expect(engine.getStatus(qId)).toBe('evidence_collected');

    engine.collectEvidence(qId, 'ev_cau_trungdao');
    expect(engine.getStatus(qId)).toBe('evidence_collected');

    engine.collectEvidence(qId, 'ev_thaihoa_roof');
    expect(engine.getStatus(qId)).toBe('ready_for_submission');

    expect(engine.completeQuest(qId)).toBe(true);
    expect(engine.getStatus(qId)).toBe('completed');

    // Không cho phép khởi động lại nhiệm vụ đã hoàn thành
    expect(engine.startQuest(qId)).toBe(false);
    expect(engine.getStatus(qId)).toBe('completed');
  });
});

describe('SaveSystem — Lưu & tải trạng thái hành trình và cài đặt', () => {
  it('lưu và khôi phục dữ liệu người chơi cùng cài đặt chính xác', async () => {
    await saveSystem.init();
    await saveSystem.saveAdventure({
      characterId: 'thao_nguyen',
      chapterId: 'ch01_hoang_thanh',
      playerX: 1200,
      playerY: 1320,
      discoveredHotspotIds: ['hs_ngomon'],
      quests: {},
    });

    const loaded = await saveSystem.loadAdventure();
    expect(loaded).not.toBeNull();
    expect(loaded?.characterId).toBe('thao_nguyen');
    expect(loaded?.playerY).toBe(1320);
    expect(loaded?.discoveredHotspotIds).toContain('hs_ngomon');
  });
});

describe('Dữ liệu di sản Chương 01 — Tính xác thực và nguồn trích dẫn', () => {
  it('mọi hotspot kiến trúc đều có nguồn trích dẫn và nhãn phân loại hợp lệ', () => {
    expect(CH01_HOTSPOTS.length).toBeGreaterThanOrEqual(3);
    for (const hs of CH01_HOTSPOTS) {
      expect(['verified', 'educational_reconstruction', 'fictional_gameplay']).toContain(hs.authenticityLevel);
      expect(hs.citations.length).toBeGreaterThan(0);
    }
    expect(CH01_NPCS.length).toBeGreaterThanOrEqual(3);
  });
});
