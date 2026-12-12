import Phaser from 'phaser';
import {
  avatarConfigHash,
  HAIR_COLORS,
  SKIN_TONES,
  type AvatarConfiguration,
} from '../../systems/CharacterCustomization';
import type { CharacterAnimState, FacingDirection, OneShotActionState } from './CharacterAnimator';

const FRAME_W = 192;
const FRAME_H = 360;

interface OutfitPalette {
  topMain: string;
  topShade: string;
  collar: string;
  bottomMain: string;
  bottomShade: string;
  shoe: string;
  isLongTunic: boolean;
  isSkirt: boolean;
  trimGold: string;
}

function getSkinPalette(skinTone: AvatarConfiguration['skinTone']): { base: string; shade: string; blush: string } {
  const opt = SKIN_TONES.find((s) => s.id === skinTone) ?? SKIN_TONES[1];
  return {
    base: opt.swatch ?? '#f2cfa9',
    shade: opt.accent ?? '#d5a37a',
    blush: 'rgba(224, 126, 118, 0.28)',
  };
}

function getHairPalette(hairColor: AvatarConfiguration['hairColor']): { base: string; highlight: string; deep: string } {
  const opt = HAIR_COLORS.find((c) => c.id === hairColor) ?? HAIR_COLORS[0];
  return {
    base: opt.swatch ?? '#221f22',
    highlight: opt.accent ?? '#4a434a',
    deep: '#151214',
  };
}

function getOutfitPalette(cfg: AvatarConfiguration): OutfitPalette {
  switch (cfg.outfit) {
    case 'ao_dai_scholar':
      return {
        topMain: '#2e5170',
        topShade: '#1f3a52',
        collar: '#e4c18c',
        bottomMain: '#ece4d3',
        bottomShade: '#cfc3ae',
        shoe: '#3c2920',
        isLongTunic: true,
        isSkirt: false,
        trimGold: '#e4c18c',
      };
    case 'vest_field':
      return {
        topMain: '#73533b',
        topShade: '#543b28',
        collar: '#f5ebd6',
        bottomMain: '#47534a',
        bottomShade: '#313a33',
        shoe: '#442b1d',
        isLongTunic: false,
        isSkirt: false,
        trimGold: '#d8b473',
      };
    case 'polo_heritage':
      return {
        topMain: '#f2ead9',
        topShade: '#d9ceb9',
        collar: '#315b4d',
        bottomMain: '#3d5446',
        bottomShade: '#2a3c31',
        shoe: '#4c3426',
        isLongTunic: false,
        isSkirt: false,
        trimGold: '#c99738',
      };
    case 'explorer_lotus':
      return {
        topMain: '#f3ead8',
        topShade: '#dcd0b8',
        collar: '#315b4d',
        bottomMain: '#315b4d',
        bottomShade: '#214036',
        shoe: '#573726',
        isLongTunic: false,
        isSkirt: true,
        trimGold: '#e4c18c',
      };
    case 'ao_dai_hue':
      return {
        topMain: '#765080',
        topShade: '#573860',
        collar: '#f4e6cf',
        bottomMain: '#f6efe2',
        bottomShade: '#dcd0bb',
        shoe: '#4e2f38',
        isLongTunic: true,
        isSkirt: false,
        trimGold: '#f2d399',
      };
    case 'vest_sketch':
      return {
        topMain: '#c79647',
        topShade: '#9e7230',
        collar: '#fcf4e3',
        bottomMain: '#496654',
        bottomShade: '#32483b',
        shoe: '#553625',
        isLongTunic: false,
        isSkirt: true,
        trimGold: '#fae3b0',
      };
    case 'blouse_jade':
      return {
        topMain: '#3c6e5e',
        topShade: '#294f43',
        collar: '#f8eed8',
        bottomMain: '#e6d7bc',
        bottomShade: '#c8b696',
        shoe: '#4f3528',
        isLongTunic: false,
        isSkirt: false,
        trimGold: '#e6c58b',
      };
    case 'explorer_jade':
    default:
      return {
        topMain: '#315b4d',
        topShade: '#214137',
        collar: '#f3e7cf',
        bottomMain: '#c9b38f',
        bottomShade: '#a6906c',
        shoe: '#472f22',
        isLongTunic: false,
        isSkirt: false,
        trimGold: '#e4c18c',
      };
  }
}

function getBackpackPalette(backpack: AvatarConfiguration['backpack']): { main: string; flap: string; strap: string } {
  switch (backpack) {
    case 'jade_satchel':
      return { main: '#2c5447', flap: '#3c6f5e', strap: '#d9b574' };
    case 'leather_vintage':
      return { main: '#6f4027', flap: '#8a5233', strap: '#d6ae6a' };
    case 'canvas_tan':
    default:
      return { main: '#b99364', flap: '#cfb084', strap: '#6a442a' };
  }
}

export interface CharacterRenderPose {
  direction: FacingDirection;
  stridePhase: number; // 0..2PI when walking/running, 0 when idle
  isMoving: boolean;
  breathPhase: number; // 0..2PI
  blink: boolean;
  action?: OneShotActionState;
}

/**
 * Vẽ nhân vật 2D phong cách hand-painted độ phân giải cao với tọa độ khung & điểm gắn khóa chặt.
 * Toàn bộ các lớp (chân, thân, trang phục, ba lô, đầu, khuôn mặt, tóc, phụ kiện) đều tính theo
 * cùng gốc tọa độ (cx, footY) nên không bao giờ lệch khi di chuyển hay đổi hướng.
 */
