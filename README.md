# Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)

Trò chơi nhập vai phiêu lưu khám phá giáo dục 2D vẽ tay cao cấp về di sản văn hóa và các công trình lịch sử Cố đô Huế, dành cho học sinh THCS (11–15 tuổi).

## Công nghệ sử dụng
- **Game Engine:** Phaser 3.87 (WebGL + Canvas fallback), khung hình tham chiếu `1920 × 1080` co giãn đáp ứng 16:9
- **Ngôn ngữ & Build:** TypeScript (`strict: true`), Vite 6
- **Lưu trữ cục bộ:** IndexedDB (`idb`)
- **Kiểm thử tự động:** Vitest (unit tests) & Playwright (browser smoke tests)

## Tiến độ hiện tại
- **Giai đoạn 01:** Hoàn thiện trọn bộ 7 tài liệu quy hoạch trong `docs/` và `PROJECT_INSTRUCTIONS.md`.
- **Giai đoạn 02:** Sản xuất & kiểm duyệt trực quan Gói Mỹ thuật 2D đợt 1 cho Chương 01: Hoàng thành Huế (10 nhóm tài nguyên, Mockup bối cảnh, Visual Preview Sheet & pipeline tách lớp PNG trong suốt `tools/process_art_pack.ps1`).
- **Giai đoạn 03:** Triển khai nền tảng Engine Phaser 3 theo cấu trúc module (8 Scene: Boot, Loading, MainMenu, CharacterSelect, TestExploration, HUD, Pause, Settings), vượt qua build production, Vitest và Playwright smoke tests (0 lỗi console).

## Chạy dự án cục bộ
```bash
npm install
npm run dev
```

## Build & Kiểm thử
```bash
npm run build
npm run test:unit
npm run test:e2e
```
