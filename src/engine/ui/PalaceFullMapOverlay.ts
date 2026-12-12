import type { NavGrid, NavPoint } from '../navigation/NavGrid';
import {
  NGO_MON_ROYAL_GATE,
  PALACE_BUILDINGS,
  PALACE_ROADS,
  PALACE_WATERS,
  PALACE_WORLD_HEIGHT,
  PALACE_WORLD_WIDTH,
  type LandmarkHistoricalStatus,
  type PalaceBuildingDef,
} from '../world/ImperialPalaceData';

export interface FullMapOpenOptions {
  playerPos: { x: number; y: number };
  npcs: Array<{ name: string; x: number; y: number; hasQuest: boolean }>;
  navGrid: NavGrid;
  activeRoute: NavPoint[];
  activeRouteTargetName: string | null;
  onSelectRoute: (building: PalaceBuildingDef, route: NavPoint[]) => void;
  onClearRoute: () => void;
  onOpenWorldChapters: () => void;
  onClose: () => void;
}

const STATUS_STYLE: Record<LandmarkHistoricalStatus, { fill: string; stroke: string; badge: string }> = {
  existing: { fill: '#d6a449', stroke: '#7b4814', badge: 'Hiện hữu' },
  restored: { fill: '#f2c85b', stroke: '#8c5318', badge: 'Phục dựng (2024)' },
  foundation_ruin: { fill: '#a9a292', stroke: '#5d574c', badge: 'Nền móng di tích' },
  garden: { fill: '#4c9c6e', stroke: '#23593a', badge: 'Vườn Ngự uyển' },
  gate: { fill: '#c8553d', stroke: '#6c2214', badge: 'Cổng thành' },
  water: { fill: '#3f8a96', stroke: '#1e5058', badge: 'Hồ nước' },
};

/**
 * PalaceFullMapOverlay — Bản đồ Toàn cảnh Hoàng cung Huế tương tác (phím [M] hoặc bấm Mini-map).
 * Hiển thị đúng hệ tọa độ & tư liệu Sơ đồ tham quan Hoàng cung Huế (Đường số 1–10, 4 cổng, 19 công trình)
 * và dẫn đường hợp lệ theo lưới A* tránh tường, hồ nước và Cửa Vua Ngọ Môn.
 */
export class PalaceFullMapOverlay {
  private root: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private openState = false;
  private selectedBuilding: PalaceBuildingDef | null = null;
  private options: FullMapOpenOptions | null = null;
  private currentRoute: NavPoint[] = [];

  public isOpen(): boolean {
    return this.openState;
  }

  public open(options: FullMapOpenOptions): void {
    this.options = options;
    this.currentRoute = [...options.activeRoute];
    this.selectedBuilding =
      PALACE_BUILDINGS.find((b) => b.name === options.activeRouteTargetName) ??
      PALACE_BUILDINGS.find((b) => b.id === 'bld_dien_thai_hoa') ??
      PALACE_BUILDINGS[0];
    this.openState = true;
    this.render();
  }

  public close(): void {
    if (!this.openState) return;
    this.openState = false;
    if (this.root) {
      this.root.remove();
      this.root = null;
      this.canvas = null;
    }
    this.options?.onClose();
  }

  public destroy(): void {
    this.openState = false;
    if (this.root) {
      this.root.remove();
      this.root = null;
      this.canvas = null;
    }
  }

  private render(): void {
    if (typeof document === 'undefined' || !this.options) return;
    if (this.root) {
      this.root.remove();
      this.root = null;
    }

    const overlay = document.createElement('div');
    overlay.id = 'mk-full-map-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9550',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:18px',
      'background:rgba(9, 20, 17, 0.78)',
      'backdrop-filter:blur(6px)',
      'font-family:"Be Vietnam Pro","Segoe UI",system-ui,sans-serif',
      'color:#fdf7eb',
    ].join(';');

