import type { HeritageHotspotData, NPCData, QuestDefinition } from './types';

export const CH01_METADATA = {
  id: 'ch01_hoang_thanh',
  name: 'Hoàng thành Huế — Trục Dũng Đạo',
  subtitle: 'Chương 01: Ngọ Môn — Hồ Thái Dịch — Điện Thái Hòa',
  spawnPoint: { x: 1200, y: 1580 },
  worldSize: { width: 2400, height: 1850 },
} as const;

export const CH01_QUESTS: QuestDefinition[] = [
  {
    id: 'q_ch01_ngomon_observation',
    chapterId: 'ch01_hoang_thanh',
    title: 'Bóng Dáng Năm Cửa, Chín Mái',
    objectiveShort: 'Trò chuyện với Cô Lan Hương và quan sát Ngọ Môn, Cầu Trung Đạo, Điện Thái Hòa',
    learningObjective:
      'Nhận diện đúng cấu trúc 5 lối đi của Ngọ Môn, 9 bộ mái Lầu Ngũ Phụng và trục Dũng Đạo dẫn tới Điện Thái Hòa.',
    narrativeMotivation:
      'Trang ký họa đầu tiên trong cuốn Sổ tay Thực địa bị mờ chú thích; người chơi cần trực tiếp quan sát thực địa để ghi nhận lại.',
    requiredEvidenceIds: ['ev_ngomon_gates', 'ev_cau_trungdao', 'ev_thaihoa_roof'],
    completionFeedback:
      'Xuất sắc! Em đã ghi nhận đầy đủ 3 dấu ấn kiến trúc cốt lõi dọc trục Dũng Đạo Hoàng thành Huế.',
    citations: [
      { code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
      { code: 'SRC-04', label: 'Phan Thuận An — Kinh thành Huế' },
    ],
    needsTeacherReview: false,
  },
];

export const CH01_NPCS: NPCData[] = [
  {
    id: 'npc_lan_huong',
    name: 'Cô Lan Hương',
    role: 'Hướng dẫn viên Di sản',
    spriteKey: 'npc_lanhuong_front',
    portraitKey: 'portrait_lanhuong',
    x: 1020,
    y: 1470,
    authenticityLevel: 'fictional_gameplay',
    greetingLines: [
      'Chào mừng em đến với Hoàng thành Huế! Phía trước chúng ta là Ngọ Môn — cổng chính phía Nam uy nghi của Đại Nội.',
      'Hãy đi bộ khám phá từ Ngọ Môn, băng qua Cầu Trung Đạo hồ sen Thái Dịch đến Sân Đại Triều Nghi và Điện Thái Hòa nhé!',
    ],
    hintLines: [
      'Mẹo thực địa: Nhấn [E] gần các điểm sáng kiến trúc hoặc bia đá để ghi chép chứng cứ vào Sổ tay Thực địa.',
    ],
    questId: 'q_ch01_ngomon_observation',
  },
  {
    id: 'npc_bao_son',
    name: 'Chú Bảo Sơn',
    role: 'Chuyên gia Bảo tồn Kiến trúc',
    spriteKey: 'npc_baoson_front',
    portraitKey: 'portrait_baoson',
    x: 1410,
    y: 820,
    authenticityLevel: 'fictional_gameplay',
    greetingLines: [
      'Chào nhà nghiên cứu trẻ! Em có thấy mái Điện Thái Hòa lợp ngói hoàng lưu ly theo kiểu "trùng thiềm điệp ốc" không?',
      'Khi bảo tồn di tích gỗ sơn son thếp vàng, nguyên tắc hàng đầu là giữ tối đa chất liệu gốc và dùng kỹ thuật truyền thống.',
    ],
    hintLines: [
      'Hãy quan sát kỹ hai hàng bia đá phẩm trật ở sân Đại Triều Nghi bên cạnh nhé!',
    ],
  },
  {
    id: 'npc_tran_lam',
    name: 'Bác Trần Lâm',
    role: 'Giám tuyển & Nghiên cứu Sử liệu',
    spriteKey: 'npc_tranlam_front',
    portraitKey: 'portrait_tranlam',
    x: 960,
    y: 780,
    authenticityLevel: 'fictional_gameplay',
    greetingLines: [
      'Sân Đại Triều Nghi là nơi bá quan văn võ xếp hàng theo đúng phẩm trật trong các buổi lễ Đại triều thời Nguyễn.',
      'Mỗi tấm bia đá nhỏ ở đây đều ghi rõ vị trí đứng của từng bậc quan — từ Chính nhất phẩm đến Tòng cửu phẩm.',
    ],
    hintLines: [
      'Em có thể nhấn [Esc] bất cứ lúc nào để mở Cài đặt cỡ chữ hoặc lưu tiến trình khám phá.',
    ],
  },
];

export const CH01_HOTSPOTS: HeritageHotspotData[] = [
  {
    id: 'hs_ngomon',
    name: 'Ngọ Môn & Lầu Ngũ Phụng',
    actionLabel: 'Quan sát Ngọ Môn',
    x: 1200,
    y: 1320,
    radius: 135,
    authenticityLevel: 'verified',
    summary: 'Cổng chính phía Nam Hoàng thành Huế, xây dựng năm 1833 dưới triều vua Minh Mạng.',
    detailLines: [
      '[XÁC THỰC LỊCH SỬ] Nền đài hình chữ U có 5 lối đi: cửa chính giữa dành cho Vua, 2 cửa bên cho quan văn – võ, 2 cửa nách cho binh lính và voi ngựa.',
      'Phía trên là Lầu Ngũ Phụng 2 tầng với 9 bộ mái: mái giữa lợp ngói hoàng lưu ly (vàng), các mái hai bên lợp ngói thanh lưu ly (xanh lục).',
    ],
    citations: [
      { code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
      { code: 'SRC-03', label: 'Đại Nam Thực Lục' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_ngomon_gates',
  },
  {
    id: 'hs_cau_trungdao',
    name: 'Cầu Trung Đạo & Hồ Thái Dịch',
    actionLabel: 'Quan sát Hồ Thái Dịch',
    x: 1200,
    y: 1020,
    radius: 115,
    authenticityLevel: 'verified',
    summary: 'Cầu đá bắc thẳng theo trục Nam – Bắc qua hồ sen Thái Dịch dẫn vào Sân Đại Triều Nghi.',
    detailLines: [
      '[XÁC THỰC LỊCH SỬ] Hồ Thái Dịch nằm ngay sau Ngọ Môn, mặt hồ trồng hoa sen và có bờ kè đá thanh kiên cố.',
      '[PHỤC DỰNG GIÁO DỤC] Khoảng cách giữa Ngọ Môn và Điện Thái Hòa được thu gọn tỷ lệ hợp lý để em dễ dàng dạo bước khám phá trong bản đồ 2D.',
    ],
    citations: [{ code: 'SRC-04', label: 'Phan Thuận An — Quần thể Di tích Huế' }],
    needsTeacherReview: false,
    evidenceId: 'ev_cau_trungdao',
  },
  {
    id: 'hs_thaihoa',
    name: 'Điện Thái Hòa & Sân Đại Triều Nghi',
    actionLabel: 'Quan sát Điện Thái Hòa',
    x: 1200,
    y: 590,
    radius: 145,
    authenticityLevel: 'verified',
    summary: 'Ngôi điện quan trọng bậc nhất Hoàng thành, nơi diễn ra các lễ Đại triều của triều Nguyễn.',
    detailLines: [
      '[XÁC THỰC LỊCH SỬ] Khởi công năm 1805 dưới triều vua Gia Long, dời và tái thiết quy mô hơn năm 1833 dưới triều vua Minh Mạng.',
      'Kiến trúc "trùng thiềm điệp ốc" lợp ngói hoàng lưu ly, trang trí lưỡng long chầu nhật và hệ thống thơ văn pháp lam đặc sắc.',
    ],
    citations: [
      { code: 'SRC-02', label: 'Trung tâm Bảo tồn Di tích Cố đô Huế' },
      { code: 'SRC-03', label: 'Khâm Định Đại Nam Hội Điển Sự Lệ' },
    ],
    needsTeacherReview: false,
    evidenceId: 'ev_thaihoa_roof',
  },
];

export const AUTHENTICITY_BADGE_LABELS: Record<
  HeritageHotspotData['authenticityLevel'],
  { label: string; color: string }
> = {
  verified: { label: 'XÁC THỰC LỊCH SỬ', color: '#3F6A58' },
  educational_reconstruction: { label: 'PHỤC DỰNG GIÁO DỤC', color: '#4A7C8C' },
  fictional_gameplay: { label: 'HƯ CẤU LỐI CHƠI', color: '#7D5E82' },
};
