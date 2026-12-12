import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig';
import { BootScene } from './engine/scenes/BootScene';
import { CharacterSelectScene } from './engine/scenes/CharacterSelectScene';
import { ChapterTransitionScene } from './engine/scenes/ChapterTransitionScene';
import { HUDScene } from './engine/scenes/HUDScene';
import { LoadingScene } from './engine/scenes/LoadingScene';
import { MainMenuScene } from './engine/scenes/MainMenuScene';
import { ArchitectureReconstructionScene } from './engine/scenes/minigames/ArchitectureReconstructionScene';
import { ArtifactInvestigationScene } from './engine/scenes/minigames/ArtifactInvestigationScene';
import { AxialSymmetryScene } from './engine/scenes/minigames/AxialSymmetryScene';
import { HiddenObjectScene } from './engine/scenes/minigames/HiddenObjectScene';
import { PatternRestorationScene } from './engine/scenes/minigames/PatternRestorationScene';
import { PhotoHuntScene } from './engine/scenes/minigames/PhotoHuntScene';
import { HistoricalTimelineScene } from './engine/scenes/minigames/HistoricalTimelineScene';
import { PauseScene } from './engine/scenes/PauseScene';
import { SettingsScene } from './engine/scenes/SettingsScene';
import { TestExplorationScene } from './engine/scenes/TestExplorationScene';
import { WorldMapScene } from './engine/scenes/WorldMapScene';

const config = createGameConfig([
  BootScene,
  LoadingScene,
  MainMenuScene,
  CharacterSelectScene,
  TestExplorationScene,
  HUDScene,
  PauseScene,
  SettingsScene,
  WorldMapScene,
  ChapterTransitionScene,
  HiddenObjectScene,
  PatternRestorationScene,
  HistoricalTimelineScene,
  PhotoHuntScene,
  ArtifactInvestigationScene,
  ArchitectureReconstructionScene,
  AxialSymmetryScene,
]);

const game = new Phaser.Game(config);

(window as unknown as Record<string, unknown>).__PHASER_GAME__ = game;
