import type { AdminPlayerRow } from '../services/UnifiedDataService';
import type { LearningResultEntry } from '../systems/SaveSystem';

/**
 * Chuẩn hóa ô dữ liệu CSV theo RFC 4180 và chống công thức độc hại (CSV Formula Injection).
 */
export function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  // Ngăn chặn CSV injection khi mở bằng Excel (=, +, -, @ ở đầu ô)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Tạo chuỗi CSV chuẩn UTF-8 BOM (\uFEFF) hiển thị đúng hoàn toàn tiếng Việt có dấu trên Excel.
 */
export function buildCsvDocument(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function buildPlayersCsv(players: AdminPlayerRow[]): string {
  const headers = [
    'Mã người chơi',
    'Tên hiển thị',
    'Giới tính',
    'Trạng thái',
    'Khu vực hiện tại',
    'Nhiệm vụ hoàn thành',
    'Địa điểm đã khám phá',
    'Điểm trung bình (%)',
    'Thời lượng chơi (phút)',
    'Lần hoạt động gần nhất',
  ];
  const rows = players.map((p) => [
    p.playerId,
    p.displayName,
    p.characterGender === 'female' ? 'Nữ' : 'Nam',
    p.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa',
    p.currentLocation,
    p.completedQuestsCount,
    p.exploredLocationsCount,
    p.averageScore,
    Math.round((p.totalPlaySeconds || 0) / 60),
    p.lastPlayedAt,
  ]);
  return buildCsvDocument(headers, rows);
}

export function buildLearningResultsCsv(results: LearningResultEntry[]): string {
  const headers = [
    'Mã kết quả',
    'Mã người chơi',
    'Tên người chơi',
    'Khu vực / Địa điểm',
    'Nhiệm vụ',
    'Hoạt động học tập',
    'Điểm đạt được',
    'Điểm tối đa',
    'Tỷ lệ (%)',
    'Số lần thử',
    'Thời gian hoàn thành',
  ];
  const rows = results.map((r) => [
    r.resultId,
    r.playerId,
    r.displayName,
    r.locationId,
    r.questId || '',
    r.activityType,
    r.score,
    r.maxScore,
    r.maxScore > 0 ? Math.round((r.score / r.maxScore) * 100) : 0,
    r.attempts,
    r.completedAt,
  ]);
  return buildCsvDocument(headers, rows);
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
