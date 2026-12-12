export type CharacterGender = 'male' | 'female';

export type MaleHairStyleId = 'short_neat' | 'side_part' | 'spiky_breeze' | 'scholar_part';
export type FemaleHairStyleId = 'long_straight' | 'ponytail_silk' | 'twin_braids' | 'bob_lotus';
export type HairStyleId = MaleHairStyleId | FemaleHairStyleId;

export type HairColorId = 'raven_black' | 'espresso_brown' | 'warm_chestnut' | 'midnight_indigo';

export type MaleOutfitId = 'explorer_jade' | 'ao_dai_scholar' | 'vest_field' | 'polo_heritage';
export type FemaleOutfitId = 'explorer_lotus' | 'ao_dai_hue' | 'vest_sketch' | 'blouse_jade';
export type OutfitId = MaleOutfitId | FemaleOutfitId;

export type BackpackId = 'canvas_tan' | 'jade_satchel' | 'leather_vintage';
export type AccessoryId = 'none' | 'glasses' | 'conical_hat' | 'camera' | 'notebook';
export type SkinToneId = 'porcelain' | 'warm_ivory' | 'sunlit_honey' | 'golden_tan';

export interface AvatarConfiguration {
  gender: CharacterGender;
  hairStyle: HairStyleId;
  hairColor: HairColorId;
  outfit: OutfitId;
  backpack: BackpackId;
  accessory: AccessoryId;
  skinTone: SkinToneId;
}

export interface CustomizationOption<T extends string = string> {
  id: T;
  label: string;
  desc: string;
  swatch?: string;
  accent?: string;
}

export const MALE_HAIR_STYLES: CustomizationOption<MaleHairStyleId>[] = [
  { id: 'short_neat', label: 'Tóc ngắn gọn gàng', desc: 'Tỉa gọn năng động, mái phủ nhẹ', swatch: '#231f20' },
  { id: 'side_part', label: 'Tóc rẽ ngôi 7/3', desc: 'Thanh lịch, phong cách học sinh Huế', swatch: '#352a25' },
  { id: 'spiky_breeze', label: 'Tóc vuốt gió sớm', desc: 'Trẻ trung, phóng khoáng thích phiêu lưu', swatch: '#2b2528' },
  { id: 'scholar_part', label: 'Tóc mái rẽ thư sinh', desc: 'Mềm mại, nét thư sinh cổ điển', swatch: '#2d2320' },
];

export const FEMALE_HAIR_STYLES: CustomizationOption<FemaleHairStyleId>[] = [
  { id: 'long_straight', label: 'Tóc dài thướt tha', desc: 'Mái thưa nhẹ nhàng, suôn mượt qua vai', swatch: '#231f20' },
  { id: 'ponytail_silk', label: 'Tóc buộc đuôi ngựa', desc: 'Năng động kèm ruy-băng lụa vàng', swatch: '#3c2a21' },
  { id: 'twin_braids', label: 'Tóc tết hai bím', desc: 'Dịu dàng, đằm thắm nét nữ sinh cố đô', swatch: '#2c2220' },
  { id: 'bob_lotus', label: 'Tóc ngắn uốn cúp', desc: 'Gọn gàng, tươi tắn khi đi thực địa', swatch: '#252632' },
];

export const HAIR_COLORS: CustomizationOption<HairColorId>[] = [
  { id: 'raven_black', label: 'Đen tuyền', desc: 'Đen ánh trầm tự nhiên', swatch: '#221f22', accent: '#4a434a' },
  { id: 'espresso_brown', label: 'Nâu cà phê', desc: 'Nâu đậm ấm áp dưới nắng Huế', swatch: '#4a3123', accent: '#75523d' },
  { id: 'warm_chestnut', label: 'Nâu hạt dẻ', desc: 'Nâu ánh đồng dịu mắt', swatch: '#73442a', accent: '#a46945' },
  { id: 'midnight_indigo', label: 'Đen ánh chàm', desc: 'Đen xanh trầm sang trọng', swatch: '#232b3e', accent: '#445473' },
];

