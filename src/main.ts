import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig';
import { BootScene } from './engine/scenes/BootScene';
import { CharacterSelectScene } from './engine/scenes/CharacterSelectScene';
import { HUDScene } from './engine/scenes/HUDScene';
import { LoadingScene } from './engine/scenes/LoadingScene';
import { MainMenuScene } from './engine/scenes/MainMenuScene';
import { PauseScene } from './engine/scenes/PauseScene';
import { SettingsScene } from './engine/scenes/SettingsScene';
import { TestExplorationScene } from './engine/scenes/TestExplorationScene';

const config = createGameConfig([
  BootScene,
  LoadingScene,
  MainMenuScene,
  CharacterSelectScene,
  TestExplorationScene,
  HUDScene,
  PauseScene,
  SettingsScene,
]);

const game = new Phaser.Game(config);

// Giữ tham chiếu sạch phục vụ kiểm thử tự động
(window as unknown as Record<string, unknown>).__PHASER_GAME__ = game;
