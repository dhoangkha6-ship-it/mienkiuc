# TÀI LIỆU THIẾT KẾ TRÒ CHƠI (GAME DESIGN DOCUMENT — GDD)
**Tên trò chơi:** Huế: Miền Ký Ức (*Hue: Echoes of the Imperial City*)  
**Phiên bản tài liệu:** 1.0 (Giai đoạn 01 — Thiết kế tổng thể & Vertical Slice Chương 01)  
**Thể loại:** RPG Phiêu lưu Khám phá Giáo dục 2D (2D Narrative Exploration Educational RPG)  
**Nền tảng:** Trình duyệt Web máy tính (tối ưu cho máy tính trường học) & hỗ trợ điều khiển cảm ứng tùy chọn  
**Độ phân giải tham chiếu:** 1920 × 1080 (tỷ lệ 16:9, co giãn đáp ứng)  
**Đối tượng người chơi:** Học sinh THCS Việt Nam (11–15 tuổi)  
**Ngôn ngữ:** Tiếng Việt chuẩn ngữ pháp và dấu thanh.

---

## 1. TẦM NHÌN CỐT LÕI & ĐỊNH VỊ SẢN PHẨM

*Huế: Miền Ký Ức* là một trò chơi nhập vai phiêu lưu 2D vẽ tay cao cấp, nơi học sinh hóa thân thành nhà thám hiểm trẻ tuổi trực tiếp đặt chân vào các không gian di sản Cố đô Huế, quan sát kiến trúc, trò chuyện cùng nhân vật bản địa, chụp ảnh tư liệu, điều tra hiện vật và giải mã các câu đố lịch sử.

### Nguyên tắc thiết kế trải nghiệm
1. **Chơi là Học — Học qua Hành động:** Người chơi không bị buộc phải đọc các bảng chữ dài. Kiến thức lịch sử được tiết lộ từng lớp thông qua việc tự tay bước tới, quan sát chi tiết kiến trúc, so sánh hiện vật, chụp ảnh và hoàn thành thử thách tương tác.
2. **Cảm giác của một tựa game indie cao cấp:** Thế giới có chiều sâu không gian, ánh sáng tự nhiên, hoạt ảnh mượt mà, âm thanh môi trường sống động (tiếng gió sông Hương, tiếng chuông xa, tiếng bước chân trên gạch Bát Tràng/đá Thanh).
3. **Trung thực lịch sử tuyệt đối:** Mọi thông tin đều được phân định rõ ba tầng:
   - `[XÁC THỰC LỊCH SỬ]`: Sự kiện, niên đại, kết cấu kiến trúc có nguồn sử liệu/bảo tồn kiểm chứng.
   - `[PHỤC DỰNG GIÁO DỤC]`: Tỷ lệ thu gọn không gian hoặc tái hiện trực quan để phù hợp tầm nhìn 2D và lứa tuổi THCS.
   - `[HƯ CẤU LỐI CHƠI]`: Tuyến truyện phiêu lưu, nhân vật học sinh, lời thoại, manh mối câu đố.

---

## 2. CỐT TRUYỆN & NHÂN VẬT CHƠI ĐƯỢC

### 2.1. Tiền đề cốt truyện `[HƯ CẤU LỐI CHƠI]`
Mùa hè trước năm học lớp 8, trong lúc phụ giúp sắp xếp kho tư liệu cũ của thư viện trường tại Huế, hai bạn học sinh phát hiện một cuốn **Sổ tay Thực địa** bìa vải gấm đã phai màu, bên trong kẹp những bức ký họa dang dở về mười địa danh di sản Cố đô cùng những dòng ghi chú bằng mực tím của một nhà nghiên cứu mỹ thuật cổ từ nhiều thập kỷ trước. Nhiều trang bản vẽ bị mờ nhòe hoặc thiếu mảnh ghép chú thích.

Được sự đồng hành của các chuyên gia bảo tồn, hướng dẫn viên và nghệ nhân tại Huế, người chơi lên đường trực tiếp đến từng di tích để **quan sát lại bằng mắt mình, ghi chép, chụp ảnh đối chiếu và hoàn thiện cuốn Sổ tay Thực địa**.

