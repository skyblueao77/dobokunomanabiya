import React, { useCallback, useId, useMemo, useState } from 'react';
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
import { buildRoutePath, getSearchParamFromLocation } from '../../utils/router';
import { readLocationClampedParam, useUnitQuerySync } from '../../utils/unitQueryParams';
import { useI18n } from '../../utils/i18n';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { UnitAssumptionsCard } from '../UnitAssumptionsCard';
import { UnitTabsProvider } from '../UnitTabs';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { SpringModelView } from '../structural/matrix/SpringModelView';
import { TrussModelView } from '../structural/matrix/TrussModelView';
import { BeamModelView } from '../structural/matrix/BeamModelView';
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
    return {
      model,
      k1: readLocationClampedParam('k1', DEFAULT_STATE.k1, 50, 500),
      k2: readLocationClampedParam('k2', DEFAULT_STATE.k2, 50, 500),
      f2: readLocationClampedParam('f2', DEFAULT_STATE.f2, -60, 100),
      f3: readLocationClampedParam('f3', DEFAULT_STATE.f3, -60, 100),
      trussSpanX: readLocationClampedParam('Lx', DEFAULT_STATE.trussSpanX, 3, 10),
      trussHeightY: readLocationClampedParam('h', DEFAULT_STATE.trussHeightY, 1.5, 6),
      trussNode3X: readLocationClampedParam('x3', DEFAULT_STATE.trussNode3X, 1, 9),
      trussEA: readLocationClampedParam('EA', DEFAULT_STATE.trussEA, 10000, 100000),
      trussFx: readLocationClampedParam('Fx', DEFAULT_STATE.trussFx, -80, 80),
      trussFy: readLocationClampedParam('Fy', DEFAULT_STATE.trussFy, -100, 60),
      beamSpan: readLocationClampedParam('L', DEFAULT_STATE.beamSpan, 3, 12),
      beamEI: readLocationClampedParam('EI', DEFAULT_STATE.beamEI, 2000, 30000),
      beamLoad: readLocationClampedParam('P', DEFAULT_STATE.beamLoad, 5, 100),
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

  const [state, setState] = useState<MatrixPresetState>(() => parseInitialMatrixState());
  const [springTopology, setSpringTopology] = useState<SpringTopology>('series-2');
  const [k3, setK3] = useState(150);
  const [beamSupport, setBeamSupport] = useState<Beam2ElSupport>('simple');
  const [theoryOpen, setTheoryOpen] = useState(false);

  const subject = getSubjectMeta('structural');
  const subjectName = getSubjectName(subject, locale);

  const isDefault =
    state.model === DEFAULT_STATE.model &&
    state.k1 === DEFAULT_STATE.k1 &&
    state.k2 === DEFAULT_STATE.k2 &&
    state.f2 === DEFAULT_STATE.f2 &&
    state.f3 === DEFAULT_STATE.f3;
  const ownParams: Record<string, string> | null = isDefault
    ? null
    : state.model === 'spring'
      ? {
          model: state.model,
          k1: String(state.k1),
          k2: String(state.k2),
          f2: String(state.f2),
          f3: String(state.f3),
        }
      : state.model === 'truss'
        ? {
            model: state.model,
            Lx: String(state.trussSpanX),
            h: String(state.trussHeightY),
            Fx: String(state.trussFx),
            Fy: String(state.trussFy),
          }
        : {
            model: state.model,
            L: String(state.beamSpan),
            EI: String(state.beamEI),
            P: String(state.beamLoad),
          };
  useUnitQuerySync(unitPath, ownParams);

  const applyPreset = useCallback((partial: Partial<MatrixPresetState>) => {
    const { springTopology: nextTopo, k3: nextK3, beamSupport: nextBeamSupport, ...rest } = partial;
    if (nextTopo !== undefined) setSpringTopology(nextTopo);
    if (nextK3 !== undefined) setK3(nextK3);
    if (nextBeamSupport !== undefined) setBeamSupport(nextBeamSupport);
    setState((prev) => ({ ...prev, ...rest }));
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
              'Trace element stiffness matrix assembly, coordinate transformation, boundary-condition reduction ($\\mathbf{K}_{ff}\\mathbf{u}_f = \\mathbf{f}_f$), and force recovery across springs, 2D trusses, and Euler–Bernoulli beams.'
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => {
          setState(DEFAULT_STATE);
          setSpringTopology('series-2');
          setK3(150);
          setBeamSupport('simple');
        }}
        exerciseSummary={
          isEn
            ? `Exercises: ${completedExerciseIds.length} / ${exercises.length}`
            : `演習達成: ${completedExerciseIds.length} / ${exercises.length}`
        }
        onOpenFeedback={onOpenFeedback}
      />

      <UnitTabsProvider
        exerciseCount={exercises.length}
        solvedCount={completedExerciseIds.length}
      >
        {({ activeTab, panelId, activeTabId }) => (
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            data-active-tab={activeTab}
            className="unit-tab-content"
          >
            <div data-unit-tab-section="notes" className="space-y-3">
              <UnitAssumptionsCard unitId={unitId} subjectTheme="structural" defaultOpen />
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-sm p-3 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
          <h2 className="text-sm sm:text-lg font-bold flex-1 min-w-0">
            {t(
              '直接剛性法の5ステップ（要素剛性 → 重ね合わせ → 境界条件 → 求解 → 断面力）',
              'Direct Stiffness Method Workflow (Assemble → Restrain → Solve)'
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

        <p className={`${theoryOpen ? 'block' : 'hidden md:block'} text-xs sm:text-[13px] app-text-muted rounded-lg app-surface-subtle px-3 py-2 border-l-4 border-l-[var(--subj-accent,var(--accent-color))]`}>
          <strong className="text-[var(--text-primary)]">
            {t('実構造物との接続：', 'Real Structure Connection: ')}
          </strong>
          <MathText
            text={t(
              '鋼トラス橋・ラーメン高架橋・連続桁の設計で使う構造解析ソフト（フレーム解析）の中身は、まさにこの直接剛性法で組み立てた連立一次方程式 $\\mathbf{K}_{ff}\\mathbf{u}_f = \\mathbf{f}_f$ の求解そのものである。',
              'Commercial frame-analysis software used to design steel truss bridges, viaduct frames, and continuous girders solves this exact direct-stiffness system $\\mathbf{K}_{ff}\\mathbf{u}_f = \\mathbf{f}_f$ under the hood.'
            )}
          />
        </p>
      </section>
            </div>

            <div data-unit-tab-section="sim" className="space-y-3 sm:space-y-4">
      {/* 2. 想像パート */}
      <section className="app-surface rounded-sm p-2.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] pb-2.5 sm:pb-3">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-lg font-bold">
              {t(
                '剛性行列の組み立て・求解シミュレーター',
                'Interactive Stiffness Matrix Assembly & Solver'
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
                <SpringModelView springTopology={springTopology} springRes={springRes} />
              )}

              {state.model === 'truss' && <TrussModelView trussRes={trussRes} />}

              {state.model === 'beam' && (
                <BeamModelView
                  beamSupport={beamSupport}
                  beamRes={beamRes}
                  arrowRedId={arrowRedId}
                />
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
                  className="table-scroll-region matrix-table-scroll rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full border-separate border-spacing-0 text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left whitespace-nowrap">DOF</th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="u_1=0" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="u_2" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="u_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="\mathbf{f}" /> (kN)</th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
                      {springRes.globalK.map((row, r) => (
                        <tr key={r} className={r === 0 ? 'is-sticky-subtle app-surface-subtle' : ''}>
                          <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left font-semibold whitespace-nowrap">
                            <MathFormula math={r === 0 ? '1\\;(u_1=0)' : String(r + 1)} />
                          </th>
                          {row.map((val, c) => (
                            <td key={c} className={`px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap ${cellHighlightClass(springRes.contributions[r][c])}`}>
                              {round2(val)}
                            </td>
                          ))}
                          <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 font-semibold whitespace-nowrap">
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
                  className="table-scroll-region matrix-table-scroll rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full border-separate border-spacing-0 text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left whitespace-nowrap">DOF</th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="u_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="v_3" /></th>
                        <th className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap"><MathFormula math="\mathbf{f}_f" /> (kN)</th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
                      <tr>
                        <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left whitespace-nowrap"><MathFormula math="u_3" /></th>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{round2(trussRes.reducedKff2x2[0][0])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{round2(trussRes.reducedKff2x2[0][1])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{trussRes.fx}</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-1.5 sm:px-3 py-1.5 sm:py-2 text-left whitespace-nowrap"><MathFormula math="v_3" /></th>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{round2(trussRes.reducedKff2x2[1][0])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{round2(trussRes.reducedKff2x2[1][1])}</td>
                        <td className="px-1.5 sm:px-3 py-1.5 sm:py-2 whitespace-nowrap">{trussRes.fy}</td>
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
                  className="table-scroll-region matrix-table-scroll rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)]"
                >
                  <table className="w-full border-separate border-spacing-0 text-center text-xs font-mono-num">
                    <thead className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-2 py-2 text-left whitespace-nowrap">DOF</th>
                        <th className="px-2 py-2 whitespace-nowrap"><MathFormula math="v_i" /></th>
                        <th className="px-2 py-2 whitespace-nowrap"><MathFormula math="\theta_i" /></th>
                        <th className="px-2 py-2 whitespace-nowrap"><MathFormula math="v_j" /></th>
                        <th className="px-2 py-2 whitespace-nowrap"><MathFormula math="\theta_j" /></th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
                      {beamRes.elementStiffness4x4.map((row, idx) => (
                        <tr key={idx}>
                          <th scope="row" className="px-2 py-1.5 text-left whitespace-nowrap">
                            <MathFormula math={['v_i', '\\theta_i', 'v_j', '\\theta_j'][idx]} />
                          </th>
                          {row.map((val, c) => (
                            <td key={c} className="px-2 py-1.5 whitespace-nowrap">{round2(val)}</td>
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
            </div>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('マトリックス構造力学', 'Matrix Structural Analysis')}
        heading={t(
          `演習問題（全${exercises.length}問）`,
          `Practice problems (${exercises.length} questions)`
        )}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
          </div>
        )}
      </UnitTabsProvider>
    </div>
  );
};

export default MatrixStructuralModule;
