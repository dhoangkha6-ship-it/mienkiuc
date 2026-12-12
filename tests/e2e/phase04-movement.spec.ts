import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase04_screenshots');

interface GameDebugState {
  activeScene: string;
  characterId: string;
  player: { x: number; y: number } | null;
  animState: string | null;
  facing: string | null;
  velocity: { vx: number; vy: number } | null;
  nguPhungAlpha: number;
  debugVisible: boolean;
  isDialogueOpen: boolean;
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

test('Kiểm thử Giai đoạn 04: Điều khiển nhân vật, 7 trạng thái hoạt ảnh, va chạm nước/khu khóa, che tiền cảnh, Debug F9 & Touch Joystick', async ({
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
  await page.waitForTimeout(300);

  // Vào Chọn nhân vật -> chọn Minh Khôi (mặc định) -> Vào Hoàng thành Huế
  await clickGameCoord(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(300);

  await clickGameCoord(page, 1120, 940);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(400);

  // 1. Kiểm tra di chuyển 4 hướng (ArrowRight / ArrowLeft) & hướng mặt chính xác + dừng dứt khoát không trượt
  await holdKey(page, 'ArrowRight', 350);
  let st = await getState(page);
  expect(st.facing).toBe('right');
  await page.waitForTimeout(320); // Chờ giảm tốc dừng hẳn
  st = await getState(page);
  expect(st.animState).toBe('idle');
  expect(st.velocity).toEqual({ vx: 0, vy: 0 });

  await holdKey(page, 'ArrowLeft', 350);
  st = await getState(page);
  expect(st.facing).toBe('left');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s && s.animState === 'idle' && s.velocity?.vx === 0 && s.velocity?.vy === 0);
  }, { timeout: 3_000 });
  st = await getState(page);
  expect(st.animState).toBe('idle');
  expect(st.velocity).toEqual({ vx: 0, vy: 0 });

  // 2. Chạy (Shift + W) đi xuyên qua cổng hẹp Ngọ Môn (kiểm tra Foreground Occlusion)
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 1260);
  }, { timeout: 14_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(180);
  st = await getState(page);
  expect(st.facing).toBe('up');
  expect(st.nguPhungAlpha).toBeLessThan(0.95); // Lầu Ngũ Phụng làm mờ che khuất tiền cảnh tự nhiên
  await page.screenshot({ path: path.join(screenshotDir, '01_phase04_gateway_occlusion.png') });

  // Tiếp tục đi thẳng lên giữa Cầu Trung Đạo (nằm giữa Hồ Thái Dịch y: 900..1160)
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 1050);
  }, { timeout: 14_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(250);

  // 3. Kiểm tra ngăn đi xuống mặt nước Hồ Thái Dịch (giữ ArrowLeft ép về phía hồ nước bên trái)
  await holdKey(page, 'ArrowLeft', 750);
  await page.waitForTimeout(200);
  st = await getState(page);
  expect(st.player!.x).toBeGreaterThanOrEqual(1080); // Bị chặn sạch tại lan can Cầu Trung Đạo, không lọt xuống nước

  // 4. Kiểm tra hoạt ảnh Chụp ảnh (phím C)
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(150);
  await page.keyboard.up('KeyC');
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(screenshotDir, '02_phase04_photography_action.png') });
  await page.waitForTimeout(450);

  // 5. Bật Chế độ Gỡ lỗi [F9] hiển thị ranh giới va chạm, vùng đi lại, vùng tương tác và hitbox bàn chân
  await holdKey(page, 'F9', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.debugVisible).toBe(true);
  await page.screenshot({ path: path.join(screenshotDir, '03_phase04_debug_overlay.png') });
  // Tắt Debug lại
  await holdKey(page, 'F9', 160);
  await page.waitForTimeout(150);

  // 6. Bật Touch Joystick trong Cài đặt (Esc -> Cài đặt -> Bật Điều khiển cảm ứng -> Lưu)
  await holdKey(page, 'Escape', 160);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('PauseScene'));
  }, { timeout: 5_000 });
  await page.waitForTimeout(200);

  await clickGameCoord(page, 960, 645); // Nút Cài đặt trong PauseScene
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('SettingsScene'));
  }, { timeout: 5_000 });
  await page.waitForTimeout(200);

  // Bật nút "Điều khiển cảm ứng (Touch Joystick)" (hàng thứ 6: y = 540 - 245 + 5*78 = 685, x = 960 + 190 = 1150)
  await clickGameCoord(page, 1150, 685);
  await page.waitForTimeout(150);
  // Nhấn "Lưu & Quay lại" (x = 960, y = 540 + 325 = 865)
  await clickGameCoord(page, 960, 865);
  await page.waitForTimeout(250);
  // Đóng PauseScene (nhấn Esc) để xem Touch Joystick trực tiếp trên HUD
  await holdKey(page, 'Escape', 160);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotDir, '04_phase04_touch_joystick.png') });

  expect(criticalErrors).toEqual([]);
});
