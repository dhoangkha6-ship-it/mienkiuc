import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const screenshotDir = path.resolve('docs/phase08_screenshots');

interface MiniGameDebugState {
  sceneKey: string;
  miniGameId: string;
  completed: boolean;
  attempts: number;
}

interface MainGameDebugState {
  player: { x: number; y: number } | null;
  completedMiniGames: string[];
}

async function clickGameCoord(page: import('@playwright/test').Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + (gx / 1920) * box!.width, box!.y + (gy / 1080) * box!.height);
}

async function waitForMiniGame(page: import('@playwright/test').Page, sceneKey: string) {
  await page.waitForFunction(
    (k) => {
      const st = (window as unknown as { __HUE_MINIGAME_STATE__?: MiniGameDebugState }).__HUE_MINIGAME_STATE__;
      return Boolean(st && st.sceneKey === k && !st.completed);
    },
    sceneKey,
    { timeout: 10_000 }
  );
  await page.waitForTimeout(250);
}

async function waitForCompleted(page: import('@playwright/test').Page) {
  await page.waitForFunction(() => {
    const st = (window as unknown as { __HUE_MINIGAME_STATE__?: MiniGameDebugState }).__HUE_MINIGAME_STATE__;
    return Boolean(st?.completed);
  }, { timeout: 10_000 });
  await page.waitForTimeout(250);
}

async function launchMiniGame(page: import('@playwright/test').Page, id: string, expectedSceneKey: string) {
  await page.evaluate((mgId) => {
    (window as unknown as { __LAUNCH_MINIGAME__: (id: string) => void }).__LAUNCH_MINIGAME__(mgId);
  }, id);
  await waitForMiniGame(page, expectedSceneKey);
}

