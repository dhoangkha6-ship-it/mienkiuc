import cloudsSheetUrl from '../../assets/images/hue_painterly_clouds_sheet_1797049040891.jpg';
import vistaUrl from '../../assets/images/hue_ngomon_authentic_16x9_1797050239896.jpg';
import {
  computeBreathingAlpha,
  computeCoverTransform,
  computeParallaxOffset,
  computeWindSwayAngle,
  wrapHorizontal,
} from './livingBackdropMath';

interface CloudSprite {
  canvas: HTMLCanvasElement;
  x: number;
  yRatio: number;
  scale: number;
  speedPx: number;
  alpha: number;
  depth: number;
}

interface BirdAgent {
  x: number;
  baseYRatio: number;
  speedPx: number;
  scale: number;
  wingPhase: number;
  wingFreq: number;
  bobAmp: number;
  depth: number;
}

interface ButterflyAgent {
  anchorXRatio: number;
  anchorYRatio: number;
  radiusX: number;
  radiusY: number;
  phase: number;
  speed: number;
  wingFreq: number;
  color: string;
  accent: string;
  scale: number;
}

interface SunMote {
  x: number;
  yRatio: number;
  radius: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface FallingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotSpeed: number;
  size: number;
  phase: number;
  kind: 'frangipani' | 'leaf';
}


/**
 * 9-Layer Living Background Engine for "MIỀN KÝ ỨC".
 *
 * LAYER 01 — SKY: Clear cerulean-to-morning-gold Hue sky with gentle solar warmth breath.
 * LAYER 02 — CLOUDS: Hand-painted clouds extracted with smooth luminance alpha, multi-speed drift.
 * LAYER 03 — DISTANT LANDSCAPE: Soft mountain mist drifting slowly across the far horizon.
 * LAYER 04 — ARCHITECTURE: High-res hand-painted Ngo Mon & Lau Ngu Phung (rock-solid, undistorted).
 * LAYER 05 — VEGETATION: Hand-painted transparent PNG foliage flanking the gardens with wind sway.
 * LAYER 06 — WATER: Living Thai Dich lotus pond with ripples, shimmering reflection, koi, bobbing lotuses.
 * LAYER 07 — WILDLIFE: Gliding sky birds with soft wing-flaps & fluttering foreground butterflies.
 * LAYER 08 — FOREGROUND: Overhanging frangipani/flame boughs & lakeside reeds with gentle parallax sway.
 * LAYER 09 — ATMOSPHERE: Volumetric diagonal sunbeams, sparse golden light motes & drifting petals/leaves.
 */
