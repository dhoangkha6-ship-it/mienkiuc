import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBreathingAlpha,
  computeCoverTransform,
  computeParallaxOffset,
  computeWindSwayAngle,
  resolveStartAction,
  wrapHorizontal,
} from '../src/engine/startScreen/livingBackdropMath';

test('computeCoverTransform preserves exact 16:9 aspect ratio with full viewport coverage and overscan bleed', () => {
  const tf = computeCoverTransform(1440, 900, 1920, 1080, 20, 0.5);
  const aspectRatio = tf.drawWidth / tf.drawHeight;
  assert.ok(Math.abs(aspectRatio - 16 / 9) < 1e-6);
  assert.ok(tf.drawWidth >= 1440 + 40);
  assert.ok(tf.drawHeight >= 900 + 40);
  assert.ok(tf.offsetX <= -20);
  assert.ok(tf.offsetY <= -20);
});

test('wrapHorizontal seamlessly wraps coordinates past right and left boundaries', () => {
  const wrappedRight = wrapHorizontal(1980, 1920, 100);
  assert.equal(wrappedRight, 1980);

  const wrappedOverflow = wrapHorizontal(2030, 1920, 100);
  assert.equal(wrappedOverflow, -90);

  const wrappedLeft = wrapHorizontal(-120, 1920, 100);
  assert.equal(wrappedLeft, 2000);
});

test('computeParallaxOffset clamps pointer values and zeroes out in reducedMotion mode', () => {
  const normal = computeParallaxOffset(2.5, -3.0, 12, 8, 0.5, false);
  assert.equal(normal.x, -6);
  assert.equal(normal.y, 4);

  const reduced = computeParallaxOffset(0.8, 0.5, 12, 8, 1.0, true);
  assert.deepEqual(reduced, { x: 0, y: 0 });
});

test('computeWindSwayAngle stays organic, bounded, and static when reducedMotion is active', () => {
  assert.equal(computeWindSwayAngle(4.2, 1.0, 0.03, true), 0);
  for (let t = 0; t < 20; t += 0.37) {
    const angle = computeWindSwayAngle(t, 0.8, 0.03, false);
    assert.ok(Math.abs(angle) <= 0.03 * 1.25);
  }
});

test('computeBreathingAlpha stays within configured [minAlpha, maxAlpha] range', () => {
  const mid = computeBreathingAlpha(1.2, 0, 0.2, 0.6, 0.5, true);
  assert.ok(Math.abs(mid - 0.4) < 1e-6);

  for (let t = 0; t < 15; t += 0.5) {
    const a = computeBreathingAlpha(t, 0.4, 0.15, 0.55, 0.7, false);
    assert.ok(a >= 0.15 - 1e-6 && a <= 0.55 + 1e-6);
  }
});

test('resolveStartAction preserves existing saved progress instead of overwriting it', () => {
  assert.equal(resolveStartAction(true), 'resume_saved');
  assert.equal(resolveStartAction(false), 'character_select');
});
