import { audioManager } from '../audio/AudioManager';

interface GuideItem {
  title: string;
  description: string;
  keys: string[];
  iconSvg: string;
}

const GUIDE_ITEMS: GuideItem[] = [
  {
    title: 'Điều khiển nhân vật',
    description: 'Di chuyển tự do quanh kinh thành và giữ phím chạy khi băng qua sân điện rộng.',
    keys: ['W A S D', '↑ ↓ ← →', 'Shift'],
    iconSvg: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="15" stroke="#C99738" stroke-width="1.5" fill="rgba(201,151,56,0.1)"/>
      <path d="M18 7L21.5 13H14.5L18 7Z" fill="#9E2A2B"/>
      <path d="M18 29L14.5 23H21.5L18 29Z" fill="#5A4236"/>
      <path d="M7 18L13 14.5V21.5L7 18Z" fill="#5A4236"/>
      <path d="M29 18L23 21.5V14.5L29 18Z" fill="#5A4236"/>
      <circle cx="18" cy="18" r="2.4" fill="#C99738"/>
    </svg>`,
  },
  {
    title: 'Tương tác môi trường',
    description: 'Trò chuyện cùng nhân vật, đọc bia đá, quan sát cổ vật và chọn nhánh hội thoại.',
    keys: ['E', '1 · 2 · 3'],
    iconSvg: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="6" y="8" width="24" height="17" rx="4" stroke="#C99738" stroke-width="1.6" fill="rgba(63,106,88,0.12)"/>
      <path d="M13 25L10 30L18 25" fill="rgba(63,106,88,0.12)" stroke="#C99738" stroke-width="1.6" stroke-linejoin="round"/>
      <line x1="11.5" y1="14" x2="24.5" y2="14" stroke="#3E2723" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="11.5" y1="19" x2="20.5" y2="19" stroke="#3E2723" stroke-width="1.7" stroke-linecap="round"/>
    </svg>`,
  },
  {
    title: 'Nhận & theo dõi nhiệm vụ',
    description: 'Mở Sổ tay Thực địa để xem mục tiêu đang thực hiện, tư liệu lịch sử và nhật ký di sản.',
    keys: ['J'],
    iconSvg: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M8 8.5C8 7.4 8.9 6.5 10 6.5H26C27.1 6.5 28 7.4 28 8.5V27.5C28 28.6 27.1 29.5 26 29.5H10C8.9 29.5 8 28.6 8 27.5V8.5Z" stroke="#C99738" stroke-width="1.6" fill="rgba(158,42,43,0.1)"/>
      <line x1="12.5" y1="6.5" x2="12.5" y2="29.5" stroke="#C99738" stroke-width="1.4"/>
      <line x1="16" y1="13" x2="24" y2="13" stroke="#3E2723" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="16" y1="18" x2="24" y2="18" stroke="#3E2723" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="16" y1="23" x2="21.5" y2="23" stroke="#9E2A2B" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,
  },
  {
    title: 'Khám phá di tích',
    description: 'Bật Bản đồ thu nhỏ để định vị công trình cố đô và chụp ảnh tư liệu tại điểm di sản.',
    keys: ['M', 'C'],
    iconSvg: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M6 12L14 9L22 12L30 9V25L22 28L14 25L6 28V12Z" stroke="#3F6A58" stroke-width="1.6" fill="rgba(63,106,88,0.12)" stroke-linejoin="round"/>
      <line x1="14" y1="9" x2="14" y2="25" stroke="#3F6A58" stroke-width="1.3"/>
      <line x1="22" y1="12" x2="22" y2="28" stroke="#3F6A58" stroke-width="1.3"/>
      <circle cx="18" cy="17.5" r="2.6" fill="#9E2A2B"/>
    </svg>`,
  },
  {
    title: 'Hoạt động học tập',
    description: 'Hoàn thành thử thách phục chế họa tiết, dòng thời gian lịch sử & nhấn Esc khi cần tạm dừng.',
    keys: ['Chuột', 'Esc'],
    iconSvg: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M18 6L21.3 12.8L28.8 13.9L23.4 19.1L24.7 26.5L18 23L11.3 26.5L12.6 19.1L7.2 13.9L14.7 12.8L18 6Z" stroke="#C99738" stroke-width="1.6" fill="rgba(201,151,56,0.16)" stroke-linejoin="round"/>
      <circle cx="18" cy="17.5" r="3" fill="#9E2A2B"/>
    </svg>`,
  },
];

export class GuideModal {
  private backdrop: HTMLDivElement;
  private isOpen = false;
  private onCloseCallback: () => void;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;

  constructor(parent: HTMLElement, onClose: () => void) {
    this.onCloseCallback = onClose;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'mk-guide-backdrop';
    this.backdrop.setAttribute('role', 'dialog');
    this.backdrop.setAttribute('aria-modal', 'true');
    this.backdrop.setAttribute('aria-labelledby', 'mk-guide-heading');
    this.backdrop.hidden = true;

    const cardsHtml = GUIDE_ITEMS.map(
      (item) => `
        <article class="mk-guide-item">
          <div class="mk-guide-icon">${item.iconSvg}</div>
          <div class="mk-guide-copy">
            <h3 class="mk-guide-item-title">${item.title}</h3>
            <p class="mk-guide-item-desc">${item.description}</p>
          </div>
          <div class="mk-guide-keys">
            ${item.keys.map((k) => `<kbd class="mk-kbd">${k}</kbd>`).join('')}
          </div>
        </article>
      `
    ).join('');

    this.backdrop.innerHTML = `
      <div class="mk-guide-dialog">
        <div class="mk-guide-header">
          <h2 id="mk-guide-heading" class="mk-guide-title">Hướng dẫn khám phá</h2>
          <button type="button" class="mk-guide-close-icon" aria-label="Đóng bảng hướng dẫn">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div class="mk-guide-divider" aria-hidden="true"></div>
        <div class="mk-guide-list">
          ${cardsHtml}
        </div>
        <div class="mk-guide-footer">
          <button type="button" class="mk-guide-close-btn">Đóng</button>
        </div>
      </div>
    `;

    parent.appendChild(this.backdrop);

    const iconClose = this.backdrop.querySelector<HTMLButtonElement>('.mk-guide-close-icon');
    const footerClose = this.backdrop.querySelector<HTMLButtonElement>('.mk-guide-close-btn');

    iconClose?.addEventListener('click', () => this.close());
    footerClose?.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) {
        this.close();
      }
    });

    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (this.isOpen && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);
  }

  public open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.backdrop.hidden = false;
    requestAnimationFrame(() => {
      this.backdrop.classList.add('is-open');
    });
    const closeBtn = this.backdrop.querySelector<HTMLButtonElement>('.mk-guide-close-btn');
    closeBtn?.focus();
  }

  public close(): void {
    if (!this.isOpen) return;
    audioManager.playUIClick();
    this.isOpen = false;
    this.backdrop.classList.remove('is-open');
    window.setTimeout(() => {
      if (!this.isOpen) {
        this.backdrop.hidden = true;
      }
    }, 200);
    this.onCloseCallback();
  }

  public getIsOpen(): boolean {
    return this.isOpen;
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    this.backdrop.remove();
  }
}
