import { describe, expect, it } from 'vitest';
import {
  PROFILE_BED_Y,
  PROFILE_X_LEFT,
  PROFILE_X_RIGHT,
  computeJumpIntensity,
  computeLocalSpeed,
  computeProfileGeometry,
  computeSurfaceY,
  computeVisualSpeed,
} from './jumpFlowModel';

describe('jumpFlowModel', () => {
  it('scales visual speed monotonically with velocity', () => {
    const slow = computeVisualSpeed(1.2);
    const medium = computeVisualSpeed(2.7);
    const fast = computeVisualSpeed(5.0);
    const extreme = computeVisualSpeed(11.4);

    expect(slow).toBeGreaterThanOrEqual(14);
    expect(medium).toBeGreaterThan(slow);
    expect(fast).toBeGreaterThan(medium);
    expect(extreme).toBeGreaterThanOrEqual(fast);
    expect(extreme).toBeLessThanOrEqual(280);
  });

  it('produces gentle low-amplitude waves for subcritical flow', () => {
    const geom = computeProfileGeometry({
      depth1: 1.5,
      velocity1: 1.33,
      froude1: 0.35,
      specificEnergy1: 1.59,
      sequentDepth: null,
      velocity2: null,
      specificEnergy2: null,
      canJump: false,
      regimeCode: 'subcritical',
      jumpTypeCode: 'none',
    });

    expect(geom.canJump).toBe(false);
    expect(geom.targetBubbleCount).toBe(0);
    expect(geom.rollerArcCount).toBe(0);

    const deltas: number[] = [];
    for (let x = PROFILE_X_LEFT; x <= PROFILE_X_RIGHT; x += 12) {
      const y = computeSurfaceY(x, 1.2, geom);
      expect(y).toBeLessThan(PROFILE_BED_Y);
      deltas.push(Math.abs(y - geom.h1Y));
    }
    expect(Math.max(...deltas)).toBeLessThanOrEqual(3.2);
  });

  it('produces standing wave oscillation for critical flow', () => {
    const geom = computeProfileGeometry({
      depth1: 0.74,
      velocity1: 2.7,
      froude1: 1.0,
      specificEnergy1: 1.11,
      sequentDepth: null,
      velocity2: null,
      specificEnergy2: null,
      canJump: false,
      regimeCode: 'critical',
      jumpTypeCode: 'none',
    });

    let maxDelta = 0;
    for (let x = PROFILE_X_LEFT; x <= PROFILE_X_RIGHT; x += 8) {
      maxDelta = Math.max(maxDelta, Math.abs(computeSurfaceY(x, 0.0, geom) - geom.h1Y));
    }
    expect(maxDelta).toBeGreaterThan(2.5);
    expect(maxDelta).toBeLessThanOrEqual(5.2);
  });

  it('decelerates flow sharply across hydraulic jump and scales roller/bubbles with Fr1', () => {
    const weakJump = computeProfileGeometry({
      depth1: 0.55,
      velocity1: 3.64,
      froude1: 1.57,
      specificEnergy1: 1.23,
      sequentDepth: 0.96,
      velocity2: 2.08,
      specificEnergy2: 1.18,
      canJump: true,
      regimeCode: 'supercritical',
      jumpTypeCode: 'undular',
    });

    const strongJump = computeProfileGeometry({
      depth1: 0.35,
      velocity1: 11.43,
      froude1: 6.17,
      specificEnergy1: 7.01,
      sequentDepth: 2.89,
      velocity2: 1.38,
      specificEnergy2: 2.99,
      canJump: true,
      regimeCode: 'supercritical',
      jumpTypeCode: 'steady',
    });

    expect(strongJump.jumpIntensity).toBeGreaterThan(weakJump.jumpIntensity);
    expect(strongJump.targetBubbleCount).toBeGreaterThan(weakJump.targetBubbleCount);
    expect(strongJump.rollerAngularSpeed).toBeGreaterThan(weakJump.rollerAngularSpeed);
    expect(strongJump.rollerArcCount).toBeGreaterThanOrEqual(weakJump.rollerArcCount);

    const upSpeed = computeLocalSpeed(PROFILE_X_LEFT + 10, strongJump);
    const midSpeed = computeLocalSpeed(
      (strongJump.jumpStartX + strongJump.jumpEndX) / 2,
      strongJump
    );
    const downSpeed = computeLocalSpeed(PROFILE_X_RIGHT - 10, strongJump);

    expect(upSpeed).toBeCloseTo(strongJump.speed1, 5);
    expect(downSpeed).toBeCloseTo(strongJump.speed2, 5);
    expect(upSpeed).toBeGreaterThan(midSpeed);
    expect(midSpeed).toBeGreaterThan(downSpeed);
    expect(upSpeed / downSpeed).toBeGreaterThan(4);
    expect(computeJumpIntensity(1.0)).toBe(0);
    expect(computeJumpIntensity(10.0)).toBe(1);
  });

  it('keeps upstream supercritical surface flat compared to jump transition', () => {
    const geom = computeProfileGeometry({
      depth1: 0.4,
      velocity1: 5.0,
      froude1: 2.52,
      specificEnergy1: 1.67,
      sequentDepth: 1.24,
      velocity2: 1.61,
      specificEnergy2: 1.37,
      canJump: true,
      regimeCode: 'supercritical',
      jumpTypeCode: 'oscillating',
    });

    const upDeviation = Math.abs(computeSurfaceY(80, 1.5, geom) - geom.h1Y);
    expect(upDeviation).toBeLessThan(0.6);

    const downFar = computeSurfaceY(PROFILE_X_RIGHT - 8, 1.5, geom);
    expect(Math.abs(downFar - geom.h2Y)).toBeLessThan(3.0);
  });
});
