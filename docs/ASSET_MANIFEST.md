# DANH MỤC TÀI NGUYÊN & KẾT QUẢ KIỂM DUYỆT (ASSET MANIFEST)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** 2.0 (Giai đoạn 02 — Đã sản xuất & Kiểm duyệt Trực quan Gói Mỹ thuật Đợt 1 Chương 01)

> **Nguyên tắc minh bạch:** Mọi tệp tài nguyên dưới đây đều đã được mở kiểm tra trực quan (visual review). Những hạng mục đã có tệp thực và đạt chuẩn mỹ thuật được đánh dấu `verified_ready`; những hạng mục mở rộng cho các giai đoạn sau (hoạt ảnh nhiều khung hình, nội thất Điện Thái Hòa, Bản đồ Thế giới 10 chương, âm thanh) được ghi rõ `pending_production` kèm prompt sẵn sàng sản xuất.

---

## 1. BẢNG ĐỐI CHIẾU 10 NHÓM TÀI NGUYÊN BẮT BUỘC — CHƯƠNG 01 (ĐÃ KIỂM DUYỆT TRỰC QUAN)

| Nhóm | Hạng mục yêu cầu | Tệp Master (`1344×756`, 16:9) | Tệp PNG Trong suốt đã tách lớp (`public/assets/...`) | Trạng thái | Ghi chú kiểm duyệt trực quan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01** | Ngọ Môn & Lầu Ngũ Phụng | `chapters/ch01_hoang_thanh/master/g01_ngomon_nguphung_sheet.jpg` | `sprites/architecture/arch_ngomon_base.png`<br>`sprites/foreground/fg_nguphung_pavilion_roof.png` | `verified_ready` | Đúng nền đài chữ U, 5 lối đi (3 chữ nhật + 2 vòm), 9 mái hoàng/thanh lưu ly. Đã tách sạch nền đài (Layer 4) và mái che (Layer 10) bằng thuật toán connected-component. *Lưu ý nhỏ:* bóng đổ nền đài hơi ngả sang phải-dưới, sẽ cân bằng bằng lớp bóng mềm trong Phaser. |
| **02** | Mái cung đình, tường, hành lang & cột | `chapters/ch01_hoang_thanh/master/g02_palace_corridor_wall_sheet.jpg` | `sprites/architecture/arch_thaihoa_palace.png`<br>`sprites/architecture/arch_tavu_corridor.png`<br>`sprites/architecture/arch_palace_wall.png` | `verified_ready` | Đúng kiến trúc trùng thiềm điệp ốc Điện Thái Hòa, cột sơn son, bậc đá thanh, hành lang Tả Vu mái xanh lưu ly, tường gạch vồ rêu phong. Không chữ AI lỗi. |
| **03** | Gạch sân & đường lát đá thanh | `chapters/ch01_hoang_thanh/master/g03_g04_ground_water_bridge_sheet.jpg` | `sprites/ground/ground_battrang_tiles.png`<br>`sprites/ground/ground_bluestone_path.png`<br>`sprites/ground/ground_stone_stairs.png` | `verified_ready` | Gạch Bát Tràng rêu khe, đường đá thanh và bậc tam cấp đồng bộ màu sắc và mật độ nét thấp (low-frequency) giúp nhân vật nổi bật. |
| **04** | Hồ sen & hoạt ảnh mặt nước + Cầu Trung Đạo | `chapters/ch01_hoang_thanh/master/g03_g04_ground_water_bridge_sheet.jpg` | `sprites/ground/water_thaidich_f1.png`<br>`sprites/ground/water_thaidich_f2.png`<br>`sprites/ground/water_thaidich_f3.png`<br>`sprites/architecture/bridge_cau_trungdao.png` | `verified_ready` | 3 khung gợn nước xanh sông Hương, bờ kè đá, lá sen, hoa sen hồng và Cầu Trung Đạo có lan can hoa chanh truyền thống Huế. |
| **05** | Cây cối, hoa, bụi cây & trang trí sân vườn | `chapters/ch01_hoang_thanh/master/g05_g06_flora_props_ceramics_sheet.jpg` | `sprites/props/veg_frangipani_tree.png`<br>`sprites/props/veg_poinciana_tree.png`<br>`sprites/props/veg_garden_bushes.png`<br>`sprites/props/prop_mandarin_stele.png`<br>`sprites/props/prop_bronze_cauldron.png`<br>`sprites/props/prop_bonsai_pot.png`<br>`sprites/props/prop_stone_lantern.png`<br>`sprites/props/prop_binh_phong.png` | `verified_ready` | Cây đại (sứ), cây phượng, bụi cây, bia đá phẩm trật (trống chữ sạch sẽ để phủ chữ chuẩn), đỉnh đồng, chậu bonsai, đèn đá, bình phong Huế. |
| **06** | Họa tiết gốm & pháp lam cung đình | `chapters/ch01_hoang_thanh/master/g05_g06_flora_props_ceramics_sheet.jpg` | `sprites/props/motif_hoang_luu_ly.png`<br>`sprites/props/motif_thanh_luu_ly.png`<br>`sprites/props/motif_phap_lam_panel.png`<br>`sprites/props/motif_ceramic_dragon.png` | `verified_ready` | Ngói hoàng lưu ly, thanh lưu ly, ô hộc pháp lam hoa sen và rồng khảm sành sứ tinh xảo, sẵn sàng dùng cho Mini-game Phục dựng & Soi hiện vật. |
| **07** | Hai nhân vật học sinh chơi được | `common/characters/g07_playable_students_sheet.jpg` | `common/characters/sprites/char_minhkhoi_front.png`<br>`common/characters/sprites/char_thaonguyen_front.png` | `verified_ready` | Minh Khôi & Thảo Nguyên đủ 4 góc nhìn (trước, sau, trái, phải) + tư thế chụp ảnh/đọc sổ. Tỷ lệ ~4.5 đầu, đồng bộ phong cách vẽ tay. |
| **08** | Ít nhất 3 thiết kế NPC | `chapters/ch01_hoang_thanh/master/g08_npcs_sheet.jpg` | `sprites/npcs/npc_lanhuong_front.png`<br>`sprites/npcs/npc_baoson_front.png`<br>`sprites/npcs/npc_tranlam_front.png` | `verified_ready` | Cô Lan Hương (áo dài tím Huế hoa sen), Chú Bảo Sơn (áo thực địa + bản vẽ + kính lúp), Bác Trần Lâm (kính tròn + hộp cổ vật), đủ góc trước & 3/4. |
| **09** | Chân dung đối thoại (Dialogue Portraits) | `chapters/ch01_hoang_thanh/master/g09_dialogue_portraits_sheet.jpg` | `sprites/portraits/portrait_minhkhoi.png`<br>`sprites/portraits/portrait_thaonguyen.png`<br>`sprites/portraits/portrait_lanhuong.png`<br>`sprites/portraits/portrait_baoson.png`<br>`sprites/portraits/portrait_tranlam.png` | `verified_ready` | Cả 5 chân dung có biểu cảm ấm áp, nhất quán tuyệt đối với thiết kế toàn thân, tách nền trong suốt sạch sẽ. |
| **10** | Vật liệu HUD, Menu & Màn hình Mở đầu | `worldmap/g10a_title_background.jpg`<br>`common/ui/g10b_hud_menu_ui_kit.jpg` | Sử dụng trực tiếp (10A) và cắt 9-slice/icon từ (10B) ở Giai đoạn 03 | `verified_ready` | Tranh mở đầu Ngọ Môn nắng sớm giàu cảm xúc, chừa khoảng trời sạch cho logo. Bộ UI giấy dó – gỗ sơn mài – viền vàng cổ hoàn toàn trống chữ, không lỗi chữ AI. |
| **Mockup** | Bối cảnh In-Game & Bảng Xem trước | `docs/art_preview/ch01_environment_mockup.jpg`<br>`docs/art_preview/CH01_VISUAL_PREVIEW_SHEET.png` | Xem trực quan tại `docs/art_preview/index.html` | `verified_ready` | Chứng minh tỷ lệ nhân vật so với Ngọ Môn – Cầu Trung Đạo – Hồ Thái Dịch – Sân Đại Triều Nghi – Điện Thái Hòa đạt chuẩn RPG 2D cao cấp. |

