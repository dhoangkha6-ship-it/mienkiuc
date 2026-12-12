import type { PhysicsWorld } from '../collision/PhysicsWorld';

export interface NavPoint {
  x: number;
  y: number;
}

/**
 * NavGrid — Lưới điều hướng dùng chung cho cả NPC AI lẫn chỉ đường bản đồ Hoàng cung Huế.
 * Xây dựng trực tiếp từ cùng dữ liệu PhysicsWorld (đồng bộ 100% với tường, hồ nước,
 * công trình và quy tắc chặn cửa chính Ngọ Môn).
 *
 * Thuật toán: A* 8 hướng chống cắt góc (no corner cutting) + tối ưu tuyến bằng kiểm tra tầm nhìn thẳng.
 */
export class NavGrid {
  public readonly cellSize: number;
  public readonly cols: number;
  public readonly rows: number;
  private readonly blocked: Uint8Array;
  private readonly physics: PhysicsWorld;
  private readonly clearanceHalfW: number;
  private readonly clearanceHalfH: number;

  constructor(physics: PhysicsWorld, cellSize = 40, clearanceHalfW = 16, clearanceHalfH = 12) {
    this.physics = physics;
    this.cellSize = cellSize;
    this.clearanceHalfW = clearanceHalfW;
    this.clearanceHalfH = clearanceHalfH;
    this.cols = Math.ceil(physics.worldWidth / cellSize);
    this.rows = Math.ceil(physics.worldHeight / cellSize);
    this.blocked = new Uint8Array(this.cols * this.rows);

    for (let gy = 0; gy < this.rows; gy++) {
      const wy = gy * cellSize + cellSize / 2;
      for (let gx = 0; gx < this.cols; gx++) {
        const wx = gx * cellSize + cellSize / 2;
        const hit = physics.overlapsSolid(wx, wy, clearanceHalfW, clearanceHalfH, 0);
        if (hit) {
          this.blocked[gy * this.cols + gx] = 1;
        }
      }
    }
  }

  public isCellWalkable(gx: number, gy: number): boolean {
    if (gx < 0 || gy < 0 || gx >= this.cols || gy >= this.rows) return false;
    return this.blocked[gy * this.cols + gx] === 0;
  }

  public isWorldPointWalkable(x: number, y: number): boolean {
    const gx = Math.floor(x / this.cellSize);
    const gy = Math.floor(y / this.cellSize);
    return this.isCellWalkable(gx, gy);
  }

  public worldToCell(x: number, y: number): { gx: number; gy: number } {
    return {
      gx: Math.max(0, Math.min(this.cols - 1, Math.floor(x / this.cellSize))),
      gy: Math.max(0, Math.min(this.rows - 1, Math.floor(y / this.cellSize))),
    };
  }

  public cellToWorld(gx: number, gy: number): NavPoint {
    return {
      x: gx * this.cellSize + this.cellSize / 2,
      y: gy * this.cellSize + this.cellSize / 2,
    };
  }

