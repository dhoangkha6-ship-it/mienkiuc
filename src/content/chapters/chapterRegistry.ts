import { CH01_HOTSPOTS, CH01_NPCS } from '../ch01Data';
import { CH01_DIALOGUE_TREES } from '../ch01Dialogues';
import { CH01_QUESTS_V2 as CH01_QUESTS } from '../ch01Quests';
import { CH02_HOTSPOTS, CH02_METADATA, CH02_NPCS } from '../ch02Data';
import { CH02_DIALOGUE_TREES } from '../ch02Dialogues';
import { CH02_QUESTS } from '../ch02Quests';
import type { HeritageHotspotData, NPCData, QuestDefinition } from '../types';
import type { NPCDialogueTree } from '../../systems/DialogueEngine';

export interface ChapterAssetEntry {
  type: 'image' | 'json';
  key: string;
  url: string;
}

export interface ChapterDescriptor {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  era: string;
  subtitle: string;
  description: string;
  learningFocus: string;
  status: 'playable' | 'upcoming';
  /** Tọa độ ghim trên Bản đồ Thế giới Huế (1920x1080) */
  mapX: number;
  mapY: number;
  accentColor: number;
  transitionKeyArtKey: string;
  transitionKeyArtUrl: string;
  defaultMapId: string;
  defaultSpawnName: string;
  layoutDisclaimer: string;
  /** Tài sản tải lười (lazy-loaded) theo từng chương */
  lazyAssets: ChapterAssetEntry[];
}

export interface ChapterRuntimeBundle {
  descriptor: ChapterDescriptor;
  hotspots: HeritageHotspotData[];
  npcs: NPCData[];
  quests: QuestDefinition[];
  dialogues: NPCDialogueTree[];
}

