# QUY TẮC CỐT LÕI DỰ ÁN (PROJECT INSTRUCTIONS)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Thể loại:** RPG Phiêu lưu Khám phá Giáo dục 2D Cao cấp (Premium 2D Educational Exploration RPG)  
**Đối tượng mục tiêu:** Học sinh trung học cơ sở Việt Nam (11–15 tuổi)  
**Ngôn ngữ chính:** Tiếng Việt chuẩn ngữ pháp, đầy đủ dấu thanh.

> Tệp này lưu giữ các yêu cầu thiết kế, chất lượng mỹ thuật, tính xác thực lịch sử và kỷ luật kỹ thuật **bất khả xâm phạm** cho toàn bộ vòng đời phát triển dự án. Mọi thành viên, tác nhân (agent) và phiên bản phát hành đều phải tuân thủ tuyệt đối.

---

## 1. TÍNH ĐỘC LẬP TUYỆT ĐỐI CỦA DỰ ÁN
- Đây là một dự án **hoàn toàn mới và độc lập**.
- Nghiêm cấm sao chép, kế thừa, tham chiếu, nhập khẩu mã nguồn, cấu trúc giao diện hay hệ thống tiến trình từ bất kỳ trang web giáo dục hoặc dự án cũ nào khác.
- Toàn bộ thế giới trò chơi, cốt truyện, nhân vật, hệ thống cơ chế học tập, Sổ tay Thực địa (*Field Journal*), mỹ thuật và mã nguồn đều được xây dựng nguyên bản cho *Huế: Miền Ký Ức*.

---

## 2. CHẤT LƯỢNG MỸ THUẬT KHÔNG THỎA HIỆP
- **Phong cách bắt buộc:** Minh họa 2D vẽ tay độ phân giải cao (hand-painted high-resolution 2D RPG), góc nhìn **oblique top-down** (trên cao nghiêng 3/4) nhất quán toàn thế giới, ánh sáng tự nhiên dịu nhẹ, chiều sâu phân lớp rõ ràng, hoạt ảnh sprite mượt mà.
- **NGHIÊM CẤM sử dụng làm sản phẩm cuối cùng:**
  - Hình khối Canvas cơ bản (hình chữ nhật, hình tròn, đường thẳng đơn điệu).
  - Hộp CSS đóng giả công trình kiến trúc.
  - Hình tròn đóng giả cây cối.
  - Người que (stick figures) hoặc Emoji làm nhân vật.
  - Pixel art độ phân giải thấp hoặc 3D low-poly.
  - Hình học sinh tự động (procedural geometric placeholders) thay cho tranh vẽ hoàn chỉnh.
  - Kiến trúc Đông Á chung chung, pha trộn sai lệch văn hóa Việt Nam.
  - Chữ viết AI bị lỗi, không đọc được nhúng trong bối cảnh.
  - Video tĩnh thay thế cho tương tác thời gian thực.
- **Quy tắc minh bạch tài nguyên:** Nếu công cụ hiện tại chưa thể tạo tài nguyên đồ họa đạt chuẩn cuối cùng, phải ghi nhận rõ trong `docs/ASSET_MANIFEST.md` kèm prompt tạo ảnh sẵn sàng sản xuất. **Tuyệt đối không** âm thầm thay thế bằng hình khối tạm rồi tuyên bố cảnh đã hoàn thiện.

---

## 3. TÍNH XÁC THỰC LỊCH SỬ & GIÁO DỤC
- Mọi nội dung lịch sử phải được tách biệt khỏi mã nguồn engine (lưu trữ dạng dữ liệu có cấu trúc JSON/TypeScript data modules).
- Mọi thông tin di sản phải phân loại rõ ràng theo 3 nhãn:
  1. **[XÁC THỰC LỊCH SỬ]:** Đặc điểm kiến trúc, sự kiện, niên đại đã đối chiếu nguồn tin cậy (Trung tâm Bảo tồn Di tích Cố đô Huế, UNESCO, Đại Nam Thực Lục, Khâm Định Đại Nam Hội Điển Sự Lệ, v.v.).
  2. **[PHỤC DỰNG GIÁO DỤC]:** Điều chỉnh tỷ lệ không gian, lược giản bố cục hoặc tái hiện sinh động phục vụ khả năng chơi và học của học sinh THCS.
  3. **[HƯ CẤU LỐI CHƠI]:** Nhân vật học sinh, lời thoại dẫn chuyện, manh mối câu đố và tình huống tương tác sáng tạo.
