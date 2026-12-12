import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/phase09_screenshots');

async function clickCanvas(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + (gx / 1920) * box!.width;
  const y = box!.y + (gy / 1080) * box!.height;
  await page.mouse.click(x, y);
}

async function enterChapter01(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(250);

  // Bắt đầu hành trình mới -> Chọn nhân vật -> Vào Hoàng thành Huế (Chương 01)
  await clickCanvas(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(250);

  await clickCanvas(page, 1120, 940);
  await page.waitForFunction(
    () => {
      const s = (window as unknown as { __HUE_GAME_STATE__?: { currentMapId?: string } }).__HUE_GAME_STATE__;
      return s?.currentMapId === 'ch01_imperial_courtyard';
    },
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(500);
}

test('Kiểm thử Giai đoạn 09: Bản đồ Thế giới Huế, Lazy Loading Chương 02 (Lăng Minh Mạng), Khám phá, NPC, Nhiệm vụ & Mini-game Trục Thần Đạo', async ({ page }) => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // 1. Vào Chương 01 (bảo toàn nguyên vẹn Vertical Slice)
  await enterChapter01(page);

  // 2. Mở Bản đồ Thế giới Di sản Huế
  await page.evaluate(() => {
    (window as unknown as { __OPEN_WORLD_MAP__?: () => void }).__OPEN_WORLD_MAP__?.();
  });
  await page.waitForFunction(
    () => (window as unknown as { __HUE_WORLDMAP_STATE__?: { active?: boolean } }).__HUE_WORLDMAP_STATE__?.active === true,
    null,
    { timeout: 8000 }
  );
  await page.waitForTimeout(600);

  // Chọn ghim Chương 02: Lăng Minh Mạng (425, 795)
  await clickCanvas(page, 425, 795);
  await page.waitForTimeout(450);

  const wmState = await page.evaluate(
    () => (window as unknown as { __HUE_WORLDMAP_STATE__?: { selectedChapterId?: string; totalChapters?: number; playableChapters?: string[] } }).__HUE_WORLDMAP_STATE__
  );
  expect(wmState?.totalChapters).toBe(10);
  expect(wmState?.selectedChapterId).toBe('ch02_lang_minh_mang');
  expect(wmState?.playableChapters).toContain('ch01_hoang_thanh');
  expect(wmState?.playableChapters).toContain('ch02_lang_minh_mang');

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_world_map_hue.png') });

  // 3. Nhấn "Khởi hành tới di tích →" (1655, 940) -> Chuyển cảnh Lazy Loading sang Chương 02
  await clickCanvas(page, 1655, 940);

  await page.waitForFunction(
    () => {
      const s = (window as unknown as { __HUE_GAME_STATE__?: { currentChapterId?: string; currentMapId?: string } }).__HUE_GAME_STATE__;
      return s?.currentChapterId === 'ch02_lang_minh_mang' && s?.currentMapId === 'ch02_minhmang_tomb';
    },
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(800);

  // Chụp cảnh đến Sân Bái Đình – Lăng Minh Mạng
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_ch02_baidinh_arrival.png') });

  // 4. Đang đứng ngay cạnh Thầy Lâm Hải tại Sân Bái Đình -> Nhấn [E] trò chuyện và nhận Nhiệm vụ 1 Chương 02
  await page.keyboard.press('KeyE', { delay: 120 });
  await page.waitForTimeout(550);

  const dlgState = await page.evaluate(
    () => (window as unknown as { __HUE_GAME_STATE__?: { isDialogueOpen?: boolean; npcCount?: number } }).__HUE_GAME_STATE__
  );
  expect(dlgState?.npcCount).toBe(3);
  expect(dlgState?.isDialogueOpen).toBe(true);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_ch02_npc_dialogue.png') });

  // Bấm E chuyển sang trang 2 hộp thoại -> bấm phím 1 nhận Nhiệm vụ Trục Thần Đạo -> đóng hộp thoại
  await page.keyboard.press('KeyE', { delay: 120 });
  await page.waitForTimeout(350);
  await page.keyboard.press('Digit1', { delay: 120 });
  await page.waitForTimeout(350);
  await page.keyboard.press('Digit1', { delay: 120 });
  await page.waitForTimeout(400);

  const q1Status = await page.evaluate(
    () => (window as unknown as { __HUE_GAME_STATE__?: { questStatuses?: Record<string, string> } }).__HUE_GAME_STATE__?.questStatuses?.['q_ch02_01_than_dao']
  );
  expect(q1Status).toBe('active');

  // 5. Khám phá dọc Trục Thần Đạo (né sang phải chút để đi vòng qua Bi Đình & Điện Sùng Ân) lên khu vực Minh Lâu – Hồ Trừng Minh
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(480);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3500);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyA');
  await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(450);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_ch02_minhlau_lake.png') });

  // 6. Khởi chạy Mini-game chuyên biệt Chương 02: Kiến tạo Trục Thần Đạo Hiếu Lăng
  await page.evaluate(() => {
    (window as unknown as { __LAUNCH_MINIGAME__?: (id: string) => void }).__LAUNCH_MINIGAME__?.('mg_axial_symmetry');
  });
  await page.waitForTimeout(600);

  // Đặt đúng trình tự 5 lớp: Bái Đình (idx 1 -> y=432), Bi Đình (idx 3 -> y=636), Sùng Ân (idx 4 -> y=738), Minh Lâu (idx 0 -> y=330), Bửu Thành (idx 2 -> y=534)
  for (const cy of [432, 636, 738, 330, 534]) {
    await clickCanvas(page, 1535, cy);
    await page.waitForTimeout(320);
  }
  await page.waitForTimeout(500);

  const mgState = await page.evaluate(
    () => (window as unknown as { __HUE_MINIGAME_STATE__?: { completed?: boolean; miniGameId?: string } }).__HUE_MINIGAME_STATE__
  );
  expect(mgState?.miniGameId).toBe('mg_axial_symmetry');
  expect(mgState?.completed).toBe(true);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_ch02_mg_axial_symmetry.png') });

  // Nhấn "Lưu & Quay lại khám phá ✓"
  await clickCanvas(page, 1675, 970);
  await page.waitForTimeout(600);

  const finalState = await page.evaluate(
    () => (window as unknown as { __HUE_GAME_STATE__?: { currentChapterId?: string; completedMiniGames?: string[] } }).__HUE_GAME_STATE__
  );
  expect(finalState?.currentChapterId).toBe('ch02_lang_minh_mang');
  expect(finalState?.completedMiniGames).toContain('mg_axial_symmetry');
  expect(errors).toEqual([]);
});
