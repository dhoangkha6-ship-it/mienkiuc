# KINH THÁNH MỸ THUẬT & QUY TRÌNH SẢN XUẤT 2D (ART BIBLE)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** 2.0 (Giai đoạn 02 — Chuẩn Sản xuất Tài nguyên 2D Cao cấp)  
**Phong cách cốt lõi:** Minh họa 2D vẽ tay độ phân giải cao (*High-Resolution Hand-Painted 2D RPG*), chất liệu sơn nước – bột màu (*watercolor-gouache*) kết hợp nét mực nâu ấm tinh tế.

---

## 1. PHỐI CẢNH & GÓC MÁY QUAY (PERSPECTIVE & CAMERA ANGLE)
- **Phép chiếu:** Oblique Top-Down 3/4 (trực giao nghiêng trên cao, không méo phối cảnh 3 điểm để hỗ trợ ghép tile và Y-sorting chính xác).
- **Góc nghiêng chuẩn (Camera Elevation):** **40°** (biên độ chấp nhận 38°–42°). Góc này cho phép người chơi nhìn rõ mặt đứng đặc trưng của Ngọ Môn, Điện Thái Hòa, bậc tam cấp, lan can cầu đồng thời giữ mặt sàn đủ thoáng để di chuyển tự do.
- **Độ cao mặt đứng (Foreshortening Ratio):** Trục đứng hiển thị ~76% chiều cao thực; mặt sàn hiển thị ~64% chiều sâu thực. Mọi tài nguyên môi trường và nhân vật phải tuân thủ cùng một tỷ lệ rút gọn này.
- **Ống kính & Khung hình:** Camera Phaser theo sát nhân vật với hệ số zoom mặc định `1.0` trên độ phân giải tham chiếu **1920 × 1080** (hỗ trợ HiDPI / Retina `devicePixelRatio` lên tới `2.0`).

---

## 2. TỶ LỆ NHÂN VẬT (CHARACTER PROPORTIONS)
- **Học sinh THCS (Minh Khôi & Thảo Nguyên — 13 tuổi):**
  - Tỷ lệ hình thể: **4.5 đến 5 đầu** (trẻ trung, năng động, biểu cảm gương mặt rõ ràng, tránh chibi quá lố và tránh người lớn hóa).
  - Chiều cao hiển thị trong thế giới: **104 px** (chiếm ~1.62 ô lưới `64 px`), chiều rộng vai ~**44 px**.
  - Hộp va chạm (Foot-level Collision Box): `36 × 20 px` đặt tại hai bàn chân (`origin: 0.5, 0.92`).
- **NPC Người lớn (Hướng dẫn viên, Chuyên gia bảo tồn, Giám tuyển, Nghệ nhân):**
  - Tỷ lệ hình thể: **5.5 đến 6 đầu**, chiều cao hiển thị **118–126 px** (cao hơn học sinh ~15–20% để tạo cảm giác tự nhiên).
- **Tư thế chuẩn:** Đứng hơi nghiêng tự nhiên, chân trụ vững, trang phục có nếp gấp vẽ tay mềm mại phù hợp khí hậu và văn hóa Huế.

---

## 3. TỶ LỆ KIẾN TRÚC (ARCHITECTURAL PROPORTIONS)
- **Đơn vị lưới cơ sở (Logical Tile Grid):** `64 × 64 px` (~1.2m không gian chơi).
- **Tỷ lệ công trình so với nhân vật:**
  - Lan can cầu, bệ đá, bia phẩm trật: **0.6x – 1.2x** chiều cao nhân vật (`64–128 px`).
  - Tường bao, hành lang Tả Vu – Hữu Vu: **2.2x – 2.8x** chiều cao nhân vật (`240–300 px`).
  - Điện Thái Hòa (ngoại thất mái trùng thiềm điệp ốc): **4.0x – 4.8x** chiều cao nhân vật (`450–520 px`).
  - Ngọ Môn & Lầu Ngũ Phụng: **5.0x – 6.0x** chiều cao nhân vật (`550–640 px`) để truyền tải sự uy nghi biểu tượng của Hoàng thành.
- **Phân định kiến trúc Việt Nam (Triều Nguyễn — Huế):**
  - Mái **trùng thiềm điệp ốc** (hai mái nối chồng), độ cong đao mái thanh thoát, **không** uốn cong vút thái quá kiểu Đường/Tống.
  - Ngói **hoàng lưu ly** (vàng cổ) cho công trình chính/mái giữa và **thanh lưu ly** (xanh lục bảo) cho mái phụ/cánh bên.
  - Bờ nóc trang trí hình rồng mây, họa tiết **pháp lam** và khảm sành sứ tinh xảo, tường gạch vồ phai màu rêu phong, bậc cấp đá thanh.

---

## 4. ĐỘ PHÂN GIẢI TÀI NGUYÊN (ASSET RESOLUTION)
Thiết kế ở độ phân giải **2x nguồn gốc (HiDPI-ready)** so với kích thước hiển thị 1920 × 1080 để đảm bảo sắc nét trên cả màn hình 1080p, 1440p và 4K:

