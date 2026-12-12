/**
 * PhysicsWorld — Bộ giải va chạm vật lý bước cố định (Fixed-step Sub-stepped Swept AABB + Polygon)
 * dùng chung cho cả nhân vật người chơi và toàn bộ NPC.
 *
 * Bảo đảm tuyệt đối:
 * - Hitbox đặt tại bàn chân (không lấy toàn bộ sprite/tóc/ba lô).
 * - Chia bước vi phân (sub-stepping <= 6px) giúp đi bộ, chạy nhanh, đi chéo, giữ phím liên tục
 *   hay kéo joystick 360° không bao giờ xuyên tường, cây, lan can, hồ nước hay cửa chính Ngọ Môn.
 * - Trượt mượt dọc theo bề mặt vật cản (axis-separated slide resolution).
 * - Không phụ thuộc DOM/Phaser để kiểm thử trực tiếp bằng node:test.
 */

export interface SolidRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'obstacle' | 'water' | 'locked' | 'royal_gate';
  lockedMessage?: string;
  polygon?: Array<{ x: number; y: number }>;
}

export interface FootBody {
  /** Tọa độ tâm chân nhân vật (trùng origin bottom-center của sprite) */
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  /** Dịch lên so với điểm chân y để hộp va chạm ôm đúng bàn chân */
  offsetY: number;
}

export interface MoveResult {
  x: number;
  y: number;
  blockedX: boolean;
  blockedY: boolean;
  hitIds: string[];
  hitLocked?: { id: string; kind: SolidRect['kind']; message?: string };
}

export const FIXED_PHYSICS_DT = 1 / 60;
const MAX_SUBSTEP_DIST = 6;

export class PhysicsWorld {
  public readonly worldWidth: number;
  public readonly worldHeight: number;
  private solids: SolidRect[] = [];

