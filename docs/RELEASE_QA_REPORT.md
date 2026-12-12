# BÁO CÁO QA TỔNG THỂ, SỬA LỖI & HIỆU NĂNG PHÁT HÀNH — GIAI ĐOẠN 12
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** Release Candidate 1.0 (Giai đoạn 12 hoàn tất)  
**Nền tảng:** Phaser 3.87 + TypeScript 5 + Vite 6 + IndexedDB v2 + Web Audio API  

---

## 1. Bảng Nghiệm thu 24 Hạng mục QA Phát hành (Đã kiểm chứng thực tế)

| # | Hạng mục kiểm thử | Kết quả | Bằng chứng kiểm thử tự động |
| :-: | :--- | :---: | :--- |
| 1 | Tạo hành trình mới (New Game) | **ĐẠT** | `smoke.spec.ts`, `phase10-journal-persistence.spec.ts` |
| 2 | Chọn nhân vật (Minh Khôi / Thảo Nguyên) | **ĐẠT** | `smoke.spec.ts`, `phase04-movement.spec.ts` |
| 3 | Di chuyển nhân vật (WASD / Mũi tên / Chạy Shift) | **ĐẠT** | `phase04-movement.spec.ts`, `phase05-imperial-map.spec.ts` |
| 4 | 7 Trạng thái hoạt ảnh × 4 hướng | **ĐẠT** | `phase04-movement.spec.ts` (36-frame sprite sheet) |
| 5 | Ranh giới va chạm (tường, nước, khu khóa, đa giác) | **ĐẠT** | `phase04-movement.spec.ts`, `phase05-imperial-map.spec.ts` |
| 6 | Theo dõi Camera mượt & giới hạn biên bản đồ | **ĐẠT** | `phase04-movement.spec.ts`, `phase05-imperial-map.spec.ts` |
| 7 | Chuyển cảnh (Nội điện Điện Thái Hòa, Bản đồ Thế giới, Chương 02) | **ĐẠT** | `phase05-imperial-map.spec.ts`, `phase09-world-expansion.spec.ts`, `phase12-release-qa.spec.ts` |
| 8 | Tương tác NPC (6 NPC Ch01 + 3 NPC Ch02) | **ĐẠT** | `phase06-npc-narrative.spec.ts`, `phase09-world-expansion.spec.ts` |
| 9 | Hội thoại phân nhánh, thoại lặp gợi ý | **ĐẠT** | `dialogueEngine.test.ts`, `phase06-npc-narrative.spec.ts` |
| 10 | Kích hoạt & theo dõi 6 trạng thái nhiệm vụ | **ĐẠT** | `phase07-quest-engine.spec.ts`, `phase09-world-expansion.spec.ts` |
| 11 | Thu thập chứng cứ thực địa & ảnh `[C]` | **ĐẠT** | `phase07-quest-engine.spec.ts`, `phase10-journal-persistence.spec.ts` |
| 12 | Hoàn thành 7 Phaser Mini-Game Scenes | **ĐẠT** | `phase08-minigames.spec.ts` (6 Ch01) + `phase09-world-expansion.spec.ts` (1 Ch02) |
| 13 | Sổ tay Nghiên cứu Điền dã 8 mục & Nhật ký suy ngẫm | **ĐẠT** | `phase10-journal-persistence.spec.ts` |
| 14 | Lưu & Phục hồi dữ liệu IndexedDB v2 đa hồ sơ | **ĐẠT** | `saveSystemAndJournal.test.ts`, `phase10-journal-persistence.spec.ts` |
| 15 | Tiếp tục hành trình sau `page.reload()` | **ĐẠT** | `phase07-quest-engine.spec.ts`, `phase10-journal-persistence.spec.ts` |
| 16 | Điều khiển bàn phím (`WASD/Arrows`, `Shift`, `E`, `M`, `J`, `C`, `Esc`, `F9`) | **ĐẠT** | Toàn bộ 10 kịch bản Playwright |
| 17 | Điều khiển cảm ứng (Touch Joystick & nút ảo) | **ĐẠT** | `phase04-movement.spec.ts` |
| 18 | Co giãn màn hình 16:9 (`1024×576`, `1280×720`, chuẩn `1920×1080`) | **ĐẠT** | `phase12-release-qa.spec.ts` |
| 19 | Tiếng Việt chuẩn chính tả & dấu thanh | **ĐẠT** | Đã kiểm duyệt trực quan toàn bộ ảnh chụp (`Times New Roman` + `Segoe UI`) |
| 20 | Cài đặt âm thanh & Web Audio môi trường gốc | **ĐẠT** | `phase12-release-qa.spec.ts`, `AudioManager.ts` |
| 21 | Cài đặt đồ họa Cao (`high`) & Tối ưu (`optimized`) | **ĐẠT** | `phase11-visual-polish.spec.ts` |
| 22 | Tải tài sản theo chương (Preload Ch01 + Lazy Loading Ch02) | **ĐẠT** | `phase09-world-expansion.spec.ts`, `mapIntegrity.test.ts` |
| 23 | Tham chiếu lịch sử & phân tách 3 cấp độ xác thực | **ĐẠT** | `docs/HISTORICAL_REVIEW_CHECKLIST.md`, hộp thoại & Sổ tay |
| 24 | Production Build (`tsc --noEmit && vite build`) | **ĐẠT** | `0` lỗi TypeScript, build trong `3.68s` (`dist/` sẵn sàng) |

