import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('docs/phase10_screenshots');

async function clickCanvas(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + (gx / 1920) * box!.width;
  const y = box!.y + (gy / 1080) * box!.height;
  await page.mouse.click(x, y);
}

test('Kiểm thử Giai đoạn 10: Hồ sơ riêng biệt, Sổ tay Nghiên cứu 8 mục, Nhật ký suy ngẫm, Xuất báo cáo Giáo viên & Phục hồi nguyên vẹn sau khi Tải lại trình duyệt', async ({ page }) => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // 1. Vào Màn hình Chính & chuyển sang Hồ sơ 02 (Nhà nghiên cứu B)
  await page.goto('/');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(400);

  // Nhấn vào Hồ sơ 02 ở bảng chọn hồ sơ (panelX=290, py=795 - 62 + 72 = 805)
  await clickCanvas(page, 290, 805);
  await page.waitForTimeout(550);

  const menuState = await page.evaluate(
    () => (window as unknown as { __HUE_MAINMENU_STATE__?: { activeProfileId?: string; profilesCount?: number } }).__HUE_MAINMENU_STATE__
  );
  expect(menuState?.profilesCount).toBe(3);
  expect(menuState?.activeProfileId).toBe('profile_02');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_mainmenu_profiles.png') });

  // 2. Bắt đầu hành trình mới ở Hồ sơ 02 -> Chọn nhân vật -> Vào Hoàng thành Huế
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
  await page.waitForTimeout(500);

  // Chụp 1 ảnh tư liệu thực địa [C]
  await page.keyboard.press('KeyC', { delay: 120 });
  await page.waitForTimeout(500);

  // 3. Mở Sổ tay Nghiên cứu Điền dã [J]
  await page.keyboard.press('KeyJ', { delay: 120 });
  await page.waitForFunction(
    () => (window as unknown as { __HUE_JOURNAL_STATE__?: { open?: boolean; tabsCount?: number } }).__HUE_JOURNAL_STATE__?.open === true,
    null,
    { timeout: 8000 }
  );
  await page.waitForTimeout(400);

  const jState = await page.evaluate(
    () => (window as unknown as { __HUE_JOURNAL_STATE__?: { tabsCount?: number } }).__HUE_JOURNAL_STATE__
  );
  expect(jState?.tabsCount).toBe(8);

  // Chuyển sang Mục 1: Địa điểm đã khám phá (tab 0 -> x = 960 - 820 + 112 = 252, y = 540 - 460 + 116 = 196)
  await clickCanvas(page, 252, 196);
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_journal_locations.png') });

  // Chuyển sang Mục 7: Nhật ký suy ngẫm (tab 6 -> x = 252 + 6 * 200 = 1452, y = 196)
  await clickCanvas(page, 1452, 196);
  await page.waitForTimeout(350);

  // Nhấn lưu cảm nhận mẫu 1 (y = 244 + 78 + 22 = 344)
  await clickCanvas(page, 960, 344);
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_journal_reflections.png') });

  // Chuyển sang Mục 8: Tiến độ & Xuất báo cáo Giáo viên (tab 7 -> x = 252 + 7 * 200 = 1652, y = 196)
  await clickCanvas(page, 1652, 196);
  await page.waitForTimeout(350);

  // Nhấn "Lưu tiến trình thủ công ngay" (x = 960 - 820 + 38 + 215 = 393, y = 244 + 395 = 639)
  await clickCanvas(page, 393, 639);
  await page.waitForTimeout(450);

  // Nhấn "Xuất Báo cáo Học tập cho Giáo viên" (x = 960 - 820 + 38 + 695 = 873, y = 639)
  await clickCanvas(page, 873, 639);
  await page.waitForTimeout(500);

  const report = await page.evaluate(
    () => (window as unknown as { __LAST_TEACHER_REPORT__?: { reflectionNotesCount?: number; capturedPhotosCount?: number } }).__LAST_TEACHER_REPORT__
  );
  expect(report?.reflectionNotesCount).toBe(1);
  expect(report?.capturedPhotosCount).toBe(1);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_journal_progress_export.png') });

  // 4. TẢI LẠI TRÌNH DUYỆT (Browser Refresh) -> Xác minh KHÔNG mất tiến trình!
  await page.reload();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(500);

  const postReloadMenu = await page.evaluate(
    () => (window as unknown as { __HUE_MAINMENU_STATE__?: { activeProfileId?: string; hasSave?: boolean } }).__HUE_MAINMENU_STATE__
  );
  expect(postReloadMenu?.activeProfileId).toBe('profile_02');
  expect(postReloadMenu?.hasSave).toBe(true);

  // Nhấn "Tiếp tục hành trình" (290, 468)
  await clickCanvas(page, 290, 468);
  await page.waitForFunction(
    () => (window as unknown as { __HUE_GAME_STATE__?: { currentMapId?: string } }).__HUE_GAME_STATE__?.currentMapId === 'ch01_imperial_courtyard',
    null,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(600);

  const resumedState = await page.evaluate(
    () =>
      (window as unknown as {
        __HUE_GAME_STATE__?: {
          activeProfileId?: string;
          photoCount?: number;
          reflectionNotesCount?: number;
          exploredLocationsCount?: number;
        };
      }).__HUE_GAME_STATE__
  );

  expect(resumedState?.activeProfileId).toBe('profile_02');
  expect(resumedState?.photoCount).toBe(1);
  expect(resumedState?.reflectionNotesCount).toBe(1);
  expect((resumedState?.exploredLocationsCount ?? 0)).toBeGreaterThanOrEqual(1);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_post_reload_resumed.png') });
  expect(errors).toEqual([]);
});
