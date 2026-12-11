# KIẾN TRÚC KỸ THUẬT (TECHNICAL ARCHITECTURE)
**Dự án:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản:** 1.0 (Giai đoạn 01)

---

## 1. NGĂN XẾP CÔNG NGHỆ (TECHNOLOGY STACK — KHÓA PHIÊN BẢN ỔN ĐỊNH)

| Thành phần | Công nghệ lựa chọn | Phiên bản mục tiêu (khóa qua lockfile) | Lý do lựa chọn |
| :--- | :--- | :--- | :--- |
| **Game Engine** | **Phaser 3** | `3.87.0` (ổn định, LTS WebGL + Canvas fallback) | Engine 2D thực thụ, vòng lặp game delta-time, camera mượt, hỗ trợ Tiled JSON, Texture Atlas, hệ thống vật lý Arcade nhẹ cho máy tính trường học |
| **Ngôn ngữ** | **TypeScript** | `5.7.x` (`strict: true`) | An toàn kiểu dữ liệu cho cấu trúc nhiệm vụ, lịch sử và bản lưu |
| **Build Tool** | **Vite** | `6.x` | Khởi chạy nhanh, đóng gói tách chunk theo chương (code splitting) |
| **Bản đồ 2D** | **Tiled JSON Map** | Tiled JSON `1.10+` | Tiêu chuẩn công nghiệp cho bản đồ nhiều lớp, hỗ trợ object layer (collision, trigger, spawn) |
| **Lưu trữ cục bộ** | **IndexedDB** (`idb` hoặc wrapper thuần TS) | `idb@8.x` | Lưu dữ liệu lớn cục bộ (ảnh chụp thực địa dạng Blob/WebP + tiến trình Sổ tay) không phụ thuộc máy chủ |
| **Âm thanh** | **Web Audio API** + Phaser Sound | Native Browser API | Tách kênh Nhạc nền (BGM), Môi trường (Ambient), Hiệu ứng (SFX), kiểm soát âm lượng mượt |
| **Kiểm thử tự động** | **Playwright** + **Vitest** | `playwright@1.50+`, `vitest@3.x` | Kiểm thử đơn vị logic nhiệm vụ/lưu trữ + kiểm thử trình duyệt thực tế (di chuyển, va chạm, chuyển cảnh, chụp ảnh màn hình) |

> **Nguyên tắc kiến trúc:** Phaser 3 là trái tim thực thi thế giới trò chơi (WebGL ưu tiên, tự động dự phòng sang Canvas 2D trên máy trường học đời cũ). Lớp HTML/CSS chỉ đóng vai trò giao diện hỗ trợ tiếp cận (Sổ tay Thực địa, Cài đặt, Hộp thoại cỡ chữ lớn) phủ đồng bộ lên khung hiển thị 1920×1080, tuyệt đối không thay thế thế giới trò chơi.

---

## 2. CẤU TRÚC THƯ MỤC DỰ ÁN (PROJECT DIRECTORY STRUCTURE)

