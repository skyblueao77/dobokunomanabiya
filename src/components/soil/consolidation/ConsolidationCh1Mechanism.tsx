import React, { useMemo, useState } from 'react';
import { ChevronDown, Info, RotateCcw } from 'lucide-react';
import {
  DEFAULT_CONSOLIDATION_INPUT,
  TV_50,
  TV_90,
  computeAverageDegreeOfConsolidation,
  computeMilestoneTimes,
  computePorePressureRatio,
  computeTimeFactor,
  computeTimeFromTv,
  getDrainagePathLength,
  sampleIsochrone,
  type ConsolidationInput,
  type DrainageCondition,
} from '../../../utils/soilConsolidationPhysics';
import { useI18n } from '../../../utils/i18n';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import type { StandardChapterProps } from '../../CourseModuleShell';
import { ConsolidationIsochroneSvg } from './ConsolidationIsochroneSvg';
import {
  buildConsolidationCh1Exercises,
  buildConsolidationCh1ParametricTemplates,
} from './consolidationCh1Exercises';

const TV_PRESETS: { labelJa: string; labelEn: string; tv: number; sub?: string }[] = [
  { labelJa: '載荷直後', labelEn: 'Just loaded', sub: '0.01', tv: 0.01 },
  { labelJa: 'U = 50%', labelEn: 'U = 50%', sub: '0.197', tv: TV_50 },
  { labelJa: 'U = 90%', labelEn: 'U = 90%', sub: '0.848', tv: TV_90 },
  { labelJa: '完了近傍', labelEn: 'Near end', sub: '2.0', tv: 2.0 },
];

