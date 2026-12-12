import type { UserSettings } from '../../config/qualityPresets';
import { DEFAULT_USER_SETTINGS } from '../../config/qualityPresets';

export type FootstepSurface = 'courtyard' | 'stone' | 'bridge' | 'garden';

/**
 * Hệ thống Âm thanh Môi trường Không gian & Hiệu ứng Web Audio gốc:
 * - Tổng hợp nguyên bản 100% bằng Web Audio API (nhẹ nhàng, không giật mình khi mở game).
 * - Âm thanh môi trường theo vị trí thực tế trong Hoàng cung Huế:
 *   + Gió thoảng & lá cây xào xạc nhẹ.
 *   + Tiếng chim buổi sáng (hót rải rác tự nhiên).
 *   + Tiếng nước gợn sóng khẽ tăng dần khi nhân vật tiến gần Hồ Thái Dịch / Hậu hồ / Vườn Cơ Hạ.
 *   + Tiếng xôn xao tham quan rất dịu ở xa khi lại gần cụm khách du lịch / học sinh.
 *   + Tiếng bước chân phân biệt bề mặt: sân gạch, đường đá xanh, cầu gỗ/đá, và thảm cỏ vườn.
 * - Điều khiển qua bảng Cài đặt / Tạm dừng (không gắn nút âm thanh trên trang chủ).
 */
