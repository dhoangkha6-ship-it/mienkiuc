import type { QuestDefinition } from '../../content/types';
import { questEngine } from '../../systems/QuestEngine';
import type { QuestProgressRecord } from '../../systems/SaveSystem';

export interface QuestModalCallbacks {
  onLaunchMiniGame: (miniGameId: string) => void;
  onGuideToTarget: (objectiveType: string, targetId: string, label: string) => void;
  onCompleteQuest: (questId: string) => void;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, { text: string; bg: string; border: string; fg: string }> = {
  active: { text: 'Đang thực hiện', bg: 'rgba(218, 174, 88, 0.22)', border: '#e4c18c', fg: '#ffe7b3' },
  evidence_collected: { text: 'Đang thu thập chứng cứ', bg: 'rgba(72, 168, 134, 0.25)', border: '#6fd3aa', fg: '#c8f7e4' },
  ready_to_submit: { text: 'Sẵn sàng nộp kết quả', bg: 'rgba(82, 196, 122, 0.3)', border: '#7be8a8', fg: '#e5fff0' },
  completed: { text: 'Đã hoàn thành', bg: 'rgba(130, 170, 145, 0.22)', border: '#9fc5af', fg: '#d9eee2' },
  available: { text: 'Có thể nhận', bg: 'rgba(182, 145, 224, 0.2)', border: '#cab0ee', fg: '#efe4ff' },
  locked: { text: 'Chưa mở khóa', bg: 'rgba(120, 120, 128, 0.2)', border: '#9a9aa6', fg: '#d4d4dc' },
};

/**
 * QuestDetailModal — Bảng Nhiệm vụ & Hoạt động Tương tác (mở ngay khi nhận nhiệm vụ, khi bấm Tracker hoặc phím [Q]).
 * Đảm bảo nhiệm vụ không bao giờ bị ẩn sau khi người chơi nhấn "Nhận nhiệm vụ".
 */
export class QuestDetailModal {
  private root: HTMLDivElement | null = null;
  private openState = false;
  private currentQuestId: string | null = null;
  private callbacks: QuestModalCallbacks | null = null;

  public isOpen(): boolean {
    return this.openState;
  }

  public getCurrentQuestId(): string | null {
    return this.currentQuestId;
  }

  public open(questId: string | null, callbacks: QuestModalCallbacks): void {
    this.callbacks = callbacks;
    this.currentQuestId = questId ?? questEngine.getActiveQuestId() ?? this.findFirstRelevantQuestId();
    this.openState = true;
    this.render();
  }

  public close(): void {
    if (!this.openState) return;
    this.openState = false;
    if (this.root) {
      this.root.remove();
      this.root = null;
    }
    this.callbacks?.onClose();
  }

  public destroy(): void {
    this.openState = false;
    if (this.root) {
      this.root.remove();
      this.root = null;
    }
  }

  private findFirstRelevantQuestId(): string | null {
    const all = questEngine.getAllQuests();
    const active = all.find(
      (q) =>
        q.progress.status === 'ready_to_submit' ||
        q.progress.status === 'evidence_collected' ||
        q.progress.status === 'active'
    );
    if (active) return active.def.id;
    const avail = all.find((q) => q.progress.status === 'available');
    return avail?.def.id ?? all[0]?.def.id ?? null;
  }

  private render(): void {
    if (typeof document === 'undefined') return;
    if (this.root) {
      this.root.remove();
      this.root = null;
    }

    const allQuests = questEngine.getAllQuests();
    if (!this.currentQuestId && allQuests.length > 0) {
      this.currentQuestId = allQuests[0].def.id;
    }

    const selected = allQuests.find((q) => q.def.id === this.currentQuestId) ?? allQuests[0];
    if (!selected) {
      this.close();
      return;
    }

    const { def, progress } = selected;
    const statusBadge = STATUS_LABELS[progress.status] ?? STATUS_LABELS.available;
    const doneCount = progress.collectedEvidenceIds.length;
    const totalCount = def.objectives.length;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    const overlay = document.createElement('div');
    overlay.id = 'mk-quest-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9600',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:24px',
      'background:rgba(10, 22, 18, 0.68)',
      'backdrop-filter:blur(5px)',
      'font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif',
      'color:#fdf7eb',
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'width:min(860px, 94vw)',
      'max-height:88vh',
      'display:flex',
      'flex-direction:column',
      'background:linear-gradient(165deg, #17352c 0%, #102620 100%)',
      'border:2px solid #e4c18c',
      'border-radius:16px',
      'box-shadow:0 24px 64px rgba(0,0,0,0.55)',
      'overflow:hidden',
    ].join(';');

    // Header
    const header = document.createElement('div');
    header.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'padding:18px 24px',
      'border-bottom:1px solid rgba(228,193,140,0.32)',
      'background:rgba(12, 28, 22, 0.55)',
    ].join(';');

