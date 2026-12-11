# NGUỒN TƯ LIỆU DI SẢN & KẾ HOẠCH KIỂM CHỨNG LỊCH SỬ (HERITAGE CONTENT SOURCES)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** 1.0 (Giai đoạn 01 — Trọng tâm Chương 01: Hoàng thành Huế)

---

## 1. NGUYÊN TẮC BẢO ĐẢM TÍNH XÁC THỰC LỊCH SỬ

1. **Tách biệt nội dung khỏi mã nguồn:** Toàn bộ dữ liệu lịch sử, niên đại, chú thích kiến trúc và câu hỏi học tập lưu trong `src/content/` kèm trường `sources[]`, `authenticityLevel` và `needsTeacherReview`.
2. **Phân định minh bạch 3 tầng thông tin:**
   - `verified` (**[XÁC THỰC LỊCH SỬ]**): Đã đối chiếu trực tiếp từ nguồn sử liệu chính thống và hồ sơ di sản.
   - `educational_reconstruction` (**[PHỤC DỰNG GIÁO DỤC]**): Sự điều chỉnh về tỷ lệ không gian, góc nhìn 2D hoặc minh họa tái hiện giúp học sinh THCS dễ hình dung; luôn có chú thích rõ trong Sổ tay Thực địa.
   - `fictional_gameplay` (**[HƯ CẤU LỐI CHƠI]**): Nhân vật học sinh, lời thoại, cuốn Sổ tay thất lạc và tình huống câu đố dẫn chuyện.
3. **Không suy diễn hoặc bịa đặt sử liệu:** Mọi chi tiết còn tranh luận trong giới sử học hoặc cần giáo viên địa phương xác nhận mức độ phù hợp chương trình GDPT 2018 (Lịch sử & Địa lí THCS, Giáo dục địa phương Thừa Thiên Huế) đều gắn cờ `needsTeacherReview: true`.

---

## 2. DANH MỤC NGUỒN THAM KHẢO TIN CẬY (TRUSTED SOURCES)

| Mã nguồn | Tên tài liệu / Cơ quan phát hành | Phạm vi sử dụng |
| :--- | :--- | :--- |
| `SRC-01` | **UNESCO World Heritage Centre** — *Complex of Hué Monuments* (Hồ sơ Di sản Văn hóa Thế giới số 678, công nhận năm 1993) | Tổng quan giá trị nổi bật toàn cầu, ranh giới quần thể di tích |
| `SRC-02` | **Trung tâm Bảo tồn Di tích Cố đô Huế** (*Hue Monuments Conservation Centre*) — Cổng tư liệu chính thức & hồ sơ trùng tu Điện Thái Hòa, Ngọ Môn | Kiến trúc Ngọ Môn, Lầu Ngũ Phụng, Điện Thái Hòa, Sân Đại Triều Nghi, kỹ thuật bảo tồn gỗ & pháp lam |
| `SRC-03` | **Quốc Sử Quán Triều Nguyễn** — *Đại Nam Thực Lục* & *Khâm Định Đại Nam Hội Điển Sự Lệ* (Bản dịch Viện Sử học) | Niên đại khởi công/tái thiết (1805, 1833), quy chế lễ Đại triều, phẩm trật Văn giai – Võ giai |
| `SRC-04` | **Phan Thuận An** — *Kinh thành Huế*, *Quần thể Di tích Huế* (NXB Thuận Hóa / NXB Trẻ) | Bố cục trục Dũng Đạo, cấu tạo 5 lối đi Ngọ Môn, hệ thống 9 mái ngói lưu ly, Cầu Trung Đạo – Hồ Thái Dịch |
| `SRC-05` | **Tài liệu Giáo dục địa phương tỉnh Thừa Thiên Huế (nay là TP. Huế) — Cấp THCS** & Chương trình GDPT 2018 môn Lịch sử và Địa lí | Căn chỉnh ngôn ngữ sư phạm, mục tiêu năng lực phù hợp học sinh 11–15 tuổi |

---

## 3. BẢNG ĐỐI CHIẾU KIỂM CHỨNG NỘI DUNG — CHƯƠNG 01: HOÀNG THÀNH HUẾ