---

## 2. TÀI NGUYÊN MỞ RỘNG CẦN SẢN XUẤT Ở CÁC ĐỢT TIẾP THEO (`pending_production`)

Các tài nguyên dưới đây không nằm trong yêu cầu tối thiểu của Gói Mỹ thuật Đợt 1 (Giai đoạn 02) nhưng cần thiết khi đi sâu vào hoạt ảnh khung-theo-khung, nội thất và âm thanh ở các giai đoạn tiếp theo:

| Mã tài nguyên | Mô tả | Trạng thái | Prompt / Kế hoạch sản xuất |
| :--- | :--- | :--- | :--- |
| `env_ch01_thaihoa_int` | Nội thất khu tham quan Điện Thái Hòa (cột son thếp vàng, ngai vàng sau dây chắn bảo vệ) | `pending_production` | `Oblique top-down 3/4 hand-painted 2D RPG interior map of Thai Hoa Palace, Hue Imperial City. Lacquered imperial vermilion wooden pillars with antique gold dragon motifs, warm glowing lanterns, raised golden throne platform behind a tasteful velvet museum barrier rope, polished wooden and terracotta floor. Soft atmospheric lighting, no text, no characters.` |
| `bg_worldmap_hue` | Bản đồ Thế giới minh họa vùng sông Hương – 10 di tích Huế | `pending_production` | `High-resolution hand-painted illustrated RPG world map of Hue, Vietnam (16:9). Artistic bird's-eye cartographic painting showing Perfume River, Ngu Binh Mountain, miniature landmarks for 10 Hue heritage sites in warm parchment, jade green, river blue, and gentle Hue violet. No unreadable AI text labels.` |
| `anim_students_walk_run` | Chuỗi 8 khung hình Walk/Run (4 hướng) & hành động Interact/Examine/Celebrate cho Minh Khôi & Thảo Nguyên | `pending_production` | Dựng từ bộ turnaround `g07_playable_students_sheet.jpg` đã duyệt, xuất thành Texture Atlas Phaser 3 (`128×160 px/frame`). |
| `npc_ch01_secondary` | 3 NPC phụ Chương 01 (Nghệ nhân Minh Tín, Bạn Gia Huy, Cô Thu Hà) + 2 biểu cảm bổ sung (`happy`, `curious`) | `pending_production` | Tuân thủ cùng bộ prompt chuẩn như `g08_npcs_sheet.jpg` và `g09_dialogue_portraits_sheet.jpg`. |
| `audio_ch01_pack` | Nhạc nền Huế (BGM), âm thanh môi trường sân điện, tiếng bước chân, màn trập máy ảnh, lật sổ | `pending_production` | Tích hợp ở giai đoạn Âm thanh Web Audio (`.ogg` + `.mp3`). |

---

## 3. CÔNG CỤ PIPELINE TỰ ĐỘNG ĐÃ THIẾT LẬP
- **Tệp quy trình:** `tools/process_art_pack.ps1` (sử dụng C# `LockBits` tốc độ cao):
  - Tự động cắt lớp từ các Master Sheet (`1344×756`).
  - Xóa nền trắng bằng thuật toán **Border Flood-Fill** (giữ nguyên màu trắng bên trong áo sơ mi, cánh hoa sen, mắt nhân vật).
  - Lọc **Largest Connected Component** cho các công trình xếp chéo (như Ngọ Môn & Lầu Ngũ Phụng) để đảm bảo tách lớp tuyệt đối sạch.
  - Tự động kết xuất bảng kiểm duyệt `docs/art_preview/CH01_VISUAL_PREVIEW_SHEET.png` (`2400×1620`).
