import Phaser from 'phaser';
import { QUALITY_PRESETS, type UserSettings } from '../../config/qualityPresets';

export class CameraSystem {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private fadeDurationMs = 380;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number, settings: UserSettings) {
    this.camera = scene.cameras.main;
    this.camera.setBounds(0, 0, worldWidth, worldHeight);
    this.applySettings(settings);
  }

  applySettings(settings: UserSettings): void {
    const preset = QUALITY_PRESETS[settings.graphicsQuality];
    this.fadeDurationMs = settings.reducedMotion ? 80 : preset.fadeDurationMs;
  }

  follow(target: Phaser.GameObjects.GameObject, settings: UserSettings): void {
    const lerp = settings.reducedMotion ? 0.35 : QUALITY_PRESETS[settings.graphicsQuality].cameraLerp;
    this.camera.startFollow(target, true, lerp, lerp);
    this.camera.setDeadzone(140, 80);
  }

  fadeIn(): void {
    this.camera.fadeIn(this.fadeDurationMs, 28, 21, 18);
  }

  fadeOut(onComplete: () => void): void {
    this.camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onComplete);
    this.camera.fadeOut(this.fadeDurationMs, 28, 21, 18);
  }
}
