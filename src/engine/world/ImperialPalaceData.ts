/**
 * Single Source of Truth cho bản đồ Hoàng cung Huế (Đại Nội) — MIỀN KÝ ỨC.
 *
 * Đối chiếu trực tiếp hai tư liệu thực tế bắt buộc:
 * - Ảnh 01: Sơ đồ tham quan Hoàng cung Huế (trục Nam–Bắc, 10 tuyến đường số 1–10, 4 cổng thành, các cung điện/miếu/vườn).
 * - Ảnh 02: Ảnh chụp toàn cảnh Hoàng cung Huế từ trên cao (tỷ lệ không gian, hồ hào, sân vườn, mật độ kiến trúc).
 *
 * Quy ước hệ tọa độ thế giới thống nhất (4800 x 4400):
 * - Phía dưới (Y lớn): NAM  — Ngọ Môn (Lối vào)
 * - Phía trên (Y nhỏ): BẮC  — Điện Kiến Trung, Hậu hồ, Cửa Hòa Bình
 * - Bên trái  (X nhỏ): TÂY  — Thế Miếu, Hưng Miếu, Cửa Chương Đức, Cung Diên Thọ, Cung Trường Sanh
 * - Bên phải  (X lớn): ĐÔNG — Thái Miếu, Triệu Miếu, Cửa Hiển Nhơn (Lối ra), Phủ Nội Vụ, Duyệt Thị Đường, Vườn Cơ Hạ
 */

export const PALACE_WORLD_WIDTH = 4800;
export const PALACE_WORLD_HEIGHT = 4400;

export type LandmarkHistoricalStatus = 'existing' | 'foundation_ruin' | 'restored' | 'garden' | 'gate' | 'water';

export type RoofStyle =
  | 'hoang_luu_ly' // Ngói vàng (công trình Hoàng đế: Điện Thái Hòa, mái giữa Lầu Ngũ Phụng, Điện Kiến Trung)
  | 'thanh_luu_ly' // Ngói xanh lục (mái bên Lầu Ngũ Phụng, Tả/Hữu Vu, cung điện thứ bậc)
  | 'terracotta' // Ngói đất nung truyền thống (miếu, phủ, hành lang)
  | 'foundation_stone' // Nền móng khảo cổ (Nền điện Cần Chánh, nền Thái Miếu)
  | 'gate_bastion'; // Nền đài gạch đá cổng thành

export interface PalaceRoadDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'bluestone' | 'battrang' | 'courtyard' | 'bridge';
  labelX?: number;
  labelY?: number;
}

export interface PalaceWaterDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hasLotus: boolean;
}

export interface PalaceColliderDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'obstacle' | 'water' | 'locked' | 'royal_gate';
  lockedMessage?: string;
  polygon?: Array<{ x: number; y: number }>;
}

export interface PalaceBuildingDef {
  id: string;
  name: string;
  shortName: string;
  sector: 'central' | 'west' | 'east' | 'north' | 'south';
  status: LandmarkHistoricalStatus;
  statusLabel: string;
  era: string;
  summary: string;
  historicalNote: string;
  needsTeacherReview: boolean;
  /** Hộp tọa độ công trình trong thế giới thống nhất */
  x: number;
  y: number;
  w: number;
  h: number;
  roofStyle: RoofStyle;
  /** Điểm đến hợp lệ để dẫn đường A* tới trước cửa/sân công trình */
  visitPoint: { x: number; y: number };
  /** Tạo collider mặc định phủ chân công trình (trừ công trình đặc biệt có cổng xuyên qua như Ngọ Môn) */
  autoCollider: boolean;
  /** Tỷ lệ chiều cao mái tiền cảnh để Y-sort che khuất nhân vật khi đi phía sau */
  roofOverhangY?: number;
}

export interface PalaceTreeDef {
  id: string;
  x: number;
  y: number;
  kind: 'frangipani' | 'poinciana' | 'banyan' | 'pine';
  scale: number;
  trunkRadius: number;
}

export interface PalacePropDef {
  id: string;
  x: number;
  y: number;
  kind: 'stele' | 'cauldron' | 'lantern' | 'bonsai' | 'binh_phong' | 'bench' | 'signboard';
  label?: string;
}

export interface PalaceZoneDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoyalGateRuleZone {
  /** Vùng collider chặn cửa chính giữa Ngọ Môn */
  blocker: PalaceColliderDef;
  /** Vùng trigger kiến thức ngay phía Nam cửa chính */
  triggerRect: { x: number; y: number; w: number; h: number };
  /** Hai lối tham quan hợp lệ ở hai bên cửa chính */
  sideVisitorPassages: Array<{ id: string; label: string; x: number; y: number }>;
}

export interface AmbientNpcScheduleDef {
  id: string;
  name: string;
  role: string;
  archetype:
    | 'tourist'
    | 'student'
    | 'teacher'
    | 'heritage_guide'
    | 'security'
    | 'conservation'
    | 'researcher'
    | 'photographer'
    | 'artisan'
    | 'museum_staff';
  homeX: number;
  homeY: number;
  routeLandmarkIds: string[];
  /** Nếu đặt, NPC này bám theo nhóm của leaderId */
  followLeaderId?: string;
  outfitPalette: {
    top: string;
    bottom: string;
    accent: string;
    hair: string;
    skin: string;
    hat?: 'non_la' | 'cap' | 'none';
    accessory?: 'camera' | 'clipboard' | 'flag' | 'backpack' | 'none';
  };
  greetingLine: string;
  heritageTip: string;
}

/**
 * Quy tắc lối đi tại Ngọ Môn (Quick Update):
 * - Cửa chính giữa (x: 2348..2452): chặn hoàn toàn cho cả người chơi & NPC (dành riêng cho Vua thời Nguyễn).
 * - Hai cửa bên (x: 2180..2288 và x: 2512..2620): lối tham quan hợp lệ rộng rãi, thông thoáng.
 * - Hai cửa vòm ngoài cùng (x: 2022..2102 và x: 2698..2778): cửa vòm cánh chữ U cũng mở thông thoáng.
 */
export const NGO_MON_ROYAL_GATE: RoyalGateRuleZone = {
  blocker: {
    id: 'ngomon_royal_center_gate',
    x: 2348,
    y: 3715,
    w: 104,
    h: 195,
    kind: 'royal_gate',
    lockedMessage: 'Lối đi chính giữa Ngọ Môn dành riêng cho Vua thời Nguyễn. Hãy đi qua lối tham quan hai bên.',
  },
  triggerRect: {
    x: 2324,
    y: 3885,
    w: 152,
    h: 105,
  },
  sideVisitorPassages: [
    { id: 'ngomon_side_west', label: 'Lối tham quan bên Tây', x: 2234, y: 3820 },
    { id: 'ngomon_side_east', label: 'Lối tham quan bên Đông', x: 2566, y: 3820 },
  ],
};

/**
 * Hệ thống 10 tuyến đường tham quan thực tế (Đường số 1 → Đường số 10) + Trục Dũng Đạo + Sân chính.
 */
