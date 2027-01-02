import { round2, round3, round4 } from './mathUtils';

export { round2, round3, round4 };

export type StrainSignConvention = 'compression' | 'tension';

export interface StrainInput {
  convention: StrainSignConvention;
  h0Mm: number; // initial specimen height H0 (mm)
  deltaHMm: number; // H - H0 (mm), negative = shortening
  d0Mm: number; // initial diameter / width D0 (mm)
  deltaDMm: number; // D - D0 (mm), positive = lateral expansion
  gammaXYPct: number; // engineering shear strain γ_xy in % (1% = 0.01 rad)
  e0: number; // initial void ratio e0
}

export interface StrainResult {
  convention: StrainSignConvention;
  epsAxialPct: number; // ε_a (%)
  epsRadialPct: number; // ε_r (%)
  epsVolPct: number; // ε_v (%)
  deltaE: number; // void ratio change Δe
  gammaXYPct: number; // engineering shear strain γ_xy (%)
  epsTensorXYPct: number; // tensor shear strain ε_xy = γ_xy / 2 (%)
  gammaMaxCompPct: number; // maximum shear strain γ_max = ε_1 - ε_3 (compression-pos, %)
  epsDeviatoricCompPct: number; // triaxial deviatoric strain ε_s = 2/3(ε_1 - ε_3) (%)
  undrainedGammaEquivPct: number; // 1.5 * |ε_a| for ν = 0.5 saturated undrained (%)
  mohrStrainCenterPct: number; // C_ε in active sign convention (%)
  mohrStrainRadiusPct: number; // R_ε (%)
  epsPrincipal1Pct: number; // ε_1 in active sign convention (%)
  epsPrincipal3Pct: number; // ε_3 in active sign convention (%)
}

/**
 * ひずみの定義と符号規約計算
 * - 土質力学（圧縮正）: ε = -ΔL / L0, ε_v = -ΔV / V0 = -Δe / (1 + e0)
 * - 構造力学（引張正）: ε = +ΔL / L0, ε_v = +ΔV / V0
 */
export function calculateStrainDefinitions(input: StrainInput): StrainResult {
  const h0 = Math.max(1, input.h0Mm);
  const d0 = Math.max(1, input.d0Mm);
  const sign = input.convention === 'compression' ? -1 : 1;

  const epsAxialPct = sign * (input.deltaHMm / h0) * 100;
  const epsRadialPct = sign * (input.deltaDMm / d0) * 100;
  const epsVolPct = epsAxialPct + 2 * epsRadialPct;

  // Physical compression-positive volumetric strain for void ratio change
  const epsVolComp = -(input.deltaHMm / h0) - 2 * (input.deltaDMm / d0);
  const deltaE = -(1 + Math.max(0.1, input.e0)) * epsVolComp;

  const gammaXYPct = input.gammaXYPct;
  const epsTensorXYPct = gammaXYPct / 2;

  const epsAComp = -(input.deltaHMm / h0) * 100;
  const epsRComp = -(input.deltaDMm / d0) * 100;
  const mohrStrainCenterPct = (epsAxialPct + epsRadialPct) / 2;
  const mohrStrainRadiusPct = Math.hypot((epsAxialPct - epsRadialPct) / 2, epsTensorXYPct);
  const epsPrincipal1Pct = mohrStrainCenterPct + mohrStrainRadiusPct;
  const epsPrincipal3Pct = mohrStrainCenterPct - mohrStrainRadiusPct;
  const gammaMaxCompPct = epsPrincipal1Pct - epsPrincipal3Pct;
  const epsDeviatoricCompPct = (2 / 3) * (epsAComp - epsRComp);
  const undrainedGammaEquivPct = 1.5 * Math.abs(epsAComp);

  return {
    convention: input.convention,
    epsAxialPct: round3(epsAxialPct),
    epsRadialPct: round3(epsRadialPct),
    epsVolPct: round3(epsVolPct),
    deltaE: round4(deltaE),
    gammaXYPct: round3(gammaXYPct),
    epsTensorXYPct: round3(epsTensorXYPct),
    gammaMaxCompPct: round3(gammaMaxCompPct),
    epsDeviatoricCompPct: round3(epsDeviatoricCompPct),
    undrainedGammaEquivPct: round3(undrainedGammaEquivPct),
    mohrStrainCenterPct: round3(mohrStrainCenterPct),
    mohrStrainRadiusPct: round3(mohrStrainRadiusPct),
    epsPrincipal1Pct: round3(epsPrincipal1Pct),
    epsPrincipal3Pct: round3(epsPrincipal3Pct),
  };
}

