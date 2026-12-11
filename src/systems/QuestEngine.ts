import type { QuestDefinition, QuestStatus } from '../content/types';
import type { QuestProgressRecord } from './SaveSystem';
import { GAME_EVENTS, gameEvents } from './EventBus';

export class QuestEngine {
  private definitions = new Map<string, QuestDefinition>();
  private progress = new Map<string, QuestProgressRecord>();

  registerQuests(quests: QuestDefinition[]): void {
    for (const q of quests) {
      this.definitions.set(q.id, q);
      if (!this.progress.has(q.id)) {
        this.progress.set(q.id, {
          questId: q.id,
          status: 'not_started',
          collectedEvidenceIds: [],
        });
      }
    }
  }

  hydrate(records: Record<string, QuestProgressRecord>): void {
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
  }

  serialize(): Record<string, QuestProgressRecord> {
    const out: Record<string, QuestProgressRecord> = {};
    for (const [id, rec] of this.progress.entries()) {
      out[id] = {
        ...rec,
        collectedEvidenceIds: [...rec.collectedEvidenceIds],
      };
    }
    return out;
  }

  getStatus(questId: string): QuestStatus {
    return this.progress.get(questId)?.status ?? 'not_started';
  }

  getProgress(questId: string): QuestProgressRecord | undefined {
    const rec = this.progress.get(questId);
    return rec ? { ...rec, collectedEvidenceIds: [...rec.collectedEvidenceIds] } : undefined;
  }

  startQuest(questId: string): boolean {
    const rec = this.progress.get(questId);
    if (!rec || rec.status !== 'not_started') {
      // Không bao giờ bắt người chơi làm lại nhiệm vụ đã hoàn thành hoặc đang hoạt động
      return false;
    }
    rec.status = 'active';
    this.emitUpdate(questId);
    return true;
  }

  collectEvidence(questId: string, evidenceId: string): boolean {
    const def = this.definitions.get(questId);
    const rec = this.progress.get(questId);
    if (!def || !rec || rec.status === 'completed') return false;

    if (rec.status === 'not_started') {
      rec.status = 'active';
    }

    if (!rec.collectedEvidenceIds.includes(evidenceId)) {
      rec.collectedEvidenceIds.push(evidenceId);
    }

    const allCollected = def.requiredEvidenceIds.every((reqId) =>
      rec.collectedEvidenceIds.includes(reqId)
    );

    rec.status = allCollected ? 'ready_for_submission' : 'evidence_collected';
    this.emitUpdate(questId);
    return true;
  }

  completeQuest(questId: string): boolean {
    const rec = this.progress.get(questId);
    if (!rec || rec.status === 'completed') return false;
    if (rec.status !== 'ready_for_submission') return false;

    rec.status = 'completed';
    rec.completedAt = new Date().toISOString();
    this.emitUpdate(questId);
    return true;
  }

  getActiveObjectiveText(): string {
    for (const [id, def] of this.definitions.entries()) {
      const rec = this.progress.get(id);
      if (!rec) continue;
      if (rec.status === 'completed') {
        return `Đã hoàn thành: ${def.title}`;
      }
      if (rec.status === 'ready_for_submission') {
        return `Quay lại gặp Cô Lan Hương để báo cáo (${rec.collectedEvidenceIds.length}/${def.requiredEvidenceIds.length} chứng cứ)`;
      }
      return `${def.title} (${rec.collectedEvidenceIds.length}/${def.requiredEvidenceIds.length} chứng cứ)`;
    }
    return 'Tự do khám phá Hoàng thành Huế';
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
