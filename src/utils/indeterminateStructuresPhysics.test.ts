import { describe, expect, it } from 'vitest';
import {
  computeIndeterminacyDegree,
  solveFixedFixedBeamForceMethod,
  solveMomentDistribution,
  solveProppedCantileverForceMethod,
  solveTwoSpanSlopeDeflection,
} from './indeterminateStructuresPhysics';

describe('indeterminateStructuresPhysics', () => {
  it('computes static indeterminacy degrees for beams and planar frames', () => {
    // Simple beam: m=1, j=2, r=3, h=0 -> 0
    expect(
      computeIndeterminacyDegree({ memberCount: 1, reactionCount: 3, jointCount: 2, hingeCount: 0 })
    ).toMatchObject({ degree: 0, classification: 'determinate' });

    // Propped cantilever: r=4 -> 1
    expect(
      computeIndeterminacyDegree({ memberCount: 1, reactionCount: 4, jointCount: 2, hingeCount: 0 })
    ).toMatchObject({ degree: 1, classification: 'indeterminate' });

    // Fixed-fixed beam: r=6 -> 3
    expect(
      computeIndeterminacyDegree({ memberCount: 1, reactionCount: 6, jointCount: 2, hingeCount: 0 })
    ).toMatchObject({ degree: 3, classification: 'indeterminate' });

    // Gerber beam with 1 hinge and 4 reactions -> 0
    expect(
      computeIndeterminacyDegree({ memberCount: 1, reactionCount: 4, jointCount: 2, hingeCount: 1 })
    ).toMatchObject({ degree: 0, classification: 'determinate' });

    // Portal frame fixed at both bases: m=3, j=4, r=6, h=0 -> 3
    expect(
      computeIndeterminacyDegree({ memberCount: 3, reactionCount: 6, jointCount: 4, hingeCount: 0 })
    ).toMatchObject({ degree: 3, classification: 'indeterminate' });

    // Unstable mechanism
    expect(
      computeIndeterminacyDegree({ memberCount: 1, reactionCount: 2, jointCount: 2, hingeCount: 0 })
    ).toMatchObject({ degree: -1, classification: 'unstable' });
  });

  it('matches exact analytical propped cantilever formulas under UDL and point load', () => {
    const L = 6;
    const w = 12;
    const udlRes = solveProppedCantileverForceMethod({
      span: L,
      loadType: 'udl',
      pointLoad: 0,
      loadPosA: 3,
      udl: w,
      eiKnm2: 12000,
      settlementBMm: 0,
    });
    expect(udlRes.rB).toBeCloseTo((3 / 8) * w * L, 6);
    expect(udlRes.rA).toBeCloseTo((5 / 8) * w * L, 6);
    expect(udlRes.mA).toBeCloseTo((-1 / 8) * w * L * L, 6);
    expect(udlRes.equilibriumForceResidual).toBeCloseTo(0, 8);
    expect(udlRes.equilibriumMomentResidual).toBeCloseTo(0, 8);
    expect(udlRes.compatibilityResidualMm).toBeCloseTo(0, 6);

    // Midspan point load P = 48 kN
    const P = 48;
    const ptRes = solveProppedCantileverForceMethod({
      span: L,
      loadType: 'point',
      pointLoad: P,
      loadPosA: L / 2,
      udl: 0,
      eiKnm2: 12000,
      settlementBMm: 0,
    });
    expect(ptRes.rB).toBeCloseTo((5 / 16) * P, 6);
    expect(ptRes.rA).toBeCloseTo((11 / 16) * P, 6);
    expect(ptRes.mA).toBeCloseTo((-3 / 16) * P * L, 6);
    const midPt = ptRes.points.find((p) => Math.abs(p.x - L / 2) < 1e-6);
    expect(midPt?.m).toBeCloseTo((5 / 32) * P * L, 6);

    // Pure settlement δB = 10 mm downward: R_B = -3 EI δB / L^3, M_A = -3 EI δB / L^2
    const deltaMm = 10;
    const ei = 10000;
    const sRes = solveProppedCantileverForceMethod({
      span: 5,
      loadType: 'udl',
      pointLoad: 0,
      loadPosA: 2.5,
      udl: 0,
      eiKnm2: ei,
      settlementBMm: deltaMm,
    });
    expect(sRes.rB).toBeCloseTo((-3 * ei * 0.01) / 125, 6);
    expect(sRes.mA).toBeCloseTo((-3 * ei * 0.01) / 25, 6);
    expect(sRes.compatibilityResidualMm).toBeCloseTo(0, 6);
  });

  it('matches exact analytical fixed-fixed beam formulas under UDL, point load, and settlement', () => {
    const L = 8;
    const w = 15;
    const udlRes = solveFixedFixedBeamForceMethod({
      span: L,
      loadType: 'udl',
      pointLoad: 0,
      loadPosA: 4,
      udl: w,
      eiKnm2: 20000,
      settlementBMm: 0,
    });
    expect(udlRes.mBmdA).toBeCloseTo((-1 / 12) * w * L * L, 6);
    expect(udlRes.mBmdB).toBeCloseTo((-1 / 12) * w * L * L, 6);
    expect(udlRes.mMid).toBeCloseTo((1 / 24) * w * L * L, 6);
    expect(udlRes.rA).toBeCloseTo((w * L) / 2, 6);
    expect(udlRes.rB).toBeCloseTo((w * L) / 2, 6);
    expect(udlRes.maxDeflectionMm).toBeCloseTo(((w * L ** 4) / (384 * 20000)) * 1000, 2);
    expect(udlRes.equilibriumForceResidual).toBeCloseTo(0, 8);
    expect(udlRes.equilibriumMomentResidual).toBeCloseTo(0, 8);

    // Pure settlement δB = 8 mm: M_BMD(A) = -6EIδ/L^2, M_BMD(B) = +6EIδ/L^2
    const ei = 12000;
    const sRes = solveFixedFixedBeamForceMethod({
      span: 4,
      loadType: 'point',
      pointLoad: 0,
      loadPosA: 2,
      udl: 0,
      eiKnm2: ei,
      settlementBMm: 8,
    });
    expect(sRes.mBmdA).toBeCloseTo((-6 * ei * 0.008) / 16, 6);
    expect(sRes.mBmdB).toBeCloseTo((6 * ei * 0.008) / 16, 6);
    expect(sRes.rA).toBeCloseTo((12 * ei * 0.008) / 64, 6);
  });

  it('agrees between Slope-Deflection and Hardy Cross Moment Distribution for 2-span beams', () => {
    const sd = solveTwoSpanSlopeDeflection({
      span1: 6,
      span2: 4,
      ei1Knm2: 15000,
      ei2Knm2: 10000,
      endA: 'fixed',
      endC: 'pinned',
      udl1: 12,
      pointLoad1: 20,
      loadPos1: 2,
      udl2: 8,
      pointLoad2: 0,
      loadPos2: 2,
      settlementBMm: 0,
    });
    expect(sd.equilibriumResidualB).toBeCloseTo(0, 8);
    expect(sd.equilibriumForceResidual).toBeCloseTo(0, 8);
    expect(sd.mCB).toBeCloseTo(0, 8);

    const hc = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 15000, udl: 12, pointLoad: 20, loadPos: 2 },
        { length: 4, eiKnm2: 10000, udl: 8, pointLoad: 0, loadPos: 2 },
      ],
      endLeft: 'fixed',
      endRight: 'pinned',
      cycles: 1,
    });
    // Single interior joint converges in 1 cycle to exact slope-deflection values
    expect(hc.finalMomentsCW[0]).toBeCloseTo(sd.mAB, 6);
    expect(hc.finalMomentsCW[1]).toBeCloseTo(sd.mBA, 6);
    expect(hc.finalMomentsCW[2]).toBeCloseTo(sd.mBC, 6);
    expect(hc.finalMomentsCW[3]).toBeCloseTo(sd.mCB, 6);
    expect(hc.maxErrorVsExact).toBeLessThan(1e-6);
    expect(hc.reactions[0]).toBeCloseTo(sd.rA, 6);
    expect(hc.reactions[1]).toBeCloseTo(sd.rB, 6);
    expect(hc.reactions[2]).toBeCloseTo(sd.rC, 6);
  });

  it('handles interior support settlement accurately in Slope-Deflection', () => {
    // Symmetric 2-span fixed-fixed unloaded beam with B settling downward 10 mm
    const L = 5;
    const ei = 10000;
    const d = 0.01;
    const sd = solveTwoSpanSlopeDeflection({
      span1: L,
      span2: L,
      ei1Knm2: ei,
      ei2Knm2: ei,
      endA: 'fixed',
      endC: 'fixed',
      udl1: 0,
      pointLoad1: 0,
      loadPos1: 2.5,
      udl2: 0,
      pointLoad2: 0,
      loadPos2: 2.5,
      settlementBMm: d * 1000,
    });
    expect(sd.thetaB).toBeCloseTo(0, 8);
    expect(sd.mAB).toBeCloseTo((-6 * ei * d) / (L * L), 6);
    expect(sd.mBA).toBeCloseTo((-6 * ei * d) / (L * L), 6);
    expect(sd.mBC).toBeCloseTo((6 * ei * d) / (L * L), 6);
    expect(sd.mCB).toBeCloseTo((6 * ei * d) / (L * L), 6);
  });

  it('converges within 0.01 kN·m for a 3-span continuous beam within 8 Hardy Cross cycles', () => {
    const hc = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 15, pointLoad: 0, loadPos: 3 },
        { length: 8, eiKnm2: 16000, udl: 10, pointLoad: 30, loadPos: 4 },
        { length: 5, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 2.5 },
      ],
      endLeft: 'pinned',
      endRight: 'fixed',
      cycles: 8,
    });
    expect(hc.maxErrorVsExact).toBeLessThan(0.01);
    expect(hc.maxJointResidual).toBeLessThan(0.01);
    // Exterior pinned end A must remain zero
    expect(hc.finalMomentsCW[0]).toBeCloseTo(0, 8);
    // Exact check for equal-span symmetric 3-span beam under uniform load:
    // Fixed ends: M_BA = -M_BC; classic 3-span UDL moment at B is -0.1 wL^2 (with pinned ends)
    const sym = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'pinned',
      endRight: 'pinned',
      cycles: 8,
    });
    // Exact coefficient for equal 3-span pinned-end beam under UDL w is -wL^2 / 10 = -36 kN·m (BMD)
    // In CW convention on BA (right end of span AB): +36 kN·m
    expect(sym.exactMomentsCW[1]).toBeCloseTo(36, 6);
    expect(sym.finalMomentsCW[1]).toBeCloseTo(36, 2);
  });

  it('emits left/right SFD jump samples at interior point loads and preserves uplift deflection sign', () => {
    const propped = solveProppedCantileverForceMethod({
      span: 6,
      loadType: 'point',
      udl: 0,
      pointLoad: 48,
      loadPosA: 2.5,
      eiKnm2: 12000,
      settlementBMm: 0,
    });
    const atLoad = propped.points.filter((pt) => Math.abs(pt.x - 2.5) < 1e-9);
    expect(atLoad.length).toBe(2);
    expect(atLoad[0].v - atLoad[1].v).toBeCloseTo(48, 6);

    const uplift = solveProppedCantileverForceMethod({
      span: 6,
      loadType: 'udl',
      udl: 0,
      pointLoad: 0,
      loadPosA: 3,
      eiKnm2: 12000,
      settlementBMm: -15,
    });
    expect(uplift.maxDeflectionMm).toBeCloseTo(-15, 6);
  });
});
