import { CH01_HOTSPOTS } from '../content/ch01Data';
import { CH02_HOTSPOTS } from '../content/ch02Data';
import { CHAPTER_DESCRIPTORS } from '../content/chapters/chapterRegistry';
import type { QuestDefinition } from '../content/types';
import type { SaveSlotData } from './SaveSystem';

export interface TeacherReportData {
  generatedAt: string;
  schemaVersion: number;
  profileLabel: string;
  characterName: string;
  currentChapterTitle: string;
  exploredLocationsCount: number;
  discoveredHotspotsCount: number;
  capturedPhotosCount: number;
  completedMiniGamesCount: number;
  completedQuestsCount: number;
  totalQuestsCount: number;
  reflectionNotesCount: number;
  completedQuests: Array<{ title: string; chapterId: string; completedAt?: string }>;
  discoveredLandmarks: Array<{ name: string; summary: string }>;
  reflectionNotes: Array<{ text: string; createdAt: string }>;
  privacyNote: string;
}

const ALL_HOTSPOTS = [...CH01_HOTSPOTS, ...CH02_HOTSPOTS];

export function buildTeacherReportData(
  save: SaveSlotData,
  allQuests: QuestDefinition[]
): TeacherReportData {
  const chapter = CHAPTER_DESCRIPTORS.find((c) => c.id === save.chapterId) ?? CHAPTER_DESCRIPTORS[0];
  const completedQuests = allQuests
    .filter((q) => save.quests[q.id]?.status === 'completed')
    .map((q) => ({
      title: q.title,
      chapterId: q.chapterId,
      completedAt: save.quests[q.id]?.completedAt,
    }));

  const discoveredLandmarks = save.discoveredHotspotIds
    .map((id) => ALL_HOTSPOTS.find((h) => h.id === id))
    .filter((h): h is NonNullable<typeof h> => Boolean(h))
    .map((h) => ({ name: h.name, summary: h.summary }));

  return {
    generatedAt: new Date().toISOString(),
    schemaVersion: save.schemaVersion,
    profileLabel: save.profileLabel,
    characterName: save.characterId === 'thao_nguyen' ? 'Thảo Nguyên' : 'Minh Khôi',
    currentChapterTitle: chapter.title,
    exploredLocationsCount: save.exploredLocations.length,
    discoveredHotspotsCount: save.discoveredHotspotIds.length,
    capturedPhotosCount: save.capturedPhotos?.length ?? 0,
    completedMiniGamesCount: save.completedMiniGames?.length ?? 0,
    completedQuestsCount: completedQuests.length,
    totalQuestsCount: allQuests.length,
    reflectionNotesCount: save.reflectionNotes.length,
    completedQuests,
    discoveredLandmarks,
    reflectionNotes: save.reflectionNotes.map((n) => ({ text: n.text, createdAt: n.createdAt })),
    privacyNote:
      'Báo cáo được xuất trực tiếp từ thiết bị học sinh (IndexedDB cục bộ). Không thu thập họ tên thật, email hay gửi dữ liệu ra máy chủ bên ngoài.',
  };
}

export function renderTeacherReportHTML(report: TeacherReportData): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const questRows =
    report.completedQuests.length > 0
      ? report.completedQuests
          .map((q) => `<li><strong>${esc(q.title)}</strong> (${esc(q.chapterId)})</li>`)
          .join('\n')
      : '<li>Chưa có nhiệm vụ nào hoàn thành.</li>';

  const landmarkRows =
    report.discoveredLandmarks.length > 0
      ? report.discoveredLandmarks
          .map((l) => `<li><strong>${esc(l.name)}:</strong> ${esc(l.summary)}</li>`)
          .join('\n')
      : '<li>Chưa ghi nhận điểm khảo sát kiến trúc nào.</li>';

  const noteRows =
    report.reflectionNotes.length > 0
      ? report.reflectionNotes
          .map((n) => `<li>"${esc(n.text)}" <small>(${esc(n.createdAt.slice(0, 10))})</small></li>`)
          .join('\n')
      : '<li>Học sinh chưa ghi thêm nhật ký suy ngẫm cá nhân.</li>';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Báo cáo Học tập Di sản — Huế: Miền Ký Ức</title>
  <style>
    body { font-family: "Segoe UI", system-ui, sans-serif; max-width: 860px; margin: 32px auto; padding: 24px; background: #faf6ee; color: #2b1e16; line-height: 1.6; }
    h1 { color: #a62c2b; border-bottom: 3px solid #c99738; padding-bottom: 8px; }
    h2 { color: #2e6f56; margin-top: 24px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }
    .card { background: #fff; border: 1px solid #d4b886; border-radius: 8px; padding: 12px; }
    .privacy { margin-top: 28px; padding: 12px; background: #eef5f0; border-left: 4px solid #2e6f56; font-size: 13px; }
  </style>
</head>
<body>
  <h1>BÁO CÁO KẾT QUẢ HỌC TẬP — HUẾ: MIỀN KÝ ỨC</h1>
  <p><strong>Hồ sơ học sinh:</strong> ${esc(report.profileLabel)} &nbsp;|&nbsp; <strong>Nhân vật:</strong> ${esc(report.characterName)} &nbsp;|&nbsp; <strong>Vị trí hiện tại:</strong> ${esc(report.currentChapterTitle)}</p>
  <div class="grid">
    <div class="card"><strong>Nhiệm vụ hoàn thành:</strong><br/>${report.completedQuestsCount} / ${report.totalQuestsCount}</div>
    <div class="card"><strong>Phát hiện kiến trúc:</strong><br/>${report.discoveredHotspotsCount} điểm di sản</div>
    <div class="card"><strong>Mini-game & Ảnh tư liệu:</strong><br/>${report.completedMiniGamesCount} mini-game • ${report.capturedPhotosCount} ảnh</div>
  </div>
  <h2>1. Nhiệm vụ Giáo dục đã hoàn thành</h2>
  <ul>${questRows}</ul>
  <h2>2. Phát hiện Kiến trúc & Di tích đã khảo sát</h2>
  <ul>${landmarkRows}</ul>
  <h2>3. Nhật ký Suy ngẫm Cá nhân của Học sinh</h2>
  <ul>${noteRows}</ul>
  <div class="privacy">${esc(report.privacyNote)}</div>
</body>
</html>`;
}

export function triggerTeacherReportDownload(save: SaveSlotData, allQuests: QuestDefinition[]): TeacherReportData {
  const report = buildTeacherReportData(save, allQuests);
  const html = renderTeacherReportHTML(report);
  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_hoc_tap_${save.slotId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return report;
}
