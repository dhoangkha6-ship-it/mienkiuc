import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE, type CharacterId } from '../../config/qualityPresets';
import { getChapterDescriptor, type ChapterDescriptor } from '../../content/chapters/chapterRegistry';
import { GAME_EVENTS, gameEvents } from '../../systems/EventBus';
import type { SaveSlotData } from '../../systems/SaveSystem';

export interface ChapterTransitionData {
  characterId: CharacterId;
  chapterId: string;
  mapId?: string;
  spawnName?: string;
  resumeData?: SaveSlotData;
}

/**
 * Cảnh chuyển tiếp minh họa giữa các di tích Huế, đồng thời thực hiện
 * Lazy Asset Loading (tải lười theo từng chương) để đảm bảo hiệu năng máy tính trường học.
 */
export class ChapterTransitionScene extends Phaser.Scene {
  private characterId: CharacterId = 'minh_khoi';
  private chapter!: ChapterDescriptor;
  private targetMapId = '';
  private targetSpawnName = 'spawn_arrival';
  private resumeData?: SaveSlotData;

  constructor() {
    super(SCENE_KEYS.CHAPTER_TRANSITION);
  }

  init(data: ChapterTransitionData): void {
    this.characterId = data.characterId ?? 'minh_khoi';
    this.chapter = getChapterDescriptor(data.chapterId);
    this.targetMapId = data.mapId ?? this.chapter.defaultMapId;
    this.targetSpawnName = data.spawnName ?? this.chapter.defaultSpawnName;
    this.resumeData = data.resumeData;
  }

  create(): void {
    gameEvents.emit(GAME_EVENTS.OVERLAY_OPEN_CHANGED, false);

    // Nền tối dự phòng trong lúc nạp tranh key art nếu chưa có trong cache
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a1310);

    const drawKeyArtIfReady = () => {
      if (this.textures.exists(this.chapter.transitionKeyArtKey)) {
        const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, this.chapter.transitionKeyArtKey).setDepth(1);
        const scale = Math.max(GAME_WIDTH / bg.width, GAME_HEIGHT / bg.height);
        bg.setScale(scale);
        this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x120c09, 0.35).setDepth(2);
      }
    };

    drawKeyArtIfReady();

    // Khung thông tin hành trình di tích ở phần dưới màn hình
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 165, GAME_WIDTH, 330, 0x160f0c, 0.84).setDepth(10);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 330, GAME_WIDTH, 3, HUE_PALETTE.gold, 0.9).setDepth(11);

    this.add
      .text(90, GAME_HEIGHT - 295, 'HÀNH TRÌNH DI SẢN CỐ ĐÔ HUẾ', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: HUE_PALETTE.goldHex,
      })
      .setDepth(12);

    this.add
      .text(90, GAME_HEIGHT - 262, this.chapter.title.toUpperCase(), {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#fff8ea',
      })
      .setDepth(12);

    this.add
      .text(90, GAME_HEIGHT - 205, `${this.chapter.era}  •  ${this.chapter.subtitle}`, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '19px',
        color: '#e5d4b7',
      })
      .setDepth(12);

    const statusText = this.add
      .text(90, GAME_HEIGHT - 135, 'Đang tải tài sản di tích theo chương (Lazy Loading)...', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '16px',
        color: '#f3dfb6',
      })
      .setDepth(12);

    const barW = 920;
    const barH = 16;
    const barX = 90;
    const barY = GAME_HEIGHT - 95;
    this.add.rectangle(barX + barW / 2, barY, barW, barH, 0x3b2c24).setStrokeStyle(1.5, HUE_PALETTE.gold).setDepth(12);
    const fill = this.add.rectangle(barX + 2, barY, 8, barH - 4, HUE_PALETTE.gold).setOrigin(0, 0.5).setDepth(13);

    // Xác định các tài sản cần tải lười (chỉ tải những gì chưa có trong cache)
    let queuedCount = 0;

    if (!this.textures.exists(this.chapter.transitionKeyArtKey)) {
      this.load.image(this.chapter.transitionKeyArtKey, this.chapter.transitionKeyArtUrl);
      queuedCount += 1;
    }

    for (const asset of this.chapter.lazyAssets) {
      if (asset.type === 'json') {
        if (!this.cache.json.exists(asset.key)) {
          this.load.json(asset.key, asset.url);
          queuedCount += 1;
        }
      } else if (asset.type === 'image') {
        if (!this.textures.exists(asset.key)) {
          this.load.image(asset.key, asset.url);
          queuedCount += 1;
        }
      }
    }

    const enterChapter = () => {
      drawKeyArtIfReady();
      fill.width = barW - 4;
      statusText.setText(`Đã sẵn sàng bước vào ${this.chapter.shortTitle}!`);
      this.time.delayedCall(650, () => {
        this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
          characterId: this.characterId,
          chapterId: this.chapter.id,
          mapId: this.targetMapId,
          spawnName: this.targetSpawnName,
          resumeData: this.resumeData,
        });
      });
    };

    if (queuedCount === 0) {
      enterChapter();
      return;
    }

    this.load.on('progress', (val: number) => {
      fill.width = Math.max(8, (barW - 4) * val);
      statusText.setText(`Đang tải gói tài sản ${this.chapter.shortTitle}: ${Math.round(val * 100)}%`);
    });

    this.load.once('complete', () => {
      enterChapter();
    });

    this.load.start();
  }
}
