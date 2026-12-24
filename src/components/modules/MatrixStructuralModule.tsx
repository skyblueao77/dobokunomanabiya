import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import {
  clampNum,
  round2,
  round3,
  solve2DTruss,
  solveEulerBernoulliBeam2El,
  solveSpringSystem,
  type Beam2ElSupport,
  type SpringTopology,
} from '../../utils/matrixFemPhysics';
import {
  buildRoutePath,
  getSearchParamFromLocation,
  normalizePathname,
  replaceHistoryUrl,
} from '../../utils/router';
import { buildUrlWithPreservedParams } from '../../utils/exerciseUtils';
import { useI18n } from '../../utils/i18n';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildMatrixStructuralExercises,
  buildMatrixStructuralParametricTemplates,
  type MatrixModelMode,
  type MatrixPresetState,
} from './matrixStructuralExercises';

const DEFAULT_STATE: MatrixPresetState = {
  model: 'spring',
  k1: 200,
  k2: 100,
  f2: 0,
  f3: 40,
  trussSpanX: 6,
  trussHeightY: 4,
  trussNode3X: 3,
  trussEA: 50000,
  trussFx: 0,
  trussFy: -40,
  beamSpan: 6,
  beamEI: 9000,
  beamLoad: 40,
};

function parseInitialMatrixState(): MatrixPresetState {
  try {
    const rawModel = getSearchParamFromLocation('model');
    const model: MatrixModelMode =
      rawModel === 'truss' || rawModel === 'beam' ? rawModel : 'spring';
    const num = (key: string, fallback: number, min: number, max: number) => {
      const val = getSearchParamFromLocation(key);
      if (val === null) return fallback;
      const parsed = Number(val);
      return Number.isFinite(parsed) ? clampNum(parsed, min, max) : fallback;
    };
    return {
      model,
      k1: num('k1', DEFAULT_STATE.k1, 50, 500),
      k2: num('k2', DEFAULT_STATE.k2, 50, 500),
      f2: num('f2', DEFAULT_STATE.f2, -60, 100),
      f3: num('f3', DEFAULT_STATE.f3, -60, 100),
      trussSpanX: num('Lx', DEFAULT_STATE.trussSpanX, 3, 10),
      trussHeightY: num('h', DEFAULT_STATE.trussHeightY, 1.5, 6),
      trussNode3X: num('x3', DEFAULT_STATE.trussNode3X, 1, 9),
      trussEA: num('EA', DEFAULT_STATE.trussEA, 10000, 100000),
      trussFx: num('Fx', DEFAULT_STATE.trussFx, -80, 80),
      trussFy: num('Fy', DEFAULT_STATE.trussFy, -100, 60),
      beamSpan: num('L', DEFAULT_STATE.beamSpan, 3, 12),
      beamEI: num('EI', DEFAULT_STATE.beamEI, 2000, 30000),
      beamLoad: num('P', DEFAULT_STATE.beamLoad, 5, 100),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export const MatrixStructuralModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const unitPath = buildRoutePath('matrix-structural-analysis', 'all', '', locale);
  const uid = useId();
  const arrowRedId = `${uid}-red`;
  const arrowBlueId = `${uid}-blue`;

  const [state, setState] = useState<MatrixPresetState>(() => parseInitialMatrixState());
  const [springTopology, setSpringTopology] = useState<SpringTopology>('series-2');
  const [k3, setK3] = useState(150);
  const [beamSupport, setBeamSupport] = useState<Beam2ElSupport>('simple');
  const [theoryOpen, setTheoryOpen] = useState(false);

  const subject = getSubjectMeta('structural');
  const subjectName = getSubjectName(subject, locale);

  useEffect(() => {
    if (normalizePathname(window.location.pathname) !== unitPath) {
      return;
    }
    const isDefault =
      state.model === DEFAULT_STATE.model &&
      state.k1 === DEFAULT_STATE.k1 &&
      state.k2 === DEFAULT_STATE.k2 &&
      state.f2 === DEFAULT_STATE.f2 &&
      state.f3 === DEFAULT_STATE.f3;
    let ownParams: URLSearchParams | null = null;
    if (!isDefault) {
      ownParams = new URLSearchParams({ model: state.model });
      if (state.model === 'spring') {
        ownParams.set('k1', String(state.k1));
        ownParams.set('k2', String(state.k2));
        ownParams.set('f2', String(state.f2));
        ownParams.set('f3', String(state.f3));
      } else if (state.model === 'truss') {
        ownParams.set('Lx', String(state.trussSpanX));
        ownParams.set('h', String(state.trussHeightY));
        ownParams.set('Fx', String(state.trussFx));
        ownParams.set('Fy', String(state.trussFy));
      } else {
        ownParams.set('L', String(state.beamSpan));
        ownParams.set('EI', String(state.beamEI));
        ownParams.set('P', String(state.beamLoad));
      }
    }
    const nextUrl = buildUrlWithPreservedParams(unitPath, ownParams);
    if (window.location.pathname + window.location.search !== nextUrl) {
      replaceHistoryUrl(nextUrl);
    }
  }, [state, unitPath]);

  const applyPreset = useCallback((partial: Partial<MatrixPresetState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  const springRes = useMemo(
    () =>
      solveSpringSystem({
        topology: springTopology,
        k1: state.k1,
        k2: state.k2,
        k3,
        f2: state.f2,
        f3: state.f3,
      }),
    [springTopology, state.k1, state.k2, k3, state.f2, state.f3]
  );

  const safeNode3X = clampNum(state.trussNode3X, 1, state.trussSpanX - 1);
  const trussRes = useMemo(
    () =>
      solve2DTruss({
        spanX: state.trussSpanX,
        heightY: state.trussHeightY,
        node3X: safeNode3X,
        ea1: state.trussEA,
        ea2: state.trussEA,
        fx: state.trussFx,
        fy: state.trussFy,
      }),
    [state.trussSpanX, state.trussHeightY, safeNode3X, state.trussEA, state.trussFx, state.trussFy]
  );

  const beamRes = useMemo(
    () =>
      solveEulerBernoulliBeam2El({
        supportType: beamSupport,
        span: state.beamSpan,
        ei: state.beamEI,
        pointLoad: state.beamLoad,
      }),
    [beamSupport, state.beamSpan, state.beamEI, state.beamLoad]
  );

  const exercises = useMemo(
    () => buildMatrixStructuralExercises(applyPreset, t),
    [applyPreset, t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildMatrixStructuralParametricTemplates((partial) => {
        if (partial.model === 'spring') setSpringTopology('series-2');
        if (partial.model === 'beam') setBeamSupport('simple');
        applyPreset(partial);
      }, t),
    [applyPreset, t]
  );

  const cellHighlightClass = (tags: ('e1' | 'e2' | 'e3')[]) => {
    if (tags.length === 0) return 'app-text-muted';
    if (tags.length > 1) {
      return 'bg-purple-500/15 text-purple-900 dark:text-purple-200 font-bold';
    }
    if (tags[0] === 'e1') return 'bg-blue-500/15 text-blue-900 dark:text-blue-200 font-semibold';
    if (tags[0] === 'e2') return 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 font-semibold';
    return 'bg-amber-500/15 text-amber-900 dark:text-amber-200 font-semibold';
  };

  // Truss SVG mapping (viewBox 0 0 640 280)
  const txSpan = 448;
  const tyBot = 210;
  const tScale = Math.min(txSpan / trussRes.spanX, 130 / trussRes.heightY);
  const tx1 = 320 - (trussRes.spanX * tScale) / 2;
  const tx2 = 320 + (trussRes.spanX * tScale) / 2;
  const tx3 = tx1 + trussRes.node3X * tScale;
  const ty3 = tyBot - trussRes.heightY * tScale;
  // Exaggerated deformed apex (clamped for visual clarity)
  const tDispScale = 1.6;
  const tx3Def = clampNum(tx3 + trussRes.u3Mm * tDispScale, 80, 560);
  const ty3Def = clampNum(ty3 - trussRes.v3Mm * tDispScale, 36, 224);

  // Beam 2-element SVG mapping (viewBox 0 0 640 270)
  const bxL = 74;
  const bxR = 566;
  const bwPx = bxR - bxL;
  const byBeam = 112;
  const bxOf = (xm: number) => bxL + (xm / beamRes.span) * bwPx;
  const maxBeamV = Math.max(0.5, ...beamRes.samples.map((s) => Math.abs(s.vMm)));
  const bScalePx = 56 / maxBeamV;
  const beamDefPath = beamRes.samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${bxOf(s.x).toFixed(1)} ${(byBeam + s.vMm * bScalePx).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme={subject.themeKey}
        subjectName={subjectName}
        title={t(
          '構造力学｜マトリックス構造力学（直接剛性法：ばね・2Dトラス・連続梁）',
          'Structural Mechanics | Matrix Structural Analysis (Direct Stiffness Method)'
        )}
        description={
          <MathText
            text={t(
              '要素剛性行列の組み立て（重ね合わせ）、座標変換、境界条件による特異性解消（$\\mathbf{K}_{ff}\\mathbf{u}_f = \\mathbf{f}_f$）から反力・断面力回収までを3つのモデルで対話的に学びます。',
              'Master element stiffness matrix assembly, coordinate transformation, boundary-condition reduction ($\\mathbf{K}_{ff}\\mathbf{u}_f = \\mathbf{f}_f$), and force recovery across springs, 2D trusses, and Euler–Bernoulli beams.'
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => {
          setState(DEFAULT_STATE);
          setSpringTopology('series-2');
          setBeamSupport('simple');
        }}
        exerciseSummary={
          isEn
            ? `Exercises: ${completedExerciseIds.length} / ${exercises.length}`
            : `演習達成: ${completedExerciseIds.length} / ${exercises.length}`
        }
        onOpenFeedback={onOpenFeedback}
      />

      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-3 sm:p-5 space-y-3 sm:space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
          <h2 className="text-sm sm:text-lg font-bold flex-1 min-w-0">
            {t(
              '1. 理解：直接剛性法の5ステップ（要素剛性 → 重ね合わせ → 境界条件 → 求解 → 断面力）',
              '1. Understand: Direct Stiffness Method Workflow (Assemble → Restrain → Solve)'
            )}
          </h2>
          <span className="hidden md:inline-flex rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('マトリックス構造力学', 'Matrix Structural Analysis')}
          </span>
          <button
            type="button"
            aria-expanded={theoryOpen}
            onClick={() => setTheoryOpen((prev) => !prev)}
            className="md:hidden interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 min-h-[44px] text-xs font-semibold shrink-0 cursor-pointer"
          >
            <span>{theoryOpen ? t('解説を閉じる', 'Hide') : t('解説を開く', 'Show')}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${theoryOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className={`${theoryOpen ? 'grid' : 'hidden md:grid'} grid-cols-1 @2xl:grid-cols-3 gap-3 sm:gap-4 text-sm leading-relaxed`}>
          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 要素剛性と全体剛性の重ね合わせ', '1. Element Matrix & Global Assembly')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn
                ? 'Each element matrix is mapped to global node DOFs and summed at shared nodes. Overlapping entries express equilibrium of connected members.'
                : '各要素の剛性行列を全体自由度番号へ配置して加算します。共有節点の対角項に複数要素が重なることで節点つり合いが成立します。'}
            </p>
            <MathFormula wrap math={`\\mathbf{K} = \\sum_{e=1}^{m} \\mathbf{A}_e^\\top \\mathbf{k}_e^{(g)} \\mathbf{A}_e`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 座標変換（局所系 → 全体系）', '2. Coordinate Transformation')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Inclined 2D truss members transform axial stiffness via direction cosines{' '}
                  <MathFormula math="c = \cos\theta,\; s = \sin\theta" /> using{' '}
                  <MathFormula math="\mathbf{k}_e^{(g)} = \mathbf{T}^\top \mathbf{k}_e^{(\ell)} \mathbf{T}" />.
                </>
              ) : (
                <>
                  傾斜した2次元トラス部材は方向余弦{' '}
                  <MathFormula math="c = \cos\theta,\; s = \sin\theta" /> の変換行列を用いて{' '}
                  <MathFormula math="\mathbf{k}_e^{(g)} = \mathbf{T}^\top \mathbf{k}_e^{(\ell)} \mathbf{T}" /> で全体系へ変換します。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\mathbf{k}_e^{(g)} = \\frac{EA}{L}\\begin{pmatrix} c^2 & cs & -c^2 & -cs \\\\ cs & s^2 & -cs & -s^2 \\\\ -c^2 & -cs & c^2 & cs \\\\ -cs & -s^2 & cs & s^2 \\end{pmatrix}`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ 境界条件の適用と未知変位・反力', '3. Boundary Conditions & Force Recovery')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Partitioning <MathFormula math="\mathbf{u} = [\mathbf{u}_f,\; \mathbf{0}]^\top" />{' '}
                  removes rigid-body singularities so <MathFormula math="\mathbf{K}_{ff}" /> becomes
                  invertible; reactions follow from <MathFormula math="\mathbf{R}_s = \mathbf{K}_{sf}\mathbf{u}_f" />.
                </>
              ) : (
                <>
                  支点変位ゼロ（<MathFormula math="\mathbf{u}_s = \mathbf{0}" />）の行・列を取り除いた縮小行列{' '}
                  <MathFormula math="\mathbf{K}_{ff}" /> で未知変位を解き、全体式へ戻して支点反力と部材力を得ます。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\mathbf{u}_f = \\mathbf{K}_{ff}^{-1}\\mathbf{f}_f,\\qquad \\mathbf{R}_s = \\mathbf{K}_{sf}\\mathbf{u}_f`} />
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-2.5 sm:p-5 space-y-3 sm:space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] pb-2.5 sm:pb-3">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-lg font-bold">
              {t(
                '2. 想像：剛性行列の組み立て・求解シミュレーター',
                '2. Visualize: Interactive Stiffness Matrix Assembly & Solver'
              )}
            </h2>
            <p className="text-xs app-text-muted mt-0.5 max-md:line-clamp-2">
              <MathText
                text={t(
                  '要素ごとの剛性寄与が全体行列 $\\mathbf{K}$ に重なり、境界条件適用後の $\\mathbf{K}_{ff}$ で変位と反力が求まる過程を確認できます。',
                  'Inspect how element matrices overlap inside global $\\mathbf{K}$ and reduce to $\\mathbf{K}_{ff}$ after imposing support conditions.'
                )}
              />
            </p>
          </div>

          <div className="chip-scroller no-scrollbar" role="group" aria-label={t('解析モデルの切替', 'Select structural model')}>
            {(
              [
                { id: 'spring', label: t('1次元ばね系 (3×3)', '1D Springs (3×3)') },
                { id: 'truss', label: t('2次元2部材トラス (6×6)', '2D 2-Bar Truss (6×6)') },
                { id: 'beam', label: t('2要素 梁 (Hermite 6×6)', '2-El Beam (Hermite 6×6)') },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-pressed={state.model === btn.id}
                onClick={() => applyPreset({ model: btn.id })}
                className={`interactive-btn shrink-0 snap-start rounded-lg px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  state.model === btn.id
                    ? 'bg-blue-700 text-white border-blue-800 dark:border-blue-500'
                    : 'app-surface-subtle'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="simulator-grid simulator-workspace">
          <SimulatorStageCard
            title={
              <span className="text-xs sm:text-sm font-semibold">
                {state.model === "spring"
                  ? t("1次元ばね系モデル", "1D Spring System")
                  : state.model === "truss"
                    ? t("2次元2部材トラス", "2D 2-Bar Truss")
                    : t("2要素 梁モデル", "2-Element Beam")}
              </span>
            }
          >
            <div className="p-1.5 sm:p-3">
              {state.model === 'spring' && (
                <svg
                  viewBox="0 0 640 245"
                  className="w-full h-auto"
                  role="img"
                  aria-label={t('1次元ばね系モデルと節点変位・反力の図解', '1D spring stiffness assembly and nodal displacements diagram')}
                >
                  <SvgMathText
                    x={320}
                    y={24}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={t('1次元ばね系モデル (u_1 = 0 固定, u_2, u_3 自由)', '1D Spring System (Node 1 Fixed u_1 = 0)')}
                  />
                  {/* Fixed wall at x=92 */}
                  <line x1="92" y1="68" x2="92" y2="164" stroke="var(--text-primary)" strokeWidth="5" />
                  {/* Spring 1 (92 -> 282) */}
                  <polyline
                    points="92,116 120,116 132,102 152,130 172,102 192,130 212,102 232,130 244,116 282,116"
                    fill="none"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.8"
                  />
                  {/* Spring 2 (282 -> 472) */}
                  <polyline
                    points="282,116 310,116 322,102 342,130 362,102 382,130 402,102 422,130 434,116 472,116"
                    fill="none"
                    stroke="var(--diagram-emerald)"
                    strokeWidth="2.8"
                  />
                  {/* Optional Spring 3 (parallel 1-3 along bottom) */}
                  {springTopology === 'parallel-series-3' && (
                    <>
                      <path
                        d="M 92,150 H 210 L 222,138 L 242,162 L 262,138 L 282,162 L 302,138 L 322,162 L 334,150 H 472 V 116"
                        fill="none"
                        stroke="var(--diagram-amber)"
                        strokeWidth="2.4"
                      />
                      <SvgMathText
                        x={282}
                        y={180}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="var(--diagram-amber)"
                        text={`k_3 = ${springRes.k3} kN/m (N_3=${round2(springRes.elementForces[2]?.force ?? 0)} kN)`}
                      />
                    </>
                  )}
                  {/* Nodes */}
                  <circle cx="92" cy="116" r="6" fill="var(--surface-card)" stroke="var(--text-primary)" strokeWidth="2.4" />
                  <circle cx="282" cy="116" r="6" fill="var(--surface-card)" stroke="var(--diagram-blue)" strokeWidth="2.4" />
                  <circle cx="472" cy="116" r="6" fill="var(--surface-card)" stroke="var(--diagram-emerald)" strokeWidth="2.4" />

                  <SvgMathText x={187} y={88} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-blue)" text={`k_1 = ${springRes.k1} kN/m`} />
                  <SvgMathText x={377} y={88} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-emerald)" text={`k_2 = ${springRes.k2} kN/m`} />

                  <SvgMathText x={92} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--text-muted)" text={`R_1=${round2(springRes.reactionR1)} kN`} />
                  <SvgMathText x={282} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-blue)" text={`F_2=${springRes.f2} kN, u_2=${round3(springRes.displacements[1])} m`} />
                  <SvgMathText x={472} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text={`F_3=${springRes.f3} kN, u_3=${round3(springRes.displacements[2])} m`} />

                  <rect x="44" y="202" width="552" height="28" rx="6" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                  <SvgMathText
                    x={320}
                    y={220}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={`N_1 = ${round2(springRes.elementForces[0].force)} kN  |  N_2 = ${round2(springRes.elementForces[1].force)} kN  |  ΣF = ${round2(springRes.equilibriumResidual)} kN`}
                  />
                </svg>
              )}

              {state.model === 'truss' && (
                <svg
                  viewBox="0 0 640 280"
                  className="w-full h-auto"
                  role="img"
                  aria-label={t('2次元2部材トラスの変形と部材軸力（引張正・圧縮負）の図解', '2D 2-bar truss deformation and axial forces diagram')}
                >
                  <defs>
                    <marker id={arrowRedId} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto">
                      <path d="M 0 1 L 7 3.5 L 0 6 z" fill="var(--diagram-red)" />
                    </marker>
                    <marker id={arrowBlueId} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto">
                      <path d="M 0 1 L 7 3.5 L 0 6 z" fill="var(--diagram-blue)" />
                    </marker>
                  </defs>

                  <SvgMathText
                    x={320}
                    y={22}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={t('2次元トラス直接剛性法：実線=変形後 (拡大) / 破線=初期形状', '2D Truss Direct Stiffness: Solid = Deformed (Scaled) / Dashed = Undeformed')}
                  />

                  {/* Undeformed dashed truss */}
                  <line x1={tx1} y1={tyBot} x2={tx3} y2={ty3} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />
                  <line x1={tx2} y1={tyBot} x2={tx3} y2={ty3} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />

                  {/* Deformed truss colored by tension (blue) vs compression (red) */}
                  <line
                    x1={tx1}
                    y1={tyBot}
                    x2={tx3Def}
                    y2={ty3Def}
                    stroke={trussRes.members[0].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    strokeWidth="4"
                  />
                  <line
                    x1={tx2}
                    y1={tyBot}
                    x2={tx3Def}
                    y2={ty3Def}
                    stroke={trussRes.members[1].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    strokeWidth="4"
                  />

                  {/* Supports */}
                  <polygon points={`${tx1},${tyBot + 2} ${tx1 - 10},${tyBot + 16} ${tx1 + 10},${tyBot + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
                  <polygon points={`${tx2},${tyBot + 2} ${tx2 - 10},${tyBot + 16} ${tx2 + 10},${tyBot + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
                  <circle cx={tx3Def} cy={ty3Def} r="5.5" fill="var(--surface-card)" stroke="var(--text-primary)" strokeWidth="2.2" />

                  <SvgMathText
                    x={clampNum((tx1 + tx3) / 2 - 42, 74, 240)}
                    y={clampNum((tyBot + ty3) / 2, 70, 185)}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="700"
                    fill={trussRes.members[0].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    text={`N_1=${round2(trussRes.members[0].axialForce)} kN`}
                  />
                  <SvgMathText
                    x={clampNum((tx2 + tx3) / 2 + 42, 400, 566)}
                    y={clampNum((tyBot + ty3) / 2, 70, 185)}
                    fontSize="11"
                    fontWeight="700"
                    fill={trussRes.members[1].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    text={`N_2=${round2(trussRes.members[1].axialForce)} kN`}
                  />

                  <SvgMathText
                    x={clampNum(tx3Def, 140, 500)}
                    y={clampNum(ty3Def - 16, 40, 120)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={`(u_3, v_3) = (${round3(trussRes.u3Mm)}, ${round3(trussRes.v3Mm)}) mm`}
                  />

                  <SvgMathText x={tx1} y={tyBot + 32} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_1=(${round2(trussRes.reactions.r1x)}, ${round2(trussRes.reactions.r1y)})`} />
                  <SvgMathText x={tx2} y={tyBot + 32} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_2=(${round2(trussRes.reactions.r2x)}, ${round2(trussRes.reactions.r2y)})`} />

                  <rect x="44" y="246" width="552" height="24" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                  <SvgMathText
                    x={320}
                    y={262}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="var(--diagram-emerald)"
                    text={`θ_1=${round2(trussRes.members[0].angleDeg)}°, θ_2=${round2(trussRes.members[1].angleDeg)}° | ΣFx=${round2(trussRes.residualFx)}, ΣFy=${round2(trussRes.residualFy)} kN`}
                  />
                </svg>
              )}

              {state.model === 'beam' && (
                <svg
                  viewBox="0 0 640 270"
                  className="w-full h-auto"
                  role="img"
                  aria-label={t('2要素オイラー・ベルヌーイ梁のHermiteたわみ曲線と厳密解との比較図', '2-element Euler-Bernoulli beam Hermite deflection vs analytical check')}
                >
                  <defs>
                    <marker id={arrowRedId} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto">
                      <path d="M 0 1 L 7 3.5 L 0 6 z" fill="var(--diagram-red)" />
                    </marker>
                  </defs>

                  <SvgMathText
                    x={320}
                    y={22}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={t('2要素 Hermite 梁要素のたわみ曲線 (要素数2で集中荷重解に厳密一致)', '2-Element Hermite Beam Deflection (Exact Agreement for Point Load)')}
                  />

                  {/* Baseline */}
                  <line x1={bxL} y1={byBeam} x2={bxR} y2={byBeam} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />

                  {/* Supports */}
                  {beamSupport === 'propped-cantilever' ? (
                    <line x1={bxL} y1={byBeam - 22} x2={bxL} y2={byBeam + 22} stroke="var(--text-primary)" strokeWidth="4" />
                  ) : (
                    <polygon points={`${bxL},${byBeam + 2} ${bxL - 9},${byBeam + 16} ${bxL + 9},${byBeam + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
                  )}
                  <polygon points={`${bxR},${byBeam + 2} ${bxR - 9},${byBeam + 16} ${bxR + 9},${byBeam + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />

                  {/* Deflection curve */}
                  <path d={beamDefPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="3.2" />

                  {/* Midspan load P */}
                  <line
                    x1={320}
                    y1={byBeam - 40}
                    x2={320}
                    y2={byBeam - 5}
                    stroke="var(--diagram-red)"
                    strokeWidth="2.5"
                    markerEnd={`url(#${arrowRedId})`}
                  />
                  <SvgMathText x={320} y={56} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-red)" text={`P = ${beamRes.pointLoad} kN (Node 2)`} />

                  <circle cx={320} cy={byBeam + beamRes.midspanDeflectionMm * bScalePx} r="5" fill="var(--diagram-emerald)" />
                  <SvgMathText
                    x={320}
                    y={clampNum(byBeam + beamRes.midspanDeflectionMm * bScalePx + 22, 136, 214)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--diagram-emerald)"
                    text={`v_2(FEM) = ${round2(beamRes.midspanDeflectionMm)} mm  vs  Exact = ${round2(beamRes.analyticalDeflectionMm)} mm`}
                  />

                  <SvgMathText x={bxL} y={byBeam + 38} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_A=${round2(beamRes.reactionA_kN)} kN`} />
                  <SvgMathText x={bxR} y={byBeam + 38} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_B=${round2(beamRes.reactionB_kN)} kN`} />

                  <rect x="44" y="232" width="552" height="26" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                  <SvgMathText
                    x={320}
                    y={249}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={`L_e = ${round2(beamRes.elementLength)} m | θ_1=${round2(beamRes.displacementsMmMrad[1])} mrad, θ_3=${round2(beamRes.displacementsMmMrad[5])} mrad, M_A=${round2(beamRes.momentA_kNm)} kN·m`}
                  />
                </svg>
              )}
</div>
          </SimulatorStageCard>

          <aside className="simulator-controls app-surface-subtle rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3.5">
            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
              {t('モデルパラメータ', 'Model Parameters')}
            </h3>

            {state.model === 'spring' && (
              <>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  <button
                    type="button"
                    aria-pressed={springTopology === 'series-2'}
                    onClick={() => setSpringTopology('series-2')}
                    className={`interactive-btn rounded px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      springTopology === 'series-2'
                        ? 'bg-blue-700 text-white border-blue-800'
                        : 'app-surface'
                    }`}
                  >
                    {t('直列2ばね', 'Series 2-Spring')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={springTopology === 'parallel-series-3'}
                    onClick={() => setSpringTopology('parallel-series-3')}
                    className={`interactive-btn rounded px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      springTopology === 'parallel-series-3'
                        ? 'bg-blue-700 text-white border-blue-800'
                        : 'app-surface'
                    }`}
                  >
                    {t('並列+直列 (3ばね)', '3-Spring Mesh')}
                  </button>
                </div>
                <SliderInput
                  label={t('要素1 剛性', 'Spring 1 Stiffness')}
                  symbol="k1"
                  symbolTex="k_1"
                  unit="kN/m"
                  value={state.k1}
                  min={50}
                  max={500}
                  step={10}
                  onChange={(v) => applyPreset({ k1: v })}
                />
                <SliderInput
                  label={t('要素2 剛性', 'Spring 2 Stiffness')}
                  symbol="k2"
                  symbolTex="k_2"
                  unit="kN/m"
                  value={state.k2}
                  min={50}
                  max={500}
                  step={10}
                  onChange={(v) => applyPreset({ k2: v })}
                />
                {springTopology === 'parallel-series-3' && (
                  <SliderInput
                    label={t('要素3 剛性 (1–3並列)', 'Spring 3 (1–3)')}
                    symbol="k3"
                    symbolTex="k_3"
                    unit="kN/m"
                    value={k3}
                    min={50}
                    max={500}
                    step={10}
                    onChange={setK3}
                  />
                )}
                <SliderInput
                  label={t('節点2 外力', 'Nodal Force F2')}
                  symbol="F2"
                  symbolTex="F_2"
                  unit="kN"
                  value={state.f2}
                  min={-60}
                  max={100}
                  step={5}
                  onChange={(v) => applyPreset({ f2: v })}
                />
                <SliderInput
                  label={t('節点3 外力', 'Nodal Force F3')}
                  symbol="F3"
                  symbolTex="F_3"
                  unit="kN"
                  value={state.f3}
                  min={-60}
                  max={100}
                  step={5}
                  onChange={(v) => applyPreset({ f3: v })}
                />
              </>
            )}

            {state.model === 'truss' && (
              <>
                <SliderInput
                  label={t('支点間スパン', 'Base Span')}
                  symbol="Lx"
                  symbolTex="L_x"
                  unit="m"
                  value={state.trussSpanX}
                  min={3}
                  max={10}
                  step={0.5}
                  onChange={(v) => applyPreset({ trussSpanX: v })}
                />
                <SliderInput
                  label={t('頂点高さ', 'Apex Height')}
                  symbol="h"
                  symbolTex="h"
                  unit="m"
                  value={state.trussHeightY}
                  min={1.5}
                  max={6}
                  step={0.5}
                  onChange={(v) => applyPreset({ trussHeightY: v })}
                />
                <SliderInput
                  label={t('節点3 水平位置', 'Node 3 X')}
                  symbol="x3"
                  symbolTex="x_3"
                  unit="m"
                  value={safeNode3X}
                  min={1}
                  max={state.trussSpanX - 1}
                  step={0.5}
                  onChange={(v) => applyPreset({ trussNode3X: v })}
                />
                <SliderInput
                  label={t('部材軸剛性', 'Axial Stiffness')}
                  symbol="EA"
                  symbolTex="EA"
                  unit="kN"
                  value={state.trussEA}
                  min={10000}
                  max={100000}
                  step={5000}
                  onChange={(v) => applyPreset({ trussEA: v })}
                />
                <SliderInput
                  label={t('水平外力 (+右)', 'Horizontal Fx')}
                  symbol="Fx"
                  symbolTex="F_x"
                  unit="kN"
                  value={state.trussFx}
                  min={-80}
                  max={80}
                  step={5}
                  onChange={(v) => applyPreset({ trussFx: v })}
                />
                <SliderInput
                  label={t('鉛直外力 (+上/-下)', 'Vertical Fy')}
                  symbol="Fy"
                  symbolTex="F_y"
                  unit="kN"
                  value={state.trussFy}
                  min={-100}
                  max={60}
                  step={5}
                  onChange={(v) => applyPreset({ trussFy: v })}
                />
              </>
            )}

            {state.model === 'beam' && (
              <>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  <button
                    type="button"
                    aria-pressed={beamSupport === 'simple'}
                    onClick={() => setBeamSupport('simple')}
                    className={`interactive-btn rounded px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      beamSupport === 'simple'
                        ? 'bg-blue-700 text-white border-blue-800'
                        : 'app-surface'
                    }`}
                  >
                    {t('単純支持 (v1=v3=0)', 'Simply Supported')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={beamSupport === 'propped-cantilever'}
                    onClick={() => setBeamSupport('propped-cantilever')}
                    className={`interactive-btn rounded px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      beamSupport === 'propped-cantilever'
                        ? 'bg-blue-700 text-white border-blue-800'
                        : 'app-surface'
                    }`}
                  >
                    {t('一端固定・他端支持', 'Propped Cantilever')}
                  </button>
                </div>
                <SliderInput
                  label={t('全スパン長', 'Total Span')}
                  symbol="L"
                  symbolTex="L"
                  unit="m"
                  value={state.beamSpan}
                  min={3}
                  max={12}
                  step={1}
                  onChange={(v) => applyPreset({ beamSpan: v })}
                />
                <SliderInput
                  label={t('曲げ剛性', 'Flexural Rigidity')}
                  symbol="EI"
                  symbolTex="EI"
                  unit="kN·m²"
                  value={state.beamEI}
                  min={2000}
                  max={30000}
                  step={1000}
                  onChange={(v) => applyPreset({ beamEI: v })}
                />
                <SliderInput
                  label={t('中央集中荷重', 'Midspan Load')}
                  symbol="P"
                  symbolTex="P"
                  unit="kN"
                  value={state.beamLoad}
                  min={5}
                  max={100}
                  step={5}
                  onChange={(v) => applyPreset({ beamLoad: v })}
                />
              </>
            )}
          </aside>

          <div className="simulator-details space-y-3 sm:space-y-4 min-w-0">
            {/* Matrix Assembly / Reduced System Inspector */}
            {state.model === 'spring' && (
              <div className="app-surface-subtle rounded-xl p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">
                    <MathText text={t('全体剛性行列 $\\mathbf{K}$ の色分け重ね合わせと縮小解法', 'Color-Coded Global Stiffness Assembly $\\mathbf{K}$ & Reduction')} />
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded px-2 py-0.5 bg-blue-500/15 text-blue-900 dark:text-blue-200 font-semibold">
                      <MathText text={t('要素1 ($k_1$)', 'Elem 1 ($k_1$)')} />
                    </span>
                    <span className="rounded px-2 py-0.5 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 font-semibold">
                      <MathText text={t('要素2 ($k_2$)', 'Elem 2 ($k_2$)')} />
                    </span>
                    <span className="rounded px-2 py-0.5 bg-purple-500/15 text-purple-900 dark:text-purple-200 font-semibold">
                      {t('重なり合算', 'Overlapping Sum')}
                    </span>
                  </div>
                </div>

                <div
                  tabIndex={0}
                  role="region"
                  aria-label={t('全体剛性行列 K の組み立て表', 'Assembled global stiffness matrix K table')}
                  className="table-scroll-region rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left">DOF</th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="u_1=0" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="u_2" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="u_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="\mathbf{f}" /> (kN)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {springRes.globalK.map((row, r) => (
                        <tr key={r} className={r === 0 ? 'app-surface-subtle' : ''}>
                          <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left font-semibold">
                            <MathFormula math={r === 0 ? '1\\;(u_1=0)' : String(r + 1)} />
                          </th>
                          {row.map((val, c) => (
                            <td key={c} className={`px-1.5 sm:px-3 py-1.5 sm:py-2 ${cellHighlightClass(springRes.contributions[r][c])}`}>
                              {round2(val)}
                            </td>
                          ))}
                          <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 font-semibold">
                            {r === 0 ? round2(springRes.reactionR1) : r === 1 ? springRes.f2 : springRes.f3}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <MathFormula
                  wrap
                  math={`\\mathbf{K}_{ff}\\mathbf{u}_f = \\begin{pmatrix} ${round2(springRes.reducedKff[0][0])} & ${round2(springRes.reducedKff[0][1])} \\\\ ${round2(springRes.reducedKff[1][0])} & ${round2(springRes.reducedKff[1][1])} \\end{pmatrix}\\begin{pmatrix} u_2 \\\\ u_3 \\end{pmatrix} = \\begin{pmatrix} ${springRes.f2} \\\\ ${springRes.f3} \\end{pmatrix} \\implies \\begin{pmatrix} u_2 \\\\ u_3 \\end{pmatrix} = \\begin{pmatrix} ${round3(springRes.displacements[1])} \\\\ ${round3(springRes.displacements[2])} \\end{pmatrix}\\text{ m}`}
                />
              </div>
            )}

            {state.model === 'truss' && (
              <div className="app-surface-subtle rounded-xl p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
                <h3 className="text-sm font-bold">
                  <MathText text={t('節点3の縮小剛性行列 $\\mathbf{K}_{ff}$ (2×2) と計算結果', 'Reduced Node-3 Stiffness Matrix $\\mathbf{K}_{ff}$ (2×2)')} />
                </h3>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={t('トラス縮小剛性行列 K_ff', 'Reduced truss stiffness matrix K_ff')}
                  className="table-scroll-region rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left">DOF</th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="u_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="v_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2"><MathFormula math="\mathbf{f}_f" /> (kN)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      <tr>
                        <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left"><MathFormula math="u_3" /></th>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{round2(trussRes.reducedKff2x2[0][0])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{round2(trussRes.reducedKff2x2[0][1])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{trussRes.fx}</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left"><MathFormula math="v_3" /></th>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{round2(trussRes.reducedKff2x2[1][0])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{round2(trussRes.reducedKff2x2[1][1])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2">{trussRes.fy}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {state.model === 'beam' && (
              <div className="app-surface-subtle rounded-xl p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
                <h3 className="text-sm font-bold">
                  <MathText text={t('1要素の Hermite 剛性行列 $\\mathbf{k}_e$ (4×4)', 'Element Hermite Stiffness Matrix $\\mathbf{k}_e$ (4×4)')} />
                </h3>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={t('梁要素剛性行列 k_e', 'Beam element stiffness matrix k_e')}
                  className="table-scroll-region rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-2 py-2 text-left">DOF</th>
                        <th className="px-2 py-2"><MathFormula math="v_i" /></th>
                        <th className="px-2 py-2"><MathFormula math="\theta_i" /></th>
                        <th className="px-2 py-2"><MathFormula math="v_j" /></th>
                        <th className="px-2 py-2"><MathFormula math="\theta_j" /></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {beamRes.elementStiffness4x4.map((row, idx) => (
                        <tr key={idx}>
                          <th scope="row" className="px-2 py-1.5 text-left">
                            <MathFormula math={['v_i', '\\theta_i', 'v_j', '\\theta_j'][idx]} />
                          </th>
                          {row.map((val, c) => (
                            <td key={c} className="px-2 py-1.5">{round2(val)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('自動採点・ステップ解説', 'Auto-Graded')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
    </div>
  );
};

export default MatrixStructuralModule;
