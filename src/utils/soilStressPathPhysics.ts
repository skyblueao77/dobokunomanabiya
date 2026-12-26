import { round2, round3 } from './mathUtils';

export { round2, round3 };

export type StressPathDrainage = 'CD' | 'CU-bar';
export type StressPathSoilState = 'nc-clay' | 'loose-sand' | 'oc-dense';

export interface StressPathInput {
  /** Drained (CD) or consolidated-undrained with pore pressure measurement (CU-bar) */
  drainage: StressPathDrainage;
  /** Soil history / density state */
  soilState: StressPathSoilState;
  /** Initial isotropic effective confining pressure p'_0 (kPa) */
  p0PrimeKpa: number;
  /** Initial back pressure (pore water pressure) u_0 (kPa) */
  backPressureKpa: number;
  /** Critical state stress ratio M = q_f / p'_f */
  criticalRatioM: number;
  /** Loading progress ratio in [0, 1] (maps to axial strain ε_a = 0 -> 15%) */
  progress: number;
}

export interface StressPathPoint {
  step: number;
  axialStrainPct: number;
  pTotal: number;
  pPrime: number;
  q: number;
  /** Total pore water pressure u = u_0 + Δu = p - p' */
  uTotal: number;
  /** Excess pore water pressure Δu = u - u_0 */
  deltaU: number;
  /** Volumetric strain ε_v (%) under compression-positive convention (+ = contraction, - = dilation) */
  epsVolPct: number;
  /** Mobilized stress ratio η = q / p' */
  eta: number;
  /** True once phase transformation line is crossed (OC/dense CU-bar) */
  pastPtl: boolean;
}

export interface StressPathResult {
  drainage: StressPathDrainage;
  soilState: StressPathSoilState;
  p0PrimeKpa: number;
  p0TotalKpa: number;
  u0Kpa: number;
  criticalRatioM: number;
  /** Phase transformation line slope M_PTL (relevant for OC/dense soils) */
  ptlRatioM: number;
  /** Equivalent critical-state friction angle φ'_cv (deg) from sinφ'_cv = 3M/(6+M) */
  phiCvDeg: number;
  /** Characteristic reference CD failure q_cv = 3 M p'_0 / (3 - M) */
  qfCdKpa: number;
  /** Current state point at `progress` */
  current: StressPathPoint;
  /** Terminal / critical-state point at progress = 1 */
  finalPoint: StressPathPoint;
  /** Full trajectory sampled from ε_a = 0% to 15% */
  fullPath: StressPathPoint[];
  /** Active trajectory truncated up to `progress` */
  activePath: StressPathPoint[];
  /** Approximate liquefaction proximity metric (0-100%) for undrained loose sand */
  liquefactionIndexPct: number;
  /** Sawtooth apparent friction angle φ'_app = φ'_cv + ψ (deg) at peak dilatancy */
  peakDilatancyAngleDeg: number;
  apparentPeakPhiDeg: number;
  /** True if current point has reached the CSL envelope */
  isAtCriticalState: boolean;
  /** Maximum axes for SVG plotting */
  maxPKpa: number;
  maxQKpa: number;
  /** Minimum/maximum excess pore pressure across full path */
  minDeltaUKpa: number;
  maxDeltaUKpa: number;
  /** Minimum/maximum volumetric strain across full path */
  minEpsVolPct: number;
  maxEpsVolPct: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Converts critical state stress ratio M (triaxial compression) to equivalent φ'_cv (deg).
 * M = 6 sinφ' / (3 - sinφ')  <=>  sinφ' = 3M / (6 + M)
 */
export function phiCvFromM(m: number): number {
  const sinPhi = clamp((3 * m) / (6 + m), 0, 0.999);
  return (Math.asin(sinPhi) * 180) / Math.PI;
}

/**
 * Computes apparent shear strength angle under simple sawtooth dilatancy model:
 * τ / σ' = tan(φ'_cv + ψ).
 */
export function sawtoothApparentPhiDeg(phiCvDeg: number, psiDeg: number): number {
  return clamp(phiCvDeg + psiDeg, 0, 65);
}

