import { audioManager } from '../audio/AudioManager';

/**
 * RoyalGateNoticeOverlay — Thông báo giáo dục khi học sinh tiến sát Cửa chính giữa Ngọ Môn.
 *
 * Thực hiện đúng yêu cầu Quick Update — Ngọ Môn Entry Rules:
 * - Tiêu đề: "LỐI ĐI DÀNH CHO VUA"
 * - Nội dung giáo dục chuẩn xác, phân biệt quy định lịch sử với tuyến tham quan trong game.
 * - Minh họa trực quan 5 lối đi Ngọ Môn (Cửa chính giữa vàng son vs hai lối tham quan hai bên màu ngọc).
 * - Nút "Đã hiểu" đóng thông báo và kích hoạt mũi tên dẫn tới cửa vòm bên gần nhất.
 */
export class RoyalGateNoticeOverlay {
  private root: HTMLDivElement | null = null;
  private openState = false;
  private onCloseCb: (() => void) | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;

  public isOpen(): boolean {
    return this.openState;
  }

  public show(onDismiss: () => void): void {
    if (this.openState) return;
    this.openState = true;
    this.onCloseCb = onDismiss;
    audioManager.playUIClick();

    const overlay = document.createElement('div');
    overlay.id = 'mk-royal-gate-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'mk-royal-gate-title');
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 6500;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(13, 27, 22, 0.72);
      padding: 20px;
      font-family: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif;
    `;

    overlay.innerHTML = `
      <div style="
        width: min(580px, 94vw);
        background: linear-gradient(180deg, #1a3b31 0%, #132c24 100%);
        border: 1.5px solid rgba(228, 193, 140, 0.88);
        border-radius: 18px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
        padding: 26px 28px 24px;
        color: #FFF6E5;
        text-align: center;
      ">
        <div style="font-size: 12px; letter-spacing: 0.14em; color: #E4C18C; font-weight: 700; margin-bottom: 6px;">
          QUY TẮC THAM QUAN NGỌ MÔN
        </div>
        <h2 id="mk-royal-gate-title" style="
          margin: 0 0 14px;
          font-family: 'Lora', Georgia, serif;
          font-size: 26px;
          font-weight: 700;
          color: #FFE5A5;
          letter-spacing: 0.04em;
        ">LỐI ĐI DÀNH CHO VUA</h2>

        <!-- Minh họa 5 lối đi Ngọ Môn (Cửa chính giữa khóa cho Vua — Hai cửa bên mở cho tuyến tham quan) -->
        <div style="
          margin: 0 auto 16px;
          background: rgba(12, 26, 21, 0.65);
          border: 1px solid rgba(228, 193, 140, 0.32);
          border-radius: 12px;
          padding: 12px 14px 10px;
        ">
          <svg viewBox="0 0 500 132" width="100%" height="122" aria-label="Sơ đồ minh họa 5 lối đi Ngọ Môn">
            <!-- Mái Lầu Ngũ Phụng -->
            <polygon points="155,34 345,34 366,54 134,54" fill="#d99f2c" stroke="#ffe5a3" stroke-width="1.5"/>
            <polygon points="48,44 148,44 156,58 34,58" fill="#2f755d" stroke="#cde6d8" stroke-width="1.2"/>
            <polygon points="352,44 452,44 466,58 344,58" fill="#2f755d" stroke="#cde6d8" stroke-width="1.2"/>
            <!-- Nền đài gạch đá -->
            <rect x="30" y="58" width="440" height="54" rx="4" fill="#9c8a76" stroke="#c8b9a3" stroke-width="1.2"/>
            <!-- 1. Cửa vòm ngoài Tây -->
            <rect x="52" y="76" width="38" height="36" rx="14" fill="#2b6b57" stroke="#9fe6c3" stroke-width="1.6"/>
            <!-- 2. Cửa bên Tây (Lối tham quan hợp lệ) -->
            <rect x="122" y="72" width="54" height="40" rx="4" fill="#2f7d64" stroke="#9fe6c3" stroke-width="2"/>
            <text x="149" y="96" text-anchor="middle" fill="#fff6e5" font-size="11" font-weight="700">Lối đi</text>
            <!-- 3. Cửa chính giữa (Dành riêng cho Vua — Chặn) -->
            <rect x="214" y="68" width="72" height="44" rx="3" fill="#c9952a" stroke="#fff0b8" stroke-width="2"/>
            <line x1="250" y1="68" x2="250" y2="112" stroke="#6f4b16" stroke-width="2"/>
            <text x="250" y="94" text-anchor="middle" fill="#22170a" font-size="11" font-weight="800">VUA</text>
            <!-- 4. Cửa bên Đông (Lối tham quan hợp lệ) -->
            <rect x="324" y="72" width="54" height="40" rx="4" fill="#2f7d64" stroke="#9fe6c3" stroke-width="2"/>
            <text x="351" y="96" text-anchor="middle" fill="#fff6e5" font-size="11" font-weight="700">Lối đi</text>
            <!-- 5. Cửa vòm ngoài Đông -->
            <rect x="410" y="76" width="38" height="36" rx="14" fill="#2b6b57" stroke="#9fe6c3" stroke-width="1.6"/>
            <!-- Chú thích ngắn -->
            <text x="71" y="126" text-anchor="middle" fill="#c6d6cd" font-size="9.5">Binh lính</text>
            <text x="149" y="126" text-anchor="middle" fill="#9fe6c3" font-size="10" font-weight="700">Lối tham quan</text>
            <text x="250" y="126" text-anchor="middle" fill="#ffe499" font-size="10" font-weight="700">Cửa Vua (Đóng)</text>
            <text x="351" y="126" text-anchor="middle" fill="#9fe6c3" font-size="10" font-weight="700">Lối tham quan</text>
            <text x="429" y="126" text-anchor="middle" fill="#c6d6cd" font-size="9.5">Binh lính</text>
          </svg>
        </div>

        <p style="
          margin: 0 0 12px;
          font-size: 16px;
          line-height: 1.6;
          color: #FFF6E5;
        ">
          Dưới thời Nguyễn, cửa chính giữa Ngọ Môn là lối dành riêng cho nhà vua. Em hãy di chuyển qua lối tham quan ở hai bên để tiếp tục hành trình.
        </p>

        <p style="
          margin: 0 0 20px;
          font-size: 13px;
          line-height: 1.5;
          color: #CDE0D6;
        ">
          Lịch sử: hai cửa bên dành cho quan văn – võ, hai cửa vòm ngoài cùng dành cho binh lính và voi ngựa. Trong kịch bản tham quan của trò chơi, các cửa vòm hai bên là lối đi hợp lệ dành cho học sinh và du khách.
        </p>

        <button id="mk-royal-gate-ok" type="button" style="
          background: linear-gradient(180deg, #3a7562 0%, #275345 100%);
          color: #FFF6E5;
          border: 1.5px solid #E4C18C;
          border-radius: 10px;
          padding: 11px 36px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
        ">Đã hiểu</button>
      </div>
    `;

    document.body.appendChild(overlay);
    this.root = overlay;

    const btn = overlay.querySelector<HTMLButtonElement>('#mk-royal-gate-ok');
    btn?.addEventListener('click', () => this.dismiss());
    btn?.focus();

    this.keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        this.dismiss();
      }
    };
    window.addEventListener('keydown', this.keyHandler);
  }

  public dismiss(): void {
    if (!this.openState) return;
    this.openState = false;
    audioManager.playUIClick();
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    this.root?.remove();
    this.root = null;
    const cb = this.onCloseCb;
    this.onCloseCb = null;
    cb?.();
  }

  public destroy(): void {
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
    this.root?.remove();
    this.root = null;
    this.openState = false;
    this.onCloseCb = null;
  }
}
