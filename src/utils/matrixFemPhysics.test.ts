import { describe, expect, it } from 'vitest';
import {
  analyzeFemConvergence,
  buildConstitutiveMatrixD,
  buildExcelFemWorkbook,
  computeCstElement,
  invertMatrix,
  solve1DBarFem,
  solve2DTruss,
  solveEulerBernoulliBeam2El,
  solveLinearSystem,
  solvePlaneElasticityMesh,
  solveSpringSystem,
  toExcelDelimited,
} from './matrixFemPhysics';

describe('matrixFemPhysics', () => {
  it('solves linear systems and detects singular unrestrained stiffness matrices', () => {
    const res = solveLinearSystem(
      [
        [4, -2],
        [-2, 2],
      ],
      [6, -2]
    );
    expect(res.ok).toBe(true);
    expect(res.x[0]).toBeCloseTo(2, 6);
    expect(res.x[1]).toBeCloseTo(1, 6);
    expect(res.det).toBeCloseTo(4, 6);

    // Unconstrained 2x2 spring stiffness matrix [[k,-k],[-k,k]] is singular
    const singular = solveLinearSystem(
      [
        [200, -200],
        [-200, 200],
      ],
      [10, -10]
    );
    expect(singular.ok).toBe(false);
    expect(invertMatrix([[200, -200], [-200, 200]]).ok).toBe(false);

    // Scale-relative singularity detection for large and small matrices
    const largeReg = solveLinearSystem(
      [
        [4e10, -2e10],
        [-2e10, 2e10],
      ],
      [6e10, -2e10]
    );
    expect(largeReg.ok).toBe(true);
    expect(largeReg.x[0]).toBeCloseTo(2, 6);
    expect(largeReg.x[1]).toBeCloseTo(1, 6);

    const largeSingular = solveLinearSystem(
      [
        [1e10, 2e10],
        [1e10, 2e10 + 1e-4],
      ],
      [3e10, 3e10]
    );
    expect(largeSingular.ok).toBe(false);
    expect(invertMatrix([[1e10, 2e10], [1e10, 2e10 + 1e-4]]).ok).toBe(false);

    const smallReg = solveLinearSystem(
      [
        [4e-14, -2e-14],
        [-2e-14, 2e-14],
      ],
      [6e-14, -2e-14]
    );
    expect(smallReg.ok).toBe(true);
    expect(smallReg.x[0]).toBeCloseTo(2, 6);
    expect(smallReg.x[1]).toBeCloseTo(1, 6);

    const smallSingular = solveLinearSystem(
      [
        [1e-14, 2e-14],
        [1e-14, 2e-14],
      ],
      [3e-14, 3e-14]
    );
    expect(smallSingular.ok).toBe(false);

    // Plane-strain constitutive matrix guards nu >= 0.5 against division by zero
    const Dnu05 = buildConstitutiveMatrixD(24e6, 0.5, 'plane-strain');
    const DnuOver = buildConstitutiveMatrixD(24e6, 0.75, 'plane-strain');
    for (const mat of [Dnu05, DnuOver]) {
      for (const row of mat) {
        for (const val of row) {
          expect(Number.isFinite(val)).toBe(true);
        }
      }
      expect(mat[0][0]).toBeGreaterThan(0);
    }
  });

  it('verifies direct stiffness spring, 2D truss, and 2-element Euler-Bernoulli beam solvers', () => {
    // matrix-q1: series-2, k1=200, k2=100, f2=0, f3=40 -> u3 = 40/200 + 40/100 = 0.60 m
    const springs = solveSpringSystem({
      topology: 'series-2',
      k1: 200,
      k2: 100,
      k3: 0,
      f2: 0,
      f3: 40,
    });
    expect(springs.displacements[1]).toBeCloseTo(0.2, 6);
    expect(springs.displacements[2]).toBeCloseTo(0.6, 6);
    expect(springs.reactionR1).toBeCloseTo(-40, 6);
    expect(springs.equilibriumResidual).toBeCloseTo(0, 8);

    // 2D symmetric truss: Lx=6, h=4 -> Le=5, cos=0.6, sin=0.8; downward Fy=-40 -> N1=N2=-25 kN
    const truss = solve2DTruss({
      spanX: 6,
      heightY: 4,
      node3X: 3,
      ea1: 50000,
      ea2: 50000,
      fx: 0,
      fy: -40,
    });
    expect(truss.members[0].length).toBeCloseTo(5, 6);
    expect(truss.members[0].axialForce).toBeCloseTo(-25, 5);
    expect(truss.members[1].axialForce).toBeCloseTo(-25, 5);
    expect(truss.residualFx).toBeCloseTo(0, 8);
    expect(truss.residualFy).toBeCloseTo(0, 8);

    // matrix-q2 check: EA/L = 1000, theta = 30 deg -> k11 = 1000 * cos^2(30) = 750
    const truss30 = solve2DTruss({
      spanX: Math.sqrt(3) * 2,
      heightY: 1,
      node3X: Math.sqrt(3),
      ea1: 2000,
      ea2: 2000,
      fx: 10,
      fy: 0,
    });
    expect(truss30.members[0].stiffness4x4[0][0]).toBeCloseTo(750, 4);

    // 2-element beam exact analytical deflections: simple PL^3/(48EI) & propped 7PL^3/(768EI)
    const simpleBeam = solveEulerBernoulliBeam2El({
      supportType: 'simple',
      span: 6,
      ei: 9000,
      pointLoad: 40,
    });
    expect(simpleBeam.midspanDeflectionMm).toBeCloseTo(20, 6);
    expect(simpleBeam.midspanDeflectionMm).toBeCloseTo(simpleBeam.analyticalDeflectionMm, 6);
    expect(simpleBeam.reactionA_kN).toBeCloseTo(20, 5);

    const proppedBeam = solveEulerBernoulliBeam2El({
      supportType: 'propped-cantilever',
      span: 6,
      ei: 10000,
      pointLoad: 32,
    });
    expect(proppedBeam.midspanDeflectionMm).toBeCloseTo(
      proppedBeam.analyticalDeflectionMm,
      6
    );
    expect(proppedBeam.reactionB_kN).toBeCloseTo(10, 5);
    expect(proppedBeam.momentA_kNm).toBeCloseTo(-36, 4);
  });

  it('verifies 1D bar FEM nodal exactness and Excel CSV/TSV workbook consistency', () => {
    // 1D bar under uniform body force + tip load matches exact quadratic solution at ALL nodes!
    const bar = solve1DBarFem({
      length: 4,
      areaCm2: 10,
      youngsGPa: 200,
      bodyForceB: 20,
      tipLoadP: 40,
      numElements: 4,
    });
    bar.nodalDisplacementsMm.forEach((uFem, i) => {
      expect(uFem).toBeCloseTo(bar.exactNodalDisplacementsMm[i], 6);
    });

    // fem-ch2-q1: 2-element 1D bar workbook with defaults (EA=200, L=1+1, F2=30, F3=20 -> u3 = 0.35 m)
    const wbJa = buildExcelFemWorkbook({ mode: '1d-bar-2el', locale: 'ja' });
    const wbEn = buildExcelFemWorkbook({ mode: '1d-bar-2el', locale: 'en' });
    expect(Number(wbJa.cellMap['G15'].rawValue)).toBeCloseTo(0.25, 6);
    expect(Number(wbJa.cellMap['G16'].rawValue)).toBeCloseTo(0.35, 6);

    // Verify all referenced cells in formulas exist in cellMap
    for (const cell of wbJa.cells) {
      for (const dep of cell.dependencies ?? []) {
        expect(wbJa.cellMap[dep], `Missing dependency ${dep} for ${cell.ref}`).toBeDefined();
      }
    }

    const csv = toExcelDelimited(wbEn, ',', true);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('=INDEX(MINVERSE(B15:C16),1,1)');
    expect(csv).toContain('=INDEX(MMULT(D15:E16,F11:F12),2,1)');
    expect(csv).not.toMatch(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/);

    const trussWb = buildExcelFemWorkbook({ mode: '2d-truss-2bar', locale: 'en' });
    expect(toExcelDelimited(trussWb, '\t', false)).toContain('MINVERSE');
  });

  it('verifies 2D CST element matrix, uniaxial patch test, equilibrium, and h-convergence', () => {
    // fem-ch4-q1: E=24 GPa, nu=0.2 plane stress -> D11 = 24 / (1 - 0.04) = 25.0 GPa
    const Dps = buildConstitutiveMatrixD(24e6, 0.2, 'plane-stress');
    expect(Dps[0][0] / 1e6).toBeCloseTo(25, 6);

    // fem-ch4-q2: CST coords (0,0), (4,0), (0,3) -> 2A = 12, B[0][0] = (y2-y3)/(2A) = -3/12 = -0.25
    const cst = computeCstElement(
      [
        [0, 0],
        [4, 0],
        [0, 3],
      ],
      1,
      Dps
    );
    expect(cst.area).toBeCloseTo(6, 6);
    expect(cst.B[0][0]).toBeCloseTo(-0.25, 6);

    // Symmetry check of 6x6 Ke
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        expect(cst.Ke[i][j]).toBeCloseTo(cst.Ke[j][i], 4);
      }
    }

    // Uniaxial Tension Patch Test (Plane Stress & Plane Strain)
    const patchStress = solvePlaneElasticityMesh({
      length: 4,
      height: 1,
      thickness: 0.1,
      youngsGPa: 20,
      poisson: 0.25,
      nx: 4,
      ny: 2,
      mode: 'plane-stress',
      loadCase: 'uniaxial-tension',
      loadMagnitude: 10, // 10 MPa
    });
    for (const el of patchStress.elements) {
      expect(el.sigmaX_MPa).toBeCloseTo(10, 4);
      expect(el.sigmaY_MPa).toBeCloseTo(0, 4);
      expect(el.tauXY_MPa).toBeCloseTo(0, 4);
    }
    // Plane stress axial elongation: delta = p*L/E = 10 MPa * 4 m / 20000 MPa = 0.002 m = 2.0 mm
    expect(patchStress.rightEdgeMeanUxMm).toBeCloseTo(2.0, 5);

    const patchStrain = solvePlaneElasticityMesh({
      length: 4,
      height: 1,
      thickness: 0.1,
      youngsGPa: 20,
      poisson: 0.25,
      nx: 4,
      ny: 2,
      mode: 'plane-strain',
      loadCase: 'uniaxial-tension',
      loadMagnitude: 10,
    });
    // Plane strain axial elongation: (1 - nu^2) * 2.0 mm = 0.9375 * 2 = 1.875 mm
    expect(patchStrain.rightEdgeMeanUxMm).toBeCloseTo(1.875, 5);

    // Cantilever tip shear equilibrium check & monotonic h-convergence
    const conv = analyzeFemConvergence({
      length: 4,
      height: 1,
      thickness: 0.2,
      youngsGPa: 30,
      poisson: 0.2,
      loadP: 50,
    });
    for (let i = 1; i < conv.length; i++) {
      expect(conv[i].tipDeflectionMm).toBeGreaterThan(conv[i - 1].tipDeflectionMm);
    }
    const fineCant = solvePlaneElasticityMesh({
      length: 4,
      height: 1,
      thickness: 0.2,
      youngsGPa: 30,
      poisson: 0.2,
      nx: 6,
      ny: 3,
      mode: 'plane-stress',
      loadCase: 'cantilever-tip-shear',
      loadMagnitude: 50,
    });
    expect(fineCant.reactionSumX_kN + fineCant.appliedSumX_kN).toBeCloseTo(0, 5);
    expect(fineCant.reactionSumY_kN + fineCant.appliedSumY_kN).toBeCloseTo(0, 5);

    const fineCantStrain = solvePlaneElasticityMesh({
      length: 4,
      height: 1,
      thickness: 0.2,
      youngsGPa: 30,
      poisson: 0.2,
      nx: 6,
      ny: 3,
      mode: 'plane-strain',
      loadCase: 'cantilever-tip-shear',
      loadMagnitude: 50,
    });
    expect(fineCantStrain.beamTheoryTipDeflectionMm).toBeCloseTo(
      fineCant.beamTheoryTipDeflectionMm * (1 - 0.2 * 0.2),
      6
    );
  });

  it('returns finite zeroed matrices for collinear zero-area CST elements', () => {
    const Dps = buildConstitutiveMatrixD(24e6, 0.2, 'plane-stress');
    const degenerate = computeCstElement(
      [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      0.1,
      Dps
    );
    expect(degenerate.area).toBe(0);
    expect(Number.isFinite(degenerate.aspectRatio)).toBe(true);
    for (const row of [...degenerate.B, ...degenerate.Ke]) {
      for (const val of row) {
        expect(Number.isFinite(val)).toBe(true);
      }
    }
  });
});
