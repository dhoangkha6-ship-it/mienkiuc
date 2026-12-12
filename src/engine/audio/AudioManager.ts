import type { UserSettings } from '../../config/qualityPresets';
import { DEFAULT_USER_SETTINGS } from '../../config/qualityPresets';

/**
 * Hệ thống Âm thanh Môi trường & Hiệu ứng Web Audio gốc (Phase 11):
 * - Hoàn toàn tổng hợp nguyên bản bằng Web Audio API (không phụ thuộc tệp âm thanh ngoài hay vi phạm bản quyền).
 * - Tái hiện không gian di sản Huế: tiếng gió thoảng nhẹ, chim hót buổi sớm, tiếng nước khẽ và
 *   âm sắc ngũ cung Việt Nam (Hò – Xự – Xang – Xê – Cống) gợi âm hưởng đàn tranh cung đình.
 */
class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private settings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  private ambientRunning = false;
  private ambientTimers: number[] = [];
  private windGainNode: GainNode | null = null;
  private windSourceNode: AudioBufferSourceNode | null = null;

  applySettings(settings: UserSettings): void {
    this.settings = { ...settings };
    this.updateAmbientGain();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

  public startAmbientSoundscape(): void {
    if (this.ambientRunning || typeof window === 'undefined') return;
    this.ambientRunning = true;

    const ctx = this.ensureContext();
    if (ctx) {
      this.startGentleWindAndWater(ctx);
    }

    // Chim hót buổi sớm định kỳ (mỗi 7–11 giây)
    const birdTimer = window.setInterval(() => {
      if (!this.ambientRunning) return;
      this.playMorningBirdChirp();
    }, 8500);

    // Giai điệu ngũ cung Huế nhẹ nhàng (mỗi 5.5 giây)
    const zitherTimer = window.setInterval(() => {
      if (!this.ambientRunning) return;
      this.playHuePentatonicPluck();
    }, 5500);

    this.ambientTimers.push(birdTimer, zitherTimer);
  }

  public stopAmbientSoundscape(): void {
    this.ambientRunning = false;
    for (const t of this.ambientTimers) {
      window.clearInterval(t);
    }
    this.ambientTimers = [];
    try {
      this.windSourceNode?.stop();
    } catch {
      // ignore if already stopped
    }
    this.windSourceNode = null;
    this.windGainNode = null;
  }

  private startGentleWindAndWater(ctx: AudioContext): void {
    try {
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.8;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = this.getAmbientGainLevel() * 0.09;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.windSourceNode = source;
      this.windGainNode = gain;
    } catch {
      // Trình duyệt chưa cho phép phát âm thanh trước khi người dùng tương tác
    }
  }

  private getAmbientGainLevel(): number {
    if (this.settings.muted) return 0;
    return this.settings.masterVolume * this.settings.bgmVolume;
  }

  private updateAmbientGain(): void {
    if (this.windGainNode && this.ctx) {
      this.windGainNode.gain.setTargetAtTime(
        this.getAmbientGainLevel() * 0.09,
        this.ctx.currentTime,
        0.15
      );
    }
  }

  private playMorningBirdChirp(): void {
    const level = this.getAmbientGainLevel();
    if (level <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const baseFreq = 2500 + Math.random() * 650;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.18);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, level * 0.035), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // ignore
    }
  }

  private playHuePentatonicPluck(): void {
    const level = this.getAmbientGainLevel();
    if (level <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    // Thang âm ngũ cung Huế (C4, D4, E4, G4, A4, C5, D5)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    const freq = scale[Math.floor(Math.random() * scale.length)];

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, level * 0.045), now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    } catch {
      // ignore
    }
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
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainLevel), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Bỏ qua nếu Web Audio chưa mở khóa trên trình duyệt headless
    }
  }
}

export const audioManager = new AudioManagerImpl();