  public findNearestWalkableCell(x: number, y: number): { gx: number; gy: number } | null {
    const start = this.worldToCell(x, y);
    if (this.isCellWalkable(start.gx, start.gy)) return start;

    for (let r = 1; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = start.gx + dx;
          const ny = start.gy + dy;
          if (this.isCellWalkable(nx, ny)) {
            return { gx: nx, gy: ny };
          }
        }
      }
    }
    return null;
  }

  /**
   * Tìm đường đi hợp lệ bằng A* 8 hướng, tuyệt đối không xuyên tường, hồ nước hay cửa chính Ngọ Môn.
   */
  public findPath(startX: number, startY: number, goalX: number, goalY: number, smooth = true): NavPoint[] {
    const startCell = this.findNearestWalkableCell(startX, startY);
    const goalCell = this.findNearestWalkableCell(goalX, goalY);
    if (!startCell || !goalCell) return [];

    const total = this.cols * this.rows;
    const startIdx = startCell.gy * this.cols + startCell.gx;
    const goalIdx = goalCell.gy * this.cols + goalCell.gx;
    if (startIdx === goalIdx) {
      return [this.cellToWorld(goalCell.gx, goalCell.gy)];
    }

    const gScore = new Float32Array(total);
    gScore.fill(1e9);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);

    // Binary min-heap gọn nhẹ cho A* tốc độ dưới 1ms
    const heapIdx: number[] = [];
    const heapF: number[] = [];

    const pushHeap = (idx: number, f: number) => {
      heapIdx.push(idx);
      heapF.push(f);
      let i = heapIdx.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heapF[parent] <= heapF[i]) break;
        [heapIdx[parent], heapIdx[i]] = [heapIdx[i], heapIdx[parent]];
        [heapF[parent], heapF[i]] = [heapF[i], heapF[parent]];
        i = parent;
      }
    };

    const popHeap = (): number => {
      const top = heapIdx[0];
      const lastI = heapIdx.pop()!;
      const lastF = heapF.pop()!;
      if (heapIdx.length > 0) {
        heapIdx[0] = lastI;
        heapF[0] = lastF;
        let i = 0;
        while (true) {
          const left = i * 2 + 1;
          const right = i * 2 + 2;
          let smallest = i;
          if (left < heapIdx.length && heapF[left] < heapF[smallest]) smallest = left;
          if (right < heapIdx.length && heapF[right] < heapF[smallest]) smallest = right;
          if (smallest === i) break;
          [heapIdx[i], heapIdx[smallest]] = [heapIdx[smallest], heapIdx[i]];
          [heapF[i], heapF[smallest]] = [heapF[smallest], heapF[i]];
          i = smallest;
        }
      }
      return top;
    };

    const heuristic = (gx: number, gy: number) => {
      const dx = Math.abs(gx - goalCell.gx);
      const dy = Math.abs(gy - goalCell.gy);
      return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };

    gScore[startIdx] = 0;
    pushHeap(startIdx, heuristic(startCell.gx, startCell.gy));

    const dirs: Array<[number, number, number]> = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [-1, -1, Math.SQRT2],
    ];

    let found = false;
    while (heapIdx.length > 0) {
      const cur = popHeap();
      if (cur === goalIdx) {
        found = true;
        break;
      }
      if (closed[cur]) continue;
      closed[cur] = 1;

      const cx = cur % this.cols;
      const cy = (cur - cx) / this.cols;
      const curG = gScore[cur];

      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!this.isCellWalkable(nx, ny)) continue;

        // Chống cắt góc khi đi chéo
        if (dx !== 0 && dy !== 0) {
          if (!this.isCellWalkable(cx + dx, cy) || !this.isCellWalkable(cx, cy + dy)) {
            continue;
          }
        }

        const nIdx = ny * this.cols + nx;
        if (closed[nIdx]) continue;

        const tentativeG = curG + cost;
        if (tentativeG < gScore[nIdx]) {
          gScore[nIdx] = tentativeG;
          cameFrom[nIdx] = cur;
          pushHeap(nIdx, tentativeG + heuristic(nx, ny));
        }
      }
    }

    if (!found) return [];

    const raw: NavPoint[] = [];
    let trace = goalIdx;
    while (trace !== -1) {
      const tx = trace % this.cols;
      const ty = (trace - tx) / this.cols;
      raw.push(this.cellToWorld(tx, ty));
      trace = cameFrom[trace];
    }
    raw.reverse();

    if (!smooth || raw.length <= 2) return raw;
    return this.smoothPath(raw);
  }

  /**
   * Kiểm tra đoạn thẳng nối 2 điểm có hoàn toàn thông thoáng (không cắt qua bất kỳ collider nào).
   */
  public hasLineOfSight(a: NavPoint, b: NavPoint): boolean {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(2, Math.ceil(dist / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      if (this.physics.overlapsSolid(px, py, this.clearanceHalfW, this.clearanceHalfH, 0)) {
        return false;
      }
    }
    return true;
  }

  private smoothPath(points: NavPoint[]): NavPoint[] {
    const smoothed: NavPoint[] = [points[0]];
    let anchor = 0;

    while (anchor < points.length - 1) {
      let farthest = anchor + 1;
      for (let i = points.length - 1; i > anchor + 1; i--) {
        if (this.hasLineOfSight(points[anchor], points[i])) {
          farthest = i;
          break;
        }
      }
      smoothed.push(points[farthest]);
      anchor = farthest;
    }

    return smoothed;
  }
}