### 2.2. Hai nhân vật học sinh điều khiển được (Playable Characters)
Người chơi chọn một trong hai nhân vật khi bắt đầu hành trình (có thể đổi trang phục/nhân vật ở điểm nghỉ hoặc menu tùy chọn mà không mất tiến trình):

| Thuộc tính | **Minh Khôi** (Nam — 13 tuổi) | **Thảo Nguyên** (Nữ — 13 tuổi) |
| :--- | :--- | :--- |
| **Vai trò trong CLB** | Thành viên ghi chép kiến trúc & nhiếp ảnh | Thành viên nghiên cứu lịch sử & phác thảo mỹ thuật |
| **Ngoại hình** | Tóc đen gọn, ánh mắt tò mò, áo sơ mi ngắn tay màu ngà ấm phối gilê xanh rêu nhạt, quần kaki, đeo máy ảnh nhỏ bên hông, balô vải bố | Tóc buộc nửa gọn gàng, kẹp tóc họa tiết hoa sen nhỏ, áo khoác mỏng sắc tím Huế dịu trên nền áo trắng ngà, chân váy quần năng động, đeo túi chéo đựng sổ phác thảo |
| **Tỷ lệ & Phong cách** | 2D minh họa vẽ tay, tỷ lệ trẻ trung (~4.5–5 đầu), biểu cảm rõ nét, ánh sáng đồng bộ bối cảnh | 2D minh họa vẽ tay, tỷ lệ trẻ trung (~4.5–5 đầu), biểu cảm tinh tế, ánh sáng đồng bộ bối cảnh |
| **Bộ hoạt ảnh bắt buộc** | Đứng yên (4 hướng), Đi bộ (4 hướng), Chạy (4 hướng), Tương tác, Quan sát hiện vật, Chụp ảnh, Ăn mừng khám phá | Đứng yên (4 hướng), Đi bộ (4 hướng), Chạy (4 hướng), Tương tác, Quan sát hiện vật, Chụp ảnh, Ăn mừng khám phá |

### 2.3. Điều khiển nhân vật
- **Di chuyển:** `WASD` hoặc phím mũi tên (chuẩn hóa vector chéo để tốc độ đi chéo không nhanh hơn đi thẳng).
- **Chạy nhanh:** Giữ `Shift`.
- **Tương tác / Nói chuyện / Khám phá:** `E` (hoặc nhấp vào nút ngữ cảnh khi ở gần).
- **Mở Bản đồ Thế giới:** `M`.
- **Mở Sổ tay Thực địa:** `J`.
- **Chế độ Máy ảnh (Chụp di sản):** `C`.
- **Tạm dừng / Cài đặt:** `Esc`.
- **Điều khiển cảm ứng (tùy chọn):** Cần điều hướng ảo (virtual joystick) bên trái + cụm nút hành động (`Tương tác`, `Chụp ảnh`, `Sổ tay`) bên phải, tự bật hoặc bật trong Cài đặt.
- **Hộp va chạm (Collision Box):** Đặt tại vùng bàn chân nhân vật (foot-level hitbox) để nhân vật đi sát chân tường, đứng trước/sau cột và mái hiên tự nhiên theo sắp xếp chiều sâu trục Y (Y-sorting).

---

## 3. CẤU TRÚC THẾ GIỚI 10 CHƯƠNG & DI CHUYỂN LIÊN VÙNG

> **Lưu ý quan trọng:** 10 chương dưới đây là **cấu trúc phân chương của trò chơi** phục vụ hành trình giáo dục, **không phải** danh mục phân loại chính thức của UNESCO.