```text
hue-mien-ky-uc/
├── PROJECT_INSTRUCTIONS.md          # Quy tắc cốt lõi bất khả xâm phạm
├── docs/                            # 7 tài liệu quy hoạch Giai đoạn 01
├── public/
│   └── assets/
│       ├── common/                  # UI, font tiếng Việt, âm thanh lõi, sprite nhân vật chính
│       ├── worldmap/                # Tranh nền mở đầu, bản đồ thế giới, cảnh chuyển tiếp
│       └── chapters/
│           └── ch01_hoang_thanh/    # Tài nguyên tải lười (lazy-load) riêng cho Chương 01
│               ├── maps/            # Tiled JSON: ch01_ngomon_courtyard.json, ch01_thaihoa_int.json
│               ├── atlases/         # Texture atlases (.webp + .json)
│               ├── portraits/       # Chân dung NPC Chương 01
│               └── audio/           # Nhạc nền & âm thanh môi trường Chương 01
├── src/
│   ├── main.ts                      # Điểm khởi tạo Phaser.Game & Scale Manager
│   ├── config/
│   │   ├── gameConfig.ts            # Cấu hình 1920x1080, WebGL/Canvas, Arcade Physics
│   │   └── qualityPresets.ts        # Chế độ Chất lượng cao vs. Chế độ Tối ưu máy trường học
│   ├── engine/
│   │   ├── scenes/
│   │   │   ├── BootScene.ts         # Khởi tạo hệ thống, đọc cài đặt & IndexedDB
│   │   │   ├── PreloadScene.ts      # Tải tài nguyên theo chương + thanh tiến trình thực
│   │   │   ├── TitleScene.ts        # Màn hình mở đầu minh họa Huế
│   │   │   ├── WorldMapScene.ts     # Bản đồ chọn địa danh 10 chương
│   │   │   ├── TransitionScene.ts   # Cảnh chuyển tiếp minh họa giữa các di tích
│   │   │   ├── ExplorationScene.ts  # Cảnh khám phá chính (đọc Tiled 11 lớp)
│   │   │   └── HUDScene.ts          # Lớp HUD tối giản chạy song song
│   │   ├── entities/
│   │   │   ├── PlayerController.ts  # Di chuyển delta-time, chuẩn hóa chéo, hitbox chân, hoạt ảnh
│   │   │   ├── NPCEntity.ts         # Lộ trình di chuyển, tương tác, trạng thái nhiệm vụ
│   │   │   └── InteractiveHotspot.ts# Điểm quan sát kiến trúc, cửa chuyển cảnh, vật thể di sản
│   │   ├── map/
│   │   │   ├── TiledMapLoader.ts    # Nạp 11 lớp, tách Foreground Occlusion, dựng va chạm
│   │   │   └── DepthSortSystem.ts   # Sắp xếp chiều sâu động theo tọa độ Y chân vật thể
│   │   ├── input/
│   │   │   └── InputManager.ts      # Phím WASD/Arrows/Shift/E/M/J/C/Esc + Touch Controls
│   │   └── audio/
│   │       └── AudioManager.ts      # Web Audio kênh BGM/Ambient/SFX + crossfade
│   ├── systems/
│   │   ├── EventBus.ts              # Giao tiếp bất đồng bộ an toàn giữa Phaser và UI Overlay
│   │   ├── QuestManager.ts          # Máy trạng thái 5 bước bền vững
│   │   ├── DialogueManager.ts       # Hội thoại phân nhánh có điều kiện nhiệm vụ
│   │   ├── FieldJournalSystem.ts    # Quản lý Sổ tay Thực địa, ảnh chụp, chứng cứ, cảm nhận
│   │   ├── PhotoCameraSystem.ts     # Cơ chế khung ngắm máy ảnh, kiểm tra góc chụp & lưu ảnh
│   │   └── SaveManager.ts           # Lưu/tải IndexedDB tự động + điểm kiểm tra an toàn
│   ├── minigames/
│   │   ├── MiniGameHost.ts          # Điều phối mở/đóng mini-game, tạm dừng di chuyển nhân vật
│   │   ├── PhotoHuntGame.ts         # Mini-game 1: Săn ảnh Ngọ Môn – Lầu Ngũ Phụng
│   │   ├── ArchitectureBuilder.ts   # Mini-game 2: Phục dựng mái & 5 cửa Ngọ Môn
│   │   ├── ArtifactInspector.ts     # Mini-game 3: Soi bia đá Văn/Võ giai & sơ đồ Đại Triều
│   │   └── ConservationTimeline.ts  # Mini-game 4: Quyết định bảo tồn & Dòng thời gian
│   ├── content/                     # TÁCH BIỆT 100% NỘI DUNG LỊCH SỬ KHỎI ENGINE
│   │   ├── types.ts                 # Schema xác thực lịch sử (authenticityLevel, sources, review)
│   │   └── ch01_hoang_thanh/
│   │       ├── quests.ts            # Dữ liệu 4 nhiệm vụ Chương 01
│   │       ├── dialogues.ts         # Hội thoại 6 NPC
│   │       ├── hotspots.ts          # Điểm quan sát kiến trúc & chú thích 3 tầng xác thực
│   │       └── heritageRecords.ts   # Hồ sơ hiện vật, mốc thời gian & trích dẫn nguồn
│   └── ui/                          # Lớp giao diện hỗ trợ tiếp cận (DOM Overlay gọn nhẹ)
│       ├── DialogueOverlay.ts       # Hộp thoại có chân dung vẽ tay & cỡ chữ tùy chỉnh
│       ├── FieldJournalOverlay.ts   # Giao diện Sổ tay Thực địa
│       ├── SettingsOverlay.ts       # Đồ họa, âm thanh, cỡ chữ, giảm chuyển động, chế độ chơi
│       └── TouchControlsOverlay.ts  # Phím ảo cảm ứng tùy chọn
└── tests/
    ├── unit/                        # Vitest: QuestManager, SaveManager, ContentValidator
    └── e2e/                         # Playwright: khởi chạy game, di chuyển, tương tác, chụp ảnh
```

