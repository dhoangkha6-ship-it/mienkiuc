import type { User } from 'firebase/auth';
import { renderCharacterPortraitDataUrl } from '../engine/animation/CustomCharacterSpriteFactory';
import {
  unifiedDataService,
  validateNpcWalkablePosition,
  type ActivityLogEntry,
  type AdminPlayerRow,
  type GlobalSystemSettings,
  type HeritageLocationCms,
  type NpcCmsRecord,
  type QuestActivityType,
  type QuestCmsRecord,
  type QuestionBankItem,
  type QuestionCognitiveLevel,
  type QuestionKind,
  type UserRole,
} from '../services/UnifiedDataService';
import type { LearningResultEntry } from '../systems/SaveSystem';
import {
  renderPalaceProgressMapSvg,
  renderParticipationChart,
  renderQuestCompletionChart,
  renderScoreDistributionChart,
  renderTopLocationsChart,
} from './AdminCharts';
import {
  buildLearningResultsCsv,
  buildPlayersCsv,
  triggerCsvDownload,
} from './AdminCsvExporter';

type AdminSectionId =
  | 'overview'
  | 'players'
  | 'progress'
  | 'results'
  | 'locations'
  | 'quests'
  | 'questions'
  | 'npcs'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: AdminSectionId; code: string; label: string }> = [
  { id: 'overview', code: '01', label: 'Tổng quan' },
  { id: 'players', code: '02', label: 'Quản lý người chơi' },
  { id: 'progress', code: '03', label: 'Tiến trình khám phá' },
  { id: 'results', code: '04', label: 'Kết quả học tập' },
  { id: 'locations', code: '05', label: 'Quản lý địa điểm' },
  { id: 'quests', code: '06', label: 'Quản lý nhiệm vụ' },
  { id: 'questions', code: '07', label: 'Ngân hàng câu hỏi' },
  { id: 'npcs', code: '08', label: 'Quản lý NPC' },
  { id: 'reports', code: '09', label: 'Báo cáo và thống kê' },
  { id: 'settings', code: '10', label: 'Cài đặt hệ thống' },
];

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

class AdminConsoleApp {
  private root: HTMLElement;
  private authReady = false;
  private user: User | null = null;
  private role: UserRole = 'PLAYER';
  private authMessage = '';
  private busy = false;
  private toastMessage = '';
  private toastKind: 'ok' | 'err' = 'ok';

  private activeSection: AdminSectionId = 'overview';
  private dataLoaded = false;

  // Datasets
  private players: AdminPlayerRow[] = [];
  private results: LearningResultEntry[] = [];
  private locations: HeritageLocationCms[] = [];
  private quests: QuestCmsRecord[] = [];
  private questions: QuestionBankItem[] = [];
  private npcs: NpcCmsRecord[] = [];
  private logs: ActivityLogEntry[] = [];
  private settings: GlobalSystemSettings | null = null;

  // Filters & Selections
  private playerSearch = '';
  private playerStatusFilter: 'all' | 'active' | 'disabled' = 'all';
  private playerSort: 'recent' | 'name' | 'quests' | 'score' = 'recent';
  private selectedPlayerId: string | null = null;
  private detailModalPlayerId: string | null = null;
  private pendingConfirmAction: { kind: 'reset' | 'delete'; playerId: string; name: string } | null = null;

  private resultFilterText = '';
  private reportStatusFilter: 'all' | 'active' | 'disabled' = 'all';
  private reportLocationFilter = '';

  // Active editors
  private editingLocation: HeritageLocationCms | null = null;
  private editingQuest: QuestCmsRecord | null = null;
  private editingQuestion: QuestionBankItem | null = null;
  private editingNpc: NpcCmsRecord | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.injectStyles();
    this.enforceInitialRoute();

    unifiedDataService.onAuthChange((state) => {
      this.authReady = state.ready;
      this.user = state.user;
      this.role = state.role;

      if (this.authReady) {
        if (this.user && this.role === 'ADMIN') {
          if (window.location.pathname !== '/admin') {
            window.history.replaceState(null, '', '/admin');
          }
          this.authMessage = '';
          if (!this.dataLoaded) {
            void this.loadAllAdminData();
          }
        } else {
          if (window.location.pathname !== '/admin/login') {
            window.history.replaceState(null, '', '/admin/login');
          }
          if (this.user && this.role !== 'ADMIN') {
            this.authMessage = `Tài khoản ${this.user.email ?? ''} không có quyền Quản trị viên (ADMIN). Vui lòng đăng nhập bằng tài khoản Quản trị viên được cấp phép.`;
          }
        }
      }
      this.render();
    });