export type LoadingProcess = 'consolidation' | 'shear';
export type SoilDensityState = 'dense' | 'loose';

export interface ConsolidationShearInput {
  process: LoadingProcess;
  density: SoilDensityState;
  p0Kpa: number; // initial effective mean stress p'0 (kPa)
  k0: number; // K0 = σ'_r / σ'_a for consolidation (e.g. 0.5)
  phiDeg: number; // effective friction angle φ' (deg)
  progress: number; // 0 to 1
}

export interface ConsolidationShearResult {
  sigmaA: number;
  sigmaR: number;
  pPrime: number;
  q: number;
  stressRatioEta: number; // q / p'
  kRatio: number; // σ'_r / σ'_a
  criticalSlopeM: number; // 6 sinφ' / (3 - sinφ')
  mohrCenter: number;
  mohrRadius: number;
  isFailureReached: boolean;
  volumetricStrainPct: number; // compression-positive (%)
  dilatancyTendency: 'contraction' | 'dilation' | 'densification';
  pathPoints: { pPrime: number; q: number }[];
}

/**
 * 圧密（応力比一定）とせん断（応力比増大）の対比およびダイレイタンシー計算
 */
export function calculateConsolidationVsShear(
  input: ConsolidationShearInput
): ConsolidationShearResult {
  const phiRad = (Math.max(15, Math.min(45, input.phiDeg)) * Math.PI) / 180;
  const sinPhi = Math.sin(phiRad);
  const criticalSlopeM = (6 * sinPhi) / (3 - sinPhi);
  const p0 = Math.max(40, input.p0Kpa);
  const k0 = Math.max(0.3, Math.min(1.0, input.k0));
  const eta0 = (3 * (1 - k0)) / (1 + 2 * k0);
  const t = Math.max(0, Math.min(1, input.progress));

  const pathPoints: { pPrime: number; q: number }[] = [];
  const steps = 20;

  if (input.process === 'consolidation') {
    // K0 圧密: 応力比 η = η0 を保ったまま p' を p0 -> 2.4 * p0 へ増大
    const pTarget = p0 * (1 + 1.4 * t);
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * t;
      const pi = p0 * (1 + 1.4 * s);
      pathPoints.push({ pPrime: round2(pi), q: round2(eta0 * pi) });
    }
    const q = eta0 * pTarget;
    const sigmaR = pTarget - q / 3;
    const sigmaA = sigmaR + q;
    const epsV = (input.density === 'loose' ? 4.2 : 1.6) * t;
    return {
      sigmaA: round2(sigmaA),
      sigmaR: round2(sigmaR),
      pPrime: round2(pTarget),
      q: round2(q),
      stressRatioEta: round3(eta0),
      kRatio: round3(sigmaR / Math.max(1e-6, sigmaA)),
      criticalSlopeM: round3(criticalSlopeM),
      mohrCenter: round2((sigmaA + sigmaR) / 2),
      mohrRadius: round2((sigmaA - sigmaR) / 2),
      isFailureReached: false,
      volumetricStrainPct: round2(epsV),
      dilatancyTendency: 'densification',
      pathPoints,
    };
  }

  // せん断過程: 側圧 σ'_r = σ'_r0 一定のまま軸圧 σ'_a を破壊線へ近づける（Δq/Δp' = 3）
  const q0 = eta0 * p0;
  const sigmaR0 = p0 - q0 / 3;
  // Failure q at constant sigmaR0 (c' = 0): q_f = 2 σ'_r0 sinφ' / (1 - sinφ')
  const qMaxPossible = (2 * sigmaR0 * sinPhi) / (1 - sinPhi);
  const peakFactor = input.density === 'dense' ? 1.0 : 0.92;
  const qTarget = q0 + (qMaxPossible * peakFactor - q0) * t;

  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * t;
    const qi = q0 + (qMaxPossible * peakFactor - q0) * s;
    const pi = sigmaR0 + qi / 3;
    pathPoints.push({ pPrime: round2(pi), q: round2(qi) });
  }

  const pPrime = sigmaR0 + qTarget / 3;
  const sigmaA = sigmaR0 + qTarget;
  const eta = qTarget / Math.max(1e-6, pPrime);

  // Dilatancy volumetric strain (compression positive):
  // dense: slight initial contraction then dilation (negative ε_v)
  // loose: monotonic contraction (positive ε_v)
  const epsV =
    input.density === 'dense'
      ? 0.25 * Math.sin(Math.PI * Math.min(1, t * 2)) - 2.4 * Math.pow(Math.max(0, t - 0.18) / 0.82, 1.3)
      : 2.8 * (1 - Math.exp(-2.6 * t));

  return {
    sigmaA: round2(sigmaA),
    sigmaR: round2(sigmaR0),
    pPrime: round2(pPrime),
    q: round2(qTarget),
    stressRatioEta: round3(eta),
    kRatio: round3(sigmaR0 / Math.max(1e-6, sigmaA)),
    criticalSlopeM: round3(criticalSlopeM),
    mohrCenter: round2((sigmaA + sigmaR0) / 2),
    mohrRadius: round2((sigmaA - sigmaR0) / 2),
    isFailureReached: eta >= criticalSlopeM * 0.985,
    volumetricStrainPct: round2(epsV),
    dilatancyTendency: input.density === 'dense' && t > 0.25 ? 'dilation' : 'contraction',
    pathPoints,
  };
}