    header.innerHTML = `
      <div>
        <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#e4c18c;font-weight:700;">
          NHIỆM VỤ KHÁM PHÁ DI SẢN — MIỀN KÝ ỨC
        </div>
        <h2 style="margin:4px 0 0;font-family:'Lora',Georgia,serif;font-size:24px;color:#fff7e6;">
          ${this.escapeHtml(def.title)}
        </h2>
      </div>
      <button id="mk-quest-close-x" type="button" style="
        background:rgba(255,247,230,0.1);border:1px solid rgba(228,193,140,0.6);color:#fff7e6;
        border-radius:10px;padding:8px 14px;font-size:14px;font-weight:700;cursor:pointer;
      ">Đóng [Esc]</button>
    `;
    card.appendChild(header);

    // Body (left list + right detail)
    const body = document.createElement('div');
    body.style.cssText = 'display:grid;grid-template-columns:245px 1fr;min-height:380px;overflow:hidden;flex:1;';

    // Left sidebar: Quest list
    const sidebar = document.createElement('div');
    sidebar.style.cssText = [
      'border-right:1px solid rgba(228,193,140,0.24)',
      'padding:14px 12px',
      'overflow-y:auto',
      'background:rgba(9, 22, 18, 0.45)',
      'display:flex',
      'flex-direction:column',
      'gap:8px',
    ].join(';');

    for (const item of allQuests) {
      const isSelected = item.def.id === def.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      const st = STATUS_LABELS[item.progress.status] ?? STATUS_LABELS.locked;
      btn.style.cssText = [
        'text-align:left',
        'padding:10px 12px',
        'border-radius:10px',
        `border:1.5px solid ${isSelected ? '#e4c18c' : 'rgba(228,193,140,0.22)'}`,
        `background:${isSelected ? 'rgba(228,193,140,0.16)' : 'rgba(255,255,255,0.03)'}`,
        'color:#fdf7eb',
        'cursor:pointer',
        'transition:background 140ms ease',
      ].join(';');
      btn.innerHTML = `
        <div style="font-size:13.5px;font-weight:700;line-height:1.35;color:${isSelected ? '#fff6e0' : '#dfeadf'};">
          ${this.escapeHtml(item.def.title)}
        </div>
        <div style="margin-top:4px;font-size:11px;color:${st.fg};">
          ${st.text} (${item.progress.collectedEvidenceIds.length}/${item.def.objectives.length})
        </div>
      `;
      btn.addEventListener('click', () => {
        this.currentQuestId = item.def.id;
        if (
          item.progress.status === 'active' ||
          item.progress.status === 'evidence_collected' ||
          item.progress.status === 'ready_to_submit'
        ) {
          questEngine.setActiveQuestId(item.def.id);
        }
        this.render();
      });
      sidebar.appendChild(btn);
    }

    // Right panel: Active Quest details + objectives + immediate CTA
    const detail = document.createElement('div');
    detail.style.cssText = 'padding:20px 24px;overflow-y:auto;display:flex;flex-direction:column;gap:16px;';

    const topMeta = document.createElement('div');
    topMeta.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;';
    topMeta.innerHTML = `
      <span style="
        display:inline-flex;align-items:center;padding:5px 12px;border-radius:8px;
        background:${statusBadge.bg};border:1px solid ${statusBadge.border};color:${statusBadge.fg};
        font-size:12.5px;font-weight:700;
      ">${statusBadge.text}</span>
      <span style="font-size:13px;color:#e4c18c;font-weight:600;">
        Tiến độ: ${doneCount}/${totalCount} mục tiêu (${pct}%)
      </span>
    `;
    detail.appendChild(topMeta);

    // Progress bar
    const barWrap = document.createElement('div');
    barWrap.style.cssText = 'height:8px;border-radius:6px;background:rgba(255,255,255,0.1);overflow:hidden;';
    barWrap.innerHTML = `<div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#d2a65c,#ffe19c);transition:width 240ms ease;"></div>`;
    detail.appendChild(barWrap);

    // Summary
    const summaryEl = document.createElement('p');
    summaryEl.style.cssText = 'margin:0;font-size:15px;line-height:1.62;color:#f5eee0;';
    summaryEl.textContent = def.narrativeIntro || def.objectiveShort;
    detail.appendChild(summaryEl);

    // Objectives list
    const objTitle = document.createElement('div');
    objTitle.style.cssText = 'font-size:13px;font-weight:700;letter-spacing:0.06em;color:#e4c18c;text-transform:uppercase;';
    objTitle.textContent = 'Các bước thực hiện';
    detail.appendChild(objTitle);

