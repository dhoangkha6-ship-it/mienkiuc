# TIÊU CHÍ NGHIỆM THU (ACCEPTANCE CRITERIA)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** 1.0 (Giai đoạn 01)

Tài liệu này định nghĩa các tiêu chí kiểm chứng **ĐẠT / KHÔNG ĐẠT** cho Giai đoạn 01 và cho mốc nghiệm thu Vertical Slice Chương 01 (Hoàng thành Huế).

---

## 1. TIÊU CHÍ NGHIỆM THU GIAI ĐOẠN 01 (QUY HOẠCH & THIẾT KẾ)

- [x] Dự án nằm trong thư mục độc lập hoàn toàn (`hue-mien-ky-uc`), không kế thừa hay tham chiếu bất kỳ dự án cũ nào.
- [x] Có đủ 7 tài liệu quy hoạch trong `docs/` + tệp `PROJECT_INSTRUCTIONS.md` viết bằng tiếng Việt chuẩn ngữ pháp, đầy đủ dấu thanh.
- [x] `GAME_DESIGN_DOCUMENT.md` mô tả đầy đủ 2 nhân vật học sinh, cấu trúc 10 chương (nêu rõ không phải phân loại UNESCO), chi tiết Vertical Slice Chương 01, 6 NPC, 4 mini-game giáo dục (không thuần trắc nghiệm) và hệ thống Sổ tay Thực địa (không dùng hộ chiếu di sản).
- [x] `ART_BIBLE.md` quy định rõ bảng màu di sản Huế, góc nhìn oblique top-down 3/4, đặc trưng kiến trúc triều Nguyễn và danh mục cấm kỵ mỹ thuật.
- [x] `ASSET_MANIFEST.md` liệt kê đầy đủ tài nguyên Chương 01 kèm trạng thái minh bạch và prompt tạo ảnh sẵn sàng sản xuất.
- [x] `TECHNICAL_ARCHITECTURE.md` thiết kế chi tiết kiến trúc Phaser 3 + TypeScript + Vite + Tiled JSON 11 lớp + IndexedDB + Web Audio + Playwright, tách biệt hoàn toàn nội dung lịch sử khỏi engine.
- [x] `HERITAGE_CONTENT_SOURCES.md` phân định minh bạch 3 tầng xác thực (Xác thực lịch sử / Phục dựng giáo dục / Hư cấu lối chơi) và gắn cờ `needsTeacherReview`.
- [x] `DEVELOPMENT_ROADMAP.md` chia đủ 12 giai đoạn với kỷ luật 8 bước mỗi giai đoạn và cổng kiểm duyệt Chương 01.

---

## 2. TIÊU CHÍ NGHIỆM THU VERTICAL SLICE — CHƯƠNG 01 (ÁP DỤNG TỪ GIAI ĐOẠN 02–08)

### 2.1. Chất lượng Mỹ thuật (Bắt buộc 100%)
- **Không** tồn tại hình khối Canvas thô, hộp CSS, cây hình tròn, người que, Emoji hay chữ AI vô nghĩa trong bất kỳ khung hình nào.
- Mọi công trình Ngọ Môn, Lầu Ngũ Phụng, Cầu Trung Đạo, Điện Thái Hòa, nhân vật và NPC sử dụng đồ họa vẽ tay 2D độ phân giải cao đúng góc nhìn oblique top-down 3/4 và bảng màu di sản Huế.
- Màn hình Mở đầu là tranh minh họa Huế toàn màn hình với nút chức năng gọn gàng, không mang dáng dấp website giáo dục.

### 2.2. Kỹ thuật Engine & Môi trường
- Chạy thực trên Phaser 3 (WebGL + Canvas fallback), chuẩn tham chiếu 1920×1080 co giãn mượt mà không vỡ bố cục.
- Bản đồ Chương 01 tải từ Tiled JSON có đủ **11 lớp** hoạt động thực tế.
- Nhân vật di chuyển mượt theo delta-time, chuẩn hóa đường chéo, hitbox tại bàn chân; đứng sau mái vòm Ngọ Môn, cột Điện Thái Hòa, tán cây sứ bị che khuất tự nhiên (Y-sorting + Foreground Occlusion).
- Không thể đi xuyên tường, mặt nước Hồ Thái Dịch, cửa khóa, công trình kiến trúc hay dây chắn bảo vệ ngai vàng.
- Cửa ra vào Điện Thái Hòa và lối thoát ra Bản đồ Thế giới chuyển cảnh an toàn tới tọa độ spawn đã kiểm chứng, không kẹt nhân vật.

### 2.3. Lối chơi, Nội dung Giáo dục & Tiến trình
- Chọn và điều khiển được cả **Minh Khôi** và **Thảo Nguyên** với đầy đủ bộ hoạt ảnh (đứng yên/đi/chạy 4 hướng, tương tác, quan sát, chụp ảnh, ăn mừng).
- Tương tác được với cả 6 NPC có chân dung vẽ tay, thoại tiếng Việt ngắn gọn, phân nhánh theo trạng thái nhiệm vụ.
- Hoàn thành trọn vẹn **4 mini-game giáo dục** của Chương 01 mà không lỗi logic, không nút bấm giả.
- **Sổ tay Thực địa** ghi nhận đầy đủ: di tích đã đi qua, ảnh chụp thực địa (hiển thị lại đúng ảnh đã chụp), hồ sơ kiến trúc (có nhãn xác thực 3 tầng), chứng cứ hiện vật, trạng thái 5 bước của nhiệm vụ, ghi chú cảm nhận và thành tựu.
- Lưu dữ liệu vào **IndexedDB** và khôi phục chính xác 100% sau khi đóng và mở lại trình duyệt; nhiệm vụ đã hoàn thành không bị bắt làm lại.

### 2.4. Hiệu năng, Tiếp cận & Kiểm thử Tự động
- Có đủ 2 chế độ đồ họa (*Chất lượng cao* và *Tối ưu*), điều chỉnh âm lượng, 3 cỡ chữ, *Giảm chuyển động*, điều khiển cảm ứng tùy chọn và chuyển đổi *Học tập có hướng dẫn* / *Khám phá tự do*.
- Chạy ổn định ngoại tuyến (không phụ thuộc CDN bên ngoài khi đang chơi).
- 100% bài kiểm thử đơn vị (Vitest) và kiểm thử trình duyệt (Playwright) vượt qua kèm ảnh chụp màn hình kiểm chứng thực tế, không có lỗi console/uncaught exception.