| Hạng mục tài nguyên | Độ phân giải nguồn (Master) | Độ phân giải đóng gói (Runtime WebP/PNG) |
| :--- | :--- | :--- |
| Tranh toàn màn hình (Title / World Map / Mockup) | `2560 × 1440` – `3840 × 2160` | `1920 × 1080` (WebP chất lượng 90%) |
| Công trình kiến trúc lớn (Ngọ Môn, Điện Thái Hòa) | `2048 × 1024` – `2048 × 1536` | Tách lớp Base + Roof Occlusion (PNG/WebP trong suốt) |
| Gạch nền & mặt nước (Tileset) | `128 × 128 px` / tile (2x) | `64 × 64 px` / tile trong Atlas `2048 × 2048` |
| Sprite Nhân vật & NPC | `256 × 320 px` / frame (2x) | `128 × 160 px` / frame trong Texture Atlas |
| Chân dung đối thoại (Portraits) | `1024 × 1024 px` | `512 × 512 px` (PNG/WebP trong suốt) |
| Biểu tượng HUD & Khung UI | Vector SVG hoặc `256 × 256 px` | `64–128 px` sắc nét (9-slice cho khung hộp thoại) |

---

## 5. HƯỚNG SÁNG & ĐỘ MỀM BÓNG ĐỔ (LIGHT DIRECTION & SHADOW SOFTNESS)
- **Nguồn sáng chính (Key Light):** Nắng sớm dịu nhẹ từ hướng **Đông Nam (trên-phải xuống dưới-trái, góc phương vị ~35°)**.
- **Ánh sáng phản xạ (Ambient Bounce):** Ánh sáng ấm sắc ngà (`#F4ECD8`) hắt nhẹ từ sân gạch Bát Tràng và ánh xanh mát (`#78A5B3`) từ mặt hồ Thái Dịch.
- **Độ mềm bóng đổ (Shadow Softness):**
  - Bóng tiếp xúc (Contact shadow dưới bàn chân nhân vật, chân cột, bia đá): Đậm vừa (`opacity 32%`), biên mềm ngắn (`4–6 px` feather).
  - Bóng đổ kiến trúc & tán cây (Cast shadow): Đổ về hướng **dưới-trái**, biên mềm mịn (`12–18 px` feather), **tuyệt đối không dùng màu đen thuần** — sử dụng màu tím xanh trầm `#2B2D42` ở độ mờ `22%–30%`.

---

## 6. MẬT ĐỘ CHẤT LIỆU (TEXTURE DENSITY)
- **Tỷ lệ mật độ chi tiết (Detail Hierarchy — Quy tắc 60/30/10):**
  - **60% Bề mặt nghỉ mắt (Low-frequency):** Nền sân gạch Bát Tràng, mặt nước hồ Thái Dịch, khoảng cỏ thoáng — vân chất liệu nhẹ, độ tương phản thấp để nhân vật và điểm tương tác nổi bật rõ ràng.
  - **30% Chi tiết kiến trúc trung bình (Mid-frequency):** Tường gạch vồ rêu phong, mái ngói lưu ly, lan can đá, tán cây sứ — có nhịp điệu cọ vẽ rõ nhưng không gây nhiễu mắt.
  - **10% Điểm nhấn tiêu điểm (High-frequency):** Hoa văn pháp lam, bia đá phẩm trật, mái đao rồng, nhân vật chính, NPC và điểm sáng tương tác — độ sắc nét và tương phản cao nhất.

---

## 7. BẢNG MÀU DI SẢN HUẾ (COLOR PALETTE)
| Nhóm màu | Tên gọi | Mã Hex chuẩn | Vai trò |
| :--- | :--- | :--- | :--- |
| Son Cung Đình | *Imperial Vermilion* | `#9E2A2B` / `#B63B32` | Cột gỗ, cửa cung điện, điểm nhấn lễ nghi |
| Vàng Cổ Hoàng Lưu Ly | *Antique Golden Yellow* | `#C99738` / `#E0B85C` | Ngói hoàng lưu ly, thếp vàng, viền khung UI |
| Xanh Ngọc & Rêu Cổ | *Jade & Moss Green* | `#3F6A58` / `#648767` | Ngói thanh lưu ly, rêu cổ, tán cây sứ/vườn Huế |
| Ngà Ấm | *Warm Ivory* | `#F4ECD8` / `#E5D8BC` | Nền giấy sổ tay, vữa vôi, ánh sáng nắng sớm |
| Xanh Sông Hương | *Perfume River Blue* | `#4A7C8C` / `#78A5B3` | Mặt hồ Thái Dịch, sông Hương |
| Tím Huế Dịu | *Gentle Hue Violet* | `#7D5E82` / `#A78CAE` | Điểm nhấn trang phục, bóng đổ mát, sắc hoa |
| Đá Thanh & Gỗ Lim | *Bluestone & Ironwood* | `#6E7378` / `#4B382D` | Bậc đá, lan can, khung gỗ tối, đường nét mực |