    const objList = document.createElement('div');
    objList.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
    for (const obj of def.objectives) {
      const done = progress.collectedEvidenceIds.includes(obj.id);
      const row = document.createElement('div');
      row.style.cssText = [
        'display:flex',
        'align-items:flex-start',
        'justify-content:space-between',
        'gap:12px',
        'padding:12px 14px',
        'border-radius:10px',
        `background:${done ? 'rgba(64,158,118,0.18)' : 'rgba(255,248,232,0.06)'}`,
        `border:1px solid ${done ? 'rgba(115,214,166,0.45)' : 'rgba(228,193,140,0.28)'}`,
      ].join(';');

      const leftInfo = document.createElement('div');
      leftInfo.innerHTML = `
        <div style="font-size:14.5px;font-weight:700;color:${done ? '#b5f3d3' : '#fff7e6'};">
          ${done ? '✓' : '○'} ${this.escapeHtml(obj.description)}
        </div>
        <div style="margin-top:4px;font-size:13px;line-height:1.45;color:#d6ccb8;">
          ${this.escapeHtml(obj.hint)}
        </div>
      `;
      row.appendChild(leftInfo);

      if (!done && (progress.status === 'active' || progress.status === 'evidence_collected')) {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.style.cssText = [
          'flex-shrink:0',
          'padding:7px 12px',
          'border-radius:8px',
          'border:1px solid #e4c18c',
          'background:linear-gradient(180deg, rgba(228,193,140,0.28), rgba(188,144,78,0.22))',
          'color:#fff5dd',
          'font-size:12.5px',
          'font-weight:700',
          'cursor:pointer',
          'white-space:nowrap',
        ].join(';');

        if (obj.type === 'minigame') {
          actionBtn.textContent = 'Mở thử thách';
          actionBtn.addEventListener('click', () => {
            const cb = this.callbacks;
            this.close();
            cb?.onLaunchMiniGame(obj.targetId);
          });
        } else {
          actionBtn.textContent = 'Chỉ đường';
          actionBtn.addEventListener('click', () => {
            const cb = this.callbacks;
            this.close();
            cb?.onGuideToTarget(obj.type, obj.targetId, obj.description);
          });
        }
        row.appendChild(actionBtn);
      }

      objList.appendChild(row);
    }
    detail.appendChild(objList);

    // Primary CTA bar
    const footer = this.buildActionFooter(def, progress);
    detail.appendChild(footer);

    body.appendChild(sidebar);
    body.appendChild(detail);
    card.appendChild(body);
    overlay.appendChild(card);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });
    const closeX = card.querySelector('#mk-quest-close-x');
    closeX?.addEventListener('click', () => this.close());

    document.body.appendChild(overlay);
    this.root = overlay;
  }

  private buildActionFooter(def: QuestDefinition, progress: QuestProgressRecord): HTMLDivElement {
    const footer = document.createElement('div');
    footer.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:auto;padding-top:8px;';

    const nextObj = def.objectives.find((o) => !progress.collectedEvidenceIds.includes(o.id));

    if (progress.status === 'ready_to_submit') {
      const submitBtn = document.createElement('button');
      submitBtn.id = 'mk-quest-submit-btn';
      submitBtn.type = 'button';
      submitBtn.textContent = 'Nộp kết quả nhiệm vụ';
      submitBtn.style.cssText = [
        'padding:11px 22px',
        'border-radius:10px',
        'border:1.5px solid #96f0be',
        'background:linear-gradient(180deg, #2b7a5a, #1c5941)',
        'color:#ffffff',
        'font-size:14.5px',
        'font-weight:700',
        'cursor:pointer',
      ].join(';');
      submitBtn.addEventListener('click', () => {
        const cb = this.callbacks;
        const qid = def.id;
        this.close();
        cb?.onCompleteQuest(qid);
      });
      footer.appendChild(submitBtn);
    } else if ((progress.status === 'active' || progress.status === 'evidence_collected') && nextObj) {
      const primaryBtn = document.createElement('button');
      primaryBtn.id = 'mk-quest-primary-action';
      primaryBtn.type = 'button';
      primaryBtn.style.cssText = [
        'padding:11px 22px',
        'border-radius:10px',
        'border:1.5px solid #f0d29c',
        'background:linear-gradient(180deg, #c9974c, #9a6c2d)',
        'color:#fffaf0',
        'font-size:14.5px',
        'font-weight:700',
        'cursor:pointer',
      ].join(';');

      if (nextObj.type === 'minigame') {
        primaryBtn.textContent = 'Bắt đầu thử thách ngay';
        primaryBtn.addEventListener('click', () => {
          const cb = this.callbacks;
          this.close();
          cb?.onLaunchMiniGame(nextObj.targetId);
        });
      } else {
        primaryBtn.textContent = 'Chỉ đường tới mục tiêu';
        primaryBtn.addEventListener('click', () => {
          const cb = this.callbacks;
          this.close();
          cb?.onGuideToTarget(nextObj.type, nextObj.targetId, nextObj.description);
        });
      }
      footer.appendChild(primaryBtn);
    }

    const continueBtn = document.createElement('button');
    continueBtn.id = 'mk-quest-continue-btn';
    continueBtn.type = 'button';
    continueBtn.textContent = 'Tiếp tục khám phá';
    continueBtn.style.cssText = [
      'padding:11px 18px',
      'border-radius:10px',
      'border:1px solid rgba(228,193,140,0.55)',
      'background:rgba(255,255,255,0.08)',
      'color:#fdf7eb',
      'font-size:14px',
      'font-weight:600',
      'cursor:pointer',
    ].join(';');
    continueBtn.addEventListener('click', () => this.close());
    footer.appendChild(continueBtn);

    return footer;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
