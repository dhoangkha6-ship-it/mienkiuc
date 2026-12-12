import Phaser from 'phaser';
import type { AmbientNpcScheduleDef } from '../world/ImperialPalaceData';

/**
 * NpcSpriteFactory — Tạo sprite sheet 4 khung bước đi phong cách painterly thanh mảnh cho 12 NPC tham quan di sản.
 * Tỷ lệ đầu–thân–chân hài hòa cùng nhân vật chính & các NPC nhiệm vụ (chiều cao ~118px, nét mực ấm nhẹ, đổ bóng vải mềm).
 */
export function ensureAmbientNpcTexture(scene: Phaser.Scene, def: AmbientNpcScheduleDef): string {
  const key = `npc_dyn_${def.id}`;
  if (scene.textures.exists(key)) return key;

  const frameW = 76;
  const frameH = 128;
  const frames = 4; // 0: idle, 1: step left, 2: neutral, 3: step right
  const canvasTex = scene.textures.createCanvas(key, frameW * frames, frameH)!;
  const ctx = canvasTex.getContext();
  const pal = def.outfitPalette;
  const ink = 'rgba(56, 42, 32, 0.72)';

  for (let f = 0; f < frames; f++) {
    const ox = f * frameW + frameW / 2;
    const stride = f === 1 ? 6 : f === 3 ? -6 : 0;
    const bob = f === 1 || f === 3 ? -2 : 0;

    ctx.save();
    ctx.translate(ox, 120 + bob);

    // 1. Hai chân thanh mảnh & giày chuyển động tự nhiên theo bước đi
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.25;
    ctx.fillStyle = pal.bottom;

    ctx.beginPath();
    ctx.roundRect(-8.5, -42 + stride * 0.45, 7, 35, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(1.5, -42 - stride * 0.45, 7, 35, 3);
    ctx.fill();
    ctx.stroke();

    // Giày
    ctx.fillStyle = '#332924';
    ctx.beginPath();
    ctx.ellipse(-5, -5.5 + stride * 0.45, 5.2, 2.7, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -5.5 - stride * 0.45, 5.2, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Ba lô phía sau (nếu có)
    if (pal.accessory === 'backpack') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.roundRect(-13.5, -76, 27, 25, 6);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Thân áo (phân biệt tà áo dài Huế thướt tha với áo sơ mi / áo khoác điền dã)
    const isAoDai = def.archetype === 'heritage_guide' || def.archetype === 'museum_staff';
    const torsoH = isAoDai ? 62 : 38;
    const torsoGrad = ctx.createLinearGradient(-12, -80, 12, -80 + torsoH);
    torsoGrad.addColorStop(0, pal.top);
    torsoGrad.addColorStop(1, pal.top);
    ctx.fillStyle = torsoGrad;

    ctx.beginPath();
    if (isAoDai) {
      // Dáng tà áo dài Huế loe nhẹ duyên dáng
      ctx.moveTo(-10, -80);
      ctx.lineTo(10, -80);
      ctx.lineTo(14.5, -18);
      ctx.lineTo(-14.5, -18);
      ctx.closePath();
    } else {
      ctx.roundRect(-11.5, -80, 23, torsoH, 6);
    }
    ctx.fill();
    ctx.stroke();

    // Đổ bóng nếp vải nhẹ ở cạnh áo
    ctx.fillStyle = 'rgba(28, 22, 18, 0.12)';
    ctx.fillRect(4, -78, 6, torsoH - 4);

    // Đường cổ áo / điểm nhấn trang phục
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-2.5, -78, 5, isAoDai ? 34 : 18);

    // 4. Hai cánh tay đung đưa mềm mại ngược pha bước chân
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.roundRect(-16.5, -77 - stride * 0.35, 5.5, 29, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(11, -77 + stride * 0.35, 5.5, 29, 3);
    ctx.fill();
    ctx.stroke();

    // Bàn tay
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(-13.8, -47 - stride * 0.35, 2.8, 0, Math.PI * 2);
    ctx.arc(13.8, -47 + stride * 0.35, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // 5. Phụ kiện đặc trưng nghề nghiệp
    if (pal.accessory === 'camera') {
      ctx.fillStyle = '#2b2e33';
      ctx.beginPath();
      ctx.roundRect(-6.5, -62, 13, 9, 2.5);
      ctx.fill();
      ctx.fillStyle = '#a4cadb';
      ctx.beginPath();
      ctx.arc(0, -57.5, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.accessory === 'clipboard') {
      ctx.fillStyle = '#dfd0b4';
      ctx.fillRect(10.5, -58 + stride * 0.25, 10, 13);
      ctx.strokeRect(10.5, -58 + stride * 0.25, 10, 13);
    } else if (pal.accessory === 'flag') {
      ctx.strokeStyle = '#d8c8a8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(15, -48);
      ctx.lineTo(18, -98);
      ctx.stroke();
      ctx.fillStyle = '#d89f32';
      ctx.beginPath();
      ctx.moveTo(18, -98);
      ctx.lineTo(32, -91);
      ctx.lineTo(18, -84);
      ctx.closePath();
      ctx.fill();
    }

    // 6. Cổ, đầu & khuôn mặt tỷ lệ thanh thoát
    ctx.fillStyle = pal.skin;
    ctx.fillRect(-3, -84, 6, 5);

    ctx.beginPath();
    ctx.ellipse(0, -93, 9.2, 10.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Tóc mềm tự nhiên
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -95.5, 9.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();

    // Đôi mắt nhẹ
    ctx.fillStyle = '#2d231d';
    ctx.beginPath();
    ctx.arc(-3.2, -92.5, 1.15, 0, Math.PI * 2);
    ctx.arc(3.2, -92.5, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 7. Nón lá Huế / Mũ bảo vệ
    if (pal.hat === 'non_la') {
      ctx.fillStyle = '#ead6a8';
      ctx.strokeStyle = '#8b7042';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-18, -98);
      ctx.lineTo(0, -114);
      ctx.lineTo(18, -98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pal.hat === 'cap') {
      ctx.fillStyle = '#213f59';
      ctx.beginPath();
      ctx.roundRect(-10.5, -105, 21, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#e4c18c';
      ctx.fillRect(-9.5, -99, 19, 2);
    }

    ctx.restore();
  }

  canvasTex.refresh();

  const tex = scene.textures.get(key);
  for (let i = 0; i < frames; i++) {
    tex.add(i, 0, i * frameW, 0, frameW, frameH);
  }

  return key;
}
