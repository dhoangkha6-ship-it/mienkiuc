import type { HeritageHotspotData, NPCData } from './types';

export const CH02_METADATA = {
  id: 'ch02_lang_minh_mang',
  name: 'Chương 02: Lăng Minh Mạng (Hiếu Lăng)',
  shortName: 'Lăng Minh Mạng',
  defaultMapId: 'ch02_minhmang_tomb',
  layoutDisclaimer:
    'Chuyển thể không gian giáo dục (Educational Game Adaptation): Trục Thần Đạo dài khoảng 700m với gần 40 công trình của Hiếu Lăng được cô đọng tỷ lệ để học sinh thuận tiện đi bộ khám phá, vẫn giữ nguyên trình tự đối xứng đặc trưng.',
};

export const CH02_HOTSPOTS: HeritageHotspotData[] = [
  {
    id: 'hs_ch02_baidinh',
    name: 'Sân Bái Đình & Hàng Tượng Đá',
    actionLabel: 'Quan sát Sân Bái Đình [E]',
    x: 1100,
    y: 1990,
    radius: 135,
    authenticityLevel: 'verified',
    summary: 'Sân chầu lát gạch Bát Tràng với hai hàng tượng quan văn, quan võ, voi và ngựa đá đứng đối xứng chầu về trục Thần Đạo.',
    detailLines: [
      'Tại Sân Bái Đình, hai hàng tượng đá sa thạch đặt cân xứng hai bên trục đường chính — biểu trưng cho nghi lễ triều kiến trang nghiêm thời Nguyễn.',
      'Khu lăng khởi công xây dựng từ năm 1840 dưới triều vua Minh Mạng và hoàn tất năm 1843 dưới triều vua Thiệu Trị trên núi Cẩm Khê.',
    ],
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Hồ sơ Hiếu Lăng' },
      { code: 'SRC-UNESCO-1993', label: 'UNESCO World Heritage List (Complex of Hué Monuments)' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ch02_baidinh',
  },
  {
    id: 'hs_ch02_bidinh',
    name: 'Bi Đình & Bia Thánh Đức Thần Công',
    actionLabel: 'Đọc tư liệu Bi Đình [E]',
    x: 1100,
    y: 1705,
    radius: 135,
    authenticityLevel: 'verified',
    summary: 'Nhà bia hình vuông lợp ngói cổ, bên trong đặt tấm bia đá "Thánh Đức Thần Công" do vua Thiệu Trị soạn thảo.',
    detailLines: [
      'Bia "Thánh Đức Thần Công" ghi lại tiểu sử, tư tưởng trị quốc và công đức của vua Minh Mạng, đặt trên lưng rùa đá trong nhà Bi Đình.',
      'Toàn bộ công trình nằm chính giữa trục đối xứng Thần Đạo, mở đầu cho không gian tưởng niệm phía sau.',
    ],
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Tư liệu Bi Đình Hiếu Lăng' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ch02_bidinh',
  },
  {
    id: 'hs_ch02_sungan',
    name: 'Hiển Đức Môn & Điện Sùng Ân',
    actionLabel: 'Khảo sát Điện Sùng Ân [E]',
    x: 1100,
    y: 1290,
    radius: 155,
    authenticityLevel: 'verified',
    summary: 'Qua cổng tam quan Hiển Đức Môn là khu tẩm điện trung tâm Điện Sùng Ân — nơi thờ bài vị vua Minh Mạng và Tá Thiên Nhân Hoàng hậu.',
    detailLines: [
      'Hiển Đức Môn mở lối vào khu vực tẩm điện mang dáng dấp trang nghiêm, bao quanh bởi tường gạch và rừng thông xanh mát.',
      'Điện Sùng Ân xây dựng theo kiểu trùng thiềm điệp ốc đặc trưng kiến trúc cung đình Huế, hài hòa giữa màu đỏ son, mái ngói lưu ly vàng hổ phách và nền đá thanh.',
    ],
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Điện Sùng Ân' },
      { code: 'SRC-DNTTC', label: 'Đại Nam Thực Lục — Tư liệu xây dựng Hiếu Lăng' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ch02_sungan',
  },
  {
    id: 'hs_ch02_minhlau',
    name: 'Minh Lâu & Hồ Trừng Minh',
    actionLabel: 'Chiêm ngưỡng Minh Lâu [E]',
    x: 1100,
    y: 785,
    radius: 155,
    authenticityLevel: 'verified',
    summary: 'Lầu hai tầng 8 mái nằm trên đồi Tam Tài, soi bóng xuống mặt nước Hồ Trừng Minh phẳng lặng giữa rừng thông.',
    detailLines: [
      'Minh Lâu (Lầu Sáng) là điểm nhấn thi vị của Hiếu Lăng: kiến trúc vuông 2 tầng, 8 mái cong mềm mại, kết nối hài hòa giữa đồi cây, mặt hồ và bầu trời.',
      'Bao quanh khu vực là Hồ Trừng Minh và các cây cầu đá uốn cong, tạo nên sự cân bằng tuyệt đẹp giữa nét uy nghi cung đình và cảnh quan thiên nhiên Huế.',
    ],
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Minh Lâu' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ch02_minhlau',
  },
  {
    id: 'hs_ch02_buuthanh',
    name: 'Cầu Thông Minh Chính Trực & Bửu Thành',
    actionLabel: 'Tìm hiểu Bửu Thành [E]',
    x: 1100,
    y: 350,
    radius: 145,
    authenticityLevel: 'verified',
    summary: 'Cầu đá bắc qua hồ Tân Nguyệt dẫn lên đồi Khải Trạch — nơi đặt vòng tường gạch Bửu Thành khép lại trục Thần Đạo.',
    detailLines: [
      'Cầu Thông Minh Chính Trực là điểm nối cuối cùng trên trục Thần Đạo, dẫn từ Minh Lâu qua hồ hình trăng khuyết (Hồ Tân Nguyệt) tới Bửu Thành.',
      'Bửu Thành là vòng tường gạch tròn bao quanh phần mộ yên tĩnh giữa rừng thông, hoàn thiện bố cục kiến trúc – cảnh quan chuẩn mực bậc nhất triều Nguyễn.',
    ],
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Bửu Thành Hiếu Lăng' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ch02_buuthanh',
  },
];

export const CH02_NPCS: NPCData[] = [
  {
    id: 'npc_ch02_lamhai',
    name: 'Thầy Lâm Hải',
    role: 'Chuyên gia Kiến trúc Cảnh quan (Nhân vật hư cấu)',
    category: 'architecture_researcher',
    spriteKey: 'npc_minhquan_front',
    portraitKey: 'portrait_baoson',
    x: 990,
    y: 2095,
    interactionRadius: 135,
    patrolRoute: [
      { x: 990, y: 2095, pauseMs: 3600 },
      { x: 990, y: 2050, pauseMs: 2800 },
    ],
    authenticityLevel: 'fictional_gameplay',
    isFictionalGuide: true,
    greetingLines: [
      'Chào em đã đặt chân tới Hiếu Lăng — Lăng vua Minh Mạng giữa đồi thông núi Cẩm Khê!',
    ],
    hintLines: [
      'Hãy quan sát kỹ Sân Bái Đình và nhà Bi Đình nằm thẳng hàng ngay trước mặt em nhé.',
    ],
    questId: 'q_ch02_01_than_dao',
  },
  {
    id: 'npc_ch02_ngocmai',
    name: 'Cô Ngọc Mai',
    role: 'Hướng dẫn viên Hiếu Lăng (Nhân vật hư cấu)',
    category: 'heritage_guide',
    spriteKey: 'npc_thuha_front',
    portraitKey: 'portrait_lanhuong',
    x: 1295,
    y: 1270,
    interactionRadius: 130,
    patrolRoute: [
      { x: 1295, y: 1270, pauseMs: 3500 },
      { x: 1295, y: 1160, pauseMs: 2600 },
    ],
    authenticityLevel: 'fictional_gameplay',
    isFictionalGuide: true,
    greetingLines: [
      'Xin chào nhà thám hiểm trẻ! Từ Điện Sùng Ân nhìn ra Minh Lâu và Hồ Trừng Minh, em có thấy sự thanh tĩnh đặc biệt của nơi này không?',
    ],
    hintLines: [
      'Em hãy bước qua khu Điện Sùng Ân, lên tới Minh Lâu và dùng máy ảnh [C] ghi lại vẻ đẹp hài hòa với thiên nhiên nhé!',
    ],
    questId: 'q_ch02_02_thien_nhien',
  },
  {
    id: 'npc_ch02_giabao',
    name: 'Anh Gia Bảo',
    role: 'Nhà nghiên cứu Di sản trẻ (Nhân vật hư cấu)',
    category: 'conservation_specialist',
    spriteKey: 'npc_minhtin_front',
    portraitKey: 'portrait_tranlam',
    x: 905,
    y: 785,
    interactionRadius: 135,
    authenticityLevel: 'fictional_gameplay',
    isFictionalGuide: true,
    greetingLines: [
      'Chào bạn! Mình đang vẽ sơ đồ bố cục trục Thần Đạo của Hiếu Lăng ngay bên cầu vào Minh Lâu.',
    ],
    hintLines: [
      'Hãy khảo sát tới Bửu Thành phía bắc rồi quay lại đây cùng mình thực hành thử thách Kiến tạo Trục Thần Đạo nhé!',
    ],
    questId: 'q_ch02_03_bo_cuc_hieu_lang',
  },
];
