import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  classifyGvfProfile,
  type GvfClassificationInputs,
} from '../../../utils/hydraulicsGvfPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildGvfCh1Exercises,
  buildGvfCh1ParametricTemplates,
} from './gvfCh1Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_INPUTS: GvfClassificationInputs = {
  discharge: 6,
  width: 3,
  roughness: 0.015,
  bedSlope: 0.001,
  depth: 1.8,
};

const PRESETS: { label: string; labelEn: string; inputs: GvfClassificationInputs }[] = [
  { label: 'M1（せき上げ）', labelEn: 'M1 (Backwater)', inputs: DEFAULT_INPUTS },
  { label: 'M2（低下）', labelEn: 'M2 (Drawdown)', inputs: { ...DEFAULT_INPUTS, depth: 0.9 } },
  { label: 'S2（急勾配低下）', labelEn: 'S2 (Steep Drawdown)', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.01, depth: 0.6 } },
  { label: '限界近傍（Fr≈1）', labelEn: 'Near Critical (Fr≈1)', inputs: { ...DEFAULT_INPUTS, depth: 0.74 } },
];

export const GvfCh1Equation: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<GvfClassificationInputs>(DEFAULT_INPUTS);
  const res = useMemo(() => classifyGvfProfile(inputs), [inputs]);

  const applyPreset = useCallback((next: GvfClassificationInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildGvfCh1Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildGvfCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // Depth comparison bar SVG (0 to maxDepthM)
  const maxDepthM = Math.max(inputs.depth, res.normalDepth ?? 0, res.criticalDepth, 1.5) * 1.25;
  const barTop = 26;
  const barBot = 166;
  const barH = barBot - barTop;
  const yOf = (d: number) => barBot - Math.min(1, Math.max(0, d / maxDepthM)) * barH;

  const hY = yOf(inputs.depth);
  const hcY = yOf(res.criticalDepth);
  const h0Y = res.normalDepth !== null ? yOf(res.normalDepth) : null;

  const slopeDiff = inputs.bedSlope - res.frictionSlope;
  const denom = 1 - res.froude * res.froude;
  const signLabel = (val: number) => (Math.abs(val) < 1e-6 ? '0' : val > 0 ? '+' : '−');

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('不等流（漸変流）の支配方程式', 'Governing Equation of Gradually Varied Flow')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '河床勾配 $I_0$（下り正）・摩擦勾配 $I_e$・フルード数 $Fr$ により、流下方向の水深変化率 $dh/dx$ の符号（せき上げ $dh/dx > 0$ か低下 $dh/dx < 0$ か）が決まります。重力加速度は $g = 9.80665\\text{ m/s}^2$ を使用します。',
              'The sign of the downstream water-surface slope $dh/dx$ (rising backwater vs. falling drawdown) is governed jointly by bed slope $I_0$ (positive downward), friction slope $I_e$, and Froude number $Fr$, with $g = 9.80665\\text{ m/s}^2$.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="\frac{dh}{dx} = \frac{I_0 - I_e}{1 - Fr^2}, \qquad I_e = \frac{n^2 v^2}{R^{4/3}}, \qquad Fr = \frac{v}{\sqrt{g h}}"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('不等流の基礎条件', 'GVF Governing Parameters')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_INPUTS)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputs(p.inputs)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? p.labelEn : p.label}
              </button>
            ))}
          </div>
          <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={inputs.discharge} min={1} max={25} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, discharge: v }))} />
          <SliderInput label={t('水路幅', 'Channel Width')} symbol="B" symbolTex="B" unit="m" value={inputs.width} min={1} max={10} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, width: v }))} />
          <SliderInput label={t('粗度係数', 'Roughness')} symbol="n" symbolTex="n" unit="-" value={inputs.roughness} min={0.01} max={0.05} step={0.001} onChange={(v) => setInputs((p) => ({ ...p, roughness: v }))} />
          <SliderInput label={t('水路床勾配', 'Bed Slope')} symbol="I0" symbolTex="I_0" unit="-" value={inputs.bedSlope} min={-0.005} max={0.02} step={0.0005} onChange={(v) => setInputs((p) => ({ ...p, bedSlope: v }))} />
          <SliderInput label={t('検討水深', 'Flow Depth')} symbol="h" symbolTex="h" unit="m" value={inputs.depth} min={0.2} max={3.5} step={0.05} onChange={(v) => setInputs((p) => ({ ...p, depth: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{t('水深と基準水深の比較（等流・限界）', 'Depth vs. Reference Depths (Normal & Critical)')}</h2>
              <span className="text-xs font-num font-bold">
                {res.isNearCritical ? (
                  t('特異点近傍 (Fr ≈ 1)', 'Near Critical (Fr ≈ 1)')
                ) : (
                  <MathText text={`$dh/dx = ${res.dhdx !== null ? res.dhdx.toExponential(2) : '—'}$`} />
                )}
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox="0 0 460 198"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `検討水深 h=${inputs.depth}m、限界水深 hc=${roundTo(res.criticalDepth, 2)}m、等流水深 h0=${res.normalDepth !== null ? `${roundTo(res.normalDepth, 2)}m` : 'なし'}。フルード数 Fr=${roundTo(res.froude, 2)}、水面形 ${res.profileType}。`,
                  `Depth h=${inputs.depth} m, critical depth hc=${roundTo(res.criticalDepth, 2)} m, normal depth h0=${res.normalDepth !== null ? `${roundTo(res.normalDepth, 2)} m` : 'none'}. Froude number Fr=${roundTo(res.froude, 2)}, profile ${res.profileType}.`
                )}
              >
                {/* Bed line */}
                <line x1="56" y1={barBot} x2="412" y2={barBot} stroke="currentColor" strokeWidth="2.5" />
                {/* Current depth column */}
                <rect x="96" y={hY} width="90" height={Math.max(0, barBot - hY)} fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="2" rx="3" />
                <SvgMathText
                  x="141"
                  y={Math.max(16, hY - 7)}
                  textAnchor="middle"
                  className="text-xs font-num font-bold fill-[var(--diagram-blue)]"
                  text={`h = ${inputs.depth} m`}
                />
                {/* Critical depth reference */}
                <line x1="56" y1={hcY} x2="365" y2={hcY} stroke="var(--diagram-red)" strokeWidth="1.8" strokeDasharray="5 3" />
                <SvgMathText
                  x="372"
                  y={hcY + 4}
                  className="text-xs font-num font-bold fill-[var(--diagram-red)]"
                  text={`h_c = ${roundTo(res.criticalDepth, 2)}`}
                />
                {/* Normal depth reference */}
                {h0Y !== null && res.normalDepth !== null ? (
                  <>
                    <line x1="56" y1={h0Y} x2="365" y2={h0Y} stroke="var(--diagram-teal)" strokeWidth="1.8" strokeDasharray="6 4" />
                    <SvgMathText
                      x="372"
                      y={Math.abs(h0Y - hcY) < 15 ? (h0Y < hcY ? h0Y - 6 : h0Y + 14) : h0Y + 4}
                      className="text-xs font-num font-bold fill-[var(--diagram-teal)]"
                      text={`h_0 = ${roundTo(res.normalDepth, 2)}`}
                    />
                  </>
                ) : (
                  <text x="275" y="42" className="text-xs font-semibold fill-[var(--diagram-muted)]">
                    {t('h0 なし（水平・逆勾配）', 'No finite h0 (H / A slope)')}
                  </text>
                )}
                {/* Direction & profile badge */}
                <rect x="220" y="68" width="126" height="44" rx="8" fill="var(--surface-subtle)" stroke="var(--border-subtle)" />
                <text x="283" y="86" textAnchor="middle" className="text-xs font-bold fill-current">
                  {t(`分類: ${res.profileType}`, `Profile: ${res.profileType}`)}
                </text>
                <SvgMathText
                  x="283"
                  y="104"
                  textAnchor="middle"
                  className="text-xs font-num font-semibold fill-[var(--diagram-muted)]"
                  text={`Fr = ${roundTo(res.froude, 2)}`}
                />
                <text x="234" y="186" textAnchor="middle" className="text-xs font-semibold fill-[var(--diagram-muted)]">
                  {res.isNearCritical
                    ? t('限界水深付近のため静水圧近似が破綻します', 'Near critical depth: hydrostatic GVF breaks down')
                    : res.isRising
                      ? t('下流へ向かって水深が増加（せき上げ）', 'Depth increases downstream (rising curve)')
                      : res.isFalling
                        ? t('下流へ向かって水深が低下（低下曲線）', 'Depth decreases downstream (drawdown curve)')
                        : t('等流状態（水面勾配 0）', 'Uniform flow (zero depth gradient)')}
                </text>
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('符号判定の数値一覧', 'Sign-check summary')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 pb-1 font-num">
                <div><dt className="app-text-muted"><MathText text="$I_0 - I_e$" /></dt><dd className="font-bold">{signLabel(slopeDiff)} ({slopeDiff.toExponential(2)})</dd></div>
                <div><dt className="app-text-muted"><MathText text="$1 - Fr^2$" /></dt><dd className="font-bold">{signLabel(denom)} ({roundTo(denom, 3)})</dd></div>
                <div><dt className="app-text-muted"><MathText text="$I_c$" /></dt><dd className="font-bold">{res.criticalSlope.toFixed(5)}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$Fr$" /></dt><dd className="font-bold">{roundTo(res.froude, 3)}</dd></div>
              </dl>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">{t('漸変流の基礎方程式と現在の符号', 'GVF Governing Equation & Current Signs')}</h2>
            <MathFormula wrap math={`\\frac{dh}{dx} = \\frac{I_0 - I_e}{1 - Fr^2} = \\frac{${inputs.bedSlope.toFixed(4)} - ${res.frictionSlope.toFixed(5)}}{1 - ${roundTo(res.froude, 2)}^2} ${res.dhdx !== null ? `\\approx ${res.dhdx.toExponential(2)}` : '\\to \\infty\\text{ (singular)}'}`} />
            <p className="text-xs app-text-muted">
              <MathText
                text={t(
                  '分子 $I_0 - I_e$ は重力による加速と摩擦抵抗の差、分母 $1 - Fr^2$ は常流（正）と射流（負）で符号が反転する項です。$I_e = n^2 v^2 / R^{4/3}$ はマニング式で評価しています。',
                  'The numerator $I_0 - I_e$ compares bed gravity slope against friction slope; the denominator $1 - Fr^2$ flips sign between subcritical (+) and supercritical (−) regimes. $I_e$ is evaluated with Manning’s formula.'
                )}
              />
            </p>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 不等流の基礎方程式', 'Ch.1 GVF Governing Equation')}
        heading={t(`第1章 演習問題（全${exercises.length}問）`, `Ch.1 Practice Problems (${exercises.length} Questions)`)}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
