export type RigidVirtualWorkMode = 'reaction' | 'moment' | 'shear';

export interface RigidVirtualWorkInputs {
  mode: RigidVirtualWorkMode;
  span: number;
  loadP: number;
  loadPosA: number;
  sectionXc: number;
  deltaScale: number;
}

export interface RigidVirtualWorkResult {
  span: number;
  loadP: number;
  loadPosA: number;
  sectionXc: number;
  deltaScale: number;
  ra: number;
  rb: number;
  /** Generalized internal/support force solved by virtual work */
  generalizedForce: number;
  /** Downward virtual displacement at load application point x = a */
  deltaAtLoadDown: number;
  /** External load virtual work P * deltaAtLoadDown */
  externalWorkP: number;
  /** Virtual work done by the released unknown force/moment (negative of externalWorkP) */
  unknownForceWork: number;
  /** Net total virtual work (should be 0 in equilibrium) */
  totalVirtualWork: number;
  /** Maximum downward hinge drop or slip magnitude */
  mechanismAmplitude: number;
  /** True when mode === 'shear' and loadPosA is effectively at sectionXc */
  atShearDiscontinuity: boolean;
  shearLeftOfLoad: number;
  shearRightOfLoad: number;
  /** Profile points along x (downward positive displacement for plotting) */
  profileLeft: { x: number; vDown: number }[];
  profileRight: { x: number; vDown: number }[];
}

