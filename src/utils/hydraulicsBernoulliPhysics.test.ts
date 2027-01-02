import { describe, expect, it } from 'vitest';
import { STANDARD_GRAVITY } from './civilPhysics';
import {
  solveJetVaneForce,
  solveOrificeJet,
  solvePipeBendForce,
  solveSuddenContraction,
  solveSuddenExpansion,
  solveVenturiBernoulli,
  solveWeirFlow,
} from './hydraulicsBernoulliPhysics';

describe('hydraulicsBernoulliPhysics', () => {
  it('uses STANDARD_GRAVITY = 9.80665 and conserves Bernoulli total head', () => {
    const res = solveVenturiBernoulli({
      d1Mm: 200,
      d2Mm: 100,
      dischargeM3s: 0.05,
      z1M: 2,
      z2M: 3,
      p1Kpa: 150,
      headLossM: 0.4,
      manometerSG: 13.6,
    });
    expect(res.v2Ms).toBeCloseTo(res.v1Ms * 4, 8);
    expect(res.conservationResidualM).toBeCloseTo(0, 10);
    expect(res.egl2M).toBeCloseTo(res.egl1M - 0.4, 10);
    expect(res.pitotStagnationRiseM).toBeCloseTo((res.v1Ms * res.v1Ms) / (2 * STANDARD_GRAVITY), 10);
    expect(res.manometerDeltaHM).toBeCloseTo((res.hgl1M - res.hgl2M) / (13.6 - 1), 10);
    expect(res.isCavitationRisk).toBe(false);

    // Extreme velocity induces cavitation warning (p2 < -75 kPa gauge)
    const cav = solveVenturiBernoulli({
      d1Mm: 200,
      d2Mm: 80,
      dischargeM3s: 0.09,
      z1M: 0,
      z2M: 0,
      p1Kpa: 50,
      headLossM: 0,
      manometerSG: 13.6,
    });
    expect(cav.p2Kpa).toBeLessThan(-75);
    expect(cav.isCavitationRisk).toBe(true);
  });

  it('computes orifice discharge, jet reach, and rectangular/V-notch weir flows', () => {
    const g = STANDARD_GRAVITY;
    const orif = solveOrificeJet({
      headM: 4,
      orificeDiameterMm: 100,
      cv: 0.98,
      cc: 0.62,
      dropY0M: 1,
    });
    expect(orif.cd).toBeCloseTo(0.98 * 0.62, 8);
    expect(orif.vTheoMs).toBeCloseTo(Math.sqrt(2 * g * 4), 8);
    expect(orif.jetReachXM).toBeCloseTo(2 * 0.98 * Math.sqrt(4 * 1), 8);
    expect(orif.qM3s).toBeCloseTo(orif.cd * orif.areaM2 * Math.sqrt(2 * g * 4), 10);

    const rect = solveWeirFlow({
      weirType: 'rectangular',
      headM: 0.3,
      widthM: 1.5,
      notchAngleDeg: 90,
      cd: 0.62,
    });
    expect(rect.qM3s).toBeCloseTo((2 / 3) * 0.62 * 1.5 * Math.sqrt(2 * g) * Math.pow(0.3, 1.5), 10);

    const vnotch = solveWeirFlow({
      weirType: 'v-notch',
      headM: 0.25,
      widthM: 1.0,
      notchAngleDeg: 90,
      cd: 0.6,
    });
    expect(vnotch.qM3s).toBeCloseTo((8 / 15) * 0.6 * Math.sqrt(2 * g) * Math.pow(0.25, 2.5), 10);
  });

  it('satisfies Borda-Carnot energy-momentum identity for sudden expansion and limits for contraction', () => {
    const exp = solveSuddenExpansion({ d1Mm: 100, d2Mm: 200, dischargeM3s: 0.04 });
    expect(exp.zetaE).toBeCloseTo((1 - 0.25) ** 2, 10);
    expect(exp.headLossM).toBeCloseTo(((exp.v1Ms - exp.v2Ms) ** 2) / (2 * STANDARD_GRAVITY), 10);
    expect(exp.deltaPKpa).toBeCloseTo(exp.v2Ms * (exp.v1Ms - exp.v2Ms), 10);
    expect(exp.energyMomentumResidualM).toBeCloseTo(0, 10);

    // No area change -> zero loss
    const flat = solveSuddenContraction({ d1Mm: 150, d2Mm: 150, dischargeM3s: 0.05 });
    expect(flat.cc).toBeCloseTo(1, 10);
    expect(flat.zetaC).toBeCloseTo(0, 10);
    expect(flat.headLossM).toBeCloseTo(0, 10);

    const cont = solveSuddenContraction({ d1Mm: 200, d2Mm: 100, dischargeM3s: 0.04 });
    expect(cont.headLossM).toBeGreaterThan(0);
    expect(cont.zetaC).toBeCloseTo((1 / (0.62 + 0.38 * 0.25 ** 3) - 1) ** 2, 10);
  });

  it('matches exact 0, 90, and 180 degree pipe-bend and jet-vane momentum limits', () => {
    // 0 deg straight frictionless pipe -> zero net force
    const straight = solvePipeBendForce({
      d1Mm: 200,
      d2Mm: 200,
      dischargeM3s: 0.1,
      p1Kpa: 120,
      bendAngleDeg: 0,
      headLossM: 0,
    });
    expect(straight.fMagKn).toBeCloseTo(0, 10);

    // 90 deg uniform bend -> Fx = pA + ρQv, Fy = -(pA + ρQv)
    const bend90 = solvePipeBendForce({
      d1Mm: 200,
      d2Mm: 200,
      dischargeM3s: 0.1,
      p1Kpa: 120,
      bendAngleDeg: 90,
      headLossM: 0,
    });
    const total1 = bend90.pressureForce1Kn + bend90.momentumFlux1Kn;
    expect(bend90.fxOnBendKn).toBeCloseTo(total1, 8);
    expect(bend90.fyOnBendKn).toBeCloseTo(-total1, 8);
    expect(bend90.fMagKn).toBeCloseTo(Math.SQRT2 * total1, 8);

    // 180 deg U-bend -> Fx = 2(pA + ρQv), Fy = 0
    const bend180 = solvePipeBendForce({
      d1Mm: 200,
      d2Mm: 200,
      dischargeM3s: 0.1,
      p1Kpa: 120,
      bendAngleDeg: 180,
      headLossM: 0,
    });
    expect(bend180.fxOnBendKn).toBeCloseTo(2 * total1, 8);
    expect(bend180.fyOnBendKn).toBeCloseTo(0, 8);

    // Free jet on 90 deg and 180 deg vane
    const jet90 = solveJetVaneForce({ dischargeM3s: 0.05, velocityMs: 10, vaneAngleDeg: 90 });
    expect(jet90.fxOnVaneKn).toBeCloseTo(0.5, 8);
    expect(jet90.fyOnVaneKn).toBeCloseTo(-0.5, 8);
    expect(jet90.fMagKn).toBeCloseTo(jet90.fMagFormulaCheckKn, 8);

    const jet180 = solveJetVaneForce({ dischargeM3s: 0.05, velocityMs: 10, vaneAngleDeg: 180 });
    expect(jet180.fxOnVaneKn).toBeCloseTo(1.0, 8);
    expect(jet180.fyOnVaneKn).toBeCloseTo(0, 8);
    expect(jet180.fMagKn).toBeCloseTo(1.0, 8);
  });
});
