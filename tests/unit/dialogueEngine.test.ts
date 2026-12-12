import { describe, expect, it } from 'vitest';
import { CH01_NPCS, CH01_QUESTS } from '../../src/content/ch01Data';
import { CH01_DIALOGUE_TREES } from '../../src/content/ch01Dialogues';
import { DialogueEngine, type DialogueRuntimeContext } from '../../src/systems/DialogueEngine';
import { QuestEngine } from '../../src/systems/QuestEngine';

describe('DialogueEngine & 6 NPC Chương 01', () => {
  it('có đủ 6 vai trò NPC nguyên bản, phân biệt rõ nhân vật hướng dẫn hư cấu và đủ cây hội thoại', () => {
    expect(CH01_NPCS.length).toBe(6);
    const categories = new Set(CH01_NPCS.map((n) => n.category));
    expect(categories.has('heritage_guide')).toBe(true);
    expect(categories.has('architecture_researcher')).toBe(true);
    expect(categories.has('conservation_specialist')).toBe(true);
    expect(categories.has('museum_curator')).toBe(true);
    expect(categories.has('local_artisan')).toBe(true);
    expect(categories.has('visitor')).toBe(true);

    const engine = new DialogueEngine();
    engine.registerTrees(CH01_DIALOGUE_TREES);
    for (const npc of CH01_NPCS) {
      expect(npc.isFictionalGuide).toBe(true);
      expect(npc.interactionRadius).toBeGreaterThanOrEqual(100);
    }
  });

  it('xử lý đúng điều kiện hội thoại: lần đầu -> lặp lại -> gợi ý theo mục tiêu thiếu -> báo cáo -> công nhận đã hoàn thành', () => {
    const qEngine = new QuestEngine();
    qEngine.registerQuests(CH01_QUESTS);
    const dEngine = new DialogueEngine();
    dEngine.registerTrees(CH01_DIALOGUE_TREES);

    const talkCounts: Record<string, number> = {};
    const ctx: DialogueRuntimeContext = {
      getQuestStatus: (id) => qEngine.getStatus(id),
      getTalkCount: (id) => talkCounts[id] ?? 0,
      hasDiscoveredHotspot: () => false,
      getMissingEvidenceHint: (qId) => qEngine.getMissingObjectiveHint(qId),
      executeAction: (act) => {
        if (act.type === 'start_quest') qEngine.startQuest(act.questId);
        if (act.type === 'complete_quest') qEngine.completeQuest(act.questId);
      },
    };

    const first = dEngine.resolveStartNode('npc_lan_huong', ctx);
    expect(first?.id).toBe('first_greeting');
    expect(first?.choices?.length).toBe(3);
    talkCounts.npc_lan_huong = 1;

    const repeat = dEngine.resolveStartNode('npc_lan_huong', ctx);
    expect(repeat?.id).toBe('repeat_not_started');

    qEngine.startQuest('q01_bi_mat_nam_loi_di');
    const hintNode = dEngine.resolveStartNode('npc_lan_huong', ctx);
    expect(hintNode?.id).toBe('active_hint');
    expect(hintNode?.lines[0]).toContain('Ngọ Môn');

    qEngine.recordWorldAction('explore_hotspot', 'hs_ngomon');
    qEngine.recordWorldAction('take_photo', 'zone_ngomon');
    qEngine.recordWorldAction('talk_npc', 'npc_minh_quan');
    const submitNode = dEngine.resolveStartNode('npc_lan_huong', ctx);
    expect(submitNode?.id).toBe('ready_submit');

    qEngine.completeQuest('q01_bi_mat_nam_loi_di');
    const doneNode = dEngine.resolveStartNode('npc_lan_huong', ctx);
    expect(doneNode?.id).toBe('completed_greeting');
  });
});
