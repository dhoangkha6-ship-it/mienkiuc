import Phaser from 'phaser';
import type { CharacterId } from '../../config/qualityPresets';

export type FacingDirection = 'down' | 'up' | 'left' | 'right';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'interact'
  | 'observe'
  | 'photograph'
  | 'celebrate';

export type OneShotActionState = 'interact' | 'observe' | 'photograph' | 'celebrate';

const DIRECTIONS: FacingDirection[] = ['down', 'up', 'left', 'right'];

export function getSheetKey(characterId: CharacterId): string {
  return characterId === 'minh_khoi' ? 'char_minhkhoi_sheet' : 'char_thaonguyen_sheet';
}

export function getWalk8SheetKey(characterId: CharacterId): string {
  return characterId === 'minh_khoi' ? 'char_minhkhoi_walk8_sheet' : 'char_thaonguyen_walk8_sheet';
}

export function getAnimKey(
  characterId: CharacterId,
  state: CharacterAnimState,
  direction: FacingDirection
): string {
  if (state === 'idle' || state === 'walk' || state === 'run') {
    return `${characterId}_${state}_${direction}`;
  }
  return `${characterId}_${state}`;
}

export function registerCharacterAnimations(anims: Phaser.Animations.AnimationManager): void {
  const characters: CharacterId[] = ['minh_khoi', 'thao_nguyen'];

  for (const charId of characters) {
    const sheetKey = getSheetKey(charId);
    const walkSheetKey = getWalk8SheetKey(charId);

    // 4 hướng Idle (hàng 0..3 từ sheet chuẩn)
    DIRECTIONS.forEach((dir, idx) => {
      const key = getAnimKey(charId, 'idle', dir);
      if (!anims.exists(key)) {
        const start = idx * 4;
        anims.create({
          key,
          frames: anims.generateFrameNumbers(sheetKey, { start, end: start + 3 }),
          frameRate: 5,
          repeat: -1,
        });
      }
    });

    // 4 hướng Walk (sử dụng sheet 8 khung vẽ tay chuẩn 4 hướng x 8 frames)
    DIRECTIONS.forEach((dir, idx) => {
      const key = getAnimKey(charId, 'walk', dir);
      if (!anims.exists(key)) {
        const start = idx * 8;
        anims.create({
          key,
          frames: anims.generateFrameNumbers(walkSheetKey, { start, end: start + 7 }),
          frameRate: 12,
          repeat: -1,
        });
      }
    });

    // 4 hướng Run (tốc độ khung hình cao trên chu kỳ 8 bước tự nhiên)
    DIRECTIONS.forEach((dir, idx) => {
      const key = getAnimKey(charId, 'run', dir);
      if (!anims.exists(key)) {
        const start = idx * 8;
        anims.create({
          key,
          frames: anims.generateFrameNumbers(walkSheetKey, { start, end: start + 7 }),
          frameRate: 17,
          repeat: -1,
        });
      }
    });

    // 4 trạng thái hành động đặc thù (hàng 8: frames 32..35)
    const oneShots: Array<{ state: OneShotActionState; frames: number[]; frameRate: number }> = [
      { state: 'interact', frames: [0, 32, 32, 0], frameRate: 9 },
      { state: 'observe', frames: [0, 33, 33, 33, 0], frameRate: 7 },
      { state: 'photograph', frames: [0, 34, 34, 34, 0], frameRate: 9 },
      { state: 'celebrate', frames: [0, 35, 0, 35, 0], frameRate: 10 },
    ];

    for (const def of oneShots) {
      const key = getAnimKey(charId, def.state, 'down');
      if (!anims.exists(key)) {
        anims.create({
          key,
          frames: def.frames.map((frame) => ({ key: sheetKey, frame })),
          frameRate: def.frameRate,
          repeat: 0,
        });
      }
    }
  }
}