export class LivingHueBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSec = 0;
  private width = 1920;
  private height = 1080;
  private destroyed = false;
  private reducedMotion = false;

  // Smoothly damped normalized pointer coordinates [-1, 1]
  private targetPointerX = 0;
  private targetPointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;

  // Loaded hand-painted raster assets
  private vistaImage: HTMLImageElement | null = null;
  private vistaFeatheredCanvas: HTMLCanvasElement | null = null;
  private clouds: CloudSprite[] = [];
  private birds: BirdAgent[] = [];
  private butterflies: ButterflyAgent[] = [];
  private motes: SunMote[] = [];
  private petals: FallingPetal[] = [];

  private readonly onResizeBound: () => void;
  private readonly onPointerMoveBound: (e: PointerEvent) => void;
  private readonly onPointerLeaveBound: () => void;
  private readonly motionMedia: MediaQueryList | null;
  private readonly onMotionMediaChangeBound: () => void;
  private userReducedMotion = false;

  constructor(container: HTMLElement, userReducedMotion = false) {
    this.userReducedMotion = userReducedMotion;
    this.motionMedia =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    this.reducedMotion = Boolean(userReducedMotion || this.motionMedia?.matches);

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'living-backdrop-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not initialize 2D context for LivingHueBackdrop');
    }
    this.ctx = ctx;

    this.onResizeBound = () => this.handleResize();
    this.onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
    this.onPointerLeaveBound = () => {
      this.targetPointerX = 0;
      this.targetPointerY = 0;
    };
    this.onMotionMediaChangeBound = () => {
      this.reducedMotion = Boolean(this.userReducedMotion || this.motionMedia?.matches);
    };

    window.addEventListener('resize', this.onResizeBound, { passive: true });
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerleave', this.onPointerLeaveBound, { passive: true });
    this.motionMedia?.addEventListener?.('change', this.onMotionMediaChangeBound);

    this.handleResize();
    this.initProceduralAgents();
    void this.loadAssets();
    this.startLoop();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerleave', this.onPointerLeaveBound);
    this.motionMedia?.removeEventListener?.('change', this.onMotionMediaChangeBound);
    this.canvas.remove();
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.reducedMotion) return;
    this.targetPointerX = (e.clientX / Math.max(1, this.width)) * 2 - 1;
    this.targetPointerY = (e.clientY / Math.max(1, this.height)) * 2 - 1;
  }

  private loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  private async loadAssets(): Promise<void> {
    const [vista, cloudSheet] = await Promise.all([
      this.loadImage(vistaUrl),
      this.loadImage(cloudsSheetUrl),
    ]);

    if (this.destroyed) return;

    if (vista) {
      this.vistaImage = vista;
      this.vistaFeatheredCanvas = this.createTopFeatheredVista(vista);
    }

    if (cloudSheet) {
      this.clouds = this.extractCloudSprites(cloudSheet);
    }
  }

  /**
   * Softly feathers the upper sky strip of the authentic Ngo Mon painting so it merges
   * invisibly into our expanded Layer 01 cerulean sky + drifting Layer 02 clouds.
   */
  private createTopFeatheredVista(img: HTMLImageElement): HTMLCanvasElement {
    const off = document.createElement('canvas');
    off.width = img.naturalWidth;
    off.height = img.naturalHeight;
    const octx = off.getContext('2d');
    if (!octx) return off;

    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = 'destination-in';
    const maskGrad = octx.createLinearGradient(0, 0, 0, off.height);
    maskGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    maskGrad.addColorStop(0.16, 'rgba(255,255,255,1)');
    maskGrad.addColorStop(1.0, 'rgba(255,255,255,1)');
    octx.fillStyle = maskGrad;
    octx.fillRect(0, 0, off.width, off.height);
    octx.globalCompositeOperation = 'source-over';
    return off;
  }

  /**
   * Extracts clean alpha-feathered cloud puffs from the black-backed painterly cloud sheet
   * with smooth edge feathering so clouds drift seamlessly across the blue sky.
   */
  private extractCloudSprites(sheet: HTMLImageElement): CloudSprite[] {
    const w = sheet.naturalWidth;
    const h = sheet.naturalHeight;

    const crops = [
      { sx: 0.13, sy: 0.14, sw: 0.37, sh: 0.37 },
      { sx: 0.45, sy: 0.05, sw: 0.42, sh: 0.41 },
      { sx: 0.04, sy: 0.46, sw: 0.27, sh: 0.22 },
      { sx: 0.72, sy: 0.36, sw: 0.25, sh: 0.20 },
      { sx: 0.07, sy: 0.49, sw: 0.86, sh: 0.40 },
    ];

    const cutCanvases = crops.map((crop) => {
      const cw = Math.max(32, Math.round(w * crop.sw));
      const ch = Math.max(32, Math.round(h * crop.sh));
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const cctx = c.getContext('2d');
      if (!cctx) return c;

      cctx.drawImage(
        sheet,
        Math.round(w * crop.sx),
        Math.round(h * crop.sy),
        cw,
        ch,
        0,
        0,
        cw,
        ch
      );

      // Convert black backdrop to clean alpha using luminance, tinted luminous warm ivory
      const imgData = cctx.getImageData(0, 0, cw, ch);
      const data = imgData.data;
      for (let py = 0; py < ch; py += 1) {
        const ny = (py / Math.max(1, ch - 1)) * 2 - 1;
        for (let px = 0; px < cw; px += 1) {
          const nx = (px / Math.max(1, cw - 1)) * 2 - 1;
          const idx = (py * cw + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const normalized = Math.max(0, (luma - 18) / 215);
          // Smooth elliptical edge feather so crop boundaries are 100% invisible
          const edgeDist = Math.hypot(nx * 0.96, ny * 0.96);
          const edgeFade = Math.max(0, Math.min(1, (1.02 - edgeDist) / 0.22));
          const alpha = Math.min(1, Math.pow(normalized, 1.15) * edgeFade);
          data[idx] = 255;
          data[idx + 1] = 252;
          data[idx + 2] = 244;
          data[idx + 3] = Math.round(alpha * 255);
        }
      }
      cctx.putImageData(imgData, 0, 0);
      return c;
    });

    const span = Math.max(1600, this.width);
    return [
      {
        canvas: cutCanvases[4],
        x: span * 0.12,
        yRatio: 0.19,
        scale: 0.56,
        speedPx: 9.5,
        alpha: 0.56,
        depth: 0.18,
      },
      {
        canvas: cutCanvases[0],
        x: span * 0.24,
        yRatio: 0.04,
        scale: 0.64,
        speedPx: 15.5,
        alpha: 0.78,
        depth: 0.28,
      },
      {
        canvas: cutCanvases[1],
        x: span * 0.72,
        yRatio: 0.03,
        scale: 0.70,
        speedPx: 19.0,
        alpha: 0.74,
        depth: 0.34,
      },
      {
        canvas: cutCanvases[2],
        x: span * 0.88,
        yRatio: 0.16,
        scale: 0.56,
        speedPx: 12.5,
        alpha: 0.64,
        depth: 0.22,
      },
      {
        canvas: cutCanvases[3],
        x: span * 0.50,
        yRatio: 0.13,
        scale: 0.54,
        speedPx: 14.0,
        alpha: 0.58,
        depth: 0.25,
      },
    ];
  }

  private initProceduralAgents(): void {
    const span = Math.max(1440, this.width);

    // LAYER 07a — Soaring birds across the clear morning sky
    this.birds = [
      { x: span * 0.16, baseYRatio: 0.15, speedPx: 32, scale: 0.95, wingPhase: 0.2, wingFreq: 5.2, bobAmp: 7, depth: 0.35 },
      { x: span * 0.19, baseYRatio: 0.175, speedPx: 30, scale: 0.78, wingPhase: 1.5, wingFreq: 5.5, bobAmp: 6, depth: 0.32 },
      { x: span * 0.22, baseYRatio: 0.14, speedPx: 33, scale: 0.7, wingPhase: 2.8, wingFreq: 5.0, bobAmp: 5, depth: 0.30 },
      { x: span * 0.72, baseYRatio: 0.21, speedPx: 24, scale: 0.62, wingPhase: 0.9, wingFreq: 4.8, bobAmp: 5, depth: 0.24 },
      { x: span * 0.76, baseYRatio: 0.195, speedPx: 25, scale: 0.55, wingPhase: 2.3, wingFreq: 5.1, bobAmp: 4, depth: 0.22 },
    ];

    // LAYER 07b — Delicate foreground butterflies fluttering near lotus & blossoms
    this.butterflies = [
      {
        anchorXRatio: 0.15,
        anchorYRatio: 0.84,
        radiusX: 52,
        radiusY: 22,
        phase: 0.4,
        speed: 0.58,
        wingFreq: 11.5,
        color: '#f5d27a',
        accent: '#c9882f',
        scale: 1.0,
      },
      {
        anchorXRatio: 0.84,
        anchorYRatio: 0.83,
        radiusX: 48,
        radiusY: 20,
        phase: 2.9,
        speed: 0.52,
        wingFreq: 12.2,
        color: '#f7d8e6',
        accent: '#a9729e',
        scale: 0.92,
      },
    ];

    // LAYER 08a — Sparse golden sunlight pollen motes
    this.motes = Array.from({ length: 16 }, (_, idx) => ({
      x: ((idx * 173) % span),
      yRatio: 0.12 + ((idx * 0.057) % 0.72),
      radius: 1.4 + (idx % 3) * 0.65,
      vx: 6 + (idx % 4) * 3.2,
      vy: -3.5 - (idx % 3) * 1.8,
      phase: idx * 0.9,
      alpha: 0.22 + (idx % 4) * 0.08,
    }));

    // LAYER 09b — Occasional gently drifting frangipani petals & tiny leaves
    this.petals = Array.from({ length: 6 }, (_, idx) => ({
      x: ((idx * 317) % span),
      y: ((idx * 191) % 900),
      vx: -14 - (idx % 3) * 6,
      vy: 15 + (idx % 4) * 4,
      rot: idx * 1.1,
      rotSpeed: 0.65 + (idx % 3) * 0.3,
      size: 4.5 + (idx % 3) * 1.4,
      phase: idx * 1.4,
      kind: idx % 2 === 0 ? 'frangipani' : 'leaf',
    }));
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    // Smooth exponential damping for mouse parallax (never jerky)
    const damp = 1 - Math.exp(-dt * 4.5);
    this.smoothPointerX += (this.targetPointerX - this.smoothPointerX) * damp;
    this.smoothPointerY += (this.targetPointerY - this.smoothPointerY) * damp;

    if (this.reducedMotion) return;

    this.elapsedSec += dt;
    const span = this.width;

    for (const cloud of this.clouds) {
      const margin = cloud.canvas.width * cloud.scale * 0.65 + 120;
      cloud.x = wrapHorizontal(cloud.x + cloud.speedPx * dt, span, margin);
    }

    for (const bird of this.birds) {
      bird.x = wrapHorizontal(bird.x + bird.speedPx * dt, span, 140);
    }

    for (const mote of this.motes) {
      mote.x = wrapHorizontal(mote.x + mote.vx * dt, span, 40);
      mote.yRatio += (mote.vy * dt) / Math.max(400, this.height);
      if (mote.yRatio < 0.04) mote.yRatio = 0.88;
    }

    for (const petal of this.petals) {
      const sway = Math.sin(this.elapsedSec * 1.3 + petal.phase) * 14;
      petal.x = wrapHorizontal(petal.x + (petal.vx + sway) * dt, span, 80);
      petal.y += petal.vy * dt;
      petal.rot += petal.rotSpeed * dt;
      if (petal.y > this.height + 40) {
        petal.y = -30;
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = this.elapsedSec;

    // -------------------------------------------------------------------------
    // LAYER 01 — SKY (Clear azure-to-warm-morning-gold Hue sky + solar glow)
    // -------------------------------------------------------------------------
    const skyGrad = ctx.createLinearGradient(0, 0, w * 0.25, h * 0.68);
    skyGrad.addColorStop(0.0, '#4f9be0');
    skyGrad.addColorStop(0.32, '#7bc0ee');
    skyGrad.addColorStop(0.64, '#bce2f5');
    skyGrad.addColorStop(1.0, '#f4eed5');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm golden sun glow in the upper-right sky
    const sunAlpha = computeBreathingAlpha(t, 0.2, 0.26, 0.40, 0.34, this.reducedMotion);
    const sunX = w * 0.84;
    const sunY = h * 0.16;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.max(w, h) * 0.56);
    sunGlow.addColorStop(0.0, `rgba(255, 248, 214, ${sunAlpha.toFixed(3)})`);
    sunGlow.addColorStop(0.45, `rgba(255, 236, 178, ${(sunAlpha * 0.45).toFixed(3)})`);
    sunGlow.addColorStop(1.0, 'rgba(255, 236, 178, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // -------------------------------------------------------------------------
    // LAYER 02 — CLOUDS (Multi-depth hand-painted drifting clouds)
    // -------------------------------------------------------------------------
    for (const cloud of this.clouds) {
      const p = computeParallaxOffset(this.smoothPointerX, this.smoothPointerY, 18, 8, cloud.depth, this.reducedMotion);
      const cw = cloud.canvas.width * cloud.scale * (w / 1440);
      const ch = cloud.canvas.height * cloud.scale * (w / 1440);
      const drawX = cloud.x + p.x - cw * 0.5;
      const drawY = cloud.yRatio * h + p.y;
      ctx.save();
      ctx.globalAlpha = cloud.alpha;
      ctx.drawImage(cloud.canvas, drawX, drawY, cw, ch);
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // LAYER 03 — DISTANT LANDSCAPE (Gentle misty mountain haze drift)
    // -------------------------------------------------------------------------
    const mistParallax = computeParallaxOffset(this.smoothPointerX, this.smoothPointerY, 10, 4, 0.16, this.reducedMotion);
    const mistShift = this.reducedMotion ? 0 : Math.sin(t * 0.18) * 28;
    const mistGrad = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.56);
    mistGrad.addColorStop(0.0, 'rgba(232, 244, 245, 0)');
    mistGrad.addColorStop(0.55, 'rgba(239, 246, 238, 0.22)');
    mistGrad.addColorStop(1.0, 'rgba(239, 246, 238, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(-40 + mistParallax.x + mistShift, h * 0.34, w + 80, h * 0.24);

    // -------------------------------------------------------------------------
    // LAYER 04 — ARCHITECTURE (Authentic symmetrical Ngo Mon & Lau Ngu Phung)
    // -------------------------------------------------------------------------
    // Strictly rock-solid: zero shaking, zero zoom, zero distortion.
    // Anchored cleanly to full 16:9 coverage with a slight 4.5% downward shift
    // (trimming only empty bottom curb dust) so the morning sky opens up above
    // Lau Ngu Phung for drifting clouds & soaring birds while keeping the entire
    // monument, stone balustrades, and ceremonial bridge 100% intact.
    const vistaSource = this.vistaFeatheredCanvas ?? this.vistaImage;
    if (vistaSource) {
      const aw = vistaSource instanceof HTMLCanvasElement ? vistaSource.width : vistaSource.naturalWidth;
      const ah = vistaSource instanceof HTMLCanvasElement ? vistaSource.height : vistaSource.naturalHeight;
      const tf = computeCoverTransform(w, h, aw, ah, 0, 1.0);
      const drawX = tf.offsetX;
      const drawY = h - tf.drawHeight + Math.round(h * 0.045);
      ctx.drawImage(vistaSource, drawX, drawY, tf.drawWidth, tf.drawHeight);
    }

    // -------------------------------------------------------------------------
    // LAYER 05 — WILDLIFE (Gliding sky birds & gentle garden-edge butterflies)
    // -------------------------------------------------------------------------
    this.renderBirds(h, t);
    this.renderButterflies(w, h, t);

    // -------------------------------------------------------------------------
    // LAYER 07 — FOREGROUND (Root-anchored overhanging botanical boughs)
    // -------------------------------------------------------------------------
    this.renderCornerBoughs(w, h, t);

    // -------------------------------------------------------------------------
    // LAYER 08 — ATMOSPHERE (Soft golden sunbeams, sparse motes, drifting petals)
    // -------------------------------------------------------------------------
    this.renderAtmosphere(w, h, t);
  }

  /**
   * Renders delicate, painterly frangipani & imperial garden boughs anchored
   * strictly OFF-SCREEN at their branch roots so they never clip, show rectangular
   * borders, or detach from the viewport edge during gentle breeze sway.
   */
  private renderCornerBoughs(w: number, h: number, t: number): void {
    const ctx = this.ctx;
    const scale = Math.min(w / 1920, h / 1080);

    const drawPainterlyLeaf = (
      x: number,
      y: number,
      angle: number,
      rx: number,
      ry: number,
      darkHex: string,
      midHex: string,
      tipHex: string
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(-rx, -ry * 0.4, rx, ry * 0.6);
      grad.addColorStop(0.0, darkHex);
      grad.addColorStop(0.58, midHex);
      grad.addColorStop(1.0, tipHex);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-rx, 0);
      ctx.quadraticCurveTo(0, -ry * 1.15, rx, 0);
      ctx.quadraticCurveTo(0, ry * 1.15, -rx, 0);
      ctx.closePath();
      ctx.fill();

      // Delicate sunlit rim & central midrib vein
      ctx.strokeStyle = 'rgba(244, 250, 212, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.88, 0);
      ctx.quadraticCurveTo(0, -ry * 0.08, rx * 0.86, 0);
      ctx.stroke();
      ctx.restore();
    };

    const drawFrangipaniBlossom = (x: number, y: number, s: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.shadowColor = 'rgba(26, 48, 36, 0.28)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      for (let p = 0; p < 5; p += 1) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5 + 0.18);
        const pGrad = ctx.createRadialGradient(2, 0, 1, 10, 0, 14);
        pGrad.addColorStop(0.0, '#f4c553');
        pGrad.addColorStop(0.32, '#fff5d8');
        pGrad.addColorStop(1.0, '#fffdf7');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.ellipse(9.5, 0, 9.8, 5.4, 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#e8b339';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Top-right sunlit frangipani bough anchored permanently off-screen at (w + 28, -20)
    const swayR = computeWindSwayAngle(t, 0.4, 0.015, this.reducedMotion);
    ctx.save();
    ctx.translate(w + 28 * scale, -20 * scale);
    ctx.rotate(swayR);
    ctx.scale(scale, scale);
    ctx.shadowColor = 'rgba(20, 42, 34, 0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;

    ctx.strokeStyle = '#533f2e';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-78, 34, -148, 66, -242, 82);
    ctx.stroke();

    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-98, 42);
    ctx.bezierCurveTo(-136, 78, -172, 114, -214, 134);
    ctx.stroke();

    const leafSpecs = [
      { x: -72, y: 24, a: 2.65, rx: 48, ry: 16, d: '#284a38', m: '#3c6a4e', l: '#679464' },
      { x: -110, y: 54, a: 2.22, rx: 52, ry: 17, d: '#2e5540', m: '#467655', l: '#79a76e' },
      { x: -158, y: 66, a: 2.86, rx: 54, ry: 17, d: '#355f46', m: '#52835d', l: '#8ab878' },
      { x: -198, y: 80, a: 2.48, rx: 48, ry: 15, d: '#2c513d', m: '#427051', l: '#74a26b' },
      { x: -244, y: 82, a: 2.95, rx: 42, ry: 13, d: '#3e6e4f', m: '#619366', l: '#9bc482' },
      { x: -150, y: 102, a: 2.15, rx: 44, ry: 14, d: '#335d45', m: '#4c7c59', l: '#80ae73' },
      { x: -194, y: 126, a: 2.42, rx: 46, ry: 14, d: '#3e6e4f', m: '#609265', l: '#98c280' },
      { x: -222, y: 138, a: 2.68, rx: 36, ry: 12, d: '#497b56', m: '#6ea16e', l: '#a6ce8c' },
      { x: -42, y: 56, a: 1.92, rx: 44, ry: 14, d: '#254635', m: '#39654b', l: '#628e61' },
      { x: -82, y: 88, a: 1.78, rx: 42, ry: 13, d: '#305741', m: '#4a7a58', l: '#7ca970' },
    ];
    for (let i = 0; i < leafSpecs.length; i += 1) {
      const lf = leafSpecs[i];
      const leafFlutter = this.reducedMotion ? 0 : Math.sin(t * 1.45 + i * 0.9) * 0.03;
      drawPainterlyLeaf(lf.x, lf.y, lf.a + leafFlutter, lf.rx, lf.ry, lf.d, lf.m, lf.l);
    }

    const blossoms = [
      { x: -124, y: 48, s: 1.06 },
      { x: -178, y: 74, s: 0.96 },
      { x: -214, y: 118, s: 0.9 },
      { x: -88, y: 72, s: 0.86 },
      { x: -242, y: 92, s: 0.78 },
    ];
    for (const b of blossoms) {
      drawFrangipaniBlossom(b.x, b.y, b.s);
    }
    ctx.restore();

    // Subtle top-left sunlit foliage accent anchored off-screen at (-24, -18)
    const swayL = computeWindSwayAngle(t, 2.3, 0.013, this.reducedMotion);
    ctx.save();
    ctx.translate(-24 * scale, -18 * scale);
    ctx.rotate(swayL);
    ctx.scale(scale, scale);
    ctx.shadowColor = 'rgba(20, 42, 34, 0.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    ctx.strokeStyle = '#4d3b2d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(60, 26, 114, 48, 174, 58);
    ctx.stroke();

    const leftLeaves = [
      { x: 52, y: 20, a: 0.45, rx: 44, ry: 14, d: '#284a38', m: '#3e6c50', l: '#6b9867' },
      { x: 96, y: 42, a: 0.62, rx: 46, ry: 14, d: '#315942', m: '#4c7b59', l: '#7eab72' },
      { x: 142, y: 52, a: 0.34, rx: 44, ry: 13, d: '#3a664a', m: '#5a8b63', l: '#8fb97b' },
      { x: 176, y: 60, a: 0.2, rx: 36, ry: 11, d: '#447453', m: '#679a6b', l: '#9ec786' },
      { x: 64, y: 56, a: 1.05, rx: 38, ry: 12, d: '#2c513d', m: '#447254', l: '#73a06a' },
    ];
    for (let i = 0; i < leftLeaves.length; i += 1) {
      const lf = leftLeaves[i];
      const flutter = this.reducedMotion ? 0 : Math.sin(t * 1.35 + i * 1.1) * 0.026;
      drawPainterlyLeaf(lf.x, lf.y, lf.a + flutter, lf.rx, lf.ry, lf.d, lf.m, lf.l);
    }
    drawFrangipaniBlossom(118, 46, 0.82);
    ctx.restore();
  }


  private renderBirds(h: number, t: number): void {
    const ctx = this.ctx;
    for (const bird of this.birds) {
      const p = computeParallaxOffset(this.smoothPointerX, this.smoothPointerY, 14, 6, bird.depth, this.reducedMotion);
      const bx = bird.x + p.x;
      const by =
        bird.baseYRatio * h +
        p.y +
        (this.reducedMotion ? 0 : Math.sin(t * 0.9 + bird.wingPhase) * bird.bobAmp);
      const flap = this.reducedMotion ? 0.25 : Math.sin(t * bird.wingFreq + bird.wingPhase);
      const wingSpan = 11.5 * bird.scale;
      const wingLift = flap * 5.2 * bird.scale;

      ctx.save();
      ctx.translate(bx, by);
      // Soft dark underside + warm sunlit ivory wing crest (reads like graceful distant egrets)
      ctx.strokeStyle = 'rgba(42, 62, 82, 0.58)';
      ctx.lineWidth = Math.max(1.3, 1.85 * bird.scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-wingSpan, -wingLift);
      ctx.quadraticCurveTo(-wingSpan * 0.45, -wingLift * 0.55 - 2.3 * bird.scale, 0, 0);
      ctx.quadraticCurveTo(wingSpan * 0.45, -wingLift * 0.55 - 2.3 * bird.scale, wingSpan, -wingLift);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 252, 240, 0.62)';
      ctx.lineWidth = Math.max(0.8, 1.05 * bird.scale);
      ctx.beginPath();
      ctx.moveTo(-wingSpan * 0.9, -wingLift - 0.9);
      ctx.quadraticCurveTo(-wingSpan * 0.45, -wingLift * 0.55 - 3.1 * bird.scale, 0, -0.9);
      ctx.quadraticCurveTo(wingSpan * 0.45, -wingLift * 0.55 - 3.1 * bird.scale, wingSpan * 0.9, -wingLift - 0.9);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderButterflies(w: number, h: number, t: number): void {
    const ctx = this.ctx;
    for (const bf of this.butterflies) {
      const p = computeParallaxOffset(this.smoothPointerX, this.smoothPointerY, 18, 10, 1.25, this.reducedMotion);
      const angle = this.reducedMotion ? bf.phase : t * bf.speed + bf.phase;
      const x = bf.anchorXRatio * w + Math.cos(angle) * bf.radiusX + p.x;
      const y = bf.anchorYRatio * h + Math.sin(angle * 2) * bf.radiusY + p.y;
      const wingScale = this.reducedMotion ? 0.7 : 0.25 + 0.75 * Math.abs(Math.sin(t * bf.wingFreq + bf.phase));

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(angle) * 0.22);
      ctx.scale(bf.scale, bf.scale);

      // Left & right translucent wings
      ctx.fillStyle = bf.color;
      ctx.strokeStyle = bf.accent;
      ctx.lineWidth = 0.8;

      ctx.beginPath();
      ctx.ellipse(-4.5 * wingScale, -1.5, 5.2 * wingScale, 3.6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(4.5 * wingScale, -1.5, 5.2 * wingScale, 3.6, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-3.2 * wingScale, 2.8, 3.4 * wingScale, 2.4, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(3.2 * wingScale, 2.8, 3.4 * wingScale, 2.4, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private renderAtmosphere(w: number, h: number, t: number): void {
    const ctx = this.ctx;

    // 1. Soft diagonal golden sunbeams filtering from upper-right foliage
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rays = [
      { xTop: w * 0.88, width: w * 0.14, phase: 0.0 },
      { xTop: w * 0.76, width: w * 0.10, phase: 1.8 },
      { xTop: w * 0.96, width: w * 0.12, phase: 3.1 },
    ];
    for (const ray of rays) {
      const rayAlpha = computeBreathingAlpha(t, ray.phase, 0.04, 0.11, 0.38, this.reducedMotion);
      const grad = ctx.createLinearGradient(ray.xTop, 0, ray.xTop - w * 0.34, h * 0.72);
      grad.addColorStop(0.0, `rgba(255, 245, 206, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(255, 238, 186, ${(rayAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1.0, 'rgba(255, 238, 186, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ray.xTop - ray.width * 0.3, 0);
      ctx.lineTo(ray.xTop + ray.width * 0.45, 0);
      ctx.lineTo(ray.xTop - w * 0.28 + ray.width * 0.9, h * 0.76);
      ctx.lineTo(ray.xTop - w * 0.38, h * 0.76);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Sparse sunlit floating motes
    for (const mote of this.motes) {
      const alpha = computeBreathingAlpha(t, mote.phase, mote.alpha * 0.35, mote.alpha, 1.35, this.reducedMotion);
      ctx.fillStyle = `rgba(255, 247, 214, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.yRatio * h, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Occasional drifting frangipani petals & small leaves
    if (!this.reducedMotion) {
      for (const petal of this.petals) {
        ctx.save();
        ctx.translate(petal.x, petal.y);
        ctx.rotate(petal.rot);
        if (petal.kind === 'frangipani') {
          ctx.fillStyle = 'rgba(255, 250, 235, 0.82)';
          ctx.beginPath();
          ctx.ellipse(0, 0, petal.size, petal.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(241, 198, 92, 0.75)';
          ctx.beginPath();
          ctx.arc(-petal.size * 0.35, 0, petal.size * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(126, 168, 114, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, petal.size * 1.1, petal.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}