export const PALACE_ROADS: PalaceRoadDef[] = [
  // Không gian tiếp cận phía Nam Ngọ Môn (Lối vào)
  { id: 'road_approach', label: 'Lối vào Ngọ Môn', x: 2040, y: 3930, w: 720, h: 410, style: 'courtyard' },
  { id: 'road_forecourt_plaza', label: 'Quảng trường Ngọ Môn', x: 1620, y: 3930, w: 1560, h: 250, style: 'battrang' },

  // Lối đi xuyên Ngọ Môn (4 lối bên thông thoáng; cửa chính giữa có collider chặn riêng)
  { id: 'gate_west_inner_lane', label: 'Lối tham quan Tây', x: 2174, y: 3630, w: 120, h: 310, style: 'bluestone' },
  { id: 'gate_east_inner_lane', label: 'Lối tham quan Đông', x: 2506, y: 3630, w: 120, h: 310, style: 'bluestone' },
  { id: 'gate_west_outer_lane', label: 'Cửa vòm Tây', x: 2022, y: 3630, w: 84, h: 310, style: 'bluestone' },
  { id: 'gate_east_outer_lane', label: 'Cửa vòm Đông', x: 2694, y: 3630, w: 84, h: 310, style: 'bluestone' },

  // Đường số 1 (Đông–Tây sát thành Nam phía sau Ngọ Môn)
  { id: 'road_01', label: 'Đường số 1', x: 460, y: 3535, w: 3880, h: 110, style: 'bluestone', labelX: 1860, labelY: 3590 },

  // Cầu Trung Đạo qua Hồ Thái Dịch (Nam → Bắc)
  { id: 'bridge_trung_dao', label: 'Cầu Trung Đạo', x: 2275, y: 3100, w: 250, h: 445, style: 'bridge' },

  // Sân Đại Triều Nghi & sân bao quanh Điện Thái Hòa
  { id: 'plaza_dai_trieu', label: 'Sân Đại Triều Nghi', x: 1780, y: 2645, w: 1240, h: 465, style: 'courtyard' },
  { id: 'walk_thaihoa_west', label: 'Lối bên Tây Điện Thái Hòa', x: 1810, y: 2310, w: 190, h: 350, style: 'bluestone' },
  { id: 'walk_thaihoa_east', label: 'Lối bên Đông Điện Thái Hòa', x: 2800, y: 2310, w: 190, h: 350, style: 'bluestone' },

  // Đường số 2 (Trục Đông–Tây lớn nối Cửa Chương Đức ↔ Điện Thái Hòa/Cần Chánh ↔ Cửa Hiển Nhơn)
  { id: 'road_02', label: 'Đường số 2', x: 300, y: 2220, w: 4200, h: 115, style: 'bluestone', labelX: 1860, labelY: 2278 },

  // Sân khu vực Nền điện Cần Chánh & Tả/Hữu Vu
  { id: 'plaza_can_chanh', label: 'Sân Cần Chánh — Tả/Hữu Vu', x: 1920, y: 1580, w: 960, h: 650, style: 'battrang' },

  // Hành lang trục Bắc nối Nền điện Cần Chánh → Điện Kiến Trung
  { id: 'axis_north_corridor', label: 'Trục Nội Đình', x: 2310, y: 1180, w: 180, h: 420, style: 'bluestone' },
  { id: 'plaza_kien_trung', label: 'Sân Điện Kiến Trung', x: 1980, y: 720, w: 840, h: 480, style: 'courtyard' },
  { id: 'axis_hoa_binh', label: 'Lối ra Cửa Hòa Bình', x: 2310, y: 310, w: 180, h: 420, style: 'bluestone' },

  // Đường số 3 (Trục Bắc nối Cung Trường Sanh ↔ Điện Kiến Trung ↔ Hậu hồ / Vườn Cơ Hạ)
  { id: 'road_03', label: 'Đường số 3', x: 480, y: 635, w: 2910, h: 100, style: 'bluestone', labelX: 1820, labelY: 685 },

  // Đường số 4 (Phía Tây dẫn vào Cung Diên Thọ)
  { id: 'road_04', label: 'Đường số 4', x: 520, y: 1740, w: 980, h: 95, style: 'bluestone', labelX: 980, labelY: 1788 },
  { id: 'plaza_dien_tho', label: 'Sân Cung Diên Thọ', x: 740, y: 1480, w: 520, h: 270, style: 'battrang' },

  // Đường số 5 (Tây Bắc dẫn vào Cung Trường Sanh)
  { id: 'road_05', label: 'Đường số 5', x: 520, y: 1120, w: 980, h: 95, style: 'bluestone', labelX: 980, labelY: 1168 },
  { id: 'plaza_truong_sanh', label: 'Sân Cung Trường Sanh', x: 740, y: 725, w: 520, h: 405, style: 'battrang' },

  // Đường số 6 (Phía Đông ngăn cách Phủ Nội Vụ & Vườn Cơ Hạ)
  { id: 'road_06', label: 'Đường số 6', x: 3280, y: 1490, w: 1060, h: 95, style: 'bluestone', labelX: 3820, labelY: 1538 },
  { id: 'plaza_co_ha', label: 'Lối dạo Vườn Cơ Hạ', x: 3580, y: 820, w: 560, h: 680, style: 'battrang' },
  { id: 'plaza_phu_noi_vu', label: 'Sân Phủ Nội Vụ', x: 3560, y: 1580, w: 560, h: 650, style: 'battrang' },
  { id: 'plaza_duyet_thi', label: 'Sân Duyệt Thị Đường', x: 2880, y: 1620, w: 420, h: 610, style: 'battrang' },

  // Đường số 7 (Tây Nam ngoài cùng dọc Thế Miếu & Hưng Miếu)
  { id: 'road_07', label: 'Đường số 7', x: 465, y: 650, w: 100, h: 2995, style: 'bluestone', labelX: 515, labelY: 3100 },

  // Đường số 8 (Tây Nam trong cùng giữa Thế Miếu và khu Điện Thái Hòa, kéo dài lên Đường số 3)
  { id: 'road_08', label: 'Đường số 8', x: 1415, y: 650, w: 105, h: 2995, style: 'bluestone', labelX: 1468, labelY: 3040 },
  { id: 'plaza_the_mieu', label: 'Sân Thế Miếu & Hưng Miếu', x: 640, y: 2560, w: 710, h: 890, style: 'battrang' },
  { id: 'entry_the_mieu_e', label: 'Lối vào Thế Miếu', x: 1310, y: 2940, w: 140, h: 110, style: 'bluestone' },
  { id: 'entry_the_mieu_s', label: 'Lối Nam Thế Miếu', x: 920, y: 3420, w: 140, h: 130, style: 'bluestone' },

  // Đường số 9 (Đông Nam trong cùng giữa khu Điện Thái Hòa và Thái Miếu, kéo dài lên Đường số 3)
  { id: 'road_09', label: 'Đường số 9', x: 3280, y: 650, w: 105, h: 2995, style: 'bluestone', labelX: 3332, labelY: 3040 },

  // Đường số 10 (Đông Nam ngoài cùng dọc Thái Miếu & Triệu Miếu lên Cửa Hiển Nhơn)
  { id: 'road_10', label: 'Đường số 10', x: 4240, y: 1500, w: 100, h: 2145, style: 'bluestone', labelX: 4290, labelY: 3100 },
  { id: 'plaza_thai_mieu', label: 'Sân Thái Miếu & Triệu Miếu', x: 3460, y: 2560, w: 710, h: 890, style: 'battrang' },
  { id: 'entry_thai_mieu_w', label: 'Lối vào Thái Miếu', x: 3350, y: 2940, w: 140, h: 110, style: 'bluestone' },
  { id: 'entry_thai_mieu_s', label: 'Lối Nam Thái Miếu', x: 3740, y: 3420, w: 140, h: 130, style: 'bluestone' },
];

