import { describe, expect, it } from 'vitest';
import {
  calculateConsolidationVsShear,
  calculateDirectShearResponse,
  calculateStrainDefinitions,
  calculateTriaxialResponse,
} from './soilShearPhysics';

describe('soilShearPhysics', () => {
  it('computes axial, volumetric, engineering shear, and tensor shear strains with sign convention switching', () => {
    const comp = calculateStrainDefinitions({
      convention: 'compression',
      h0Mm: 100,
      deltaHMm: -2.0,
      d0Mm: 50,
      deltaDMm: 0.5,
      gammaXYPct: 1.6,
      e0: 0.8,
    });
    // Soil mechanics (compression +): shortened H => +2.0%, expanded D => -1.0%, ε_v = 2 + 2*(-1) = 0%
    expect(comp.epsAxialPct).toBe(2.0);
    expect(comp.epsRadialPct).toBe(-1.0);
    expect(comp.epsVolPct).toBe(0);
    expect(comp.deltaE).toBe(0);
    expect(comp.epsTensorXYPct).toBe(0.8);
    expect(comp.gammaMaxCompPct).toBe(3.4);
    expect(comp.epsDeviatoricCompPct).toBe(2.0);
    expect(comp.undrainedGammaEquivPct).toBe(3.0);

    const pureShear = calculateStrainDefinitions({
      convention: 'compression',
      h0Mm: 100,
      deltaHMm: 0,
      d0Mm: 50,
      deltaDMm: 0,
      gammaXYPct: 2.0,
      e0: 0.8,
    });
    expect(pureShear.gammaMaxCompPct).toBe(2.0);

    const extension = calculateStrainDefinitions({
      convention: 'compression',
      h0Mm: 100,
      deltaHMm: 2.0,
      d0Mm: 50,
      deltaDMm: -0.5,
      gammaXYPct: 0,
      e0: 0.8,
    });
    expect(extension.undrainedGammaEquivPct).toBe(3.0);

    const tens = calculateStrainDefinitions({
      convention: 'tension',
      h0Mm: 100,
      deltaHMm: -2.0,
      d0Mm: 50,
      deltaDMm: 0.5,
      gammaXYPct: 1.6,
      e0: 0.8,
    });
    expect(tens.epsAxialPct).toBe(-2.0);
    expect(tens.epsRadialPct).toBe(1.0);
    expect(tens.epsVolPct).toBe(0);
  });

  it('distinguishes constant-stress-ratio consolidation from increasing-stress-ratio shear', () => {
    const cons = calculateConsolidationVsShear({
      process: 'consolidation',
      density: 'loose',
      p0Kpa: 100,
      k0: 0.5,
      phiDeg: 30,
      progress: 1,
    });
    expect(cons.isFailureReached).toBe(false);
    expect(cons.stressRatioEta).toBeCloseTo(0.75, 2);
    expect(cons.kRatio).toBeCloseTo(0.5, 2);
    expect(cons.volumetricStrainPct).toBeGreaterThan(0);

    const shearDense = calculateConsolidationVsShear({
      process: 'shear',
      density: 'dense',
      p0Kpa: 100,
      k0: 0.5,
      phiDeg: 30,
      progress: 1,
    });
    expect(shearDense.criticalSlopeM).toBeCloseTo(1.2, 2);
    expect(shearDense.isFailureReached).toBe(true);
    expect(shearDense.volumetricStrainPct).toBeLessThan(0); // positive dilatancy = expansion
    expect(shearDense.dilatancyTendency).toBe('dilation');
  });

  it('models direct shear peak/residual behavior, dilatancy, and area reduction', () => {
    const denseCp = calculateDirectShearResponse({
      boundary: 'constant-pressure',
      density: 'dense',
      sigma0Kpa: 100,
      phiCvDeg: 32,
      deltaMm: 6.0,
    });
    const looseCp = calculateDirectShearResponse({
      boundary: 'constant-pressure',
      density: 'loose',
      sigma0Kpa: 100,
      phiCvDeg: 32,
      deltaMm: 6.0,
    });
    expect(denseCp.tauPeakKpa).toBeGreaterThan(denseCp.tauResidualKpa);
    expect(denseCp.current.deltaHMm).toBeGreaterThan(0); // dilation
    expect(looseCp.current.deltaHMm).toBeLessThan(0); // contraction
    expect(denseCp.areaRatioPct).toBeLessThan(100);
    expect(denseCp.current.tauCorrectedKpa).toBeGreaterThan(denseCp.current.tauNomKpa);

    const looseCv = calculateDirectShearResponse({
      boundary: 'constant-volume',
      density: 'loose',
      sigma0Kpa: 100,
      phiCvDeg: 32,
      deltaMm: 6.0,
    });
    expect(looseCv.current.deltaHMm).toBe(0);
    expect(looseCv.current.sigmaKpa).toBeLessThan(100);

    const cohesiveCp = calculateDirectShearResponse({
      boundary: 'constant-pressure',
      density: 'loose',
      sigma0Kpa: 100,
      phiCvDeg: 30,
      cKpa: 10,
      deltaMm: 8.0,
    });
    expect(cohesiveCp.current.tauNomKpa).toBeCloseTo(10 + 100 * Math.tan((30 * Math.PI) / 180), 0);
  });

  it('models triaxial CD vs CU-bar pore pressure and effective stress paths', () => {
    const cd = calculateTriaxialResponse({
      testType: 'CD',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 100,
      backPressureKpa: 50,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 0.8,
    });
    expect(cd.deltaU).toBe(0);
    expect(cd.pPrime).toBeCloseTo(100 + cd.q / 3, 1);
    expect(cd.isFailureUnbounded).toBe(false);

    const cuNc = calculateTriaxialResponse({
      testType: 'CU-bar',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 100,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    expect(cuNc.qFailure).toBe(80);
    expect(cuNc.deltaU).toBe(60);
    expect(cuNc.sigma1Prime).toBe(120);
    expect(cuNc.sigma3Prime).toBe(40);
    expect(cuNc.skemptonAInstant).toBe(0.75);
    expect(cuNc.isAtFailure).toBe(true);

    const cuOc = calculateTriaxialResponse({
      testType: 'CU-bar',
      soilHistory: 'oc-dense',
      sigmaCPrimeKpa: 100,
      backPressureKpa: 50,
      skemptonB: 1.0,
      skemptonAf: -0.25,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    expect(cuOc.deltaU).toBeLessThan(0);
    expect(cuOc.sigma3Prime).toBeGreaterThan(100);
    expect(cuOc.qFailure).toBeGreaterThan(cuNc.qFailure);

    const unbounded = calculateTriaxialResponse({
      testType: 'CU-bar',
      soilHistory: 'oc-dense',
      sigmaCPrimeKpa: 100,
      backPressureKpa: 40,
      skemptonB: 1.0,
      skemptonAf: -0.35,
      phiPrimeDeg: 40,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    expect(unbounded.isFailureUnbounded).toBe(true);
    expect(unbounded.isAtFailure).toBe(false);
  });

  it('models saturated UU tests as confining-pressure-independent (φ_u = 0) and distinct from CU-bar/CD', () => {
    const uuLow = calculateTriaxialResponse({
      testType: 'UU',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 60,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    const uuHigh = calculateTriaxialResponse({
      testType: 'UU',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 200,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });

    // At B = 1.0, cell pressure increment transfers completely to Δu so q_f and effective circles coincide
    expect(uuLow.qFailure).toBeCloseTo(80, 6);
    expect(uuHigh.qFailure).toBeCloseTo(uuLow.qFailure, 6);
    expect(uuHigh.sigma3Prime).toBeCloseTo(uuLow.sigma3Prime, 6);
    expect(uuHigh.sigma1Prime).toBeCloseTo(uuLow.sigma1Prime, 6);
    expect(uuHigh.deltaU - uuLow.deltaU).toBeCloseTo(140, 4);
    expect(uuHigh.skemptonAInstant).toBeCloseTo(0.75, 2);

    // Partially saturated UU (B < 1.0) shows slight strength increase with cell pressure
    const uuUnsatLow = calculateTriaxialResponse({
      testType: 'UU',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 60,
      backPressureKpa: 0,
      skemptonB: 0.6,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    const uuUnsatHigh = calculateTriaxialResponse({
      testType: 'UU',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 200,
      backPressureKpa: 0,
      skemptonB: 0.6,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    expect(uuUnsatHigh.qFailure).toBeGreaterThan(uuUnsatLow.qFailure);

    // Contrast with CU-bar and CD at sigmaC = 200 kPa: consolidated strength scales directly with sigmaC
    const cuHigh = calculateTriaxialResponse({
      testType: 'CU-bar',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 200,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    const cdHigh = calculateTriaxialResponse({
      testType: 'CD',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 200,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    expect(cuHigh.qFailure).toBeGreaterThan(uuHigh.qFailure);
    expect(cdHigh.qFailure).toBeGreaterThan(cuHigh.qFailure);
  });
});
