# LỘ TRÌNH PHÁT TRIỂN 12 GIAI ĐOẠN (DEVELOPMENT ROADMAP)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Nguyên tắc thực thi:** Không bỏ qua bất kỳ giai đoạn nào. Hoàn thiện và nghiệm thu hoàn chỉnh **Vertical Slice Chương 01: Hoàng thành Huế** (Giai đoạn 01–08) trước khi mở rộng sang 9 chương còn lại (Giai đoạn 09–12).

### Quy trình chuẩn 8 bước bắt buộc cho MỖI giai đoạn (từ Giai đoạn 02 trở đi)
1. Trình bày kế hoạch triển khai chi tiết.
2. Triển khai đúng phạm vi đã phê duyệt.
3. Khởi chạy dự án thực tế trên trình duyệt.
4. Kiểm thử lối chơi thực tế (thủ công & tự động Playwright).
5. Chụp ảnh màn hình minh chứng kết quả thực.
6. Sửa triệt để mọi lỗi phát hiện.
7. Báo cáo kết quả đã được kiểm chứng bằng tiếng Việt.
8. Tạo mốc phiên bản ổn định (checkpoint/tag).

---

## TỔNG QUAN 12 GIAI ĐOẠN

### Giai đoạn 01: Quy hoạch Tổng thể & Thiết kế Vertical Slice *(Đang thực hiện — Giai đoạn hiện tại)*
- **Mục tiêu:** Thiết lập nền tảng độc lập của dự án, hoàn thiện toàn bộ 7 tài liệu quy hoạch (`GDD`, `Art Bible`, `Technical Architecture`, `Asset Manifest`, `Heritage Content Sources`, `Development Roadmap`, `Acceptance Criteria`) và tệp quy tắc cốt lõi `PROJECT_INSTRUCTIONS.md`.
- **Đầu ra kiểm chứng:** Bộ tài liệu đầy đủ bằng tiếng Việt, thống nhất phạm vi Chương 01: Hoàng thành Huế và danh mục tài nguyên/prompt mỹ thuật.

### Giai đoạn 02: Khởi tạo Nền tảng Kỹ thuật Phaser 3 + TypeScript + Vite
- **Mục tiêu:** Dựng dự án Vite + TypeScript strict + Phaser 3.87 (WebGL/Canvas fallback), khóa phiên bản phụ thuộc, cấu hình khung hình 1920×1080 co giãn đáp ứng, hệ thống `BootScene` / `PreloadScene`, `EventBus`, `SaveManager` (IndexedDB), bộ kiểm thử Vitest + Playwright.
- **Đầu ra kiểm chứng:** Ứng dụng khởi chạy sạch lỗi, lưu/đọc dữ liệu IndexedDB vượt qua unit test, Playwright mở được canvas Phaser thực.

### Giai đoạn 03: Sản xuất Tài nguyên Mỹ thuật 2D Cao cấp — Chương 01
- **Mục tiêu:** Tạo và tinh chỉnh bộ tài nguyên vẽ tay độ phân giải cao theo `ART_BIBLE.md` và `ASSET_MANIFEST.md`: Tranh nền Màn hình Mở đầu, Bản đồ Thế giới Huế, Ngọ Môn & Lầu Ngũ Phụng (tách lớp nền & mái che), Cầu Trung Đạo & Hồ Thái Dịch, Sân Đại Triều Nghi, Điện Thái Hòa (ngoại thất & nội thất), đạo cụ di sản, thực vật Huế, 2 nhân vật học sinh (Minh Khôi, Thảo Nguyên) và 6 NPC Chương 01 + chân dung đối thoại.
- **Đầu ra kiểm chứng:** Toàn bộ tài nguyên đóng gói thành Texture Atlas chuẩn WebP/PNG, không còn hình khối tạm; kiểm duyệt trực quan đạt chuẩn không thỏa hiệp.

### Giai đoạn 04: Hệ thống Bản đồ 11 Lớp, Điều khiển Nhân vật & Chuyển cảnh Chương 01
- **Mục tiêu:** Xây dựng các tệp bản đồ Tiled JSON cho Chương 01 (Ngoại cảnh Hoàng thành & Nội thất Điện Thái Hòa) đủ 11 lớp; cài đặt `PlayerController` (delta-time, chuẩn hóa chéo, hitbox bàn chân, hoạt ảnh 4 hướng + chạy), `DepthSortSystem` (Y-sorting), che khuất tiền cảnh (mái Ngọ Môn, tán cây), va chạm tường/nước/vùng bảo vệ và cửa chuyển cảnh an toàn.
- **Đầu ra kiểm chứng:** Người chơi đi bộ, chạy xuyên qua cổng Ngọ Môn, qua Cầu Trung Đạo, vào Sân Đại Triều Nghi và bước vào khu tham quan Điện Thái Hòa mượt mà, không xuyên tường/nước.

