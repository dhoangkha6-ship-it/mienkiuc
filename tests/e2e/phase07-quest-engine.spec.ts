import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase07_screenshots');

interface GameDebugState {
  activeScene: string;
  currentMapId: string;
  currentZoneId: string;
  player: { x: number; y: number } | null;
  isDialogueOpen: boolean;
  journalOpen: boolean;
  activeDialogueNodeId: string | null;
  photoCount: number;
  questQ1Status: string;
  questQ4Status: string;
  questStatuses: Record<string, string>;
  unlockedJournalRecords: number;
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

test('Kiểm thử Giai đoạn 07: Hoàn thành trọn vẹn Nhiệm vụ 1 (Bí mật năm lối đi), Sổ tay Thực địa [J], tự mở khóa Nhiệm vụ 4 & bảo toàn qua reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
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

  // Bắt đầu hành trình mới -> Vào Hoàng thành Huế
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
  await page.waitForTimeout(450);

  // 1. Mở Sổ tay Thực địa [J] kiểm tra đủ 6 nhiệm vụ (Q1 available, Q4 locked)
  await holdKey(page, 'KeyJ', 160);
  await page.waitForTimeout(250);
  let st = await getState(page);
  expect(st.journalOpen).toBe(true);
  expect(Object.keys(st.questStatuses).length).toBeGreaterThanOrEqual(6);
  expect(st.questQ1Status).toBe('available');
  expect(st.questQ4Status).toBe('locked');
  await page.screenshot({ path: path.join(screenshotDir, '01_phase07_field_journal_6_quests.png') });
  await holdKey(page, 'KeyJ', 160);
  await page.waitForTimeout(200);

  // 2. Gặp Cô Lan Hương nhận Nhiệm vụ 1 ("Bí mật năm lối đi")
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y <= 1560);
  }, { timeout: 12_000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.x <= 1090);
  }, { timeout: 12_000 });
  await page.keyboard.up('KeyA');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(180);

  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(200);
  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(200);
  await holdKey(page, 'Digit1', 160); // Nhận nhiệm vụ
  await page.waitForTimeout(200);
  await holdKey(page, 'Digit1', 160); // Đóng thoại
  await page.waitForTimeout(200);

  st = await getState(page);
  expect(st.questQ1Status).toBe('active');

  // 3a. Mục tiêu 1 & 2: Căn giữa trục cổng Ngọ Môn (không giữ Shift để không vượt quá x=1250) -> Chụp ảnh [C] & Quan sát Ngọ Môn [E]
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.x >= 1165);
  }, { timeout: 10_000 });
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.activePrompt && s.activePrompt.includes('Ngọ Môn'));
  }, { timeout: 12_000 });
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(180);

  // Chụp ảnh thực địa [C] tại khu Ngọ Môn
  await holdKey(page, 'KeyC', 180);
  await page.waitForTimeout(700);

  // Quan sát Ngọ Môn [E] rồi đóng hộp thoại chắc chắn trước khi đi tiếp
  await holdKey(page, 'KeyE', 180);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.isDialogueOpen);
  }, { timeout: 6_000 });
  await holdKey(page, 'Escape', 200);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s && !s.isDialogueOpen);
  }, { timeout: 6_000 });
  await page.waitForTimeout(700); // Chờ hoàn tất hoạt ảnh ăn mừng khám phá

  st = await getState(page);
  expect(st.photoCount).toBeGreaterThanOrEqual(1);
  expect(st.questQ1Status).toBe('evidence_collected');

  // 3b. Mục tiêu 3: Đi xuống nhẹ tới y=1515 (giữa dải tuần tra y=1480..1580 của Anh Minh Quân) rồi đi sang phải
  await page.keyboard.down('KeyS');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.player && s.player.y >= 1515);
  }, { timeout: 10_000 });
  await page.keyboard.up('KeyS');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.activePrompt && s.activePrompt.includes('Anh Minh Quân'));
  }, { timeout: 14_000 });
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(150);

  await holdKey(page, 'KeyE', 180);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.isDialogueOpen);
  }, { timeout: 6_000 });
  await holdKey(page, 'Escape', 200);
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s && !s.isDialogueOpen);
  }, { timeout: 6_000 });
  await page.waitForTimeout(350);

  st = await getState(page);
  expect(st.questQ1Status).toBe('ready_to_submit');

  // 4. Quay lại gặp Cô Lan Hương (x=1020, y=1520) nộp nhiệm vụ -> Q1 completed & Q4 tự động mở khóa (available)!
  await page.keyboard.down('KeyA');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.activePrompt && s.activePrompt.includes('Cô Lan Hương'));
  }, { timeout: 16_000 });
  await page.keyboard.up('KeyA');
  await page.waitForTimeout(150);

  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(220);
  await holdKey(page, 'Digit1', 160); // Báo cáo hoàn thành nhiệm vụ!
  await page.waitForTimeout(300);

  st = await getState(page);
  expect(st.questQ1Status).toBe('completed');
  expect(st.questQ4Status).toBe('available');
  expect(st.unlockedJournalRecords).toBe(1);
  await page.screenshot({ path: path.join(screenshotDir, '02_phase07_quest1_completed_feedback.png') });

  // Đóng thoại & mở Sổ tay Thực địa [J] xem hồ sơ đã lưu và Q4 đã mở khóa
  await holdKey(page, 'Escape', 160);
  await page.waitForTimeout(200);
  await holdKey(page, 'KeyJ', 160);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(screenshotDir, '03_phase07_journal_after_completion.png') });
  await holdKey(page, 'KeyJ', 160);
  await page.waitForTimeout(200);

  // 5. Tải lại trang & Tiếp tục hành trình từ IndexedDB -> Xác minh Q1 vẫn completed, Q4 vẫn available
  await page.reload();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(400);

  await clickGameCoord(page, 290, 468);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 12_000 });
  await page.waitForTimeout(500);

  st = await getState(page);
  expect(st.questQ1Status).toBe('completed');
  expect(st.questQ4Status).toBe('available');
  expect(st.photoCount).toBeGreaterThanOrEqual(1);
  expect(st.unlockedJournalRecords).toBe(1);
  await page.screenshot({ path: path.join(screenshotDir, '04_phase07_persisted_after_reload.png') });

  expect(criticalErrors).toEqual([]);
});