export const ConsolidationCh1Mechanism: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [input, setInput] = useState<ConsolidationInput>(DEFAULT_CONSOLIDATION_INPUT);

  const hdM = useMemo(
    () => getDrainagePathLength(input.layerThicknessM, input.drainage),
    [input.layerThicknessM, input.drainage]
  );

  const tv = useMemo(
    () => computeTimeFactor(input.cvM2PerDay, input.timeDays, input.layerThicknessM, input.drainage),
    [input.cvM2PerDay, input.timeDays, input.layerThicknessM, input.drainage]
  );

  const avgU = useMemo(() => computeAverageDegreeOfConsolidation(tv), [tv]);
  const isochrone = useMemo(() => sampleIsochrone(input, 48), [input]);
  const milestones = useMemo(
    () => computeMilestoneTimes(input.cvM2PerDay, input.layerThicknessM, input.drainage),
    [input.cvM2PerDay, input.layerThicknessM, input.drainage]
  );

  const maxDepthNorm = input.drainage === 'double' ? 0.5 : 1.0;
  const maxPoreRatio = useMemo(
    () => computePorePressureRatio(maxDepthNorm, tv, input.drainage),
    [maxDepthNorm, tv, input.drainage]
  );
  const avgEffStressInc = avgU * input.initialExcessPorePressureKpa;

  const sampleDepthRows = useMemo(() => {
    const zFracs = [0, 0.25, 0.5, 0.75, 1.0];
    return zFracs.map((zf) => {
      const ratio = computePorePressureRatio(zf, tv, input.drainage);
      const uVal = ratio * input.initialExcessPorePressureKpa;
      return {
        zM: zf * input.layerThicknessM,
        zNorm: zf,
        ratio,
        uVal,
        dSigmaPrime: input.initialExcessPorePressureKpa - uVal,
      };
    });
  }, [input.layerThicknessM, input.initialExcessPorePressureKpa, input.drainage, tv]);

  const exercises = useMemo(
    () =>
      buildConsolidationCh1Exercises(t, (patch) => {
        setInput((prev) => ({ ...prev, ...patch }));
      }),
    [t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildConsolidationCh1ParametricTemplates(t, (patch) => {
        setInput((prev) => ({ ...prev, ...patch }));
      }),
    [t]
  );

  const setTvDirectly = (nextTv: number) => {
    const clampedTv = Math.max(0, Math.min(2.5, nextTv));
    const nextTime = computeTimeFromTv(
      clampedTv,
      input.cvM2PerDay,
      input.layerThicknessM,
      input.drainage
    );
    setInput((prev) => ({ ...prev, timeDays: Number(nextTime.toFixed(2)) }));
  };

  const setDrainage = (drainage: DrainageCondition) => {
    setInput((prev) => ({ ...prev, drainage }));
  };

  const maxSliderTime = Math.max(120, Math.ceil(milestones.t95Days * 1.4));

  return (
    <div className="space-y-6">
      {/* Intro & sign convention callout */}
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('過剰間隙水圧の消散と有効応力移行', 'Pore Pressure Dissipation & Effective Stress Transfer')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '飽和した粘土層に載荷応力 $\\Delta\\sigma$ を加えた瞬間、荷重はまず圧縮性の低い間隙水が過剰間隙水圧 $u_0 = \\Delta\\sigma$ として負担します。その後、上下の透水層から水がゆっくり絞り出されるにつれ、$u(z, t)$ が消散し、同じ分だけ有効応力増分 $\\Delta\\sigma′(z, t) = u_0 - u(z, t)$ が土骨格へ移行して沈下が進みます。',
              'When a total stress increment $\\Delta\\sigma$ is suddenly applied to a saturated clay layer, the nearly incompressible pore water initially carries the load as excess pore pressure $u_0 = \\Delta\\sigma$. As water drains through permeable boundaries, $u(z, t)$ dissipates and the load transfers to the soil skeleton as effective stress $\\Delta\\sigma′(z, t) = u_0 - u(z, t)$, causing consolidation settlement.'
            )}
          />
        </p>
        <div
          className="rounded-lg border border-[var(--notice-border)] px-3.5 py-2.5 text-xs flex items-start gap-2.5"
          style={{ backgroundColor: 'var(--notice-bg)', color: 'var(--notice-text)' }}
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--notice-accent)' }} aria-hidden="true" />
          <div className="leading-relaxed">
            <strong className="font-semibold">
              {t('符号規約（土質力学標準）：', 'Sign convention (soil mechanics): ')}
            </strong>
            <MathText
              text={t(
                '圧縮を正（＋）・引張を負（−）とします。有効応力増分は $\\Delta\\sigma′ = \\Delta\\sigma - u$ で定義され、過剰間隙水圧 $u$ が正のあいだは土骨格の圧縮がまだ途中段階であることを意味します。',
                'Compression is positive (+) and tension is negative (−). Effective stress increment follows $\\Delta\\sigma′ = \\Delta\\sigma - u$; while excess pore pressure $u > 0$, compression of the soil skeleton is still in progress.'
              )}
            />
          </div>
        </div>
      </section>

      {/* Simulator Grid */}
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('等時曲線パラメータ', 'Isochrone Parameters')}</h2>
            <button
              type="button"
              onClick={() => setInput(DEFAULT_CONSOLIDATION_INPUT)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>

          {/* Drainage condition toggle */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold block">
              {t('排水条件（境界条件）', 'Drainage Condition')}
            </span>
            <div
              role="group"
              aria-label={t('排水条件の切替', 'Drainage condition toggle')}
              className="grid grid-cols-2 gap-1.5"
            >
              <button
                type="button"
                aria-pressed={input.drainage === 'double'}
                onClick={() => setDrainage('double')}
                className={`interactive-btn rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  input.drainage === 'double'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                {t('両面排水 (H/2)', 'Double (H/2)')}
              </button>
              <button
                type="button"
                aria-pressed={input.drainage === 'single'}
                onClick={() => setDrainage('single')}
                className={`interactive-btn rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  input.drainage === 'single'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                {t('片面排水 (H)', 'Single (H)')}
              </button>
            </div>
          </div>

          {/* Quick Tv presets */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold block">
              {t('クイック状態プリセット', 'Quick Stage Presets')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TV_PRESETS.map((p) => {
                const active = Math.abs(tv - p.tv) < 0.012;
                return (
                  <button
                    key={p.labelEn}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTvDirectly(p.tv)}
                    className={`interactive-btn rounded-md px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                      active
                        ? 'border-blue-600 dark:border-blue-400 bg-blue-500/15 font-semibold'
                        : 'app-surface-subtle'
                    }`}
                  >
                    {t(p.labelJa, p.labelEn)}{' '}
                    <span className="font-num app-text-muted">
                      (<MathText text={`$T_v = ${p.sub}$`} />)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Synced Tv slider */}
          <SliderInput
            label={t('時間係数', 'Time factor')}
            symbol="Tv"
            symbolTex="T_v"
            unit="-"
            value={Number(Math.min(2.5, tv).toFixed(3))}
            min={0}
            max={2.5}
            step={0.01}
            onChange={setTvDirectly}
          />

          <SliderInput
            label={t('経過時間', 'Elapsed Time')}
            symbol="t"
            symbolTex="t"
            unit={t('日', 'd')}
            value={Number(Math.min(maxSliderTime, input.timeDays).toFixed(1))}
            min={0}
            max={maxSliderTime}
            step={0.5}
            onChange={(v) => setInput((prev) => ({ ...prev, timeDays: v }))}
          />

          <SliderInput
            label={t('粘土層厚', 'Clay Layer Thickness')}
            symbol="H"
            symbolTex="H"
            unit="m"
            value={input.layerThicknessM}
            min={1}
            max={20}
            step={0.5}
            onChange={(v) => setInput((prev) => ({ ...prev, layerThicknessM: v }))}
          />

          <SliderInput
            label={t('圧密係数', 'Coeff. of Consolidation')}
            symbol="cv"
            symbolTex="c_v"
            unit="m²/d"
            value={input.cvM2PerDay}
            min={0.005}
            max={0.5}
            step={0.005}
            onChange={(v) => setInput((prev) => ({ ...prev, cvM2PerDay: v }))}
          />

          <SliderInput
            label={t('初期過剰間隙水圧', 'Initial Excess Pore Pressure')}
            symbol="u0"
            symbolTex="u_0"
            unit="kPa"
            value={input.initialExcessPorePressureKpa}
            min={20}
            max={300}
            step={10}
            onChange={(v) => setInput((prev) => ({ ...prev, initialExcessPorePressureKpa: v }))}
          />
        </aside>

        <div className="lg:col-span-8 space-y-4">
          {/* KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('時間係数 $T_v$', 'Time factor $T_v$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5">{tv.toFixed(3)}</div>
              <div className="text-[11px] app-text-muted font-num">
                {t(`t = ${input.timeDays.toFixed(1)} 日`, `t = ${input.timeDays.toFixed(1)} d`)}
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('排水距離 $H_d$', 'Drainage path $H_d$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-indigo)' }}>
                {hdM.toFixed(2)} m
              </div>
              <div className="text-[11px] app-text-muted">
                {input.drainage === 'double' ? t('両面 (H/2)', 'Double (H/2)') : t('片面 (H)', 'Single (H)')}
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                {input.drainage === 'double' ? (
                  <>
                    {t('中央部 ', 'Mid-layer ')}
                    <MathText text="$u(H/2)/u_0$" />
                  </>
                ) : (
                  <>
                    {t('底面 ', 'Base ')}
                    <MathText text="$u(H)/u_0$" />
                  </>
                )}
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-red)' }}>
                {maxPoreRatio.toFixed(3)}
              </div>
              <div className="text-[11px] app-text-muted font-num">
                {(maxPoreRatio * input.initialExcessPorePressureKpa).toFixed(1)} kPa
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('平均圧密度 $U$', 'Avg. degree $U$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-teal)' }}>
                {(avgU * 100).toFixed(1)}%
              </div>
              <div className="text-[11px] app-text-muted font-num">
                <MathText text={`$\\Delta\\sigma′_{\\text{avg}} = ${avgEffStressInc.toFixed(1)}\\text{ kPa}$`} />
              </div>
            </div>
          </div>

          {/* Interactive Isochrone SVG Card */}
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('過剰間隙水圧の等時曲線（Isochrone）', 'Excess Pore Pressure Isochrone')}
              </h2>
              <span className="text-xs font-num app-text-muted">
                <MathText text={`$T_v = ${tv.toFixed(3)} / U = ${(avgU * 100).toFixed(1)}\\%$`} />
              </span>
            </div>
            <div className="p-3 sm:p-4">
              <ConsolidationIsochroneSvg
                input={input}
                isochrone={isochrone}
                avgU={avgU}
                tv={tv}
                hdM={hdM}
              />
            </div>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('深さ別の数値一覧', 'Depth-by-depth table')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div tabIndex={0} role="region" aria-label={t('深さ別の数値一覧表', 'Depth-by-depth values table')} className="overflow-x-auto pb-2 pt-1">
                <table className="w-full text-left font-num border-collapse">
                  <caption className="visually-hidden">
                    {t('深さごとの過剰間隙水圧と有効応力増分', 'Excess pore pressure and effective stress increment by depth')}
                  </caption>
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] app-text-muted">
                      <th scope="col" className="py-1.5 pr-3">z / H</th>
                      <th scope="col" className="py-1.5 pr-3">z (m)</th>
                      <th scope="col" className="py-1.5 pr-3"><MathText text="$u / u_0$" /></th>
                      <th scope="col" className="py-1.5 pr-3">u (kPa)</th>
                      <th scope="col" className="py-1.5">Δσ′ (kPa)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleDepthRows.map((row) => (
                      <tr key={row.zNorm} className="border-b border-[var(--border-subtle)] last:border-b-0">
                        <td className="py-1 pr-3">{row.zNorm.toFixed(2)}</td>
                        <td className="py-1 pr-3">{row.zM.toFixed(2)}</td>
                        <td className="py-1 pr-3">{row.ratio.toFixed(3)}</td>
                        <td className="py-1 pr-3">{row.uVal.toFixed(1)}</td>
                        <td className="py-1">{row.dSigmaPrime.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          {/* Governing equations */}
          <section className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold">
              {t('支配方程式と Fourier 級数解', 'Governing Equation & Fourier Series Solution')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto space-y-1">
                <div className="text-[11px] font-semibold app-text-muted">
                  {t('Terzaghi の一次元圧密方程式', 'Terzaghi 1D Consolidation PDE')}
                </div>
                <MathFormula
                  wrap
                  math="\frac{\partial u}{\partial t} = c_v \frac{\partial^2 u}{\partial z^2}, \qquad T_v = \frac{c_v t}{H_d^2}"
                />
              </div>
              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto space-y-1">
                <div className="text-[11px] font-semibold app-text-muted">
                  {t('等時曲線（過剰間隙水圧比）', 'Isochrone Ratio Solution')}
                </div>
                <MathFormula
                  wrap
                  math="\frac{u(z,T_v)}{u_0} = \sum_{m=0}^{\infty} \frac{2}{M} \sin\!\left(M \frac{z}{H_d}\right) e^{-M^2 T_v}, \quad M = \frac{(2m+1)\pi}{2}"
                />
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] p-3 text-xs leading-relaxed app-text-muted">
              <strong className="text-[var(--text-primary)] font-semibold">
                {t('実務とのつながり（バーチカルドレーン）：', 'Field Practice (Vertical Drains): ')}
              </strong>
              <MathText
                text={t(
                  '軟弱粘土地盤では $c_v$ が小さく、両面排水でも圧密完了に数年〜数十年を要します。サンドドレーンやプラスチックボードドレーンで排水距離 $H_d$ を短縮すると、必要時間は $H_d^2$ に比例して劇的に短くなります。',
                  'In soft clay deposits with low $c_v$, primary consolidation can take years or decades even under double drainage. Installing vertical sand or prefabricated drains shortens $H_d$, cutting consolidation time proportionally to $H_d^2$.'
                )}
              />
            </div>
          </section>
        </div>
      </div>

      {/* Chapter 1 Exercises */}
      <ChapterExercisePanel
        chapterTitle={t('第1章：圧密メカニズムと等時曲線', 'Ch. 1: Mechanism & Isochrones')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
