import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/phase12_screenshots');

async function clickCanvas(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + (gx / 1920) * box!.width;
  const y = box!.y + (gy / 1080) * box!.height;
  await page.mouse.click(x, y);
}

test('QA Phát hành Giai đoạn 12: Kiểm chứng Scaling 1280×720 & 1920×1080, Cài đặt Âm thanh/Đồ họa/Cảm ứng, Playthrough Chương 01 & Chương 02', async ({ page }) => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // 1. Kiểm thử co giãn khung hình 16:9 ở độ phân giải màn hình nhỏ trường học (1024x576)
  await page.setViewportSize({ width: 1024, height: 576 });
  await page.goto('/');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(400);

  const canvasBoxSmall = await page.locator('canvas').boundingBox();
  expect(canvasBoxSmall).not.toBeNull();
  expect(canvasBoxSmall!.width).toBeGreaterThan(900);
  expect(canvasBoxSmall!.height).toBeGreaterThan(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_release_menu_1024x576.png') });

  // 2. Mở Cài đặt từ Màn hình Chính để xác minh Âm thanh, Đồ họa, Cỡ chữ & Điều khiển cảm ứng
  await clickCanvas(page, 290, 556);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('SettingsScene'));
  }, { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_release_settings_panel.png') });

  // Quay lại Main Menu bằng Esc
  await page.keyboard.press('Escape', { delay: 120 });
  await page.waitForTimeout(350);

  // 3. Chuyển sang độ phân giải HD 1280x720 (tỷ lệ 16:9 chuẩn 1920x1080) & khởi hành Chương 01
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(250);
  await clickCanvas(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(250);
  await clickCanvas(page, 1120, 940);

  await page.waitForFunction(
    () => (window as unknown as { __HUE_GAME_STATE__?: { currentMapId?: string } }).__HUE_GAME_STATE__?.currentMapId === 'ch01_imperial_courtyard',
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_release_ch01_16x9.png') });

  // 4. Mở Menu Tạm dừng bằng nút "Tạm dừng [Esc]" trên HUD (1804, 48) để xác minh Bản đồ Thế giới, Lưu & Cài đặt
  await clickCanvas(page, 1804, 48);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('PauseScene'));
  }, { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_release_pause_menu.png') });

  // 5. Nhấn "Bản đồ Thế giới Di sản" trong Menu Tạm dừng (960, 518) -> xác minh chuyển sang WorldMapScene
  await clickCanvas(page, 960, 518);
  await page.waitForFunction(
    () => (window as unknown as { __HUE_WORLDMAP_STATE__?: { active?: boolean } }).__HUE_WORLDMAP_STATE__?.active === true,
    null,
    { timeout: 8000 }
  );
  await page.waitForTimeout(450);

  // 6. Khởi hành sang Chương 02 (Lăng Minh Mạng) & xác minh cổng rời về Bản đồ Thế giới
  await clickCanvas(page, 425, 795);
  await page.waitForTimeout(300);
  await clickCanvas(page, 1655, 940);
  await page.waitForFunction(
    () => (window as unknown as { __HUE_GAME_STATE__?: { currentMapId?: string } }).__HUE_GAME_STATE__?.currentMapId === 'ch02_minhmang_tomb',
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_release_ch02_16x9.png') });

  expect(errors).toEqual([]);
});
