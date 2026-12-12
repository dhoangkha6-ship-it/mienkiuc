# DANH MỤC TÀI SẢN CHÍNH THỨC (FINAL ASSET MANIFEST)
**Dự án:** Huế: Miền Ký Ức  
**Tiêu chuẩn:** 100% đồ họa 2D vẽ tay độ phân giải cao (JPG/PNG nền trong suốt), không dùng hình khối nguyên thủy hay pixel art.

## 1. Bản đồ Thế giới & Giao diện Chung
- `public/assets/world_map/hue_world_map.jpg` — Bản đồ minh họa Sông Hương & 10 địa danh di sản Huế (16:9).
- `public/assets/worldmap/g10a_title_background.jpg` — Tranh nền Màn hình Chính Ngọ Môn bình minh (16:9).

## 2. Nhân vật Học sinh (Sprite Sheet 36 khung hình 192×360)
- `public/assets/common/characters/sheets/char_minhkhoi_sheet.png` — Minh Khôi (4 hướng × 7 trạng thái).
- `public/assets/common/characters/sheets/char_thaonguyen_sheet.png` — Thảo Nguyên (4 hướng × 7 trạng thái).
- `public/assets/common/characters/sprites/char_minhkhoi_front.png`, `char_thaonguyen_front.png` — Ảnh chọn nhân vật.

## 3. Gói Tài sản Chương 01: Hoàng thành Huế (Đại Nội)
- **Bản đồ 11 lớp Tiled JSON:** `ch01_imperial_courtyard.json` (`2400×2000`), `ch01_thaihoa_hall.json` (`1920×1120`).
- **Kiến trúc & Tiền cảnh:** `arch_ngomon_base.png`, `fg_nguphung_pavilion_roof.png`, `arch_thaihoa_palace.png`, `arch_tavu_corridor.png`, `arch_palace_wall.png`, `bridge_cau_trungdao.png`.
- **Nền & Nước động 3 khung:** `ground_battrang_tiles.png`, `ground_bluestone_path.png`, `ground_stone_stairs.png`, `water_thaidich_f1..f3.png`.
- **Thực vật, Đạo cụ & Họa tiết gốm/pháp lam:** `veg_frangipani_tree.png`, `veg_poinciana_tree.png`, `veg_garden_bushes.png`, `prop_mandarin_stele.png`, `prop_bronze_cauldron.png`, `prop_bonsai_pot.png`, `prop_stone_lantern.png`, `prop_binh_phong.png`, `motif_hoang_luu_ly.png`, `motif_thanh_luu_ly.png`, `motif_phap_lam_panel.png`, `motif_ceramic_dragon.png`.
- **6 NPC & Chân dung đối thoại:** `npc_lanhuong_front.png`, `npc_baoson_front.png`, `npc_tranlam_front.png`, `npc_minhquan_front.png`, `npc_minhtin_front.png`, `npc_thuha_front.png` cùng bộ `portrait_*.png`.

## 4. Gói Tài sản Chương 02: Lăng Minh Mạng (Hiếu Lăng — Lazy Loaded)
- **Tranh chuyển cảnh Key Art:** `public/assets/chapters/ch02_lang_minh_mang/key_art/ch02_minhmang_transition.jpg`.
- **Bản đồ 11 lớp Tiled JSON:** `public/assets/chapters/ch02_lang_minh_mang/maps/ch02_minhmang_tomb.json` (`2200×2400`).
- **Kiến trúc gốc Hiếu Lăng:** `ch02_hienduc_mon.png`, `ch02_dien_sungan.png`, `ch02_minh_lau.png`, `ch02_bi_dinh.png`.
- **Cảnh quan & Đạo cụ gốc Hiếu Lăng:** `ch02_cau_thongminh.png`, `ch02_pine_trees.png`, `ch02_baidinh_statues.png`, `ch02_buuthanh_gate.png`.

## 5. Âm thanh Môi trường & Hiệu ứng
- Tổng hợp nguyên bản 100% bằng Web Audio API trong `src/engine/audio/AudioManager.ts` (gió, chim sớm, âm sắc ngũ cung Huế, bước chân, chuông khám phá, nhấn nút UI).
