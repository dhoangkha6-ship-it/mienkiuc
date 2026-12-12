import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/phase11_screenshots');

async function clickCanvas(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + (gx / 1920) * box!.width;
  const y = box!.y + (gy / 1080) * box!.height;
  await page.mouse.click(x, y);
}

test('Kiểm thử Giai đoạn 11: Hoàn thiện Mỹ thuật AAA 2D (Nắng sớm, Lá sen, Bướm, Hào quang), Chế độ High vs Optimized & Chụp ảnh AFTER', async ({ page }) => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(250);

  // Vào Chương 01 ở chế độ Đồ họa Cao (High)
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
  await page.waitForTimeout(900);

  // 1. Đo thông số chế độ High & chụp ảnh AFTER Chương 01
  const highStats = await page.evaluate(
    () =>
      (window as unknown as {
        __HUE_GAME_STATE__?: {
          atmosphereStats?: { mode: string; activeDecorObjects: number; sunbeamsVisible: boolean; wildlifeVisible: boolean };
          fps?: number;
        };
      }).__HUE_GAME_STATE__
  );
  expect(highStats?.atmosphereStats?.mode).toBe('high');
  expect(highStats?.atmosphereStats?.sunbeamsVisible).toBe(true);
  expect(highStats?.atmosphereStats?.wildlifeVisible).toBe(true);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_ch01_after_high_polish.png') });

  // 2. Chuyển sang chế độ Tối ưu (Optimized) cho máy tính trường học -> xác minh cắt giảm đối tượng động đáng kể
  await page.evaluate(() => {
    (window as unknown as { __SET_GRAPHICS_QUALITY__?: (m: 'high' | 'optimized') => void }).__SET_GRAPHICS_QUALITY__?.('optimized');
  });
  await page.waitForTimeout(450);

  const optStats = await page.evaluate(
    () =>
      (window as unknown as {
        __HUE_GAME_STATE__?: {
          atmosphereStats?: { mode: string; activeDecorObjects: number; sunbeamsVisible: boolean; wildlifeVisible: boolean };
        };
      }).__HUE_GAME_STATE__
  );
  expect(optStats?.atmosphereStats?.mode).toBe('optimized');
  expect(optStats?.atmosphereStats?.sunbeamsVisible).toBe(false);
  expect(optStats?.atmosphereStats?.wildlifeVisible).toBe(false);
  expect(optStats!.atmosphereStats!.activeDecorObjects).toBeLessThan(highStats!.atmosphereStats!.activeDecorObjects);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_ch01_optimized_mode.png') });

  // 3. Bật lại chế độ High & di chuyển sang Chương 02 (Lăng Minh Mạng) để chụp ảnh AFTER Chương 02
  await page.evaluate(() => {
    (window as unknown as { __SET_GRAPHICS_QUALITY__?: (m: 'high' | 'optimized') => void }).__SET_GRAPHICS_QUALITY__?.('high');
    (window as unknown as { __OPEN_WORLD_MAP__?: () => void }).__OPEN_WORLD_MAP__?.();
  });
  await page.waitForFunction(
    () => (window as unknown as { __HUE_WORLDMAP_STATE__?: { active?: boolean } }).__HUE_WORLDMAP_STATE__?.active === true,
    null,
    { timeout: 8000 }
  );
  await page.waitForTimeout(350);
  await clickCanvas(page, 425, 795);
  await page.waitForTimeout(300);
  await clickCanvas(page, 1655, 940);

  await page.waitForFunction(
    () => (window as unknown as { __HUE_GAME_STATE__?: { currentMapId?: string } }).__HUE_GAME_STATE__?.currentMapId === 'ch02_minhmang_tomb',
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(900);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_ch02_after_high_polish.png') });
  expect(errors).toEqual([]);
});