export type DirectShearBoundary = 'constant-pressure' | 'constant-volume';

export interface DirectShearInput {
  boundary: DirectShearBoundary;
  density: SoilDensityState;
  sigma0Kpa: number; // initial normal stress σ_0 (kPa)
  phiCvDeg: number; // critical state friction angle φ_cv (deg)
  cKpa?: number; // cohesion c (kPa, default 0)
  deltaMm: number; // horizontal shear displacement δ (0 ~ 8 mm)
}

export interface DirectShearPoint {
  deltaMm: number;
  tauNomKpa: number;
  tauCorrectedKpa: number;
  sigmaKpa: number;
  deltaHMm: number; // + = expansion (upward), - = contraction (settlement)
}

export interface DirectShearResult {
  current: DirectShearPoint;
  areaRatioPct: number; // remaining contact area A(δ) / A0 (%)
  tauPeakKpa: number;
  tauResidualKpa: number;
  cApparentKpa: number; // apparent peak cohesion
  phiPeakDeg: number;
  curve: DirectShearPoint[];
}

function directShearContactAreaRatio(deltaMm: number, diameterMm = 60): number {
  const r = diameterMm / 2;
  const d = Math.max(0, Math.min(diameterMm * 0.9, deltaMm));
  if (d === 0) return 1;
  const term = d / (2 * r);
  const a0 = Math.PI * r * r;
  const area = 2 * r * r * Math.acos(term) - (d / 2) * Math.sqrt(4 * r * r - d * d);
  return Math.max(0.2, area / a0);
}

/**
 * 一面せん断試験（定圧条件 vs 等体積条件、密な土 vs 緩い土）の応答モデル
 * 直径 60 mm (6 cm), 高さ 20 mm (2 cm) の標準円盤供試体
 */