- **Tuyệt đối không** bịa đặt sự kiện lịch sử hoặc bố cục di tích rồi gắn nhãn là bằng chứng lịch sử xác thực.
- Mọi mục cần giáo viên/chuyên gia rà soát phải gắn cờ `needsTeacherReview: true`.

---

## 4. KIẾN TRÚC KỸ THUẬT & ENGINE THỰC THỤ
- **Engine bắt buộc:** Phaser 3 (WebGL với Canvas fallback), TypeScript (strict mode), Vite.
- **Bản đồ:** Định dạng tương thích Tiled JSON với đủ **11 lớp dữ liệu**:
  1. Ground (Nền đất)
  2. Roads & Walkable Surfaces (Đường đi và bề mặt đi lại)
  3. Water & Terrain (Mặt nước và địa hình)
  4. Architecture (Kiến trúc)
  5. Decorations (Trang trí, chi tiết di sản)
  6. Vegetation (Thảm thực vật)
  7. Interactive Objects (Đối tượng tương tác)
  8. Collision Data (Dữ liệu va chạm)
  9. Trigger Zones (Vùng kích hoạt sự kiện/chuyển cảnh)
  10. Foreground Occlusion (Lớp che khuất tiền cảnh — mái hiên, tán cây, cột)
  11. Ambient Effects (Hiệu ứng môi trường — ánh nắng, cánh hoa, gợn nước, chim bay)
- **Lưu trữ cục bộ:** IndexedDB (qua wrapper an toàn, hỗ trợ khôi phục và xuất/nhập bản lưu).
- **Âm thanh:** Web Audio API kết hợp Phaser Sound Manager.
- **Kiểm thử:** Tự động hóa trên trình duyệt (Playwright) kết hợp kiểm thử đơn vị (Vitest).
- **UI/UX:** Giao diện trò chơi toàn màn hình chuẩn tham chiếu **1920 × 1080**, tự động co giãn đáp ứng. HTML/CSS chỉ hỗ trợ HUD/menu truy cập dễ dàng, **không thay thế** thế giới trò chơi chạy trong Phaser. Không xây dựng dạng trang web thẻ bài, bảng điều khiển doanh nghiệp hay slide thuyết trình.

---

## 5. HỆ THỐNG LỐI CHƠI & TIẾN TRÌNH
- **Học qua khám phá và hành động**, không ép người chơi đọc các khối văn bản lớn.
- **Không** biến mọi nhiệm vụ thành trắc nghiệm nhiều lựa chọn; đa dạng hóa cơ chế: Tìm vật ẩn, Săn ảnh di sản, Điều tra lịch sử, Phục dựng kiến trúc, Dòng thời gian, Soi hiện vật, Phân loại, Quyết định bảo tồn, Quan sát môi trường, Thu thập chứng cứ, So sánh & Khám phá.
- **Hệ thống tiến trình:** Sử dụng **Sổ tay Thực địa (*Field Journal*)** nguyên bản — tuyệt đối không dùng mô hình hộ chiếu di sản.
- **Trạng thái nhiệm vụ bền vững:** `not_started` → `active` → `evidence_collected` → `ready_for_submission` → `completed`. Không bắt người chơi làm lại nhiệm vụ đã hoàn thành.

---

## 6. KỶ LUẬT QUY TRÌNH PHÁT TRIỂN (12 GIAI ĐOẠN)
- Ưu tiên hoàn thiện **Vertical Slice Chương 01: Hoàng thành Huế** đạt chuẩn mỹ thuật và lối chơi trước khi triển khai 9 chương còn lại.
- Không bỏ qua bất kỳ giai đoạn nào trong 12 giai đoạn tại `docs/DEVELOPMENT_ROADMAP.md`.
- Mỗi giai đoạn bắt buộc thực hiện đủ 8 bước:
  1. Trình bày kế hoạch triển khai.
  2. Thực thi đúng phạm vi được duyệt.
  3. Khởi chạy dự án thực tế.
  4. Kiểm thử lối chơi thực tế.
  5. Chụp ảnh màn hình minh chứng.
  6. Sửa triệt để các lỗi phát hiện.
  7. Báo cáo kết quả đã được kiểm chứng.
  8. Tạo mốc phiên bản ổn định (checkpoint).
- **Nguyên tắc trung thực kỹ thuật:**
  - Không nút bấm giả.
  - Không tương tác giả.
  - Không báo cáo hoàn thành sai sự thật.
  - Không thông tin lịch sử chưa kiểm chứng.
