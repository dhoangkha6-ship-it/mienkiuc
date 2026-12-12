import Phaser from 'phaser';
import { SCENE_KEYS } from '../../config/gameConfig';
import type { PlayMode } from '../../config/qualityPresets';
import { unifiedDataService } from '../../services/UnifiedDataService';
import { questEngine } from '../../systems/QuestEngine';
import { saveSystem, type PlayerProfileRecord } from '../../systems/SaveSystem';
import { CharacterCreationOverlay } from '../ui/CharacterCreationOverlay';

interface CharacterSelectInitData {
  existingProfiles?: PlayerProfileRecord[];
  editingProfile?: PlayerProfileRecord | null;
  returnToGameplay?: boolean;
}

export class CharacterSelectScene extends Phaser.Scene {
  private overlay: CharacterCreationOverlay | null = null;
  private initData: CharacterSelectInitData = {};

  constructor() {
    super(SCENE_KEYS.CHARACTER_SELECT);
  }

  init(data?: CharacterSelectInitData): void {
    this.initData = data ?? {};
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#132822');
    document.body.dataset.state = 'character_creation';

    void this.mountOverlay();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.teardownOverlay();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.teardownOverlay();
    });
  }

  private async mountOverlay(): Promise<void> {
    const existingProfiles =
      this.initData.existingProfiles ?? (await saveSystem.listCustomPlayerProfiles());
    const settings = saveSystem.getCachedSettings();

    this.teardownOverlay();
    this.overlay = new CharacterCreationOverlay({
      existingProfiles,
      editingProfile: this.initData.editingProfile ?? null,
      initialPlayMode: settings.playMode ?? 'guided',
      onContinueProfile: (profile, playMode) => {
        void this.enterWithExistingProfile(profile, playMode);
      },
      onConfirmNewOrEdited: (payload) => {
        void this.handleConfirmProfile(payload);
      },
      onBackToMenu: () => {
        this.teardownOverlay();
        if (this.initData.returnToGameplay && this.initData.editingProfile) {
          this.enterGameplayScene(this.initData.editingProfile);
        } else {
          this.scene.start(SCENE_KEYS.MAIN_MENU);
        }
      },
    });
  }

  private async enterWithExistingProfile(
    profile: PlayerProfileRecord,
    playMode: PlayMode
  ): Promise<void> {
    const settings = saveSystem.getCachedSettings();
    settings.playMode = playMode;
    await saveSystem.saveSettings(settings);
    saveSystem.setActiveProfileId(profile.playerId);
    void unifiedDataService.syncPlayerProfileToCloud(profile);
    this.teardownOverlay();
    this.enterGameplayScene(profile);
  }

  private async handleConfirmProfile(payload: {
    editingPlayerId?: string;
    displayName: string;
    avatarConfiguration: PlayerProfileRecord['avatarConfiguration'];
    playMode: PlayMode;
  }): Promise<void> {
    const settings = saveSystem.getCachedSettings();
    settings.playMode = payload.playMode;
    await saveSystem.saveSettings(settings);

    let profile: PlayerProfileRecord | null = null;
    if (payload.editingPlayerId) {
      // Chỉnh sửa tên / ngoại hình KHÔNG làm mất tiến trình
      profile = await saveSystem.updatePlayerProfileCustomization(payload.editingPlayerId, {
        displayName: payload.displayName,
        avatarConfiguration: payload.avatarConfiguration,
      });
    }

    if (!profile) {
      questEngine.resetAll();
      profile = await saveSystem.createPlayerProfile({
        displayName: payload.displayName,
        avatarConfiguration: payload.avatarConfiguration,
      });
    }

    void unifiedDataService.syncPlayerProfileToCloud(profile);
    this.teardownOverlay();
    this.enterGameplayScene(profile);
  }

  private enterGameplayScene(profile: PlayerProfileRecord): void {
    document.body.dataset.state = 'playing';
    if (profile.chapterId && profile.chapterId !== 'ch01_hoang_thanh') {
      this.scene.start(SCENE_KEYS.CHAPTER_TRANSITION, {
        characterId: profile.characterId,
        chapterId: profile.chapterId,
        mapId: profile.mapId,
        resumeData: profile,
      });
      return;
    }

    this.scene.start(SCENE_KEYS.TEST_EXPLORATION, {
      characterId: profile.characterId,
      chapterId: profile.chapterId ?? 'ch01_hoang_thanh',
      mapId: profile.mapId ?? 'ch01_imperial_courtyard',
      resumeData: profile,
    });
  }

  private teardownOverlay(): void {
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = null;
    }
  }
}
