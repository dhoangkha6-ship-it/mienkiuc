import type { PlayMode } from '../../config/qualityPresets';
import {
  ACCESSORY_OPTIONS,
  BACKPACK_OPTIONS,
  getDefaultAvatarConfig,
  getHairStylesForGender,
  getOutfitsForGender,
  HAIR_COLORS,
  normalizeAvatarConfig,
  SKIN_TONES,
  validateDisplayName,
  type AvatarConfiguration,
  type CharacterGender,
  type CustomizationOption,
} from '../../systems/CharacterCustomization';
import type { PlayerProfileRecord } from '../../systems/SaveSystem';
import type { FacingDirection, OneShotActionState } from '../animation/CharacterAnimator';
import {
  drawHandPaintedCharacter,
  renderCharacterPortraitDataUrl,
} from '../animation/CustomCharacterSpriteFactory';

type CustomCategory = 'hairStyle' | 'hairColor' | 'outfit' | 'backpack' | 'accessory' | 'skinTone';

export interface CharacterCreationOptions {
  existingProfiles: PlayerProfileRecord[];
  editingProfile?: PlayerProfileRecord | null;
  initialPlayMode: PlayMode;
  onContinueProfile: (profile: PlayerProfileRecord, playMode: PlayMode) => void;
  onConfirmNewOrEdited: (payload: {
    editingPlayerId?: string;
    displayName: string;
    avatarConfiguration: AvatarConfiguration;
    playMode: PlayMode;
  }) => void;
  onBackToMenu: () => void;
}

const CATEGORIES: Array<{ id: CustomCategory; label: string }> = [
  { id: 'hairStyle', label: 'Kiểu tóc' },
  { id: 'hairColor', label: 'Màu tóc' },
  { id: 'outfit', label: 'Trang phục' },
  { id: 'backpack', label: 'Ba lô' },
  { id: 'accessory', label: 'Phụ kiện' },
  { id: 'skinTone', label: 'Màu da' },
];

const DIRECTIONS: Array<{ dir: FacingDirection; label: string }> = [
  { dir: 'down', label: 'Trước' },
  { dir: 'left', label: 'Trái' },
  { dir: 'up', label: 'Sau' },
  { dir: 'right', label: 'Phải' },
];

export class CharacterCreationOverlay {
  private root: HTMLDivElement | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;
  private rafId: number | null = null;
  private destroyed = false;

  private opts: CharacterCreationOptions;
  private viewMode: 'profiles' | 'creator';
  private editingPlayerId?: string;

  private displayName = '';
  private avatarConfig: AvatarConfiguration;
  private activeCategory: CustomCategory = 'hairStyle';
  private previewDirection: FacingDirection = 'down';
  private previewAction: 'idle' | 'walk' | OneShotActionState = 'idle';
  private playMode: PlayMode;
  private validationError = '';
  private clockSec = 0;
  private lastTs = 0;

  constructor(opts: CharacterCreationOptions) {
    this.opts = opts;
    this.playMode = opts.initialPlayMode;

    if (opts.editingProfile) {
      this.viewMode = 'creator';
      this.editingPlayerId = opts.editingProfile.playerId;
      this.displayName = opts.editingProfile.displayName;
      this.avatarConfig = normalizeAvatarConfig(opts.editingProfile.avatarConfiguration);
    } else if (opts.existingProfiles.length > 0) {
      this.viewMode = 'profiles';
      this.avatarConfig = getDefaultAvatarConfig('female');
    } else {
      this.viewMode = 'creator';
      this.avatarConfig = getDefaultAvatarConfig('male');
    }

    this.mount();
  }

  private mount(): void {
    this.ensureStyles();
    const root = document.createElement('div');
    root.id = 'mk-character-creation-overlay';
    root.className = 'mk-cc-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Thiết lập nhân vật MIỀN KÝ ỨC');