---

## 8. CHẤT LƯỢNG ĐƯỜNG NÉT (LINE QUALITY)
- **Màu nét vẽ (Colored Lineart):** Sử dụng nét mực **nâu trầm `#3E2C23`** (cho kiến trúc, gỗ, nhân vật) và **xanh rêu/xám đá `#35453E`** (cho cây cối, đá thanh). Không dùng nét đen `#000000` cứng.
- **Độ dày nét phân cấp:**
  - Đường bao ngoài nhân vật & vật thể tương tác: `2.0 – 2.5 px` (ở chuẩn 1080p) để tách nền rõ ràng.
  - Đường nét kiến trúc & chi tiết bên trong: `1.2 – 1.8 px`, nét thanh đậm tự nhiên như bút sắt/cọ mảnh.
  - Bề mặt sàn và nền xa: Gần như không viền (lineless painterly) để tránh cảm giác lưới gạch thô.

---

## 9. CHI TIẾT MÔI TRƯỜNG & PHÂN LỚP (ENVIRONMENTAL DETAIL)
- **Tách bắt buộc 3 nhóm lớp hình ảnh:**
  1. **Mặt nền đi lại được (Walkable Ground):** Gạch Bát Tràng, đá thanh, cầu Trung Đạo, hồ sen (Lớp 1–3).
  2. **Vật thể kiến trúc & đạo cụ Y-Sorted:** Chân tường, cột, nền đài, bia đá, gốc cây, NPC, nhân vật (Lớp 4–7).
  3. **Lớp che khuất tiền cảnh (Foreground Occlusion):** Lầu Ngũ Phụng, mái hiên Điện Thái Hòa, tán cây sứ/phượng (Lớp 10) + hiệu ứng nắng/cánh hoa (Lớp 11).
- **Kể chuyện qua môi trường (Environmental Storytelling):** Rêu xanh mọc nơi khe đá gần hồ Thái Dịch, cánh hoa sen rụng nhẹ ven bờ kè, dây chắn bảo tồn trang nhã trong Điện Thái Hòa, bảng chú thích nhỏ gọn.

---

## 10. PHONG CÁCH HOẠT ẢNH (ANIMATION STYLE)
- **Kiểu hoạt ảnh:** Vẽ tay truyền thống khung-theo-khung (*Hand-drawn Frame-by-Frame Sprite Animation*) kết hợp chuyển động phụ mượt mà (tóc, vạt áo khoác, dây máy ảnh).
- **Tần số khung hình:**
  - `Idle` (4 hướng): 4–6 frame @ 8 FPS (nhịp thở nhẹ).
  - `Walk` (4 hướng): 8 frame @ 10–12 FPS (bước đi tự nhiên, không trượt chân).
  - `Run` (4 hướng): 8 frame @ 14 FPS (nghiêng người nhẹ về trước).
  - `Interact / Examine / Photo / Celebrate`: 6–8 frame @ 10–12 FPS.
  - Mặt nước Hồ Thái Dịch & hoa sen: 4–6 frame @ 4–6 FPS (gợn sáng dịu mắt).

---

## 11. THIẾT KẾ GIAO DIỆN NGƯỜI DÙNG (UI DESIGN)
- **Phong cách:** Khung giấy dó ngà ấm (`#F4ECD8`), nẹp gỗ sơn mài nâu trầm (`#3E2723`), chỉ viền vàng cổ (`#C99738`), họa tiết góc hình kỷ hà/hoa sen tối giản.
- **Màn hình Mở đầu:** Tranh minh họa toàn cảnh Ngọ Môn – Hoàng thành Huế chiếm 100% khung hình, tiêu đề thư pháp trang nhã, 3 nút gọn gàng (*Bắt đầu hành trình mới*, *Tiếp tục*, *Cài đặt*).
- **HUD tối giản:** Chiếm < 12% diện tích màn hình, nền bán trong suốt (`rgba(43, 31, 26, 0.78)`) đảm bảo tương phản chữ ≥ 4.5:1.

---

## 12. QUY TRÌNH SẢN XUẤT TÀI NGUYÊN 2D (2D ART PRODUCTION PIPELINE)
```text
[1. Tham chiếu Di tích Thực] → [2. Tạo/Vẽ Master 2x theo Prompt & Art Bible]
       ↓
[3. Kiểm duyệt Trực quan (Kiến trúc Huế, Phối cảnh 40°, Không lỗi chữ AI)]
       ↓
[4. Tách nền trong suốt (Alpha PNG) & Cắt lớp Base / Foreground Occlusion]
       ↓
[5. Đóng gói Texture Atlas (WebP + JSON) & Kiểm tra trên Preview Sheet / Mockup]
```
- **Tiêu chuẩn loại bỏ:** Mọi hình ảnh có chữ AI méo mó, sai đặc trưng kiến trúc Việt Nam, hoặc sai góc nhìn đều bị **từ chối và tạo lại** trước khi đưa vào trò chơi.
