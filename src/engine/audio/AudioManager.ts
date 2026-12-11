import type { UserSettings } from '../../config/qualityPresets';
import { DEFAULT_USER_SETTINGS } from '../../config/qualityPresets';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private settings: UserSettings = { ...DEFAULT_USER_SETTINGS };

  applySettings(settings: UserSettings): void {
    this.settings = { ...settings };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playUIClick(): void {
    this.playTone(523.25, 0.08, 'sine', 0.12);
  }

  playDiscoveryChime(): void {
    this.playTone(587.33, 0.14, 'triangle', 0.16, 0);
    this.playTone(783.99, 0.18, 'triangle', 0.15, 0.09);
    this.playTone(1046.5, 0.28, 'sine', 0.14, 0.18);
  }

  playFootstep(): void {
    this.playTone(135 + Math.random() * 25, 0.04, 'triangle', 0.05);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    baseGain: number,
    delaySec = 0
  ): void {
    if (this.settings.muted) return;
    const gainLevel = baseGain * this.settings.masterVolume * this.settings.sfxVolume;
    if (gainLevel <= 0.001) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Bỏ qua an toàn trong môi trường headless không có thiết bị âm thanh
    }
  }
}

export const audioManager = new AudioManagerImpl();