| Chương | Địa danh | Bản sắc thị giác chủ đạo | Trọng tâm học tập |
| :--- | :--- | :--- | :--- |
| **01 (Vertical Slice)** | **Hoàng thành Huế** | Son cung đình, hoàng lưu ly, thanh lưu ly, đá thanh, hồ sen Thái Dịch | Quy hoạch trục dũng đạo, Ngọ Môn, Lầu Ngũ Phụng, Điện Thái Hòa, triều nghi nhà Nguyễn |
| **02** | **Lăng Minh Mạng** | Rừng thông xanh ngọc, hồ Trừng Minh, đối xứng nghiêm trang | Triết lý Nho giáo, kiến trúc đăng đối và hòa hợp thiên nhiên |
| **03** | **Lăng Tự Đức** | Tím Huế dịu, mặt hồ Lưu Khiêm, cầu gỗ, bóng liễu thơ mộng | Kiến trúc vườn cảnh lãng mạn, văn chương và tâm thế vua Tự Đức |
| **04** | **Lăng Khải Định** | Xám đá cổ kính bên ngoài, khảm sành sứ & thủy tinh rực rỡ bên trong | Giao thoa kiến trúc Đông – Tây và nghệ thuật khảm sành sứ Huế |
| **05** | **Chùa Thiên Mụ** | Xanh sông Hương, tháp Phước Duyên 7 tầng, nắng chiều vàng cổ | Phật giáo Đàng Trong, lịch sử chúa Nguyễn Hoàng, kiến trúc tháp cổ |
| **06** | **Đàn Nam Giao** | Đồi thông, ba tầng đàn (Tròn – Vuông), rêu phong trầm mặc | Lễ tế Giao, quan niệm "Trời tròn – Đất vuông" |
| **07** | **Hổ Quyền và Điện Voi Ré** | Tường gạch vồ nâu đỏ, đấu trường hình vành khăn cổ kính | Lịch sử tượng binh triều Nguyễn và công trình đấu trường độc nhất |
| **08** | **Văn Miếu Huế** | Bia tiến sĩ trên lưng rùa đá, cổng tam quan ven sông Hương | Truyền thống hiếu học, khoa cử triều Nguyễn |
| **09** | **Nhà vườn truyền thống Huế** | Xanh vườn cây ăn trái, nhà rường gỗ mít, bình phong và bể cạn | Kiến trúc nhà rường, phong thủy dân gian và nếp sống Huế |
| **10** | **Bảo tàng Cổ vật Cung đình Huế** | Điện Long An gỗ chạm tinh xảo, ánh sáng trưng bày ấm áp | Cổ vật hoàng gia, pháp lam, trang phục cung đình và công tác bảo tồn |

### Bản đồ Thế giới & Chuyển cảnh liên vùng
- **Bản đồ Thế giới (Destination-Selection World Map):** Bản đồ minh họa nghệ thuật vùng sông Hương — núi Ngự với 10 điểm di tích đánh dấu trực quan (trạng thái: Chưa mở khóa / Đang khám phá / Đã hoàn thành).
- **Chuyển cảnh di chuyển:** Khi di chuyển giữa các di tích ở xa nhau, trò chơi hiển thị **cảnh chuyển tiếp minh họa (illustrated transition scene)** (ví dụ: đạp xe qua cầu Trường Tiền, ngồi thuyền dọc sông Hương, đi dưới hàng cây phượng) kèm một ghi chú văn hóa ngắn. Tuyệt đối không mô phỏng đường phố sai lệch hay cho nhân vật đi xuyên sông/nhà cửa.

---

## 4. THIẾT KẾ CHI TIẾT VERTICAL SLICE — CHƯƠNG 01: HOÀNG THÀNH HUẾ

Chương 01 là trọng tâm ưu tiên tuyệt đối để chứng minh chất lượng mỹ thuật, kỹ thuật và giá trị giáo dục trước khi mở rộng sang 9 chương tiếp theo.

### 4.1. Bố cục không gian & Chuyển cảnh
Bố cục tuân thủ **trục chính Nam – Bắc (Trục Dũng Đạo)** đã được xác thực lịch sử, đồng thời có ghi chú rõ `[PHỤC DỰNG GIÁO DỤC]` về việc rút ngắn khoảng cách đi bộ giữa các khu vực để nhịp chơi mượt mà.