/**
 * Hệ thống mặt nước thực tế: Hào ngoại thành 4 mặt, Hồ Thái Dịch (Đông & Tây Cầu Trung Đạo), Hậu hồ & hồ vườn Cơ Hạ.
 */
export const PALACE_WATERS: PalaceWaterDef[] = [
  // Hồ Thái Dịch (nằm ngay phía Bắc Ngọ Môn, hai bên Cầu Trung Đạo)
  { id: 'ho_thai_dich_west', label: 'Hồ Thái Dịch (Tây)', x: 1680, y: 3120, w: 585, h: 405, hasLotus: true },
  { id: 'ho_thai_dich_east', label: 'Hồ Thái Dịch (Đông)', x: 2535, y: 3120, w: 585, h: 405, hasLotus: true },

  // Hậu hồ (phía Bắc - Đông Bắc gần Điện Kiến Trung & Vườn Cơ Hạ)
  { id: 'hau_ho_north', label: 'Hậu hồ', x: 2860, y: 770, w: 400, h: 420, hasLotus: true },
  { id: 'ho_co_ha', label: 'Hồ Vườn Cơ Hạ', x: 3460, y: 760, w: 460, h: 230, hasLotus: true },

  // Hào nước ngoại thành 4 phía (tạo khung Hoàng thành chân thực như ảnh chụp trên cao)
  { id: 'moat_north', label: 'Hào thành Bắc', x: 110, y: 80, w: 4580, h: 130, hasLotus: true },
  { id: 'moat_west', label: 'Hào thành Tây', x: 80, y: 210, w: 130, h: 3740, hasLotus: true },
  { id: 'moat_east', label: 'Hào thành Đông', x: 4590, y: 210, w: 130, h: 3740, hasLotus: true },
  { id: 'moat_south_west', label: 'Hào thành Nam (Tây)', x: 110, y: 3960, w: 1480, h: 120, hasLotus: true },
  { id: 'moat_south_east', label: 'Hào thành Nam (Đông)', x: 3210, y: 3960, w: 1480, h: 120, hasLotus: true },
];

/**
 * Danh mục đầy đủ công trình & khu vực chức năng trong Hoàng cung Huế,
 * phân biệt rõ công trình hiện hữu, nền móng di tích và công trình phục dựng.
 */