    document.body.appendChild(root);
    this.root = root;
    this.render();
    this.startPreviewLoop();
  }

  private render(): void {
    if (!this.root || this.destroyed) return;
    if (this.viewMode === 'profiles') {
      this.renderProfileSelector();
    } else {
      this.renderCreatorWorkspace();
    }
    this.exposeTestState();
  }

  private renderProfileSelector(): void {
    if (!this.root) return;
    const profiles = this.opts.existingProfiles;

    const cardsHtml = profiles
      .map((p) => {
        const cfg = normalizeAvatarConfig(p.avatarConfiguration);
        const portrait = renderCharacterPortraitDataUrl(cfg);
        const genderLabel = cfg.gender === 'female' ? 'Học sinh nữ' : 'Học sinh nam';
        const completed = Object.values(p.quests ?? {}).filter((q) => q.status === 'completed').length;
        const lastDate = p.lastPlayedAt ? new Date(p.lastPlayedAt).toLocaleDateString('vi-VN') : 'Hôm nay';
        return `
          <article class="mk-cc-profile-card" data-player-id="${p.playerId}">
            <div class="mk-cc-profile-head">
              <img class="mk-cc-profile-avatar" src="${portrait}" alt="Chân dung ${this.escapeHtml(p.displayName)}" />
              <div class="mk-cc-profile-meta">
                <h3>${this.escapeHtml(p.displayName)}</h3>
                <p class="mk-cc-profile-sub">${genderLabel} · ${this.escapeHtml(p.currentLocation || 'Hoàng thành Huế')}</p>
                <p class="mk-cc-profile-stats">Hoàn thành ${completed} nhiệm vụ · Lần chơi gần nhất ${lastDate}</p>
              </div>
            </div>
            <div class="mk-cc-profile-actions">
              <button type="button" class="mk-cc-btn-primary" data-action="continue" data-player-id="${p.playerId}">
                Tiếp tục hành trình
              </button>
              <button type="button" class="mk-cc-btn-secondary" data-action="edit" data-player-id="${p.playerId}">
                Chỉnh sửa nhân vật
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <div class="mk-cc-backdrop-art" aria-hidden="true"></div>
      <div class="mk-cc-shell mk-cc-shell-profiles">
        <header class="mk-cc-header">
          <div>
            <p class="mk-cc-kicker">Hồ sơ nhà thám hiểm · MIỀN KÝ ỨC</p>
            <h1 class="mk-cc-title">Chọn nhân vật tiếp tục hành trình</h1>
          </div>
          <button type="button" class="mk-cc-btn-ghost" data-action="new-character">
            + Tạo nhân vật mới
          </button>
        </header>

        <section class="mk-cc-profile-grid" aria-label="Danh sách hồ sơ nhân vật">
          ${cardsHtml}
        </section>

        <footer class="mk-cc-footer">
          <button type="button" class="mk-cc-btn-ghost" data-action="back">Quay lại</button>
          <button type="button" class="mk-cc-btn-primary" data-action="new-character">Tạo nhân vật mới</button>
        </footer>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const pid = btn.dataset.playerId;
        if (action === 'back') {
          this.opts.onBackToMenu();
        } else if (action === 'new-character') {
          this.editingPlayerId = undefined;
          this.displayName = '';
          this.validationError = '';
          this.avatarConfig = getDefaultAvatarConfig('male');
          this.viewMode = 'creator';
          this.render();
        } else if (action === 'continue' && pid) {
          const found = profiles.find((p) => p.playerId === pid);
          if (found) this.opts.onContinueProfile(found, this.playMode);
        } else if (action === 'edit' && pid) {
          const found = profiles.find((p) => p.playerId === pid);
          if (found) {
            this.editingPlayerId = found.playerId;
            this.displayName = found.displayName;
            this.avatarConfig = normalizeAvatarConfig(found.avatarConfiguration);
            this.validationError = '';
            this.viewMode = 'creator';
            this.render();
          }
        }
      });
    });
  }

  private renderCreatorWorkspace(): void {
    if (!this.root) return;
    const isEditing = Boolean(this.editingPlayerId);
    const activeOptions = this.getOptionsForCategory(this.activeCategory);
    const activeValue = this.avatarConfig[this.activeCategory];

    const categoryButtons = CATEGORIES.map(
      (cat) => `
        <button
          type="button"
          class="mk-cc-cat-btn ${cat.id === this.activeCategory ? 'is-active' : ''}"
          data-category="${cat.id}"
        >
          <span>${cat.label}</span>
          <span class="mk-cc-cat-val">${this.escapeHtml(this.getOptionLabel(cat.id, this.avatarConfig[cat.id]))}</span>
        </button>
      `
    ).join('');

    const optionCards = activeOptions
      .map(
        (opt) => `
          <button
            type="button"
            class="mk-cc-opt-card ${opt.id === activeValue ? 'is-selected' : ''}"
            data-opt-id="${opt.id}"
            aria-pressed="${opt.id === activeValue}"
          >
            <span class="mk-cc-swatch" style="background:${opt.swatch ?? '#315b4d'};${opt.accent ? `box-shadow:inset -12px 0 0 ${opt.accent}` : ''}"></span>
            <span class="mk-cc-opt-text">
              <strong>${this.escapeHtml(opt.label)}</strong>
              <small>${this.escapeHtml(opt.desc)}</small>
            </span>
          </button>
        `
      )
      .join('');

    const dirButtons = DIRECTIONS.map(
      (d) => `
        <button
          type="button"
          class="mk-cc-dir-btn ${this.previewDirection === d.dir ? 'is-active' : ''}"
          data-dir="${d.dir}"
        >${d.label}</button>
      `
    ).join('');

    this.root.innerHTML = `
      <div class="mk-cc-backdrop-art" aria-hidden="true"></div>
      <div class="mk-cc-shell">
        <header class="mk-cc-header">
          <div>
            <p class="mk-cc-kicker">MIỀN KÝ ỨC · ${isEditing ? 'Cập nhật nhân vật (giữ nguyên tiến trình)' : 'Khởi tạo nhà thám hiểm di sản'}</p>
            <h1 class="mk-cc-title">${isEditing ? 'Chỉnh sửa nhân vật của em' : 'Thiết lập nhân vật khám phá'}</h1>
          </div>
          ${
            this.opts.existingProfiles.length > 0 && !this.opts.editingProfile
              ? `<button type="button" class="mk-cc-btn-ghost" data-action="show-profiles">Chọn hồ sơ đã lưu (${this.opts.existingProfiles.length})</button>`
              : ''
          }
        </header>

        <main class="mk-cc-grid">
          <!-- CỘT TRÁI: Tên, Giới tính, Danh mục tùy chỉnh -->
          <section class="mk-cc-panel mk-cc-left" aria-label="Thông tin nhân vật">
            <div class="mk-cc-field">
              <label for="mk-player-name-input" class="mk-cc-label">Nhập tên nhân vật của em</label>
              <input
                id="mk-player-name-input"
                type="text"
                class="mk-cc-input ${this.validationError ? 'is-error' : ''}"
                maxlength="30"
                autocomplete="off"
                placeholder="Ví dụ: Nguyễn Minh Anh..."
                value="${this.escapeHtml(this.displayName)}"
              />
              <div class="mk-cc-field-meta">
                <span id="mk-name-error" class="mk-cc-error" role="alert">${this.escapeHtml(this.validationError)}</span>
                <span id="mk-name-count" class="mk-cc-count">${this.displayName.trim().length}/30</span>
              </div>
            </div>

            <div class="mk-cc-field">
              <span class="mk-cc-label">Chọn nhân vật</span>
              <div class="mk-cc-gender-row" role="radiogroup" aria-label="Giới tính nhân vật">
                <button
                  type="button"
                  class="mk-cc-gender-btn ${this.avatarConfig.gender === 'male' ? 'is-active' : ''}"
                  data-gender="male"
                  aria-pressed="${this.avatarConfig.gender === 'male'}"
                >
                  <strong>Nhân vật Nam</strong>
                  <small>Học sinh nam Việt Nam</small>
                </button>
                <button
                  type="button"
                  class="mk-cc-gender-btn ${this.avatarConfig.gender === 'female' ? 'is-active' : ''}"
                  data-gender="female"
                  aria-pressed="${this.avatarConfig.gender === 'female'}"
                >
                  <strong>Nhân vật Nữ</strong>
                  <small>Học sinh nữ Việt Nam</small>
                </button>
              </div>
            </div>

            <div class="mk-cc-field">
              <span class="mk-cc-label">Danh mục tùy chỉnh</span>
              <div class="mk-cc-cat-list">${categoryButtons}</div>
            </div>

            <div class="mk-cc-mode-row">
              <span class="mk-cc-label">Chế độ trải nghiệm</span>
              <div class="mk-cc-mode-toggle">
                <button type="button" class="mk-cc-mini-btn ${this.playMode === 'guided' ? 'is-active' : ''}" data-play-mode="guided">Có hướng dẫn</button>
                <button type="button" class="mk-cc-mini-btn ${this.playMode === 'free' ? 'is-active' : ''}" data-play-mode="free">Khám phá tự do</button>
              </div>
            </div>
          </section>

          <!-- TRUNG TÂM: Nhân vật 2D toàn thân cỡ lớn có animation sống động -->
          <section class="mk-cc-stage" aria-label="Xem trước nhân vật">
            <div class="mk-cc-stage-frame">
              <div class="mk-cc-stage-glow" aria-hidden="true"></div>
              <canvas id="mk-cc-preview-canvas" width="420" height="540" aria-label="Hình ảnh nhân vật xem trước"></canvas>
              <div class="mk-cc-stage-nameplate" id="mk-stage-nameplate">
                ${this.escapeHtml(this.displayName.trim() || 'Nhà thám hiểm Hoàng cung Huế')}
              </div>
            </div>

            <div class="mk-cc-stage-controls">
              <div class="mk-cc-dir-group" aria-label="Xoay hướng nhân vật">
                ${dirButtons}
              </div>
              <div class="mk-cc-pose-group" aria-label="Thử hoạt ảnh">
                <button type="button" class="mk-cc-mini-btn ${this.previewAction === 'idle' ? 'is-active' : ''}" data-pose="idle">Đứng yên</button>
                <button type="button" class="mk-cc-mini-btn ${this.previewAction === 'walk' ? 'is-active' : ''}" data-pose="walk">Bước đi</button>
                <button type="button" class="mk-cc-mini-btn ${this.previewAction === 'photograph' ? 'is-active' : ''}" data-pose="photograph">Chụp ảnh</button>
              </div>
            </div>
          </section>

          <!-- CỘT PHẢI: Tùy chọn chi tiết (Tóc, Màu tóc, Trang phục, Ba lô, Phụ kiện, Màu da) -->
          <section class="mk-cc-panel mk-cc-right" aria-label="Tùy chọn ngoại hình">
            <div class="mk-cc-right-head">
              <h2>${CATEGORIES.find((c) => c.id === this.activeCategory)?.label ?? 'Tùy chỉnh'}</h2>
              <p>Mọi thay đổi được áp dụng trực tiếp vào nhân vật trong Hoàng cung Huế.</p>
            </div>
            <div class="mk-cc-opt-grid">${optionCards}</div>
          </section>
        </main>

        <footer class="mk-cc-footer">
          <button type="button" class="mk-cc-btn-ghost" data-action="back">Quay lại</button>
          <button type="button" id="mk-confirm-character-btn" class="mk-cc-btn-primary" data-action="confirm">
            ${isEditing ? 'Lưu thay đổi nhân vật' : 'Xác nhận nhân vật'}
          </button>
        </footer>
      </div>
    `;

    this.previewCanvas = this.root.querySelector<HTMLCanvasElement>('#mk-cc-preview-canvas');
    this.bindCreatorEvents();
    this.drawPreviewFrame();
  }

  private bindCreatorEvents(): void {
    if (!this.root) return;

    const nameInput = this.root.querySelector<HTMLInputElement>('#mk-player-name-input');
    const nameErrorEl = this.root.querySelector<HTMLSpanElement>('#mk-name-error');
    const nameCountEl = this.root.querySelector<HTMLSpanElement>('#mk-name-count');
    const nameplateEl = this.root.querySelector<HTMLDivElement>('#mk-stage-nameplate');

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        this.displayName = nameInput.value;
        const cleanLen = this.displayName.replace(/\s+/g, ' ').trim().length;
        if (nameCountEl) nameCountEl.textContent = `${cleanLen}/30`;
        if (nameplateEl) {
          nameplateEl.textContent = this.displayName.trim() || 'Nhà thám hiểm Hoàng cung Huế';
        }
        if (this.validationError) {
          const check = validateDisplayName(this.displayName);
          this.validationError = check.valid ? '' : check.error ?? '';
          if (nameErrorEl) nameErrorEl.textContent = this.validationError;
          nameInput.classList.toggle('is-error', !check.valid);
        }
        this.exposeTestState();
      });

      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.handleConfirm();
        }
      });
    }

    this.root.querySelectorAll<HTMLButtonElement>('button[data-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.gender as CharacterGender;
        if (g === this.avatarConfig.gender) return;
        const def = getDefaultAvatarConfig(g);
        this.avatarConfig = {
          ...this.avatarConfig,
          gender: g,
          hairStyle: def.hairStyle,
          outfit: def.outfit,
        };
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.category as CustomCategory;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-opt-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.optId;
        if (!val) return;
        this.avatarConfig = normalizeAvatarConfig({
          ...this.avatarConfig,
          [this.activeCategory]: val,
        });
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.previewDirection = btn.dataset.dir as FacingDirection;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-pose]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.previewAction = btn.dataset.pose as 'idle' | 'walk' | OneShotActionState;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-play-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playMode = btn.dataset.playMode as PlayMode;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'back') {
          this.opts.onBackToMenu();
        } else if (action === 'show-profiles') {
          this.viewMode = 'profiles';
          this.render();
        } else if (action === 'confirm') {
          this.handleConfirm();
        }
      });
    });
  }

  private handleConfirm(): void {
    const check = validateDisplayName(this.displayName);
    if (!check.valid) {
      this.validationError = check.error ?? 'Tên nhân vật không hợp lệ.';
      const errEl = this.root?.querySelector<HTMLSpanElement>('#mk-name-error');
      const inputEl = this.root?.querySelector<HTMLInputElement>('#mk-player-name-input');
      if (errEl) errEl.textContent = this.validationError;
      if (inputEl) {
        inputEl.classList.add('is-error');
        inputEl.focus();
      }
      this.exposeTestState();
      return;
    }

    this.validationError = '';
    this.opts.onConfirmNewOrEdited({
      editingPlayerId: this.editingPlayerId,
      displayName: check.sanitized,
      avatarConfiguration: normalizeAvatarConfig(this.avatarConfig),
      playMode: this.playMode,
    });
  }

  private getOptionsForCategory(cat: CustomCategory): CustomizationOption[] {
    switch (cat) {
      case 'hairStyle':
        return getHairStylesForGender(this.avatarConfig.gender);
      case 'hairColor':
        return HAIR_COLORS;
      case 'outfit':
        return getOutfitsForGender(this.avatarConfig.gender);
      case 'backpack':
        return BACKPACK_OPTIONS;
      case 'accessory':
        return ACCESSORY_OPTIONS;
      case 'skinTone':
        return SKIN_TONES;
    }
  }

  private getOptionLabel(cat: CustomCategory, id: string): string {
    return this.getOptionsForCategory(cat).find((o) => o.id === id)?.label ?? id;
  }

  private startPreviewLoop(): void {
    const tick = (ts: number) => {
      if (this.destroyed) return;
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(50, ts - this.lastTs) / 1000;
      this.lastTs = ts;
      this.clockSec += dt;

      if (this.viewMode === 'creator' && this.previewCanvas) {
        this.drawPreviewFrame();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private drawPreviewFrame(): void {
    const canvas = this.previewCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Bệ đá hoa sen Hoàng cung dưới chân nhân vật
    const pedY = h - 68;
    const pedGrad = ctx.createRadialGradient(w / 2, pedY, 16, w / 2, pedY, 132);
    pedGrad.addColorStop(0, 'rgba(228, 193, 140, 0.42)');
    pedGrad.addColorStop(0.7, 'rgba(49, 91, 77, 0.25)');
    pedGrad.addColorStop(1, 'rgba(25, 48, 40, 0)');
    ctx.fillStyle = pedGrad;
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY + 8, 134, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vòng trang trí cung đình mảnh
    ctx.strokeStyle = 'rgba(228, 193, 140, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY + 4, 98, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bóng tiếp xúc dưới chân nhân vật
    ctx.fillStyle = 'rgba(18, 30, 26, 0.34)';
    ctx.beginPath();
    ctx.ellipse(w / 2, pedY + 4, 54, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const blinkCycle = this.clockSec % 4.2;
    const isBlinking = blinkCycle > 4.02;

    drawHandPaintedCharacter(ctx, this.avatarConfig, w / 2, pedY + 2, 1.56, {
      direction: this.previewDirection,
      stridePhase: this.previewAction === 'walk' ? this.clockSec * 6.5 : 0,
      isMoving: this.previewAction === 'walk',
      breathPhase: this.clockSec * 2.1,
      blink: isBlinking,
      action:
        this.previewAction !== 'idle' && this.previewAction !== 'walk'
          ? this.previewAction
          : undefined,
    });
  }

  private exposeTestState(): void {
    (window as unknown as Record<string, unknown>).__HUE_CHAR_CREATE_STATE__ = {
      viewMode: this.viewMode,
      displayName: this.displayName,
      avatarConfig: { ...this.avatarConfig },
      activeCategory: this.activeCategory,
      previewDirection: this.previewDirection,
      validationError: this.validationError,
      existingProfilesCount: this.opts.existingProfiles.length,
    };
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.root?.remove();
    this.root = null;
    this.previewCanvas = null;
    delete (window as unknown as Record<string, unknown>).__HUE_CHAR_CREATE_STATE__;
  }

  private ensureStyles(): void {
    if (document.getElementById('mk-cc-styles')) return;
    const style = document.createElement('style');
    style.id = 'mk-cc-styles';
    style.textContent = `
      .mk-cc-overlay {
        position: fixed;
        inset: 0;
        z-index: 45;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #172e27;
        color: #fff6e5;
        font-family: "Be Vietnam Pro", "Segoe UI", sans-serif;
        overflow: hidden;
      }
      .mk-cc-backdrop-art {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(ellipse 68% 62% at 50% 42%, rgba(228, 193, 140, 0.22) 0%, rgba(49, 91, 77, 0.28) 48%, rgba(16, 34, 28, 0.96) 100%),
          repeating-linear-gradient(45deg, rgba(228, 193, 140, 0.03) 0 2px, transparent 2px 34px),
          linear-gradient(155deg, #214237 0%, #142b24 55%, #1c2420 100%);
        pointer-events: none;
      }
      .mk-cc-shell {
        position: relative;
        z-index: 2;
        width: min(1420px, 96vw);
        height: min(860px, 94vh);
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 22px 28px;
        border-radius: 14px;
        background: rgba(20, 42, 35, 0.92);
        border: 1.5px solid rgba(228, 193, 140, 0.45);
        box-shadow: 0 28px 72px rgba(8, 16, 13, 0.65), inset 0 0 0 1px rgba(255, 244, 222, 0.08);
      }
      .mk-cc-shell-profiles {
        width: min(1060px, 94vw);
        height: auto;
        max-height: 90vh;
      }
      .mk-cc-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(228, 193, 140, 0.24);
      }
      .mk-cc-kicker {
        font-size: 13px;
        color: #e4c18c;
        letter-spacing: 0.04em;
        margin-bottom: 4px;
      }
      .mk-cc-title {
        font-family: "Playfair Display", "Lora", Georgia, serif;
        font-size: clamp(1.5rem, 2.2vw, 2.1rem);
        font-weight: 700;
        color: #fff6e5;
        line-height: 1.2;
      }
      .mk-cc-grid {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 330px minmax(360px, 1fr) 360px;
        gap: 20px;
        align-items: stretch;
      }
      .mk-cc-panel {
        background: rgba(25, 52, 43, 0.86);
        border: 1px solid rgba(228, 193, 140, 0.26);
        border-radius: 12px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        overflow-y: auto;
      }
      .mk-cc-field {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .mk-cc-label {
        font-size: 13px;
        font-weight: 600;
        color: #f3dfb8;
      }
      .mk-cc-input {
        width: 100%;
        padding: 11px 14px;
        border-radius: 8px;
        border: 1.5px solid rgba(228, 193, 140, 0.45);
        background: #fff8eb;
        color: #213730;
        font-family: inherit;
        font-size: 15px;
        font-weight: 600;
        outline: none;
        user-select: text;
        -webkit-user-select: text;
      }
      .mk-cc-input:focus {
        border-color: #e4c18c;
        box-shadow: 0 0 0 3px rgba(228, 193, 140, 0.28);
      }
      .mk-cc-input.is-error {
        border-color: #e26d5a;
      }
      .mk-cc-field-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        min-height: 18px;
      }
      .mk-cc-error {
        font-size: 12px;
        color: #ffb4a6;
      }
      .mk-cc-count {
        font-size: 12px;
        color: #c5d6ce;
        font-variant-numeric: tabular-nums;
      }
      .mk-cc-gender-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .mk-cc-gender-btn {
        padding: 11px 10px;
        border-radius: 9px;
        border: 1.5px solid rgba(228, 193, 140, 0.28);
        background: rgba(17, 36, 30, 0.72);
        color: #e7f0ec;
        text-align: left;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 2px;
        transition: border-color 160ms ease, background-color 160ms ease, transform 140ms ease;
      }
      .mk-cc-gender-btn strong { font-size: 14px; }
      .mk-cc-gender-btn small { font-size: 11.5px; color: #b9ccc4; }
      .mk-cc-gender-btn.is-active {
        background: #315b4d;
        border-color: #f3d59c;
        color: #fff8eb;
      }
      .mk-cc-gender-btn.is-active small { color: #f5dfb4; }
      .mk-cc-cat-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .mk-cc-cat-btn {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid rgba(228, 193, 140, 0.2);
        background: rgba(16, 34, 28, 0.65);
        color: #e2ede8;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 150ms ease, border-color 150ms ease;
      }
      .mk-cc-cat-btn.is-active {
        background: rgba(228, 193, 140, 0.2);
        border-color: #e4c18c;
        color: #fff6e5;
        font-weight: 600;
      }
      .mk-cc-cat-val {
        font-size: 12px;
        color: #e4c18c;
        max-width: 150px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .mk-cc-mode-row {
        margin-top: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .mk-cc-mode-toggle {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .mk-cc-stage {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 0;
      }
      .mk-cc-stage-frame {
        position: relative;
        flex: 1;
        width: 100%;
        min-height: 0;
        border-radius: 14px;
        border: 1px solid rgba(228, 193, 140, 0.34);
        background:
          radial-gradient(ellipse 68% 60% at 50% 42%, rgba(255, 244, 222, 0.16) 0%, rgba(30, 62, 51, 0.45) 62%, rgba(15, 31, 26, 0.85) 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .mk-cc-stage-frame canvas {
        max-height: calc(100% - 48px);
        max-width: 100%;
        width: auto;
        height: auto;
        display: block;
      }
      .mk-cc-stage-nameplate {
        position: absolute;
        bottom: 14px;
        padding: 6px 20px;
        border-radius: 6px;
        background: rgba(18, 38, 31, 0.88);
        border: 1px solid rgba(228, 193, 140, 0.55);
        font-family: "Lora", Georgia, serif;
        font-size: 16px;
        font-weight: 600;
        color: #fff6e5;
      }
      .mk-cc-stage-controls {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .mk-cc-dir-group, .mk-cc-pose-group {
        display: flex;
        gap: 6px;
      }
      .mk-cc-dir-btn, .mk-cc-mini-btn {
        padding: 8px 13px;
        border-radius: 7px;
        border: 1px solid rgba(228, 193, 140, 0.32);
        background: rgba(20, 44, 36, 0.82);
        color: #e4efe9;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .mk-cc-dir-btn.is-active, .mk-cc-mini-btn.is-active {
        background: #315b4d;
        border-color: #f3d59c;
        color: #fff8eb;
      }
      .mk-cc-right-head h2 {
        font-family: "Lora", Georgia, serif;
        font-size: 20px;
        color: #fff6e5;
        margin-bottom: 4px;
      }
      .mk-cc-right-head p {
        font-size: 12.5px;
        color: #c2d4cc;
        line-height: 1.45;
      }
      .mk-cc-opt-grid {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .mk-cc-opt-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 11px 12px;
        border-radius: 9px;
        border: 1.5px solid rgba(228, 193, 140, 0.22);
        background: rgba(16, 35, 29, 0.72);
        color: #eef5f2;
        text-align: left;
        cursor: pointer;
        transition: border-color 150ms ease, background-color 150ms ease, transform 130ms ease;
      }
      .mk-cc-opt-card:hover {
        border-color: rgba(228, 193, 140, 0.65);
        transform: translateY(-1px);
      }
      .mk-cc-opt-card.is-selected {
        background: rgba(49, 91, 77, 0.92);
        border-color: #f4d69e;
      }
      .mk-cc-swatch {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        border: 1.5px solid rgba(255, 246, 229, 0.65);
        flex-shrink: 0;
      }
      .mk-cc-opt-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .mk-cc-opt-text strong { font-size: 13.5px; color: #fff7e8; }
      .mk-cc-opt-text small { font-size: 11.5px; color: #c7d8d0; line-height: 1.35; }
      .mk-cc-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-top: 12px;
        border-top: 1px solid rgba(228, 193, 140, 0.24);
      }
      .mk-cc-btn-primary {
        padding: 12px 28px;
        border-radius: 8px;
        border: 1.5px solid #f4d69e;
        background: #315b4d;
        color: #fff7e8;
        font-family: "Lora", "Be Vietnam Pro", serif;
        font-size: 15.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 150ms ease, transform 140ms ease;
      }
      .mk-cc-btn-primary:hover {
        background: #3c6f5e;
        transform: translateY(-1px);
      }
      .mk-cc-btn-secondary, .mk-cc-btn-ghost {
        padding: 11px 22px;
        border-radius: 8px;
        border: 1px solid rgba(228, 193, 140, 0.45);
        background: rgba(20, 42, 35, 0.82);
        color: #f5e6c8;
        font-family: inherit;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .mk-cc-btn-secondary:hover, .mk-cc-btn-ghost:hover {
        background: rgba(49, 91, 77, 0.6);
      }
      .mk-cc-profile-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
        gap: 16px;
        overflow-y: auto;
        padding: 4px 2px;
      }
      .mk-cc-profile-card {
        padding: 16px;
        border-radius: 12px;
        border: 1px solid rgba(228, 193, 140, 0.35);
        background: rgba(26, 54, 45, 0.9);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .mk-cc-profile-head {
        display: flex;
        gap: 14px;
        align-items: center;
      }
      .mk-cc-profile-avatar {
        width: 76px;
        height: 76px;
        border-radius: 10px;
        border: 1.5px solid #e4c18c;
        object-fit: cover;
        background: #fff6e5;
      }
      .mk-cc-profile-meta h3 {
        font-family: "Lora", Georgia, serif;
        font-size: 19px;
        color: #fff6e5;
        margin-bottom: 4px;
      }
      .mk-cc-profile-sub { font-size: 13px; color: #e4c18c; margin-bottom: 3px; }
      .mk-cc-profile-stats { font-size: 12px; color: #c7d9d1; }
      .mk-cc-profile-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      @media (max-width: 1120px) {
        .mk-cc-shell { height: 96vh; overflow-y: auto; }
        .mk-cc-grid { grid-template-columns: 1fr; }
        .mk-cc-stage-frame { min-height: 360px; }
      }
    `;
    document.head.appendChild(style);
  }
}
