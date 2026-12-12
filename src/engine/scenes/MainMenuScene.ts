import Phaser from 'phaser';
import { SCENE_KEYS } from '../../config/gameConfig';
import { DEFAULT_USER_SETTINGS, type UserSettings } from '../../config/qualityPresets';
import { saveSystem } from '../../systems/SaveSystem';
import { StartScreenOverlay } from '../startScreen/StartScreenOverlay';

export class MainMenuScene extends Phaser.Scene {
  private startScreenOverlay: StartScreenOverlay | null = null;

  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#dcebf5');
    document.body.dataset.state = 'title';

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void this.launchJourneyPreservingSave();
      return;
    }

    const settings = (this.registry.get('settings') as UserSettings | undefined) ?? DEFAULT_USER_SETTINGS;

    this.startScreenOverlay?.destroy();
    this.startScreenOverlay = new StartScreenOverlay({
      userReducedMotion: Boolean(settings.reducedMotion),
      onStartJourney: () => this.launchJourneyPreservingSave(),
    });

    void this.syncMenuStateForTests();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.teardownOverlay();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.teardownOverlay();
    });
  }

  private teardownOverlay(): void {
    if (this.startScreenOverlay) {
      this.startScreenOverlay.destroy();
      this.startScreenOverlay = null;
    }
  }

  private async syncMenuStateForTests(): Promise<void> {
    const hasSave = await saveSystem.hasAdventure();
    const profiles = await saveSystem.listProfiles();
    const activeId = saveSystem.getActiveProfileId();
    (window as unknown as Record<string, unknown>).__HUE_MAINMENU_STATE__ = {
      activeProfileId: activeId,
      hasSave,
      profilesCount: profiles.length,
    };
  }

  private waitForBackgroundCoreAssets(): Promise<void> {
    if (this.registry.get('coreAssetsLoaded') === true) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const done = () => resolve();
      this.game.events.once('core-assets-ready', done);
      // Safety fallback in case LoadingScene wasn't running
      if (!this.scene.isActive(SCENE_KEYS.LOADING)) {
        this.scene.launch(SCENE_KEYS.LOADING, { silent: true });
      }
      window.setTimeout(done, 4500);
    });
  }

  private async launchJourneyPreservingSave(): Promise<void> {
    document.body.dataset.state = 'playing';
    const [profiles] = await Promise.all([
      saveSystem.listCustomPlayerProfiles(),
      this.waitForBackgroundCoreAssets(),
    ]);

    this.teardownOverlay();

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const saved = profiles[0] ?? (await saveSystem.loadAdventure());
      if (saved) {
        this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
          characterId: saved.characterId,
          chapterId: saved.chapterId ?? 'ch01_hoang_thanh',
          mapId: saved.mapId ?? 'ch01_imperial_courtyard',
          resumeData: saved,
        });
      } else {
        this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
          characterId: 'minh_khoi',
          chapterId: 'ch01_hoang_thanh',
          mapId: 'ch01_imperial_courtyard',
          spawnName: 'spawn_arrival',
        });
      }
      return;
    }

    // Luôn mở màn hình Thiết lập nhân vật (nếu chưa có hồ sơ) hoặc Chọn/Tiếp tục/Chỉnh sửa hồ sơ (nếu đã có)
    this.scene.start(SCENE_KEYS.CHARACTER_SELECT, {
      existingProfiles: profiles,
    });
  }
}
