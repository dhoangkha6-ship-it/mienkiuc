import Phaser from 'phaser';
import { SCENE_KEYS } from '../../config/gameConfig';
import { CH01_QUESTS } from '../../content/ch01Data';
import { CH01_DIALOGUE_TREES } from '../../content/ch01Dialogues';
import { CH02_DIALOGUE_TREES } from '../../content/ch02Dialogues';
import { CH02_QUESTS } from '../../content/ch02Quests';
import { dialogueEngine } from '../../systems/DialogueEngine';
import { questEngine } from '../../systems/QuestEngine';
import { saveSystem } from '../../systems/SaveSystem';
import { audioManager } from '../audio/AudioManager';

/**
 * BootScene — Instant Start Screen bootstrapper.
 * Initializes core engine state silently and launches MainMenuScene immediately
 * with zero percentage loading screen or splash delay, while preloading gameplay
 * assets quietly in the background via LoadingScene (silent mode).
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create(): void {
    void this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    await saveSystem.init();
    const settings = await saveSystem.loadSettings();
    audioManager.applySettings(settings);
    questEngine.registerQuests([...CH01_QUESTS, ...CH02_QUESTS]);
    dialogueEngine.registerTrees([...CH01_DIALOGUE_TREES, ...CH02_DIALOGUE_TREES]);

    this.registry.set('settings', settings);
    this.registry.set('coreAssetsLoaded', false);

    // Launch instant Start Screen immediately AND start silent background preload
    this.scene.launch(SCENE_KEYS.LOADING, { silent: true });
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }
}