export const PALACE_BUILDINGS: PalaceBuildingDef[] = [
  // === TRỤC TRUNG TÂM (NAM -> BẮC) ===
  {
    id: 'bld_ngo_mon',
    name: 'Ngọ Môn & Lầu Ngũ Phụng',
    shortName: 'Ngọ Môn',
    sector: 'south',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1833)',
    era: 'Triều vua Minh Mạng (1833)',
    summary: 'Cổng chính phía Nam Hoàng thành Huế với nền đài chữ U, 5 lối đi và Lầu Ngũ Phụng 9 mái.',
    historicalNote:
      'Cửa chính giữa dành cho Vua (đóng lối đi trong tuyến tham quan), 2 cửa bên dành cho quan văn võ, 2 cửa vòm ngoài cho binh lính và voi ngựa.',
    needsTeacherReview: false,
    x: 1960,
    y: 3690,
    w: 880,
    h: 235,
    roofStyle: 'gate_bastion',
    visitPoint: { x: 2400, y: 4020 },
    autoCollider: false, // Dùng compound collider 5 lối đi chính xác
    roofOverhangY: 120,
  },
  {
    id: 'bld_dien_thai_hoa',
    name: 'Điện Thái Hòa',
    shortName: 'Điện Thái Hòa',
    sector: 'central',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1805 / 1833)',
    era: 'Khởi dựng 1805 (Gia Long), tái thiết 1833 (Minh Mạng)',
    summary: 'Ngôi điện trung tâm tổ chức lễ Đại triều, kiến trúc trùng thiềm điệp ốc lợp ngói hoàng lưu ly.',
    historicalNote: 'Đứng trên trục Dũng Đạo nhìn thẳng ra Sân Đại Triều Nghi, Cầu Trung Đạo và Ngọ Môn.',
    needsTeacherReview: false,
    x: 2040,
    y: 2385,
    w: 720,
    h: 245,
    roofStyle: 'hoang_luu_ly',
    visitPoint: { x: 2400, y: 2685 },
    autoCollider: true,
    roofOverhangY: 75,
  },
  {
    id: 'bld_nen_can_chanh',
    name: 'Khu vực Nền điện Cần Chánh',
    shortName: 'Nền điện Cần Chánh',
    sector: 'central',
    status: 'foundation_ruin',
    statusLabel: 'Nền móng di tích (đang bảo tồn/phục dựng)',
    era: 'Khởi dựng 1804 — Bị hủy hoại năm 1947',
    summary: 'Nền móng đá thanh và các hàng chân tảng cột của ngôi điện nơi vua thiết thường triều.',
    historicalNote:
      'Không mô phỏng nguyên vẹn như hiện hữu: công trình gốc bị tàn phá năm 1947, hiện bảo tồn nền móng và nghiên cứu phục dựng khoa học.',
    needsTeacherReview: true,
    x: 2150,
    y: 1755,
    w: 500,
    h: 240,
    roofStyle: 'foundation_stone',
    visitPoint: { x: 2400, y: 2065 },
    autoCollider: true,
  },
  {
    id: 'bld_huu_vu',
    name: 'Hữu Vu (Cánh Tây Sân Cần Chánh)',
    shortName: 'Hữu Vu',
    sector: 'central',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu',
    era: 'Triều Nguyễn (1899)',
    summary: 'Tòa nhà bên cánh Tây sân điện Cần Chánh, xưa là nơi các quan võ chờ chầu.',
    historicalNote: 'Đối xứng với Tả Vu qua trục chính giữa sân Cần Chánh.',
    needsTeacherReview: false,
    x: 1935,
    y: 1785,
    w: 145,
    h: 290,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 2110, y: 1940 },
    autoCollider: true,
  },
  {
    id: 'bld_ta_vu',
    name: 'Tả Vu (Cánh Đông Sân Cần Chánh)',
    shortName: 'Tả Vu',
    sector: 'central',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu',
    era: 'Triều Nguyễn (1899)',
    summary: 'Tòa nhà bên cánh Đông sân điện Cần Chánh, xưa là nơi các quan văn chuẩn bị lễ nghi.',
    historicalNote: 'Hiện trưng bày nhiều tư liệu, hình ảnh về di sản cố đô Huế.',
    needsTeacherReview: false,
    x: 2720,
    y: 1785,
    w: 145,
    h: 290,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 2685, y: 1940 },
    autoCollider: true,
  },
  {
    id: 'bld_dien_kien_trung',
    name: 'Điện Kiến Trung',
    shortName: 'Điện Kiến Trung',
    sector: 'north',
    status: 'restored',
    statusLabel: 'Công trình phục dựng (hoàn thành 2024)',
    era: 'Xây 1921–1923 (Khải Định), phục dựng 2019–2024',
    summary: 'Ngôi điện mang phong cách kiến trúc giao thoa Việt – Pháp ở cực Bắc trục chính Tử Cấm Thành.',
    historicalNote: 'Công trình bị phá hủy năm 1947 và vừa được phục dựng công phu, mở cửa đón khách tham quan.',
    needsTeacherReview: false,
    x: 2080,
    y: 830,
    w: 640,
    h: 230,
    roofStyle: 'hoang_luu_ly',
    visitPoint: { x: 2400, y: 1125 },
    autoCollider: true,
    roofOverhangY: 65,
  },
  {
    id: 'bld_cua_hoa_binh',
    name: 'Cửa Hòa Bình (Cổng Bắc)',
    shortName: 'Cửa Hòa Bình',
    sector: 'north',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu',
    era: 'Triều Nguyễn (thế kỷ XIX)',
    summary: 'Cổng chính phía Bắc Hoàng thành Huế, nằm thẳng hàng trục Nam–Bắc phía sau Điện Kiến Trung.',
    historicalNote: 'Vọng lâu mái ngói truyền thống nhìn ra hào thành phía Bắc.',
    needsTeacherReview: false,
    x: 2230,
    y: 235,
    w: 340,
    h: 130,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 2400, y: 425 },
    autoCollider: false, // Đã gắn vào tường thành Bắc
  },

  // === PHÍA TÂY (TRÁI BẢN ĐỒ) ===
  {
    id: 'bld_the_mieu',
    name: 'Thế Miếu (Thế Tổ Miếu)',
    shortName: 'Thế Miếu',
    sector: 'west',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1821–1822)',
    era: 'Triều vua Minh Mạng (1821)',
    summary: 'Khu miếu thờ các vị vua triều Nguyễn ở góc Tây Nam Hoàng thành, phía trước là Hiển Lâm Các và Cửu Đỉnh.',
    historicalNote: 'Nằm trong khuôn viên có tường bao giữa Đường số 7 và Đường số 8.',
    needsTeacherReview: false,
    x: 735,
    y: 2990,
    w: 520,
    h: 240,
    roofStyle: 'hoang_luu_ly',
    visitPoint: { x: 995, y: 3320 },
    autoCollider: true,
    roofOverhangY: 60,
  },
  {
    id: 'bld_hung_mieu',
    name: 'Hưng Miếu (Hưng Tổ Miếu)',
    shortName: 'Hưng Miếu',
    sector: 'west',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu / trùng tu',
    era: 'Khởi dựng 1804 — Trùng tu 1951 & 1995',
    summary: 'Miếu thờ thân phụ vua Gia Long, nằm ngay phía Bắc Thế Miếu trong khu vực Tây Nam.',
    historicalNote: 'Nối tiếp mạch không gian thờ tự phía Tây cùng Thế Miếu.',
    needsTeacherReview: true,
    x: 805,
    y: 2630,
    w: 380,
    h: 190,
    roofStyle: 'terracotta',
    visitPoint: { x: 995, y: 2880 },
    autoCollider: true,
  },
  {
    id: 'bld_cua_chuong_duc',
    name: 'Cửa Chương Đức (Cổng Tây)',
    shortName: 'Cửa Chương Đức',
    sector: 'west',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu',
    era: 'Triều Nguyễn (1804 / trùng tu)',
    summary: 'Cổng chính phía Tây Hoàng thành Huế, nằm ở đầu phía Tây của Đường số 2.',
    historicalNote: 'Xưa dành cho Hoàng hậu và các phi tần, cung nữ ra vào Hoàng thành.',
    needsTeacherReview: false,
    x: 235,
    y: 2150,
    w: 125,
    h: 255,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 420, y: 2278 },
    autoCollider: false,
  },
  {
    id: 'bld_cung_dien_tho',
    name: 'Cung Diên Thọ',
    shortName: 'Cung Diên Thọ',
    sector: 'west',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1804)',
    era: 'Triều Gia Long (1804)',
    summary: 'Quần thể cung điện quy mô lớn nhất còn lại ở phía Tây, nơi sinh sống của các Hoàng Thái Hậu.',
    historicalNote: 'Tiếp cận theo Đường số 4 từ trục Đường số 8.',
    needsTeacherReview: false,
    x: 785,
    y: 1495,
    w: 430,
    h: 210,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 1000, y: 1788 },
    autoCollider: true,
  },
  {
    id: 'bld_cung_truong_sanh',
    name: 'Cung Trường Sanh',
    shortName: 'Cung Trường Sanh',
    sector: 'west',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1822)',
    era: 'Triều Minh Mạng (1822)',
    summary: 'Khu vườn cung thơ mộng góc Tây Bắc Hoàng thành, tiếp cận qua Đường số 5 và Đường số 3.',
    historicalNote: 'Nổi tiếng với kiến trúc hài hòa giữa cung thất, hồ nước và hòn non bộ.',
    needsTeacherReview: false,
    x: 785,
    y: 825,
    w: 430,
    h: 210,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 1000, y: 1168 },
    autoCollider: true,
  },

  // === PHÍA ĐÔNG (PHẢI BẢN ĐỒ) ===
  {
    id: 'bld_thai_mieu',
    name: 'Khu vực Thái Miếu (Thái Tổ Miếu)',
    shortName: 'Thái Miếu',
    sector: 'east',
    status: 'foundation_ruin',
    statusLabel: 'Nền móng & khuôn viên bảo tồn',
    era: 'Khởi dựng 1804 — Bị tàn phá 1947',
    summary: 'Nơi thờ các Chúa Nguyễn ở góc Đông Nam Hoàng thành (giữa Đường số 9 và Đường số 10).',
    historicalNote: 'Ngôi điện chính bị phá hủy năm 1947; hiện bảo tồn nền móng và khuôn viên thờ tự.',
    needsTeacherReview: true,
    x: 3560,
    y: 2990,
    w: 500,
    h: 240,
    roofStyle: 'foundation_stone',
    visitPoint: { x: 3810, y: 3320 },
    autoCollider: true,
  },
  {
    id: 'bld_trieu_mieu',
    name: 'Triệu Miếu (Triệu Tổ Miếu)',
    shortName: 'Triệu Miếu',
    sector: 'east',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1804)',
    era: 'Triều Gia Long (1804)',
    summary: 'Miếu thờ Nguyễn Kim (Triệu Tổ Tĩnh Hoàng đế), nằm ngay phía Bắc khu Thái Miếu.',
    historicalNote: 'Là một trong những công trình gỗ cổ kính nhất còn tồn tại trong Đại Nội.',
    needsTeacherReview: false,
    x: 3620,
    y: 2630,
    w: 380,
    h: 190,
    roofStyle: 'terracotta',
    visitPoint: { x: 3810, y: 2880 },
    autoCollider: true,
  },
  {
    id: 'bld_cua_hien_nhon',
    name: 'Cửa Hiển Nhơn (Cổng Đông — Lối ra)',
    shortName: 'Cửa Hiển Nhơn',
    sector: 'east',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (Lối ra tham quan)',
    era: 'Triều Nguyễn — Trùng tu khảm sành sứ tinh xảo',
    summary: 'Cổng chính phía Đông Hoàng thành Huế, đồng thời là Lối ra chính theo Sơ đồ tham quan.',
    historicalNote: 'Nổi tiếng với nghệ thuật khảm sành sứ rực rỡ ở đầu Đông của Đường số 2 và Đường số 10.',
    needsTeacherReview: false,
    x: 4440,
    y: 2150,
    w: 125,
    h: 255,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 4320, y: 2278 },
    autoCollider: false,
  },
  {
    id: 'bld_duyet_thi_duong',
    name: 'Duyệt Thị Đường',
    shortName: 'Duyệt Thị Đường',
    sector: 'east',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1826)',
    era: 'Triều Minh Mạng (1826)',
    summary: 'Nhà hát cổ nhất Việt Nam còn tồn tại, nơi biểu diễn Nhã nhạc cung đình và Tuồng cổ.',
    historicalNote: 'Nằm ở phía Đông khu Cần Chánh, ngay phía Bắc Đường số 2.',
    needsTeacherReview: false,
    x: 2925,
    y: 1745,
    w: 310,
    h: 230,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 3080, y: 2080 },
    autoCollider: true,
  },
  {
    id: 'bld_phu_noi_vu',
    name: 'Phủ Nội Vụ',
    shortName: 'Phủ Nội Vụ',
    sector: 'east',
    status: 'existing',
    statusLabel: 'Công trình hiện hữu (1837)',
    era: 'Triều Minh Mạng (1837)',
    summary: 'Cơ quan quản lý kho tàng và chế tác đồ thủ công mỹ nghệ hoàng gia ở phía Đông Hoàng thành.',
    historicalNote: 'Nằm giữa Đường số 2 và Đường số 6, cạnh Đường số 9 và Đường số 10.',
    needsTeacherReview: false,
    x: 3630,
    y: 1765,
    w: 440,
    h: 220,
    roofStyle: 'terracotta',
    visitPoint: { x: 3850, y: 2085 },
    autoCollider: true,
  },
  {
    id: 'bld_vuon_co_ha',
    name: 'Vườn Cơ Hạ',
    shortName: 'Vườn Cơ Hạ',
    sector: 'east',
    status: 'garden',
    statusLabel: 'Ngự uyển phục dựng cảnh quan',
    era: 'Triều Minh Mạng — Thiệu Trị (1837–1843)',
    summary: 'Khu vườn ngự uyển nổi tiếng ở góc Đông Bắc Hoàng thành với hồ sen, lầu tạ và cây cổ thụ.',
    historicalNote: 'Tiếp cận từ Đường số 6 và Đường số 3 phía Đông Hậu hồ.',
    needsTeacherReview: false,
    x: 3680,
    y: 1055,
    w: 360,
    h: 190,
    roofStyle: 'thanh_luu_ly',
    visitPoint: { x: 3860, y: 1350 },
    autoCollider: true,
  },
];