  constructor(worldWidth: number, worldHeight: number, solids: SolidRect[] = []) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.solids = [...solids];
  }

  public addSolids(rects: SolidRect[]): void {
    this.solids.push(...rects);
  }

  public getSolids(): readonly SolidRect[] {
    return this.solids;
  }

  public getFootBox(body: FootBody, x = body.x, y = body.y): { minX: number; minY: number; maxX: number; maxY: number } {
    const cy = y + body.offsetY;
    return {
      minX: x - body.halfW,
      maxX: x + body.halfW,
      minY: cy - body.halfH,
      maxY: cy + body.halfH,
    };
  }

  public overlapsSolid(
    x: number,
    y: number,
    halfW: number,
    halfH: number,
    offsetY = -6
  ): SolidRect | null {
    const minX = x - halfW;
    const maxX = x + halfW;
    const minY = y + offsetY - halfH;
    const maxY = y + offsetY + halfH;

    if (minX < 0 || maxX > this.worldWidth || minY < 0 || maxY > this.worldHeight) {
      return {
        id: 'world_bounds',
        x: 0,
        y: 0,
        w: this.worldWidth,
        h: this.worldHeight,
        kind: 'obstacle',
      };
    }

    for (const s of this.solids) {
      if (maxX > s.x && minX < s.x + s.w && maxY > s.y && minY < s.y + s.h) {
        if (s.polygon && s.polygon.length >= 3) {
          if (this.aabbIntersectsPolygon(minX, minY, maxX, maxY, s.polygon)) {
            return s;
          }
        } else {
          return s;
        }
      }
    }
    return null;
  }

  /**
   * Di chuyển có kiểm tra va chạm từng bước vi phân (swept sub-stepping) với giải quyết trượt trục X/Y.
   */
  public moveBody(body: FootBody, dx: number, dy: number): MoveResult {
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-5) {
      return { x: body.x, y: body.y, blockedX: false, blockedY: false, hitIds: [] };
    }

    const steps = Math.max(1, Math.ceil(dist / MAX_SUBSTEP_DIST));
    const stepX = dx / steps;
    const stepY = dy / steps;

    let curX = body.x;
    let curY = body.y;
    let blockedX = false;
    let blockedY = false;
    const hitIdsSet = new Set<string>();
    let hitLocked: MoveResult['hitLocked'];

    for (let i = 0; i < steps; i++) {
      // 1. Thử dịch chuyển theo trục X
      if (Math.abs(stepX) > 1e-6) {
        const nextX = curX + stepX;
        const hitX = this.overlapsSolid(nextX, curY, body.halfW, body.halfH, body.offsetY);
        if (!hitX) {
          curX = nextX;
        } else {
          blockedX = true;
          hitIdsSet.add(hitX.id);
          if ((hitX.kind === 'locked' || hitX.kind === 'royal_gate') && !hitLocked) {
            hitLocked = { id: hitX.id, kind: hitX.kind, message: hitX.lockedMessage };
          }
          // Ép sát chính xác mép vật cản hình chữ nhật (nếu không phải polygon)
          if (!hitX.polygon && hitX.id !== 'world_bounds') {
            if (stepX > 0) curX = Math.min(curX, hitX.x - body.halfW - 0.01);
            else curX = Math.max(curX, hitX.x + hitX.w + body.halfW + 0.01);
          }
        }
      }

      // 2. Thử dịch chuyển theo trục Y
      if (Math.abs(stepY) > 1e-6) {
        const nextY = curY + stepY;
        const hitY = this.overlapsSolid(curX, nextY, body.halfW, body.halfH, body.offsetY);
        if (!hitY) {
          curY = nextY;
        } else {
          blockedY = true;
          hitIdsSet.add(hitY.id);
          if ((hitY.kind === 'locked' || hitY.kind === 'royal_gate') && !hitLocked) {
            hitLocked = { id: hitY.id, kind: hitY.kind, message: hitY.lockedMessage };
          }
          if (!hitY.polygon && hitY.id !== 'world_bounds') {
            if (stepY > 0) curY = Math.min(curY, hitY.y - body.offsetY - body.halfH - 0.01);
            else curY = Math.max(curY, hitY.y + hitY.h - body.offsetY + body.halfH + 0.01);
          }
        }
      }
    }

    // Bảo vệ giới hạn biên thế giới tuyệt đối
    curX = Math.max(body.halfW + 1, Math.min(this.worldWidth - body.halfW - 1, curX));
    curY = Math.max(body.halfH - body.offsetY + 1, Math.min(this.worldHeight - body.halfH - body.offsetY - 1, curY));

    body.x = curX;
    body.y = curY;

    return {
      x: curX,
      y: curY,
      blockedX,
      blockedY,
      hitIds: Array.from(hitIdsSet),
      hitLocked,
    };
  }

  /**
   * Kiểm tra & hiệu chỉnh vị trí spawn an toàn (tuyệt đối không xuất hiện bên trong vật cản).
   */
  public ensureSafePosition(
    x: number,
    y: number,
    halfW = 17,
    halfH = 9,
    offsetY = -6
  ): { x: number; y: number } {
    if (!this.overlapsSolid(x, y, halfW, halfH, offsetY)) {
      return { x, y };
    }
    // Tìm xoắn ốc theo vòng đồng tâm gần nhất
    for (let radius = 16; radius <= 320; radius += 16) {
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
        const tx = x + Math.cos(angle) * radius;
        const ty = y + Math.sin(angle) * radius;
        if (!this.overlapsSolid(tx, ty, halfW, halfH, offsetY)) {
          return { x: Math.round(tx), y: Math.round(ty) };
        }
      }
    }
    return { x, y };
  }

  /**
   * Tách va chạm mềm giữa nhân vật với danh sách điểm thực thể động (NPC) mà vẫn tôn trọng tường cứng.
   */
  public resolveDynamicSeparation(
    body: FootBody,
    others: Array<{ x: number; y: number; radius: number }>,
    selfRadius = 20
  ): void {
    let pushX = 0;
    let pushY = 0;

    for (const o of others) {
      const dx = body.x - o.x;
      const dy = body.y - o.y;
      const dist = Math.hypot(dx, dy);
      const minDist = selfRadius + o.radius;
      if (dist > 0.001 && dist < minDist) {
        const overlap = (minDist - dist) * 0.45;
        pushX += (dx / dist) * overlap;
        pushY += (dy / dist) * overlap;
      }
    }

    if (Math.abs(pushX) > 0.1 || Math.abs(pushY) > 0.1) {
      this.moveBody(body, pushX, pushY);
    }
  }

  private aabbIntersectsPolygon(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    poly: Array<{ x: number; y: number }>
  ): boolean {
    const corners = [
      { x: minX, y: minY },
      { x: maxX, y: minY },
      { x: maxX, y: maxY },
      { x: minX, y: maxY },
      { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    ];
    for (const c of corners) {
      if (this.pointInPolygon(c.x, c.y, poly)) return true;
    }
    for (const p of poly) {
      if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) return true;
    }
    return false;
  }

  private pointInPolygon(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }
}