```
         [BẮC]
    ┌──────────────────────┐
    │  KHU VỰC 5:          │  ← Vùng quan sát di sản mở rộng (Tả Vu / Hữu Vu / Hành lang)
    │  Khu Tả Vu - Hữu Vu  │    (Cửa sau Điện Thái Hòa dẫn tới)
    └──────────┬───────────┘
               │ (Cửa chuyển cảnh)
    ┌──────────┴───────────┐
    │  KHU VỰC 4 (NỘI THẤT)│  ← Không gian tham quan nội thất Điện Thái Hòa
    │  Bên trong Điện      │    (Ngai vàng, bửu tán, cột son thếp vàng — vùng bảo vệ không được trèo qua)
    │  Thái Hòa            │
    └──────────┬───────────┘
               │ (Cửa chính / Lối tham quan)
    ┌──────────┴───────────┐
    │  KHU VỰC 3:          │  ← Sân Đại Triều Nghi (2 tầng sân, hàng bia đá Văn giai - Võ giai,
    │  Sân Đại Triều Nghi  │    đỉnh đồng / vạc trang trí, mặt tiền Điện Thái Hòa)
    │  & Mặt tiền Điện     │
    └──────────┬───────────┘
               │ (Đi qua Cầu Trung Đạo)
    ┌──────────┴───────────┐
    │  KHU VỰC 2:          │  ← Hồ Thái Dịch (2 bên đầy hoa sen), Cầu Trung Đạo 3 nhịp,
    │  Hồ Thái Dịch &      │    Cổng biểu tượng / lối ra từ Ngọ Môn
    │  Cầu Trung Đạo       │
    └──────────┬───────────┘
               │ (Đi xuyên qua cổng Ngọ Môn — vùng chuyển cảnh / cổng vòm có lớp che tiền cảnh)
    ┌──────────┴───────────┐
    │  KHU VỰC 1:          │  ← Quảng trường lối vào phía Nam, góc nhìn toàn cảnh Ngọ Môn
    │  Lối vào & Khu quan  │    và Lầu Ngũ Phụng, quầy đón khách/bảng hướng dẫn,
    │  sát Ngọ Môn         │    điểm xuất phát (Spawn) & lối thoát ra Bản đồ Thế giới (Exit)
    └──────────────────────┘
         [NAM]
```

### 4.2. Phân định tính xác thực tại Chương 01
- **`[XÁC THỰC LỊCH SỬ]`:**
  - Ngọ Môn là cổng chính phía Nam của Hoàng thành Huế, xây dựng năm 1833 dưới triều vua Minh Mạng; gồm nền đài hình chữ U (5 lối đi: chính giữa cho Vua, 2 cửa bên cho quan văn – quan võ, 2 cửa nách cho binh lính và voi ngựa) và Lầu Ngũ Phụng bên trên (2 tầng, 9 bộ mái lợp ngói hoàng lưu ly ở giữa và thanh lưu ly ở hai bên).
  - Cầu Trung Đạo bắc qua hồ Thái Dịch dẫn thẳng từ Ngọ Môn đến Sân Đại Triều Nghi.
  - Điện Thái Hòa khởi công xây dựng năm 1805 dưới triều vua Gia Long, dời và dựng lại quy mô hơn vào năm 1833 dưới triều vua Minh Mạng; là nơi diễn ra các lễ Đại triều (mùng 1 và ngày rằm âm lịch, lễ đăng quang, tiếp sứ thần).
  - Sân Đại Triều Nghi gồm 2 bậc sân, hai bên đặt các hàng đá ghi phẩm trật quan lại (Văn giai bên trái nhìn từ trong điện ra / phía Đông, Võ giai bên phải / phía Tây).
- **`[PHỤC DỰNG GIÁO DỤC]`:**
  - Chiều dài thực tế từ quảng trường Ngọ Môn đến Tả Vu – Hữu Vu được thu gọn tỷ lệ bản đồ để người chơi đi bộ trong khoảng 30–45 giây giữa các khu vực chính mà không bị mỏi tay.
  - Một số khu vực hạn chế tiếp cận ngoài đời thực (như vùng sát ngai vàng Điện Thái Hòa) được đặt hàng rào dây bảo vệ trong game — người chơi đứng ngoài hàng rào để quan sát/soi chi tiết qua ống ngắm, đảm bảo giáo dục ý thức bảo tồn di sản.
- **`[HƯ CẤU LỐI CHƠI]`:**
  - Cuốn Sổ tay Thực địa bị mờ chú thích, các điểm sáng gợi ý manh mối kiến trúc (hotspot), lời thoại và câu đố tương tác cùng các NPC.