/**
 * Các vùng tên khu vực (Local Zones) hiển thị trực tiếp trên HUD góc trên-trái khi người chơi di chuyển.
 */
export const PALACE_ZONES: PalaceZoneDef[] = [
  { id: 'zone_arrival', label: 'Hoàng cung Huế — Lối vào Ngọ Môn', x: 1580, y: 4040, w: 1640, h: 360 },
  { id: 'zone_ngomon', label: 'Hoàng cung Huế — Cổng Ngọ Môn & Lầu Ngũ Phụng', x: 1580, y: 3530, w: 1640, h: 510 },
  { id: 'zone_bridge', label: 'Hoàng cung Huế — Hồ Thái Dịch & Cầu Trung Đạo', x: 1680, y: 3100, w: 1440, h: 430 },
  { id: 'zone_daitrieu', label: 'Hoàng cung Huế — Sân Đại Triều Nghi & Điện Thái Hòa', x: 1700, y: 2330, w: 1400, h: 770 },
  { id: 'zone_canchánh', label: 'Hoàng cung Huế — Nền điện Cần Chánh & Tả/Hữu Vu', x: 1850, y: 1550, w: 1050, h: 780 },
  { id: 'zone_kientrung', label: 'Hoàng cung Huế — Điện Kiến Trung & Cửa Hòa Bình', x: 1850, y: 230, w: 1050, h: 1320 },
  { id: 'zone_themieu', label: 'Hoàng cung Huế — Khu Thế Miếu & Hưng Miếu (Tây Nam)', x: 350, y: 2450, w: 1200, h: 1220 },
  { id: 'zone_dientho', label: 'Hoàng cung Huế — Cung Diên Thọ & Cửa Chương Đức (Tây)', x: 240, y: 1350, w: 1320, h: 1100 },
  { id: 'zone_truongsanh', label: 'Hoàng cung Huế — Cung Trường Sanh (Tây Bắc)', x: 350, y: 500, w: 1200, h: 850 },
  { id: 'zone_thaimieu', label: 'Hoàng cung Huế — Thái Miếu & Triệu Miếu (Đông Nam)', x: 3250, y: 2450, w: 1220, h: 1220 },
  { id: 'zone_duyetthi', label: 'Hoàng cung Huế — Duyệt Thị Đường & Phủ Nội Vụ (Đông)', x: 2880, y: 1540, w: 1660, h: 910 },
  { id: 'zone_coha', label: 'Hoàng cung Huế — Vườn Cơ Hạ & Hậu hồ (Đông Bắc)', x: 2840, y: 500, w: 1600, h: 1040 },
];

/**
 * Hệ thống cây xanh (tách gốc cây làm collider nhỏ, tán cây vẽ Y-sort che khuất nhân vật khi đi phía sau).
 */
