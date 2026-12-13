import { describe, expect, it } from 'vitest';
import {
  calculateCastiglianoProppedCantilever,
  calculateElasticVirtualWork,
  calculateInfluenceLine,
  calculatePotentialEnergy1D,
  calculateReciprocalBeam,
  calculateRigidVirtualWork,
  simplySupportedFlexibility,
} from './structuralEnergyPhysics';

describe('structuralEnergyPhysics', () => {
  it('verifies rigid-body virtual work for reaction, bending moment, and shear mechanisms', () => {
    // Ch1 Q1: L=8, a=2, P=40 -> RA = 30 kN
    const rxn = calculateRigidVirtualWork({
      mode: 'reaction',
      span: 8,
      loadP: 40,
      loadPosA: 2,
      sectionXc: 4,
      deltaScale: 1,
    });
    expect(rxn.generalizedForce).toBeCloseTo(30, 6);
    expect(rxn.totalVirtualWork).toBeCloseTo(0, 8);

    // Ch1 Q2: L=6, xC=3, a=2, P=24 -> RB=8, MC = RB*(L-xC) = 24 kN*m
    const mom = calculateRigidVirtualWork({
      mode: 'moment',
      span: 6,
      loadP: 24,
      loadPosA: 2,
      sectionXc: 3,
      deltaScale: 0.5,
    });
    expect(mom.generalizedForce).toBeCloseTo(24, 6);
    expect(mom.totalVirtualWork).toBeCloseTo(0, 8);

    // Shear mechanism: section left of load (a=6 > xC=2) gives +RA; right of load gives -RB
    const shearLeft = calculateRigidVirtualWork({
      mode: 'shear',
      span: 8,
      loadP: 40,
      loadPosA: 6,
      sectionXc: 2,
      deltaScale: 1,
    });
    expect(shearLeft.generalizedForce).toBeCloseTo(10, 6);
    expect(shearLeft.totalVirtualWork).toBeCloseTo(0, 8);

    const shearRight = calculateRigidVirtualWork({
      mode: 'shear',
      span: 8,
      loadP: 40,
      loadPosA: 2,
      sectionXc: 5,
      deltaScale: 1,
    });
    expect(shearRight.generalizedForce).toBeCloseTo(-10, 6);
    expect(shearRight.totalVirtualWork).toBeCloseTo(0, 8);
  });

  it('verifies unit load method (elastic virtual work) against analytical & Simpson integrals', () => {
    // Ch2 Q1: Cantilever L=4, EI=4000, P=15, w=0 -> deltaB = 15*64/(3*4000) = 0.08 m = 80 mm
    const cantTip = calculateElasticVirtualWork({
      model: 'cantilever-tip-v',
      span: 4,
      pointLoad: 15,
      udl: 0,
      ei: 4000,
      trussHeight: 3,
      trussEA: 20000,
    });
    expect(cantTip.displacementMilli).toBeCloseTo(80, 6);
    expect(cantTip.numericalIntegralMilli).toBeCloseTo(80, 4);

    // Combined cantilever tip rotation: PL^2/(2EI) + wL^3/(6EI)
    const cantRot = calculateElasticVirtualWork({
      model: 'cantilever-tip-theta',
      span: 4,
      pointLoad: 12,
      udl: 6,
      ei: 4000,
      trussHeight: 3,
      trussEA: 20000,
    });
    const expectedMrad = ((12 * 16) / (2 * 4000) + (6 * 64) / (6 * 4000)) * 1000;
    expect(cantRot.displacementMilli).toBeCloseTo(expectedMrad, 6);
    expect(cantRot.numericalIntegralMilli).toBeCloseTo(expectedMrad, 4);

    // Ch2 Q2: Simple beam L=6, EI=9000, P=40, w=0 -> 40*216/(48*9000) = 0.02 m = 20 mm
    const simpleMid = calculateElasticVirtualWork({
      model: 'simple-mid-v',
      span: 6,
      pointLoad: 40,
      udl: 0,
      ei: 9000,
      trussHeight: 3,
      trussEA: 20000,
    });
    expect(simpleMid.displacementMilli).toBeCloseTo(20, 6);
    expect(simpleMid.numericalIntegralMilli).toBeCloseTo(20, 4);

    // 2-bar symmetric truss: span=6 (b=3), height=4 -> Lm=5, P=40, EA=50000 -> delta = 40*125/(2*16*50000) = 0.003125 m = 3.125 mm
    const truss = calculateElasticVirtualWork({
      model: 'truss-2bar',
      span: 6,
      pointLoad: 40,
      udl: 0,
      ei: 4000,
      trussHeight: 4,
      trussEA: 50000,
    });
    expect(truss.memberLength).toBeCloseTo(5, 6);
    expect(truss.trussRealForce).toBeCloseTo(-25, 6); // compression negative
    expect(truss.displacementMilli).toBeCloseTo(3.125, 6);
  });

  it('verifies Maxwell-Betti reciprocal symmetry and moving-load influence lines', () => {
    const f12 = simplySupportedFlexibility(2.5, 6.5, 10, 8000);
    const f21 = simplySupportedFlexibility(6.5, 2.5, 10, 8000);
    expect(f12).toBeCloseTo(f21, 12);

    const rec = calculateReciprocalBeam({
      span: 10,
      ei: 8000,
      x1: 2.5,
      x2: 7,
      p1: 20,
      p2: 30,
    });
    expect(rec.delta12MmPerKn).toBeCloseTo(rec.delta21MmPerKn, 10);
    expect(rec.bettiWork12Nm).toBeCloseTo(rec.bettiWork21Nm, 8);
    // Check ratio delta12 / delta21 and Betti scaling (P1=20, v21 -> v12 = v21 * P2 / P1)
    expect(rec.v12Mm / rec.p2).toBeCloseTo(rec.v21Mm / rec.p1, 10);

    // Ch3 Q2: L=10, xC=4, P1=50, P2=0 -> max MC = 50 * 4*6/10 = 120 kN*m
    const infM = calculateInfluenceLine({
      span: 10,
      target: 'MC',
      sectionXc: 4,
      loadPosX: 4,
      loadP1: 50,
      loadP2: 0,
      axleDist: 2,
      liveUdl: 0,
    });
    expect(infM.truckResponse).toBeCloseTo(120, 6);
    expect(infM.maxTruckResponse).toBeCloseTo(120, 6);
    expect(infM.influenceArea).toBeCloseTo(12, 6);

    // Shear influence line: check positive & negative extremes
    const infV = calculateInfluenceLine({
      span: 10,
      target: 'VC',
      sectionXc: 4,
      loadPosX: 4.0001,
      loadP1: 50,
      loadP2: 0,
      axleDist: 2,
      liveUdl: 0,
    });
    expect(infV.maxTruckResponse).toBeCloseTo(30, 3);
    expect(infV.minTruckResponse).toBeCloseTo(-20, 3);

    // Rear-axle-only overhang case: loadP2 > loadP1 and sectionXc + axleDist > span
    // Span=10, xC=8, d=4, P1=20, P2=100 -> true max MC occurs at frontX = 12 (front axle off bridge, rear axle at xC=8): 100 * (8*2/10) = 160
    const overhangMc = calculateInfluenceLine({
      span: 10,
      target: 'MC',
      sectionXc: 8,
      loadPosX: 8,
      loadP1: 20,
      loadP2: 100,
      axleDist: 4,
      liveUdl: 0,
    });
    expect(overhangMc.maxTruckFrontX).toBeCloseTo(12, 4);
    expect(overhangMc.maxTruckResponse).toBeCloseTo(160, 4);

    // Same overhang for VC: rear axle just left/right of xC=8 at frontX=12 gives min=-80 and max=+20
    const overhangVc = calculateInfluenceLine({
      span: 10,
      target: 'VC',
      sectionXc: 8,
      loadPosX: 8,
      loadP1: 20,
      loadP2: 100,
      axleDist: 4,
      liveUdl: 0,
    });
    expect(overhangVc.maxTruckFrontX).toBeCloseTo(12, 4);
    expect(overhangVc.maxTruckResponse).toBeCloseTo(20, 4);
    expect(overhangVc.minTruckFrontX).toBeCloseTo(12, 4);
    expect(overhangVc.minTruckResponse).toBeCloseTo(-80, 4);
  });

  it("verifies Castigliano's 2nd theorem, Principle of Least Work & numerical strain energy integration", () => {
    // Ch4 Q1: Propped cantilever L=8, w=12, P=0 -> RB* = 3/8 * 12 * 8 = 36 kN, MA* = -wL^2/8 = -96 kN*m
    const proppedUdl = calculateCastiglianoProppedCantilever({
      span: 8,
      ei: 10000,
      pointLoad: 0,
      loadPosA: 4,
      udl: 12,
      trialRb: 36,
    });
    expect(proppedUdl.exactRb).toBeCloseTo(36, 6);
    expect(proppedUdl.exactMa).toBeCloseTo(-96, 6);
    expect(proppedUdl.trialDeltaBMm).toBeCloseTo(0, 6);
    expect(proppedUdl.trialStrainEnergyKJ).toBeCloseTo(proppedUdl.minStrainEnergyKJ, 6);

    // Ch4 Q2: Propped cantilever L=6, a=3, P=32, w=0 -> RB* = 5/16 * 32 = 10 kN, |MA*| = 3/16 * 32 * 6 = 36 kN*m
    const proppedPoint = calculateCastiglianoProppedCantilever({
      span: 6,
      ei: 10000,
      pointLoad: 32,
      loadPosA: 3,
      udl: 0,
      trialRb: 18,
    });
    expect(proppedPoint.exactRb).toBeCloseTo(10, 6);
    expect(proppedPoint.exactMa).toBeCloseTo(-36, 6);
    expect(proppedPoint.trialStrainEnergyKJ).toBeGreaterThan(proppedPoint.minStrainEnergyKJ);

    // Cross-check closed-form strain energy against direct Simpson integration of M(x)^2/(2EI) for combined load + off-optimum trialRb
    const combo = calculateCastiglianoProppedCantilever({
      span: 8,
      ei: 5000,
      pointLoad: 25,
      loadPosA: 3,
      udl: 10,
      trialRb: 42,
    });
    const L = combo.span;
    const EI = combo.ei;
    const mAt = (x: number) =>
      combo.trialRb * (L - x) -
      0.5 * combo.udl * (L - x) ** 2 -
      (x < combo.loadPosA ? combo.pointLoad * (combo.loadPosA - x) : 0);
    // Split integration at loadPosA = 3 so each sub-integral is smooth quadratic
    const simpson = (x0: number, x1: number, n: number) => {
      const h = (x1 - x0) / n;
      let acc = 0;
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * h;
        const w = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
        acc += w * (mAt(x) ** 2 / (2 * EI));
      }
      return (h / 3) * acc;
    };
    const uNumeric = simpson(0, 3, 40) + simpson(3, 8, 40);
    expect(combo.trialStrainEnergyKJ).toBeCloseTo(uNumeric, 6);

    // 1-DOF total potential energy minimum at u* = P/k
    const pot = calculatePotentialEnergy1D(2000, 40, 20);
    expect(pot.uExactMm).toBeCloseTo(20, 6);
    expect(pot.totalPotentialJ).toBeCloseTo(pot.minTotalPotentialJ, 6);
    expect(pot.forceResidualKn).toBeCloseTo(0, 6);
  });
});
