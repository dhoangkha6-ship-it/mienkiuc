import Phaser from 'phaser';

export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  LOADING: 'LoadingScene',
  MAIN_MENU: 'MainMenuScene',
  CHARACTER_SELECT: 'CharacterSelectScene',
  TEST_EXPLORATION: 'TestExplorationScene',
  HUD: 'HUDScene',
  PAUSE: 'PauseScene',
  SETTINGS: 'SettingsScene',
  WORLD_MAP: 'WorldMapScene',
  CHAPTER_TRANSITION: 'ChapterTransitionScene',
  MG_HIDDEN_OBJECT: 'HiddenObjectScene',
  MG_PATTERN_RESTORATION: 'PatternRestorationScene',
  MG_HISTORICAL_TIMELINE: 'HistoricalTimelineScene',
  MG_PHOTO_HUNT: 'PhotoHuntScene',
  MG_ARTIFACT_INVESTIGATION: 'ArtifactInvestigationScene',
  MG_ARCHITECTURE_RECONSTRUCTION: 'ArchitectureReconstructionScene',
  MG_AXIAL_SYMMETRY: 'AxialSymmetryScene',
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

export function createGameConfig(scenes: Phaser.Types.Scenes.SceneType[]): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO, // WebGL ưu tiên, tự động dự phòng sang Canvas 2D
    parent: 'game-root',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#1c1512',
    antialias: true,
    roundPixels: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      min: { width: 640, height: 360 },
      max: { width: 3840, height: 2160 },
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: scenes,
  };
}