---

## 3. HỆ THỐNG BẢN ĐỒ 11 LỚP & SẮP XẾP CHIỀU SÂU (Y-SORTING)

Mỗi tệp bản đồ Tiled JSON được `TiledMapLoader.ts` ánh xạ vào đúng **11 lớp độ sâu (depth)** cố định để bảo đảm tính nhất quán:

| Lớp | Tên lớp trong Tiled | Loại lớp | Giá trị Depth (Phaser) | Hành vi kỹ thuật |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `01_Ground` | Tile/Image Layer | `10` | Nền đất, bãi cỏ cơ sở |
| 2 | `02_Roads_Walkable` | Tile/Image Layer | `20` | Gạch Bát Tràng, đá thanh, cầu Trung Đạo |
| 3 | `03_Water_Terrain` | Tile/Image + Animated | `30` | Hồ Thái Dịch, gợn nước, bờ kè đá |
| 4 | `04_Architecture` | Object/Sprite Layer | `Y-Sorted (1000 + y)` | Chân tường, cột, nền đài Ngọ Môn, Điện Thái Hòa |
| 5 | `05_Decorations` | Object/Sprite Layer | `Y-Sorted (1000 + y)` | Bia đá phẩm trật, đỉnh đồng, đèn đá, dây chắn |
| 6 | `06_Vegetation` | Object/Sprite Layer | `Y-Sorted (1000 + y)` | Thân cây sứ, hoa sen, chậu kiểng |
| 7 | `07_Interactive_Objects` | Object Layer | `Y-Sorted (1000 + y)` | Điểm sáng tương tác, NPC, bảng thông tin |
| 8 | `08_Collision_Data` | Object Layer (Ẩn) | — | Tạo `StaticGroup` va chạm Arcade (tường, nước, cửa khóa, vùng bảo tồn) |
| 9 | `09_Trigger_Zones` | Object Layer (Ẩn) | — | Vùng chuyển cảnh (`door_enter`, `exit_to_map`), vùng phát thoại tự động, vùng góc chụp ảnh |
| 10 | `10_Foreground_Occlusion` | Sprite/Image Layer | `5000 + y` | Mái cổng Ngọ Môn, mái hiên Điện Thái Hòa, tán cây cao; tự làm mờ nhẹ `alpha = 0.78` khi nhân vật đứng khuất phía sau |
| 11 | `11_Ambient_Effects` | Particle/Shader Layer | `9000` | Tia nắng, cánh hoa bay (tắt khi bật *Giảm chuyển động* hoặc *Chế độ Tối ưu*) |