### 4.3. Hệ thống NPC trong Chương 01 (Nguyên bản)
Mỗi NPC có sprite đứng yên/di chuyển theo lộ trình, chân dung đối thoại (portrait) vẽ tay đồng bộ phong cách, lời thoại phân nhánh ngắn gọn (tối đa 2–3 câu mỗi lượt thoại):

1. **Cô Lan Hương** (*Hướng dẫn viên di sản* — Khu vực Lối vào Ngọ Môn): Đón người chơi, giới thiệu bối cảnh Hoàng thành, giao nhiệm vụ khởi đầu và gợi ý cách dùng Máy ảnh thực địa.
2. **Chú Bảo Sơn** (*Chuyên gia bảo tồn kiến trúc* — Trước Ngọ Môn & Mặt tiền Điện Thái Hòa): Giải thích kết cấu nền đài Ngọ Môn, kỹ thuật mái trùng thiềm điệp ốc, nghệ thuật pháp lam; dẫn dắt mini-game Phục dựng & Quyết định bảo tồn.
3. **Bác Trần Lâm** (*Giám tuyển / Nghiên cứu viên sử liệu* — Sân Đại Triều Nghi & Nội thất Điện Thái Hòa): Dẫn dắt người chơi điều tra hệ thống phẩm trật Văn giai – Võ giai và dòng thời gian lịch sử Điện Thái Hòa.
4. **Nghệ nhân Minh Tín** (*Nghệ nhân phục chế gốm & pháp lam* — Khu hành lang Tả Vu): Chia sẻ về ngói hoàng lưu ly, thanh lưu ly và hoa văn rồng mây cung đình.
5. **Bạn Gia Huy** (*Học sinh nghiên cứu* — Bên bờ Hồ Thái Dịch): Bạn đồng trang lứa đang ghi chép về hoa sen và trục đối xứng, tạo tương tác gần gũi và gợi ý manh mối phụ.
6. **Cô Thu Hà** (*Du khách yêu nhiếp ảnh* — Quảng trường Ngọ Môn): Chia sẻ góc nhìn du khách, góp phần tạo không khí sống động cho di tích.

### 4.4. Chuỗi Nhiệm vụ & 4 Mini-game Giáo dục (Chương 01)

Mọi nhiệm vụ đều có đủ 8 thành phần theo quy chuẩn: Mục tiêu học tập, Động lực cốt truyện, Khám phá bắt buộc, Chứng cứ cần tìm, Tương tác người chơi, Tiêu chí hoàn thành, Phản hồi giáo dục, Nguồn kiểm chứng.

#### Nhiệm vụ 1: *Bóng Dáng Năm Cửa, Chín Mái* (Khu vực Ngọ Môn)
- **Cơ chế:** **Săn ảnh Di sản (Photo Hunt)** + **Quan sát Môi trường (Environmental Observation)**.
- **Mục tiêu học tập:** Nhận diện đúng cấu trúc Ngọ Môn (5 lối đi, nền đài chữ U) và Lầu Ngũ Phụng (9 bộ mái, 2 màu ngói lưu ly).
- **Diễn biến:** Cô Lan Hương nhờ người chơi tìm lại 3 góc chụp chuẩn cho trang ký họa bị mờ trong Sổ tay: (1) Toàn cảnh 5 cửa Ngọ Môn từ quảng trường, (2) Chi tiết mái hoàng lưu ly và thanh lưu ly của Lầu Ngũ Phụng, (3) Bậc đá và cầu Trung Đạo nhìn từ cổng vòm. Khi bật chế độ Máy ảnh (`C`), người chơi di chuyển khung ngắm, điều chỉnh tiêu cự/vị trí đứng để bắt đúng đối tượng kiến trúc.
- **Tiêu chí hoàn thành:** Chụp đủ 3 bức ảnh đạt yêu cầu khung hình và lưu vào Sổ tay Thực địa.