### Giai đoạn 05: Hệ thống Màn hình Mở đầu, Bản đồ Thế giới, NPC & Đối thoại Phân nhánh
- **Mục tiêu:** Hoàn thiện `TitleScene` (tranh minh họa Ngọ Môn nắng sớm, chọn nhân vật Minh Khôi/Thảo Nguyên, Bắt đầu mới / Tiếp tục / Cài đặt), `WorldMapScene` (10 địa danh Huế với Chương 01 mở khóa sẵn) + `TransitionScene` minh họa; triển khai 6 NPC Chương 01 có lộ trình, hoạt ảnh đứng yên, hộp thoại có chân dung vẽ tay và phân nhánh theo tiến độ.
- **Đầu ra kiểm chứng:** Toàn bộ luồng từ Màn hình Mở đầu → Chọn nhân vật → Bản đồ Thế giới → Cảnh chuyển tiếp → Trò chuyện với cả 6 NPC hoạt động trơn tru.

### Giai đoạn 06: Hệ thống Sổ tay Thực địa, Máy ảnh Di sản & 4 Mini-game Giáo dục Chương 01
- **Mục tiêu:** Hoàn thiện `QuestManager` (5 trạng thái bền vững), `FieldJournalSystem` (Sổ tay Thực địa 7 phân mục), `PhotoCameraSystem` (chụp và lưu ảnh vào IndexedDB), cùng 4 mini-game giáo dục hoạt động đầy đủ:
  1. Săn ảnh Kiến trúc Ngọ Môn – Lầu Ngũ Phụng.
  2. Phục dựng Cấu trúc Mái & Quy định 5 cửa Ngọ Môn.
  3. Soi Hiện vật Bia đá Văn/Võ giai & Sơ đồ Đại Triều Nghi.
  4. Quyết định Bảo tồn Điện Thái Hòa & Dòng thời gian Lịch sử.
- **Đầu ra kiểm chứng:** Hoàn thành trọn vẹn cả 4 nhiệm vụ từ đầu đến cuối, lưu lại toàn bộ ảnh chụp, chứng cứ, cảm nhận trong IndexedDB và tải lại đúng trạng thái sau khi tải lại trang.

### Giai đoạn 07: Âm thanh Web Audio, Hiệu ứng Môi trường, Tối ưu Hiệu năng & Tiếp cận
- **Mục tiêu:** Tích hợp nhạc nền Huế, âm thanh môi trường, tiếng bước chân/màn trập/lật trang; hoàn thiện lớp hiệu ứng môi trường (lớp 11); triển khai đầy đủ Menu Cài đặt (Chế độ Chất lượng cao vs. Tối ưu máy trường học, Âm lượng 4 kênh, Cỡ chữ 3 mức, Giảm chuyển động, Điều khiển cảm ứng tùy chọn, Chế độ Học tập có hướng dẫn vs. Khám phá tự do).
- **Đầu ra kiểm chứng:** FPS ổn định ≥ 60 (chế độ cao) và ≥ 30–60 (chế độ tối ưu trên cấu hình giới hạn CPU), điều hướng hoàn toàn bằng bàn phím và cảm ứng.

### Giai đoạn 08: Kiểm thử Tự động Toàn diện & Nghiệm thu Vertical Slice Chương 01 (CỔNG KIỂM DUYỆT BẮT BUỘC)
- **Mục tiêu:** Viết và chạy bộ kiểm thử E2E Playwright phủ toàn bộ Chương 01, kiểm tra chéo với `ACCEPTANCE_CRITERIA.md`, xuất báo cáo kiểm chứng nội dung cho giáo viên, sửa triệt để mọi lỗi UI/gameplay/va chạm.
- **Cổng kiểm duyệt (Quality Gate):** **CHỈ KHI** Chương 01 đạt 100% tiêu chí mỹ thuật, kỹ thuật và giáo dục mới được phép chuyển sang Giai đoạn 09.

### Giai đoạn 09: Mở rộng Lăng Tẩm Hoàng Gia (Chương 02, 03, 04)
- **Mục tiêu:** Sản xuất tài nguyên vẽ tay riêng biệt, bản đồ 11 lớp, NPC và chuỗi nhiệm vụ/mini-game đặc thù cho **Lăng Minh Mạng**, **Lăng Tự Đức**, **Lăng Khải Định** (tải tài nguyên theo chương).

### Giai đoạn 10: Mở rộng Không gian Tâm linh & Lịch sử (Chương 05, 06, 07)
- **Mục tiêu:** Sản xuất hoàn chỉnh **Chùa Thiên Mụ**, **Đàn Nam Giao**, **Hổ Quyền và Điện Voi Ré** với các cơ chế tương tác đặc trưng (so sánh kiến trúc, điều tra không gian lễ nghi, phục dựng dấu tích lịch sử).

### Giai đoạn 11: Mở rộng Văn hóa, Khoa cử & Cổ vật (Chương 08, 09, 10)
- **Mục tiêu:** Sản xuất hoàn chỉnh **Văn Miếu Huế**, **Nhà vườn truyền thống Huế**, **Bảo tàng Cổ vật Cung đình Huế** cùng hồi kết hành trình hoàn thiện cuốn Sổ tay Thực địa.

### Giai đoạn 12: Đánh bóng Tổng thể, Kiểm thử Học đường & Đóng gói Phát hành
- **Mục tiêu:** Kiểm thử liên chương toàn bộ 10 địa danh, tối ưu dung lượng tải ngoại tuyến cho phòng máy trường học, kiểm tra cuối cùng tính xác thực lịch sử cùng giáo viên, hoàn thiện bản phát hành chính thức v1.0.