### Quy tắc di chuyển & Va chạm
- **Delta-time movement:** Vận tốc tính theo `speed * (delta / 1000)` để tốc độ di chuyển đồng nhất trên màn hình 60Hz, 120Hz hay máy cấu hình thấp 30 FPS.
- **Chuẩn hóa vector chéo:** Khi nhấn đồng thời 2 phím hướng (ví dụ `W + D`), vector `(vx, vy)` được chuẩn hóa độ dài về `1.0` trước khi nhân vận tốc (`walkSpeed = 220 px/s`, `runSpeed = 340 px/s`).
- **Hộp va chạm bàn chân (Foot-level Hitbox):** Sprite `128 × 160 px` có `body.setSize(36, 20)` đặt tại chân (`offset(46, 134)`), đồng bộ điểm neo `origin(0.5, 0.92)` giúp Y-sorting chính xác tuyệt đối.
- **Tọa độ xuất phát & chuyển cảnh an toàn:** Mọi điểm `spawn` và `transition_target` được định nghĩa rõ trong Tiled Object Layer và tự động kiểm tra bằng bài test đơn vị (không nằm chồng lên bất kỳ hình chữ nhật va chạm nào trong `08_Collision_Data`).

---

## 4. LƯỢC ĐỒ LƯU TRỮ INDEXEDDB (`SaveManager.ts`)

Cơ sở dữ liệu cục bộ tên `HueMienKyUcDB` (schema version `1`):
- **`save_slots`:** Lưu thông tin phiên chơi hiện tại (nhân vật đã chọn: `minh_khoi` | `thao_nguyen`, chương hiện tại, bản đồ hiện tại, tọa độ `(x, y)` an toàn gần nhất, chế độ chơi `guided` | `free`, tổng thời gian chơi).
- **`quests_state`:** Lưu từ điển `questId -> { status, collectedEvidenceIds[], completedAt, attempts }`.
- **`journal_entries`:** Lưu hồ sơ kiến trúc, hiện vật đã mở khóa, ghi chú cảm nhận học sinh và thành tựu.
- **`captured_photos`:** Lưu ảnh chụp thực địa từ máy ảnh trong game dưới dạng `Blob` (WebP nén nhẹ) kèm metadata (`photoId`, `locationId`, `timestamp`, `caption`, `verifiedTargetId`).
- **`user_settings`:** Lưu tùy chọn đồ họa (`high` | `optimized`), âm lượng (`master`, `bgm`, `ambient`, `sfx`), cỡ chữ (`normal` | `large` | `xlarge`), giảm chuyển động (`reducedMotion`), bật/tắt điều khiển cảm ứng (`touchControls`).

---

## 5. HIỆU NĂNG CHO MÁY TÍNH TRƯỜNG HỌC & KHẢ NĂNG TIẾP CẬN

1. **Tải tài nguyên theo chương (Chapter-based Lazy Loading):** Khi vào Chương 01, game chỉ tải gói tài nguyên `common` + `ch01_hoang_thanh`. Khi rời chương, giải phóng bộ nhớ texture của chương cũ (`textures.remove`) để giữ RAM ổn định dưới 450 MB.
2. **Hai chế độ đồ họa:**
   - *Chất lượng cao (High Quality):* Đầy đủ hiệu ứng hạt môi trường, ánh sáng dịu, hoạt ảnh mặt nước mượt, độ phân giải render 100%.
   - *Chế độ Tối ưu (Optimized Mode):* Tắt hiệu ứng hạt nền, giảm tỷ lệ DPR tối đa `1.0`, giảm tần suất cập nhật hiệu ứng phụ — đảm bảo tối thiểu 30–60 FPS trên máy tính trường học không có GPU rời.
3. **Khả năng tiếp cận (Accessibility):**
   - Điều hướng toàn bộ menu, Sổ tay Thực địa và hộp thoại bằng bàn phím (`Tab`, `Enter`, `Esc`, phím mũi tên).
   - Tùy chọn **Giảm chuyển động (Reduced Motion):** Tắt rung camera, tắt hiệu ứng parallax/hạt bay, chuyển cảnh bằng mờ dần nhẹ.
   - Tùy chọn **Cỡ chữ:** 3 mức cỡ chữ tiếng Việt rõ nét.
   - Hoạt động **100% ngoại tuyến** sau khi tải ứng dụng (không phụ thuộc CDN bên ngoài cho phông chữ hay tài nguyên trong lúc chơi).
