import { round2, round3, round4 } from './mathUtils';

export { round2, round3, round4 };

export interface FailureCriterionInput {
  /** Effective friction angle φ' (deg), clamped to [10, 45] */
  phiPrimeDeg: number;
  /** Effective cohesion c' (kPa), >= 0 */
  cPrimeKpa: number;
  /** Mean effective stress p' (kPa) used for π-plane cross-section, >= 10 */
  pPrimeKpa: number;
  /** Reference undrained shear strength c_u = s_u (kPa) for φ_u = 0 criteria (Tresca / von Mises) */
  cuKpa: number;
  /** Intermediate principal stress coefficient b = (σ'_2 - σ'_3) / (σ'_1 - σ'_3) in [0, 1] */
  bParam: number;
  /** Effective friction angle offset Δφ' = φ'_p - φ'_cv (deg) for peak vs critical-state display */
  peakDeltaPhiDeg?: number;
  /** Drucker-Prager match mode on π plane */
  dpMatch?: 'compression' | 'extension';
}

export interface PiPlanePoint {
  angleDeg: number;
  x: number;
  y: number;
  rho: number;
}

export interface FailureSurfaceSummary {
  phiPrimeDeg: number;
  phiPeakDeg: number;
  cPrimeKpa: number;
  pPrimeKpa: number;
  cuKpa: number;
  bParam: number;
  /** Triaxial compression slope M_c = 6 sinφ' / (3 - sinφ') */
  mc: number;
  /** Triaxial extension slope M_e = 6 sinφ' / (3 + sinφ') */
  me: number;
  /** Peak triaxial compression slope M_c,p */
  mcPeak: number;
  /** Ratio M_e / M_c = (3 - sinφ') / (3 + sinφ') = ρ_MC,e / ρ_MC,c */
  meToMcRatio: number;
  /** Intercept on q-axis for compression q_0,c = 6 c' cosφ' / (3 - sinφ') */
  q0CompKpa: number;
  /** Intercept on q-axis for extension q_0,e = 6 c' cosφ' / (3 + sinφ') */
  q0ExtKpa: number;
  /** Failure deviator stress q_f,c at p' under triaxial compression */
  qfCompKpa: number;
  /** Failure deviator stress q_f,e at p' under triaxial extension */
  qfExtKpa: number;
  /** Failure deviator stress q_f = 2 c_u for total-stress undrained (φ_u = 0) */
  qfUndrainedKpa: number;
  /** Normalized Lode angle θ_L in [-30, +30] deg (-30: compression, 0: pure shear, +30: extension) */
  lodeAngleDeg: number;
  /** Polar angle on π plane measured clockwise from +σ'_1 axis (deg), [0, 60] for σ'_1 >= σ'_2 >= σ'_3 */
  piAngleDeg: number;
  /** Exact π-plane deviatoric radius ρ = sqrt(2 J_2) for each criterion at current p' and b */
  rhoMcAtB: number;
  rhoDpAtB: number;
  rhoTrescaAtB: number;
  rhoVonMisesAtB: number;
  /** Equivalent MC radius ratio ρ_MC(b) / ρ_MC(b=0) */
  mcRadiusRatioAtB: number;
  /** Tresca pure-shear to compression ratio (√3 / 2 ≈ 0.866 at b = 0.5) */
  trescaRadiusRatioAtB: number;
  /** Reference radii at triaxial compression (b = 0) and extension (b = 1) */
  rhoMcComp: number;
  rhoMcExt: number;
  rhoDpMatch: number;
  rhoDpExt: number;
  rhoTrescaComp: number;
  rhoVonMises: number;
  /** Unit vector direction on π plane for the current b value */
  bDirX: number;
  bDirY: number;
  /** Closed polygon points in π-plane coordinates (σ'_1 axis points to +y, x positive to right) */
  mcPolygon: PiPlanePoint[];
  dpPolygon: PiPlanePoint[];
  dpExtPolygon: PiPlanePoint[];
  trescaPolygon: PiPlanePoint[];
  vonMisesPolygon: PiPlanePoint[];
  /** Maximum radius across plotted curves (for consistent SVG scaling) */
  maxRadius: number;
  /** Ratio q / √(3 J_2) at the active b coefficient */
  deviatorFactorAtB: number;
}

const SQRT_2_3 = Math.sqrt(2 / 3);
const SQRT_3_2 = Math.sqrt(3 / 2);
const SQRT_2 = Math.sqrt(2);
const TWO_PI_OVER_3 = (2 * Math.PI) / 3;

/**
 * Computes triaxial compression slope M_c = 6 sinφ' / (3 - sinφ').
 * Compression-positive convention (σ'_1 >= σ'_2 >= σ'_3).
 */
export function computeMc(phiPrimeDeg: number): number {
  const phiRad = (clamp(phiPrimeDeg, 0, 50) * Math.PI) / 180;
  const s = Math.sin(phiRad);
  return (6 * s) / (3 - s);
}

/**
 * Computes triaxial extension slope M_e = 6 sinφ' / (3 + sinφ').
 * Compression-positive convention (σ'_1 >= σ'_2 >= σ'_3).
 */