export const MALE_OUTFITS: CustomizationOption<MaleOutfitId>[] = [
  { id: 'explorer_jade', label: 'Áo khoác Xanh Ngọc', desc: 'Áo khoác thực địa xanh ngọc, quần kaki kem', swatch: '#315b4d', accent: '#d8c5a3' },
  { id: 'ao_dai_scholar', label: 'Áo dài cách tân Nam', desc: 'Áo dài ngũ thân cách tân xanh lam Huế', swatch: '#2c4a66', accent: '#e4c18c' },
  { id: 'vest_field', label: 'Gile Thám hiểm Nâu', desc: 'Áo gile nhiều túi thực địa & sơ mi trắng ngà', swatch: '#6e5038', accent: '#f5ebd6' },
  { id: 'polo_heritage', label: 'Sơ mi Thêu Sen', desc: 'Sơ mi trắng ngà viền vàng & quần xanh rêu', swatch: '#f3ead8', accent: '#4b6553' },
];

export const FEMALE_OUTFITS: CustomizationOption<FemaleOutfitId>[] = [
  { id: 'explorer_lotus', label: 'Thám hiểm Trắng Ngà', desc: 'Áo khoác ngà ấm & chân váy xếp ly xanh ngọc', swatch: '#efe5d1', accent: '#315b4d' },
  { id: 'ao_dai_hue', label: 'Áo dài Tím Huế', desc: 'Áo dài cách tân tím sen cố đô thanh nhã', swatch: '#6d4b75', accent: '#f4e6cf' },
  { id: 'vest_sketch', label: 'Gile Ký họa Vàng Cúc', desc: 'Áo gile vàng ấm & váy rêu thực địa', swatch: '#c59546', accent: '#496452' },
  { id: 'blouse_jade', label: 'Sơ mi Cổ Sen Ngọc', desc: 'Áo cổ sen xanh ngọc & quần ống rộng kem', swatch: '#3c6e5e', accent: '#e8d8bc' },
];

export const BACKPACK_OPTIONS: CustomizationOption<BackpackId>[] = [
  { id: 'canvas_tan', label: 'Ba lô vải bố cổ điển', desc: 'Vải bố kem ấm với dây đai da nâu', swatch: '#b99364', accent: '#6d472c' },
  { id: 'jade_satchel', label: 'Ba lô Xanh Ngọc', desc: 'Ba lô thám hiểm gọn nhẹ viền vàng', swatch: '#315b4d', accent: '#e4c18c' },
  { id: 'leather_vintage', label: 'Cặp da thực địa', desc: 'Da nâu trầm kiểu nhà nghiên cứu', swatch: '#6b3e26', accent: '#d9b26f' },
];

export const ACCESSORY_OPTIONS: CustomizationOption<AccessoryId>[] = [
  { id: 'none', label: 'Không phụ kiện', desc: 'Giữ diện mạo tự nhiên, tối giản', swatch: '#e7decb' },
  { id: 'glasses', label: 'Kính mắt học sinh', desc: 'Gọng kim loại mảnh màu đồng cổ', swatch: '#8b6d46' },
  { id: 'conical_hat', label: 'Mũ khám phá', desc: 'Mũ vải vành mềm che nắng sân triều', swatch: '#c9a973' },
  { id: 'camera', label: 'Máy ảnh cổ điển', desc: 'Máy ảnh film đeo trước ngực sẵn sàng tác nghiệp', swatch: '#393634' },
  { id: 'notebook', label: 'Sổ tay di sản', desc: 'Sổ tay bìa vàng champagne mang theo bên mình', swatch: '#d4a657' },
];

export const SKIN_TONES: CustomizationOption<SkinToneId>[] = [
  { id: 'porcelain', label: 'Sáng hồng', desc: 'Tông da sáng dịu', swatch: '#f9dfd0', accent: '#e2b7a0' },
  { id: 'warm_ivory', label: 'Trắng ấm', desc: 'Tông da tự nhiên phổ biến', swatch: '#f2cfa9', accent: '#d5a37a' },
  { id: 'sunlit_honey', label: 'Mật ong nhẹ', desc: 'Tông da khỏe khoắn nắng sớm', swatch: '#dfa97c', accent: '#ba8154' },
  { id: 'golden_tan', label: 'Nâu sáng năng động', desc: 'Tông da rám nắng thực địa', swatch: '#c68a5c', accent: '#9b633c' },
];

export function getHairStylesForGender(gender: CharacterGender): CustomizationOption<HairStyleId>[] {
  return gender === 'male' ? MALE_HAIR_STYLES : FEMALE_HAIR_STYLES;
}

export function getOutfitsForGender(gender: CharacterGender): CustomizationOption<OutfitId>[] {
  return gender === 'male' ? MALE_OUTFITS : FEMALE_OUTFITS;
}