#### Nhiệm vụ 2: *Giải Mã Kết Cấu Ngọ Môn* (Khu vực Ngọ Môn & Chú Bảo Sơn)
- **Cơ chế:** **Phục dựng Kiến trúc (Architecture Reconstruction)** + **Phân loại (Matching & Classification)**.
- **Mục tiêu học tập:** Hiểu quy định sử dụng 5 cửa Ngọ Môn thời Nguyễn và cấu tạo tầng mái Lầu Ngũ Phụng.
- **Diễn biến:** Trên bản vẽ phục dựng tương tác do Chú Bảo Sơn mở ra, người chơi kéo-thả/lắp ghép đúng các bộ phận mái (mái giữa hoàng lưu ly, mái cánh thanh lưu ly) và ghép đúng đối tượng được đi qua từng cửa (Cửa chính giữa: Vua; Cửa tả/hữu: Quan văn – Quan võ; Hai cửa nách: Binh lính, voi ngựa).
- **Tiêu chí hoàn thành:** Lắp đúng cấu trúc mái và phân loại chính xác quy định 5 cửa.

#### Nhiệm vụ 3: *Hàng Bia Sân Đại Triều* (Khu vực Sân Đại Triều Nghi & Điện Thái Hòa)
- **Cơ chế:** **Điều tra Lịch sử (Detective Investigation)** + **Soi Hiện vật (Artifact Inspection)**.
- **Mục tiêu học tập:** Nắm được ý nghĩa Sân Đại Triều Nghi, phân biệt hai bậc sân, vị trí Văn giai – Võ giai và vai trò Điện Thái Hòa.
- **Diễn biến:** Bác Trần Lâm đưa ra một mảnh ghi chép cổ bị khuyết về vị trí đứng của các quan trong buổi lễ Đại triều. Người chơi tự đi khám phá hai bên sân Đại Triều Nghi, soi cận cảnh các bia đá phẩm trật (hiện vật tương tác phóng to có thể xoay/rê kính lúp tìm chữ), thu thập 3 chứng cứ thực địa rồi sắp xếp lại sơ đồ vị trí triều nghi.
- **Tiêu chí hoàn thành:** Thu thập đủ 3 chứng cứ bia đá/kiến trúc trên sân và hoàn thành sơ đồ triều nghi.

#### Nhiệm vụ 4: *Giữ Lại Hồn Xưa Điện Thái Hòa* (Nội thất Điện Thái Hòa & Hành lang Tả Vu)
- **Cơ chế:** **Quyết định Bảo tồn (Conservation Decisions)** + **Dòng thời gian (Timeline Puzzle)**.
- **Mục tiêu học tập:** Hiểu các mốc lịch sử tiêu biểu (1805, 1833, 1945) gắn với Điện Thái Hòa – Ngọ Môn và nguyên tắc bảo tồn di sản bền vững.
- **Diễn biến:**
  1. Trong khu tham quan Điện Thái Hòa, người chơi quan sát 3 hiện vật/chi tiết kiến trúc (bộ khung gỗ sơn son thếp vàng, thơ văn trên kiến trúc cung đình *Nhất thi nhất họa*, mái trùng thiềm điệp ốc).
  2. Chú Bảo Sơn đưa ra 3 tình huống bảo tồn thực tế (ví dụ: một mảng gỗ bị ẩm mốc/bạc màu — chọn phương án xử lý khoa học giữ nguyên chất liệu gốc thay vì sơn phủ màu công nghiệp mới hoàn toàn). Mỗi lựa chọn đều có phản hồi giải thích lý do khoa học.
  3. Cuối cùng, người chơi sắp xếp 4 thẻ sự kiện lên trục Dòng thời gian lịch sử để khép lại Chương 01 và mở khóa Bản đồ Thế giới đến các chương sau.

---

## 5. HỆ THỐNG TIẾN TRÌNH: SỔ TAY THỰC ĐỊA (*FIELD JOURNAL*)

*Huế: Miền Ký Ức* sử dụng hệ thống **Sổ tay Thực địa** nguyên bản (tuyệt đối không sử dụng mô hình hộ chiếu di sản).