    const modal = document.createElement('div');
    modal.style.cssText = [
      'width:min(1180px, 96vw)',
      'height:min(760px, 92vh)',
      'display:flex',
      'flex-direction:column',
      'background:linear-gradient(165deg, #16332a 0%, #0f241e 100%)',
      'border:2px solid #e4c18c',
      'border-radius:16px',
      'box-shadow:0 28px 70px rgba(0,0,0,0.6)',
      'overflow:hidden',
    ].join(';');

    // Header
    const header = document.createElement('div');
    header.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'padding:14px 22px',
      'border-bottom:1px solid rgba(228,193,140,0.32)',
      'background:rgba(10, 24, 19, 0.6)',
      'gap:12px',
    ].join(';');

    header.innerHTML = `
      <div>
        <div style="font-size:11.5px;letter-spacing:0.12em;color:#e4c18c;font-weight:700;text-transform:uppercase;">
          SƠ ĐỒ THAM QUAN HOÀNG CUNG HUẾ — HỆ THỐNG ĐƯỜNG SỐ 1 → SỐ 10
        </div>
        <h2 style="margin:2px 0 0;font-family:'Lora',Georgia,serif;font-size:21px;color:#fff7e6;">
          Bản đồ Toàn cảnh Đại Nội (Bắc ↑ • Nam ↓ • Tây ← • Đông →)
        </h2>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <button id="mk-map-world-chapters" type="button" style="
          padding:8px 14px;border-radius:9px;border:1px solid #e4c18c;
          background:rgba(228,193,140,0.18);color:#fff5de;font-size:13px;font-weight:700;cursor:pointer;
        ">Bản đồ 10 Chương Di sản</button>
        <button id="mk-map-close-btn" type="button" style="
          padding:8px 14px;border-radius:9px;border:1px solid rgba(228,193,140,0.55);
          background:rgba(255,255,255,0.08);color:#fff7e6;font-size:13px;font-weight:700;cursor:pointer;
        ">Đóng [M / Esc]</button>
      </div>
    `;
    modal.appendChild(header);

    // Content grid: Interactive Map Canvas (left) + Landmark Inspector (right)
    const content = document.createElement('div');
    content.style.cssText = 'flex:1;display:grid;grid-template-columns:1fr 330px;min-height:0;';

    // Left map container
    const mapWrap = document.createElement('div');
    mapWrap.style.cssText = [
      'position:relative',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'padding:14px',
      'background:#122a23',
      'overflow:hidden',
    ].join(';');

    const canvas = document.createElement('canvas');
    canvas.id = 'mk-full-map-canvas';
    canvas.width = 760;
    canvas.height = 640;
    canvas.style.cssText = [
      'width:100%',
      'height:100%',
      'max-width:760px',
      'max-height:620px',
      'object-fit:contain',
      'border-radius:10px',
      'border:1.5px solid rgba(228,193,140,0.5)',
      'cursor:pointer',
      'background:#dfd7c3',
    ].join(';');
    this.canvas = canvas;
    mapWrap.appendChild(canvas);

    // Legend strip under canvas
    const legend = document.createElement('div');
    legend.style.cssText = [
      'display:flex',
      'flex-wrap:wrap',
      'justify-content:center',
      'gap:14px',
      'margin-top:8px',
      'font-size:11.5px',
      'color:#e6dec8',
    ].join(';');
    legend.innerHTML = `
      <span><i style="display:inline-block;width:10px;height:10px;background:#d6a449;border-radius:2px;margin-right:4px;"></i>Hiện hữu</span>
      <span><i style="display:inline-block;width:10px;height:10px;background:#f2c85b;border-radius:2px;margin-right:4px;"></i>Phục dựng</span>
      <span><i style="display:inline-block;width:10px;height:10px;background:#a9a292;border-radius:2px;margin-right:4px;"></i>Nền móng khảo cổ</span>
      <span><i style="display:inline-block;width:10px;height:10px;background:#c8553d;border-radius:2px;margin-right:4px;"></i>Cổng thành</span>
      <span><i style="display:inline-block;width:10px;height:10px;background:#e1483b;border-radius:50%;margin-right:4px;"></i>Cửa Vua (chặn)</span>
      <span><i style="display:inline-block;width:14px;height:3px;background:#ffdf6e;vertical-align:middle;margin-right:4px;"></i>Tuyến dẫn đường A*</span>
    `;
    mapWrap.appendChild(legend);

    // Right inspector sidebar
    const inspector = document.createElement('div');
    inspector.id = 'mk-map-inspector';
    inspector.style.cssText = [
      'border-left:1px solid rgba(228,193,140,0.28)',
      'padding:16px',
      'overflow-y:auto',
      'background:rgba(10, 24, 19, 0.55)',
      'display:flex',
      'flex-direction:column',
      'gap:12px',
    ].join(';');

    content.appendChild(mapWrap);
    content.appendChild(inspector);
    modal.appendChild(content);
    overlay.appendChild(modal);

    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      const wx = (cx / canvas.width) * PALACE_WORLD_WIDTH;
      const wy = (cy / canvas.height) * PALACE_WORLD_HEIGHT;
      const clicked = this.findNearestBuilding(wx, wy);
      if (clicked) {
        this.selectedBuilding = clicked;
        this.plotRouteTo(clicked);
        this.drawMapCanvas();
        this.renderInspector(inspector);
      }
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });
    modal.querySelector('#mk-map-close-btn')?.addEventListener('click', () => this.close());
    modal.querySelector('#mk-map-world-chapters')?.addEventListener('click', () => {
      const cb = this.options?.onOpenWorldChapters;
      this.close();
      cb?.();
    });

    document.body.appendChild(overlay);
    this.root = overlay;
    this.drawMapCanvas();
    this.renderInspector(inspector);
  }

  private plotRouteTo(building: PalaceBuildingDef): void {
    if (!this.options) return;
    const path = this.options.navGrid.findPath(
      this.options.playerPos.x,
      this.options.playerPos.y,
      building.visitPoint.x,
      building.visitPoint.y
    );
    this.currentRoute = path;
    this.options.onSelectRoute(building, path);
  }

  private findNearestBuilding(wx: number, wy: number): PalaceBuildingDef | null {
    // Ưu tiên click trúng hộp công trình trước
    for (const b of PALACE_BUILDINGS) {
      if (wx >= b.x - 45 && wx <= b.x + b.w + 45 && wy >= b.y - 45 && wy <= b.y + b.h + 45) {
        return b;
      }
    }
    let best: PalaceBuildingDef | null = null;
    let bestDist = 420;
    for (const b of PALACE_BUILDINGS) {
      const d = Math.hypot(wx - (b.x + b.w / 2), wy - (b.y + b.h / 2));
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return best;
  }

  private renderInspector(container: HTMLElement): void {
    if (!this.options) return;
    const b = this.selectedBuilding ?? PALACE_BUILDINGS[0];
    const st = STATUS_STYLE[b.status] ?? STATUS_STYLE.existing;

    container.innerHTML = '';

    // Detail Card
    const detailCard = document.createElement('div');
    detailCard.style.cssText = [
      'padding:14px',
      'border-radius:12px',
      'background:rgba(255,248,232,0.06)',
      'border:1px solid rgba(228,193,140,0.34)',
      'display:flex',
      'flex-direction:column',
      'gap:8px',
    ].join(';');

    detailCard.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:6px;background:${st.fill}33;border:1px solid ${st.fill};color:#fff6df;">
          ${b.statusLabel}
        </span>
        <span style="font-size:11.5px;color:#d6c8a8;">${b.era}</span>
      </div>
      <h3 style="margin:2px 0 0;font-family:'Lora',Georgia,serif;font-size:18px;color:#fff7e6;">${b.name}</h3>
      <p style="margin:0;font-size:13px;line-height:1.5;color:#ede4d3;">${b.summary}</p>
      <div style="font-size:12px;line-height:1.45;color:#d3c7b0;border-top:1px solid rgba(228,193,140,0.18);padding-top:8px;">
        ${b.historicalNote}
      </div>
      ${
        b.needsTeacherReview
          ? `<div style="font-size:11px;color:#f7d58b;background:rgba(214,164,73,0.14);padding:6px 8px;border-radius:6px;">
              Lưu ý học thuật: Nội dung tham khảo phục dựng — giáo viên có thể bổ sung thêm tư liệu.
            </div>`
          : ''
      }
    `;

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:8px;margin-top:4px;';

    const routeBtn = document.createElement('button');
    routeBtn.id = 'mk-map-route-btn';
    routeBtn.type = 'button';
    routeBtn.textContent = 'Dẫn đường hợp lệ (A*)';
    routeBtn.style.cssText = [
      'flex:1',
      'padding:9px 12px',
      'border-radius:9px',
      'border:1.5px solid #f0d29c',
      'background:linear-gradient(180deg,#c9974c,#9a6c2d)',
      'color:#fffaf0',
      'font-size:13px',
      'font-weight:700',
      'cursor:pointer',
    ].join(';');
    routeBtn.addEventListener('click', () => {
      this.plotRouteTo(b);
      this.drawMapCanvas();
      this.renderInspector(container);
    });
    btnRow.appendChild(routeBtn);

    if (this.currentRoute.length > 0) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.textContent = 'Xóa';
      clearBtn.style.cssText = [
        'padding:9px 12px',
        'border-radius:9px',
        'border:1px solid rgba(228,193,140,0.45)',
        'background:rgba(255,255,255,0.08)',
        'color:#fdf7eb',
        'font-size:12.5px',
        'font-weight:600',
        'cursor:pointer',
      ].join(';');
      clearBtn.addEventListener('click', () => {
        this.currentRoute = [];
        this.options?.onClearRoute();
        this.drawMapCanvas();
        this.renderInspector(container);
      });
      btnRow.appendChild(clearBtn);
    }
    detailCard.appendChild(btnRow);

    if (this.currentRoute.length > 1) {
      const routeMeta = document.createElement('div');
      routeMeta.id = 'mk-map-route-status';
      routeMeta.style.cssText = 'font-size:12px;color:#9cf2c5;font-weight:600;';
      routeMeta.textContent = `✓ Đã vẽ tuyến tham quan hợp lệ (${this.currentRoute.length} chặng — tránh tường, hồ & Cửa Vua).`;
      detailCard.appendChild(routeMeta);
    }

    container.appendChild(detailCard);

    // Quick Landmark Directory
    const dirLabel = document.createElement('div');
    dirLabel.style.cssText = 'font-size:11.5px;font-weight:700;letter-spacing:0.08em;color:#e4c18c;text-transform:uppercase;';
    dirLabel.textContent = 'Chọn nhanh di tích Hoàng cung';
    container.appendChild(dirLabel);

    const list = document.createElement('div');
    list.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';
    for (const item of PALACE_BUILDINGS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.dataset.landmarkId = item.id;
      const active = item.id === b.id;
      chip.textContent = item.shortName;
      chip.style.cssText = [
        'text-align:left',
        'padding:6px 8px',
        'border-radius:7px',
        `border:1px solid ${active ? '#e4c18c' : 'rgba(228,193,140,0.22)'}`,
        `background:${active ? 'rgba(228,193,140,0.22)' : 'rgba(255,255,255,0.04)'}`,
        'color:#f6efdf',
        'font-size:11.5px',
        'font-weight:600',
        'cursor:pointer',
        'white-space:nowrap',
        'overflow:hidden',
        'text-overflow:ellipsis',
      ].join(';');
      chip.addEventListener('click', () => {
        this.selectedBuilding = item;
        this.plotRouteTo(item);
        this.drawMapCanvas();
        this.renderInspector(container);
      });
      list.appendChild(chip);
    }
    container.appendChild(list);
  }

  private drawMapCanvas(): void {
    if (!this.canvas || !this.options) return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const sx = w / PALACE_WORLD_WIDTH;
    const sy = h / PALACE_WORLD_HEIGHT;

    // 1. Nền giấy bản đồ Hoàng cung Huế sáng ấm (tương đồng Sơ đồ tham quan Ảnh 01)
    ctx.fillStyle = '#c8d6a8';
    ctx.fillRect(0, 0, w, h);

    // 2. Hệ thống hào & hồ nước
    for (const water of PALACE_WATERS) {
      ctx.fillStyle = '#6db6c2';
      ctx.fillRect(water.x * sx, water.y * sy, water.w * sx, water.h * sy);
      ctx.strokeStyle = '#3b7f8c';
      ctx.lineWidth = 1;
      ctx.strokeRect(water.x * sx, water.y * sy, water.w * sx, water.h * sy);
    }

    // 3. Tuyến đường số 1 → số 10 & sân lát
    for (const road of PALACE_ROADS) {
      ctx.fillStyle = road.style === 'bridge' ? '#ebe4d4' : road.style === 'courtyard' ? '#e7dec9' : '#f4eee0';
      ctx.fillRect(road.x * sx, road.y * sy, road.w * sx, road.h * sy);
    }

    // 4. Tường Hoàng thành & tường khu vực
    ctx.strokeStyle = '#9c5c44';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(320 * sx, 340 * sy, 4160 * sx, 3420 * sy);

    // 5. Các công trình (19 di tích đúng vị trí địa lý)
    for (const b of PALACE_BUILDINGS) {
      const st = STATUS_STYLE[b.status] ?? STATUS_STYLE.existing;
      const isSelected = this.selectedBuilding?.id === b.id;
      ctx.fillStyle = st.fill;
      ctx.fillRect(b.x * sx, b.y * sy, Math.max(8, b.w * sx), Math.max(6, b.h * sy));
      ctx.strokeStyle = isSelected ? '#ffffff' : st.stroke;
      ctx.lineWidth = isSelected ? 2.5 : 1.2;
      ctx.strokeRect(b.x * sx, b.y * sy, Math.max(8, b.w * sx), Math.max(6, b.h * sy));

      // Nhãn tên ngắn gọn
      ctx.fillStyle = '#241c15';
      ctx.font = 'bold 10.5px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.shortName, (b.x + b.w / 2) * sx, (b.y + b.h / 2) * sy + 3.5);
    }

    // 6. Nhãn các tuyến đường số 1 → số 10
    ctx.font = 'bold 9.5px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    for (const road of PALACE_ROADS) {
      if (road.labelX && road.labelY) {
        const lx = road.labelX * sx;
        const ly = road.labelY * sy;
        ctx.fillStyle = 'rgba(22, 51, 42, 0.85)';
        ctx.fillRect(lx - 29, ly - 8, 58, 13);
        ctx.fillStyle = '#fff5dc';
        ctx.fillText(road.label, lx, ly + 2);
      }
    }

    // 7. Đánh dấu Cửa Vua Ngọ Môn (chặn) & Lối vào/ra
    const rg = NGO_MON_ROYAL_GATE.blocker;
    ctx.fillStyle = '#e1483b';
    ctx.beginPath();
    ctx.arc((rg.x + rg.w / 2) * sx, (rg.y + rg.h / 2) * sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 8. Tuyến dẫn đường hợp lệ A* (nếu đang chọn)
    if (this.currentRoute.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#14382c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      this.currentRoute.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * sx, pt.y * sy);
        else ctx.lineTo(pt.x * sx, pt.y * sy);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffe06b';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();

      const dest = this.currentRoute[this.currentRoute.length - 1];
      ctx.fillStyle = '#ffe06b';
      ctx.beginPath();
      ctx.arc(dest.x * sx, dest.y * sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#16332a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 9. Các NPC nhiệm vụ
    for (const npc of this.options.npcs) {
      if (!npc.hasQuest) continue;
      ctx.fillStyle = '#8b5cc4';
      ctx.beginPath();
      ctx.arc(npc.x * sx, npc.y * sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 10. Vị trí người chơi hiện tại (vòng ngọc + tâm vàng sáng)
    const px = this.options.playerPos.x * sx;
    const py = this.options.playerPos.y * sy;
    ctx.fillStyle = 'rgba(22, 51, 42, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffe47a';
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#16332a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // La bàn góc trên phải bản đồ
    ctx.fillStyle = 'rgba(22, 51, 42, 0.88)';
    ctx.fillRect(w - 58, 10, 48, 22);
    ctx.fillStyle = '#ffe7b3';
    ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B ▲', w - 34, 25);
  }
}