/**
 * Computes drained (CD) or undrained (CU-bar) stress paths (TSP & ESP) and
 * excess pore water pressure / volumetric strain evolution in p'-q space
 * under the geotechnical compression-positive convention.
 *
 * Guarantees the exact geometric identity at every point:
 *   pTotal - pPrime = uTotal = u0 + deltaU
 * and constant-cell-pressure TSP slope:
 *   Δq / ΔpTotal = 3
 */
export function calculateStressPathResponse(input: StressPathInput): StressPathResult {
  const p0Prime = Math.max(40, input.p0PrimeKpa);
  const u0 = Math.max(0, input.backPressureKpa);
  const p0Total = p0Prime + u0;
  const M = clamp(input.criticalRatioM, 0.75, 1.65);
  const ptlRatioM = 0.8 * M;
  const phiCvDeg = phiCvFromM(M);
  const progress = clamp(input.progress, 0, 1);

  const qfCd = (3 * M * p0Prime) / (3 - M);
  const steps = 40;
  const maxAxialStrainPct = 15;

  const isDense = input.soilState === 'oc-dense';
  const isLooseSand = input.soilState === 'loose-sand';
  const peakDilatancyAngleDeg = isDense ? 10 : 0;
  const apparentPeakPhiDeg = sawtoothApparentPhiDeg(phiCvDeg, peakDilatancyAngleDeg);

  // Modified Cam-Clay parameter Λ = 1 - κ/λ for NC clay vs high-contractiveness loose sand
  const lambdaRatio = isLooseSand ? 1.55 : 0.8;

  const fullPath: StressPathPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const axialStrainPct = s * maxAxialStrainPct;

    let pPrime = p0Prime;
    let q = 0;
    let epsVolPct = 0;
    let pastPtl = false;

    if (input.drainage === 'CD') {
      // Drained constant cell pressure: Δu = 0, Δq/Δp' = 3 strictly
      if (isDense) {
        // Strain-hardening to peak above CSL then softening back toward q_cv
        const rise = 1 - Math.exp(-s / 0.16);
        const peakBump = (s / 0.28) * Math.exp(1 - s / 0.28);
        const peakExtra = 0.22 * qfCd * Math.pow(peakBump, 1.25);
        q = qfCd * rise + peakExtra * (s === 0 ? 0 : 1);
        pPrime = p0Prime + q / 3;
        // Slight initial contraction (+), then dilation (-) approaching steady volume
        const initComp = 0.45 * Math.exp(-Math.pow((s - 0.12) / 0.1, 2)) * (s === 0 ? 0 : 1);
        const dilation = 3.2 * (1 - Math.exp(-Math.max(0, s - 0.14) / 0.32));
        epsVolPct = s === 0 ? 0 : initComp - dilation;
        pastPtl = s > 0.14;
      } else {
        // NC clay or loose sand: monotonic contraction (+ε_v), approaching q_cv asymptotically
        const rise = (1 - Math.exp(-s / 0.26)) / (1 - Math.exp(-1 / 0.26));
        q = qfCd * rise;
        pPrime = p0Prime + q / 3;
        const maxComp = isLooseSand ? 5.2 : 3.6;
        epsVolPct = maxComp * (1 - Math.exp(-s / 0.28)) / (1 - Math.exp(-1 / 0.28));
        pastPtl = false;
      }
    } else {
      // Undrained (CU-bar): ε_v = 0 identically
      epsVolPct = 0;
      if (!isDense) {
        // Modified Cam-Clay undrained path: p'/p'0 = (M^2 / (M^2 + η^2))^Λ, q = η p'
        // For loose sand, larger Λ bends ESP sharply left toward low p' (liquefaction approach)
        const etaProgress = Math.pow(s, 0.72);
        const eta = M * etaProgress;
        if (isLooseSand) {
          // Very loose sand exhibits slight peak softening in q while p' continues dropping
          pPrime = p0Prime * Math.pow((M * M) / (M * M + eta * eta), lambdaRatio);
          q = eta * pPrime;
        } else {
          pPrime = p0Prime * Math.pow((M * M) / (M * M + eta * eta), lambdaRatio);
          q = eta * pPrime;
        }
        pastPtl = false;
      } else {
        // OC clay / dense sand:
        // Phase 1 (0 <= s <= sPtl): slight contraction (Δu > 0), ESP moves left to PTL (η = M_PTL)
        // Phase 2 (sPtl < s <= 1): dilation (dΔu < 0), ESP turns right at PTL toward CSL with Δu_f < 0
        const sPtl = 0.28;
        const pPtl = 0.85 * p0Prime;
        const qPtl = ptlRatioM * pPtl;
        // Choose terminal state on CSL guaranteed to have Δu_f < 0 (p'_f > p'_0 + q_f / 3)
        const pFinal = (3 / (3 - M)) * p0Prime * 1.24;
        const qFinal = M * pFinal;

        if (s <= sPtl) {
          const u = s / sPtl;
          // Smooth curve leaving (p0, 0) steeply upward and hitting (pPtl, qPtl) with dp'/dq = 0
          q = qPtl * Math.sin((u * Math.PI) / 2);
          pPrime = p0Prime - (p0Prime - pPtl) * (1 - Math.cos(u * Math.PI)) / 2;
          pastPtl = s >= sPtl;
        } else {
          const u = (s - sPtl) / (1 - sPtl);
          // Smooth cubic ease with zero horizontal derivative at u = 0 (tangent turnaround at PTL)
          const easeP = u * u * (3 - 2 * u);
          const easeQ = 1 - Math.pow(1 - u, 1.35);
          pPrime = pPtl + (pFinal - pPtl) * easeP;
          q = qPtl + (qFinal - qPtl) * easeQ;
          // Clamp upper envelope smoothly so curve finishes precisely on CSL q = M p'
          if (i === steps) {
            pPrime = pFinal;
            q = qFinal;
          }
          pastPtl = true;
        }
      }
    }

    const pTotal = p0Total + q / 3;
    // Exact geometric identity: p - p' = u = u0 + Δu
    const uTotal = pTotal - pPrime;
    const deltaU = uTotal - u0;
    const eta = pPrime > 1e-6 ? q / pPrime : 0;

    fullPath.push({
      step: i,
      axialStrainPct: round2(axialStrainPct),
      pTotal: round2(pTotal),
      pPrime: round2(pPrime),
      q: round2(q),
      uTotal: round2(uTotal),
      deltaU: round2(deltaU),
      epsVolPct: round2(epsVolPct),
      eta: round3(eta),
      pastPtl,
    });
  }

  const activeIdx = Math.round(progress * steps);
  const activePath = fullPath.slice(0, activeIdx + 1);
  const current = fullPath[activeIdx];
  const finalPoint = fullPath[fullPath.length - 1];

  const minP = Math.min(...fullPath.map((pt) => pt.pPrime));
  const liquefactionIndexPct =
    input.drainage === 'CU-bar' && !isDense
      ? round2(clamp(((p0Prime - minP) / p0Prime) * 100, 0, 100))
      : 0;

  const isAtCriticalState =
    progress >= 0.96 || (current.eta >= M * 0.985 && current.axialStrainPct >= 8);

  const maxPKpa = Math.max(
    p0Total * 1.6,
    ...fullPath.map((pt) => pt.pTotal),
    ...fullPath.map((pt) => pt.pPrime)
  );
  const maxQKpa = Math.max(
    qfCd * 1.25,
    ...fullPath.map((pt) => pt.q),
    M * maxPKpa * 0.6
  );

  const deltaUValues = fullPath.map((pt) => pt.deltaU);
  const epsVValues = fullPath.map((pt) => pt.epsVolPct);

  return {
    drainage: input.drainage,
    soilState: input.soilState,
    p0PrimeKpa: round2(p0Prime),
    p0TotalKpa: round2(p0Total),
    u0Kpa: round2(u0),
    criticalRatioM: round3(M),
    ptlRatioM: round3(ptlRatioM),
    phiCvDeg: round2(phiCvDeg),
    qfCdKpa: round2(qfCd),
    current,
    finalPoint,
    fullPath,
    activePath,
    liquefactionIndexPct,
    peakDilatancyAngleDeg,
    apparentPeakPhiDeg: round2(apparentPeakPhiDeg),
    isAtCriticalState,
    maxPKpa: round2(maxPKpa * 1.08),
    maxQKpa: round2(maxQKpa * 1.12),
    minDeltaUKpa: round2(Math.min(0, ...deltaUValues)),
    maxDeltaUKpa: round2(Math.max(10, ...deltaUValues)),
    minEpsVolPct: round2(Math.min(-0.5, ...epsVValues)),
    maxEpsVolPct: round2(Math.max(0.5, ...epsVValues)),
  };
}