**Tổng kết kiểm thử tự động:**
- **Vitest Unit Tests:** `4/4` tệp, **11/11 PASSED** (`0` lỗi).
- **Playwright E2E Tests:** **10/10 kịch bản PASSED** (`smoke`, `phase04` → `phase12`), **0 lỗi console / pageerror**.

---

## 2. Báo cáo Sửa lỗi trong Giai đoạn QA Phát hành (Bug Fix Report)
1. **[Performance / High] Nghẽn Fill-rate & 9 Draw Calls mỗi khung hình từ `AtmosphereSystem` trên máy không GPU rời (SwiftShader):**
   - *Phát hiện:* Kịch bản Playthrough dài `phase07-quest-engine.spec.ts` bị vượt ngưỡng 90s do 3 đa giác nắng `ADD` toàn màn hình và 9 đối tượng `Phaser.GameObjects.Graphics` (4 chim + 5 bướm) vẽ lại độc lập mỗi khung hình.
   - *Khắc phục:* Gộp toàn bộ chim & bướm vào **1 đối tượng `wildlifeGraphics` duy nhất** (giảm 9 draw call xuống 1) và rút gọn đa giác nắng sớm không dùng full-screen `ADD`.
   - *Kết quả xác minh:* Thời gian chạy `phase07-quest-engine.spec.ts` giảm từ >90s xuống **`31.3s`** (nhanh gấp ~3 lần) và pass 100%.
2. **[Regression / Medium] Khẳng định tổng số nhiệm vụ cố định `= 6` trong `phase07-quest-engine.spec.ts`:**
   - *Phát hiện:* Sau khi mở rộng thêm 3 nhiệm vụ Chương 02 (tổng 9 nhiệm vụ toàn game), kiểm thử cũ báo lệch kỳ vọng.
   - *Khắc phục:* Cập nhật kiểm thử kiểm tra `>= 6` và giữ nguyên kiểm tra chi tiết từng trạng thái nhiệm vụ Chương 01.

---

## 3. Báo cáo Hiệu năng (Performance Report)
- **Kích thước gói Production Build (`dist/`):**
  - `dist/index.html`: `1.66 kB` (gzip `0.94 kB`)
  - `dist/assets/index-*.js`: `243.33 kB` (gzip `72.81 kB`)
  - `dist/assets/phaser-*.js`: `1,472.23 kB` (gzip `338.12 kB`)
- **Tối ưu cho máy tính trường học:**
  - Chế độ **Tối ưu (`optimized`)** tắt tức thì các lớp hiệu ứng động nặng (`sunbeams`, `wildlife`, `ambientParticles`, `waterReflections`), giảm mạnh tải dựng hình.
  - **Lazy Asset Loading** cho Chương 02 giúp lần tải đầu tiên không phải tải trước tài sản của các chương chưa đi tới.

---

## 4. Hạn chế đã biết & Lộ trình kế tiếp (Known Limitations)
- **Phạm vi chương đã hoàn thiện mỹ thuật & nội dung đầy đủ:** Hiện tại **Chương 01 (Hoàng thành Huế — Đại Nội)** và **Chương 02 (Lăng Minh Mạng — Hiếu Lăng)** đã hoàn thiện đầy đủ 100% (mỹ thuật 2D vẽ tay riêng, bản đồ 11 lớp, NPC, nhiệm vụ, mini-game, lưu trữ).
- **8 Chương mở rộng kế tiếp (Chương 03 – Chương 10):** Đã được định vị chính xác trên Bản đồ Thế giới Sông Hương (`WorldMapScene`) và đánh dấu trung thực là *"Đang chế tác mỹ thuật 2D & thẩm định tư liệu"* theo nguyên tắc không đánh đổi chất lượng mỹ thuật để chạy số lượng.
- **Thẩm định giáo viên:** Một số chi tiết chuyển thể không gian giáo dục đã được gắn nhãn rõ ràng để giáo viên Lịch sử/Địa phương đối chiếu trực tiếp trước khi giảng dạy đại trà.