class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private settings: UserSettings = { ...DEFAULT_USER_SETTINGS };
  private ambientRunning = false;
  private ambientTimers: number[] = [];

  private windGainNode: GainNode | null = null;
  private windSourceNode: AudioBufferSourceNode | null = null;
  private waterGainNode: GainNode | null = null;
  private waterSourceNode: AudioBufferSourceNode | null = null;
  private murmurGainNode: GainNode | null = null;
  private murmurSourceNode: AudioBufferSourceNode | null = null;

  private waterProximityFactor = 0; // 0..1
  private crowdProximityFactor = 0; // 0..1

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
      this.startSpatialBeds(ctx);
    }

    // Chim hót buổi sớm rải rác nhẹ nhàng (mỗi 7.5–10.5 giây)
    const birdTimer = window.setInterval(() => {
      if (!this.ambientRunning) return;
      if (Math.random() < 0.78) {
        this.playMorningBirdChirp();
      }
    }, 8200);

    // Âm hưởng đàn tranh ngũ cung Huế rất dịu (mỗi 6.5 giây)
    const zitherTimer = window.setInterval(() => {
      if (!this.ambientRunning) return;
      this.playHuePentatonicPluck();
    }, 6500);

    this.ambientTimers.push(birdTimer, zitherTimer);
  }

  public stopAmbientSoundscape(): void {
    this.ambientRunning = false;
    for (const t of this.ambientTimers) {
      window.clearInterval(t);
    }
    this.ambientTimers = [];
    for (const src of [this.windSourceNode, this.waterSourceNode, this.murmurSourceNode]) {
      try {
        src?.stop();
      } catch {
        // ignore if already stopped
      }
    }
    this.windSourceNode = null;
    this.windGainNode = null;
    this.waterSourceNode = null;
    this.waterGainNode = null;
    this.murmurSourceNode = null;
    this.murmurGainNode = null;
  }

  /**
   * Cập nhật âm thanh môi trường theo khoảng cách tới mặt hồ & số NPC ở gần.
   */
  public updateSpatialAmbience(distToWaterPx: number, nearbyNpcCount: number): void {
    const waterProx = Math.max(0, Math.min(1, 1 - distToWaterPx / 520));
    const crowdProx = Math.max(0, Math.min(1, nearbyNpcCount / 5));
    if (
      Math.abs(waterProx - this.waterProximityFactor) < 0.04 &&
      Math.abs(crowdProx - this.crowdProximityFactor) < 0.04
    ) {
      return;
    }
    this.waterProximityFactor = waterProx;
    this.crowdProximityFactor = crowdProx;
    this.updateAmbientGain();
  }

  private startSpatialBeds(ctx: AudioContext): void {
    try {
      const bufferSize = ctx.sampleRate * 3;
      const brownBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = brownBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.65;
      }

      // 1. Gió nhẹ & lá cây xào xạc (mềm mại, không gắt)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = brownBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 330;
      windFilter.Q.value = 0.85;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();
      this.windSourceNode = windSrc;
      this.windGainNode = windGain;

      // 2. Tiếng nước hồ lăn tăn theo khoảng cách (bandpass cao hơn + dịu)
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = brownBuffer;
      waterSrc.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 880;
      waterFilter.Q.value = 1.4;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.0001;
      waterSrc.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(ctx.destination);
      waterSrc.start();
      this.waterSourceNode = waterSrc;
      this.waterGainNode = waterGain;

      // 3. Tiếng du khách trò chuyện rất xa (lowpass ấm, cực nhỏ)
      const murmurSrc = ctx.createBufferSource();
      murmurSrc.buffer = brownBuffer;
      murmurSrc.loop = true;
      const murmurFilter = ctx.createBiquadFilter();
      murmurFilter.type = 'bandpass';
      murmurFilter.frequency.value = 510;
      murmurFilter.Q.value = 2.2;
      const murmurGain = ctx.createGain();
      murmurGain.gain.value = 0.0001;
      murmurSrc.connect(murmurFilter);
      murmurFilter.connect(murmurGain);
      murmurGain.connect(ctx.destination);
      murmurSrc.start();
      this.murmurSourceNode = murmurSrc;
      this.murmurGainNode = murmurGain;

      // Tăng âm lượng êm ái sau khi khởi tạo (không đột ngột to khi vào game)
      this.updateAmbientGain();
    } catch {
      // Trình duyệt chưa mở khóa âm thanh trước tương tác đầu tiên
    }
  }

  private getAmbientGainLevel(): number {
    if (this.settings.muted) return 0;
    return this.settings.masterVolume * this.settings.bgmVolume;
  }

  private updateAmbientGain(): void {
    if (!this.ctx) return;
    const base = this.getAmbientGainLevel();
    const now = this.ctx.currentTime;
    if (this.windGainNode) {
      this.windGainNode.gain.setTargetAtTime(base * 0.065, now, 0.35);
    }
    if (this.waterGainNode) {
      this.waterGainNode.gain.setTargetAtTime(base * 0.075 * this.waterProximityFactor, now, 0.35);
    }
    if (this.murmurGainNode) {
      this.murmurGainNode.gain.setTargetAtTime(base * 0.032 * this.crowdProximityFactor, now, 0.45);
    }
  }

  private playMorningBirdChirp(): void {
    const level = this.getAmbientGainLevel();
    if (level <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    try {
      const now = ctx.currentTime;
      const pulses = Math.random() > 0.45 ? 2 : 1;
      for (let i = 0; i < pulses; i++) {
        const start = now + i * 0.16;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const baseFreq = 2450 + Math.random() * 680;
        osc.frequency.setValueAtTime(baseFreq, start);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.22, start + 0.07);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.93, start + 0.14);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, level * 0.028), start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.18);
      }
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
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, level * 0.032), now + 0.025);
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
    this.playTone(523.25, 0.08, 'sine', 0.1);
  }

  playDiscoveryChime(): void {
    this.playTone(587.33, 0.14, 'triangle', 0.14, 0);
    this.playTone(783.99, 0.18, 'triangle', 0.13, 0.09);
    this.playTone(1046.5, 0.28, 'sine', 0.12, 0.18);
  }

  playFootstep(surface: FootstepSurface = 'stone'): void {
    switch (surface) {
      case 'bridge':
        // Tiếng bước trên cầu đá/gỗ hơi vang ấm
        this.playTone(175 + Math.random() * 25, 0.055, 'triangle', 0.048);
        break;
      case 'garden':
        // Bước chân trên cỏ/đất vườn mềm và trầm
        this.playTone(95 + Math.random() * 18, 0.045, 'sine', 0.036);
        break;
      case 'courtyard':
        // Sân gạch Bát Tràng khô gọn
        this.playTone(158 + Math.random() * 26, 0.036, 'triangle', 0.044);
        break;
      case 'stone':
      default:
        // Đường lát đá thanh
        this.playTone(135 + Math.random() * 22, 0.04, 'triangle', 0.044);
        break;
    }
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
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainLevel), now + 0.014);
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
