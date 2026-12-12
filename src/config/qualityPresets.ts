export type GraphicsQuality = 'high' | 'optimized';
export type TextSizePreset = 'normal' | 'large' | 'xlarge';
export type PlayMode = 'guided' | 'free';
export type CharacterId = 'minh_khoi' | 'thao_nguyen';

export interface UserSettings {
  graphicsQuality: GraphicsQuality;
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  muted: boolean;
  textSize: TextSizePreset;
  reducedMotion: boolean;
  playMode: PlayMode;
  touchControls: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  graphicsQuality: 'high',
  masterVolume: 0.8,
  bgmVolume: 0.6,
  sfxVolume: 0.85,
  muted: false,
  textSize: 'normal',
  reducedMotion: false,
  playMode: 'guided',
  touchControls: false,
};

export interface QualityPresetConfig {
  enableAmbientParticles: boolean;
  enableWaterAnimation: boolean;
  enableSunbeamsAndGlow: boolean;
  enableButterfliesAndBirds: boolean;
  enableWaterReflections: boolean;
  cameraLerp: number;
  fadeDurationMs: number;
}

export const QUALITY_PRESETS: Record<GraphicsQuality, QualityPresetConfig> = {
  high: {
    enableAmbientParticles: true,
    enableWaterAnimation: true,
    enableSunbeamsAndGlow: true,
    enableButterfliesAndBirds: true,
    enableWaterReflections: true,
    cameraLerp: 0.1,
    fadeDurationMs: 420,
  },
  optimized: {
    enableAmbientParticles: false,
    enableWaterAnimation: true,
    enableSunbeamsAndGlow: false,
    enableButterfliesAndBirds: false,
    enableWaterReflections: false,
    cameraLerp: 0.16,
    fadeDurationMs: 220,
  },
};

export const TEXT_SIZE_SCALE: Record<TextSizePreset, number> = {
  normal: 1.0,
  large: 1.15,
  xlarge: 1.3,
};

export const HUE_PALETTE = {
  vermilion: 0x9e2a2b,
  vermilionHex: '#9E2A2B',
  gold: 0xc99738,
  goldBright: 0xe0b85c,
  goldHex: '#C99738',
  goldBrightHex: '#E0B85C',
  jade: 0x3f6a58,
  jadeHex: '#3F6A58',
  ivory: 0xf4ecd8,
  ivoryHex: '#F4ECD8',
  riverBlue: 0x4a7c8c,
  riverBlueHex: '#4A7C8C',
  violet: 0x7d5e82,
  violetHex: '#7D5E82',
  darkWood: 0x3e2723,
  darkWoodHex: '#3E2723',
  shadow: 0x2b2d42,
} as const;