test('Kiểm thử Giai đoạn 08: Hoàn thành trọn vẹn cả 6 Phaser Mini-Game Scenes, lưu tiến trình & trả về đúng vị trí khám phá', async ({
  page,
}) => {
  test.setTimeout(120_000);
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
  await page.waitForTimeout(200);

  await clickGameCoord(page, 290, 380);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('CharacterSelectScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(200);

  await clickGameCoord(page, 1120, 940);
  await page.waitForFunction(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { isActive: (k: string) => boolean } } }).__PHASER_GAME__;
    return Boolean(g && g.scene.isActive('TestExplorationScene'));
  }, { timeout: 10_000 });
  await page.waitForTimeout(400);

  // Ghi nhận tọa độ khám phá ban đầu để xác minh quay về đúng vị trí sau tất cả 6 mini-game
  const initialPos = await page.evaluate(
    () => (window as unknown as { __HUE_GAME_STATE__: MainGameDebugState }).__HUE_GAME_STATE__.player
  );
  expect(initialPos).not.toBeNull();

  // === 1. HIDDEN OBJECT ===
  await launchMiniGame(page, 'mg_hidden_object', 'HiddenObjectScene');
  await clickGameCoord(page, 1350, 108); // Thử nút Gợi ý
  await page.waitForTimeout(150);
  // Nhấp đúng 4 chi tiết trên khung ảnh (110, 212, 1180, 664)
  await clickGameCoord(page, 110 + 0.51 * 1180, 212 + 0.42 * 664); // Hoàng lưu ly
  await clickGameCoord(page, 110 + 0.72 * 1180, 212 + 0.41 * 664); // Thanh lưu ly
  await clickGameCoord(page, 110 + 0.50 * 1180, 212 + 0.67 * 664); // Cửa giữa Vua
  await clickGameCoord(page, 110 + 0.315 * 1180, 212 + 0.68 * 664); // Cửa vòm bên
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '01_mg_hidden_object.png') });
  await clickGameCoord(page, 1675, 970); // Lưu & Quay lại khám phá
  await page.waitForTimeout(250);

  // === 2. PATTERN RESTORATION ===
  await launchMiniGame(page, 'mg_pattern_restoration', 'PatternRestorationScene');
  // Khay dưới: 390=dragon, 770=thanh, 1150=hoang, 1530=phaplam -> Ô trên: 340=hoang, 750=thanh, 1160=phaplam, 1570=dragon
  await clickGameCoord(page, 1150, 740); await clickGameCoord(page, 340, 390);
  await clickGameCoord(page, 770, 740);  await clickGameCoord(page, 750, 390);
  await clickGameCoord(page, 1530, 740); await clickGameCoord(page, 1160, 390);
  await clickGameCoord(page, 390, 740);  await clickGameCoord(page, 1570, 390);
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '02_mg_pattern_restoration.png') });
  await clickGameCoord(page, 1675, 970);
  await page.waitForTimeout(250);

  // === 3. HISTORICAL TIMELINE ===
  await launchMiniGame(page, 'mg_historical_timeline', 'HistoricalTimelineScene');
  // Khay dưới: 330=1993(idx2), 750=1805(idx0), 1170=2016(idx3), 1590=1833(idx1)
  await clickGameCoord(page, 750, 705);  await clickGameCoord(page, 330, 405); // 1805 -> Mốc 1
  await clickGameCoord(page, 1590, 705); await clickGameCoord(page, 750, 405); // 1833 -> Mốc 2
  await clickGameCoord(page, 330, 705);  await clickGameCoord(page, 1170, 405); // 1993 -> Mốc 3
  await clickGameCoord(page, 1170, 705); await clickGameCoord(page, 1590, 405); // 2016 -> Mốc 4
  await clickGameCoord(page, 960, 850); // Kiểm tra Trình tự
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '03_mg_historical_timeline.png') });
  await clickGameCoord(page, 1675, 970);
  await page.waitForTimeout(250);

  // === 4. PHOTO HUNT ===
  await launchMiniGame(page, 'mg_photo_hunt', 'PhotoHuntScene');
  // Khung ngắm: x=140, y=224, w=1080, h=620; nút Chụp ảnh: (1535, 770)
  await clickGameCoord(page, 140 + 0.52 * 1080, 224 + 0.50 * 620);
  await clickGameCoord(page, 1535, 770);
  await page.waitForTimeout(800);
  await clickGameCoord(page, 140 + 0.50 * 1080, 224 + 0.50 * 620);
  await clickGameCoord(page, 1535, 770);
  await page.waitForTimeout(800);
  await clickGameCoord(page, 140 + 0.48 * 1080, 224 + 0.36 * 620);
  await clickGameCoord(page, 1535, 770);
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '04_mg_photo_hunt.png') });
  await clickGameCoord(page, 1675, 970);
  await page.waitForTimeout(250);

  // === 5. ARTIFACT INVESTIGATION ===
  await launchMiniGame(page, 'mg_artifact_investigation', 'ArtifactInvestigationScene');
  // Stage tâm (680, 535). Soi 2 điểm ở góc nhìn 1 (dy=-165 & dy=+160)
  await clickGameCoord(page, 680, 535 - 165);
  await page.waitForTimeout(180);
  await clickGameCoord(page, 680, 535 + 160);
  await page.waitForTimeout(180);
  // Phóng to 1.5x (1405, 338) & chuyển Góc nhìn 2 Bình phong (1535, 404)
  await clickGameCoord(page, 1405, 338);
  await page.waitForTimeout(260);
  await clickGameCoord(page, 1535, 404);
  await page.waitForTimeout(200);
  await clickGameCoord(page, 680, 535 + 15); // Điểm hoa sen chính giữa Bình phong
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '05_mg_artifact_investigation.png') });
  await clickGameCoord(page, 1675, 970);
  await page.waitForTimeout(250);

  // === 6. ARCHITECTURE RECONSTRUCTION ===
  await launchMiniGame(page, 'mg_architecture_reconstruction', 'ArchitectureReconstructionScene');
  // Bảng phải (x=1537): y=344(roof/step2), y=476(path/step0), y=608(bridge/step3), y=740(base/step1)
  await clickGameCoord(page, 1537, 476); // Bước 1: Đường đá Dũng Đạo
  await page.waitForTimeout(200);
  await clickGameCoord(page, 1537, 740); // Bước 2: Nền đài Ngọ Môn
  await page.waitForTimeout(200);
  await clickGameCoord(page, 1537, 344); // Bước 3: Lầu Ngũ Phụng
  await page.waitForTimeout(200);
  await clickGameCoord(page, 1537, 608); // Bước 4: Cầu Trung Đạo
  await waitForCompleted(page);
  await page.screenshot({ path: path.join(screenshotDir, '06_mg_architecture_reconstruction.png') });
  await clickGameCoord(page, 1675, 970);
  await page.waitForTimeout(350);

  // Xác minh trả về đúng vị trí khám phá & đã lưu đủ 6/6 mini-game hoàn thành
  const finalState = await page.evaluate(
    () => (window as unknown as { __HUE_GAME_STATE__: MainGameDebugState }).__HUE_GAME_STATE__
  );
  expect(finalState.player).toEqual(initialPos);
  expect(finalState.completedMiniGames.length).toBe(6);

  expect(criticalErrors).toEqual([]);
});
