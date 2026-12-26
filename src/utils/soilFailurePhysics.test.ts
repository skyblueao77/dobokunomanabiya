import { describe, expect, it } from 'vitest';
import {
  computeMc,
  computeMe,
  evaluateSoilFailureCriteria,
} from './soilFailurePhysics';

describe('soilFailurePhysics', () => {
  it('computes exact triaxial compression and extension slopes M_c and M_e', () => {
    // At φ' = 30°: sin(30°) = 0.5 -> M_c = 3 / 2.5 = 1.2, M_e = 3 / 3.5 = 6/7
    expect(computeMc(30)).toBeCloseTo(1.2, 6);
    expect(computeMe(30)).toBeCloseTo(6 / 7, 6);
    expect(computeMe(30) / computeMc(30)).toBeCloseTo(5 / 7, 6);

    // At φ' = 0° (pure undrained clay): both slopes collapse to 0
    expect(computeMc(0)).toBeCloseTo(0, 6);
    expect(computeMe(0)).toBeCloseTo(0, 6);

    // For any φ' > 0, M_c > M_e strictly
    for (const phi of [15, 25, 32, 40]) {
      expect(computeMc(phi)).toBeGreaterThan(computeMe(phi));
    }
  });

  it('matches exact π-plane radius ratios for Mohr-Coulomb, Drucker-Prager, Tresca, and von Mises', () => {
    const res = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      pPrimeKpa: 100,
      cuKpa: 60,
      bParam: 0,
    });

    // MC extension/compression ratio equals (3 - sinφ') / (3 + sinφ') = M_e / M_c
    expect(res.rhoMcExt / res.rhoMcComp).toBeCloseTo(res.meToMcRatio, 3);
    expect(res.rhoMcExt / res.rhoMcComp).toBeCloseTo(5 / 7, 3);

    // At b = 0 (triaxial compression), DP outer matches MC compression, von Mises matches Tresca
    expect(res.rhoDpAtB).toBeCloseTo(res.rhoMcComp, 2);
    expect(res.rhoVonMisesAtB).toBeCloseTo(res.rhoTrescaComp, 2);
    expect(res.lodeAngleDeg).toBeCloseTo(-30, 1);
    expect(res.qfUndrainedKpa).toBeCloseTo(120, 4);

    // At b = 1 (triaxial extension), MC matches extension vertex & Lode angle = +30°
    const ext = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      pPrimeKpa: 100,
      cuKpa: 60,
      bParam: 1,
    });
    expect(ext.rhoMcAtB).toBeCloseTo(ext.rhoMcExt, 2);
    expect(ext.mcRadiusRatioAtB).toBeCloseTo(5 / 7, 3);
    expect(ext.trescaRadiusRatioAtB).toBeCloseTo(1, 3);
    expect(ext.lodeAngleDeg).toBeCloseTo(30, 1);

    // At b = 0.5 (pure shear / plane-strain middle), Tresca/von Mises = √3/2 ≈ 0.866
    const pureShear = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      pPrimeKpa: 100,
      cuKpa: 60,
      bParam: 0.5,
    });
    expect(pureShear.trescaRadiusRatioAtB).toBeCloseTo(Math.sqrt(3) / 2, 3);
    expect(pureShear.rhoVonMisesAtB / pureShear.rhoTrescaAtB).toBeCloseTo(2 / Math.sqrt(3), 3);
    expect(pureShear.lodeAngleDeg).toBeCloseTo(0, 1);
  });

  it("includes effective cohesion intercepts consistently on p'-q and π planes", () => {
    const res = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 20,
      pPrimeKpa: 100,
      cuKpa: 50,
      bParam: 0,
      dpMatch: 'extension',
    });

    const expectedQ0c = (6 * 20 * Math.cos(Math.PI / 6)) / (3 - 0.5);
    const expectedQ0e = (6 * 20 * Math.cos(Math.PI / 6)) / (3 + 0.5);
    expect(res.q0CompKpa).toBeCloseTo(expectedQ0c, 1);
    expect(res.q0ExtKpa).toBeCloseTo(expectedQ0e, 1);
    expect(res.qfCompKpa).toBeCloseTo(res.mc * 100 + expectedQ0c, 1);
    expect(res.qfExtKpa).toBeCloseTo(res.me * 100 + expectedQ0e, 1);

    // Extension-matched DP circle matches MC extension vertex radius
    expect(res.rhoDpMatch).toBeCloseTo(res.rhoMcExt, 2);

    // Pressure-independent Tresca/von Mises ignore p'
    const higherP = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 20,
      pPrimeKpa: 250,
      cuKpa: 50,
      bParam: 0,
    });
    expect(higherP.rhoTrescaComp).toBeCloseTo(res.rhoTrescaComp, 4);
    expect(higherP.rhoVonMises).toBeCloseTo(res.rhoVonMises, 4);
    expect(higherP.rhoMcComp).toBeGreaterThan(res.rhoMcComp);
  });

  it('generates closed 120-point polygons with finite coordinates across boundary inputs', () => {
    const res = evaluateSoilFailureCriteria({
      phiPrimeDeg: 10,
      cPrimeKpa: 0,
      pPrimeKpa: 10,
      cuKpa: 5,
      bParam: 0.25,
    });
    for (const poly of [res.mcPolygon, res.dpPolygon, res.trescaPolygon, res.vonMisesPolygon]) {
      expect(poly).toHaveLength(120);
      for (const pt of poly) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(pt.rho).toBeGreaterThan(0);
      }
    }
  });
});