export function getDefaultAvatarConfig(gender: CharacterGender): AvatarConfiguration {
  if (gender === 'female') {
    return {
      gender: 'female',
      hairStyle: 'long_straight',
      hairColor: 'raven_black',
      outfit: 'ao_dai_hue',
      backpack: 'canvas_tan',
      accessory: 'none',
      skinTone: 'warm_ivory',
    };
  }
  return {
    gender: 'male',
    hairStyle: 'short_neat',
    hairColor: 'raven_black',
    outfit: 'explorer_jade',
    backpack: 'canvas_tan',
    accessory: 'camera',
    skinTone: 'warm_ivory',
  };
}

export function normalizeAvatarConfig(raw?: Partial<AvatarConfiguration> | null): AvatarConfiguration {
  const gender: CharacterGender = raw?.gender === 'female' ? 'female' : 'male';
  const def = getDefaultAvatarConfig(gender);
  const validHairs = getHairStylesForGender(gender).map((h) => h.id);
  const validOutfits = getOutfitsForGender(gender).map((o) => o.id);
  const validColors = HAIR_COLORS.map((c) => c.id);
  const validBackpacks = BACKPACK_OPTIONS.map((b) => b.id);
  const validAccessories = ACCESSORY_OPTIONS.map((a) => a.id);
  const validSkins = SKIN_TONES.map((s) => s.id);

  return {
    gender,
    hairStyle: raw?.hairStyle && validHairs.includes(raw.hairStyle) ? raw.hairStyle : def.hairStyle,
    hairColor: raw?.hairColor && validColors.includes(raw.hairColor) ? raw.hairColor : def.hairColor,
    outfit: raw?.outfit && validOutfits.includes(raw.outfit) ? raw.outfit : def.outfit,
    backpack: raw?.backpack && validBackpacks.includes(raw.backpack) ? raw.backpack : def.backpack,
    accessory: raw?.accessory && validAccessories.includes(raw.accessory) ? raw.accessory : def.accessory,
    skinTone: raw?.skinTone && validSkins.includes(raw.skinTone) ? raw.skinTone : def.skinTone,
  };
}

export interface DisplayNameValidationResult {
  valid: boolean;
  sanitized: string;
  error?: string;
}

const UNSAFE_NAME_CHARS = /[<>"'`;{}|\\^~[\]]/;

export function validateDisplayName(raw: string): DisplayNameValidationResult {
  const sanitized = raw.replace(/\s+/g, ' ').trim();
  if (!sanitized) {
    return { valid: false, sanitized, error: 'Vui lòng nhập tên nhân vật của em.' };
  }
  if (sanitized.length < 2) {
    return { valid: false, sanitized, error: 'Tên nhân vật cần có ít nhất 2 ký tự.' };
  }
  if (sanitized.length > 30) {
    return { valid: false, sanitized: sanitized.slice(0, 30), error: 'Tên nhân vật tối đa 30 ký tự.' };
  }
  if (UNSAFE_NAME_CHARS.test(sanitized)) {
    return { valid: false, sanitized, error: 'Tên không được chứa ký tự đặc biệt không hợp lệ.' };
  }
  return { valid: true, sanitized };
}

export function generateUniquePlayerId(): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `plr_${ts}_${rand}`;
}

export function avatarConfigHash(cfg: AvatarConfiguration): string {
  return [
    cfg.gender,
    cfg.hairStyle,
    cfg.hairColor,
    cfg.outfit,
    cfg.backpack,
    cfg.accessory,
    cfg.skinTone,
  ].join('_');
}

/**
 * Đồng bộ tên người chơi vào mọi lời thoại NPC và thông báo (không hard-code tên).
 */
export function personalizeDialogueLine(line: string, playerName: string): string {
  const clean = playerName.trim();
  if (line.includes('{playerName}')) {
    return line.replace(/\{playerName\}/g, clean || 'em');
  }
  if (!clean) return line;

  // Tự động cá nhân hóa lời chào mở đầu nếu NPC chào "Chào em!" hoặc "Chúc mừng em!"
  if (/^Chào em([!,])/.test(line) && !line.includes(clean)) {
    return line.replace(/^Chào em([!,])/, `Chào em, ${clean}$1`);
  }
  if (/^Chúc mừng em([!,])/.test(line) && !line.includes(clean)) {
    return line.replace(/^Chúc mừng em([!,])/, `Chúc mừng ${clean}$1`);
  }
  return line;
}
