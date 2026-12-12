import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase05_screenshots');

interface GameDebugState {
  activeScene: string;
  currentMapId: string;
  currentZoneLabel: string;
  player: { x: number; y: number } | null;
  nguPhungAlpha: number;
  debugVisible: boolean;
  activePrompt: string | null;
}

async function getState(page: import('@playwright/test').Page): Promise<GameDebugState> {
  return page.evaluate(() => (window as unknown as { __HUE_GAME_STATE__: GameDebugState }).__HUE_GAME_STATE__);
}

async function clickGameCoord(page: import('@playwright/test').Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + (gx / 1920) * box!.width, box!.y + (gy / 1080) * box!.height);
}

async function holdKey(page: import('@playwright/test').Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

test('Kiểm thử Giai đoạn 05: Bản đồ Hoàng thành Huế 11 lớp, 5 vùng địa danh, Mini-map [M], Cửa chuyển cảnh Điện Thái Hòa & Đa giác va chạm', async ({
  page,
}) => {
  fs.mkdirSync(screenshotDir, { recursive: true });

  const criticalErrors: string[] = [];
  page.on('pageerror', (err) => criticalErrors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') criticalErrors.push(`console.error: ${msg.text()}`);
  });

  await page.goto('/');
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(250);

  // Vào Chọn nhân vật -> Vào Hoàng thành Huế
  await clickGameCoord(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(250);

  await clickGameCoord(page, 1120, 940);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(550);

  // 1. Khu vực Đón khách (Arrival Area) + Mini-map hiển thị
  let st = await getState(page);
  expect(st.currentMapId).toBe('ch01_imperial_courtyard');
  expect(st.currentZoneLabel).toContain('Khu vực Đón khách');
  await page.screenshot({ path: path.join(screenshotDir, '01_arrival_and_ngomon.png') });

  // 2. Chạy thẳng qua Ngọ Môn lên Cầu Trung Đạo (y <= 1050)
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 1050);
  }, { timeout: 18_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(220);

  st = await getState(page);
  expect(st.currentZoneLabel).toContain('Cầu Trung Đạo');
  await page.screenshot({ path: path.join(screenshotDir, '02_bridge_and_courtyard.png') });

  // 3. Tiếp tục lên Sân Đại Triều Nghi & tới sát cửa vào Điện Thái Hòa (y <= 575)
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 575);
  }, { timeout: 18_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(250);

  st = await getState(page);
  expect(st.currentZoneLabel).toContain('Điện Thái Hòa');
  expect(st.activePrompt).toContain('Bước vào Khu tham quan Điện Thái Hòa');
  await page.screenshot({ path: path.join(screenshotDir, '03_thaihoa_courtyard_and_doorway.png') });

  // 4. Nhấn [E] bước qua cửa chuyển cảnh vào Khu tham quan Điện Thái Hòa
  await holdKey(page, 'KeyE', 160);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s && s.currentMapId === 'ch01_thaihoa_hall');
  }, { timeout: 10_000 });
  await page.waitForTimeout(550);

  // Tiến lên gần vùng bảo tồn Ngai Vàng để kiểm tra ranh giới bảo tồn
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 600);
  }, { timeout: 10_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(screenshotDir, '04_thaihoa_interior_zone.png') });

  // 5. Quay xuống cửa phía Nam để thoát trở lại Sân Đại Triều Nghi
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyS');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y >= 935);
  }, { timeout: 12_000 });
  await page.keyboard.up('KeyS');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(200);

  await holdKey(page, 'KeyE', 160);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s && s.currentMapId === 'ch01_imperial_courtyard');
  }, { timeout: 10_000 });
  await page.waitForTimeout(500);

  // Bật chế độ gỡ lỗi [F9] kiểm chứng đa giác va chạm, vùng đi lại & cửa chuyển cảnh
  await holdKey(page, 'F9', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.debugVisible).toBe(true);
  await page.screenshot({ path: path.join(screenshotDir, '05_phase05_polygon_debug.png') });

  expect(criticalErrors).toEqual([]);
});