export function calculateDirectShearResponse(input: DirectShearInput): DirectShearResult {
  const sigma0 = Math.max(25, input.sigma0Kpa);
  const phiCvDeg = Math.max(20, Math.min(42, input.phiCvDeg));
  const phiCvRad = (phiCvDeg * Math.PI) / 180;
  const tanPhiCv = Math.tan(phiCvRad);
  const baseCohesion = Math.max(0, input.cKpa ?? 0);
  const psiPeakDeg = input.density === 'dense' ? 10 : 0;
  const phiPeakDeg = phiCvDeg + psiPeakDeg;
  const cApparentKpa = baseCohesion + (input.density === 'dense' ? 12 : 0);

  const evalPoint = (d: number): DirectShearPoint => {
    const areaRatio = directShearContactAreaRatio(d, 60);
    if (input.boundary === 'constant-pressure') {
      const sigma = sigma0;
      const tauCv = baseCohesion + sigma * tanPhiCv;
      let tauNom: number;
      let deltaHMm: number;

      if (input.density === 'dense') {
        // Peak around δ = 1.6 mm then softens to τ_cv
        const rise = 1 - Math.exp(-d / 0.55);
        const peakBump = (d / 1.6) * Math.exp(1 - d / 1.6);
        const peakExtra = sigma * (Math.tan((phiPeakDeg * Math.PI) / 180) - tanPhiCv) + 12;
        tauNom = tauCv * rise + peakExtra * Math.pow(peakBump, 1.35) * (d <= 0 ? 0 : 1);
        // Slight initial compression then strong dilation (+ΔH)
        const initComp = -0.06 * Math.exp(-Math.pow((d - 0.35) / 0.35, 2));
        const dilation = 0.65 * Math.pow(Math.max(0, d - 0.3) / (d + 1.3), 1.15);
        deltaHMm = d === 0 ? 0 : initComp + dilation;
      } else {
        // Loose: monotonic approach to τ_cv, monotonic contraction (-ΔH)
        tauNom = tauCv * (1 - Math.exp(-d / 1.4));
        deltaHMm = -0.72 * (1 - Math.exp(-d / 1.6));
      }

      return {
        deltaMm: round2(d),
        tauNomKpa: round2(tauNom),
        tauCorrectedKpa: round2(tauNom / areaRatio),
        sigmaKpa: round2(sigma),
        deltaHMm: round3(deltaHMm),
      };
    }

    // 等体積条件 (e = const., ΔH = 0):
    // 緩い砂は収縮したいが高さ一定のため σ が減少、密な砂は膨張したいが抑えられるため σ が増加
    let sigma: number;
    if (input.density === 'dense') {
      const initialDip = -0.08 * sigma0 * Math.exp(-Math.pow((d - 0.4) / 0.4, 2));
      const gain = 0.45 * sigma0 * (1 - Math.exp(-Math.max(0, d - 0.25) / 1.8));
      sigma = Math.max(10, sigma0 + (d === 0 ? 0 : initialDip + gain));
    } else {
      sigma = Math.max(10, sigma0 * (1 - 0.48 * (1 - Math.exp(-d / 1.5))));
    }
    const mobilization = 1 - Math.exp(-d / (input.density === 'dense' ? 0.8 : 1.1));
    const tauNom = (baseCohesion + sigma * tanPhiCv) * mobilization;
    return {
      deltaMm: round2(d),
      tauNomKpa: round2(tauNom),
      tauCorrectedKpa: round2(tauNom / areaRatio),
      sigmaKpa: round2(sigma),
      deltaHMm: 0,
    };
  };

  const curve: DirectShearPoint[] = [];
  for (let i = 0; i <= 40; i++) {
    curve.push(evalPoint(i * 0.2));
  }

  const current = evalPoint(Math.max(0, Math.min(8, input.deltaMm)));
  const areaRatioPct = round2(directShearContactAreaRatio(current.deltaMm, 60) * 100);
  const tauPeakKpa = round2(Math.max(...curve.map((pt) => pt.tauNomKpa)));
  const tauResidualKpa = round2(curve[curve.length - 1].tauNomKpa);

  return {
    current,
    areaRatioPct,
    tauPeakKpa,
    tauResidualKpa,
    cApparentKpa: round2(cApparentKpa),
    phiPeakDeg: round2(phiPeakDeg),
    curve,
  };
}

export type TriaxialTestType = 'CD' | 'CU-bar' | 'UU';
export type TriaxialSoilHistory = 'nc-loose' | 'oc-dense';

export interface TriaxialInput {
  testType: TriaxialTestType;
  soilHistory: TriaxialSoilHistory;
  sigmaCPrimeKpa: number; // consolidation effective confining pressure σ'_c (kPa)
  backPressureKpa: number; // initial pore water pressure u_0 (kPa)
  skemptonB: number; // Skempton B (0.5 ~ 1.0)
  skemptonAf: number; // Skempton A at failure (-0.4 ~ 1.2)
  phiPrimeDeg: number; // effective friction angle φ' (deg)
  cPrimeKpa: number; // effective cohesion c' (kPa)
  loadRatio: number; // 0 ~ 1 of failure deviator stress
}

export interface TriaxialPathPoint {
  q: number;
  pTotal: number;
  pPrime: number;
  deltaU: number;
  epsVolPct: number;
}

export interface TriaxialResult {
  sigma3Total: number;
  sigma1Total: number;
  sigma3Prime: number;
  sigma1Prime: number;
  u0: number;
  deltaU: number;
  uTotal: number;
  q: number;
  qFailure: number;
  pTotal: number;
  pPrime: number;
  criticalSlopeM: number;
  epsVolPct: number; // CD test volume strain (compression positive, %)
  skemptonAInstant: number;
  isAtFailure: boolean;
  isFailureUnbounded: boolean;
  espPoints: TriaxialPathPoint[];
}

const UU_INTRINSIC_SIGMA_PRIME_KPA = 100;

/**
 * 三軸圧縮試験（CD / CU-bar / UU）の応力・間隙水圧・有効応力経路計算
 * 側圧一定圧縮載荷 (Δσ_3 = 0, Δσ_1 = q) を標準とする
 * - CD / CU-bar: 圧密有効側圧 σ'_c に圧密してからせん断（UU では圧密なし）
 * - UU: 圧密を行わず非排水のまま全側圧を載荷するため、初期残留有効応力 σ'_0 = 100 kPa に対し
 *       Δu_conf = B * σ_3 が生じ、飽和（B = 1.0）では q_f = 2c_u が全側圧非依存（φ_u = 0）となる
 */
