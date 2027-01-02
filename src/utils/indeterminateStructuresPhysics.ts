/**
 * 不静定構造物の解法（応力法・たわみ角法・固定モーメント法／ハーディ・クロス法）
 *
 * 日本の土木工学標準符号規約（AGENTS.md 準拠）:
 * - 曲げモーメント図 (BMD): 下側引張正（sagging positive, 負値＝上側引張/hogging）
 * - 鉛直たわみ・支点沈下: 下向き正（downward positive）
 * - たわみ角法・固定モーメント法の材端モーメント M_ij, 節点回転角 θ_i, 部材角 R_ij: 時計回り正（CW positive）
 *   → BMD への変換: 材端 i (x=0+) では M_BMD = +M_ij, 材端 j (x=L-) では M_BMD = -M_ji
 */

export type IndeterminateLoadType = 'point' | 'udl' | 'combined';
export type SupportEndType = 'fixed' | 'pinned';

export interface BeamSamplePoint {
  x: number;
  v: number; // kN
  m: number; // kN·m (tension-bottom positive)
  yMm: number; // mm (downward positive)
}

export interface IndeterminacyInputs {
  memberCount: number; // m
  reactionCount: number; // r
  jointCount: number; // j
  hingeCount: number; // h
}

export interface IndeterminacyResult {
  degree: number;
  classification: 'unstable' | 'determinate' | 'indeterminate';
  formulaText: string;
}

export function computeIndeterminacyDegree(inputs: IndeterminacyInputs): IndeterminacyResult {
  const m = Math.max(1, Math.round(inputs.memberCount));
  const r = Math.max(0, Math.round(inputs.reactionCount));
  const j = Math.max(2, Math.round(inputs.jointCount));
  const h = Math.max(0, Math.round(inputs.hingeCount));
  const degree = 3 * m + r - 3 * j - h;
  const classification: IndeterminacyResult['classification'] =
    degree < 0 ? 'unstable' : degree === 0 ? 'determinate' : 'indeterminate';
  return {
    degree,
    classification,
    formulaText: `n = 3(${m}) + ${r} - 3(${j}) - ${h} = ${degree}`,
  };
}

function resolveLoads(
  span: number,
  loadType: IndeterminateLoadType,
  pointLoad: number,
  loadPosA: number,
  udl: number
) {
  const p = loadType === 'udl' ? 0 : Math.max(0, pointLoad);
  const w = loadType === 'point' ? 0 : Math.max(0, udl);
  const a = Math.min(Math.max(0, loadPosA), span);
  const b = span - a;
  return { p, w, a, b };
}

function fixedEndMomentsCW(span: number, p: number, a: number, w: number): { cIJ: number; cJI: number } {
  const b = span - a;
  const l2 = span * span;
  const cIJ = -(p * a * b * b) / l2 - (w * l2) / 12;
  const cJI = (p * a * a * b) / l2 + (w * l2) / 12;
  return { cIJ, cJI };
}

function buildSortedPositions(span: number, loadPosA: number, hasPointLoad: boolean, segments = 48): number[] {
  const set = new Set<number>();
  for (let i = 0; i <= segments; i++) {
    set.add((span * i) / segments);
  }
  if (hasPointLoad && loadPosA > 0 && loadPosA < span) {
    set.add(loadPosA);
  }
  return Array.from(set).sort((u, v) => u - v);
}

/**
 * 単純な小次元連立一次方程式 A x = b を部分ピボット選択付きガウス消去法で解く。
 */
function solveLinearSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  if (n === 0) return [];
  const a = matrix.map((row, idx) => [...row, rhs[idx]]);

  let maxEntry = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const av = Math.abs(matrix[r][c]);
      if (av > maxEntry) maxEntry = av;
    }
  }
  const tol = 1e-12 * Math.max(1, maxEntry);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(a[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(a[r][col]);
      if (val > pivotAbs) {
        pivotAbs = val;
        pivotRow = r;
      }
    }
    if (pivotAbs < tol) {
      throw new Error('Singular structural stiffness matrix');
    }
    if (pivotRow !== col) {
      const tmp = a[col];
      a[col] = a[pivotRow];
      a[pivotRow] = tmp;
    }
    const diag = a[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = a[r][col] / diag;
      for (let c = col; c <= n; c++) {
        a[r][c] -= factor * a[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = a[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= a[r][c] * x[c];
    }
    x[r] = sum / a[r][r];
  }
  return x;
}

/**
 * 梁左端 x=0 での材端モーメント M_ij (CW正), 反力 R_i (上向き正), 回転角 θ_i (CW正) から
 * 任意位置 x のたわみ y(x) (下向き正, m) を解析的に厳密計算する。
 *
 * 曲率関係: EI y''(x) = -M_BMD(x)
 * M_BMD(x) = M_ij + R_i x - w x^2 / 2 - P <x - a>
 * EI y'(x) = EI θ_i - M_ij x - R_i x^2 / 2 + w x^3 / 6 + P <x - a>^2 / 2
 * EI y(x)  = EI θ_i x - M_ij x^2 / 2 - R_i x^3 / 6 + w x^4 / 24 + P <x - a>^3 / 6
 */
function evalSpanBeamExact(
  x: number,
  mIJ: number,
  rLeft: number,
  p: number,
  a: number,
  w: number,
  ei: number,
  thetaLeftCW: number,
  yLeftM: number,
  side: 'left' | 'right' = 'right'
): { v: number; m: number; yMm: number } {
  const xa = Math.max(0, x - a);
  const hasP = side === 'left' ? (x > a ? p : 0) : x >= a && p > 0 ? p : 0;
  const v = rLeft - w * x - hasP;
  const m = mIJ + rLeft * x - 0.5 * w * x * x - p * xa;
  const eiY =
    ei * thetaLeftCW * x -
    0.5 * mIJ * x * x -
    (rLeft * x * x * x) / 6 +
    (w * x * x * x * x) / 24 +
    (p * xa * xa * xa) / 6;
  return { v, m, yMm: (yLeftM + eiY / ei) * 1000 };
}

function sampleSpanBeamPoints(
  span: number,
  mIJ: number,
  rLeft: number,
  p: number,
  a: number,
  w: number,
  ei: number,
  thetaLeftCW: number,
  yLeftM: number,
  segments = 56
): BeamSamplePoint[] {
  const hasInteriorP = p > 0 && a > 0 && a < span;
  const xs = buildSortedPositions(span, a, hasInteriorP, segments);
  const points: BeamSamplePoint[] = [];
  for (const x of xs) {
    if (hasInteriorP && Math.abs(x - a) < 1e-9) {
      points.push({ x, ...evalSpanBeamExact(x, mIJ, rLeft, p, a, w, ei, thetaLeftCW, yLeftM, 'left') });
      points.push({ x, ...evalSpanBeamExact(x, mIJ, rLeft, p, a, w, ei, thetaLeftCW, yLeftM, 'right') });
    } else {
      points.push({ x, ...evalSpanBeamExact(x, mIJ, rLeft, p, a, w, ei, thetaLeftCW, yLeftM, 'right') });
    }
  }
  return points;
}

// ============================================================
// Ch.1 応力法（Force Method / Compatibility Method）
// ============================================================

export interface ProppedCantileverInputs {
  span: number; // L (m)
  loadType: IndeterminateLoadType;
  pointLoad: number; // P (kN)
  loadPosA: number; // a from fixed end A (m)
  udl: number; // w (kN/m)
  eiKnm2: number; // EI (kN·m^2)
  settlementBMm: number; // downward settlement of roller B (mm)
}

export interface ProppedCantileverResult {
  indeterminacyDegree: 1;
  deltaB0Mm: number; // primary cantilever tip deflection (mm, downward +)
  deltaBBMmPerKn: number; // flexibility coefficient (mm/kN)
  settlementBMm: number;
  rA: number; // kN (upward +)
  rB: number; // kN (upward +)
  mA: number; // kN·m (BMD tension-bottom +; negative = hogging)
  mAB_CW: number; // kN·m (CW + on end A)
  mMaxPos: number; // max sagging moment (kN·m)
  xMaxPos: number; // m
  maxDeflectionMm: number; // mm (downward +)
  xMaxDeflection: number; // m
  equilibriumForceResidual: number;
  equilibriumMomentResidual: number;
  compatibilityResidualMm: number;
  points: BeamSamplePoint[];
}

export function solveProppedCantileverForceMethod(
  inputs: ProppedCantileverInputs
): ProppedCantileverResult {
  const span = Math.max(1, inputs.span);
  const ei = Math.max(100, inputs.eiKnm2);
  const { p, w, a } = resolveLoads(span, inputs.loadType, inputs.pointLoad, inputs.loadPosA, inputs.udl);
  const deltaSettleM = inputs.settlementBMm / 1000;

  // Primary structure: cantilever fixed at A, roller B released
  const deltaB0Point = (p * a * a * (3 * span - a)) / (6 * ei);
  const deltaB0Udl = (w * span ** 4) / (8 * ei);
  const deltaB0M = deltaB0Point + deltaB0Udl;
  const deltaBBMPerKn = span ** 3 / (3 * ei);

  // Compatibility: deltaB0 - R_B * deltaBB = delta_sB
  const rB = (deltaB0M - deltaSettleM) / deltaBBMPerKn;
  const rA = p + w * span - rB;
  // BMD at A: from right end FBD, M_BMD(0) = R_B*L - wL^2/2 - P*a
  const mA = rB * span - 0.5 * w * span * span - p * a;
  const mAB_CW = mA;

  const points: BeamSamplePoint[] = sampleSpanBeamPoints(span, mA, rA, p, a, w, ei, 0, 0, 56);

  let mMaxPos = -Infinity;
  let xMaxPos = 0;
  let maxDeflectionMm = 0;
  let xMaxDeflection = 0;
  for (const pt of points) {
    if (pt.m > mMaxPos) {
      mMaxPos = pt.m;
      xMaxPos = pt.x;
    }
    if (Math.abs(pt.yMm) > Math.abs(maxDeflectionMm)) {
      maxDeflectionMm = pt.yMm;
      xMaxDeflection = pt.x;
    }
  }

  const endY = points[points.length - 1].yMm;
  return {
    indeterminacyDegree: 1,
    deltaB0Mm: deltaB0M * 1000,
    deltaBBMmPerKn: deltaBBMPerKn * 1000,
    settlementBMm: inputs.settlementBMm,
    rA,
    rB,
    mA,
    mAB_CW,
    mMaxPos,
    xMaxPos,
    maxDeflectionMm,
    xMaxDeflection,
    equilibriumForceResidual: rA + rB - (p + w * span),
    equilibriumMomentResidual: mA + rA * span - 0.5 * w * span * span - p * (span - a),
    compatibilityResidualMm: endY - inputs.settlementBMm,
    points,
  };
}

export interface FixedFixedBeamInputs {
  span: number;
  loadType: IndeterminateLoadType;
  pointLoad: number;
  loadPosA: number;
  udl: number;
  eiKnm2: number;
  settlementBMm: number;
}

export interface FixedFixedBeamResult {
  indeterminacyDegree: 2; // vertical/moment bending indeterminacy (axial ignored)
  f11: number; // L / (3 EI) (rad/(kN·m))
  f12: number; // L / (6 EI)
  thetaA0Rad: number; // simply supported rotation at A (CW +)
  thetaB0Rad: number; // simply supported rotation at B (CCW +)
  psiRad: number; // chord rotation δB / L (CW +)
  x1HogA: number; // redundant hogging moment at A (kN·m, top tension +)
  x2HogB: number; // redundant hogging moment at B (kN·m, top tension +)
  mAB_CW: number; // CW + member-end moment at A
  mBA_CW: number; // CW + member-end moment at B
  mBmdA: number; // tension-bottom + at x=0
  mBmdB: number; // tension-bottom + at x=L
  mMid: number; // tension-bottom + at x=L/2
  mMaxPos: number;
  xMaxPos: number;
  rA: number;
  rB: number;
  maxDeflectionMm: number;
  xMaxDeflection: number;
  equilibriumForceResidual: number;
  equilibriumMomentResidual: number;
  points: BeamSamplePoint[];
}

export function solveFixedFixedBeamForceMethod(
  inputs: FixedFixedBeamInputs
): FixedFixedBeamResult {
  const span = Math.max(1, inputs.span);
  const ei = Math.max(100, inputs.eiKnm2);
  const { p, w, a, b } = resolveLoads(span, inputs.loadType, inputs.pointLoad, inputs.loadPosA, inputs.udl);
  const psiRad = inputs.settlementBMm / 1000 / span;

  // Primary beam: simply supported AB; redundants X1 (hogging at A), X2 (hogging at B)
  const f11 = span / (3 * ei);
  const f12 = span / (6 * ei);
  const thetaA0Rad = (p * a * b * (span + b)) / (6 * ei * span) + (w * span ** 3) / (24 * ei);
  const thetaB0Rad = (p * a * b * (span + a)) / (6 * ei * span) + (w * span ** 3) / (24 * ei);

  const [x1HogA, x2HogB] = solveLinearSystem(
    [
      [f11, f12],
      [f12, f11],
    ],
    [thetaA0Rad + psiRad, thetaB0Rad - psiRad]
  );

  // Convert hogging redundants to CW-positive member-end moments and BMD values
  const mAB_CW = -x1HogA;
  const mBA_CW = x2HogB;
  const mBmdA = mAB_CW;
  const mBmdB = -mBA_CW;

  const rA = (p * b + 0.5 * w * span * span - (mAB_CW + mBA_CW)) / span;
  const rB = p + w * span - rA;

  const points: BeamSamplePoint[] = sampleSpanBeamPoints(span, mBmdA, rA, p, a, w, ei, 0, 0, 56);

  const mMid = evalSpanBeamExact(span / 2, mBmdA, rA, p, a, w, ei, 0, 0).m;

  let mMaxPos = -Infinity;
  let xMaxPos = 0;
  let maxDeflectionMm = 0;
  let xMaxDeflection = 0;
  for (const pt of points) {
    if (pt.m > mMaxPos) {
      mMaxPos = pt.m;
      xMaxPos = pt.x;
    }
    if (Math.abs(pt.yMm) > Math.abs(maxDeflectionMm)) {
      maxDeflectionMm = pt.yMm;
      xMaxDeflection = pt.x;
    }
  }

  return {
    indeterminacyDegree: 2,
    f11,
    f12,
    thetaA0Rad,
    thetaB0Rad,
    psiRad,
    x1HogA,
    x2HogB,
    mAB_CW,
    mBA_CW,
    mBmdA,
    mBmdB,
    mMid,
    mMaxPos,
    xMaxPos,
    rA,
    rB,
    maxDeflectionMm,
    xMaxDeflection,
    equilibriumForceResidual: rA + rB - (p + w * span),
    equilibriumMomentResidual: mBmdA + rA * span - 0.5 * w * span * span - p * b - mBmdB,
    points,
  };
}

// ============================================================
// Ch.2 たわみ角法（Slope-Deflection Method）
// ============================================================

export interface TwoSpanSlopeDeflectionInputs {
  span1: number; // L_AB (m)
  span2: number; // L_BC (m)
  ei1Knm2: number; // EI_AB (kN·m^2)
  ei2Knm2: number; // EI_BC (kN·m^2)
  endA: SupportEndType;
  endC: SupportEndType;
  udl1: number; // w1 (kN/m)
  pointLoad1: number; // P1 (kN)
  loadPos1: number; // a1 from A (m)
  udl2: number; // w2 (kN/m)
  pointLoad2: number; // P2 (kN)
  loadPos2: number; // a2 from B (m)
  settlementBMm: number; // downward settlement of interior support B (mm)
}

export interface TwoSpanSlopeDeflectionResult {
  ek1: number; // EI1 / L1 (kN·m)
  ek2: number; // EI2 / L2 (kN·m)
  rAB: number; // chord rotation of AB (CW +)
  rBC: number; // chord rotation of BC (CW +)
  cAB: number;
  cBA: number;
  cBC: number;
  cCB: number;
  thetaA: number; // rad (CW +)
  thetaB: number;
  thetaC: number;
  mAB: number; // CW + member-end moment
  mBA: number;
  mBC: number;
  mCB: number;
  bmdA: number; // tension-bottom +
  bmdB: number;
  bmdC: number;
  rA: number; // vertical reaction upward + (kN)
  rB: number;
  rC: number;
  maxPosM: number;
  maxNegM: number;
  equilibriumResidualB: number;
  equilibriumForceResidual: number;
  span1Points: BeamSamplePoint[];
  span2Points: BeamSamplePoint[];
}

export function solveTwoSpanSlopeDeflection(
  inputs: TwoSpanSlopeDeflectionInputs
): TwoSpanSlopeDeflectionResult {
  const l1 = Math.max(1, inputs.span1);
  const l2 = Math.max(1, inputs.span2);
  const ei1 = Math.max(100, inputs.ei1Knm2);
  const ei2 = Math.max(100, inputs.ei2Knm2);
  const p1 = Math.max(0, inputs.pointLoad1);
  const w1 = Math.max(0, inputs.udl1);
  const a1 = Math.min(Math.max(0, inputs.loadPos1), l1);
  const p2 = Math.max(0, inputs.pointLoad2);
  const w2 = Math.max(0, inputs.udl2);
  const a2 = Math.min(Math.max(0, inputs.loadPos2), l2);

  const deltaBM = inputs.settlementBMm / 1000;
  const rAB = deltaBM / l1;
  const rBC = -deltaBM / l2;

  const ek1 = ei1 / l1;
  const ek2 = ei2 / l2;
  const k1 = 2 * ek1; // 2EK1
  const k2 = 2 * ek2; // 2EK2

  const { cIJ: cAB, cJI: cBA } = fixedEndMomentsCW(l1, p1, a1, w1);
  const { cIJ: cBC, cJI: cCB } = fixedEndMomentsCW(l2, p2, a2, w2);

  // Full 3-DOF matrix for [thetaA, thetaB, thetaC], replacing fixed DOFs with identity
  const mat: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const rhs: number[] = [0, 0, 0];

  // Row 0: A (M_AB = 0 if pinned, thetaA = 0 if fixed)
  if (inputs.endA === 'pinned') {
    mat[0][0] = 2 * k1;
    mat[0][1] = k1;
    rhs[0] = 3 * k1 * rAB - cAB;
  } else {
    mat[0][0] = 1;
    rhs[0] = 0;
  }

  // Row 1: B (M_BA + M_BC = 0)
  mat[1][0] = k1;
  mat[1][1] = 2 * k1 + 2 * k2;
  mat[1][2] = k2;
  rhs[1] = 3 * k1 * rAB + 3 * k2 * rBC - cBA - cBC;

  // Row 2: C (M_CB = 0 if pinned, thetaC = 0 if fixed)
  if (inputs.endC === 'pinned') {
    mat[2][1] = k2;
    mat[2][2] = 2 * k2;
    rhs[2] = 3 * k2 * rBC - cCB;
  } else {
    mat[2][2] = 1;
    rhs[2] = 0;
  }

  const [thetaA, thetaB, thetaC] = solveLinearSystem(mat, rhs);

  const mAB = k1 * (2 * thetaA + thetaB - 3 * rAB) + cAB;
  const mBA = k1 * (thetaA + 2 * thetaB - 3 * rAB) + cBA;
  const mBC = k2 * (2 * thetaB + thetaC - 3 * rBC) + cBC;
  const mCB = k2 * (thetaB + 2 * thetaC - 3 * rBC) + cCB;

  // Vertical reactions from each span free-body (taking CW moments positive)
  const rA = (p1 * (l1 - a1) + 0.5 * w1 * l1 * l1 - (mAB + mBA)) / l1;
  const rBLeft = p1 + w1 * l1 - rA;
  const rBRight = (p2 * (l2 - a2) + 0.5 * w2 * l2 * l2 - (mBC + mCB)) / l2;
  const rC = p2 + w2 * l2 - rBRight;
  const rB = rBLeft + rBRight;

  const span1Xs = buildSortedPositions(l1, a1, p1 > 0, 32);
  const span1Points: BeamSamplePoint[] = span1Xs.map((x) => ({
    x,
    ...evalSpanBeamExact(x, mAB, rA, p1, a1, w1, ei1, thetaA, 0),
  }));

  const span2Xs = buildSortedPositions(l2, a2, p2 > 0, 32);
  const span2Points: BeamSamplePoint[] = span2Xs.map((x) => {
    const sample = evalSpanBeamExact(x, mBC, rBRight, p2, a2, w2, ei2, thetaB, deltaBM);
    return { x: l1 + x, ...sample };
  });

  const allPoints = [...span1Points, ...span2Points];
  let maxPosM = -Infinity;
  let maxNegM = Infinity;
  for (const pt of allPoints) {
    if (pt.m > maxPosM) maxPosM = pt.m;
    if (pt.m < maxNegM) maxNegM = pt.m;
  }

  return {
    ek1,
    ek2,
    rAB,
    rBC,
    cAB,
    cBA,
    cBC,
    cCB,
    thetaA,
    thetaB,
    thetaC,
    mAB,
    mBA,
    mBC,
    mCB,
    bmdA: mAB,
    bmdB: -mBA,
    bmdC: -mCB,
    rA,
    rB,
    rC,
    maxPosM,
    maxNegM,
    equilibriumResidualB: mBA + mBC,
    equilibriumForceResidual: rA + rB + rC - (p1 + w1 * l1 + p2 + w2 * l2),
    span1Points,
    span2Points,
  };
}

// ============================================================
// Ch.3 固定モーメント法（ハーディ・クロス法 / Moment Distribution）
// ============================================================

export interface DistributionSpanInput {
  length: number;
  eiKnm2: number;
  udl: number;
  pointLoad: number;
  loadPos: number;
}

export interface MomentDistributionInputs {
  spans: DistributionSpanInput[]; // length 2 or 3
  endLeft: SupportEndType;
  endRight: SupportEndType;
  cycles: number; // integer 0..8
}

export interface DistributionRow {
  kind: 'fem' | 'pin-release' | 'balance' | 'carryover';
  cycle: number; // 0 for fem/pin-release, 1..cycles for iterations
  values: number[]; // length = 2 * spanCount: [M_01, M_10, M_12, M_21, ...]
}

export interface MomentDistributionResult {
  spanCount: number;
  cyclesApplied: number;
  memberLabels: string[]; // ['AB', 'BA', 'BC', 'CB', ...]
  jointNames: string[]; // ['A', 'B', 'C', ...]
  stiffnessK: number[]; // effective relative stiffness K or K' per span
  distributionFactors: number[]; // DF per member end (length = 2 * spanCount)
  rows: DistributionRow[];
  finalMomentsCW: number[]; // current cycle cumulative CW moments
  exactMomentsCW: number[]; // exact converged CW moments (slope-deflection matrix)
  maxErrorVsExact: number; // kN·m
  maxJointResidual: number; // max |sum M| at interior joints
  reactions: number[]; // length = spanCount + 1
  spanProfiles: BeamSamplePoint[][]; // current cycle BMD/SFD
  exactSpanProfiles: BeamSamplePoint[][]; // exact converged BMD/SFD
}

function solveExactContinuousBeamCW(
  spans: DistributionSpanInput[],
  endLeft: SupportEndType,
  endRight: SupportEndType
): { theta: number[]; momentsCW: number[] } {
  const nSpans = spans.length;
  const nJoints = nSpans + 1;
  const mat: number[][] = Array.from({ length: nJoints }, () => new Array<number>(nJoints).fill(0));
  const rhs = new Array<number>(nJoints).fill(0);
  const fems: { cIJ: number; cJI: number; k2: number }[] = spans.map((sp) => {
    const l = Math.max(1, sp.length);
    const ei = Math.max(100, sp.eiKnm2);
    const p = Math.max(0, sp.pointLoad);
    const w = Math.max(0, sp.udl);
    const a = Math.min(Math.max(0, sp.loadPos), l);
    const { cIJ, cJI } = fixedEndMomentsCW(l, p, a, w);
    return { cIJ, cJI, k2: (2 * ei) / l };
  });

  // Left end joint 0
  if (endLeft === 'pinned') {
    mat[0][0] += 2 * fems[0].k2;
    mat[0][1] += fems[0].k2;
    rhs[0] -= fems[0].cIJ;
  } else {
    mat[0][0] = 1;
    rhs[0] = 0;
  }

  // Interior joints 1..nSpans-1
  for (let j = 1; j < nSpans; j++) {
    const left = fems[j - 1];
    const right = fems[j];
    mat[j][j - 1] += left.k2;
    mat[j][j] += 2 * left.k2 + 2 * right.k2;
    mat[j][j + 1] += right.k2;
    rhs[j] -= left.cJI + right.cIJ;
  }

  // Right end joint nSpans
  if (endRight === 'pinned') {
    const last = fems[nSpans - 1];
    mat[nSpans][nSpans - 1] += last.k2;
    mat[nSpans][nSpans] += 2 * last.k2;
    rhs[nSpans] -= last.cJI;
  } else {
    mat[nSpans][nSpans] = 1;
    rhs[nSpans] = 0;
  }

  const theta = solveLinearSystem(mat, rhs);
  const momentsCW: number[] = [];
  for (let i = 0; i < nSpans; i++) {
    const { cIJ, cJI, k2 } = fems[i];
    momentsCW.push(k2 * (2 * theta[i] + theta[i + 1]) + cIJ);
    momentsCW.push(k2 * (theta[i] + 2 * theta[i + 1]) + cJI);
  }
  return { theta, momentsCW };
}

function buildContinuousProfiles(
  spans: DistributionSpanInput[],
  momentsCW: number[],
  thetas: number[]
): { reactions: number[]; profiles: BeamSamplePoint[][] } {
  const nSpans = spans.length;
  const reactions = new Array<number>(nSpans + 1).fill(0);
  const profiles: BeamSamplePoint[][] = [];
  let xOffset = 0;

  for (let i = 0; i < nSpans; i++) {
    const sp = spans[i];
    const l = Math.max(1, sp.length);
    const ei = Math.max(100, sp.eiKnm2);
    const p = Math.max(0, sp.pointLoad);
    const w = Math.max(0, sp.udl);
    const a = Math.min(Math.max(0, sp.loadPos), l);
    const mIJ = momentsCW[2 * i];
    const mJI = momentsCW[2 * i + 1];

    const rLeft = (p * (l - a) + 0.5 * w * l * l - (mIJ + mJI)) / l;
    const rRight = p + w * l - rLeft;
    reactions[i] += rLeft;
    reactions[i + 1] += rRight;

    const xs = buildSortedPositions(l, a, p > 0, 24);
    profiles.push(
      xs.map((x) => ({
        x: xOffset + x,
        ...evalSpanBeamExact(x, mIJ, rLeft, p, a, w, ei, thetas[i] ?? 0, 0),
      }))
    );
    xOffset += l;
  }
  return { reactions, profiles };
}

export function solveMomentDistribution(
  inputs: MomentDistributionInputs
): MomentDistributionResult {
  const spans = inputs.spans.slice(0, 3);
  const nSpans = spans.length;
  const nEnds = 2 * nSpans;
  const cyclesApplied = Math.max(0, Math.min(8, Math.round(inputs.cycles)));
  const jointLetters = ['A', 'B', 'C', 'D'];
  const jointNames = jointLetters.slice(0, nSpans + 1);
  const memberLabels: string[] = [];
  for (let i = 0; i < nSpans; i++) {
    memberLabels.push(`${jointNames[i]}${jointNames[i + 1]}`);
    memberLabels.push(`${jointNames[i + 1]}${jointNames[i]}`);
  }

  // Modified stiffness (3/4 K) for exterior span terminating at a pin
  const stiffnessK = spans.map((sp, i) => {
    const kBase = Math.max(100, sp.eiKnm2) / Math.max(1, sp.length);
    const leftPin = i === 0 && inputs.endLeft === 'pinned';
    const rightPin = i === nSpans - 1 && inputs.endRight === 'pinned';
    return leftPin || rightPin ? 0.75 * kBase : kBase;
  });

  // Distribution factors at each member end
  const distributionFactors = new Array<number>(nEnds).fill(0);
  distributionFactors[0] = inputs.endLeft === 'pinned' ? 1 : 0;
  distributionFactors[nEnds - 1] = inputs.endRight === 'pinned' ? 1 : 0;
  for (let j = 1; j < nSpans; j++) {
    const kLeft = stiffnessK[j - 1];
    const kRight = stiffnessK[j];
    const sum = kLeft + kRight;
    distributionFactors[2 * j - 1] = kLeft / sum;
    distributionFactors[2 * j] = kRight / sum;
  }

  // Initial fixed-end moments
  const femValues = new Array<number>(nEnds).fill(0);
  for (let i = 0; i < nSpans; i++) {
    const sp = spans[i];
    const l = Math.max(1, sp.length);
    const p = Math.max(0, sp.pointLoad);
    const w = Math.max(0, sp.udl);
    const a = Math.min(Math.max(0, sp.loadPos), l);
    const { cIJ, cJI } = fixedEndMomentsCW(l, p, a, w);
    femValues[2 * i] = cIJ;
    femValues[2 * i + 1] = cJI;
  }

  const rows: DistributionRow[] = [{ kind: 'fem', cycle: 0, values: [...femValues] }];
  const currentTotals = [...femValues];
  // Pending unbalanced carryover values per interior joint
  let pending = [...femValues];

  // One-time release of pinned exterior ends (no future carryover back to them)
  if (inputs.endLeft === 'pinned' || inputs.endRight === 'pinned') {
    const release = new Array<number>(nEnds).fill(0);
    if (inputs.endLeft === 'pinned') {
      const bal = -currentTotals[0];
      release[0] = bal;
      release[1] = 0.5 * bal;
    }
    if (inputs.endRight === 'pinned') {
      const bal = -currentTotals[nEnds - 1];
      release[nEnds - 1] = bal;
      release[nEnds - 2] = 0.5 * bal;
    }
    rows.push({ kind: 'pin-release', cycle: 0, values: release });
    for (let k = 0; k < nEnds; k++) {
      currentTotals[k] += release[k];
    }
    pending = [...currentTotals];
  }

  // Hardy Cross cycles: balance all interior joints simultaneously, then carry over
  for (let cycle = 1; cycle <= cyclesApplied; cycle++) {
    const balanceRow = new Array<number>(nEnds).fill(0);
    for (let j = 1; j < nSpans; j++) {
      const unbalanced = pending[2 * j - 1] + pending[2 * j];
      balanceRow[2 * j - 1] = -unbalanced * distributionFactors[2 * j - 1];
      balanceRow[2 * j] = -unbalanced * distributionFactors[2 * j];
    }
    rows.push({ kind: 'balance', cycle, values: balanceRow });
    for (let k = 0; k < nEnds; k++) {
      currentTotals[k] += balanceRow[k];
    }

    const carryRow = new Array<number>(nEnds).fill(0);
    for (let i = 0; i < nSpans; i++) {
      const leftIdx = 2 * i;
      const rightIdx = 2 * i + 1;
      const leftIsPin = i === 0 && inputs.endLeft === 'pinned';
      const rightIsPin = i === nSpans - 1 && inputs.endRight === 'pinned';
      if (!leftIsPin) {
        carryRow[leftIdx] += 0.5 * balanceRow[rightIdx];
      }
      if (!rightIsPin) {
        carryRow[rightIdx] += 0.5 * balanceRow[leftIdx];
      }
    }
    const hasCarryover = carryRow.some((v) => Math.abs(v) > 1e-12);
    if (hasCarryover) {
      rows.push({ kind: 'carryover', cycle, values: carryRow });
      for (let k = 0; k < nEnds; k++) {
        currentTotals[k] += carryRow[k];
      }
    }
    pending = [...carryRow];
  }

  const exact = solveExactContinuousBeamCW(spans, inputs.endLeft, inputs.endRight);
  let maxErrorVsExact = 0;
  for (let k = 0; k < nEnds; k++) {
    maxErrorVsExact = Math.max(maxErrorVsExact, Math.abs(currentTotals[k] - exact.momentsCW[k]));
  }

  let maxJointResidual = 0;
  for (let j = 1; j < nSpans; j++) {
    maxJointResidual = Math.max(
      maxJointResidual,
      Math.abs(currentTotals[2 * j - 1] + currentTotals[2 * j])
    );
  }

  const currentCurves = buildContinuousProfiles(spans, currentTotals, new Array(nSpans + 1).fill(0));
  const exactCurves = buildContinuousProfiles(spans, exact.momentsCW, exact.theta);

  return {
    spanCount: nSpans,
    cyclesApplied,
    memberLabels,
    jointNames,
    stiffnessK,
    distributionFactors,
    rows,
    finalMomentsCW: currentTotals,
    exactMomentsCW: exact.momentsCW,
    maxErrorVsExact,
    maxJointResidual,
    reactions: currentCurves.reactions,
    spanProfiles: currentCurves.profiles,
    exactSpanProfiles: exactCurves.profiles,
  };
}
