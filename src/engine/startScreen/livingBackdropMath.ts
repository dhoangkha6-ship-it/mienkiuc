export interface CoverTransform {
  drawWidth: number;
  drawHeight: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

export interface ParallaxOffset {
  x: number;
  y: number;
}

export type StartFlowAction = 'resume_saved' | 'character_select';

/**
 * Computes distortion-free aspect-preserving cover framing with an optional
 * overscan bleed (so subtle mouse parallax never reveals viewport edges) and
 * a vertical anchor ratio (0 = top-aligned, 0.5 = centered, 1 = bottom-aligned).
 */
export function computeCoverTransform(
  viewportW: number,
  viewportH: number,
  assetW: number,
  assetH: number,
  bleedPx = 24,
  verticalAnchor = 0.5
): CoverTransform {
  const safeVw = Math.max(1, viewportW);
  const safeVh = Math.max(1, viewportH);
  const safeAw = Math.max(1, assetW);
  const safeAh = Math.max(1, assetH);

  const targetW = safeVw + bleedPx * 2;
  const targetH = safeVh + bleedPx * 2;
  const scale = Math.max(targetW / safeAw, targetH / safeAh);

  const drawWidth = safeAw * scale;
  const drawHeight = safeAh * scale;
  const offsetX = (safeVw - drawWidth) * 0.5;
  const clampedAnchor = Math.min(1, Math.max(0, verticalAnchor));
  const offsetY = (safeVh - drawHeight) * clampedAnchor;

  return {
    drawWidth,
    drawHeight,
    offsetX,
    offsetY,
    scale,
  };
}

/**
 * Seamlessly wraps an X coordinate across [-margin, span + margin) so drifting
 * clouds, birds, and falling petals loop continuously with zero jump.
 */
export function wrapHorizontal(x: number, span: number, margin: number): number {
  const safeSpan = Math.max(1, span);
  const safeMargin = Math.max(0, margin);
  const total = safeSpan + safeMargin * 2;
  const shifted = ((x + safeMargin) % total + total) % total;
  return shifted - safeMargin;
}

/**
 * Computes bounded, gentle pointer-driven parallax offset for a specific depth layer.
 * Returns {0, 0} when reducedMotion is enabled.
 */
export function computeParallaxOffset(
  pointerNormX: number,
  pointerNormY: number,
  maxShiftX: number,
  maxShiftY: number,
  depthFactor: number,
  reducedMotion: boolean
): ParallaxOffset {
  if (reducedMotion || depthFactor === 0) {
    return { x: 0, y: 0 };
  }
  const clampedX = Math.max(-1, Math.min(1, pointerNormX));
  const clampedY = Math.max(-1, Math.min(1, pointerNormY));
  return {
    x: -clampedX * maxShiftX * depthFactor,
    y: -clampedY * maxShiftY * depthFactor,
  };
}

/**
 * Multi-harmonic organic wind sway angle (in radians) for tree canopies and foliage.
 */
export function computeWindSwayAngle(
  timeSec: number,
  phase: number,
  amplitudeRad: number,
  reducedMotion: boolean
): number {
  if (reducedMotion) return 0;
  const primary = Math.sin(timeSec * 0.85 + phase);
  const secondary = Math.sin(timeSec * 1.9 + phase * 1.7) * 0.32;
  const gust = Math.sin(timeSec * 0.31 + phase * 0.5) * 0.25;
  return (primary * 0.65 + secondary + gust) * amplitudeRad;
}

/**
 * Smooth breathing alpha value for subtle water shimmer and sunbeam luminance.
 */
export function computeBreathingAlpha(
  timeSec: number,
  phase: number,
  minAlpha: number,
  maxAlpha: number,
  speedRadPerSec: number,
  reducedMotion: boolean
): number {
  const low = Math.max(0, Math.min(1, minAlpha));
  const high = Math.max(low, Math.min(1, maxAlpha));
  if (reducedMotion) {
    return (low + high) * 0.5;
  }
  const t = 0.5 + 0.5 * Math.sin(timeSec * speedRadPerSec + phase);
  return low + (high - low) * t;
}

/**
 * Ensures clicking "Bắt đầu hành trình" never overwrites or discards existing saved progress.
 */
export function resolveStartAction(hasSavedAdventure: boolean): StartFlowAction {
  return hasSavedAdventure ? 'resume_saved' : 'character_select';
}
