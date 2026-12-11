import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase03_screenshots');

test.beforeAll(() => {
  fs.mkdirSync(screenshotDir, { recursive: true });
});

// Helper chuyển tọa độ game 1920x1080 sang tọa độ thực trên canvas đang co giãn 16:9
async function clickGameCoord(page: import('@playwright/test').Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const px = box!.x + (gx / 1920) * box!.width;
  const py = box!.y + (gy / 1080) * box!.height;
  await page.mouse.click(px, py);
}

test('Smoke test Giai đoạn 03: Khởi động, Menu, Chọn nhân vật, Khám phá, Bàn phím, Tương tác, Tạm dừng & Cài đặt', async ({
  page,
}) => {
  const criticalErrors: string[] = [];
  page.on('pageerror', (err) => criticalErrors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      criticalErrors.push(`console.error: ${msg.text()}`);
    }
  });

  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 15_000 });

  // Chờ LoadingScene tải xong sang MainMenuScene
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(500);

  // 1. Chụp ảnh Màn hình Chính
  await page.screenshot({ path: path.join(screenshotDir, '01_main_menu.png') });

  // 2. Nhấn "Bắt đầu hành trình mới" (tọa độ 290, 380)
  await clickGameCoord(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(450);

  // Chọn Thảo Nguyên (thẻ bên phải) và chụp ảnh màn hình Chọn nhân vật
  await clickGameCoord(page, 1290, 480);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(screenshotDir, '02_character_select.png') });

  // 3. Nhấn "Vào Hoàng thành Huế" (1120, 940)
  await clickGameCoord(page, 1120, 940);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(600);

  // Lấy vị trí ban đầu của nhân vật
  const startPos = await page.evaluate(() => {
    const st = (window as unknown as { __HUE_GAME_STATE__?: { player: { x: number; y: number } } }).__HUE_GAME_STATE__;
    return st?.player ?? null;
  });
  expect(startPos).not.toBeNull();

  // 4. Kiểm thử điều khiển bàn phím: Giữ W + Shift để đi lên tới vùng quan sát Ngọ Môn
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const st = (window as unknown as { __HUE_GAME_STATE__?: { player?: { y: number } } }).__HUE_GAME_STATE__;
    return Boolean(st?.player && st.player.y <= 1395);
  }, { timeout: 12_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(250);

  const movedPos = await page.evaluate(() => {
    const st = (window as unknown as { __HUE_GAME_STATE__?: { player: { x: number; y: number } } }).__HUE_GAME_STATE__;
    return st?.player ?? null;
  });
  expect(movedPos).not.toBeNull();
  expect(movedPos!.y).toBeLessThan(startPos!.y - 150);

  await page.screenshot({ path: path.join(screenshotDir, '03_exploration_scene.png') });

  // 5. Nhấn E (giữ 150ms đảm bảo frame Phaser bắt sự kiện) để tương tác với Hotspot Ngọ Môn
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(160);
  await page.keyboard.up('KeyE');
  await page.waitForTimeout(300);
  const dialogueOpened = await page.evaluate(() => {
    const st = (window as unknown as { __HUE_GAME_STATE__?: { isDialogueOpen: boolean } }).__HUE_GAME_STATE__;
    return Boolean(st?.isDialogueOpen);
  });
  expect(dialogueOpened).toBe(true);
  await page.screenshot({ path: path.join(screenshotDir, '04_interaction_dialogue.png') });

  // Đóng hộp thoại (nhấn Esc) và mở Menu Tạm dừng (nhấn Esc lần 2)
  await page.keyboard.down('Escape');
  await page.waitForTimeout(160);
  await page.keyboard.up('Escape');
  await page.waitForTimeout(250);
  await page.keyboard.down('Escape');
  await page.waitForTimeout(160);
  await page.keyboard.up('Escape');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('PauseScene'));
  }, { timeout: 5_000 });
  await page.waitForTimeout(250);

  // Mở Cài đặt từ Menu Tạm dừng (tọa độ 960, 645)
  await clickGameCoord(page, 960, 645);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('SettingsScene'));
  }, { timeout: 5_000 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(screenshotDir, '05_settings_overlay.png') });

  // Kiểm tra tuyệt đối không có lỗi nghiêm trọng trong console
  expect(criticalErrors).toEqual([]);
});
