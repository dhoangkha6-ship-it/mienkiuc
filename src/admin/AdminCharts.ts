import { PALACE_BUILDINGS, PALACE_WORLD_HEIGHT, PALACE_WORLD_WIDTH } from '../engine/world/ImperialPalaceData';
import type { AdminPlayerRow } from '../services/UnifiedDataService';
import type { LearningResultEntry } from '../systems/SaveSystem';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderEmptyChart(title: string, hint: string): string {
  return `
    <div class="adm-chart-card">
      <div class="adm-chart-title">${esc(title)}</div>
      <div class="adm-chart-empty">
        <div class="adm-chart-empty-dot"></div>
        <p>${esc(hint)}</p>
      </div>
    </div>
  `;
}

/**
 * Biểu đồ 1: Số người chơi tham gia theo ngày (7 ngày gần nhất có dữ liệu).
 */
export function renderParticipationChart(players: AdminPlayerRow[]): string {
  const title = 'Người chơi tham gia theo ngày';
  if (players.length === 0) {
    return renderEmptyChart(title, 'Chưa có dữ liệu người chơi thực tế. Khi người chơi tạo nhân vật, biểu đồ sẽ tự động hiển thị.');
  }

  const byDay = new Map<string, number>();
  for (const p of players) {
    const day = (p.createdAt || p.lastPlayedAt || '').slice(0, 10) || 'Hôm nay';
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const entries = Array.from(byDay.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
  const maxVal = Math.max(1, ...entries.map((e) => e[1]));

  const w = 440;
  const h = 190;
  const padL = 36;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const points = entries.map(([, val], idx) => {
    const x = entries.length === 1 ? padL + plotW / 2 : padL + (idx / (entries.length - 1)) * plotW;
    const y = padT + plotH - (val / maxVal) * plotH;
    return { x, y, val, label: entries[idx][0].slice(5) };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area =
    points.length > 1
      ? `${padL},${padT + plotH} ${polyline} ${points[points.length - 1].x.toFixed(1)},${padT + plotH}`
      : '';

  return `
    <div class="adm-chart-card">
      <div class="adm-chart-title">${esc(title)}</div>
      <svg viewBox="0 0 ${w} ${h}" class="adm-svg-chart" role="img" aria-label="${esc(title)}">
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#d9ccb1" stroke-width="1"/>
        <line x1="${padL}" y1="${padT + plotH / 2}" x2="${w - padR}" y2="${padT + plotH / 2}" stroke="#ece2cd" stroke-dasharray="3 3"/>
        ${area ? `<polygon points="${area}" fill="rgba(49,91,77,0.14)"/>` : ''}
        ${points.length > 1 ? `<polyline points="${polyline}" fill="none" stroke="#315B4D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${points
          .map(
            (p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#E4C18C" stroke="#315B4D" stroke-width="2"/>
          <text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1E3A30">${p.val}</text>
          <text x="${p.x.toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="10" fill="#5b6d64">${esc(p.label)}</text>
        `
          )
          .join('')}
      </svg>
    </div>
  `;
}

/**
 * Biểu đồ 2: Tỷ lệ hoàn thành nhiệm vụ theo mã nhiệm vụ.
 */
export function renderQuestCompletionChart(players: AdminPlayerRow[]): string {
  const title = 'Tỷ lệ hoàn thành nhiệm vụ';
  if (players.length === 0) {
    return renderEmptyChart(title, 'Chưa có tiến trình nhiệm vụ nào được ghi nhận.');
  }

  const questCounts = new Map<string, number>();
  for (const p of players) {
    for (const [qId, q] of Object.entries(p.questProgress ?? {})) {
      if (q.status === 'completed') {
        questCounts.set(qId, (questCounts.get(qId) ?? 0) + 1);
      }
    }
  }
  const items = Array.from(questCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  if (items.length === 0) {
    return renderEmptyChart(title, 'Người chơi đang khám phá, chưa có nhiệm vụ nào hoàn tất.');
  }

  return `
    <div class="adm-chart-card">
      <div class="adm-chart-title">${esc(title)}</div>
      <div class="adm-hbar-list">
        ${items
          .map(([qId, count]) => {
            const pct = Math.min(100, Math.round((count / players.length) * 100));
            return `
              <div class="adm-hbar-row">
                <div class="adm-hbar-meta">
                  <span>${esc(qId)}</span>
                  <strong>${pct}% (${count}/${players.length})</strong>
                </div>
                <div class="adm-hbar-track">
                  <div class="adm-hbar-fill" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

/**
 * Biểu đồ 3: Địa điểm di sản được ghé thăm nhiều nhất.
 */
export function renderTopLocationsChart(players: AdminPlayerRow[]): string {
  const title = 'Địa điểm được khám phá nhiều nhất';
  if (players.length === 0) {
    return renderEmptyChart(title, 'Chưa có lượt tham quan địa điểm nào.');
  }

  const locCounts = new Map<string, number>();
  for (const p of players) {
    for (const loc of p.exploredLocations ?? []) {
      const label = loc.zoneLabel || loc.zoneId;
      locCounts.set(label, (locCounts.get(label) ?? 0) + 1);
    }
  }
  const items = Array.from(locCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (items.length === 0) {
    return renderEmptyChart(title, 'Chưa ghi nhận lượt ghé thăm khu vực cụ thể.');
  }

  const maxVal = Math.max(1, ...items.map((i) => i[1]));
  return `
    <div class="adm-chart-card">
      <div class="adm-chart-title">${esc(title)}</div>
      <div class="adm-hbar-list">
        ${items
          .map(([label, count]) => {
            const pct = Math.round((count / maxVal) * 100);
            return `
              <div class="adm-hbar-row">
                <div class="adm-hbar-meta">
                  <span>${esc(label)}</span>
                  <strong>${count} lượt</strong>
                </div>
                <div class="adm-hbar-track">
                  <div class="adm-hbar-fill adm-hbar-moss" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

/**
 * Biểu đồ 4: Phân bố điểm số hoạt động học tập.
 */
export function renderScoreDistributionChart(results: LearningResultEntry[]): string {
  const title = 'Phân bố kết quả học tập';
  if (results.length === 0) {
    return renderEmptyChart(title, 'Chưa có bài làm hoặc mini-game nào được nộp.');
  }

  const buckets = [
    { label: '0–49%', min: 0, max: 49, count: 0 },
    { label: '50–69%', min: 50, max: 69, count: 0 },
    { label: '70–84%', min: 70, max: 84, count: 0 },
    { label: '85–100%', min: 85, max: 100, count: 0 },
  ];
  for (const r of results) {
    const pct = r.maxScore > 0 ? Math.round((r.score / r.maxScore) * 100) : 0;
    const b = buckets.find((bk) => pct >= bk.min && pct <= bk.max) ?? buckets[buckets.length - 1];
    b.count++;
  }
  const maxVal = Math.max(1, ...buckets.map((b) => b.count));

  const w = 440;
  const h = 190;
  const padL = 28;
  const padB = 34;
  const padT = 22;
  const barW = 68;
  const gap = 32;
  const plotH = h - padT - padB;

  return `
    <div class="adm-chart-card">
      <div class="adm-chart-title">${esc(title)}</div>
      <svg viewBox="0 0 ${w} ${h}" class="adm-svg-chart" role="img" aria-label="${esc(title)}">
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - 20}" y2="${padT + plotH}" stroke="#d9ccb1" stroke-width="1"/>
        ${buckets
          .map((b, idx) => {
            const x = padL + 16 + idx * (barW + gap);
            const barH = Math.max(4, (b.count / maxVal) * plotH);
            const y = padT + plotH - barH;
            const fill = idx === 3 ? '#315B4D' : idx === 2 ? '#677E63' : '#C89E55';
            return `
              <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${fill}"/>
              <text x="${x + barW / 2}" y="${(y - 7).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1E3A30">${b.count}</text>
              <text x="${x + barW / 2}" y="${h - 12}" text-anchor="middle" font-size="10.5" fill="#5b6d64">${b.label}</text>
            `;
          })
          .join('')}
      </svg>
    </div>
  `;
}

/**
 * Sơ đồ tiến trình khám phá Hoàng cung Huế trực quan cho từng người chơi.
 */
export function renderPalaceProgressMapSvg(player: AdminPlayerRow): string {
  const visitedTexts = new Set(
    (player.exploredLocations ?? []).flatMap((l) => [l.zoneId.toLowerCase(), l.zoneLabel.toLowerCase()])
  );

  const w = 520;
  const h = 440;
  const sx = w / PALACE_WORLD_WIDTH;
  const sy = h / PALACE_WORLD_HEIGHT;

  const rects = PALACE_BUILDINGS.map((b) => {
    const visited =
      Array.from(visitedTexts).some(
        (t) => t.includes(b.shortName.toLowerCase()) || b.name.toLowerCase().includes(t)
      ) ||
      (player.discoveredHotspotIds ?? []).some((hid) => hid.includes(b.id.replace('bld_', '')));
    const fill = visited ? '#315B4D' : '#e6dac2';
    const stroke = visited ? '#E4C18C' : '#b7a88d';
    const textFill = visited ? '#FFF4DE' : '#4a4336';
    return `
      <g>
        <rect x="${(b.x * sx).toFixed(1)}" y="${(b.y * sy).toFixed(1)}" width="${Math.max(14, b.w * sx).toFixed(1)}" height="${Math.max(10, b.h * sy).toFixed(1)}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
        <text x="${((b.x + b.w / 2) * sx).toFixed(1)}" y="${((b.y + b.h / 2 + 3) * sy).toFixed(1)}" text-anchor="middle" font-size="7.2" font-weight="600" fill="${textFill}">${esc(b.shortName)}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="adm-palace-svg" role="img" aria-label="Bản đồ tiến trình Hoàng cung Huế">
      <rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="10" fill="#f7efdd" stroke="#c8b896" stroke-width="2"/>
      <rect x="20" y="20" width="${w - 40}" height="${h - 40}" rx="6" fill="#edf2e4" stroke="#677E63" stroke-width="1.2" stroke-dasharray="4 3"/>
      ${rects}
    </svg>
  `;
}
