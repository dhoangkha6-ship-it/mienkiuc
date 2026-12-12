# BÁO CÁO KIỂM TOÁN MỸ THUẬT 2D & TỐI ƯU HIỆU NĂNG — GIAI ĐOẠN 11
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Vai trò kiểm toán:** Senior Game Art Director & Technical Artist  

---

## 1. Bảng Kiểm toán 15 Tiêu chí Mỹ thuật 2D

| STT | Tiêu chí kiểm toán | Trạng thái | Nhận xét & Nâng cấp Giai đoạn 11 |
| :-: | :--- | :---: | :--- |
| 1 | **Tính xác thực kiến trúc** | Đạt | Kiến trúc Ngọ Môn – Lầu Ngũ Phụng, Điện Thái Hòa, Hiển Đức Môn, Điện Sùng Ân, Minh Lâu, Bi Đình đều vẽ tay gốc theo tư liệu Huế; phân tách rõ ràng *Chuyển thể không gian giáo dục*. |
| 2 | **Bố cục môi trường** | Đạt | Giữ trục Dũng Đạo (Chương 01) và trục Thần Đạo đối xứng (Chương 02), bổ sung lớp lá sen – nụ sen và phản chiếu mặt hồ. |
| 3 | **Độ phân giải tài sản** | Đạt | Toàn bộ tài sản vẽ tay độ phân giải cao, không dùng pixel art hay hình khối nguyên thủy làm đồ họa cuối. |
| 4 | **Tính nhất quán mỹ thuật** | Đạt | Đồng nhất phong cách sơn mài/màu nước gouache, bảng màu Huế (đỏ son, vàng cổ, xanh ngọc, ngà ấm, xanh Sông Hương, tím Huế). |
| 5 | **Tỷ lệ nhân vật** | Đạt | Tỷ lệ học sinh THCS & NPC hài hòa với cửa vòm, bậc đá, tượng Bái Đình và cây xanh. |
| 6 | **Chất lượng hoạt ảnh** | Đạt | Sprite sheet 36 khung hình (4 hướng × 7 trạng thái), dừng dứt khoát không trượt. |
| 7 | **Ánh sáng (Lighting)** | Nâng cấp | Bổ sung 3 luồng nắng sớm vàng dịu (`ADD` blend, alpha 0.04–0.07) & hào quang đèn ấm ở lối vào nghi lễ. |
| 8 | **Độ mềm bóng đổ** | Đạt | Bóng đổ tím lam mềm (`HUE_PALETTE.shadow`, alpha 0.24–0.28) đồng hướng dưới công trình, cây và đạo cụ. |
| 9 | **Sắp xếp chiều sâu (Y-Sort)** | Đạt | Tự động sắp xếp theo tọa độ `1000 + y` cho nhân vật, NPC, cây cối và công trình. |
| 10 | **Che khuất tiền cảnh** | Đạt | Lớp `08_Foreground` làm mờ mượt mái Lầu Ngũ Phụng khi nhân vật đi qua cổng vòm. |
| 11 | **Hòa sắc (Color Harmony)** | Nâng cấp | Bổ sung viền chiều sâu mềm (soft vignette) ở chế độ High giúp công trình trung tâm nổi khối rõ rệt. |
| 12 | **Typography UI tiếng Việt** | Đạt | `Times New Roman` cho tiêu đề + `Segoe UI` cho nội dung, chuẩn dấu tiếng Việt 100% ở `1920×1080`. |
| 13 | **Kể chuyện môi trường** | Nâng cấp | Chim én bay, bướm vườn ngự uyển, tán cây đung đưa, cờ bay, lá sen & nụ sen nhấp nhô, gợn phản chiếu mặt nước, cánh hoa rơi. |
| 14 | **Chuyển động Camera** | Đạt | Camera follow có độ mượt theo preset (`lerp 0.10` ở High, `0.16` ở Optimized), giới hạn biên bản đồ chuẩn xác. |
| 15 | **Chuyển cảnh & Màn hình tải** | Đạt | Fade mượt qua `CameraSystem`, chuyển cảnh đa chương minh họa key art kết hợp Lazy Loading (`ChapterTransitionScene`). |

---

## 2. Hệ thống Âm thanh Môi trường Web Audio Gốc ([AudioManager.ts](../src/engine/audio/AudioManager.ts))
Tổng hợp nguyên bản 100% bằng Web Audio API (không phụ thuộc tệp ngoài hay bản quyền bên thứ ba):
- **Gió & Nước:** Bộ lọc băng thông (bandpass) tiếng gió thoảng êm dịu.
- **Chim hót buổi sớm:** Tiếng chim 2 âm thanh thoát lặp định kỳ mỗi ~8.5 giây.
- **Âm sắc văn hóa Huế:** Giai điệu gảy thang âm **ngũ cung Việt Nam** (*Hò – Xự – Xang – Xê – Cống*) êm nhẹ mỗi ~5.5 giây.
- **Tương tác & Bước chân:** Âm bước chân, nhấn nút UI và chuông khám phá, tuân thủ đầy đủ thanh chỉnh âm lượng & tắt tiếng (`muted`).

---

## 3. Đo đạc Hiệu năng & Đối chiếu Chế độ High vs Optimized
- **Chế độ Cao (`high`):** Bật đầy đủ luồng nắng sớm, hào quang đèn, bướm, chim én, phản chiếu mặt hồ, cánh hoa/hạt nắng rơi.
- **Chế độ Tối ưu (`optimized`):** Tắt tức thì các lớp hiệu ứng động nặng (`sunbeams`, `wildlife`, `ambientParticles`, `waterReflections`), giảm mạnh số đối tượng vẽ mỗi khung hình cho máy tính trường học cấu hình phổ thông mà vẫn giữ nguyên kiến trúc vẽ tay, bóng đổ, lá sen và toàn bộ cơ chế chơi.
- **Tối ưu tải tài nguyên:** Chương 02 chỉ tải lười (Lazy Loading) khi người chơi khởi hành từ Bản đồ Thế giới, giữ thời gian khởi động Chương 01 nhanh gọn.

---

## 4. Đối chiếu Ảnh Chụp BEFORE – AFTER
- **Chương 01 (BEFORE):** `docs/phase10_screenshots/05_post_reload_resumed.png`
- **Chương 01 (AFTER — High Polish):** `docs/phase11_screenshots/01_ch01_after_high_polish.png`
- **Chương 01 (Optimized Mode):** `docs/phase11_screenshots/02_ch01_optimized_mode.png`
- **Chương 02 (BEFORE):** `docs/phase09_screenshots/02_ch02_baidinh_arrival.png`
- **Chương 02 (AFTER — High Polish):** `docs/phase11_screenshots/03_ch02_after_high_polish.png`
