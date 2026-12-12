import type { JournalRecordTemplate, QuestDefinition, QuestObjective, QuestObjectiveType, QuestStatus } from '../content/types';
import { GAME_EVENTS, gameEvents } from './EventBus';
import type { QuestProgressRecord } from './SaveSystem';

export class QuestEngine {
  private definitions = new Map<string, QuestDefinition>();
  private progress = new Map<string, QuestProgressRecord>();

  public registerQuests(quests: QuestDefinition[]): void {
    for (const q of quests) {
      this.definitions.set(q.id, q);
      if (!this.progress.has(q.id)) {
        const hasUnmetPrereqs = q.prerequisiteQuestIds.length > 0;
        this.progress.set(q.id, {
          questId: q.id,
          status: hasUnmetPrereqs ? 'locked' : 'available',
          collectedEvidenceIds: [],
        });
      }
    }
    this.recomputeLockedQuests();
  }

  public resetAll(): void {
    for (const [id, q] of this.definitions.entries()) {
      this.progress.set(id, {
        questId: id,
        status: q.prerequisiteQuestIds.length > 0 ? 'locked' : 'available',
        collectedEvidenceIds: [],
      });
    }
  }

  public hydrate(records: Record<string, QuestProgressRecord>): void {
    for (const [questId, rec] of Object.entries(records)) {
      if (this.definitions.has(questId)) {
        this.progress.set(questId, {
          questId,
          status: rec.status,
          collectedEvidenceIds: [...rec.collectedEvidenceIds],
          completedAt: rec.completedAt,
        });
      }
    }
    this.recomputeLockedQuests();
  }

  public serialize(): Record<string, QuestProgressRecord> {
    const out: Record<string, QuestProgressRecord> = {};
    for (const [id, rec] of this.progress.entries()) {
      out[id] = {
        ...rec,
        collectedEvidenceIds: [...rec.collectedEvidenceIds],
      };
    }
    return out;
  }

  public getAllQuests(): Array<{ def: QuestDefinition; progress: QuestProgressRecord }> {
    const list: Array<{ def: QuestDefinition; progress: QuestProgressRecord }> = [];
    for (const [id, def] of this.definitions.entries()) {
      const rec = this.progress.get(id)!;
      list.push({
        def,
        progress: { ...rec, collectedEvidenceIds: [...rec.collectedEvidenceIds] },
      });
    }
    return list;
  }

  public getDefinition(questId: string): QuestDefinition | undefined {
    return this.definitions.get(questId);
  }

  public getStatus(questId: string): QuestStatus {
    return this.progress.get(questId)?.status ?? 'locked';
  }

  public getProgress(questId: string): QuestProgressRecord | undefined {
    const rec = this.progress.get(questId);
    return rec ? { ...rec, collectedEvidenceIds: [...rec.collectedEvidenceIds] } : undefined;
  }

  public startQuest(questId: string): boolean {
    const rec = this.progress.get(questId);
    if (!rec || rec.status !== 'available') {
      // Không mở lại nhiệm vụ đã hoàn thành, đang làm hoặc đang khóa
      return false;
    }
    rec.status = 'active';
    this.emitUpdate(questId);
    return true;
  }

  /**
   * Ghi nhận sự kiện thực tế từ thế giới trò chơi (quan sát hotspot, nói chuyện NPC, chụp ảnh [C], hoàn thành mini-game, mở sổ tay [J])
   * và tự động cập nhật trạng thái mọi nhiệm vụ đang hoạt động (active / evidence_collected).
   */
  public recordWorldAction(type: QuestObjectiveType, targetId: string): string[] {
    const updatedQuestIds: string[] = [];

    for (const [questId, def] of this.definitions.entries()) {
      const rec = this.progress.get(questId);
      if (!rec) continue;
      if (rec.status !== 'active' && rec.status !== 'evidence_collected') continue;

      let changed = false;
      for (const obj of def.objectives) {
        if (obj.type === type && obj.targetId === targetId && !rec.collectedEvidenceIds.includes(obj.id)) {
          rec.collectedEvidenceIds.push(obj.id);
          changed = true;
        }
      }

      if (changed) {
        const allDone = def.objectives.every((o) => rec.collectedEvidenceIds.includes(o.id));
        rec.status = allDone ? 'ready_to_submit' : 'evidence_collected';
        updatedQuestIds.push(questId);
        this.emitUpdate(questId);
      }
    }

    return updatedQuestIds;
  }

  public completeQuest(questId: string): boolean {
    const rec = this.progress.get(questId);
    if (!rec || rec.status !== 'ready_to_submit') return false;

    rec.status = 'completed';
    rec.completedAt = new Date().toISOString();
    this.recomputeLockedQuests();
    this.emitUpdate(questId);
    return true;
  }

  public getNextMissingObjective(questId: string): QuestObjective | null {
    const def = this.definitions.get(questId);
    const rec = this.progress.get(questId);
    if (!def || !rec) return null;
    return def.objectives.find((o) => !rec.collectedEvidenceIds.includes(o.id)) ?? null;
  }

  public getMissingObjectiveHint(questId: string): string {
    const next = this.getNextMissingObjective(questId);
    if (!next) return 'Em đã hoàn thành mọi mục tiêu rồi, hãy báo cáo kết quả nhé!';
    return next.hint;
  }

  public getUnlockedJournalRecords(): JournalRecordTemplate[] {
    const records: JournalRecordTemplate[] = [];
    for (const [id, def] of this.definitions.entries()) {
      if (this.progress.get(id)?.status === 'completed') {
        records.push(def.journalRecord);
      }
    }
    return records;
  }

  public getCompletedCount(): number {
    let count = 0;
    for (const rec of this.progress.values()) {
      if (rec.status === 'completed') count += 1;
    }
    return count;
  }

  public getActiveObjectiveText(): string {
    for (const [id, def] of this.definitions.entries()) {
      const rec = this.progress.get(id);
      if (!rec) continue;
      if (rec.status === 'ready_to_submit') {
        return `Báo cáo hoàn thành: ${def.title}`;
      }
      if (rec.status === 'active' || rec.status === 'evidence_collected') {
        return `${def.title} (${rec.collectedEvidenceIds.length}/${def.objectives.length} mục tiêu)`;
      }
    }

    const total = this.definitions.size;
    const done = this.getCompletedCount();
    if (total > 0 && done === total) {
      return `Hoàn thành trọn vẹn ${done}/${total} nhiệm vụ Hoàng thành Huế!`;
    }
    return `Gặp Cô Lan Hương nhận nhiệm vụ "Bí mật năm lối đi" (${done}/${total} hoàn thành)`;
  }

  private recomputeLockedQuests(): void {
    for (const [id, def] of this.definitions.entries()) {
      const rec = this.progress.get(id);
      if (!rec || rec.status !== 'locked') continue;
      const allPrereqsDone = def.prerequisiteQuestIds.every(
        (preId) => this.progress.get(preId)?.status === 'completed'
      );
      if (allPrereqsDone) {
        rec.status = 'available';
      }
    }
  }

  private emitUpdate(questId: string): void {
    gameEvents.emit(GAME_EVENTS.QUEST_UPDATED, {
      questId,
      progress: this.getProgress(questId),
      objectiveText: this.getActiveObjectiveText(),
    });
  }
}

export const questEngine = new QuestEngine();