export function clampNum(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function calculateRigidVirtualWork(
  raw: RigidVirtualWorkInputs
): RigidVirtualWorkResult {
  const span = clampNum(raw.span, 2, 16);
  const loadP = clampNum(raw.loadP, 0, 200);
  const loadPosA = clampNum(raw.loadPosA, 0.2, span - 0.2);
  const sectionXc = clampNum(raw.sectionXc, 0.5, span - 0.5);
  const deltaScale = clampNum(raw.deltaScale, 0.1, 2.0);

  const ra = (loadP * (span - loadPosA)) / span;
  const rb = (loadP * loadPosA) / span;

  if (raw.mode === 'reaction') {
    const deltaAUp = deltaScale;
    const vDown = (x: number) => -deltaAUp * (1 - x / span);
    const deltaAtLoadDown = vDown(loadPosA);
    const externalWorkP = loadP * deltaAtLoadDown;
    const unknownForceWork = ra * deltaAUp;
    const steps = 20;
    const profileLeft = Array.from({ length: steps + 1 }, (_, i) => {
      const x = (span * i) / steps;
      return { x, vDown: vDown(x) };
    });
    return {
      span,
      loadP,
      loadPosA,
      sectionXc,
      deltaScale,
      ra,
      rb,
      generalizedForce: ra,
      deltaAtLoadDown,
      externalWorkP,
      unknownForceWork,
      totalVirtualWork: externalWorkP + unknownForceWork,
      mechanismAmplitude: deltaAUp,
      atShearDiscontinuity: false,
      shearLeftOfLoad: ra,
      shearRightOfLoad: -rb,
      profileLeft,
      profileRight: [],
    };
  }

  if (raw.mode === 'moment') {
    const deltaTheta = deltaScale;
    const deltaC = ((sectionXc * (span - sectionXc)) / span) * deltaTheta;
    const vDown = (x: number) =>
      x <= sectionXc
        ? (x / sectionXc) * deltaC
        : ((span - x) / (span - sectionXc)) * deltaC;
    const deltaAtLoadDown = vDown(loadPosA);
    const momentC = (loadP * deltaAtLoadDown) / deltaTheta;
    const externalWorkP = loadP * deltaAtLoadDown;
    const unknownForceWork = -momentC * deltaTheta;

    const profileLeft = [
      { x: 0, vDown: 0 },
      { x: sectionXc, vDown: deltaC },
    ];
    const profileRight = [
      { x: sectionXc, vDown: deltaC },
      { x: span, vDown: 0 },
    ];
    return {
      span,
      loadP,
      loadPosA,
      sectionXc,
      deltaScale,
      ra,
      rb,
      generalizedForce: momentC,
      deltaAtLoadDown,
      externalWorkP,
      unknownForceWork,
      totalVirtualWork: externalWorkP + unknownForceWork,
      mechanismAmplitude: deltaC,
      atShearDiscontinuity: false,
      shearLeftOfLoad: ra,
      shearRightOfLoad: -rb,
      profileLeft,
      profileRight,
    };
  }

  // mode === 'shear': parallel rigid-segment slide at sectionXc
  const deltaV = deltaScale;
  const deltaLeftUp = deltaV * (sectionXc / span);
  const deltaRightDown = deltaV * ((span - sectionXc) / span);
  const atShearDiscontinuity = Math.abs(loadPosA - sectionXc) < 1e-4;
  const vDownAtLoad =
    loadPosA < sectionXc
      ? -(loadPosA / span) * deltaV
      : ((span - loadPosA) / span) * deltaV;
  const shearC = (loadP * vDownAtLoad) / deltaV;
  const externalWorkP = loadP * vDownAtLoad;
  const unknownForceWork = -shearC * deltaV;

  return {
    span,
    loadP,
    loadPosA,
    sectionXc,
    deltaScale,
    ra,
    rb,
    generalizedForce: shearC,
    deltaAtLoadDown: vDownAtLoad,
    externalWorkP,
    unknownForceWork,
    totalVirtualWork: externalWorkP + unknownForceWork,
    mechanismAmplitude: Math.max(deltaLeftUp, deltaRightDown),
    atShearDiscontinuity,
    shearLeftOfLoad: ra,
    shearRightOfLoad: -rb,
    profileLeft: [
      { x: 0, vDown: 0 },
      { x: sectionXc, vDown: -deltaLeftUp },
    ],
    profileRight: [
      { x: sectionXc, vDown: deltaRightDown },
      { x: span, vDown: 0 },
    ],
  };
}

export type ElasticVirtualWorkModel =
  | 'cantilever-tip-v'
  | 'cantilever-tip-theta'
  | 'simple-mid-v'
  | 'truss-2bar';

export interface ElasticVirtualWorkInputs {
  model: ElasticVirtualWorkModel;
  span: number;
  pointLoad: number;
  udl: number;
  ei: number;
  trussHeight: number;
  trussEA: number;
}

export interface ElasticMomentSample {
  x: number;
  realM: number;
  virtualM: number;
  integrand: number;
}

export interface ElasticVirtualWorkResult {
  model: ElasticVirtualWorkModel;
  span: number;
  pointLoad: number;
  udl: number;
  ei: number;
  trussHeight: number;
  trussEA: number;
  /** Generalized displacement in SI base units (m or rad) */
  displacementSI: number;
  /** Generalized displacement in mm (or mrad for rotation) */
  displacementMilli: number;
  pointLoadContributionMilli: number;
  udlContributionMilli: number;
  numericalIntegralMilli: number;
  /** Truss specific quantities */
  memberLength: number;
  trussRealForce: number;
  trussVirtualForce: number;
  samples: ElasticMomentSample[];
}

export function calculateElasticVirtualWork(
  raw: ElasticVirtualWorkInputs
): ElasticVirtualWorkResult {
  const span = clampNum(raw.span, 2, 14);
  const pointLoad = clampNum(raw.pointLoad, 0, 150);
  const udl = clampNum(raw.udl, 0, 50);
  const ei = clampNum(raw.ei, 500, 100000);
  const trussHeight = clampNum(raw.trussHeight, 1, 8);
  const trussEA = clampNum(raw.trussEA, 5000, 500000);

  if (raw.model === 'truss-2bar') {
    const halfSpan = span / 2;
    const memberLength = Math.hypot(halfSpan, trussHeight);
    const trussRealForce = -(pointLoad * memberLength) / (2 * trussHeight);
    const trussVirtualForce = -memberLength / (2 * trussHeight);
    const displacementSI =
      (2 * trussVirtualForce * trussRealForce * memberLength) / trussEA;
    const displacementMilli = displacementSI * 1000;
    return {
      model: raw.model,
      span,
      pointLoad,
      udl,
      ei,
      trussHeight,
      trussEA,
      displacementSI,
      displacementMilli,
      pointLoadContributionMilli: displacementMilli,
      udlContributionMilli: 0,
      numericalIntegralMilli: displacementMilli,
      memberLength,
      trussRealForce,
      trussVirtualForce,
      samples: [],
    };
  }

  let realFn: (x: number) => number;
  let virtualFn: (x: number) => number;
  let pointSI = 0;
  let udlSI = 0;

  if (raw.model === 'cantilever-tip-v') {
    realFn = (x) => -pointLoad * (span - x) - 0.5 * udl * (span - x) ** 2;
    virtualFn = (x) => -(span - x);
    pointSI = (pointLoad * span ** 3) / (3 * ei);
    udlSI = (udl * span ** 4) / (8 * ei);
  } else if (raw.model === 'cantilever-tip-theta') {
    realFn = (x) => -pointLoad * (span - x) - 0.5 * udl * (span - x) ** 2;
    virtualFn = () => -1;
    pointSI = (pointLoad * span ** 2) / (2 * ei);
    udlSI = (udl * span ** 3) / (6 * ei);
  } else {
    // simple-mid-v
    realFn = (x) =>
      0.5 * pointLoad * Math.min(x, span - x) + 0.5 * udl * x * (span - x);
    virtualFn = (x) => 0.5 * Math.min(x, span - x);
    pointSI = (pointLoad * span ** 3) / (48 * ei);
    udlSI = (5 * udl * span ** 4) / (384 * ei);
  }

  const displacementSI = pointSI + udlSI;
  const displacementMilli = displacementSI * 1000;

  // Simpson numerical verification across N=80 subintervals (for piecewise linear functions with kink at midspan, 80 ensures midspan x = L/2 is an even node)
  const nSub = 80;
  const h = span / nSub;
  let simpsonSum = 0;
  for (let i = 0; i <= nSub; i++) {
    const x = i * h;
    const weight = i === 0 || i === nSub ? 1 : i % 2 === 1 ? 4 : 2;
    simpsonSum += weight * ((virtualFn(x) * realFn(x)) / ei);
  }
  const numericalIntegralMilli = ((h / 3) * simpsonSum) * 1000;

  const sampleCount = 40;
  const samples: ElasticMomentSample[] = Array.from({ length: sampleCount + 1 }, (_, i) => {
    const x = (span * i) / sampleCount;
    const realM = realFn(x);
    const virtualM = virtualFn(x);
    return {
      x,
      realM,
      virtualM,
      integrand: (virtualM * realM) / ei,
    };
  });

  return {
    model: raw.model,
    span,
    pointLoad,
    udl,
    ei,
    trussHeight,
    trussEA,
    displacementSI,
    displacementMilli,
    pointLoadContributionMilli: pointSI * 1000,
    udlContributionMilli: udlSI * 1000,
    numericalIntegralMilli,
    memberLength: 0,
    trussRealForce: 0,
    trussVirtualForce: 0,
    samples,
  };
}

/**
 * Downward deflection at x on a simply supported beam (span L, stiffness EI)
 * caused by a unit downward point load at x = a.
 */
export function simplySupportedFlexibility(
  x: number,
  a: number,
  span: number,
  ei: number
): number {
  const b = span - a;
  if (x <= a) {
    return ((b * x) / (6 * ei * span)) * (span * span - b * b - x * x);
  }
  const xr = span - x;
  return ((a * xr) / (6 * ei * span)) * (span * span - a * a - xr * xr);
}

export interface ReciprocalBeamInputs {
  span: number;
  ei: number;
  x1: number;
  x2: number;
  p1: number;
  p2: number;
}

export interface ReciprocalBeamResult {
  span: number;
  ei: number;
  x1: number;
  x2: number;
  p1: number;
  p2: number;
  /** Unit flexibility delta_12 (mm/kN): deflection at x1 due to 1 kN at x2 */
  delta12MmPerKn: number;
  /** Unit flexibility delta_21 (mm/kN): deflection at x2 due to 1 kN at x1 */
  delta21MmPerKn: number;
  /** Deflection at x2 due to P1 at x1 (mm) */
  v21Mm: number;
  /** Deflection at x1 due to P2 at x2 (mm) */
  v12Mm: number;
  /** Betti work W12 = P1 * v12 (N*m = kN*mm) */
  bettiWork12Nm: number;
  /** Betti work W21 = P2 * v21 (N*m = kN*mm) */
  bettiWork21Nm: number;
  curveState1Mm: { x: number; vMm: number }[];
  curveState2Mm: { x: number; vMm: number }[];
}

export function calculateReciprocalBeam(
  raw: ReciprocalBeamInputs
): ReciprocalBeamResult {
  const span = clampNum(raw.span, 4, 16);
  const ei = clampNum(raw.ei, 1000, 100000);
  const x1 = clampNum(raw.x1, 0.5, span - 0.5);
  const x2 = clampNum(raw.x2, 0.5, span - 0.5);
  const p1 = clampNum(raw.p1, 1, 120);
  const p2 = clampNum(raw.p2, 1, 120);

  const delta12 = simplySupportedFlexibility(x1, x2, span, ei);
  const delta21 = simplySupportedFlexibility(x2, x1, span, ei);
  const v21Mm = p1 * delta21 * 1000;
  const v12Mm = p2 * delta12 * 1000;
  const bettiWork12Nm = p1 * v12Mm; // kN * mm = N * m
  const bettiWork21Nm = p2 * v21Mm;

  const n = 40;
  const curveState1Mm = Array.from({ length: n + 1 }, (_, i) => {
    const x = (span * i) / n;
    return { x, vMm: p1 * simplySupportedFlexibility(x, x1, span, ei) * 1000 };
  });
  const curveState2Mm = Array.from({ length: n + 1 }, (_, i) => {
    const x = (span * i) / n;
    return { x, vMm: p2 * simplySupportedFlexibility(x, x2, span, ei) * 1000 };
  });

  return {
    span,
    ei,
    x1,
    x2,
    p1,
    p2,
    delta12MmPerKn: delta12 * 1000,
    delta21MmPerKn: delta21 * 1000,
    v21Mm,
    v12Mm,
    bettiWork12Nm,
    bettiWork21Nm,
    curveState1Mm,
    curveState2Mm,
  };
}

export type InfluenceTarget = 'RA' | 'VC' | 'MC';

export interface InfluenceLineInputs {
  span: number;
  target: InfluenceTarget;
  sectionXc: number;
  loadPosX: number;
  loadP1: number;
  loadP2: number;
  axleDist: number;
  liveUdl: number;
}

export interface InfluenceLineResult {
  span: number;
  target: InfluenceTarget;
  sectionXc: number;
  loadPosX: number;
  loadP1: number;
  loadP2: number;
  axleDist: number;
  liveUdl: number;
  axle2PosX: number | null;
  ordinateAtP1: number;
  ordinateAtP2: number;
  influenceArea: number;
  truckResponse: number;
  udlResponse: number;
  totalResponse: number;
  maxTruckResponse: number;
  maxTruckFrontX: number;
  minTruckResponse: number;
  minTruckFrontX: number;
  maxTotalResponse: number;
  minTotalResponse: number;
  points: { x: number; ordinate: number }[];
}

export function evaluateInfluenceOrdinate(
  target: InfluenceTarget,
  x: number,
  span: number,
  sectionXc: number,
  sideHint: 'left' | 'right' = 'right'
): number {
  if (x < -1e-9 || x > span + 1e-9) return 0;
  const xc = clampNum(x, 0, span);
  if (target === 'RA') {
    return 1 - xc / span;
  }
  if (target === 'MC') {
    return xc <= sectionXc
      ? (xc * (span - sectionXc)) / span
      : (sectionXc * (span - xc)) / span;
  }
  // target === 'VC'
  if (Math.abs(xc - sectionXc) < 1e-7) {
    return sideHint === 'left' ? -sectionXc / span : 1 - sectionXc / span;
  }
  return xc < sectionXc ? -xc / span : 1 - xc / span;
}

export function calculateInfluenceLine(
  raw: InfluenceLineInputs
): InfluenceLineResult {
  const span = clampNum(raw.span, 4, 20);
  const sectionXc = clampNum(raw.sectionXc, 0.5, span - 0.5);
  const loadPosX = clampNum(raw.loadPosX, 0, span);
  const loadP1 = clampNum(raw.loadP1, 0, 200);
  const loadP2 = clampNum(raw.loadP2, 0, 200);
  const axleDist = clampNum(raw.axleDist, 0.5, Math.max(1, span - 0.5));
  const liveUdl = clampNum(raw.liveUdl, 0, 40);

  const evalTruckAt = (frontX: number, hint: 'left' | 'right' = 'right'): number => {
    const o1 = evaluateInfluenceOrdinate(raw.target, frontX, span, sectionXc, hint);
    const rearX = frontX - axleDist;
    const o2 =
      rearX >= -1e-9 && rearX <= span + 1e-9
        ? evaluateInfluenceOrdinate(raw.target, rearX, span, sectionXc, hint)
        : 0;
    return loadP1 * o1 + loadP2 * o2;
  };

  const rearX = loadPosX - axleDist;
  const axle2PosX = rearX >= 0 && rearX <= span ? rearX : null;
  const ordinateAtP1 = evaluateInfluenceOrdinate(raw.target, loadPosX, span, sectionXc, 'right');
  const ordinateAtP2 =
    axle2PosX !== null
      ? evaluateInfluenceOrdinate(raw.target, axle2PosX, span, sectionXc, 'right')
      : 0;

  let influenceArea = 0;
  if (raw.target === 'RA') {
    influenceArea = 0.5 * span;
  } else if (raw.target === 'MC') {
    influenceArea = 0.5 * sectionXc * (span - sectionXc);
  } else {
    influenceArea = 0.5 * span - sectionXc;
  }

  const truckResponse = loadP1 * ordinateAtP1 + loadP2 * ordinateAtP2;
  const udlResponse = liveUdl * influenceArea;
  const totalResponse = truckResponse + udlResponse;

  // Scan critical points across frontX in [0, span + axleDist] (including exact one-sided limits for shear jumps)
  const maxFrontX = span + axleDist;
  const eps = 1e-5;
  const candidates: { x: number; hint: 'left' | 'right' }[] = [
    { x: 0, hint: 'right' },
    { x: span, hint: 'left' },
    { x: span, hint: 'right' },
    { x: maxFrontX, hint: 'left' },
    { x: clampNum(axleDist - eps, 0, maxFrontX), hint: 'left' },
    { x: clampNum(axleDist, 0, maxFrontX), hint: 'right' },
    { x: clampNum(sectionXc, 0, maxFrontX), hint: 'left' },
    { x: clampNum(sectionXc, 0, maxFrontX), hint: 'right' },
    { x: clampNum(sectionXc + axleDist, 0, maxFrontX), hint: 'left' },
    { x: clampNum(sectionXc + axleDist, 0, maxFrontX), hint: 'right' },
  ];
  for (let i = 0; i <= 100; i++) {
    const x = (maxFrontX * i) / 100;
    candidates.push({ x, hint: x < sectionXc ? 'left' : 'right' });
  }

  let maxTruckResponse = -Infinity;
  let maxTruckFrontX = 0;
  let minTruckResponse = Infinity;
  let minTruckFrontX = 0;

  for (const cand of candidates) {
    const val = evalTruckAt(cand.x, cand.hint);
    if (val > maxTruckResponse) {
      maxTruckResponse = val;
      maxTruckFrontX = cand.x;
    }
    if (val < minTruckResponse) {
      minTruckResponse = val;
      minTruckFrontX = cand.x;
    }
  }

  // Construct exact polyline points including jump at x = sectionXc for VC
  const points: { x: number; ordinate: number }[] = [];
  if (raw.target === 'RA') {
    points.push({ x: 0, ordinate: 1 }, { x: span, ordinate: 0 });
  } else if (raw.target === 'MC') {
    points.push(
      { x: 0, ordinate: 0 },
      { x: sectionXc, ordinate: (sectionXc * (span - sectionXc)) / span },
      { x: span, ordinate: 0 }
    );
  } else {
    points.push(
      { x: 0, ordinate: 0 },
      { x: sectionXc, ordinate: -sectionXc / span },
      { x: sectionXc, ordinate: 1 - sectionXc / span },
      { x: span, ordinate: 0 }
    );
  }

  return {
    span,
    target: raw.target,
    sectionXc,
    loadPosX,
    loadP1,
    loadP2,
    axleDist,
    liveUdl,
    axle2PosX,
    ordinateAtP1,
    ordinateAtP2,
    influenceArea,
    truckResponse,
    udlResponse,
    totalResponse,
    maxTruckResponse,
    maxTruckFrontX,
    minTruckResponse,
    minTruckFrontX,
    maxTotalResponse: maxTruckResponse + udlResponse,
    minTotalResponse: minTruckResponse + udlResponse,
    points,
  };
}

export interface CastiglianoProppedInputs {
  span: number;
  ei: number;
  pointLoad: number;
  loadPosA: number;
  udl: number;
  trialRb: number;
}

export interface CastiglianoProppedResult {
  span: number;
  ei: number;
  pointLoad: number;
  loadPosA: number;
  udl: number;
  trialRb: number;
  /** Exact roller reaction RB* minimizing total strain energy U (kN) */
  exactRb: number;
  /** Exact vertical reaction at fixed end A (kN) */
  exactRa: number;
  /** Exact fixed-end bending moment MA* (kN*m, tension-side positive; typically negative hogging) */
  exactMa: number;
  /** Minimum strain energy U(RB*) in kJ (= kN*m) */
  minStrainEnergyKJ: number;
  /** Strain energy at trial reaction U(trialRb) in kJ */
  trialStrainEnergyKJ: number;
  /** Compatibility error at B: deltaB = dU/dRB (mm, upward positive for trialRb > exactRb) */
  trialDeltaBMm: number;
  /** Energy curve U(X) samples around exactRb */
  energyCurve: { xRb: number; energyKJ: number }[];
  /** BMD samples along x in [0, span] for exact and trial reaction */
  bmdSamples: { x: number; exactM: number; trialM: number }[];
}

export function calculateCastiglianoProppedCantilever(
  raw: CastiglianoProppedInputs
): CastiglianoProppedResult {
  const span = clampNum(raw.span, 3, 14);
  const ei = clampNum(raw.ei, 1000, 100000);
  const pointLoad = clampNum(raw.pointLoad, 0, 120);
  const loadPosA = clampNum(raw.loadPosA, 0.5, span - 0.5);
  const udl = clampNum(raw.udl, 0, 40);

  const exactRb =
    (3 / 8) * udl * span +
    (pointLoad * loadPosA ** 2 * (3 * span - loadPosA)) / (2 * span ** 3);
  const exactRa = pointLoad + udl * span - exactRb;
  const exactMa = exactRb * span - 0.5 * udl * span ** 2 - pointLoad * loadPosA;

  const maxTrial = Math.max(20, Math.ceil((pointLoad + udl * span) * 1.2));
  const trialRb = clampNum(raw.trialRb, 0, maxTrial);

  const b = span - loadPosA;
  const u0Numerator =
    (udl ** 2 * span ** 5) / 20 +
    (pointLoad ** 2 * loadPosA ** 3) / 3 +
    udl *
      pointLoad *
      (span ** 4 / 4 - (b * span ** 3) / 3 + b ** 4 / 12);
  const u0 = u0Numerator / (2 * ei);
  const coeffA = span ** 3 / (6 * ei);
  const minStrainEnergyKJ = Math.max(0, u0 - coeffA * exactRb ** 2);
  const energyAt = (xRb: number) => minStrainEnergyKJ + coeffA * (xRb - exactRb) ** 2;

  const trialStrainEnergyKJ = energyAt(trialRb);
  const trialDeltaBMm = (((span ** 3) / (3 * ei)) * (trialRb - exactRb)) * 1000;

  const xMin = 0;
  const xMax = Math.max(exactRb * 1.8, trialRb * 1.15, 10);
  const curveSteps = 40;
  const energyCurve = Array.from({ length: curveSteps + 1 }, (_, i) => {
    const xRb = xMin + ((xMax - xMin) * i) / curveSteps;
    return { xRb, energyKJ: energyAt(xRb) };
  });

  const bmdMomentAt = (x: number, rbVal: number) => {
    const s = span - x;
    return rbVal * s - 0.5 * udl * s * s - (x < loadPosA ? pointLoad * (loadPosA - x) : 0);
  };

  const bmdSteps = 48;
  const bmdSamples = Array.from({ length: bmdSteps + 1 }, (_, i) => {
    const x = (span * i) / bmdSteps;
    return {
      x,
      exactM: bmdMomentAt(x, exactRb),
      trialM: bmdMomentAt(x, trialRb),
    };
  });

  return {
    span,
    ei,
    pointLoad,
    loadPosA,
    udl,
    trialRb,
    exactRb,
    exactMa,
    exactRa,
    minStrainEnergyKJ,
    trialStrainEnergyKJ,
    trialDeltaBMm,
    energyCurve,
    bmdSamples,
  };
}

export interface PotentialEnergy1DResult {
  k: number;
  loadP: number;
  uTrialMm: number;
  uExactMm: number;
  strainEnergyJ: number;
  loadPotentialJ: number;
  totalPotentialJ: number;
  minTotalPotentialJ: number;
  forceResidualKn: number;
}

export function calculatePotentialEnergy1D(
  kKnPerM: number,
  loadP: number,
  uTrialMm: number
): PotentialEnergy1DResult {
  const k = clampNum(kKnPerM, 100, 10000);
  const P = clampNum(loadP, 0, 200);
  const uExactM = P / k;
  const uExactMm = uExactM * 1000;
  const uTrialM = clampNum(uTrialMm, 0, Math.max(40, uExactMm * 2)) / 1000;

  // 1 kN * m = 1000 J
  const strainEnergyJ = 0.5 * k * uTrialM ** 2 * 1000;
  const loadPotentialJ = -P * uTrialM * 1000;
  const totalPotentialJ = strainEnergyJ + loadPotentialJ;
  const minTotalPotentialJ = -0.5 * k * uExactM ** 2 * 1000;
  const forceResidualKn = k * uTrialM - P;

  return {
    k,
    loadP: P,
    uTrialMm: uTrialM * 1000,
    uExactMm,
    strainEnergyJ,
    loadPotentialJ,
    totalPotentialJ,
    minTotalPotentialJ,
    forceResidualKn,
  };
}
