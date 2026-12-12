import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase06_screenshots');

interface GameDebugState {
  activeScene: string;
  currentMapId: string;
  player: { x: number; y: number } | null;
  isDialogueOpen: boolean;
  activeDialogueNodeId: string | null;
  activeDialogueChoiceCount: number;
  npcCount: number;
  npcTalkCounts: Record<string, number>;
  questQ1Status: string;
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

test('Kiểm thử Giai đoạn 06: 6 NPC, hội thoại phân nhánh, thoại lặp gợi ý, kích hoạt nhiệm vụ & bảo toàn sau tải lại trang', async ({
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
  await page.waitForTimeout(500);

  // Xác minh đủ 6 NPC trên bản đồ Hoàng thành Huế
  let st = await getState(page);
  expect(st.npcCount).toBe(6);

  // 1. Đi lên & sang trái tới gần Cô Lan Hương (x=1020, y=1520)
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
  await page.waitForTimeout(200);

  // Nhấn [E] bắt chuyện với Cô Lan Hương
  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.isDialogueOpen).toBe(true);
  expect(st.activeDialogueNodeId).toBe('first_greeting');

  // Nhấn [E] sang trang 2 để hiện 3 lựa chọn phân nhánh
  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.activeDialogueChoiceCount).toBe(3);
  await page.screenshot({ path: path.join(screenshotDir, '01_phase06_branching_choices.png') });

  // Chọn nhánh [1]: Nhận nhiệm vụ "Bóng Dáng Năm Cửa, Chín Mái"
  await holdKey(page, 'Digit1', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.questQ1Status).toBe('active');
  expect(st.activeDialogueNodeId).toBe('quest_accepted');

  // Đóng thoại (nhấn [1] "Em xuất phát ngay đây!")
  await holdKey(page, 'Digit1', 160);
  await page.waitForTimeout(250);

  // 2. Nói chuyện LẶP LẠI với Cô Lan Hương -> phải nhận nhánh gợi ý theo ngữ cảnh (active_hint)
  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.isDialogueOpen).toBe(true);
  expect(st.activeDialogueNodeId).toBe('active_hint');
  await page.screenshot({ path: path.join(screenshotDir, '02_phase06_repeated_hint.png') });

  // Đóng hộp thoại (chọn [2])
  await holdKey(page, 'Digit2', 160);
  await page.waitForTimeout(250);

  // 3. Đi sang phải gặp Anh Minh Quân (NPC có lộ trình tuần tra ở khu vực x ~ 1410..1560)
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => {
    const s = (window as unknown as { __HUE_GAME_STATE__?: GameDebugState }).__HUE_GAME_STATE__;
    return Boolean(s?.activePrompt && s.activePrompt.includes('Anh Minh Quân'));
  }, { timeout: 14_000 });
  await page.keyboard.up('KeyD');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(150);

  await holdKey(page, 'KeyE', 160);
  await page.waitForTimeout(250);
  st = await getState(page);
  expect(st.isDialogueOpen).toBe(true);
  expect(st.activeDialogueNodeId).toBe('first_talk');
  await page.screenshot({ path: path.join(screenshotDir, '03_phase06_patrol_researcher.png') });

  // Đóng thoại trước khi tải lại trang
  await holdKey(page, 'Escape', 160);
  await page.waitForTimeout(300);

  // 4. Tải lại toàn bộ trình duyệt (Scene Reload) -> Tiếp tục hành trình từ IndexedDB
  await page.reload();
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('MainMenuScene'));
  }, { timeout: 15_000 });
  await page.waitForTimeout(450);

  // Nhấn nút "Tiếp tục hành trình" (tọa độ 290, 468)
  await clickGameCoord(page, 290, 468);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 12_000 });
  await page.waitForTimeout(500);

  // Xác minh trạng thái nhiệm vụ & số lần nói chuyện NPC được bảo toàn 100% sau reload
  st = await getState(page);
  expect(['active', 'evidence_collected']).toContain(st.questQ1Status);
  expect(st.npcTalkCounts.npc_lan_huong).toBeGreaterThanOrEqual(2);
  await page.screenshot({ path: path.join(screenshotDir, '04_phase06_persisted_reload.png') });

  expect(criticalErrors).toEqual([]);
});