### Các phân mục trong Sổ tay Thực địa (`J`)
1. **Di tích đã khám phá:** Danh sách tiến độ từng khu vực trong mỗi chương, trạng thái mở khóa.
2. **Thư viện Ảnh thực địa:** Toàn bộ ảnh do chính người chơi chụp bằng Máy ảnh (`C`), kèm ngày chụp và chú thích kiến trúc.
3. **Hồ sơ Kiến trúc:** Các chi tiết kiến trúc đã quan sát/giải mã (kèm nhãn phân biệt *Xác thực lịch sử / Phục dựng giáo dục*).
4. **Hồ sơ Hiện vật & Chứng cứ:** Các bia đá, cổ vật, họa tiết pháp lam đã soi cận cảnh và thu thập.
5. **Nhật ký Nhiệm vụ:** Theo dõi trạng thái nhiệm vụ theo 5 giai đoạn bền vững:
   - `not_started` (Chưa nhận)
   - `active` (Đang thực hiện)
   - `evidence_collected` (Đã thu thập chứng cứ)
   - `ready_for_submission` (Sẵn sàng báo cáo/trả nhiệm vụ)
   - `completed` (Đã hoàn thành — lưu vĩnh viễn, không ép làm lại)
6. **Ghi chú Cảm nhận (Reflection Notes):** Cho phép học sinh chọn hoặc gõ ngắn ghi chú suy nghĩ của riêng mình sau mỗi chương (lưu cục bộ trong IndexedDB).
7. **Thành tựu Học tập:** Các huy hiệu thực địa ghi nhận năng lực (ví dụ: *Ống kính Ngũ Phụng*, *Nhà Phục dựng Trẻ*, *Người Giữ Hồn Di sản*).

### Hai chế độ chơi
- **Học tập có hướng dẫn (Guided Learning):** Hiển thị mũi tên định hướng nhẹ, mục tiêu cụ thể trên HUD và gợi ý ngữ cảnh từ NPC.
- **Khám phá tự do (Free Exploration):** Ẩn mũi tên chỉ đường, cho phép học sinh tự do dạo bước, chụp ảnh và tự tìm điểm tương tác theo ý thích; có thể chuyển đổi bất kỳ lúc nào trong Cài đặt.

---

## 6. GIAO DIỆN NGƯỜI DÙNG (UI/UX)

### 6.1. Màn hình Mở đầu (Title Screen)
- Toàn màn hình (1920 × 1080 tham chiếu), nền là **tranh minh họa vẽ tay độ phân giải cao phong cảnh Ngọ Môn – Hoàng thành Huế** trong ánh nắng sớm dịu nhẹ, có chuyển động tinh tế (mây trôi nhẹ, cánh hoa/lá bay, mặt nước lấp lánh).
- Logo chữ thư pháp hiện đại trang nhã: **HUẾ: MIỀN KÝ ỨC** (*Hue: Echoes of the Imperial City*).
- Cụm nút gọn gàng, tinh tế:
  - **Bắt đầu hành trình mới**
  - **Tiếp tục hành trình** (chỉ bật khi có dữ liệu lưu trong IndexedDB)
  - **Cài đặt**
- Tuyệt đối không có bố cục trang web tin tức, thẻ bài doanh nghiệp hay thanh điều hướng kiểu website.

### 6.2. HUD trong trò chơi (Tối giản — Không gian game chiếm > 85% màn hình)
- **Góc trên trái:** Nhãn địa điểm nhỏ gọn (ví dụ: *Hoàng thành Huế — Quảng trường Ngọ Môn*) + dòng mục tiêu hiện tại ngắn gọn (có thể thu gọn).
- **Góc trên phải:** Cụm biểu tượng nhỏ (Nút Bản đồ nhỏ `M`, Sổ tay Thực địa `J`, Máy ảnh `C`, Cài đặt/Tạm dừng `Esc`).
- **Ngữ cảnh tại nhân vật:** Biểu tượng phím `[E]` kèm động từ ngắn (*Quan sát*, *Trò chuyện*, *Bước vào*, *Soi bia đá*) nổi lên mượt mà khi nhân vật tiến vào vùng tương tác.
- **Hộp thoại NPC:** Đặt phía dưới màn hình, có khung chân dung nhân vật vẽ tay bên trái, tên + vai trò, nội dung tiếng Việt rõ ràng (tùy chỉnh cỡ chữ), lựa chọn phân nhánh khi cần.
