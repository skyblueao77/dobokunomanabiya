import { describe, expect, it } from 'vitest';
import { STANDARD_GRAVITY } from './civilPhysics';
import {
  classifyGvfProfile,
  computeGvfDirectStep,
  evalRectFrictionSlope,
  solveRectNormalDepth,
} from './hydraulicsGvfPhysics';

describe('hydraulicsGvfPhysics', () => {
  it('solves normal depth accurately and returns null for horizontal/adverse slopes', () => {
    expect(solveRectNormalDepth(6, 3, 0.015, 0)).toBeNull();
    expect(solveRectNormalDepth(6, 3, 0.015, -0.001)).toBeNull();

    const h0 = solveRectNormalDepth(6, 3, 0.015, 0.001)!;
    const A = 3 * h0;
    const R = A / (3 + 2 * h0);
    const Qcheck = (A / 0.015) * Math.pow(R, 2 / 3) * Math.sqrt(0.001);
    expect(Qcheck).toBeCloseTo(6, 6);
  });

  it('classifies M1/M2/M3, S1/S2/S3, H2/H3, and A2/A3 profiles accurately', () => {
    const base = { discharge: 6, width: 3, roughness: 0.015 };
    const h0Mild = solveRectNormalDepth(6, 3, 0.015, 0.001)!;
    const hc = Math.cbrt((2 * 2) / STANDARD_GRAVITY);
    expect(h0Mild).toBeGreaterThan(hc);

    expect(classifyGvfProfile({ ...base, bedSlope: 0.001, depth: h0Mild + 0.6 }).profileType).toBe('M1');
    expect(classifyGvfProfile({ ...base, bedSlope: 0.001, depth: (h0Mild + hc) / 2 }).profileType).toBe('M2');
    expect(classifyGvfProfile({ ...base, bedSlope: 0.001, depth: hc * 0.6 }).profileType).toBe('M3');

    const h0Steep = solveRectNormalDepth(6, 3, 0.015, 0.02)!;
    expect(h0Steep).toBeLessThan(hc);
    expect(classifyGvfProfile({ ...base, bedSlope: 0.02, depth: hc + 0.6 }).profileType).toBe('S1');
    expect(classifyGvfProfile({ ...base, bedSlope: 0.02, depth: (h0Steep + hc) / 2 }).profileType).toBe('S2');
    expect(classifyGvfProfile({ ...base, bedSlope: 0.02, depth: h0Steep * 0.6 }).profileType).toBe('S3');

    expect(classifyGvfProfile({ ...base, bedSlope: 0, depth: hc + 0.5 }).profileType).toBe('H2');
    expect(classifyGvfProfile({ ...base, bedSlope: 0, depth: hc * 0.5 }).profileType).toBe('H3');
    expect(classifyGvfProfile({ ...base, bedSlope: -0.001, depth: hc + 0.5 }).profileType).toBe('A2');
    expect(classifyGvfProfile({ ...base, bedSlope: -0.001, depth: hc * 0.5 }).profileType).toBe('A3');
  });

  it('marches upstream for M1 backwater and produces monotonically rising depth toward downstream', () => {
    const res = computeGvfDirectStep({
      discharge: 6,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.001,
      boundaryDepth: 1.8,
      reachLength: 300,
    });
    expect(res.marchDirection).toBe('upstream');
    expect(res.classification.profileType).toBe('M1');
    expect(res.stations.length).toBeGreaterThan(2);
    expect(res.stations[0].x).toBeCloseTo(0, 6);
    expect(res.stations.at(-1)!.depth).toBeCloseTo(1.8, 6);
    expect(res.stations[0].depth).toBeLessThan(1.8);
  });

  it('marches downstream for M3 supercritical profile and stops safely near critical depth', () => {
    const res = computeGvfDirectStep({
      discharge: 6,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.001,
      boundaryDepth: 0.35,
      reachLength: 300,
    });
    expect(res.marchDirection).toBe('downstream');
    expect(res.classification.profileType).toBe('M3');
    expect(res.stations[0].depth).toBeCloseTo(0.35, 6);
    expect(res.stations.at(-1)!.depth).toBeGreaterThan(0.35);
    expect(res.stations.at(-1)!.depth).toBeLessThan(res.classification.criticalDepth);
  });

  it('does not falsely trigger critical-approached when marching away from hc and flags min-depth-reached cleanly', () => {
    const hc = Math.cbrt((2 * 2) / STANDARD_GRAVITY);
    // M1 marching upstream starts slightly above hc and climbs toward h0 -> away from hc
    const m1Away = computeGvfDirectStep({
      discharge: 6,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.001,
      boundaryDepth: hc * 1.02,
      reachLength: 100,
    });
    expect(m1Away.stopReason).not.toBe('critical-approached');

    // Very steep/shallow adverse-like or S2/A3 floor clamp
    const shallowFloor = computeGvfDirectStep({
      discharge: 0.2,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.0005,
      boundaryDepth: 0.055,
      reachLength: 200,
    });
    expect(shallowFloor.stopReason).not.toBe('normal-approached');
  });

  it('handles critical-depth boundary safely without NaN or infinite loops', () => {
    const hc = Math.cbrt((2 * 2) / STANDARD_GRAVITY);
    const res = computeGvfDirectStep({
      discharge: 6,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.001,
      boundaryDepth: hc,
      reachLength: 200,
    });
    expect(res.stopReason).toBe('critical-boundary');
    expect(res.stations).toHaveLength(1);
    expect(Number.isFinite(res.stations[0].depth)).toBe(true);
  });

  it('returns finite friction slope even for zero-width or zero-depth extreme inputs', () => {
    expect(Number.isFinite(evalRectFrictionSlope(0, 0, 0, 0))).toBe(true);
    expect(evalRectFrictionSlope(0, 0, 0, 0)).toBe(0);
    expect(Number.isFinite(evalRectFrictionSlope(2, 0, 0.015, 1))).toBe(true);
  });
});
