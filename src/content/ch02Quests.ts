import type { QuestDefinition } from './types';

export const CH02_QUESTS: QuestDefinition[] = [
  {
    id: 'q_ch02_01_than_dao',
    chapterId: 'ch02_lang_minh_mang',
    title: 'Trục Thần Đạo đối xứng',
    questGiverNpcId: 'npc_ch02_lamhai',
    prerequisiteQuestIds: [],
    objectiveShort: 'Khảo sát Sân Bái Đình, Bi Đình và báo cáo với Thầy Lâm Hải',
    narrativeIntro:
      'Thầy Lâm Hải mời em bắt đầu hành trình tìm hiểu điểm độc đáo nhất của Lăng Minh Mạng: trục Thần Đạo đối xứng nghiêm ngặt từ Sân Bái Đình đến Bi Đình.',
    learningObjectives: [
      'Nhận diện bố cục trục đối xứng đặc trưng của Lăng Minh Mạng (Hiếu Lăng).',
      'Hiểu ý nghĩa của hàng tượng đá Sân Bái Đình và bia Thánh Đức Thần Công trong Bi Đình.',
    ],
    explorationLocations: ['Sân Bái Đình', 'Bi Đình'],
    requiredObjects: ['Hàng tượng đá Bái Đình', 'Bia Thánh Đức Thần Công'],
    objectives: [
      {
        id: 'obj_ch02_q1_baidinh',
        type: 'explore_hotspot',
        targetId: 'hs_ch02_baidinh',
        description: 'Quan sát hai hàng tượng đá đối xứng tại Sân Bái Đình',
        hint: 'Đi thẳng lên chính giữa sân phía trước nhà bia và nhấn [E] tại Sân Bái Đình.',
      },
      {
        id: 'obj_ch02_q1_bidinh',
        type: 'explore_hotspot',
        targetId: 'hs_ch02_bidinh',
        description: 'Đọc tư liệu bia "Thánh Đức Thần Công" tại Bi Đình',
        hint: 'Tiến lên nhà bia mái cổ ngay phía bắc Sân Bái Đình và nhấn [E].',
      },
    ],
    educationalFeedback:
      'Xuất sắc! Em đã nắm vững phần mở đầu của trục Thần Đạo Hiếu Lăng — nơi kiến trúc đá và nghi lễ triều Nguyễn thể hiện tính uy nghiêm, chuẩn mực.',
    journalRecord: {
      id: 'jr_ch02_q1',
      title: 'Trục Thần Đạo & Bia Thánh Đức Thần Công',
      summary: 'Khảo sát Sân Bái Đình và Bi Đình tại Lăng Minh Mạng (1840–1843).',
      historicalNote:
        'Lăng Minh Mạng nằm trên núi Cẩm Khê, gồm gần 40 công trình bố trí cân đối dọc theo một trục thẳng gọi là Thần Đạo.',
      authenticityLevel: 'verified',
      citations: [
        { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Hồ sơ Hiếu Lăng' },
      ],
    },
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Hồ sơ Hiếu Lăng' },
      { code: 'SRC-UNESCO-1993', label: 'UNESCO World Heritage List (1993)' },
    ],
    needsTeacherReview: false,
  },
  {
    id: 'q_ch02_02_thien_nhien',
    chapterId: 'ch02_lang_minh_mang',
    title: 'Hòa điệu Kiến trúc và Thiên nhiên',
    questGiverNpcId: 'npc_ch02_ngocmai',
    prerequisiteQuestIds: [],
    objectiveShort: 'Khảo sát Điện Sùng Ân, Minh Lâu và chụp ảnh tư liệu [C] tại Hiếu Lăng',
    narrativeIntro:
      'Cô Ngọc Mai muốn em cảm nhận cách người xưa lồng ghép khu tẩm điện, lầu Minh Lâu hai tầng tám mái vào giữa đồi thông và mặt hồ Trừng Minh.',
    learningObjectives: [
      'Phân tích sự kết hợp hài hòa giữa kiến trúc cung đình Huế và cảnh quan sông núi tự nhiên.',
      'Ghi lại ảnh tư liệu điền dã về không gian Điện Sùng Ân – Minh Lâu.',
    ],
    explorationLocations: ['Điện Sùng Ân', 'Minh Lâu – Hồ Trừng Minh'],
    requiredObjects: ['Điện Sùng Ân', 'Lầu Minh Lâu', 'Ảnh điền dã'],
    objectives: [
      {
        id: 'obj_ch02_q2_sungan',
        type: 'explore_hotspot',
        targetId: 'hs_ch02_sungan',
        description: 'Khảo sát cổng Hiển Đức Môn & Điện Sùng Ân',
        hint: 'Tiến tới khu tẩm điện chính Điện Sùng Ân ở trung tâm bản đồ và nhấn [E].',
      },
      {
        id: 'obj_ch02_q2_minhlau',
        type: 'explore_hotspot',
        targetId: 'hs_ch02_minhlau',
        description: 'Chiêm ngưỡng Minh Lâu soi bóng xuống Hồ Trừng Minh',
        hint: 'Đi tiếp về phía bắc qua khu Điện Sùng Ân để tới lầu Minh Lâu 2 tầng.',
      },
      {
        id: 'obj_ch02_q2_photo',
        type: 'take_photo',
        targetId: 'any_zone',
        description: 'Chụp ảnh điền dã [C] ghi lại cảnh quan Hiếu Lăng',
        hint: 'Nhấn phím [C] khi đang đứng trong khuôn viên Lăng Minh Mạng để lưu ảnh vào Sổ tay.',
      },
    ],
    educationalFeedback:
      'Tuyệt vời! Lăng Minh Mạng được đánh giá là kiệt tác quy hoạch cảnh quan triều Nguyễn nhờ sự giao hòa giữa kiến trúc trang nghiêm và thiên nhiên đồi thông – mặt nước.',
    journalRecord: {
      id: 'jr_ch02_q2',
      title: 'Điện Sùng Ân & Minh Lâu giữa Hồ Trừng Minh',
      summary: 'Ghi nhận nghệ thuật quy hoạch kiến trúc gắn liền thiên nhiên tại Hiếu Lăng.',
      historicalNote:
        'Minh Lâu (Lầu Sáng) gồm 2 tầng 8 mái đặt trên đồi Tam Tài, tạo điểm cân bằng thị giác mềm mại giữa mặt hồ và rừng thông.',
      authenticityLevel: 'verified',
      citations: [
        { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Minh Lâu & Điện Sùng Ân' },
      ],
    },
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
    ],
    needsTeacherReview: false,
  },
  {
    id: 'q_ch02_03_bo_cuc_hieu_lang',
    chapterId: 'ch02_lang_minh_mang',
    title: 'Kiến tạo Trục Thần Đạo Hiếu Lăng',
    questGiverNpcId: 'npc_ch02_giabao',
    prerequisiteQuestIds: [],
    objectiveShort: 'Khảo sát Bửu Thành và hoàn thành thử thách Sắp xếp Trục Thần Đạo Hiếu Lăng',
    narrativeIntro:
      'Anh Gia Bảo nhờ em khảo sát điểm kết thúc Bửu Thành ở phía bắc, sau đó cùng thực hành mini-game chuyên biệt của Chương 02: dựng lại trình tự 5 công trình chuẩn xác trên Trục Thần Đạo Hiếu Lăng.',
    learningObjectives: [
      'Ghi nhớ trình tự không gian chuẩn xác từ ngoài vào trong của Lăng Minh Mạng.',
      'Hiểu vai trò của Cầu Thông Minh Chính Trực và vòng tường Bửu Thành.',
    ],
    explorationLocations: ['Cầu Thông Minh Chính Trực', 'Bửu Thành'],
    requiredObjects: ['Bửu Thành', 'Bản đồ trục Thần Đạo hoàn chỉnh'],
    objectives: [
      {
        id: 'obj_ch02_q3_buuthanh',
        type: 'explore_hotspot',
        targetId: 'hs_ch02_buuthanh',
        description: 'Đi qua Cầu Thông Minh Chính Trực và tìm hiểu Bửu Thành',
        hint: 'Tiến lên phía bắc qua cầu đá sau Minh Lâu tới vòng tường gạch Bửu Thành và nhấn [E].',
      },
      {
        id: 'obj_ch02_q3_minigame',
        type: 'minigame',
        targetId: 'mg_axial_symmetry',
        description: 'Hoàn thành thử thách Kiến tạo Trục Thần Đạo Hiếu Lăng',
        hint: 'Nói chuyện lại với Anh Gia Bảo bên cạnh Minh Lâu hoặc mở Sổ tay [J] để bắt đầu thử thách.',
      },
    ],
    educationalFeedback:
      'Chính xác! Em đã hoàn toàn làm chủ bố cục không gian Hiếu Lăng: Bái Đình → Bi Đình → Điện Sùng Ân → Minh Lâu → Bửu Thành — một kiệt tác kiến trúc cảnh quan của Cố đô Huế.',
    journalRecord: {
      id: 'jr_ch02_q3',
      title: 'Toàn cảnh Bố cục Trục Thần Đạo Hiếu Lăng',
      summary: 'Hoàn thiện sơ đồ 5 lớp công trình nối tiếp từ Sân Bái Đình đến Bửu Thành.',
      historicalNote:
        'Bố cục trải dài từ không gian nghi lễ công cộng (Bái Đình) đến không gian tưởng niệm (Điện Sùng Ân), thưởng ngoạn (Minh Lâu) và an nghỉ tĩnh lặng (Bửu Thành).',
      authenticityLevel: 'verified',
      citations: [
        { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế — Quy hoạch Hiếu Lăng' },
      ],
    },
    citations: [
      { code: 'SRC-BTDT-MM', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
    ],
    needsTeacherReview: false,
  },
];