    this.render();
  }

  private enforceInitialRoute(): void {
    const path = window.location.pathname.replace(/\/+$/, '');
    if (path !== '/admin' && path !== '/admin/login') {
      window.history.replaceState(null, '', '/admin/login');
    }
    document.body.style.overflow = 'auto';
    document.body.style.background = '#f6efe0';
    document.documentElement.style.overflow = 'auto';
    document.body.dataset.state = 'admin';
  }

  private showToast(msg: string, kind: 'ok' | 'err' = 'ok'): void {
    this.toastMessage = msg;
    this.toastKind = kind;
    this.render();
    window.setTimeout(() => {
      if (this.toastMessage === msg) {
        this.toastMessage = '';
        this.render();
      }
    }, 3600);
  }

  private async loadAllAdminData(): Promise<void> {
    if (!this.user || this.role !== 'ADMIN') return;
    this.busy = true;
    this.render();
    try {
      const [players, results, locations, quests, questions, npcs, logs, settings] = await Promise.all([
        unifiedDataService.adminListPlayers(),
        unifiedDataService.adminListLearningResults(),
        unifiedDataService.adminListLocations(),
        unifiedDataService.adminListQuests(),
        unifiedDataService.adminListQuestions(),
        unifiedDataService.adminListNpcs(),
        unifiedDataService.adminListActivityLogs(),
        unifiedDataService.adminGetSystemSettings(),
      ]);
      this.players = players;
      this.results = results;
      this.locations = locations;
      this.quests = quests;
      this.questions = questions;
      this.npcs = npcs;
      this.logs = logs;
      this.settings = settings;
      if (!this.selectedPlayerId && players.length > 0) {
        this.selectedPlayerId = players[0].playerId;
      }
      this.dataLoaded = true;
    } catch (err) {
      this.showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.', 'err');
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private async handleAdminSignIn(): Promise<void> {
    this.busy = true;
    this.authMessage = '';
    this.render();
    try {
      const { user, role } = await unifiedDataService.signInWithGoogle();
      if (role !== 'ADMIN') {
        this.authMessage = `Tài khoản ${user.email ?? ''} chỉ có quyền Người chơi (PLAYER), không có quyền truy cập hệ thống Quản trị viên.`;
        await unifiedDataService.logout();
      } else {
        window.history.replaceState(null, '', '/admin');
        await this.loadAllAdminData();
      }
    } catch (err) {
      this.authMessage =
        err instanceof Error
          ? `Đăng nhập không thành công: ${err.message}`
          : 'Không thể mở cửa sổ đăng nhập Google. Vui lòng thử lại.';
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private async handleSignOut(): Promise<void> {
    this.busy = true;
    this.render();
    try {
      await unifiedDataService.logout();
      this.dataLoaded = false;
      this.players = [];
      this.results = [];
      window.history.replaceState(null, '', '/admin/login');
      this.authMessage = 'Đã đăng xuất an toàn khỏi hệ thống quản trị.';
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private render(): void {
    const isAuthedAdmin = this.authReady && Boolean(this.user) && this.role === 'ADMIN';
    (window as unknown as Record<string, unknown>).__HUE_ADMIN_STATE__ = {
      route: window.location.pathname,
      authReady: this.authReady,
      isAuthenticated: Boolean(this.user),
      role: this.role,
      isAuthedAdmin,
      activeSection: this.activeSection,
      playersCount: this.players.length,
    };

    if (!this.authReady) {
      this.root.innerHTML = `
        <div class="adm-login-shell">
          <div class="adm-login-card">
            <div class="adm-brand-kicker">MIỀN KÝ ỨC • HỆ THỐNG QUẢN TRỊ</div>
            <h1 class="adm-login-title">Đang xác thực phiên Quản trị viên...</h1>
            <p class="adm-login-sub">Kiểm tra quyền truy cập trực tiếp với máy chủ xác thực Firebase.</p>
          </div>
        </div>
      `;
      return;
    }

    if (!isAuthedAdmin) {
      this.renderLoginScreen();
      return;
    }

    this.renderDashboardShell();
  }

  private renderLoginScreen(): void {
    this.root.innerHTML = `
      <div class="adm-login-shell">
        <div class="adm-login-card" role="main" aria-label="Đăng nhập Quản trị viên MIỀN KÝ ỨC">
          <div class="adm-brand-kicker">HỆ THỐNG QUẢN LÝ TRÒ CHƠI GIÁO DỤC</div>
          <h1 class="adm-login-title">MIỀN KÝ ỨC</h1>
          <p class="adm-login-sub">
            Cổng quản trị dành riêng cho Giáo viên &amp; Quản trị viên nội dung di sản Hoàng cung Huế.
            Hệ thống sử dụng xác thực Firebase Auth và phân quyền bảo mật ở tầng máy chủ.
          </p>

          ${
            this.authMessage
              ? `<div class="adm-alert-err" role="alert">${esc(this.authMessage)}</div>`
              : ''
          }

          <button type="button" id="adm-google-signin-btn" class="adm-btn-primary adm-btn-full" ${this.busy ? 'disabled' : ''}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#FFF4DE" d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.7 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.3-.14-1.93z"/>
            </svg>
            <span>${this.busy ? 'Đang xác thực...' : 'Đăng nhập bằng Google (Quản trị viên)'}</span>
          </button>

          <div class="adm-login-security-note">
            Quyền truy cập được kiểm tra tự động qua bảng phân quyền <strong>ADMIN</strong> trên Firestore.
            Người chơi thông thường không thể vào trang quản trị.
          </div>

          <div class="adm-login-footer">
            <a href="/" class="adm-link-back">← Quay lại màn hình trò chơi MIỀN KÝ ỨC</a>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#adm-google-signin-btn')?.addEventListener('click', () => {
      void this.handleAdminSignIn();
    });
  }

  private renderDashboardShell(): void {
    const sectionMeta = NAV_ITEMS.find((n) => n.id === this.activeSection) ?? NAV_ITEMS[0];

    this.root.innerHTML = `
      <div class="adm-layout">
        <aside class="adm-sidebar" aria-label="Danh mục quản trị">
          <div class="adm-sidebar-brand">
            <div class="adm-sidebar-kicker">QUẢN TRỊ DI SẢN</div>
            <div class="adm-sidebar-title">MIỀN KÝ ỨC</div>
            <div class="adm-sidebar-sub">Hoàng cung Huế • Educational RPG</div>
          </div>

          <nav class="adm-nav">
            ${NAV_ITEMS.map(
              (item) => `
              <button
                type="button"
                class="adm-nav-item ${item.id === this.activeSection ? 'is-active' : ''}"
                data-section="${item.id}"
              >
                <span class="adm-nav-code">${item.code}</span>
                <span>${esc(item.label)}</span>
              </button>
            `
            ).join('')}
          </nav>

          <div class="adm-sidebar-footer">
            <div class="adm-admin-profile">
              <div class="adm-admin-name">${esc(this.user?.displayName || 'Quản trị viên')}</div>
              <div class="adm-admin-email">${esc(this.user?.email || '')}</div>
            </div>
            <button type="button" id="adm-signout-btn" class="adm-btn-outline-light">Đăng xuất</button>
          </div>
        </aside>

        <main class="adm-main">
          <header class="adm-topbar">
            <div>
              <div class="adm-topbar-kicker">MỤC ${sectionMeta.code} / 10</div>
              <h1 class="adm-topbar-title">${esc(sectionMeta.label)}</h1>
            </div>
            <div class="adm-topbar-actions">
              <button type="button" id="adm-refresh-btn" class="adm-btn-secondary" ${this.busy ? 'disabled' : ''}>
                ${this.busy ? 'Đang đồng bộ...' : 'Làm mới dữ liệu'}
              </button>
              <a href="/" class="adm-btn-ghost">Mở trò chơi</a>
            </div>
          </header>

          ${
            this.toastMessage
              ? `<div class="adm-toast ${this.toastKind === 'err' ? 'is-err' : 'is-ok'}" role="status">${esc(this.toastMessage)}</div>`
              : ''
          }

          <div class="adm-content">
            ${this.renderSectionBody()}
          </div>
        </main>
      </div>
      ${this.renderPlayerDetailModal()}
      ${this.renderConfirmModal()}
    `;

    this.bindGlobalShellEvents();
    this.bindActiveSectionEvents();
  }

  private renderSectionBody(): string {
    switch (this.activeSection) {
      case 'overview':
        return this.renderOverviewSection();
      case 'players':
        return this.renderPlayersSection();
      case 'progress':
        return this.renderProgressSection();
      case 'results':
        return this.renderResultsSection();
      case 'locations':
        return this.renderLocationsSection();
      case 'quests':
        return this.renderQuestsSection();
      case 'questions':
        return this.renderQuestionsSection();
      case 'npcs':
        return this.renderNpcsSection();
      case 'reports':
        return this.renderReportsSection();
      case 'settings':
        return this.renderSettingsSection();
      default:
        return '';
    }
  }

  // =========================================================================
  // 01. TỔNG QUAN
  // =========================================================================
  private renderOverviewSection(): string {
    const totalPlayers = this.players.length;
    const activePlayers = this.players.filter((p) => p.status === 'active').length;
    const totalCompletedQuests = this.players.reduce((s, p) => s + p.completedQuestsCount, 0);
    const avgScore =
      this.results.length > 0
        ? Math.round(
            this.results.reduce((s, r) => s + (r.maxScore > 0 ? (r.score / r.maxScore) * 100 : 0), 0) /
              this.results.length
          )
        : 0;

    return `
      <section class="adm-kpi-grid">
        <div class="adm-kpi-card">
          <div class="adm-kpi-label">Tổng số người chơi</div>
          <div class="adm-kpi-value">${totalPlayers}</div>
          <div class="adm-kpi-meta">${activePlayers} đang hoạt động</div>
        </div>
        <div class="adm-kpi-card">
          <div class="adm-kpi-label">Nhiệm vụ đã hoàn thành</div>
          <div class="adm-kpi-value">${totalCompletedQuests}</div>
          <div class="adm-kpi-meta">${this.quests.length} nhiệm vụ trong hệ thống</div>
        </div>
        <div class="adm-kpi-card">
          <div class="adm-kpi-label">Điểm học tập trung bình</div>
          <div class="adm-kpi-value">${this.results.length > 0 ? `${avgScore}%` : '—'}</div>
          <div class="adm-kpi-meta">${this.results.length} lượt hoàn thành hoạt động</div>
        </div>
        <div class="adm-kpi-card">
          <div class="adm-kpi-label">Nội dung di sản xuất bản</div>
          <div class="adm-kpi-value">${this.locations.filter((l) => l.publishState === 'published').length}/${this.locations.length}</div>
          <div class="adm-kpi-meta">${this.npcs.filter((n) => n.active).length} NPC • ${this.questions.length} câu hỏi</div>
        </div>
      </section>

      <section class="adm-chart-grid">
        ${renderParticipationChart(this.players)}
        ${renderQuestCompletionChart(this.players)}
        ${renderTopLocationsChart(this.players)}
        ${renderScoreDistributionChart(this.results)}
      </section>

      <section class="adm-panel">
        <div class="adm-panel-head">
          <h2>Hoạt động gần đây</h2>
        </div>
        ${
          this.logs.length === 0
            ? `<p class="adm-empty-text">Chưa có nhật ký hoạt động nào trên hệ thống.</p>`
            : `<table class="adm-table">
                <thead><tr><th>Thời gian</th><th>Hành động</th><th>Chi tiết</th><th>Vai trò</th></tr></thead>
                <tbody>
                  ${this.logs
                    .slice(0, 8)
                    .map(
                      (log) => `
                    <tr>
                      <td>${esc(fmtDate(log.createdAt))}</td>
                      <td><code>${esc(log.action)}</code></td>
                      <td>${esc(log.summary)}</td>
                      <td>${esc(log.actorRole)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>`
        }
      </section>
    `;
  }

  // =========================================================================
  // 02. QUẢN LÝ NGƯỜI CHƠI
  // =========================================================================
  private getFilteredPlayers(): AdminPlayerRow[] {
    const q = this.playerSearch.trim().toLowerCase();
    const list = this.players.filter((p) => {
      if (this.playerStatusFilter !== 'all' && p.status !== this.playerStatusFilter) return false;
      if (q && !p.displayName.toLowerCase().includes(q) && !p.playerId.toLowerCase().includes(q)) return false;
      return true;
    });
    list.sort((a, b) => {
      if (this.playerSort === 'name') return a.displayName.localeCompare(b.displayName, 'vi');
      if (this.playerSort === 'quests') return b.completedQuestsCount - a.completedQuestsCount;
      if (this.playerSort === 'score') return b.averageScore - a.averageScore;
      return b.lastPlayedAt.localeCompare(a.lastPlayedAt);
    });
    return list;
  }

  private renderPlayersSection(): string {
    const filtered = this.getFilteredPlayers();
    return `
      <section class="adm-panel">
        <div class="adm-toolbar">
          <input type="search" id="adm-player-search" class="adm-input" placeholder="Tìm theo tên hoặc mã người chơi..." value="${esc(this.playerSearch)}" />
          <select id="adm-player-status" class="adm-select">
            <option value="all" ${this.playerStatusFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
            <option value="active" ${this.playerStatusFilter === 'active' ? 'selected' : ''}>Đang hoạt động</option>
            <option value="disabled" ${this.playerStatusFilter === 'disabled' ? 'selected' : ''}>Tạm khóa</option>
          </select>
          <select id="adm-player-sort" class="adm-select">
            <option value="recent" ${this.playerSort === 'recent' ? 'selected' : ''}>Mới hoạt động nhất</option>
            <option value="name" ${this.playerSort === 'name' ? 'selected' : ''}>Theo tên (A–Z)</option>
            <option value="quests" ${this.playerSort === 'quests' ? 'selected' : ''}>Nhiều nhiệm vụ nhất</option>
            <option value="score" ${this.playerSort === 'score' ? 'selected' : ''}>Điểm cao nhất</option>
          </select>
          <button type="button" id="adm-export-players-csv" class="adm-btn-primary">Xuất CSV người chơi</button>
        </div>

        ${
          filtered.length === 0
            ? `<p class="adm-empty-text">Không tìm thấy hồ sơ người chơi phù hợp.</p>`
            : `<div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Người chơi</th>
                      <th>Giới tính</th>
                      <th>Khu vực hiện tại</th>
                      <th>Nhiệm vụ</th>
                      <th>Điểm TB</th>
                      <th>Trạng thái</th>
                      <th>Hoạt động cuối</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map(
                        (p) => `
                      <tr>
                        <td>
                          <div class="adm-cell-strong">${esc(p.displayName)}</div>
                          <div class="adm-cell-sub">${esc(p.playerId)}</div>
                        </td>
                        <td>${p.characterGender === 'female' ? 'Nữ' : 'Nam'}</td>
                        <td>${esc(p.currentLocation)}</td>
                        <td>${p.completedQuestsCount}</td>
                        <td>${p.averageScore}%</td>
                        <td><span class="adm-status-tag ${p.status === 'active' ? 'is-ok' : 'is-warn'}">${p.status === 'active' ? 'Hoạt động' : 'Tạm khóa'}</span></td>
                        <td>${esc(fmtDate(p.lastPlayedAt))}</td>
                        <td class="adm-actions-cell">
                          <button type="button" class="adm-btn-sm" data-player-detail="${esc(p.playerId)}">Chi tiết</button>
                          <button type="button" class="adm-btn-sm" data-player-toggle="${esc(p.playerId)}">${p.status === 'active' ? 'Khóa' : 'Mở'}</button>
                          <button type="button" class="adm-btn-sm adm-btn-danger" data-player-delete="${esc(p.playerId)}">Xóa</button>
                        </td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </section>
    `;
  }

  private renderPlayerDetailModal(): string {
    if (!this.detailModalPlayerId) return '';
    const player = this.players.find((p) => p.playerId === this.detailModalPlayerId);
    if (!player) return '';
    const portrait = renderCharacterPortraitDataUrl(player.avatarConfiguration);

    return `
      <div class="adm-modal-backdrop" id="adm-detail-backdrop">
        <div class="adm-modal" role="dialog" aria-modal="true" aria-label="Chi tiết người chơi">
          <div class="adm-modal-head">
            <h2>Hồ sơ chi tiết người chơi</h2>
            <button type="button" id="adm-close-detail" class="adm-btn-sm">Đóng</button>
          </div>
          <div class="adm-detail-top">
            ${portrait ? `<img src="${portrait}" alt="${esc(player.displayName)}" class="adm-detail-avatar" />` : ''}
            <div class="adm-detail-meta">
              <div class="adm-field">
                <label>Tên hiển thị (chỉnh sửa không mất tiến trình)</label>
                <div class="adm-inline-row">
                  <input type="text" id="adm-edit-player-name" class="adm-input" maxlength="30" value="${esc(player.displayName)}" />
                  <button type="button" id="adm-save-player-name" class="adm-btn-primary">Lưu tên</button>
                </div>
              </div>
              <div class="adm-detail-stats">
                <span><strong>Mã ID:</strong> ${esc(player.playerId)}</span>
                <span><strong>Giới tính:</strong> ${player.characterGender === 'female' ? 'Nữ' : 'Nam'}</span>
                <span><strong>Thời lượng:</strong> ${Math.round(player.totalPlaySeconds / 60)} phút</span>
                <span><strong>Khu vực:</strong> ${esc(player.currentLocation)}</span>
              </div>
            </div>
          </div>

          <div class="adm-detail-grid">
            <div>
              <h3>Cấu hình nhân vật 2D</h3>
              <ul class="adm-kv-list">
                <li>Kiểu tóc: <strong>${esc(player.avatarConfiguration.hairStyle)}</strong></li>
                <li>Màu tóc: <strong>${esc(player.avatarConfiguration.hairColor)}</strong></li>
                <li>Trang phục: <strong>${esc(player.avatarConfiguration.outfit)}</strong></li>
                <li>Ba lô: <strong>${esc(player.avatarConfiguration.backpack)}</strong></li>
                <li>Phụ kiện: <strong>${esc(player.avatarConfiguration.accessory)}</strong></li>
                <li>Màu da: <strong>${esc(player.avatarConfiguration.skinTone)}</strong></li>
              </ul>
            </div>
            <div>
              <h3>Tiến trình học tập</h3>
              <ul class="adm-kv-list">
                <li>Nhiệm vụ hoàn thành: <strong>${player.completedQuestsCount}</strong></li>
                <li>Địa điểm đã khám phá: <strong>${player.exploredLocationsCount}</strong></li>
                <li>Điểm quan sát di sản: <strong>${player.discoveredHotspotsCount}</strong></li>
                <li>Mini-game đã hoàn tất: <strong>${player.completedMiniGames.length}</strong></li>
                <li>Điểm trung bình: <strong>${player.averageScore}%</strong></li>
              </ul>
            </div>
          </div>

          <div class="adm-modal-footer">
            <button type="button" id="adm-trigger-reset-player" class="adm-btn-secondary">Đặt lại tiến trình</button>
            <button type="button" id="adm-trigger-delete-player" class="adm-btn-danger-solid">Xóa hồ sơ người chơi</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderConfirmModal(): string {
    if (!this.pendingConfirmAction) return '';
    const { kind, name } = this.pendingConfirmAction;
    return `
      <div class="adm-modal-backdrop">
        <div class="adm-modal adm-modal-sm" role="alertdialog" aria-modal="true">
          <h2>${kind === 'delete' ? 'Xác nhận xóa người chơi' : 'Xác nhận đặt lại tiến trình'}</h2>
          <p class="adm-confirm-copy">
            ${
              kind === 'delete'
                ? `Bạn có chắc chắn muốn xóa vĩnh viễn hồ sơ "${esc(name)}"? Thao tác này không thể hoàn tác.`
                : `Đặt lại toàn bộ nhiệm vụ, điểm khám phá và kết quả học tập của "${esc(name)}" về trạng thái ban đầu?`
            }
          </p>
          <div class="adm-modal-footer">
            <button type="button" id="adm-confirm-cancel" class="adm-btn-secondary">Hủy bỏ</button>
            <button type="button" id="adm-confirm-ok" class="adm-btn-danger-solid">Xác nhận thực hiện</button>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 03. TIẾN TRÌNH KHÁM PHÁ
  // =========================================================================
  private renderProgressSection(): string {
    if (this.players.length === 0) {
      return `<section class="adm-panel"><p class="adm-empty-text">Chưa có dữ liệu tiến trình khám phá từ người chơi.</p></section>`;
    }
    const active =
      this.players.find((p) => p.playerId === this.selectedPlayerId) ?? this.players[0];
    const npcTalks = Object.entries(active.npcTalkCounts ?? {});

    return `
      <section class="adm-panel">
        <div class="adm-toolbar">
          <label class="adm-label-inline">Chọn người chơi:</label>
          <select id="adm-progress-player" class="adm-select">
            ${this.players
              .map(
                (p) =>
                  `<option value="${esc(p.playerId)}" ${p.playerId === active.playerId ? 'selected' : ''}>${esc(p.displayName)} (${esc(p.playerId)})</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="adm-progress-grid">
          <div class="adm-progress-map-box">
            <h3>Sơ đồ khu vực đã khám phá tại Hoàng cung Huế</h3>
            ${renderPalaceProgressMapSvg(active)}
            <div class="adm-legend">
              <span><i class="adm-dot-visited"></i> Đã khám phá</span>
              <span><i class="adm-dot-unvisited"></i> Chưa ghé thăm</span>
            </div>
          </div>

          <div class="adm-progress-details">
            <h3>Chi tiết hành trình: ${esc(active.displayName)}</h3>
            <div class="adm-stat-strip">
              <div><strong>${active.exploredLocations.length}</strong><span>Khu vực</span></div>
              <div><strong>${active.discoveredHotspotsCount}</strong><span>Điểm di sản</span></div>
              <div><strong>${active.completedQuestsCount}</strong><span>Nhiệm vụ</span></div>
              <div><strong>${active.completedMiniGames.length}</strong><span>Mini-game</span></div>
            </div>

            <h4>Địa điểm đã đi qua</h4>
            ${
              active.exploredLocations.length === 0
                ? `<p class="adm-empty-text">Chưa ghi nhận khu vực nào.</p>`
                : `<ul class="adm-tag-list">${active.exploredLocations.map((l) => `<li>${esc(l.zoneLabel)}</li>`).join('')}</ul>`
            }

            <h4>NPC đã tương tác (${npcTalks.length})</h4>
            ${
              npcTalks.length === 0
                ? `<p class="adm-empty-text">Chưa trò chuyện với NPC nào.</p>`
                : `<ul class="adm-tag-list">${npcTalks.map(([id, cnt]) => `<li>${esc(id)} (${cnt} lần)</li>`).join('')}</ul>`
            }

            <h4>Mini-game đã hoàn thành</h4>
            ${
              active.completedMiniGames.length === 0
                ? `<p class="adm-empty-text">Chưa hoàn thành mini-game nào.</p>`
                : `<ul class="adm-tag-list">${active.completedMiniGames.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`
            }
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 04. KẾT QUẢ HỌC TẬP
  // =========================================================================
  private renderResultsSection(): string {
    const q = this.resultFilterText.trim().toLowerCase();
    const filtered = this.results.filter(
      (r) =>
        !q ||
        r.displayName.toLowerCase().includes(q) ||
        r.locationId.toLowerCase().includes(q) ||
        r.activityType.toLowerCase().includes(q)
    );
    return `
      <section class="adm-panel">
        <div class="adm-toolbar">
          <input type="search" id="adm-results-search" class="adm-input" placeholder="Lọc theo người chơi, địa điểm, hoạt động..." value="${esc(this.resultFilterText)}" />
          <button type="button" id="adm-export-results-csv" class="adm-btn-primary">Xuất CSV kết quả học tập</button>
        </div>

        ${
          filtered.length === 0
            ? `<p class="adm-empty-text">Chưa có kết quả học tập phù hợp với bộ lọc.</p>`
            : `<div class="adm-table-wrap">
                <table class="adm-table">
                  <thead>
                    <tr>
                      <th>Người chơi</th>
                      <th>Địa điểm</th>
                      <th>Hoạt động / Nhiệm vụ</th>
                      <th>Điểm số</th>
                      <th>Tỷ lệ</th>
                      <th>Số lần thử</th>
                      <th>Hoàn thành lúc</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map((r) => {
                        const pct = r.maxScore > 0 ? Math.round((r.score / r.maxScore) * 100) : 0;
                        return `
                          <tr>
                            <td><strong>${esc(r.displayName)}</strong></td>
                            <td>${esc(r.locationId)}</td>
                            <td>${esc(r.questId || r.activityType)}</td>
                            <td>${r.score} / ${r.maxScore}</td>
                            <td><span class="adm-status-tag ${pct >= 70 ? 'is-ok' : 'is-warn'}">${pct}%</span></td>
                            <td>${r.attempts}</td>
                            <td>${esc(fmtDate(r.completedAt))}</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </section>
    `;
  }

  // =========================================================================
  // 05. QUẢN LÝ ĐỊA ĐIỂM (CMS)
  // =========================================================================
  private renderLocationsSection(): string {
    const ed = this.editingLocation;
    return `
      <div class="adm-cms-split">
        <section class="adm-panel">
          <div class="adm-panel-head">
            <h2>Danh mục địa điểm Hoàng cung Huế (${this.locations.length})</h2>
            <p class="adm-panel-note">Chỉnh sửa thông tin học liệu mà không làm thay đổi hình học bản đồ hoặc va chạm.</p>
          </div>
          <div class="adm-list-stack">
            ${this.locations
              .map(
                (loc) => `
              <button type="button" class="adm-list-item ${ed?.locationId === loc.locationId ? 'is-selected' : ''}" data-edit-location="${esc(loc.locationId)}">
                <div>
                  <strong>${loc.displayOrder}. ${esc(loc.name)}</strong>
                  <div class="adm-cell-sub">${esc(loc.locationId)} • ${esc(loc.zoneCode)}</div>
                </div>
                <span class="adm-status-tag ${loc.publishState === 'published' ? 'is-ok' : 'is-warn'}">${esc(loc.publishState)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="adm-panel">
          ${
            !ed
              ? `<p class="adm-empty-text">Chọn một địa điểm bên trái để biên tập mô tả, tư liệu lịch sử, thứ tự hiển thị và trạng thái xuất bản.</p>`
              : `<form id="adm-location-form" class="adm-form">
                  <h2>Biên tập địa điểm: ${esc(ed.name)}</h2>
                  <div class="adm-field"><label>Tên địa điểm</label><input name="name" class="adm-input" required value="${esc(ed.name)}" /></div>
                  <div class="adm-form-row">
                    <div class="adm-field"><label>Thứ tự hiển thị</label><input name="displayOrder" type="number" class="adm-input" value="${ed.displayOrder}" /></div>
                    <div class="adm-field">
                      <label>Trạng thái khóa</label>
                      <select name="lockState" class="adm-select">
                        <option value="open" ${ed.lockState === 'open' ? 'selected' : ''}>Mở tham quan</option>
                        <option value="locked" ${ed.lockState === 'locked' ? 'selected' : ''}>Khóa tạm thời</option>
                      </select>
                    </div>
                    <div class="adm-field">
                      <label>Xuất bản</label>
                      <select name="publishState" class="adm-select">
                        <option value="published" ${ed.publishState === 'published' ? 'selected' : ''}>Xuất bản</option>
                        <option value="draft" ${ed.publishState === 'draft' ? 'selected' : ''}>Bản nháp</option>
                        <option value="hidden" ${ed.publishState === 'hidden' ? 'selected' : ''}>Ẩn</option>
                      </select>
                    </div>
                  </div>
                  <div class="adm-field"><label>Mô tả ngắn</label><textarea name="summary" rows="3" class="adm-textarea">${esc(ed.summary)}</textarea></div>
                  <div class="adm-field"><label>Thông tin lịch sử chi tiết</label><textarea name="historicalInfo" rows="4" class="adm-textarea">${esc(ed.historicalInfo)}</textarea></div>
                  <div class="adm-field"><label>Tài liệu tham khảo (mỗi dòng 1 nguồn)</label><textarea name="references" rows="3" class="adm-textarea">${esc(ed.references.join('\n'))}</textarea></div>
                  <button type="submit" class="adm-btn-primary">Lưu &amp; đồng bộ địa điểm</button>
                </form>`
          }
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 06. QUẢN LÝ NHIỆM VỤ (CMS)
  // =========================================================================
  private renderQuestsSection(): string {
    const ed = this.editingQuest;
    const activityTypes: Array<{ id: QuestActivityType; label: string }> = [
      { id: 'observe_architecture', label: 'Quan sát kiến trúc' },
      { id: 'find_details', label: 'Tìm chi tiết di sản' },
      { id: 'artifact_discovery', label: 'Khám phá hiện vật' },
      { id: 'quiz', label: 'Trắc nghiệm nhanh' },
      { id: 'puzzle', label: 'Ghép mảnh / Phục chế' },
      { id: 'timeline', label: 'Sắp xếp dòng thời gian' },
      { id: 'photography', label: 'Chụp ảnh thực địa' },
      { id: 'evidence_decode', label: 'Giải mã tư liệu' },
    ];

    return `
      <div class="adm-cms-split">
        <section class="adm-panel">
          <div class="adm-panel-head">
            <h2>Danh sách nhiệm vụ (${this.quests.length})</h2>
            <button type="button" id="adm-new-quest-btn" class="adm-btn-primary">+ Tạo nhiệm vụ mới</button>
          </div>
          <div class="adm-list-stack">
            ${this.quests
              .map(
                (q) => `
              <button type="button" class="adm-list-item ${ed?.questId === q.questId ? 'is-selected' : ''}" data-edit-quest="${esc(q.questId)}">
                <div>
                  <strong>${esc(q.title)}</strong>
                  <div class="adm-cell-sub">${esc(q.questId)} • ${q.points} điểm</div>
                </div>
                <span class="adm-status-tag ${q.publishState === 'published' ? 'is-ok' : 'is-warn'}">${esc(q.publishState)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="adm-panel">
          ${
            !ed
              ? `<p class="adm-empty-text">Chọn một nhiệm vụ hoặc nhấn "Tạo nhiệm vụ mới" để biên tập nội dung học tập.</p>`
              : `<form id="adm-quest-form" class="adm-form">
                  <h2>Biên tập nhiệm vụ: ${esc(ed.questId)}</h2>
                  <div class="adm-field"><label>Tiêu đề nhiệm vụ</label><input name="title" class="adm-input" required value="${esc(ed.title)}" /></div>
                  <div class="adm-form-row">
                    <div class="adm-field"><label>Mã địa điểm</label><input name="locationId" class="adm-input" value="${esc(ed.locationId)}" /></div>
                    <div class="adm-field"><label>NPC giao nhiệm vụ</label><input name="giverNpcId" class="adm-input" value="${esc(ed.giverNpcId)}" /></div>
                    <div class="adm-field"><label>Điểm thưởng</label><input name="points" type="number" class="adm-input" value="${ed.points}" /></div>
                  </div>
                  <div class="adm-form-row">
                    <div class="adm-field">
                      <label>Loại hoạt động</label>
                      <select name="activityType" class="adm-select">
                        ${activityTypes
                          .map((t) => `<option value="${t.id}" ${ed.activityType === t.id ? 'selected' : ''}>${t.label}</option>`)
                          .join('')}
                      </select>
                    </div>
                    <div class="adm-field">
                      <label>Trạng thái xuất bản</label>
                      <select name="publishState" class="adm-select">
                        <option value="published" ${ed.publishState === 'published' ? 'selected' : ''}>Xuất bản</option>
                        <option value="draft" ${ed.publishState === 'draft' ? 'selected' : ''}>Bản nháp</option>
                        <option value="hidden" ${ed.publishState === 'hidden' ? 'selected' : ''}>Ẩn</option>
                      </select>
                    </div>
                  </div>
                  <div class="adm-field"><label>Mục tiêu học tập</label><textarea name="learningObjective" rows="2" class="adm-textarea">${esc(ed.learningObjective)}</textarea></div>
                  <div class="adm-field"><label>Dẫn chuyện mở đầu</label><textarea name="narrativeIntro" rows="2" class="adm-textarea">${esc(ed.narrativeIntro)}</textarea></div>
                  <div class="adm-field"><label>Các bước thực hiện (mỗi dòng 1 bước)</label><textarea name="steps" rows="4" class="adm-textarea">${esc(ed.steps.join('\n'))}</textarea></div>
                  <div class="adm-field"><label>Phản hồi kiến thức sau hoàn thành</label><textarea name="learningFeedback" rows="2" class="adm-textarea">${esc(ed.learningFeedback)}</textarea></div>
                  <button type="submit" class="adm-btn-primary">Lưu nhiệm vụ</button>
                </form>`
          }
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 07. NGÂN HÀNG CÂU HỎI (CMS)
  // =========================================================================
  private renderQuestionsSection(): string {
    const ed = this.editingQuestion;
    const kinds: Array<{ id: QuestionKind; label: string }> = [
      { id: 'multiple_choice', label: 'Trắc nghiệm 4 lựa chọn' },
      { id: 'true_false', label: 'Đúng / Sai' },
      { id: 'matching', label: 'Ghép đôi khái niệm' },
      { id: 'ordering', label: 'Sắp xếp thứ tự' },
      { id: 'short_answer', label: 'Trả lời ngắn' },
    ];
    const levels: Array<{ id: QuestionCognitiveLevel; label: string }> = [
      { id: 'remember', label: 'Nhận biết' },
      { id: 'understand', label: 'Thông hiểu' },
      { id: 'apply', label: 'Vận dụng' },
      { id: 'analyze', label: 'Phân tích' },
    ];

    return `
      <div class="adm-cms-split">
        <section class="adm-panel">
          <div class="adm-panel-head">
            <h2>Ngân hàng câu hỏi (${this.questions.length})</h2>
            <button type="button" id="adm-new-question-btn" class="adm-btn-primary">+ Thêm câu hỏi</button>
          </div>
          <div class="adm-list-stack">
            ${this.questions
              .map(
                (q) => `
              <button type="button" class="adm-list-item ${ed?.questionId === q.questionId ? 'is-selected' : ''}" data-edit-question="${esc(q.questionId)}">
                <div>
                  <strong>${esc(q.prompt.slice(0, 72))}${q.prompt.length > 72 ? '…' : ''}</strong>
                  <div class="adm-cell-sub">${esc(q.questionType)} • ${esc(q.cognitiveLevel)} • ${q.points}đ</div>
                </div>
                <span class="adm-status-tag ${q.publishState === 'published' ? 'is-ok' : 'is-warn'}">${esc(q.publishState)}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="adm-panel">
          ${
            !ed
              ? `<p class="adm-empty-text">Chọn câu hỏi bên trái hoặc nhấn "Thêm câu hỏi" để biên tập ngân hàng câu hỏi lịch sử – di sản.</p>`
              : `<form id="adm-question-form" class="adm-form">
                  <h2>Biên tập câu hỏi: ${esc(ed.questionId)}</h2>
                  <div class="adm-field"><label>Nội dung câu hỏi</label><textarea name="prompt" rows="3" class="adm-textarea" required>${esc(ed.prompt)}</textarea></div>
                  <div class="adm-form-row">
                    <div class="adm-field">
                      <label>Dạng câu hỏi</label>
                      <select name="questionType" class="adm-select">
                        ${kinds.map((k) => `<option value="${k.id}" ${ed.questionType === k.id ? 'selected' : ''}>${k.label}</option>`).join('')}
                      </select>
                    </div>
                    <div class="adm-field">
                      <label>Mức độ nhận thức</label>
                      <select name="cognitiveLevel" class="adm-select">
                        ${levels.map((l) => `<option value="${l.id}" ${ed.cognitiveLevel === l.id ? 'selected' : ''}>${l.label}</option>`).join('')}
                      </select>
                    </div>
                    <div class="adm-field"><label>Điểm</label><input name="points" type="number" class="adm-input" value="${ed.points}" /></div>
                  </div>
                  <div class="adm-field"><label>Các phương án trả lời (mỗi dòng 1 phương án)</label><textarea name="options" rows="4" class="adm-textarea">${esc(ed.options.join('\n'))}</textarea></div>
                  <div class="adm-field"><label>Đáp án đúng</label><input name="correctAnswer" class="adm-input" required value="${esc(ed.correctAnswer)}" /></div>
                  <div class="adm-field"><label>Giải thích kiến thức sau khi trả lời</label><textarea name="explanation" rows="3" class="adm-textarea">${esc(ed.explanation)}</textarea></div>
                  <div class="adm-form-row">
                    <div class="adm-field"><label>Nguồn tư liệu</label><input name="sourceCitation" class="adm-input" value="${esc(ed.sourceCitation)}" /></div>
                    <div class="adm-field">
                      <label>Trạng thái</label>
                      <select name="publishState" class="adm-select">
                        <option value="published" ${ed.publishState === 'published' ? 'selected' : ''}>Xuất bản</option>
                        <option value="draft" ${ed.publishState === 'draft' ? 'selected' : ''}>Bản nháp</option>
                        <option value="hidden" ${ed.publishState === 'hidden' ? 'selected' : ''}>Ẩn</option>
                      </select>
                    </div>
                  </div>
                  <label class="adm-checkbox">
                    <input type="checkbox" name="shuffleOptions" ${ed.shuffleOptions ? 'checked' : ''} />
                    <span>Tự động trộn thứ tự phương án khi hiển thị trong game</span>
                  </label>
                  <button type="submit" class="adm-btn-primary">Lưu câu hỏi</button>
                </form>`
          }
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 08. QUẢN LÝ NPC (LIVE WALKABLE VALIDATION)
  // =========================================================================
  private renderNpcsSection(): string {
    const ed = this.editingNpc;
    const coordCheck = ed ? validateNpcWalkablePosition(ed.spawnX, ed.spawnY) : null;

    return `
      <div class="adm-cms-split">
        <section class="adm-panel">
          <div class="adm-panel-head">
            <h2>Danh sách NPC (${this.npcs.length})</h2>
            <button type="button" id="adm-new-npc-btn" class="adm-btn-primary">+ Thêm NPC</button>
          </div>
          <div class="adm-list-stack">
            ${this.npcs
              .map(
                (n) => `
              <button type="button" class="adm-list-item ${ed?.npcId === n.npcId ? 'is-selected' : ''}" data-edit-npc="${esc(n.npcId)}">
                <div>
                  <strong>${esc(n.name)}</strong>
                  <div class="adm-cell-sub">${esc(n.role)} • (${n.spawnX}, ${n.spawnY})</div>
                </div>
                <span class="adm-status-tag ${n.active ? 'is-ok' : 'is-warn'}">${n.active ? 'Hoạt động' : 'Tạm ẩn'}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <section class="adm-panel">
          ${
            !ed
              ? `<p class="adm-empty-text">Chọn NPC bên trái để cập nhật vai trò, lời thoại (hỗ trợ biến <code>{playerName}</code>) và tọa độ hợp lệ trên bản đồ Hoàng cung Huế.</p>`
              : `<form id="adm-npc-form" class="adm-form">
                  <h2>Biên tập NPC: ${esc(ed.name)}</h2>
                  <div class="adm-form-row">
                    <div class="adm-field"><label>Tên NPC</label><input name="name" class="adm-input" required value="${esc(ed.name)}" /></div>
                    <div class="adm-field"><label>Vai trò</label><input name="role" class="adm-input" required value="${esc(ed.role)}" /></div>
                  </div>
                  <div class="adm-form-row">
                    <div class="adm-field"><label>Tọa độ X (220–4580)</label><input id="adm-npc-x" name="spawnX" type="number" class="adm-input" value="${ed.spawnX}" /></div>
                    <div class="adm-field"><label>Tọa độ Y (240–4260)</label><input id="adm-npc-y" name="spawnY" type="number" class="adm-input" value="${ed.spawnY}" /></div>
                    <div class="adm-field"><label>Khu vực</label><input name="locationId" class="adm-input" value="${esc(ed.locationId)}" /></div>
                  </div>
                  <div id="adm-npc-coord-status" class="adm-coord-check ${coordCheck?.valid ? 'is-valid' : 'is-invalid'}">
                    ${
                      coordCheck?.valid
                        ? 'Tọa độ hợp lệ: nằm trên vùng đi bộ thông thoáng, không đè tường thành, mặt hồ, công trình hay Cửa Vua.'
                        : esc(coordCheck?.reason ?? 'Tọa độ không hợp lệ.')
                    }
                  </div>
                  <div class="adm-field"><label>Lời chào (dùng {playerName} để gọi tên người chơi)</label><textarea name="greetingTemplate" rows="3" class="adm-textarea">${esc(ed.greetingTemplate)}</textarea></div>
                  <div class="adm-field"><label>Tuyến tham quan / lịch trình</label><input name="routeName" class="adm-input" value="${esc(ed.routeName)}" /></div>
                  <label class="adm-checkbox">
                    <input type="checkbox" name="active" ${ed.active ? 'checked' : ''} />
                    <span>Kích hoạt NPC trong thế giới game</span>
                  </label>
                  <button type="submit" class="adm-btn-primary">Lưu cấu hình NPC</button>
                </form>`
          }
        </section>
      </div>
    `;
  }

  // =========================================================================
  // 09. BÁO CÁO VÀ THỐNG KÊ (REAL UTF-8 BOM CSV)
  // =========================================================================
  private renderReportsSection(): string {
    const filteredPlayers = this.players.filter((p) => {
      if (this.reportStatusFilter !== 'all' && p.status !== this.reportStatusFilter) return false;
      if (
        this.reportLocationFilter &&
        !p.currentLocation.toLowerCase().includes(this.reportLocationFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return `
      <section class="adm-panel">
        <div class="adm-panel-head">
          <h2>Bộ lọc báo cáo &amp; Xuất dữ liệu Excel (UTF-8 BOM CSV)</h2>
        </div>
        <div class="adm-toolbar">
          <select id="adm-report-status" class="adm-select">
            <option value="all" ${this.reportStatusFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái hồ sơ</option>
            <option value="active" ${this.reportStatusFilter === 'active' ? 'selected' : ''}>Chỉ người chơi đang hoạt động</option>
            <option value="disabled" ${this.reportStatusFilter === 'disabled' ? 'selected' : ''}>Chỉ hồ sơ tạm khóa</option>
          </select>
          <input type="text" id="adm-report-loc" class="adm-input" placeholder="Lọc theo tên khu vực (vd: Ngọ Môn)..." value="${esc(this.reportLocationFilter)}" />
        </div>

        <div class="adm-report-cards">
          <div class="adm-report-card">
            <h3>Báo cáo Danh sách &amp; Tiến trình Người chơi</h3>
            <p>Gồm ${filteredPlayers.length} hồ sơ phù hợp bộ lọc, đầy đủ mã ID, tên hiển thị, nhiệm vụ, địa điểm, điểm trung bình và thời lượng chơi.</p>
            <button type="button" id="adm-dl-players-report" class="adm-btn-primary">Tải tệp CSV Người chơi</button>
          </div>
          <div class="adm-report-card">
            <h3>Báo cáo Kết quả Học tập &amp; Mini-game</h3>
            <p>Gồm ${this.results.length} bản ghi hoàn thành nhiệm vụ và thử thách di sản, tương thích hoàn toàn Microsoft Excel &amp; Google Sheets.</p>
            <button type="button" id="adm-dl-results-report" class="adm-btn-primary">Tải tệp CSV Kết quả Học tập</button>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // 10. CÀI ĐẶT HỆ THỐNG & NHẬT KÝ KIỂM TOÁN
  // =========================================================================
  private renderSettingsSection(): string {
    const s = this.settings ?? {
      settingId: 'global',
      defaultGraphicsQuality: 'high' as const,
      defaultReducedMotion: false,
      defaultAudioVolume: 0.75,
      allowGuestOfflinePlay: true,
      maintenanceNotice: '',
      updatedBy: '',
      updatedAt: '',
    };

    return `
      <div class="adm-cms-split">
        <section class="adm-panel">
          <h2>Cấu hình mặc định trò chơi</h2>
          <form id="adm-settings-form" class="adm-form">
            <div class="adm-field">
              <label>Chất lượng đồ họa mặc định</label>
              <select name="defaultGraphicsQuality" class="adm-select">
                <option value="high" ${s.defaultGraphicsQuality === 'high' ? 'selected' : ''}>Cao (Đầy đủ hiệu ứng sống động)</option>
                <option value="optimized" ${s.defaultGraphicsQuality === 'optimized' ? 'selected' : ''}>Tối ưu (Tiết kiệm pin / máy cấu hình thấp)</option>
              </select>
            </div>
            <div class="adm-field">
              <label>Âm lượng môi trường mặc định (${Math.round(s.defaultAudioVolume * 100)}%)</label>
              <input name="defaultAudioVolume" type="range" min="0" max="1" step="0.05" value="${s.defaultAudioVolume}" />
            </div>
            <label class="adm-checkbox">
              <input type="checkbox" name="defaultReducedMotion" ${s.defaultReducedMotion ? 'checked' : ''} />
              <span>Bật chế độ giảm chuyển động mặc định (Reduced Motion)</span>
            </label>
            <label class="adm-checkbox">
              <input type="checkbox" name="allowGuestOfflinePlay" ${s.allowGuestOfflinePlay ? 'checked' : ''} />
              <span>Cho phép học sinh chơi cục bộ ngoại tuyến trên trình duyệt</span>
            </label>
            <div class="adm-field">
              <label>Thông báo bảo trì / hướng dẫn lớp học (tùy chọn)</label>
              <textarea name="maintenanceNotice" rows="2" class="adm-textarea">${esc(s.maintenanceNotice)}</textarea>
            </div>
            <button type="submit" class="adm-btn-primary">Lưu cấu hình hệ thống</button>
          </form>
        </section>

        <section class="adm-panel">
          <h2>Nhật ký thao tác Quản trị viên (${this.logs.length})</h2>
          ${
            this.logs.length === 0
              ? `<p class="adm-empty-text">Chưa có bản ghi nhật ký nào.</p>`
              : `<div class="adm-table-wrap">
                  <table class="adm-table">
                    <thead><tr><th>Thời gian</th><th>Thao tác</th><th>Nội dung</th></tr></thead>
                    <tbody>
                      ${this.logs
                        .slice(0, 20)
                        .map(
                          (l) => `
                        <tr>
                          <td>${esc(fmtDate(l.createdAt))}</td>
                          <td><code>${esc(l.action)}</code></td>
                          <td>${esc(l.summary)}</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </section>
      </div>
    `;
  }

  // =========================================================================
  // EVENT BINDING
  // =========================================================================
  private bindGlobalShellEvents(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = btn.dataset.section as AdminSectionId;
        if (sec) {
          this.activeSection = sec;
          this.render();
        }
      });
    });

    this.root.querySelector('#adm-refresh-btn')?.addEventListener('click', () => {
      void this.loadAllAdminData();
    });

    this.root.querySelector('#adm-signout-btn')?.addEventListener('click', () => {
      void this.handleSignOut();
    });

    // Detail modal events
    this.root.querySelector('#adm-close-detail')?.addEventListener('click', () => {
      this.detailModalPlayerId = null;
      this.render();
    });
    this.root.querySelector('#adm-save-player-name')?.addEventListener('click', async () => {
      if (!this.detailModalPlayerId) return;
      const input = this.root.querySelector<HTMLInputElement>('#adm-edit-player-name');
      const nextName = input?.value.trim() ?? '';
      if (nextName.length < 2 || nextName.length > 30) {
        this.showToast('Tên hiển thị phải từ 2 đến 30 ký tự.', 'err');
        return;
      }
      try {
        await unifiedDataService.adminUpdatePlayer(this.detailModalPlayerId, { displayName: nextName });
        await this.loadAllAdminData();
        this.showToast('Đã cập nhật tên người chơi thành công.');
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Lỗi cập nhật tên.', 'err');
      }
    });
    this.root.querySelector('#adm-trigger-reset-player')?.addEventListener('click', () => {
      const p = this.players.find((x) => x.playerId === this.detailModalPlayerId);
      if (p) {
        this.pendingConfirmAction = { kind: 'reset', playerId: p.playerId, name: p.displayName };
        this.render();
      }
    });
    this.root.querySelector('#adm-trigger-delete-player')?.addEventListener('click', () => {
      const p = this.players.find((x) => x.playerId === this.detailModalPlayerId);
      if (p) {
        this.pendingConfirmAction = { kind: 'delete', playerId: p.playerId, name: p.displayName };
        this.render();
      }
    });

    // Confirm modal events
    this.root.querySelector('#adm-confirm-cancel')?.addEventListener('click', () => {
      this.pendingConfirmAction = null;
      this.render();
    });
    this.root.querySelector('#adm-confirm-ok')?.addEventListener('click', async () => {
      const action = this.pendingConfirmAction;
      if (!action) return;
      this.pendingConfirmAction = null;
      try {
        if (action.kind === 'delete') {
          await unifiedDataService.adminDeletePlayer(action.playerId);
          if (this.detailModalPlayerId === action.playerId) this.detailModalPlayerId = null;
          this.showToast(`Đã xóa hồ sơ "${action.name}".`);
        } else {
          await unifiedDataService.adminUpdatePlayer(action.playerId, { resetProgress: true });
          this.showToast(`Đã đặt lại tiến trình cho "${action.name}".`);
        }
        await this.loadAllAdminData();
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Thao tác thất bại.', 'err');
      }
    });
  }

  private bindActiveSectionEvents(): void {
    // 02. Players
    this.root.querySelector<HTMLInputElement>('#adm-player-search')?.addEventListener('input', (e) => {
      this.playerSearch = (e.target as HTMLInputElement).value;
      this.render();
    });
    this.root.querySelector<HTMLSelectElement>('#adm-player-status')?.addEventListener('change', (e) => {
      this.playerStatusFilter = (e.target as HTMLSelectElement).value as 'all' | 'active' | 'disabled';
      this.render();
    });
    this.root.querySelector<HTMLSelectElement>('#adm-player-sort')?.addEventListener('change', (e) => {
      this.playerSort = (e.target as HTMLSelectElement).value as 'recent' | 'name' | 'quests' | 'score';
      this.render();
    });
    this.root.querySelector('#adm-export-players-csv')?.addEventListener('click', () => {
      const csv = buildPlayersCsv(this.getFilteredPlayers());
      triggerCsvDownload(`mien-ky-uc-nguoi-choi-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      this.showToast('Đã xuất tệp CSV danh sách người chơi.');
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-player-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.detailModalPlayerId = btn.dataset.playerDetail ?? null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-player-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.playerToggle;
        const p = this.players.find((x) => x.playerId === id);
        if (!p) return;
        const nextStatus = p.status === 'active' ? 'disabled' : 'active';
        try {
          await unifiedDataService.adminUpdatePlayer(p.playerId, { status: nextStatus });
          await this.loadAllAdminData();
          this.showToast(nextStatus === 'disabled' ? `Đã tạm khóa "${p.displayName}".` : `Đã khôi phục "${p.displayName}".`);
        } catch (err) {
          this.showToast(err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái.', 'err');
        }
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-player-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = this.players.find((x) => x.playerId === btn.dataset.playerDelete);
        if (p) {
          this.pendingConfirmAction = { kind: 'delete', playerId: p.playerId, name: p.displayName };
          this.render();
        }
      });
    });

    // 03. Progress
    this.root.querySelector<HTMLSelectElement>('#adm-progress-player')?.addEventListener('change', (e) => {
      this.selectedPlayerId = (e.target as HTMLSelectElement).value;
      this.render();
    });

    // 04. Results
    this.root.querySelector<HTMLInputElement>('#adm-results-search')?.addEventListener('input', (e) => {
      this.resultFilterText = (e.target as HTMLInputElement).value;
      this.render();
    });
    this.root.querySelector('#adm-export-results-csv')?.addEventListener('click', () => {
      const csv = buildLearningResultsCsv(this.results);
      triggerCsvDownload(`mien-ky-uc-ket-qua-hoc-tap-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      this.showToast('Đã xuất tệp CSV kết quả học tập.');
    });

    // 05. Locations CMS
    this.root.querySelectorAll<HTMLButtonElement>('[data-edit-location]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loc = this.locations.find((l) => l.locationId === btn.dataset.editLocation);
        if (loc) {
          this.editingLocation = structuredClone(loc);
          this.render();
        }
      });
    });
    this.root.querySelector<HTMLFormElement>('#adm-location-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.editingLocation) return;
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const updated: HeritageLocationCms = {
        ...this.editingLocation,
        name: String(fd.get('name') ?? '').trim(),
        displayOrder: Number(fd.get('displayOrder') ?? 1),
        lockState: fd.get('lockState') === 'locked' ? 'locked' : 'open',
        publishState: (fd.get('publishState') as HeritageLocationCms['publishState']) ?? 'published',
        summary: String(fd.get('summary') ?? '').trim(),
        historicalInfo: String(fd.get('historicalInfo') ?? '').trim(),
        references: String(fd.get('references') ?? '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        updatedAt: new Date().toISOString(),
      };
      try {
        await unifiedDataService.adminSaveLocation(updated);
        this.editingLocation = updated;
        await this.loadAllAdminData();
        this.showToast(`Đã lưu địa điểm "${updated.name}".`);
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Lỗi lưu địa điểm.', 'err');
      }
    });

    // 06. Quests CMS
    this.root.querySelector('#adm-new-quest-btn')?.addEventListener('click', () => {
      this.editingQuest = {
        questId: `q_custom_${Date.now().toString(36)}`,
        title: 'Nhiệm vụ khám phá di sản mới',
        locationId: 'bld_ngo_mon',
        giverNpcId: 'npc_co_lan_huong',
        learningObjective: 'Nhận biết giá trị lịch sử và kiến trúc cung đình Huế.',
        narrativeIntro: 'Hãy cùng tìm hiểu dấu ấn triều Nguyễn qua từng chi tiết kiến trúc.',
        steps: ['Quan sát di tích tại địa điểm chỉ định', 'Ghi chép vào Sổ tay Thực địa'],
        activityType: 'observe_architecture',
        completionCondition: 'Hoàn thành quan sát và báo cáo NPC',
        points: 100,
        learningFeedback: 'Xuất sắc! Bạn đã nắm vững tư liệu di sản.',
        publishState: 'draft',
        updatedAt: new Date().toISOString(),
      };
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-edit-quest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = this.quests.find((item) => item.questId === btn.dataset.editQuest);
        if (q) {
          this.editingQuest = structuredClone(q);
          this.render();
        }
      });
    });
    this.root.querySelector<HTMLFormElement>('#adm-quest-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.editingQuest) return;
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const updated: QuestCmsRecord = {
        ...this.editingQuest,
        title: String(fd.get('title') ?? '').trim(),
        locationId: String(fd.get('locationId') ?? '').trim(),
        giverNpcId: String(fd.get('giverNpcId') ?? '').trim(),
        points: Number(fd.get('points') ?? 100),
        activityType: (fd.get('activityType') as QuestActivityType) ?? 'observe_architecture',
        publishState: (fd.get('publishState') as QuestCmsRecord['publishState']) ?? 'published',
        learningObjective: String(fd.get('learningObjective') ?? '').trim(),
        narrativeIntro: String(fd.get('narrativeIntro') ?? '').trim(),
        steps: String(fd.get('steps') ?? '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        learningFeedback: String(fd.get('learningFeedback') ?? '').trim(),
        updatedAt: new Date().toISOString(),
      };
      try {
        await unifiedDataService.adminSaveQuest(updated);
        this.editingQuest = updated;
        await this.loadAllAdminData();
        this.showToast(`Đã lưu nhiệm vụ "${updated.title}".`);
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Lỗi lưu nhiệm vụ.', 'err');
      }
    });

    // 07. Question Bank CMS
    this.root.querySelector('#adm-new-question-btn')?.addEventListener('click', () => {
      this.editingQuestion = {
        questionId: `qb_${Date.now().toString(36)}`,
        prompt: '',
        locationId: 'bld_ngo_mon',
        cognitiveLevel: 'understand',
        questionType: 'multiple_choice',
        options: ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
        correctAnswer: 'Phương án A',
        explanation: '',
        points: 20,
        sourceCitation: 'Trung tâm Bảo tồn Di tích Cố đô Huế',
        shuffleOptions: true,
        publishState: 'draft',
        updatedAt: new Date().toISOString(),
      };
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-edit-question]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = this.questions.find((item) => item.questionId === btn.dataset.editQuestion);
        if (q) {
          this.editingQuestion = structuredClone(q);
          this.render();
        }
      });
    });
    this.root.querySelector<HTMLFormElement>('#adm-question-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.editingQuestion) return;
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const updated: QuestionBankItem = {
        ...this.editingQuestion,
        prompt: String(fd.get('prompt') ?? '').trim(),
        questionType: (fd.get('questionType') as QuestionKind) ?? 'multiple_choice',
        cognitiveLevel: (fd.get('cognitiveLevel') as QuestionCognitiveLevel) ?? 'understand',
        points: Number(fd.get('points') ?? 20),
        options: String(fd.get('options') ?? '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        correctAnswer: String(fd.get('correctAnswer') ?? '').trim(),
        explanation: String(fd.get('explanation') ?? '').trim(),
        sourceCitation: String(fd.get('sourceCitation') ?? '').trim(),
        publishState: (fd.get('publishState') as QuestionBankItem['publishState']) ?? 'published',
        shuffleOptions: fd.get('shuffleOptions') === 'on',
        updatedAt: new Date().toISOString(),
      };
      try {
        await unifiedDataService.adminSaveQuestion(updated);
        this.editingQuestion = updated;
        await this.loadAllAdminData();
        this.showToast('Đã lưu câu hỏi vào ngân hàng câu hỏi.');
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Lỗi lưu câu hỏi.', 'err');
      }
    });

    // 08. NPCs CMS (with live PhysicsWorld coordinate validation!)
    this.root.querySelector('#adm-new-npc-btn')?.addEventListener('click', () => {
      this.editingNpc = {
        npcId: `npc_custom_${Date.now().toString(36)}`,
        name: 'Hướng dẫn viên mới',
        role: 'Hướng dẫn viên Di sản',
        portraitKey: 'portrait_co_lan_huong',
        locationId: 'bld_ngo_mon',
        spawnX: 2560,
        spawnY: 4030,
        greetingTemplate: 'Chào {playerName}! Rất vui được đồng hành cùng bạn tại Hoàng cung Huế.',
        assignedQuestIds: [],
        active: true,
        routeName: 'Quảng trường Ngọ Môn',
        updatedAt: new Date().toISOString(),
      };
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-edit-npc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = this.npcs.find((item) => item.npcId === btn.dataset.editNpc);
        if (n) {
          this.editingNpc = structuredClone(n);
          this.render();
        }
      });
    });
    const liveCheckNpcCoords = () => {
      const xEl = this.root.querySelector<HTMLInputElement>('#adm-npc-x');
      const yEl = this.root.querySelector<HTMLInputElement>('#adm-npc-y');
      const box = this.root.querySelector<HTMLElement>('#adm-npc-coord-status');
      if (!xEl || !yEl || !box) return;
      const check = validateNpcWalkablePosition(Number(xEl.value), Number(yEl.value));
      box.className = `adm-coord-check ${check.valid ? 'is-valid' : 'is-invalid'}`;
      box.textContent = check.valid
        ? 'Tọa độ hợp lệ: nằm trên vùng đi bộ thông thoáng, không đè tường thành, mặt hồ, công trình hay Cửa Vua.'
        : check.reason ?? 'Tọa độ không hợp lệ.';
    };
    this.root.querySelector('#adm-npc-x')?.addEventListener('input', liveCheckNpcCoords);
    this.root.querySelector('#adm-npc-y')?.addEventListener('input', liveCheckNpcCoords);
    this.root.querySelector<HTMLFormElement>('#adm-npc-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.editingNpc) return;
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const updated: NpcCmsRecord = {
        ...this.editingNpc,
        name: String(fd.get('name') ?? '').trim(),
        role: String(fd.get('role') ?? '').trim(),
        spawnX: Number(fd.get('spawnX') ?? 2400),
        spawnY: Number(fd.get('spawnY') ?? 4030),
        locationId: String(fd.get('locationId') ?? '').trim(),
        greetingTemplate: String(fd.get('greetingTemplate') ?? '').trim(),
        routeName: String(fd.get('routeName') ?? '').trim(),
        active: fd.get('active') === 'on',
        updatedAt: new Date().toISOString(),
      };
      try {
        await unifiedDataService.adminSaveNpc(updated);
        this.editingNpc = updated;
        await this.loadAllAdminData();
        this.showToast(`Đã lưu cấu hình NPC "${updated.name}".`);
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Tọa độ hoặc dữ liệu NPC không hợp lệ.', 'err');
      }
    });

    // 09. Reports
    this.root.querySelector<HTMLSelectElement>('#adm-report-status')?.addEventListener('change', (e) => {
      this.reportStatusFilter = (e.target as HTMLSelectElement).value as 'all' | 'active' | 'disabled';
      this.render();
    });
    this.root.querySelector<HTMLInputElement>('#adm-report-loc')?.addEventListener('input', (e) => {
      this.reportLocationFilter = (e.target as HTMLInputElement).value;
      this.render();
    });
    this.root.querySelector('#adm-dl-players-report')?.addEventListener('click', () => {
      const filtered = this.players.filter((p) => {
        if (this.reportStatusFilter !== 'all' && p.status !== this.reportStatusFilter) return false;
        if (
          this.reportLocationFilter &&
          !p.currentLocation.toLowerCase().includes(this.reportLocationFilter.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
      triggerCsvDownload(
        `bao-cao-nguoi-choi-mien-ky-uc-${new Date().toISOString().slice(0, 10)}.csv`,
        buildPlayersCsv(filtered)
      );
      this.showToast('Đã tải xuống báo cáo người chơi (CSV UTF-8 BOM).');
    });
    this.root.querySelector('#adm-dl-results-report')?.addEventListener('click', () => {
      triggerCsvDownload(
        `bao-cao-hoc-tap-mien-ky-uc-${new Date().toISOString().slice(0, 10)}.csv`,
        buildLearningResultsCsv(this.results)
      );
      this.showToast('Đã tải xuống báo cáo kết quả học tập (CSV UTF-8 BOM).');
    });

    // 10. System settings
    this.root.querySelector<HTMLFormElement>('#adm-settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget as HTMLFormElement);
      const next: GlobalSystemSettings = {
        settingId: 'global',
        defaultGraphicsQuality: fd.get('defaultGraphicsQuality') === 'optimized' ? 'optimized' : 'high',
        defaultAudioVolume: Number(fd.get('defaultAudioVolume') ?? 0.75),
        defaultReducedMotion: fd.get('defaultReducedMotion') === 'on',
        allowGuestOfflinePlay: fd.get('allowGuestOfflinePlay') === 'on',
        maintenanceNotice: String(fd.get('maintenanceNotice') ?? '').trim(),
        updatedBy: this.user?.email ?? '',
        updatedAt: new Date().toISOString(),
      };
      try {
        await unifiedDataService.adminSaveSystemSettings(next);
        this.settings = next;
        await this.loadAllAdminData();
        this.showToast('Đã lưu cài đặt hệ thống.');
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Lỗi lưu cấu hình hệ thống.', 'err');
      }
    });
  }

  private injectStyles(): void {
    if (document.getElementById('mk-admin-styles')) return;
    const style = document.createElement('style');
    style.id = 'mk-admin-styles';
    style.textContent = `
      :root {
        --adm-ivory: #FFF4DE;
        --adm-paper: #FBF6EC;
        --adm-jade: #315B4D;
        --adm-jade-deep: #1E3B31;
        --adm-moss: #677E63;
        --adm-gold: #E4C18C;
        --adm-ink: #1C2E27;
        --adm-muted: #586B62;
        --adm-border: #DFD2B8;
      }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif; color: var(--adm-ink); background: #F5EFE2; }

      .adm-login-shell {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px 20px;
        background: radial-gradient(circle at 20% 15%, rgba(228,193,140,0.34), transparent 55%),
                    linear-gradient(135deg, #1A352C 0%, #2B5043 52%, #193129 100%);
      }
      .adm-login-card {
        width: 100%;
        max-width: 480px;
        background: var(--adm-paper);
        border: 2px solid var(--adm-gold);
        border-radius: 18px;
        padding: 38px 36px;
        box-shadow: 0 28px 64px rgba(10, 24, 19, 0.36);
      }
      .adm-brand-kicker {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: var(--adm-jade);
        margin-bottom: 8px;
      }
      .adm-login-title {
        font-family: "Lora", Georgia, serif;
        font-size: 32px;
        margin: 0 0 10px;
        color: var(--adm-jade-deep);
      }
      .adm-login-sub {
        font-size: 14px;
        line-height: 1.6;
        color: var(--adm-muted);
        margin: 0 0 22px;
      }
      .adm-alert-err {
        background: #FDECEB;
        border: 1px solid #D97A73;
        color: #82251E;
        border-radius: 10px;
        padding: 12px 14px;
        font-size: 13.5px;
        line-height: 1.5;
        margin-bottom: 18px;
      }
      .adm-login-security-note {
        margin-top: 18px;
        font-size: 12.5px;
        line-height: 1.55;
        color: var(--adm-muted);
        background: var(--adm-ivory);
        border: 1px solid var(--adm-border);
        border-radius: 10px;
        padding: 11px 13px;
      }
      .adm-login-footer { margin-top: 22px; text-align: center; }
      .adm-link-back { color: var(--adm-jade); font-weight: 600; font-size: 13.5px; text-decoration: none; }
      .adm-link-back:hover { text-decoration: underline; }

      .adm-layout { display: grid; grid-template-columns: 264px 1fr; min-height: 100vh; }
      .adm-sidebar {
        background: var(--adm-jade-deep);
        color: var(--adm-ivory);
        display: flex;
        flex-direction: column;
        border-right: 2px solid var(--adm-gold);
        position: sticky;
        top: 0;
        height: 100vh;
      }
      .adm-sidebar-brand { padding: 24px 20px 18px; border-bottom: 1px solid rgba(228,193,140,0.28); }
      .adm-sidebar-kicker { font-size: 10.5px; letter-spacing: 0.14em; color: var(--adm-gold); font-weight: 700; }
      .adm-sidebar-title { font-family: "Lora", Georgia, serif; font-size: 24px; font-weight: 700; margin-top: 4px; color: #FFF8EA; }
      .adm-sidebar-sub { font-size: 12px; color: #BFD2C8; margin-top: 2px; }
      .adm-nav { flex: 1; overflow-y: auto; padding: 12px 10px; display: flex; flex-direction: column; gap: 4px; }
      .adm-nav-item {
        display: flex; align-items: center; gap: 10px;
        width: 100%; border: 1px solid transparent; background: transparent;
        color: #E2ECE6; padding: 10px 12px; border-radius: 10px;
        font-size: 13.5px; font-weight: 500; cursor: pointer; text-align: left;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .adm-nav-item:hover { background: rgba(255,244,222,0.09); }
      .adm-nav-item.is-active { background: var(--adm-jade); border-color: var(--adm-gold); color: #FFF7E8; font-weight: 700; }
      .adm-nav-code { font-size: 11px; color: var(--adm-gold); font-weight: 700; width: 20px; }
      .adm-sidebar-footer { padding: 14px 16px 18px; border-top: 1px solid rgba(228,193,140,0.24); }
      .adm-admin-profile { margin-bottom: 10px; }
      .adm-admin-name { font-size: 13px; font-weight: 700; color: #FFF4DE; }
      .adm-admin-email { font-size: 11.5px; color: #BDD1C7; word-break: break-all; }

      .adm-main { padding: 24px 32px 48px; max-width: 1440px; width: 100%; }
      .adm-topbar {
        display: flex; align-items: center; justify-content: space-between; gap: 16px;
        padding-bottom: 18px; margin-bottom: 22px; border-bottom: 1.5px solid var(--adm-border);
      }
      .adm-topbar-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.12em; color: var(--adm-moss); }
      .adm-topbar-title { font-family: "Lora", Georgia, serif; font-size: 28px; margin: 4px 0 0; color: var(--adm-jade-deep); }
      .adm-topbar-actions { display: flex; gap: 10px; align-items: center; }

      .adm-btn-primary {
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
        background: var(--adm-jade); color: var(--adm-ivory); border: 1.5px solid var(--adm-gold);
        border-radius: 10px; padding: 10px 16px; font-size: 13.5px; font-weight: 700; cursor: pointer;
      }
      .adm-btn-primary:hover:not(:disabled) { background: #264B3F; }
      .adm-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
      .adm-btn-full { width: 100%; padding: 13px 18px; font-size: 14.5px; }
      .adm-btn-secondary {
        background: var(--adm-paper); color: var(--adm-jade-deep); border: 1.5px solid var(--adm-border);
        border-radius: 10px; padding: 9px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
      }
      .adm-btn-ghost {
        color: var(--adm-jade); text-decoration: none; font-size: 13px; font-weight: 700;
        padding: 9px 14px; border-radius: 10px; border: 1.5px solid var(--adm-jade);
      }
      .adm-btn-outline-light {
        width: 100%; background: transparent; color: var(--adm-ivory); border: 1px solid rgba(228,193,140,0.65);
        border-radius: 9px; padding: 8px 12px; font-size: 13px; font-weight: 600; cursor: pointer;
      }
      .adm-btn-outline-light:hover { background: rgba(255,244,222,0.12); }
      .adm-btn-sm {
        background: #F4EBDA; color: var(--adm-jade-deep); border: 1px solid var(--adm-border);
        border-radius: 7px; padding: 5px 10px; font-size: 12px; font-weight: 600; cursor: pointer;
      }
      .adm-btn-danger { background: #FCECEB; color: #8F251E; border-color: #E2A9A4; }
      .adm-btn-danger-solid {
        background: #9B2C24; color: #FFF8F0; border: 1px solid #7A1F18;
        border-radius: 10px; padding: 9px 15px; font-size: 13px; font-weight: 700; cursor: pointer;
      }

      .adm-toast { padding: 12px 16px; border-radius: 10px; margin-bottom: 18px; font-size: 13.5px; font-weight: 600; }
      .adm-toast.is-ok { background: #E4F2EA; border: 1px solid #76AA8D; color: #1E4D38; }
      .adm-toast.is-err { background: #FDECEB; border: 1px solid #D97A73; color: #82251E; }

      .adm-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 22px; }
      .adm-kpi-card {
        background: var(--adm-paper); border: 1.5px solid var(--adm-border); border-radius: 14px; padding: 18px 20px;
      }
      .adm-kpi-label { font-size: 12.5px; font-weight: 600; color: var(--adm-muted); }
      .adm-kpi-value { font-family: "Lora", Georgia, serif; font-size: 32px; font-weight: 700; color: var(--adm-jade-deep); margin: 6px 0 4px; }
      .adm-kpi-meta { font-size: 12px; color: var(--adm-moss); }

      .adm-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-bottom: 22px; }
      .adm-chart-card {
        background: var(--adm-paper); border: 1.5px solid var(--adm-border); border-radius: 14px; padding: 18px 20px;
      }
      .adm-chart-title { font-weight: 700; font-size: 14.5px; color: var(--adm-jade-deep); margin-bottom: 12px; }
      .adm-svg-chart { width: 100%; height: auto; display: block; }
      .adm-chart-empty {
        min-height: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; color: var(--adm-muted); font-size: 13px; padding: 14px;
      }
      .adm-chart-empty-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--adm-gold); margin-bottom: 8px; }
      .adm-hbar-list { display: flex; flex-direction: column; gap: 11px; }
      .adm-hbar-meta { display: flex; justify-content: space-between; font-size: 12.5px; margin-bottom: 4px; }
      .adm-hbar-track { height: 9px; background: #ECE3D0; border-radius: 99px; overflow: hidden; }
      .adm-hbar-fill { height: 100%; background: var(--adm-jade); border-radius: 99px; }
      .adm-hbar-fill.adm-hbar-moss { background: var(--adm-moss); }

      .adm-panel {
        background: var(--adm-paper); border: 1.5px solid var(--adm-border); border-radius: 14px; padding: 20px 22px; margin-bottom: 18px;
      }
      .adm-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
      .adm-panel-head h2, .adm-panel h2 { font-family: "Lora", Georgia, serif; font-size: 20px; margin: 0; color: var(--adm-jade-deep); }
      .adm-panel-note { font-size: 12.5px; color: var(--adm-muted); margin: 4px 0 0; }
      .adm-empty-text { color: var(--adm-muted); font-size: 13.5px; padding: 16px 0; }

      .adm-toolbar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 16px; }
      .adm-input, .adm-select, .adm-textarea {
        font-family: inherit; font-size: 13.5px; color: var(--adm-ink); background: #FFFFFF;
        border: 1.5px solid var(--adm-border); border-radius: 9px; padding: 9px 12px;
      }
      .adm-input:focus, .adm-select:focus, .adm-textarea:focus { outline: none; border-color: var(--adm-jade); }
      .adm-textarea { width: 100%; resize: vertical; }

      .adm-table-wrap { overflow-x: auto; }
      .adm-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
      .adm-table th { text-align: left; padding: 10px 12px; background: var(--adm-ivory); border-bottom: 1.5px solid var(--adm-border); font-size: 12px; color: var(--adm-jade-deep); }
      .adm-table td { padding: 11px 12px; border-bottom: 1px solid #EDE4D2; vertical-align: middle; }
      .adm-cell-strong { font-weight: 700; color: var(--adm-jade-deep); }
      .adm-cell-sub { font-size: 11.5px; color: var(--adm-muted); }
      .adm-actions-cell { display: flex; gap: 6px; flex-wrap: wrap; }
      .adm-status-tag { display: inline-block; padding: 3px 9px; border-radius: 6px; font-size: 11.5px; font-weight: 700; }
      .adm-status-tag.is-ok { background: #E0F1E7; color: #20523C; }
      .adm-status-tag.is-warn { background: #F9EAD2; color: #7C5116; }

      .adm-cms-split { display: grid; grid-template-columns: 360px 1fr; gap: 18px; align-items: start; }
      .adm-list-stack { display: flex; flex-direction: column; gap: 8px; max-height: 620px; overflow-y: auto; }
      .adm-list-item {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; text-align: left;
        background: #FFFDF8; border: 1.5px solid var(--adm-border); border-radius: 10px; padding: 11px 12px; cursor: pointer;
      }
      .adm-list-item.is-selected { border-color: var(--adm-jade); background: var(--adm-ivory); }

      .adm-form { display: flex; flex-direction: column; gap: 14px; }
      .adm-form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
      .adm-field { display: flex; flex-direction: column; gap: 5px; }
      .adm-field label { font-size: 12.5px; font-weight: 700; color: var(--adm-jade-deep); }
      .adm-checkbox { display: flex; align-items: center; gap: 8px; font-size: 13.5px; cursor: pointer; }
      .adm-coord-check { padding: 10px 12px; border-radius: 9px; font-size: 12.5px; font-weight: 600; }
      .adm-coord-check.is-valid { background: #E3F3EA; border: 1px solid #6FA586; color: #1E4E37; }
      .adm-coord-check.is-invalid { background: #FDECEB; border: 1px solid #D97A73; color: #82251E; }

      .adm-progress-grid { display: grid; grid-template-columns: 1.1fr 1fr; gap: 22px; align-items: start; }
      .adm-palace-svg { width: 100%; height: auto; display: block; border-radius: 12px; }
      .adm-legend { display: flex; gap: 16px; font-size: 12px; color: var(--adm-muted); margin-top: 8px; }
      .adm-dot-visited, .adm-dot-unvisited { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; }
      .adm-dot-visited { background: var(--adm-jade); }
      .adm-dot-unvisited { background: #E6DAC2; border: 1px solid #B7A88D; }
      .adm-stat-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0 18px; }
      .adm-stat-strip > div { background: var(--adm-ivory); border: 1px solid var(--adm-border); border-radius: 10px; padding: 10px; text-align: center; }
      .adm-stat-strip strong { display: block; font-size: 20px; color: var(--adm-jade-deep); }
      .adm-stat-strip span { font-size: 11.5px; color: var(--adm-muted); }
      .adm-tag-list { list-style: none; padding: 0; margin: 6px 0 14px; display: flex; flex-wrap: wrap; gap: 7px; }
      .adm-tag-list li { background: #EFE7D6; color: var(--adm-jade-deep); padding: 5px 10px; border-radius: 7px; font-size: 12.5px; font-weight: 600; }

      .adm-report-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .adm-report-card { background: var(--adm-ivory); border: 1.5px solid var(--adm-border); border-radius: 12px; padding: 18px; }
      .adm-report-card h3 { margin: 0 0 8px; font-family: "Lora", Georgia, serif; color: var(--adm-jade-deep); }
      .adm-report-card p { font-size: 13.5px; color: var(--adm-muted); line-height: 1.55; margin: 0 0 14px; }

      .adm-modal-backdrop {
        position: fixed; inset: 0; background: rgba(15, 29, 24, 0.62); display: flex;
        align-items: center; justify-content: center; padding: 20px; z-index: 9999;
      }
      .adm-modal {
        width: 100%; max-width: 720px; background: var(--adm-paper); border: 2px solid var(--adm-gold);
        border-radius: 16px; padding: 24px 26px; box-shadow: 0 24px 54px rgba(0,0,0,0.35);
      }
      .adm-modal-sm { max-width: 440px; }
      .adm-modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
      .adm-detail-top { display: flex; gap: 18px; align-items: center; margin-bottom: 18px; }
      .adm-detail-avatar { width: 108px; height: 108px; border-radius: 14px; border: 2px solid var(--adm-gold); object-fit: cover; }
      .adm-detail-meta { flex: 1; }
      .adm-inline-row { display: flex; gap: 8px; }
      .adm-detail-stats { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; font-size: 13px; color: var(--adm-muted); }
      .adm-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 14px 0; border-top: 1px solid var(--adm-border); border-bottom: 1px solid var(--adm-border); }
      .adm-kv-list { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
      .adm-modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
      .adm-confirm-copy { font-size: 14px; line-height: 1.6; color: var(--adm-ink); }

      @media (max-width: 1024px) {
        .adm-layout { grid-template-columns: 1fr; }
        .adm-sidebar { position: static; height: auto; }
        .adm-kpi-grid { grid-template-columns: repeat(2, 1fr); }
        .adm-chart-grid, .adm-cms-split, .adm-progress-grid, .adm-report-cards { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }
}

export function mountAdminApp(): void {
  const container = document.getElementById('app') ?? document.body;
  container.innerHTML = '';
  new AdminConsoleApp(container);
}