export const PALACE_TREES: PalaceTreeDef[] = [
  // Hàng cây sứ & phượng dọc Quảng trường Ngọ Môn
  { id: 'tr_s1', x: 1780, y: 4010, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_s2', x: 1940, y: 4045, kind: 'poinciana', scale: 1.05, trunkRadius: 18 },
  { id: 'tr_s3', x: 2860, y: 4045, kind: 'poinciana', scale: 1.05, trunkRadius: 18 },
  { id: 'tr_s4', x: 3020, y: 4010, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },

  // Hàng cây bên sân Đại Triều Nghi (cân đối 2 bên)
  { id: 'tr_dt1', x: 1710, y: 2940, kind: 'frangipani', scale: 1.05, trunkRadius: 16 },
  { id: 'tr_dt2', x: 1710, y: 2740, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_dt3', x: 3090, y: 2940, kind: 'frangipani', scale: 1.05, trunkRadius: 16 },
  { id: 'tr_dt4', x: 3090, y: 2740, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },

  // Cây vườn khu Thế Miếu & Cung Diên Thọ (Phía Tây)
  { id: 'tr_w1', x: 640, y: 3340, kind: 'banyan', scale: 1.15, trunkRadius: 20 },
  { id: 'tr_w2', x: 1320, y: 3340, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_w3', x: 640, y: 2490, kind: 'pine', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_w4', x: 640, y: 1980, kind: 'frangipani', scale: 1.05, trunkRadius: 16 },
  { id: 'tr_w5', x: 1320, y: 1980, kind: 'poinciana', scale: 1.05, trunkRadius: 18 },
  { id: 'tr_w6', x: 640, y: 980, kind: 'banyan', scale: 1.1, trunkRadius: 18 },
  { id: 'tr_w7', x: 1320, y: 980, kind: 'pine', scale: 1.0, trunkRadius: 16 },

  // Cây vườn khu Thái Miếu, Phủ Nội Vụ & Vườn Cơ Hạ (Phía Đông)
  { id: 'tr_e1', x: 3490, y: 3340, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_e2', x: 4140, y: 3340, kind: 'banyan', scale: 1.15, trunkRadius: 20 },
  { id: 'tr_e3', x: 4140, y: 2490, kind: 'pine', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_e4', x: 3490, y: 2020, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_e5', x: 4140, y: 2020, kind: 'poinciana', scale: 1.08, trunkRadius: 18 },
  { id: 'tr_e6', x: 3500, y: 1260, kind: 'banyan', scale: 1.15, trunkRadius: 20 },
  { id: 'tr_e7', x: 4120, y: 1260, kind: 'frangipani', scale: 1.05, trunkRadius: 16 },
  { id: 'tr_e8', x: 4120, y: 860, kind: 'pine', scale: 1.05, trunkRadius: 16 },

  // Cây vườn quanh Điện Kiến Trung & Nền điện Cần Chánh (Phía Bắc)
  { id: 'tr_n1', x: 1740, y: 1980, kind: 'banyan', scale: 1.15, trunkRadius: 20 },
  { id: 'tr_n2', x: 1740, y: 1350, kind: 'pine', scale: 1.05, trunkRadius: 16 },
  { id: 'tr_n3', x: 1890, y: 1050, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_n4', x: 2910, y: 1050, kind: 'frangipani', scale: 1.0, trunkRadius: 16 },
  { id: 'tr_n5', x: 2080, y: 500, kind: 'poinciana', scale: 1.05, trunkRadius: 18 },
  { id: 'tr_n6', x: 2720, y: 500, kind: 'poinciana', scale: 1.05, trunkRadius: 18 },
];

/**
 * Vật thể trang trí & hiện vật (bia đá Văn/Võ giai, đỉnh đồng, bình phong, đèn đá, ghế nghỉ tham quan).
 */
export const PALACE_PROPS: PalacePropDef[] = [
  // Hàng bia Văn Giai – Võ Giai trên Sân Đại Triều Nghi
  { id: 'pr_stele_w1', x: 2145, y: 2920, kind: 'stele' },
  { id: 'pr_stele_w2', x: 2145, y: 2810, kind: 'stele' },
  { id: 'pr_stele_e1', x: 2655, y: 2920, kind: 'stele' },
  { id: 'pr_stele_e2', x: 2655, y: 2810, kind: 'stele' },

  // Đỉnh đồng trước Điện Thái Hòa & khu Thế Miếu (Cửu Đỉnh)
  { id: 'pr_cauldron_w', x: 2180, y: 2690, kind: 'cauldron' },
  { id: 'pr_cauldron_e', x: 2620, y: 2690, kind: 'cauldron' },
  { id: 'pr_cuudinh_1', x: 870, y: 3340, kind: 'cauldron' },
  { id: 'pr_cuudinh_2', x: 995, y: 3340, kind: 'cauldron' },
  { id: 'pr_cuudinh_3', x: 1120, y: 3340, kind: 'cauldron' },

  // Bình phong Tả Vu & Chậu Bonsai Pháp lam Hữu Vu (phục vụ nhiệm vụ Q2)
  { id: 'pr_binh_phong', x: 1895, y: 2860, kind: 'binh_phong' },
  { id: 'pr_bonsai_huuvu', x: 2905, y: 2860, kind: 'bonsai' },

  // Đèn đá dọc Cầu Trung Đạo & Đường số 2
  { id: 'pr_lantern_b1', x: 2268, y: 3480, kind: 'lantern' },
  { id: 'pr_lantern_b2', x: 2532, y: 3480, kind: 'lantern' },
  { id: 'pr_lantern_b3', x: 2268, y: 3145, kind: 'lantern' },
  { id: 'pr_lantern_b4', x: 2532, y: 3145, kind: 'lantern' },

  // Ghế nghỉ chân cho NPC & du khách
  { id: 'pr_bench_1', x: 1850, y: 3655, kind: 'bench' },
  { id: 'pr_bench_2', x: 2950, y: 3655, kind: 'bench' },
  { id: 'pr_bench_3', x: 1620, y: 2350, kind: 'bench' },
  { id: 'pr_bench_4', x: 3160, y: 2350, kind: 'bench' },
  { id: 'pr_bench_5', x: 3620, y: 1380, kind: 'bench' },
];

/**
 * 12 NPC cộng đồng sống động (cộng với 6 NPC nhiệm vụ chính = 18 NPC hoạt động đồng thời)
 * bao phủ đầy đủ 10 nhóm nhân vật tham quan di sản.
 */
export const AMBIENT_PALACE_NPCS: AmbientNpcScheduleDef[] = [
  {
    id: 'amb_security_west',
    name: 'Anh Hoàng Nam',
    role: 'Nhân viên Bảo vệ Di tích',
    archetype: 'security',
    homeX: 2065,
    homeY: 3965,
    routeLandmarkIds: ['bld_ngo_mon'],
    outfitPalette: { top: '#2b4f6e', bottom: '#1d2d3d', accent: '#e4c18c', hair: '#1c1816', skin: '#e8c4a0', hat: 'cap', accessory: 'none' },
    greetingLine: 'Chào em! Xin mời đi qua lối tham quan hai bên Ngọ Môn để bảo vệ cửa chính giữa nhé.',
    heritageTip: 'Đội bảo vệ trực 24/24 giữ gìn an toàn cho toàn bộ 4 cổng Hoàng thành.',
  },
  {
    id: 'amb_security_east',
    name: 'Chú Văn Hùng',
    role: 'Nhân viên Bảo vệ Cửa Hiển Nhơn',
    archetype: 'security',
    homeX: 4320,
    homeY: 2280,
    routeLandmarkIds: ['bld_cua_hien_nhon', 'bld_trieu_mieu'],
    outfitPalette: { top: '#2b4f6e', bottom: '#1d2d3d', accent: '#e4c18c', hair: '#2a2624', skin: '#dfb892', hat: 'cap', accessory: 'none' },
    greetingLine: 'Cửa Hiển Nhơn ở phía Đông là lối ra chính theo sơ đồ tham quan Hoàng cung Huế đó em!',
    heritageTip: 'Đừng quên chiêm ngưỡng nghệ thuật khảm sành sứ tinh xảo trên vòm Cửa Hiển Nhơn.',
  },
  {
    id: 'amb_teacher_lead',
    name: 'Thầy Quốc Bảo',
    role: 'Giáo viên Dẫn đoàn Thực địa',
    archetype: 'teacher',
    homeX: 2235,
    homeY: 3600,
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_nen_can_chanh', 'bld_the_mieu'],
    outfitPalette: { top: '#f0ece1', bottom: '#2f3d4c', accent: '#9b3c34', hair: '#231f1e', skin: '#e5be98', hat: 'none', accessory: 'clipboard' },
    greetingLine: 'Thầy đang dẫn đoàn học sinh lớp 7 khảo sát trục Nam–Bắc từ Ngọ Môn lên Điện Thái Hòa!',
    heritageTip: 'Nhớ quan sát kỹ sự khác biệt giữa công trình hiện hữu và nền móng di tích Điện Cần Chánh nhé.',
  },
  {
    id: 'amb_student_1',
    name: 'Bạn Gia Hân',
    role: 'Học sinh Tham quan',
    archetype: 'student',
    homeX: 2190,
    homeY: 3615,
    followLeaderId: 'amb_teacher_lead',
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_nen_can_chanh'],
    outfitPalette: { top: '#f9f6f0', bottom: '#2b4157', accent: '#b44d4d', hair: '#1d1614', skin: '#f0cfb0', hat: 'none', accessory: 'backpack' },
    greetingLine: 'Chào cậu! Nhóm tụi mình đang ghi chép về Cầu Trung Đạo và Hồ Thái Dịch đấy.',
    heritageTip: 'Hồ Thái Dịch mùa hè nở đầy hoa sen hồng đẹp lắm luôn!',
  },
  {
    id: 'amb_student_2',
    name: 'Bạn Đức Anh',
    role: 'Học sinh Tham quan',
    archetype: 'student',
    homeX: 2280,
    homeY: 3615,
    followLeaderId: 'amb_teacher_lead',
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_the_mieu'],
    outfitPalette: { top: '#e9f0f5', bottom: '#273545', accent: '#2e6f56', hair: '#221c18', skin: '#e6c09c', hat: 'none', accessory: 'backpack' },
    greetingLine: 'Đi qua lối bên Ngọ Môn nhìn lên mái Lầu Ngũ Phụng mới thấy rõ 9 mái ngói vàng xanh cậu ạ!',
    heritageTip: 'Nhấn phím M mở bản đồ lớn sẽ thấy toàn bộ 10 tuyến đường tham quan Hoàng cung Huế.',
  },
  {
    id: 'amb_guide_group',
    name: 'Chị Ngọc Diệp',
    role: 'Hướng dẫn viên Di sản',
    archetype: 'heritage_guide',
    homeX: 2565,
    homeY: 3580,
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_duyet_thi_duong', 'bld_phu_noi_vu'],
    outfitPalette: { top: '#6d4578', bottom: '#f5efe6', accent: '#e4c18c', hair: '#1c1518', skin: '#f0ccb0', hat: 'non_la', accessory: 'flag' },
    greetingLine: 'Xin chào quý khách! Đoàn mình chuẩn bị sang Duyệt Thị Đường nghe Nhã nhạc cung đình Huế.',
    heritageTip: 'Duyệt Thị Đường xây từ năm 1826 — là nhà hát cổ nhất Việt Nam còn tồn tại đến hôm nay.',
  },
  {
    id: 'amb_tourist_1',
    name: 'Chị Mai Linh',
    role: 'Khách Du lịch',
    archetype: 'tourist',
    homeX: 2520,
    homeY: 3280,
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_dien_kien_trung', 'bld_vuon_co_ha'],
    outfitPalette: { top: '#d67c72', bottom: '#4d4642', accent: '#f6e4b8', hair: '#30201a', skin: '#f1d0b4', hat: 'non_la', accessory: 'camera' },
    greetingLine: 'Cầu Trung Đạo bắc qua hồ sen Thái Dịch lên ảnh đẹp như tranh vẽ vậy!',
    heritageTip: 'Bạn thử lên Điện Kiến Trung ở phía Bắc xem, công trình vừa phục dựng cực kỳ lộng lẫy.',
  },
  {
    id: 'amb_artisan',
    name: 'Chú Minh Tâm',
    role: 'Nghệ nhân Pháp lam & Thủ công Huế',
    archetype: 'artisan',
    homeX: 1120,
    homeY: 3310,
    routeLandmarkIds: ['bld_the_mieu', 'bld_cung_dien_tho', 'bld_phu_noi_vu'],
    outfitPalette: { top: '#4f7b6d', bottom: '#c8b89d', accent: '#e4c18c', hair: '#241e1a', skin: '#e4bc96', hat: 'none', accessory: 'backpack' },
    greetingLine: 'Chào em! Chú đang tìm hiểu lại các hoa văn pháp lam cổ ở Thế Miếu và Cung Diên Thọ.',
    heritageTip: 'Đi theo Đường số 8 nối thẳng từ Thế Miếu lên Cung Diên Thọ rất thuận tiện.',
  },
  {
    id: 'amb_photographer',
    name: 'Anh Khắc Huy',
    role: 'Nhiếp ảnh gia Di sản',
    archetype: 'photographer',
    homeX: 2340,
    homeY: 2880,
    routeLandmarkIds: ['bld_dien_thai_hoa', 'bld_dien_kien_trung', 'bld_vuon_co_ha'],
    outfitPalette: { top: '#3c403d', bottom: '#5b5145', accent: '#d99e4b', hair: '#1d1c1b', skin: '#e0b790', hat: 'none', accessory: 'camera' },
    greetingLine: 'Nắng sớm chiếu chéo qua mái hoàng lưu ly của Điện Thái Hòa là khoảnh khắc vàng để chụp ảnh!',
    heritageTip: 'Nhấn phím C bất kỳ lúc nào để lưu ảnh thực địa vào Sổ tay của em.',
  },
  {
    id: 'amb_conservation',
    name: 'Chị Thanh Trúc',
    role: 'Nhân viên Bảo tồn Khảo cổ',
    archetype: 'conservation',
    homeX: 2400,
    homeY: 2065,
    routeLandmarkIds: ['bld_nen_can_chanh', 'bld_thai_mieu'],
    outfitPalette: { top: '#c9a66b', bottom: '#38463e', accent: '#315b4d', hair: '#251e1b', skin: '#e8c3a2', hat: 'cap', accessory: 'clipboard' },
    greetingLine: 'Đội bảo tồn đang đo vẽ các chân tảng đá cổ tại Nền điện Cần Chánh để phục dựng chính xác.',
    heritageTip: 'Nền điện Cần Chánh là di tích khảo cổ quý giá, không xây mới tùy tiện khi chưa đủ tư liệu.',
  },
  {
    id: 'amb_researcher',
    name: 'TS. Hữu Nghĩa',
    role: 'Nhà Nghiên cứu Sử học',
    archetype: 'researcher',
    homeX: 2400,
    homeY: 1125,
    routeLandmarkIds: ['bld_dien_kien_trung', 'bld_cua_hoa_binh', 'bld_cung_truong_sanh'],
    outfitPalette: { top: '#d9d2c5', bottom: '#3a3532', accent: '#7c4d3a', hair: '#524f4c', skin: '#e2be9c', hat: 'none', accessory: 'clipboard' },
    greetingLine: 'Điện Kiến Trung ở cực Bắc trục chính đánh dấu bước giao thoa kiến trúc Việt – Pháp đầu thế kỷ XX.',
    heritageTip: 'Từ đây đi tiếp lên phía Bắc một đoạn là tới Cửa Hòa Bình.',
  },
  {
    id: 'amb_museum_staff',
    name: 'Cô Bích Ngọc',
    role: 'Nhân viên Bảo tàng & Nghệ thuật',
    archetype: 'museum_staff',
    homeX: 3080,
    homeY: 2080,
    routeLandmarkIds: ['bld_duyet_thi_duong', 'bld_phu_noi_vu'],
    outfitPalette: { top: '#315b4d', bottom: '#f4ecd8', accent: '#e4c18c', hair: '#1f1816', skin: '#efcbb0', hat: 'none', accessory: 'clipboard' },
    greetingLine: 'Chào em đến khu phía Đông! Phủ Nội Vụ xưa là nơi chế tác pháp lam, vàng bạc và cổ vật cung đình.',
    heritageTip: 'Đi qua Cửa Hiển Nhơn thêm 150 mét nữa là tới Điện Long An — Bảo tàng Cổ vật Cung đình Huế.',
  },
];

/**
 * Xây dựng toàn bộ danh sách Solid Colliders chuẩn xác (Tường thành 4 phía, 5 lối Ngọ Môn,
 * lan can Cầu Trung Đạo, hồ nước, công trình, gốc cây, hiện vật).
 * Dùng chung duy nhất cho PhysicsWorld, NavGrid và Debug Renderer.
 */
export function buildPalaceColliders(): PalaceColliderDef[] {
  const cols: PalaceColliderDef[] = [];

  // 1. Hào nước & Hồ nội thành (chặn hoàn toàn người chơi và NPC xuống nước)
  for (const w of PALACE_WATERS) {
    cols.push({
      id: `col_water_${w.id}`,
      x: w.x,
      y: w.y,
      w: w.w,
      h: w.h,
      kind: 'water',
    });
  }

  // 2. Hệ thống tường thành Hoàng thành 4 mặt (chừa đúng lối qua 4 cổng: Ngọ Môn, Chương Đức, Hiển Nhơn, Hòa Bình)
  // Tường Bắc (chừa Cửa Hòa Bình x: 2310..2490)
  cols.push({ id: 'wall_north_w', x: 240, y: 230, w: 2070, h: 95, kind: 'obstacle' });
  cols.push({ id: 'wall_north_e', x: 2490, y: 230, w: 2070, h: 95, kind: 'obstacle' });
  // Chặn đóng cửa Hòa Bình ở mép ngoài Bắc để không rời khỏi thế giới
  cols.push({
    id: 'gate_hoabinh_outer',
    x: 2310,
    y: 200,
    w: 180,
    h: 55,
    kind: 'locked',
    lockedMessage: 'Cửa Hòa Bình (Cổng Bắc Hoàng thành) — giới hạn khu vực tham quan Chương 01.',
  });

  // Tường Tây (chừa Cửa Chương Đức y: 2220..2335)
  cols.push({ id: 'wall_west_n', x: 235, y: 325, w: 95, h: 1895, kind: 'obstacle' });
  cols.push({ id: 'wall_west_s', x: 235, y: 2335, w: 95, h: 1595, kind: 'obstacle' });
  cols.push({
    id: 'gate_chuongduc_outer',
    x: 195,
    y: 2220,
    w: 55,
    h: 115,
    kind: 'locked',
    lockedMessage: 'Cửa Chương Đức (Cổng Tây Hoàng thành) — giới hạn khu vực tham quan Chương 01.',
  });

  // Tường Đông (chừa Cửa Hiển Nhơn y: 2220..2335)
  cols.push({ id: 'wall_east_n', x: 4470, y: 325, w: 95, h: 1895, kind: 'obstacle' });
  cols.push({ id: 'wall_east_s', x: 4470, y: 2335, w: 95, h: 1595, kind: 'obstacle' });
  cols.push({
    id: 'gate_hiennhon_outer',
    x: 4550,
    y: 2220,
    w: 55,
    h: 115,
    kind: 'locked',
    lockedMessage: 'Cửa Hiển Nhơn (Lối ra phía Đông) — dẫn ra Điện Long An (150m).',
  });

  // Tường Nam (nối liền với hai cánh Ngọ Môn tại x = 1960 và x = 2840)
  cols.push({ id: 'wall_south_w', x: 235, y: 3715, w: 1787, h: 205, kind: 'obstacle' });
  cols.push({ id: 'wall_south_e', x: 2778, y: 3715, w: 1787, h: 205, kind: 'obstacle' });

  // 3. Compound Colliders chính xác cho 5 lối đi Ngọ Môn:
  //   - Mở: Cửa vòm Tây (2022..2106), Cửa bên Tây (2174..2294), Cửa bên Đông (2506..2626), Cửa vòm Đông (2694..2778)
  //   - CHẶN: Các trụ đài đá xen giữa + CỬA CHÍNH GIỮA DÀNH CHO VUA (2348..2452)
  cols.push({ id: 'ngomon_pier_w1', x: 2106, y: 3715, w: 68, h: 205, kind: 'obstacle' });
  cols.push({ id: 'ngomon_pier_w2', x: 2294, y: 3715, w: 54, h: 205, kind: 'obstacle' });
  cols.push(NGO_MON_ROYAL_GATE.blocker);
  cols.push({ id: 'ngomon_pier_e2', x: 2452, y: 3715, w: 54, h: 205, kind: 'obstacle' });
  cols.push({ id: 'ngomon_pier_e1', x: 2626, y: 3715, w: 68, h: 205, kind: 'obstacle' });

  // 4. Lan can đá hai bên Cầu Trung Đạo (chặn trèo sang hồ sen, giữ lòng cầu rộng 224px thông thoáng)
  cols.push({ id: 'bridge_rail_w', x: 2262, y: 3112, w: 22, h: 422, kind: 'obstacle' });
  cols.push({ id: 'bridge_rail_e', x: 2516, y: 3112, w: 22, h: 422, kind: 'obstacle' });

  // 5. Tường ngăn khu vực Thế Miếu (Tây Nam) & Thái Miếu (Đông Nam) — giữ đúng cổng vào theo Sơ đồ
  // Khu Thế Miếu (chừa lối Đông y: 2940..3050 và lối Nam x: 920..1060)
  cols.push({ id: 'encl_themieu_n', x: 615, y: 2530, w: 745, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_themieu_w', x: 615, y: 2530, w: 26, h: 940, kind: 'obstacle' });
  cols.push({ id: 'encl_themieu_s1', x: 615, y: 3445, w: 305, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_themieu_s2', x: 1060, y: 3445, w: 300, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_themieu_e1', x: 1334, y: 2530, w: 26, h: 410, kind: 'obstacle' });
  cols.push({ id: 'encl_themieu_e2', x: 1334, y: 3050, w: 26, h: 420, kind: 'obstacle' });

  // Khu Thái Miếu (chừa lối Tây y: 2940..3050 và lối Nam x: 3740..3880)
  cols.push({ id: 'encl_thaimieu_n', x: 3440, y: 2530, w: 745, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_thaimieu_e', x: 4160, y: 2530, w: 26, h: 940, kind: 'obstacle' });
  cols.push({ id: 'encl_thaimieu_s1', x: 3440, y: 3445, w: 300, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_thaimieu_s2', x: 3880, y: 3445, w: 305, h: 26, kind: 'obstacle' });
  cols.push({ id: 'encl_thaimieu_w1', x: 3440, y: 2530, w: 26, h: 410, kind: 'obstacle' });
  cols.push({ id: 'encl_thaimieu_w2', x: 3440, y: 3050, w: 26, h: 420, kind: 'obstacle' });

  // 6. Chân móng & tường các công trình lớn
  for (const b of PALACE_BUILDINGS) {
    if (!b.autoCollider) continue;
    // Giữ lại độ dày chân móng chuẩn xác để nhân vật đi sát bậc thềm mà không xuyên vào tường/mái
    cols.push({
      id: `col_${b.id}`,
      x: b.x + 8,
      y: b.y + 18,
      w: b.w - 16,
      h: b.h - 22,
      kind: 'obstacle',
    });
  }

  // 7. Thân cây xanh (chỉ collider phần thân nhỏ ở gốc, không bao trùm cả tán lá!)
  for (const t of PALACE_TREES) {
    const r = t.trunkRadius;
    cols.push({
      id: `col_${t.id}`,
      x: t.x - r,
      y: t.y - r * 0.65,
      w: r * 2,
      h: r * 1.3,
      kind: 'obstacle',
    });
  }

  // 8. Hiện vật & đồ trang trí cứng (bia đá, đỉnh đồng, bình phong, chậu bonsai, ghế đá)
  for (const p of PALACE_PROPS) {
    if (p.kind === 'lantern') continue; // Đèn đá gắn sát lan can cầu đã có collider lan can
    const hw = p.kind === 'binh_phong' ? 38 : p.kind === 'bench' ? 28 : 16;
    const hh = p.kind === 'binh_phong' ? 14 : p.kind === 'bench' ? 12 : 12;
    cols.push({
      id: `col_${p.id}`,
      x: p.x - hw,
      y: p.y - hh,
      w: hw * 2,
      h: hh * 2,
      kind: 'obstacle',
    });
  }

  return cols;
}