export function drawHandPaintedCharacter(
  ctx: CanvasRenderingContext2D,
  cfg: AvatarConfiguration,
  cx: number,
  footY: number,
  scale: number,
  pose: CharacterRenderPose
): void {
  const skin = getSkinPalette(cfg.skinTone);
  const hair = getHairPalette(cfg.hairColor);
  const outfit = getOutfitPalette(cfg);
  const pack = getBackpackPalette(cfg.backpack);
  const isFemale = cfg.gender === 'female';
  const dir = pose.direction;
  const ink = '#3b2b23';

  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const walkSin = pose.isMoving ? Math.sin(pose.stridePhase) : 0;
  const walkAbs = pose.isMoving ? Math.abs(walkSin) : 0;
  const breathY = Math.sin(pose.breathPhase) * (pose.isMoving ? 1.1 : 1.9);
  const bodyBob = -walkAbs * 6.0 + breathY;
  const sideFlip = dir === 'left' ? -1 : 1;
  const isSide = dir === 'left' || dir === 'right';
  const isBack = dir === 'up';

  // Tỉ lệ giải phẫu hài hòa giữa học sinh Nam & Nữ Việt Nam (phong cách 2D hand-painted)
  const shoulderW = isFemale ? 27 : 33;
  const waistW = isFemale ? 21 : 27;
  const hipW = isFemale ? 28 : 29;
  const torsoTopY = -182 + bodyBob;
  const waistY = -106 + bodyBob;
  const headY = -225 + bodyBob * 0.9;
  const headRx = isFemale ? 25.5 : 27.5;
  const headRy = isFemale ? 29.5 : 30.5;

  // 1. BA LÔ PHÍA SAU (khi nhìn mặt trước hoặc nhìn ngang)
  if (!isBack) {
    drawBackpackLayer(ctx, pack, dir, isSide, sideFlip, torsoTopY, waistY, shoulderW, false);
  }

  // 2. TÓC PHÍA SAU (dành cho nhân vật nữ tóc dài / đuôi ngựa / bím khi nhìn mặt trước/ngang)
  if (!isBack && isFemale) {
    drawFemaleBackHair(ctx, cfg.hairStyle, hair, headY, headRx, bodyBob, dir, sideFlip);
  }

  // 3. CHÂN & GIÀY (nối khít từ hông waistY - 8 xuống mặt đất y = 0, không bao giờ bị hở thân-quần)
  const leftLegSwing = pose.isMoving ? walkSin * 14 : 0;
  const rightLegSwing = pose.isMoving ? -walkSin * 14 : 0;
  const leftLift = pose.isMoving ? Math.max(0, -walkSin) * 10 : 0;
  const rightLift = pose.isMoving ? Math.max(0, walkSin) * 10 : 0;

  if (isSide) {
    // Chân xa
    drawLeg(ctx, sideFlip * (-3 - leftLegSwing * 0.85), -leftLift, waistY, outfit, skin, isFemale, true, ink, 0, sideFlip);
    // Khối hông nối mượt hai chân (quần)
    if (!outfit.isSkirt) {
      drawPelvisConnector(ctx, waistY, hipW * 0.56, outfit, ink);
    }
    // Chân gần
    drawLeg(ctx, sideFlip * (3 - rightLegSwing * 0.85), -rightLift, waistY, outfit, skin, isFemale, false, ink, 0, sideFlip);
  } else {
    const legOffsetX = isFemale ? 11.5 : 13;
    drawLeg(ctx, -legOffsetX, -leftLift, waistY, outfit, skin, isFemale, false, ink, leftLegSwing * 0.32, 1);
    drawLeg(ctx, legOffsetX, -rightLift, waistY, outfit, skin, isFemale, false, ink, rightLegSwing * 0.32, -1);
    // Khối hông liền mạch nối kín giữa hai ống quần và mép áo
    if (!outfit.isSkirt) {
      drawPelvisConnector(ctx, waistY, hipW * 0.86, outfit, ink);
    }
  }

  // 4. TAY XA (khi nhìn ngang)
  if (isSide) {
    drawArm(
      ctx,
      sideFlip * -6,
      torsoTopY + 13,
      sideFlip * (-9 + walkSin * 17),
      waistY + 14,
      outfit,
      skin,
      ink,
      isFemale,
      true
    );
  }

  // 5. THÂN & TRANG PHỤC (phủ trùm qua cạp quần/váy, có đổ khối mềm & nếp gấp vải)
  drawTorsoAndOutfit(ctx, outfit, skin, shoulderW, waistW, hipW, torsoTopY, waistY, dir, isSide, isFemale, ink, walkSin);

  // 6. QUAI BA LÔ ĐEO VAI (khi nhìn trước)
  if (dir === 'down') {
    ctx.strokeStyle = pack.strap;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.6, torsoTopY + 4);
    ctx.quadraticCurveTo(-shoulderW * 0.52, torsoTopY + 34, -waistW * 0.72, waistY - 8);
    ctx.moveTo(shoulderW * 0.6, torsoTopY + 4);
    ctx.quadraticCurveTo(shoulderW * 0.52, torsoTopY + 34, waistW * 0.72, waistY - 8);
    ctx.stroke();

    // Khóa nhỏ trên dây đeo ba lô
    ctx.fillStyle = outfit.trimGold;
    ctx.fillRect(-shoulderW * 0.56 - 2, torsoTopY + 34, 4.5, 4);
    ctx.fillRect(shoulderW * 0.56 - 2.5, torsoTopY + 34, 4.5, 4);
  }

  // 7. PHỤ KIỆN THÂN: MÁY ẢNH / SỔ TAY (gắn đồng bộ theo thân)
  if (!isBack && cfg.accessory === 'camera') {
    drawChestCamera(ctx, torsoTopY, isSide, sideFlip, pose.action === 'photograph', ink);
  }
  if (cfg.accessory === 'notebook') {
    drawSideNotebook(ctx, waistY, waistW, dir, sideFlip, pose.action === 'observe', ink);
  }

  // 8. TAY CHÍNH (có biểu cảm hành động interact / photograph / celebrate)
  if (isSide) {
    const raise = pose.action === 'photograph' ? -44 : pose.action === 'celebrate' ? -72 : 0;
    drawArm(
      ctx,
      sideFlip * 6,
      torsoTopY + 13,
      sideFlip * (13 - walkSin * 18),
      waistY + 16 + raise,
      outfit,
      skin,
      ink,
      isFemale,
      false
    );
  } else {
    const leftSwingY = pose.isMoving ? -walkSin * 11 : 0;
    const rightSwingY = pose.isMoving ? walkSin * 11 : 0;
    const rightRaise =
      pose.action === 'celebrate' ? -92 : pose.action === 'interact' ? -38 : pose.action === 'photograph' ? -50 : 0;
    const leftRaise = pose.action === 'photograph' ? -50 : 0;
    drawArm(ctx, -shoulderW + 3, torsoTopY + 12, -shoulderW - 5, waistY + 20 + leftSwingY + leftRaise, outfit, skin, ink, isFemale, false);
    drawArm(ctx, shoulderW - 3, torsoTopY + 12, shoulderW + 5, waistY + 20 + rightSwingY + rightRaise, outfit, skin, ink, isFemale, false);
  }

  // 9. BA LÔ NỔI PHÍA TRƯỚC (khi nhìn từ sau lưng!)
  if (isBack) {
    drawBackpackLayer(ctx, pack, dir, false, 1, torsoTopY, waistY, shoulderW, true);
  }

  // 10. CỔ, TAI & ĐẦU (đường cằm thanh thoát, có bóng đổ cổ mềm mại)
  const neckW = isFemale ? 12 : 14.5;
  ctx.fillStyle = skin.base;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-neckW / 2, torsoTopY - 14, neckW, 20, 5);
  ctx.fill();
  ctx.stroke();

  // Bóng đổ dưới cằm trên cổ
  ctx.fillStyle = skin.shade;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(0, torsoTopY - 11, neckW * 0.52, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Đôi tai nhẹ (khi nhìn trực diện hoặc nghiêng)
  ctx.fillStyle = skin.base;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  if (!isSide) {
    ctx.beginPath();
    ctx.ellipse(-headRx + 1, headY + 4, 4.2, 6.2, -0.1, 0, Math.PI * 2);
    ctx.ellipse(headRx - 1, headY + 4, 4.2, 6.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-sideFlip * 5, headY + 4, 4.5, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Khuôn mặt với đường cằm mềm mại kiểu minh họa 2D RPG
  const faceGrad = ctx.createRadialGradient(-4, headY - 8, 4, 0, headY + 2, headRy * 1.15);
  faceGrad.addColorStop(0, skin.base);
  faceGrad.addColorStop(0.82, skin.base);
  faceGrad.addColorStop(1, skin.shade);
  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.05;
  ctx.beginPath();
  ctx.moveTo(0, headY - headRy);
  ctx.bezierCurveTo(headRx * 1.04, headY - headRy, headRx * 1.06, headY - 2, headRx * 0.88, headY + headRy * 0.52);
  ctx.bezierCurveTo(headRx * 0.62, headY + headRy * 0.94, headRx * 0.22, headY + headRy * 1.02, 0, headY + headRy * 1.02);
  ctx.bezierCurveTo(-headRx * 0.22, headY + headRy * 1.02, -headRx * 0.62, headY + headRy * 0.94, -headRx * 0.88, headY + headRy * 0.52);
  ctx.bezierCurveTo(-headRx * 1.06, headY - 2, -headRx * 1.04, headY - headRy, 0, headY - headRy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 11. KHUÔN MẶT (mắt có ánh sáng tự nhiên, lông mày, sống mũi nhẹ, má hồng, miệng mỉm cười)
  if (!isBack) {
    drawFaceFeatures(ctx, headY, isFemale, dir, sideFlip, pose.blink, skin.blush, pose.action === 'celebrate');
  }

  // 12. KÍNH MẮT (khóa đúng trục mắt)
  if (!isBack && cfg.accessory === 'glasses') {
    drawGlasses(ctx, headY, isSide, sideFlip);
  }

  // 13. KIỂU TÓC (4 kiểu Nam + 4 kiểu Nữ riêng biệt, có độ phồng & ánh sáng lụa)
  drawHairLayer(ctx, cfg, hair, headY, headRx, headRy, dir, isSide, sideFlip, bodyBob, ink);

  // 14. MŨ KHÁM PHÁ (đội khít trên đỉnh đầu, theo đúng độ nhún)
  if (cfg.accessory === 'conical_hat') {
    drawExplorerHat(ctx, headY - headRy + 4, headRx, isSide, sideFlip, ink);
  }

  ctx.restore();
}

function drawPelvisConnector(
  ctx: CanvasRenderingContext2D,
  waistY: number,
  halfW: number,
  outfit: OutfitPalette,
  ink: string
): void {
  ctx.save();
  ctx.fillStyle = outfit.bottomMain;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-halfW, waistY - 10, halfW * 2, 24, 9);
  ctx.fill();
  ctx.stroke();

  // Đường nhấn cạp quần / bóng gấp hông
  ctx.fillStyle = outfit.bottomShade;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.roundRect(-halfW + 2, waistY + 2, halfW * 2 - 4, 10, 5);
  ctx.fill();
  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  liftY: number,
  waistY: number,
  outfit: OutfitPalette,
  skin: { base: string; shade: string },
  isFemale: boolean,
  isFar: boolean,
  ink: string,
  strideX = 0,
  footDir = 1
): void {
  const footPos = liftY;
  const topY = waistY - 6; // Nối sâu vào dưới gấu áo/váy, triệt tiêu hoàn toàn khe hở
  const ankleY = footPos - 12;
  const cx = x + strideX;
  const topHalfW = isFemale ? 7.8 : 9.4;
  const botHalfW = isFemale ? 5.6 : 7.0;

  ctx.save();
  if (isFar) ctx.globalAlpha = 0.92;

  // Ống quần hoặc chân thon tự nhiên có chuyển sắc khối 2D
  const baseColor = outfit.isSkirt ? skin.base : isFar ? outfit.bottomShade : outfit.bottomMain;
  const shadeColor = outfit.isSkirt ? skin.shade : outfit.bottomShade;
  const legGrad = ctx.createLinearGradient(cx - topHalfW, topY, cx + topHalfW, topY);
  legGrad.addColorStop(0, baseColor);
  legGrad.addColorStop(0.68, baseColor);
  legGrad.addColorStop(1, shadeColor);

  ctx.fillStyle = legGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - topHalfW, topY);
  ctx.lineTo(cx + topHalfW, topY);
  ctx.quadraticCurveTo(cx + topHalfW * 0.9, (topY + ankleY) * 0.5, cx + botHalfW, ankleY);
  ctx.lineTo(cx - botHalfW, ankleY);
  ctx.quadraticCurveTo(cx - topHalfW * 0.9, (topY + ankleY) * 0.5, cx - topHalfW, topY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gấu quần gập nhẹ cho quần dài
  if (!outfit.isSkirt) {
    ctx.strokeStyle = outfit.bottomShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - botHalfW + 1, ankleY - 4);
    ctx.lineTo(cx + botHalfW - 1, ankleY - 4);
    ctx.stroke();
  }

  // Tất trắng cổ thấp cho nữ mặc váy
  if (outfit.isSkirt) {
    ctx.fillStyle = '#faf4e6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - botHalfW - 0.5, footPos - 26, (botHalfW + 0.5) * 2, 16, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Giày khám phá bo mềm theo dáng bàn chân
  const shoeW = isFemale ? 16 : 19;
  const shoeShift = footDir * 1.4;
  ctx.fillStyle = outfit.shoe;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(cx - shoeW / 2 + shoeShift, footPos - 13, shoeW, 13, [6, 6, 4, 4]);
  ctx.fill();
  ctx.stroke();

  // Đế giày & mũi giày sáng nhẹ
  ctx.fillStyle = '#f2e9d6';
  ctx.beginPath();
  ctx.roundRect(cx - shoeW / 2 + 1.5 + shoeShift, footPos - 3.8, shoeW - 3, 2.8, 1.5);
  ctx.fill();
  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  outfit: OutfitPalette,
  skin: { base: string; shade: string },
  ink: string,
  isFemale: boolean,
  isFar = false
): void {
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const topR = isFemale ? 6.2 : 7.4;
  const cuffR = isFemale ? 4.8 : 5.8;

  ctx.save();
  if (isFar) ctx.globalAlpha = 0.92;

  // Tay áo thuôn tự nhiên từ vai xuống cổ tay
  const armGrad = ctx.createLinearGradient(sx, sy, ex, ey);
  armGrad.addColorStop(0, isFar ? outfit.topShade : outfit.topMain);
  armGrad.addColorStop(1, outfit.topShade);
  ctx.fillStyle = armGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.0;

  ctx.beginPath();
  ctx.moveTo(sx + nx * topR, sy + ny * topR);
  ctx.lineTo(ex + nx * cuffR, ey + ny * cuffR);
  ctx.arc(ex, ey, cuffR, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(sx - nx * topR, sy - ny * topR);
  ctx.arc(sx, sy, topR, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cổ tay áo viền tinh tế
  ctx.strokeStyle = outfit.collar;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ex - nx * (cuffR - 0.8), ey - ny * (cuffR - 0.8));
  ctx.lineTo(ex + nx * (cuffR - 0.8), ey + ny * (cuffR - 0.8));
  ctx.stroke();

  // Bàn tay mềm mại
  ctx.fillStyle = skin.base;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.ellipse(ex + (dx / len) * 4, ey + (dy / len) * 4 + 1, isFemale ? 5.2 : 6.1, isFemale ? 6.0 : 6.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTorsoAndOutfit(
  ctx: CanvasRenderingContext2D,
  outfit: OutfitPalette,
  _skin: { base: string; shade: string },
  shoulderW: number,
  waistW: number,
  hipW: number,
  torsoTopY: number,
  waistY: number,
  dir: FacingDirection,
  isSide: boolean,
  isFemale: boolean,
  ink: string,
  walkSin: number
): void {
  const topW = isSide ? shoulderW * 0.68 : shoulderW;
  const midW = isSide ? waistW * 0.72 : waistW;
  const botW = isSide ? hipW * 0.74 : hipW;

  // Váy xếp ly duyên dáng cho trang phục váy
  if (outfit.isSkirt) {
    const flare = Math.sin(walkSin) * 3;
    const skirtGrad = ctx.createLinearGradient(-botW, waistY, botW, waistY + 48);
    skirtGrad.addColorStop(0, outfit.bottomMain);
    skirtGrad.addColorStop(0.75, outfit.bottomMain);
    skirtGrad.addColorStop(1, outfit.bottomShade);
    ctx.fillStyle = skirtGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.05;
    ctx.beginPath();
    ctx.moveTo(-midW - 1, waistY - 5);
    ctx.lineTo(midW + 1, waistY - 5);
    ctx.quadraticCurveTo(botW + 4, waistY + 20, botW + 11 + flare, waistY + 46);
    ctx.quadraticCurveTo(0, waistY + 50, -botW - 11 + flare, waistY + 46);
    ctx.quadraticCurveTo(-botW - 4, waistY + 20, -midW - 1, waistY - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường xếp ly tinh tế
    ctx.strokeStyle = outfit.bottomShade;
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6.5, waistY + 2);
      ctx.lineTo(i * 10 + flare * 0.5, waistY + 45);
      ctx.stroke();
    }
  }

  // Thân áo chính phủ kín tới waistY + 10 với đổ khối hand-painted
  const torsoBottomY = outfit.isLongTunic ? waistY + 4 : waistY + 10;
  const hemW = outfit.isSkirt ? midW + 2 : Math.max(midW + 3, botW * 0.92);
  const topGrad = ctx.createLinearGradient(-topW, torsoTopY, topW, torsoBottomY);
  topGrad.addColorStop(0, outfit.topMain);
  topGrad.addColorStop(0.65, outfit.topMain);
  topGrad.addColorStop(1, outfit.topShade);

  ctx.fillStyle = topGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-topW + 3, torsoTopY + 5);
  ctx.quadraticCurveTo(0, torsoTopY - 4, topW - 3, torsoTopY + 5);
  ctx.quadraticCurveTo(topW * 0.88, (torsoTopY + waistY) * 0.52, midW + 1, waistY - 2);
  ctx.lineTo(hemW, torsoBottomY);
  ctx.quadraticCurveTo(0, torsoBottomY + 4, -hemW, torsoBottomY);
  ctx.lineTo(-midW - 1, waistY - 2);
  ctx.quadraticCurveTo(-topW * 0.88, (torsoTopY + waistY) * 0.52, -topW + 3, torsoTopY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tà áo dài cách tân rủ mềm
  if (outfit.isLongTunic) {
    const sway = walkSin * 4;
    const tunicGrad = ctx.createLinearGradient(-botW, waistY, botW, waistY + 60);
    tunicGrad.addColorStop(0, outfit.topMain);
    tunicGrad.addColorStop(0.7, outfit.topMain);
    tunicGrad.addColorStop(1, outfit.topShade);
    ctx.fillStyle = tunicGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-midW - 1, waistY - 2);
    ctx.lineTo(midW + 1, waistY - 2);
    ctx.quadraticCurveTo(botW + 3, waistY + 26, botW + 5 + sway, waistY + 58);
    ctx.quadraticCurveTo(sway * 0.5, waistY + 63, -botW - 5 + sway, waistY + 58);
    ctx.quadraticCurveTo(-botW - 3, waistY + 26, -midW - 1, waistY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường viền vàng champagne cổ áo & tà
    ctx.strokeStyle = outfit.trimGold;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-botW + 1 + sway, waistY + 53);
    ctx.quadraticCurveTo(sway * 0.5, waistY + 57, botW - 1 + sway, waistY + 53);
    ctx.stroke();

    // Dải eo nhẹ cho áo dài nữ
    if (isFemale) {
      ctx.strokeStyle = outfit.trimGold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-midW, waistY - 1);
      ctx.quadraticCurveTo(0, waistY + 2, midW, waistY - 1);
      ctx.stroke();
    }
  } else {
    // Đường thắt lưng / gấu áo gọn gàng tạo điểm chuyển tiếp tự nhiên giữa áo và quần
    ctx.strokeStyle = outfit.topShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hemW + 3, torsoBottomY - 3);
    ctx.quadraticCurveTo(0, torsoBottomY + 0.5, hemW - 3, torsoBottomY - 3);
    ctx.stroke();
  }

  // Cổ áo & chi tiết mặt trước
  if (dir === 'down') {
    ctx.fillStyle = outfit.collar;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (outfit.isLongTunic) {
      ctx.roundRect(-10, torsoTopY - 3, 20, 9.5, 4);
    } else {
      ctx.moveTo(-13, torsoTopY + 1);
      ctx.lineTo(0, torsoTopY + 17);
      ctx.lineTo(13, torsoTopY + 1);
      ctx.quadraticCurveTo(0, torsoTopY + 5, -13, torsoTopY + 1);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Đường nẹp khuy tinh tế
    ctx.strokeStyle = outfit.topShade;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, torsoTopY + 18);
    ctx.lineTo(0, torsoBottomY - 4);
    ctx.stroke();

    // Khuy áo ánh vàng nhẹ
    ctx.fillStyle = outfit.trimGold;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(0, torsoTopY + 25 + k * 15, isFemale ? 1.8 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Túi ngực nhỏ cho phong cách học sinh thám hiểm (khi không mặc áo dài)
    if (!outfit.isLongTunic) {
      ctx.strokeStyle = outfit.topShade;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.roundRect(7, torsoTopY + 25, 11, 11, 2.5);
      ctx.stroke();
    }
  }
}

function drawBackpackLayer(
  ctx: CanvasRenderingContext2D,
  pack: { main: string; flap: string; strap: string },
  _dir: FacingDirection,
  isSide: boolean,
  sideFlip: number,
  torsoTopY: number,
  waistY: number,
  shoulderW: number,
  isBackView: boolean
): void {
  const ink = '#3b2b23';
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.0;

  if (isBackView) {
    const pw = shoulderW * 1.46;
    const ph = waistY - torsoTopY + 8;
    ctx.fillStyle = pack.main;
    ctx.beginPath();
    ctx.roundRect(-pw / 2, torsoTopY + 6, pw, ph, 13);
    ctx.fill();
    ctx.stroke();

    // Nắp ba lô & khóa đồng
    ctx.fillStyle = pack.flap;
    ctx.beginPath();
    ctx.roundRect(-pw / 2 + 2, torsoTopY + 6, pw - 4, ph * 0.42, 11);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pack.strap;
    ctx.fillRect(-pw * 0.24, torsoTopY + 14, 6.5, ph * 0.56);
    ctx.fillRect(pw * 0.24 - 6.5, torsoTopY + 14, 6.5, ph * 0.56);
  } else if (isSide) {
    const bx = -sideFlip * 22;
    ctx.fillStyle = pack.main;
    ctx.beginPath();
    ctx.roundRect(bx - 11, torsoTopY + 10, 22, waistY - torsoTopY + 2, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pack.flap;
    ctx.beginPath();
    ctx.roundRect(bx - 10, torsoTopY + 10, 20, 22, 8);
    ctx.fill();
    ctx.stroke();
  } else {
    // Nhìn từ mặt trước: chỉ thấy mép ba lô nhô nhẹ sau hai vai
    ctx.fillStyle = pack.main;
    ctx.beginPath();
    ctx.roundRect(-shoulderW - 3, torsoTopY + 14, 11, 44, 6);
    ctx.roundRect(shoulderW - 8, torsoTopY + 14, 11, 44, 6);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFaceFeatures(
  ctx: CanvasRenderingContext2D,
  headY: number,
  isFemale: boolean,
  _dir: FacingDirection,
  sideFlip: number,
  blink: boolean,
  blushColor: string,
  happy: boolean
): void {
  const isSide = _dir === 'left' || _dir === 'right';
  const eyeY = headY + 2.5;

  if (isSide) {
    const ex = sideFlip * 11;
    // Má hồng mềm mại
    ctx.fillStyle = blushColor;
    ctx.beginPath();
    ctx.ellipse(ex - sideFlip * 3, eyeY + 9.5, 5.5, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mắt
    if (blink) {
      ctx.strokeStyle = '#33241d';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ex - 4, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 1.5, ex + 4, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, isFemale ? 4.2 : 3.8, isFemale ? 5.1 : 4.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2d211c';
      ctx.beginPath();
      ctx.ellipse(ex + sideFlip * 0.6, eyeY + 0.3, isFemale ? 3.0 : 2.8, isFemale ? 4.3 : 3.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + sideFlip * 1.4, eyeY - 1.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Miệng mỉm cười
    ctx.strokeStyle = '#99554d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ex + sideFlip * 2, eyeY + 13.5, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    return;
  }

  // Mặt trước — má hồng mềm
  ctx.fillStyle = blushColor;
  ctx.beginPath();
  ctx.ellipse(-13.5, eyeY + 9.5, 5.8, 3.0, 0, 0, Math.PI * 2);
  ctx.ellipse(13.5, eyeY + 9.5, 5.8, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chân mày thanh thoát
  ctx.strokeStyle = '#3d2c24';
  ctx.lineWidth = isFemale ? 1.55 : 2.0;
  ctx.beginPath();
  ctx.moveTo(-15.5, eyeY - 8.5);
  ctx.quadraticCurveTo(-10.5, eyeY - 10.8, -5.5, eyeY - 8.8);
  ctx.moveTo(5.5, eyeY - 8.8);
  ctx.quadraticCurveTo(10.5, eyeY - 10.8, 15.5, eyeY - 8.5);
  ctx.stroke();

  // Đôi mắt biểu cảm có lòng trắng, tròng nâu trầm & điểm bắt sáng
  for (const ex of [-10.5, 10.5]) {
    if (blink) {
      ctx.strokeStyle = '#33241d';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ex - 4.4, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 2.2, ex + 4.4, eyeY);
      ctx.stroke();
    } else {
      // Lòng trắng nhẹ
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, isFemale ? 4.4 : 4.0, isFemale ? 5.2 : 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tròng mắt nâu ấm
      const irisGrad = ctx.createLinearGradient(ex, eyeY - 4.5, ex, eyeY + 4.5);
      irisGrad.addColorStop(0, '#1f1714');
      irisGrad.addColorStop(0.65, '#3b2820');
      irisGrad.addColorStop(1, '#684737');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 0.3, isFemale ? 3.2 : 3.0, isFemale ? 4.4 : 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đường mí trên mềm mại
      ctx.strokeStyle = '#2c1f1a';
      ctx.lineWidth = isFemale ? 2.1 : 1.7;
      ctx.beginPath();
      ctx.moveTo(ex - 4.8, eyeY - 1.5);
      ctx.quadraticCurveTo(ex, eyeY - 5.6, ex + 4.8, eyeY - 1.5);
      ctx.stroke();

      // Ánh sáng lấp lánh trên mắt
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 1.3, eyeY - 1.6, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 1.2, eyeY + 1.6, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sống mũi tinh tế
  ctx.strokeStyle = 'rgba(138, 86, 66, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, eyeY + 4);
  ctx.lineTo(-0.8, eyeY + 6.8);
  ctx.stroke();

  // Nụ cười thân thiện
  ctx.strokeStyle = '#99534b';
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  if (happy) {
    ctx.fillStyle = '#df827a';
    ctx.arc(0, eyeY + 12.5, 5.6, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.arc(0, eyeY + 11.2, 5.4, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}

function drawFemaleBackHair(
  ctx: CanvasRenderingContext2D,
  style: AvatarConfiguration['hairStyle'],
  hair: { base: string; highlight: string; deep: string },
  headY: number,
  headRx: number,
  bodyBob: number,
  dir: FacingDirection,
  sideFlip: number
): void {
  const ink = '#33241d';
  const backGrad = ctx.createLinearGradient(0, headY - 8, 0, headY + 86);
  backGrad.addColorStop(0, hair.base);
  backGrad.addColorStop(1, hair.deep);
  ctx.fillStyle = backGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.0;
  const sway = Math.sin(bodyBob * 0.4) * 2.5;

  if (style === 'long_straight') {
    ctx.beginPath();
    ctx.moveTo(-headRx - 3, headY - 4);
    ctx.quadraticCurveTo(-headRx - 10, headY + 44, -headRx - 1 + sway, headY + 84);
    ctx.quadraticCurveTo(sway * 0.5, headY + 90, headRx + 1 + sway, headY + 84);
    ctx.quadraticCurveTo(headRx + 10, headY + 44, headRx + 3, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'ponytail_silk') {
    const px = dir === 'down' ? 16 : -sideFlip * 24;
    ctx.beginPath();
    ctx.moveTo(px, headY - 12);
    ctx.quadraticCurveTo(px + 22 * sideFlip, headY + 20, px + 7 * sideFlip + sway, headY + 64);
    ctx.quadraticCurveTo(px - 7 * sideFlip, headY + 32, px - 4 * sideFlip, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Dải ruy-băng vàng champagne
    ctx.fillStyle = '#e4c18c';
    ctx.beginPath();
    ctx.arc(px, headY - 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'twin_braids') {
    for (const bx of dir === 'down' ? [-headRx + 2, headRx - 2] : [-sideFlip * 15]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(bx + sway * (i * 0.15), headY + 25 + i * 13.5, 7 - i * 0.45, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#e4c18c';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.6, headY + 74, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = backGrad;
    }
  } else if (style === 'bob_lotus') {
    ctx.beginPath();
    ctx.ellipse(0, headY + 12, headRx + 7, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHairLayer(
  ctx: CanvasRenderingContext2D,
  cfg: AvatarConfiguration,
  hair: { base: string; highlight: string; deep: string },
  headY: number,
  headRx: number,
  headRy: number,
  dir: FacingDirection,
  isSide: boolean,
  sideFlip: number,
  bodyBob: number,
  ink: string
): void {
  const hairGrad = ctx.createLinearGradient(0, headY - headRy - 8, 0, headY + 20);
  hairGrad.addColorStop(0, hair.base);
  hairGrad.addColorStop(1, hair.deep);
  ctx.fillStyle = hairGrad;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.05;
  const sway = Math.sin(bodyBob * 0.35) * 2;

  if (dir === 'up') {
    // Nhìn từ phía sau — phủ toàn bộ mái sau theo kiểu tóc
    ctx.beginPath();
    ctx.ellipse(0, headY - 3, headRx + 4, headRy + 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (cfg.gender === 'female') {
      drawFemaleBackHair(ctx, cfg.hairStyle, hair, headY, headRx, bodyBob, 'down', 1);
    }
    // Ánh sáng tóc vẽ tay mềm mại
    ctx.strokeStyle = hair.highlight;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, headY - 12, headRx * 0.66, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    return;
  }

  // Mũ tóc đỉnh đầu có độ phồng tự nhiên & lọn mái mềm
  ctx.beginPath();
  ctx.arc(0, headY - 7, headRx + 3.5, Math.PI * 0.94, Math.PI * 2.06);
  if (cfg.hairStyle === 'spiky_breeze') {
    ctx.lineTo(headRx + 4, headY - 8);
    ctx.lineTo(13, headY - 21);
    ctx.lineTo(4, headY - 8);
    ctx.lineTo(-9, headY - 23);
    ctx.lineTo(-headRx - 4, headY - 5);
  } else if (cfg.hairStyle === 'side_part' || cfg.hairStyle === 'scholar_part') {
    ctx.quadraticCurveTo(10, headY - 6, 3, headY - 15);
    ctx.quadraticCurveTo(-11, headY - 3, -headRx - 3, headY + 3);
  } else {
    // Mái lưa thưa mềm mại
    ctx.quadraticCurveTo(14, headY - 7, 7, headY - 13);
    ctx.quadraticCurveTo(0, headY - 4, -7, headY - 13);
    ctx.quadraticCurveTo(-15, headY - 7, -headRx - 3, headY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tóc mái thả ôm hai bên má cho nữ
  if (cfg.gender === 'female' && !isSide) {
    ctx.beginPath();
    ctx.moveTo(-headRx - 2.5, headY - 5);
    ctx.quadraticCurveTo(-headRx - 5, headY + 14, -headRx + 4 + sway * 0.3, headY + 25);
    ctx.quadraticCurveTo(-headRx + 6, headY + 10, -headRx + 5, headY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(headRx + 2.5, headY - 5);
    ctx.quadraticCurveTo(headRx + 5, headY + 14, headRx - 4 + sway * 0.3, headY + 25);
    ctx.quadraticCurveTo(headRx - 6, headY + 10, headRx - 5, headY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isSide) {
    ctx.beginPath();
    ctx.ellipse(-sideFlip * 11, headY - 5, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Vệt sáng lụa trên tóc
  ctx.strokeStyle = hair.highlight;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, headY - 15, headRx * 0.62, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();
}

function drawGlasses(ctx: CanvasRenderingContext2D, headY: number, isSide: boolean, sideFlip: number): void {
  ctx.save();
  ctx.strokeStyle = '#755635';
  ctx.fillStyle = 'rgba(220, 242, 246, 0.25)';
  ctx.lineWidth = 2.2;
  const ey = headY + 2;

  if (isSide) {
    const ex = sideFlip * 12;
    ctx.beginPath();
    ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex - sideFlip * 7.5, ey);
    ctx.lineTo(ex - sideFlip * 22, ey - 2);
    ctx.stroke();
  } else {
    for (const ex of [-11, 11]) {
      ctx.beginPath();
      ctx.arc(ex, ey, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-2.8, ey);
    ctx.lineTo(2.8, ey);
    ctx.stroke();
  }
  ctx.restore();
}

function drawExplorerHat(
  ctx: CanvasRenderingContext2D,
  topY: number,
  headRx: number,
  isSide: boolean,
  sideFlip: number,
  ink: string
): void {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  // Vành mũ
  ctx.fillStyle = '#c8aa74';
  ctx.beginPath();
  ctx.ellipse(isSide ? sideFlip * 3 : 0, topY + 6, headRx + 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Chóp mũ
  ctx.fillStyle = '#d9be8b';
  ctx.beginPath();
  ctx.arc(0, topY + 5, headRx * 0.85, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Dải băng xanh ngọc Huế quanh mũ
  ctx.fillStyle = '#315b4d';
  ctx.fillRect(-headRx * 0.82, topY - 1, headRx * 1.64, 6);
  ctx.restore();
}

function drawChestCamera(
  ctx: CanvasRenderingContext2D,
  torsoTopY: number,
  isSide: boolean,
  sideFlip: number,
  isPhotographing: boolean,
  ink: string
): void {
  const cy = isPhotographing ? torsoTopY - 22 : torsoTopY + 36;
  const cx = isSide ? sideFlip * 14 : 0;
  ctx.save();
  ctx.strokeStyle = '#3c2d25';
  ctx.lineWidth = 2;
  if (!isPhotographing) {
    ctx.beginPath();
    ctx.moveTo(cx - 10, torsoTopY + 4);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 10, torsoTopY + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#383432';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - 13, cy - 8, 26, 17, 4);
  ctx.fill();
  ctx.stroke();
  // Ống kính
  ctx.fillStyle = '#c8aa74';
  ctx.beginPath();
  ctx.arc(cx, cy + 1, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4f8ea3';
  ctx.beginPath();
  ctx.arc(cx, cy + 1, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSideNotebook(
  ctx: CanvasRenderingContext2D,
  waistY: number,
  waistW: number,
  dir: FacingDirection,
  sideFlip: number,
  isObserving: boolean,
  ink: string
): void {
  const nx = dir === 'left' || dir === 'right' ? sideFlip * 16 : waistW + 5;
  const ny = isObserving ? waistY - 28 : waistY + 4;
  ctx.save();
  ctx.fillStyle = '#d9b166';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(nx - 9, ny - 11, 18, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff5e0';
  ctx.fillRect(nx - 5, ny - 7, 10, 14);
  ctx.restore();
}

export interface CustomCharacterSheetKeys {
  idleSheetKey: string;
  walkSheetKey: string;
  animPrefix: string;
  portraitDataUrl: string;
}

const DIRECTIONS: FacingDirection[] = ['down', 'up', 'left', 'right'];

/**
 * Tạo bộ spritesheet đầy đủ (Idle + Walk/Run 8 khung + 4 hành động Interact/Observe/Photograph/Celebrate)
 * cho đúng cấu hình ngoại hình người chơi và đăng ký trực tiếp vào Phaser Texture & Animation Manager.
 */
export function ensureCustomCharacterSprites(
  scene: Phaser.Scene,
  cfg: AvatarConfiguration
): CustomCharacterSheetKeys {
  const hash = avatarConfigHash(cfg);
  const idleSheetKey = `custom_idle_${hash}`;
  const walkSheetKey = `custom_walk8_${hash}`;
  const animPrefix = `custom_${hash}`;

  // 1. Tạo sheet Idle + Actions (4 cột x 9 hàng, kích thước mỗi khung 192x360 khớp tuyệt đối PlayerController)
  if (!scene.textures.exists(idleSheetKey)) {
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_W * 4;
    canvas.height = FRAME_H * 9;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Hàng 0..3: Idle 4 hướng (4 khung thở & chớp mắt tự nhiên)
      DIRECTIONS.forEach((dir, row) => {
        for (let col = 0; col < 4; col++) {
          const cx = col * FRAME_W + FRAME_W / 2;
          const footY = row * FRAME_H + 344;
          drawHandPaintedCharacter(ctx, cfg, cx, footY, 1.0, {
            direction: dir,
            stridePhase: 0,
            isMoving: false,
            breathPhase: (col / 4) * Math.PI * 2,
            blink: col === 3,
          });
        }
      });

      // Hàng 8 (frames 32..35): interact, observe, photograph, celebrate
      const actions: OneShotActionState[] = ['interact', 'observe', 'photograph', 'celebrate'];
      actions.forEach((act, col) => {
        const cx = col * FRAME_W + FRAME_W / 2;
        const footY = 8 * FRAME_H + 344;
        drawHandPaintedCharacter(ctx, cfg, cx, footY, 1.0, {
          direction: 'down',
          stridePhase: 0,
          isMoving: false,
          breathPhase: 0.6,
          blink: false,
          action: act,
        });
      });
    }

    const tex = scene.textures.addCanvas(idleSheetKey, canvas);
    if (tex) {
      let frameIdx = 0;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 4; c++) {
          tex.add(frameIdx, 0, c * FRAME_W, r * FRAME_H, FRAME_W, FRAME_H);
          frameIdx++;
        }
      }
    }
  }

  // 2. Tạo sheet Walk/Run 8 khung x 4 hướng (8 cột x 4 hàng)
  if (!scene.textures.exists(walkSheetKey)) {
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_W * 8;
    canvas.height = FRAME_H * 4;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      DIRECTIONS.forEach((dir, row) => {
        for (let col = 0; col < 8; col++) {
          const cx = col * FRAME_W + FRAME_W / 2;
          const footY = row * FRAME_H + 344;
          drawHandPaintedCharacter(ctx, cfg, cx, footY, 1.0, {
            direction: dir,
            stridePhase: (col / 8) * Math.PI * 2,
            isMoving: true,
            breathPhase: (col / 8) * Math.PI * 2,
            blink: false,
          });
        }
      });
    }

    const tex = scene.textures.addCanvas(walkSheetKey, canvas);
    if (tex) {
      let frameIdx = 0;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          tex.add(frameIdx, 0, c * FRAME_W, r * FRAME_H, FRAME_W, FRAME_H);
          frameIdx++;
        }
      }
    }
  }

  // 3. Đăng ký Animation Phaser cho prefix này
  const anims = scene.anims;
  DIRECTIONS.forEach((dir, idx) => {
    const idleKey = getCustomAnimKey(animPrefix, 'idle', dir);
    if (!anims.exists(idleKey)) {
      const start = idx * 4;
      anims.create({
        key: idleKey,
        frames: anims.generateFrameNumbers(idleSheetKey, { start, end: start + 3 }),
        frameRate: 4.5,
        repeat: -1,
      });
    }

    const walkKey = getCustomAnimKey(animPrefix, 'walk', dir);
    if (!anims.exists(walkKey)) {
      const start = idx * 8;
      anims.create({
        key: walkKey,
        frames: anims.generateFrameNumbers(walkSheetKey, { start, end: start + 7 }),
        frameRate: 12,
        repeat: -1,
      });
    }

    const runKey = getCustomAnimKey(animPrefix, 'run', dir);
    if (!anims.exists(runKey)) {
      const start = idx * 8;
      anims.create({
        key: runKey,
        frames: anims.generateFrameNumbers(walkSheetKey, { start, end: start + 7 }),
        frameRate: 17,
        repeat: -1,
      });
    }
  });

  const oneShots: Array<{ state: OneShotActionState; frames: number[]; frameRate: number }> = [
    { state: 'interact', frames: [0, 32, 32, 0], frameRate: 9 },
    { state: 'observe', frames: [0, 33, 33, 33, 0], frameRate: 7 },
    { state: 'photograph', frames: [0, 34, 34, 34, 0], frameRate: 9 },
    { state: 'celebrate', frames: [0, 35, 0, 35, 0], frameRate: 10 },
  ];
  for (const def of oneShots) {
    const key = getCustomAnimKey(animPrefix, def.state, 'down');
    if (!anims.exists(key)) {
      anims.create({
        key,
        frames: def.frames.map((frame) => ({ key: idleSheetKey, frame })),
        frameRate: def.frameRate,
        repeat: 0,
      });
    }
  }

  return {
    idleSheetKey,
    walkSheetKey,
    animPrefix,
    portraitDataUrl: renderCharacterPortraitDataUrl(cfg),
  };
}

export function getCustomAnimKey(
  animPrefix: string,
  state: CharacterAnimState,
  direction: FacingDirection
): string {
  if (state === 'idle' || state === 'walk' || state === 'run') {
    return `${animPrefix}_${state}_${direction}`;
  }
  return `${animPrefix}_${state}`;
}

/**
 * Kết xuất ảnh chân dung 2D sắc nét (dùng trong Hồ sơ, Hội thoại và Bảng Quản trị).
 */
export function renderCharacterPortraitDataUrl(cfg: AvatarConfiguration): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 140;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createRadialGradient(70, 56, 10, 70, 70, 82);
  grad.addColorStop(0, '#fff7e5');
  grad.addColorStop(1, '#e8d7b7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 140, 140);

  drawHandPaintedCharacter(ctx, cfg, 70, 294, 0.96, {
    direction: 'down',
    stridePhase: 0,
    isMoving: false,
    breathPhase: 0,
    blink: false,
  });

  return canvas.toDataURL('image/png');
}