| Mã mục | Nội dung xuất hiện trong trò chơi | Phân loại xác thực | Nguồn đối chiếu | Cần giáo viên rà soát |
| :--- | :--- | :--- | :--- | :--- |
| `CH01-01` | Ngọ Môn là cổng chính phía Nam Hoàng thành Huế, xây dựng năm 1833 dưới triều vua Minh Mạng (trên nền Nam Khuyết Đài cũ) | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-03`, `SRC-04` | Không |
| `CH01-02` | Ngọ Môn có 5 lối đi: cửa chính giữa (Ngọ Môn) dành cho Vua; 2 cửa bên (Tả Giáp Môn, Hữu Giáp Môn) cho quan văn – quan võ; 2 cửa nách (Tả Dịch Môn, Hữu Dịch Môn) cho binh lính, voi ngựa | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-04` | Không |
| `CH01-03` | Lầu Ngũ Phụng có 2 tầng, 9 bộ mái; mái giữa lợp ngói hoàng lưu ly (vàng), các mái hai bên lợp ngói thanh lưu ly (xanh lục) | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-04` | Không |
| `CH01-04` | Cầu Trung Đạo bắc qua Hồ Thái Dịch nối Ngọ Môn với Sân Đại Triều Nghi theo trục Nam – Bắc | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-04` | Không |
| `CH01-05` | Điện Thái Hòa khởi công năm 1805 (vua Gia Long), dời và xây dựng lại năm 1833 (vua Minh Mạng); kiến trúc trùng thiềm điệp ốc, lợp ngói hoàng lưu ly | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-03` | Không |
| `CH01-06` | Sân Đại Triều Nghi chia 2 tầng sân, có hai hàng đá ghi phẩm trật quan lại (từ Chính nhất phẩm đến Tòng cửu phẩm) chia bên Văn giai và Võ giai | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-03` | Có (`needsTeacherReview: true` để kiểm tra mức độ giản lược thuật ngữ phẩm trật cho học sinh lớp 6–9) |
| `CH01-07` | Mốc lịch sử 30/8/1945 tại Ngọ Môn (vua Bảo Đại tuyên bố thoái vị) trong Mini-game Dòng thời gian | `[XÁC THỰC LỊCH SỬ]` | `SRC-02`, `SRC-05` | Có (`needsTeacherReview: true` để bảo đảm diễn đạt chuẩn SGK Lịch sử THCS) |
| `CH01-08` | Nguyên tắc bảo tồn di sản (giữ tối đa yếu tố gốc, dùng vật liệu tương thích truyền thống, không sơn phủ công nghiệp làm mất dấu tích lịch sử) | `[XÁC THỰC LỊCH SỬ]` | `SRC-01`, `SRC-02` | Có (`needsTeacherReview: true` để rà soát độ dễ hiểu với lứa tuổi 11–15) |
| `CH01-09` | Rút ngắn khoảng cách đi bộ giữa Ngọ Môn – Cầu Trung Đạo – Điện Thái Hòa – Tả Vu trong bản đồ 2D | `[PHỤC DỰNG GIÁO DỤC]` | Thiết kế cấp độ | Không (ghi chú công khai trong Sổ tay) |
| `CH01-10` | Bố trí dây chắn bảo vệ trong khu nội thất Điện Thái Hòa cho phép học sinh đứng gần quan sát nhưng không chạm vào ngai vàng | `[PHỤC DỰNG GIÁO DỤC]` | `SRC-02` (Quy định tham quan di tích) | Không |
| `CH01-11` | Nhân vật Minh Khôi, Thảo Nguyên, 6 NPC Chương 01, cuốn Sổ tay Thực địa bị mờ chú thích | `[HƯ CẤU LỐI CHƠI]` | Kịch bản gốc | Không |

---

## 4. QUY TRÌNH RÀ SOÁT CÙNG GIÁO VIÊN & CHUYÊN GIA

Trước khi đóng gói phiên bản thử nghiệm học đường (từ Giai đoạn 08 trở đi):
1. Tự động xuất báo cáo toàn bộ mục có `needsTeacherReview: true` từ `src/content/` ra định dạng Markdown dễ đọc.
2. Mời giáo viên Lịch sử THCS kiểm duyệt độ chính xác, ngữ điệu tiếng Việt và tính phù hợp lứa tuổi 11–15.
3. Mọi chỉnh sửa nội dung chỉ cần cập nhật trong `src/content/` mà không ảnh hưởng mã nguồn engine Phaser.