export function calculateTriaxialResponse(input: TriaxialInput): TriaxialResult {
  const sigmaC = Math.max(30, input.sigmaCPrimeKpa);
  const u0 = Math.max(0, input.backPressureKpa);
  const B = Math.max(0.2, Math.min(1.0, input.skemptonB));
  const phiRad = (Math.max(15, Math.min(44, input.phiPrimeDeg)) * Math.PI) / 180;
  const sinPhi = Math.sin(phiRad);
  const cosPhi = Math.cos(phiRad);
  const criticalSlopeM = (6 * sinPhi) / (3 - sinPhi);
  const cPrime = Math.max(0, input.cPrimeKpa);

  const isUU = input.testType === 'UU';
  const sigma3Total = sigmaC + u0;
  const sigma3EffectiveStart = isUU
    ? UU_INTRINSIC_SIGMA_PRIME_KPA + (1 - B) * sigma3Total
    : sigmaC;

  // Direct closed-form Mohr-Coulomb failure load with Δu_shear = B * A_f * q:
  // q_f [1 + (2 B A_f - 1) sinφ'] = 2 c' cosφ' + 2 σ'_{3,0} sinφ'
  const effectiveBA = input.testType === 'CD' ? 0 : B * input.skemptonAf;
  const numerator = 2 * cPrime * cosPhi + 2 * sigma3EffectiveStart * sinPhi;
  const denom = 1 + (2 * effectiveBA - 1) * sinPhi;
  const isFailureUnbounded = denom <= 0.05;
  const qFailure = isFailureUnbounded
    ? Math.max(10, Math.min(sigma3EffectiveStart * 6, numerator / 0.05))
    : Math.max(10, numerator / denom);

  const calcDeltaUShear = (qVal: number): number => {
    if (input.testType === 'CD') return 0;
    return B * input.skemptonAf * qVal;
  };
  const duConf = isUU ? B * sigma3Total : 0;

  const ratio = Math.max(0, Math.min(1, input.loadRatio));
  const espPoints: TriaxialPathPoint[] = [];
  const steps = 20;

  for (let i = 0; i <= steps; i++) {
    const r = (i / steps) * ratio;
    const qi = qFailure * r;
    const pTot = sigma3Total + qi / 3;
    const duShear = calcDeltaUShear(qi);
    const du = duConf + duShear;
    const pEff = sigma3EffectiveStart + qi / 3 - duShear;
    const epsV =
      input.testType === 'CD'
        ? input.soilHistory === 'nc-loose'
          ? 3.2 * (1 - Math.exp(-2.4 * r))
          : 0.3 * Math.sin(Math.PI * Math.min(1, r * 2)) - 2.2 * Math.pow(Math.max(0, r - 0.2) / 0.8, 1.3)
        : 0;
    espPoints.push({
      q: round2(qi),
      pTotal: round2(pTot),
      pPrime: round2(pEff),
      deltaU: round2(du),
      epsVolPct: round2(epsV),
    });
  }

  const last = espPoints[espPoints.length - 1];
  const sigma1Total = sigma3Total + last.q;
  const uBaseline = isUU ? -UU_INTRINSIC_SIGMA_PRIME_KPA : u0;
  const uTotal = uBaseline + last.deltaU;
  const sigma3Prime = sigma3Total - uTotal;
  const sigma1Prime = sigma1Total - uTotal;
  const lastDuShear = last.deltaU - duConf;
  const skemptonAInstant = last.q > 1e-6 && B > 1e-6 ? lastDuShear / (B * last.q) : input.skemptonAf;

  return {
    sigma3Total: round2(sigma3Total),
    sigma1Total: round2(sigma1Total),
    sigma3Prime: round2(sigma3Prime),
    sigma1Prime: round2(sigma1Prime),
    u0: round2(uBaseline),
    deltaU: round2(last.deltaU),
    uTotal: round2(uTotal),
    q: round2(last.q),
    qFailure: round2(qFailure),
    pTotal: round2(last.pTotal),
    pPrime: round2(last.pPrime),
    criticalSlopeM: round3(criticalSlopeM),
    epsVolPct: round2(last.epsVolPct),
    skemptonAInstant: round3(skemptonAInstant),
    isAtFailure: !isFailureUnbounded && ratio >= 0.99,
    isFailureUnbounded,
    espPoints,
  };
}
