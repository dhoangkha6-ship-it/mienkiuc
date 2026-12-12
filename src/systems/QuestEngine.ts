import type { JournalRecordTemplate, QuestDefinition, QuestObjective, QuestObjectiveType, QuestStatus } from '../content/types';
import { GAME_EVENTS, gameEvents } from './EventBus';
import type { QuestProgressRecord } from './SaveSystem';

export interface ActiveQuestSummary {
  questId: string;
  title: string;
  status: QuestStatus;
  completedObjectives: number;
  totalObjectives: number;
  nextObjectiveLabel: string;
  nextObjectiveHint: string;
  nextObjectiveType?: QuestObjectiveType;
  nextObjectiveTargetId?: string;
}

export class QuestEngine {
  private definitions = new Map<string, QuestDefinition>();
  private progress = new Map<string, QuestProgressRecord>();
  private activeQuestId: string | null = null;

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
    this.syncActiveQuestFocus();
  }

  public resetAll(): void {
    for (const [id, q] of this.definitions.entries()) {
      this.progress.set(id, {
        questId: id,
        status: q.prerequisiteQuestIds.length > 0 ? 'locked' : 'available',
        collectedEvidenceIds: [],
      });
    }
    this.activeQuestId = null;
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
    this.syncActiveQuestFocus();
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

  public getActiveQuestId(): string | null {
    this.syncActiveQuestFocus();
    return this.activeQuestId;
  }

  public setActiveQuestId(questId: string | null): void {
    if (questId && this.definitions.has(questId)) {
      this.activeQuestId = questId;
    } else {
      this.activeQuestId = null;
      this.syncActiveQuestFocus();
    }
  }

  public startQuest(questId: string): boolean {
    const rec = this.progress.get(questId);
    if (!rec || rec.status !== 'available') {
      // Không mở lại nhiệm vụ đã hoàn thành, đang làm hoặc đang khóa
      return false;
    }
    rec.status = 'active';
    this.activeQuestId = questId;
    this.emitUpdate(questId);
    gameEvents.emit(GAME_EVENTS.QUEST_ACCEPTED, {
      questId,
      def: this.definitions.get(questId),
      progress: this.getProgress(questId),
      summary: this.getActiveQuestSummary(),
    });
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
        this.activeQuestId = questId;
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
    if (this.activeQuestId === questId) {
      this.activeQuestId = null;
      this.syncActiveQuestFocus();
    }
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

  public getActiveQuestSummary(): ActiveQuestSummary | null {
    this.syncActiveQuestFocus();
    if (!this.activeQuestId) return null;
    const def = this.definitions.get(this.activeQuestId);
    const rec = this.progress.get(this.activeQuestId);
    if (!def || !rec) return null;
    if (rec.status !== 'active' && rec.status !== 'evidence_collected' && rec.status !== 'ready_to_submit') {
      return null;
    }

    const nextObj = this.getNextMissingObjective(def.id);
    return {
      questId: def.id,
      title: def.title,
      status: rec.status,
      completedObjectives: rec.collectedEvidenceIds.length,
      totalObjectives: def.objectives.length,
      nextObjectiveLabel:
        rec.status === 'ready_to_submit'
          ? 'Quay lại báo cáo NPC để hoàn thành nhiệm vụ'
          : nextObj?.description ?? def.objectiveShort,
      nextObjectiveHint:
        rec.status === 'ready_to_submit'
          ? 'Tất cả mục tiêu đã hoàn tất! Nhấn Nộp kết quả hoặc quay lại gặp NPC giao nhiệm vụ.'
          : nextObj?.hint ?? def.narrativeIntro,
      nextObjectiveType: nextObj?.type,
      nextObjectiveTargetId: nextObj?.targetId,
    };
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
    const summary = this.getActiveQuestSummary();
    if (summary) {
      if (summary.status === 'ready_to_submit') {
        return `Báo cáo hoàn thành: ${summary.title}`;
      }
      return `${summary.title} (${summary.completedObjectives}/${summary.totalObjectives} mục tiêu)`;
    }

    const total = this.definitions.size;
    const done = this.getCompletedCount();
    if (total > 0 && done === total) {
      return `Hoàn thành trọn vẹn ${done}/${total} nhiệm vụ Hoàng thành Huế!`;
    }
    return `Gặp Cô Lan Hương nhận nhiệm vụ "Bí mật năm lối đi" (${done}/${total} hoàn thành)`;
  }

  private syncActiveQuestFocus(): void {
    if (this.activeQuestId) {
      const current = this.progress.get(this.activeQuestId);
      if (
        current &&
        (current.status === 'active' ||
          current.status === 'evidence_collected' ||
          current.status === 'ready_to_submit')
      ) {
        return;
      }
    }

    this.activeQuestId = null;
    for (const [id, rec] of this.progress.entries()) {
      if (rec.status === 'ready_to_submit' || rec.status === 'evidence_collected' || rec.status === 'active') {
        this.activeQuestId = id;
        return;
      }
    }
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
      summary: this.getActiveQuestSummary(),
    });
  }
}

export const questEngine = new QuestEngine();