export const CHAPTER_DESCRIPTORS: ChapterDescriptor[] = [
  {
    id: 'ch01_hoang_thanh',
    order: 1,
    title: 'Chương 01: Hoàng thành Huế (Đại Nội)',
    shortTitle: 'Hoàng thành Huế',
    era: '1804 – 1945 (Triều Nguyễn)',
    subtitle: 'Trung tâm hành chính & lễ nghi của Kinh đô Huế',
    description:
      'Khám phá Ngọ Môn – Lầu Ngũ Phụng, Cầu Trung Đạo qua Hồ Thái Dịch, Sân Đại Triều Nghi và Điện Thái Hòa với 6 nhiệm vụ cùng 6 mini-game di sản.',
    learningFocus: 'Kiến trúc cung đình, lễ nghi triều Nguyễn, kỹ nghệ pháp lam & bảo tồn di sản',
    status: 'playable',
    mapX: 765,
    mapY: 380,
    accentColor: 0xa62c2b,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: 'ch01_imperial_courtyard',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer:
      'Chuyển thể không gian giáo dục (Educational Game Adaptation): Trục Dũng Đạo từ Ngọ Môn qua Hồ Thái Dịch đến Điện Thái Hòa được cô đọng tỷ lệ để học sinh thuận tiện đi bộ khám phá.',
    lazyAssets: [], // Đã preload sẵn trong LoadingScene làm Vertical Slice
  },
  {
    id: 'ch02_lang_minh_mang',
    order: 2,
    title: 'Chương 02: Lăng Minh Mạng (Hiếu Lăng)',
    shortTitle: 'Lăng Minh Mạng',
    era: '1840 – 1843 (Núi Cẩm Khê)',
    subtitle: 'Kiệt tác trục đối xứng Thần Đạo giữa rừng thông và hồ nước',
    description:
      'Dạo bước dọc Trục Thần Đạo từ Sân Bái Đình, Bi Đình (Bia Thánh Đức Thần Công), Hiển Đức Môn, Điện Sùng Ân, Minh Lâu soi bóng Hồ Trừng Minh đến Bửu Thành.',
    learningFocus: 'Bố cục trục đối xứng Thần Đạo, hòa điệu kiến trúc & thiên nhiên triều Nguyễn',
    status: 'playable',
    mapX: 425,
    mapY: 795,
    accentColor: 0x2e6f56,
    transitionKeyArtKey: 'ch02_minhmang_transition',
    transitionKeyArtUrl: 'assets/chapters/ch02_lang_minh_mang/key_art/ch02_minhmang_transition.jpg',
    defaultMapId: 'ch02_minhmang_tomb',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: CH02_METADATA.layoutDisclaimer,
    lazyAssets: [
      {
        type: 'json',
        key: 'map_ch02_minhmang_tomb',
        url: 'assets/chapters/ch02_lang_minh_mang/maps/ch02_minhmang_tomb.json',
      },
      {
        type: 'image',
        key: 'ch02_hienduc_mon',
        url: 'assets/chapters/ch02_lang_minh_mang/architecture/ch02_hienduc_mon.png',
      },
      {
        type: 'image',
        key: 'ch02_dien_sungan',
        url: 'assets/chapters/ch02_lang_minh_mang/architecture/ch02_dien_sungan.png',
      },
      {
        type: 'image',
        key: 'ch02_minh_lau',
        url: 'assets/chapters/ch02_lang_minh_mang/architecture/ch02_minh_lau.png',
      },
      {
        type: 'image',
        key: 'ch02_bi_dinh',
        url: 'assets/chapters/ch02_lang_minh_mang/architecture/ch02_bi_dinh.png',
      },
      {
        type: 'image',
        key: 'ch02_cau_thongminh',
        url: 'assets/chapters/ch02_lang_minh_mang/props/ch02_cau_thongminh.png',
      },
      {
        type: 'image',
        key: 'ch02_pine_trees',
        url: 'assets/chapters/ch02_lang_minh_mang/props/ch02_pine_trees.png',
      },
      {
        type: 'image',
        key: 'ch02_baidinh_statues',
        url: 'assets/chapters/ch02_lang_minh_mang/props/ch02_baidinh_statues.png',
      },
      {
        type: 'image',
        key: 'ch02_buuthanh_gate',
        url: 'assets/chapters/ch02_lang_minh_mang/props/ch02_buuthanh_gate.png',
      },
    ],
  },
  {
    id: 'ch03_lang_tu_duc',
    order: 3,
    title: 'Chương 03: Lăng Tự Đức (Khiêm Lăng)',
    shortTitle: 'Lăng Tự Đức',
    era: '1864 – 1867',
    subtitle: 'Không gian thi ca bên Hồ Lưu Khiêm & Xung Khiêm Tạ',
    description: 'Quần thể kiến trúc mang phong thái công viên thơ mộng, đậm dấu ấn văn chương của vua Tự Đức.',
    learningFocus: 'Kiến trúc sân vườn cung đình, chữ Khiêm trong tư tưởng lịch sử',
    status: 'upcoming',
    mapX: 985,
    mapY: 745,
    accentColor: 0x6f5a8c,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch04_lang_khai_dinh',
    order: 4,
    title: 'Chương 04: Lăng Khải Định (Ứng Lăng)',
    shortTitle: 'Lăng Khải Định',
    era: '1920 – 1931',
    subtitle: 'Nghệ thuật khảm sành sứ & giao thoa kiến trúc Đông – Tây',
    description: 'Công trình độc đáo trên triền núi Châu Chữ với cung Thiên Định rực rỡ nghệ thuật ghép mảnh sành sứ, thủy tinh.',
    learningFocus: 'Nghệ thuật khảm sành sứ Huế, giao thoa kiến trúc đầu thế kỷ XX',
    status: 'upcoming',
    mapX: 1620,
    mapY: 695,
    accentColor: 0x8b6f47,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch05_chua_thien_mu',
    order: 5,
    title: 'Chương 05: Chùa Thiên Mụ',
    shortTitle: 'Chùa Thiên Mụ',
    era: 'Khởi dựng 1601 (Đồi Hà Khê)',
    subtitle: 'Tháp Phước Duyên 7 tầng soi bóng Sông Hương',
    description: 'Ngôi cổ tự biểu tượng của xứ Huế với Tháp Phước Duyên, Đại Hồng Chung và câu chuyện lịch sử Đàng Trong.',
    learningFocus: 'Lịch sử Phật giáo Đàng Trong, kiến trúc tháp cổ & cổ vật đúc đồng',
    status: 'upcoming',
    mapX: 1365,
    mapY: 575,
    accentColor: 0xb8860b,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch06_dan_nam_giao',
    order: 6,
    title: 'Chương 06: Đàn Nam Giao',
    shortTitle: 'Đàn Nam Giao',
    era: '1806 (Triều Gia Long)',
    subtitle: 'Đàn tế Trời Đất 3 tầng (Trời tròn – Đất vuông)',
    description: 'Di tích tế lễ quan trọng bậc nhất triều Nguyễn với cấu trúc Viên Đàn, Phương Đàn giữa rừng thông cổ thụ.',
    learningFocus: 'Tư tưởng Thiên – Địa – Nhân, lễ tế Nam Giao triều Nguyễn',
    status: 'upcoming',
    mapX: 1170,
    mapY: 810,
    accentColor: 0x2e6f56,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch07_ho_quyen_voi_re',
    order: 7,
    title: 'Chương 07: Hổ Quyền & Điện Voi Ré',
    shortTitle: 'Hổ Quyền – Voi Ré',
    era: '1830 (Triều Minh Mạng)',
    subtitle: 'Đấu trường hình vành khăn độc nhất vô nhị',
    description: 'Tìm hiểu công trình kiến trúc quân sự – lễ nghi độc đáo của triều Nguyễn và câu chuyện lịch sử về đội tượng binh.',
    learningFocus: 'Kỹ thuật xây dựng tường thành hình vành khăn, lịch sử tượng binh triều Nguyễn',
    status: 'upcoming',
    mapX: 685,
    mapY: 675,
    accentColor: 0x8f432b,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch08_van_mieu_hue',
    order: 8,
    title: 'Chương 08: Văn Miếu Huế (Văn Thánh)',
    shortTitle: 'Văn Miếu Huế',
    era: '1808 (Bờ Bắc Sông Hương)',
    subtitle: '32 bia Tiến sĩ tôn vinh truyền thống hiếu học',
    description: 'Khám phá không gian tôn vinh đạo học của triều Nguyễn với hàng bia Tiến sĩ khắc tên các bậc hiền tài đất Việt.',
    learningFocus: 'Khoa cử triều Nguyễn, giá trị văn bia Tiến sĩ và truyền thống hiếu học',
    status: 'upcoming',
    mapX: 430,
    mapY: 500,
    accentColor: 0x456990,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch09_nha_vuon_hue',
    order: 9,
    title: 'Chương 09: Nhà Vườn Truyền thống Huế',
    shortTitle: 'Nhà Vườn Huế',
    era: 'Thế kỷ XIX – XX',
    subtitle: 'Kiến trúc nhà rường, bình phong, bể cạn & vườn cây trái',
    description: 'Trải nghiệm nghệ thuật sống hài hòa với thiên nhiên của người Huế qua kết cấu nhà rường gỗ mít và phong thủy vườn nhà.',
    learningFocus: 'Kết cấu gỗ nhà rường, văn hóa ứng xử với thiên nhiên của cư dân Huế',
    status: 'upcoming',
    mapX: 1090,
    mapY: 670,
    accentColor: 0x4a7c59,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
  {
    id: 'ch10_bao_tang_co_vat',
    order: 10,
    title: 'Chương 10: Bảo tàng Cổ vật Cung đình Huế',
    shortTitle: 'Bảo tàng Cổ vật',
    era: 'Điện Long An (1845)',
    subtitle: 'Kho tàng pháp lam, gốm sứ ký kiểu & bảo vật triều Nguyễn',
    description: 'Chiêm ngưỡng Điện Long An tuyệt mỹ và khám phá hàng trăm hiện vật cung đình quý giá được lưu giữ qua nhiều thế kỷ.',
    learningFocus: 'Phương pháp giám định cổ vật, kỹ nghệ thủ công mỹ nghệ cung đình Huế',
    status: 'upcoming',
    mapX: 1120,
    mapY: 320,
    accentColor: 0xa62c2b,
    transitionKeyArtKey: 'bg_title_hue',
    transitionKeyArtUrl: 'assets/worldmap/g10a_title_background.jpg',
    defaultMapId: '',
    defaultSpawnName: 'spawn_arrival',
    layoutDisclaimer: '',
    lazyAssets: [],
  },
];

export function getChapterDescriptor(chapterId: string): ChapterDescriptor {
  return CHAPTER_DESCRIPTORS.find((c) => c.id === chapterId) ?? CHAPTER_DESCRIPTORS[0];
}

export function getChapterBundle(chapterId: string): ChapterRuntimeBundle {
  const descriptor = getChapterDescriptor(chapterId);
  if (descriptor.id === 'ch02_lang_minh_mang') {
    return {
      descriptor,
      hotspots: CH02_HOTSPOTS,
      npcs: CH02_NPCS,
      quests: CH02_QUESTS,
      dialogues: CH02_DIALOGUE_TREES,
    };
  }
  return {
    descriptor: CHAPTER_DESCRIPTORS[0],
    hotspots: CH01_HOTSPOTS,
    npcs: CH01_NPCS,
    quests: CH01_QUESTS,
    dialogues: CH01_DIALOGUE_TREES,
  };
}

export function getAllPlayableChapters(): ChapterDescriptor[] {
  return CHAPTER_DESCRIPTORS.filter((c) => c.status === 'playable');
}