export function computeMe(phiPrimeDeg: number): number {
  const phiRad = (clamp(phiPrimeDeg, 0, 50) * Math.PI) / 180;
  const s = Math.sin(phiRad);
  return (6 * s) / (3 + s);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Unit deviatoric components (ŝ_1, ŝ_2, ŝ_3) along polar angle `phiRad` on the π plane,
 * where `phiRad = 0` points straight along the +σ'_1 axis (triaxial compression).
 */
function unitDeviatoricAtAngle(phiRad: number): [number, number, number] {
  return [
    SQRT_2_3 * Math.cos(phiRad),
    SQRT_2_3 * Math.cos(phiRad - TWO_PI_OVER_3),
    SQRT_2_3 * Math.cos(phiRad + TWO_PI_OVER_3),
  ];
}

function evalMohrCoulombRho(
  phiRad: number,
  pPrime: number,
  cPrime: number,
  sinPhi: number,
  cosPhi: number
): number {
  const [s1, s2, s3] = unitDeviatoricAtAngle(phiRad);
  const sMax = Math.max(s1, s2, s3);
  const sMin = Math.min(s1, s2, s3);
  const num = 2 * pPrime * sinPhi + 2 * cPrime * cosPhi;
  const den = sMax - sMin - (sMax + sMin) * sinPhi;
  if (den <= 1e-9) return 0;
  return Math.max(0, num / den);
}

function evalTrescaRho(phiRad: number, cuKpa: number): number {
  const [s1, s2, s3] = unitDeviatoricAtAngle(phiRad);
  const sMax = Math.max(s1, s2, s3);
  const sMin = Math.min(s1, s2, s3);
  const den = sMax - sMin;
  if (den <= 1e-9) return 0;
  return Math.max(0, (2 * cuKpa) / den);
}

/**
 * Maps π-plane polar angle (measured clockwise from +y / +σ'_1 axis) and radius ρ
 * into 2D orthonormal coordinates (x right, y up).
 */
function piPolarToCartesian(angleRad: number, rho: number): { x: number; y: number } {
  return {
    x: rho * Math.sin(angleRad),
    y: rho * Math.cos(angleRad),
  };
}

/**
 * Computes 2D/3D soil failure surfaces on both the p'–q plane and the deviatoric π plane
 * under the geotechnical compression-positive convention (σ'_1 >= σ'_2 >= σ'_3).
 */
export function evaluateSoilFailureCriteria(input: FailureCriterionInput): FailureSurfaceSummary {
  const phiPrimeDeg = clamp(input.phiPrimeDeg, 10, 45);
  const peakDeltaPhiDeg = clamp(input.peakDeltaPhiDeg ?? 6, 0, 15);
  const phiPeakDeg = clamp(phiPrimeDeg + peakDeltaPhiDeg, 10, 50);
  const cPrimeKpa = Math.max(0, input.cPrimeKpa);
  const pPrimeKpa = Math.max(10, input.pPrimeKpa);
  const cuKpa = Math.max(5, input.cuKpa);
  const bParam = clamp(input.bParam, 0, 1);
  const dpMatch = input.dpMatch ?? 'compression';

  const phiRad = (phiPrimeDeg * Math.PI) / 180;
  const sinPhi = Math.sin(phiRad);
  const cosPhi = Math.cos(phiRad);

  const mc = (6 * sinPhi) / (3 - sinPhi);
  const me = (6 * sinPhi) / (3 + sinPhi);
  const mcPeak = computeMc(phiPeakDeg);
  const meToMcRatio = (3 - sinPhi) / (3 + sinPhi);

  const q0CompKpa = (6 * cPrimeKpa * cosPhi) / (3 - sinPhi);
  const q0ExtKpa = (6 * cPrimeKpa * cosPhi) / (3 + sinPhi);

  const qfCompKpa = mc * pPrimeKpa + q0CompKpa;
  const qfExtKpa = me * pPrimeKpa + q0ExtKpa;
  const qfUndrainedKpa = 2 * cuKpa;

  // Deviatoric unit components for σ'_1 >= σ'_2 >= σ'_3 parametrized by b = (σ'_2 - σ'_3)/(σ'_1 - σ'_3)
  // s_1 = (2-b)/3 q, s_2 = (2b-1)/3 q, s_3 = -(1+b)/3 q
  const s1Factor = (2 - bParam) / 3;
  const s2Factor = (2 * bParam - 1) / 3;
  const s3Factor = -(1 + bParam) / 3;
  const deviatorFactorAtB = Math.sqrt(1 - bParam + bParam * bParam);
  const rhoOverQ = Math.sqrt((2 / 3) * (1 - bParam + bParam * bParam));

  const xPiNorm = (s2Factor - s3Factor) / (SQRT_2 * rhoOverQ);
  const yPiNorm = (SQRT_3_2 * s1Factor) / rhoOverQ;
  const piAngleRad = Math.atan2(xPiNorm, yPiNorm);
  const piAngleDeg = (piAngleRad * 180) / Math.PI;
  // Lode angle θ_L = piAngle - 30° so compression = -30°, pure shear = 0°, extension = +30°
  const lodeAngleDeg = piAngleDeg - 30;

  const rhoMcComp = SQRT_2_3 * qfCompKpa;
  const rhoMcExt = SQRT_2_3 * qfExtKpa;
  const rhoDpMatch = dpMatch === 'extension' ? rhoMcExt : rhoMcComp;
  const rhoDpExt = rhoMcExt;
  const rhoTrescaComp = SQRT_2_3 * (2 * cuKpa);
  const rhoVonMises = rhoTrescaComp;

  const rhoMcAtB = evalMohrCoulombRho(piAngleRad, pPrimeKpa, cPrimeKpa, sinPhi, cosPhi);
  const rhoDpAtB = rhoDpMatch;
  const rhoTrescaAtB = evalTrescaRho(piAngleRad, cuKpa);
  const rhoVonMisesAtB = rhoVonMises;

  const mcRadiusRatioAtB = rhoMcComp > 1e-9 ? rhoMcAtB / rhoMcComp : 0;
  const trescaRadiusRatioAtB = rhoTrescaComp > 1e-9 ? rhoTrescaAtB / rhoTrescaComp : 0;

  // Sample 120 points around 360° (multiples of 30° capture every vertex of MC & Tresca exactly)
  const sampleCount = 120;
  const mcPolygon: PiPlanePoint[] = [];
  const dpPolygon: PiPlanePoint[] = [];
  const dpExtPolygon: PiPlanePoint[] = [];
  const trescaPolygon: PiPlanePoint[] = [];
  const vonMisesPolygon: PiPlanePoint[] = [];

  for (let i = 0; i < sampleCount; i++) {
    const angleDeg = (i * 360) / sampleCount;
    const angleRad = (angleDeg * Math.PI) / 180;
    const rMc = evalMohrCoulombRho(angleRad, pPrimeKpa, cPrimeKpa, sinPhi, cosPhi);
    const rTr = evalTrescaRho(angleRad, cuKpa);

    const pMc = piPolarToCartesian(angleRad, rMc);
    const pDp = piPolarToCartesian(angleRad, rhoDpMatch);
    const pDpExt = piPolarToCartesian(angleRad, rhoDpExt);
    const pTr = piPolarToCartesian(angleRad, rTr);
    const pVm = piPolarToCartesian(angleRad, rhoVonMises);

    mcPolygon.push({ angleDeg, x: round2(pMc.x), y: round2(pMc.y), rho: round2(rMc) });
    dpPolygon.push({ angleDeg, x: round2(pDp.x), y: round2(pDp.y), rho: round2(rhoDpMatch) });
    dpExtPolygon.push({ angleDeg, x: round2(pDpExt.x), y: round2(pDpExt.y), rho: round2(rhoDpExt) });
    trescaPolygon.push({ angleDeg, x: round2(pTr.x), y: round2(pTr.y), rho: round2(rTr) });
    vonMisesPolygon.push({ angleDeg, x: round2(pVm.x), y: round2(pVm.y), rho: round2(rhoVonMises) });
  }

  const maxRadius = Math.max(rhoMcComp, rhoDpMatch, rhoVonMises, 50);

  return {
    phiPrimeDeg: round2(phiPrimeDeg),
    phiPeakDeg: round2(phiPeakDeg),
    cPrimeKpa: round2(cPrimeKpa),
    pPrimeKpa: round2(pPrimeKpa),
    cuKpa: round2(cuKpa),
    bParam: round2(bParam),
    mc: round3(mc),
    me: round3(me),
    mcPeak: round3(mcPeak),
    meToMcRatio: round4(meToMcRatio),
    q0CompKpa: round2(q0CompKpa),
    q0ExtKpa: round2(q0ExtKpa),
    qfCompKpa: round2(qfCompKpa),
    qfExtKpa: round2(qfExtKpa),
    qfUndrainedKpa: round2(qfUndrainedKpa),
    lodeAngleDeg: round2(lodeAngleDeg),
    piAngleDeg: round2(piAngleDeg),
    rhoMcAtB: round2(rhoMcAtB),
    rhoDpAtB: round2(rhoDpAtB),
    rhoTrescaAtB: round2(rhoTrescaAtB),
    rhoVonMisesAtB: round2(rhoVonMisesAtB),
    mcRadiusRatioAtB: round4(mcRadiusRatioAtB),
    trescaRadiusRatioAtB: round4(trescaRadiusRatioAtB),
    rhoMcComp: round2(rhoMcComp),
    rhoMcExt: round2(rhoMcExt),
    rhoDpMatch: round2(rhoDpMatch),
    rhoDpExt: round2(rhoDpExt),
    rhoTrescaComp: round2(rhoTrescaComp),
    rhoVonMises: round2(rhoVonMises),
    bDirX: round4(xPiNorm),
    bDirY: round4(yPiNorm),
    mcPolygon,
    dpPolygon,
    dpExtPolygon,
    trescaPolygon,
    vonMisesPolygon,
    maxRadius: round2(maxRadius),
    deviatorFactorAtB: round4(deviatorFactorAtB),
  };
}
