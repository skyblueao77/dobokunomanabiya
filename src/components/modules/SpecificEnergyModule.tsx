import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import {
  calculateSpecificEnergyAndJump,
  formatFlowRegime,
  formatJumpType,
  type SpecificEnergyInputs,
} from '../../utils/civilPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';
import {
  buildRoutePath,
  getSearchParamFromLocation,
  normalizePathname,
} from '../../utils/router';
import { mathMarkupToPlain } from '../../utils/mathMarkup';
import { useI18n, type TranslateFn } from '../../utils/i18n';

const DEFAULT_ENERGY: SpecificEnergyInputs = {
  discharge: 6,
  width: 3,
  depth1: 0.4,
};

interface EnergyPreset {
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  values: SpecificEnergyInputs;
}

const ENERGY_PRESETS: EnergyPreset[] = [
  {
    label: '振動跳水（標準）',
    labelEn: 'Oscillating Jump (Std)',
    description: 'Q = 6 m³/s, B = 3 m (q = 2), h₁ = 0.4 m → Fr₁ = 2.52',
    descriptionEn: 'Q = 6 m³/s, B = 3 m (q = 2), h₁ = 0.4 m → Fr₁ = 2.52',
    values: { discharge: 6, width: 3, depth1: 0.4 },
  },
  {
    label: '定常跳水（ダム減勢工）',
    labelEn: 'Steady Jump (Stilling Basin)',
    description: 'Q = 12 m³/s, B = 3 m (q = 4), h₁ = 0.35 m → 高フルード数',
    descriptionEn: 'Q = 12 m³/s, B = 3 m (q = 4), h₁ = 0.35 m → High Froude number',
    values: { discharge: 12, width: 3, depth1: 0.35 },
  },
  {
    label: '常流状態（交代水深確認）',
    labelEn: 'Subcritical (Alternate Depth)',
    description: 'Q = 4 m³/s, B = 2 m (q = 2), h₁ = 1.5 m → 跳水なし',
    descriptionEn: 'Q = 4 m³/s, B = 2 m (q = 2), h₁ = 1.5 m → No jump',
    values: { discharge: 4, width: 2, depth1: 1.5 },
  },
];

function buildEnergyExercises(
  applyPreset: (next: SpecificEnergyInputs) => void,
  t: TranslateFn
): ContinuumExercise[] {
  return [
    {
      id: 'energy-q1',
      title: t(
        '問1：長方形水路の限界水深 $h_c$ と最小比エネルギー $E_{\\min}$',
        'Q1: Critical Depth $h_c$ and Minimum Specific Energy $E_{\\min}$'
      ),
      category: t('限界水深', 'Critical Depth'),
      statement: t(
        '幅 $B = 3$ m の長方形水路に流量 $Q = 6$ m³/s（単位幅流量 $q = 2$ m²/s）が流れている。限界水深 $h_c$（m）を求めよ（$g = 9.81$ m/s²）。',
        'Water flows at $Q = 6$ m³/s ($q = 2$ m²/s per unit width) in a rectangular channel of width $B = 3$ m. Compute the critical depth $h_c$ (m) using $g = 9.81$ m/s².'
      ),
      mathContext: 'h_c = \\left(\\frac{q^2}{g}\\right)^{1/3}',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 0.85', 'e.g. 0.85'),
      expectedValue: 0.74,
      tolerance: 0.02,
      answerSummary: '$h_c = (2^2 / 9.807)^{1/3} \\approx 0.74$ m ($E_{\\min} = 1.5 h_c \\approx 1.11$ m)',
      hint: t(
        '$q = Q/B = 6/3 = 2$ m²/s を求め、$q^2/g$ の立方根を取ります。',
        'First find unit discharge $q = Q/B = 6/3 = 2$ m²/s, then take the cube root of $q^2/g$.'
      ),
      steps: [
        {
          label: t('1. 単位幅流量 $q$', '1. Unit discharge $q$'),
          math: 'q = \\frac{Q}{B} = \\frac{6}{3} = 2.0\\text{ m}^2/\\text{s}',
        },
        {
          label: t(
            '2. 限界水深 $h_c$ と最小比エネルギー $E_{\\min}$',
            '2. Critical depth $h_c$ and $E_{\\min}$'
          ),
          math: 'h_c = \\left(\\frac{2^2}{9.807}\\right)^{1/3} \\approx 0.74\\text{ m},\\quad E_{\\min} = \\frac{3}{2}h_c \\approx 1.11\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
    {
      id: 'energy-q2',
      title: t(
        '問2：ベランジェの跳水方程式による共役水深 $h_2$',
        'Q2: Sequent Depth $h_2$ via Belanger Hydraulic Jump Equation'
      ),
      category: t('跳水方程式', 'Hydraulic Jump Equation'),
      statement: t(
        '$Q = 6$ m³/s, $B = 3$ m の長方形水路において、上流の射流水深が $h_1 = 0.40$ m（$v_1 = 5.0$ m/s, $Fr_1 \\approx 2.52$）である。跳水後の共役水深 $h_2$（m）を求めよ。',
        'In a rectangular channel ($Q = 6$ m³/s, $B = 3$ m), upstream supercritical flow has depth $h_1 = 0.40$ m ($v_1 = 5.0$ m/s, $Fr_1 \\approx 2.52$). Compute the post-jump sequent depth $h_2$ (m).'
      ),
      mathContext: 'h_2 = \\frac{h_1}{2}\\left(\\sqrt{1 + 8 Fr_1^2} - 1\\right)',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 1.50', 'e.g. 1.50'),
      expectedValue: 1.24,
      tolerance: 0.03,
      answerSummary: '$h_2 = 0.20 \\times (\\sqrt{1 + 8 \\times 2.52^2} - 1) \\approx 1.24$ m',
      hint: t(
        '$Fr_1 = v_1 / \\sqrt{g h_1} \\approx 2.52$ をベランジェの式に代入します。',
        "Substitute $Fr_1 = v_1 / \\sqrt{g h_1} \\approx 2.52$ into Belanger's equation."
      ),
      steps: [
        {
          label: t('1. 上流フルード数 $Fr_1$', '1. Upstream Froude number $Fr_1$'),
          math: 'v_1 = \\frac{2}{0.4} = 5.0\\text{ m/s},\\quad Fr_1 = \\frac{5.0}{\\sqrt{9.807 \\times 0.4}} \\approx 2.52',
        },
        {
          label: t('2. 跳水後の共役水深 $h_2$', '2. Sequent depth $h_2$'),
          math: 'h_2 = \\frac{0.40}{2}\\left(\\sqrt{1 + 8(2.52)^2} - 1\\right) \\approx 1.24\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
    {
      id: 'energy-q3',
      title: t(
        '問3：跳水に伴うエネルギー損失 $\\Delta E$',
        'Q3: Specific Energy Head Loss $\\Delta E$ Across Hydraulic Jump'
      ),
      category: t('減勢損失', 'Energy Dissipation'),
      statement: t(
        '問2の跳水（$h_1 = 0.40$ m $\\to h_2 = 1.24$ m）において失われる比エネルギー損失 $\\Delta E = (h_2 - h_1)^3 / (4 h_1 h_2)$（m）を求めよ。',
        'For the hydraulic jump in Q2 ($h_1 = 0.40$ m $\\to h_2 = 1.24$ m), compute the specific energy loss $\\Delta E = (h_2 - h_1)^3 / (4 h_1 h_2)$ (m).'
      ),
      mathContext: '\\Delta E = E_1 - E_2 = \\frac{(h_2 - h_1)^3}{4 h_1 h_2}',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 0.45', 'e.g. 0.45'),
      expectedValue: 0.3,
      tolerance: 0.03,
      answerSummary: t(
        '$\\Delta E \\approx (1.24 - 0.40)^3 / (4 \\times 0.40 \\times 1.24) \\approx 0.30$ m（約 18% 減勢）',
        '$\\Delta E \\approx (1.24 - 0.40)^3 / (4 \\times 0.40 \\times 1.24) \\approx 0.30$ m (~18% energy dissipation)'
      ),
      hint: t(
        '分子 $(h_2 - h_1)^3$ と分母 $4 h_1 h_2$ を計算するか、$E_1 - E_2$ から求めます。',
        'Evaluate $(h_2 - h_1)^3 / (4 h_1 h_2)$ directly or subtract $E_1 - E_2$.'
      ),
      steps: [
        {
          label: t(
            '1. 跳水前後の比エネルギー差',
            '1. Specific energy loss before & after the jump'
          ),
          math: '\\Delta E = \\frac{(1.24 - 0.40)^3}{4 \\times 0.40 \\times 1.24} = \\frac{0.593}{1.984} \\approx 0.30\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
  ];
}

function clampNum(raw: string | null, fallback: number, min: number, max: number): number {
  if (raw === null) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseInitialEnergy(): SpecificEnergyInputs {
  if (typeof window === 'undefined') return DEFAULT_ENERGY;
  return {
    discharge: clampNum(getSearchParamFromLocation('Q'), DEFAULT_ENERGY.discharge, 1, 30),
    width: clampNum(getSearchParamFromLocation('B'), DEFAULT_ENERGY.width, 0.5, 10),
    depth1: clampNum(getSearchParamFromLocation('h1'), DEFAULT_ENERGY.depth1, 0.15, 2.5),
  };
}

export const SpecificEnergyModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitPath = buildRoutePath('specific-energy-jump', 'all', '', locale);
  const [inputs, setInputs] = useState<SpecificEnergyInputs>(() => parseInitialEnergy());

  useEffect(() => {
    try {
      if (normalizePathname(window.location.pathname) !== unitPath) return;
      const isDefault =
        inputs.discharge === DEFAULT_ENERGY.discharge &&
        inputs.width === DEFAULT_ENERGY.width &&
        inputs.depth1 === DEFAULT_ENERGY.depth1;
      if (isDefault) {
        if (window.location.pathname + window.location.search !== unitPath) {
          window.history.replaceState(null, '', unitPath);
        }
        return;
      }
      const params = new URLSearchParams();
      params.set('Q', String(inputs.discharge));
      params.set('B', String(inputs.width));
      params.set('h1', String(inputs.depth1));
      const nextUrl = `${unitPath}?${params.toString()}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // ignore history errors
    }
  }, [inputs, unitPath]);

  const res = useMemo(() => calculateSpecificEnergyAndJump(inputs), [inputs]);
  const regimeLabel = formatFlowRegime(res.regimeCode, locale);
  const jumpTypeLabel = formatJumpType(res.jumpTypeCode, locale);
  const exercises = useMemo(
    () =>
      buildEnergyExercises(
        (next) => {
          setInputs(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        t
      ),
    [t]
  );
  const solvedCount = exercises.filter((ex) => completedExerciseIds.includes(ex.id)).length;

  // SVG 1: 比エネルギー曲線 (E-h 図)
  const ehW = 420;
  const ehH = 330;
  const padL = 54;
  const padR = 24;
  const padT = 26;
  const padB = 44;
  const plotW = ehW - padL - padR;
  const plotH = ehH - padT - padB;

  const maxAxisE = Math.max(
    res.specificEnergy1 * 1.25,
    res.minSpecificEnergy * 2.6,
    (res.specificEnergy2 ?? 0) * 1.3,
    3.0
  );
  const maxAxisH = Math.max(
    res.criticalDepth * 3.0,
    inputs.depth1 * 1.35,
    (res.sequentDepth ?? 0) * 1.3,
    res.alternateDepth * 1.2,
    2.2
  );
  const toEhX = (e: number) => padL + (Math.min(e, maxAxisE) / maxAxisE) * plotW;
  const toEhY = (h: number) => ehH - padB - (Math.min(h, maxAxisH) / maxAxisH) * plotH;

  const visibleCurve = res.curvePoints.filter((p) => p.e <= maxAxisE * 1.02 && p.h <= maxAxisH);
  const curvePolyline = visibleCurve
    .map((p) => `${toEhX(p.e).toFixed(1)},${toEhY(p.h).toFixed(1)}`)
    .join(' ');
  const diagMax = Math.min(maxAxisE, maxAxisH);

  // SVG 2: 跳水縦断図
  const jpW = 420;
  const jpH = 250;
  const bedY = 205;
  const topPad = 36;
  const maxProfileY = Math.max(
    res.specificEnergy1 * 1.15,
    (res.sequentDepth ?? inputs.depth1) * 1.4,
    1.5
  );
  const toProfY = (val: number) => bedY - (val / maxProfileY) * (bedY - topPad);

  // SVG ラベル位置（重複・見切れ防止）
  const hcY = toEhY(res.criticalDepth);
  const state1X = toEhX(res.specificEnergy1);
  const state1Y = toEhY(inputs.depth1);
  const state1AnchorEnd = state1X > ehW - 125;
  const state1NearHc = Math.abs(state1Y - hcY) < 16;
  const state1LabelY = state1NearHc
    ? state1Y >= hcY
      ? Math.min(ehH - padB - 8, state1Y + 15)
      : Math.max(padT + 14, state1Y - 12)
    : Math.min(ehH - padB - 6, state1Y + 4);

  const h1ProfY = toProfY(inputs.depth1);
  const h2ProfY = res.sequentDepth !== null ? toProfY(res.sequentDepth) : bedY;
  const h1LabelY = bedY - h1ProfY >= 24 ? bedY - 8 : Math.max(topPad + 14, h1ProfY - 6);
  const h2LabelY = bedY - h2ProfY >= 24 ? bedY - 8 : Math.max(topPad + 14, h2ProfY - 6);

  const regimeBadgeClass =
    res.regime1 === '射流 (Supercritical)'
      ? 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/35'
      : res.regime1 === '限界流 (Critical)'
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
        : 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30';

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="hydraulics"
        subjectName={t('水理学', 'Hydraulics')}
        title={t(
          '比エネルギー曲線・限界水深・跳水（Hydraulic Jump）',
          'Specific Energy Curve, Critical Depth & Hydraulic Jump'
        )}
        description={
          <>
            {t('比エネルギー ', 'Plot specific energy ')}
            <MathFormula math="E = h + \frac{q^2}{2gh^2}" />
            {t(
              ' の曲線上で常流・限界流・射流と交代水深を視覚化し、射流からの跳水（ベランジェ式）による共役水深 ',
              ' to visualize subcritical/critical/supercritical flow and alternate depths, plus Belanger sequent depth '
            )}
            <MathFormula math="h_2" />
            {t(' と減勢損失 ', ' and energy loss ')}
            <MathFormula math="\Delta E" />
            {t(' を確認できます。', ' across a hydraulic jump.')}
          </>
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setInputs(DEFAULT_ENERGY)}
        showPrintButton
        onOpenFeedback={onOpenFeedback}
      />

      {/* プリセット */}
      <div className="app-surface rounded-xl p-3.5 shadow-sm flex flex-wrap items-center gap-2 no-print">
        <span className="text-xs font-semibold app-text-muted mr-1">
          {t('典型プリセット:', 'Presets:')}
        </span>
        {ENERGY_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setInputs(preset.values)}
            title={isEn ? preset.descriptionEn : preset.description}
            className="interactive-btn app-surface-subtle rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            {isEn ? preset.labelEn : preset.label}
          </button>
        ))}
        <span className="ml-auto text-xs font-mono-num app-text-muted">
          {t('演習達成', 'Exercises')}: {solvedCount} / {exercises.length}
        </span>
      </div>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* 左：入力＆サマリー */}
        <section
          aria-label={t('比エネルギー・跳水パラメータ設定', 'Specific energy and hydraulic jump parameters')}
          className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="text-sm font-bold">
              {t('長方形水路の流況条件', 'Rectangular Channel Flow')}
            </h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_ENERGY)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer no-print"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('リセット', 'Reset')}
            </button>
          </div>

          <SliderInput
            label={t('流量', 'Discharge')}
            symbol="Q"
            symbolTex="Q"
            value={inputs.discharge}
            min={1}
            max={30}
            step={0.5}
            unit="m³/s"
            onChange={(v) => setInputs((p) => ({ ...p, discharge: v }))}
          />
          <SliderInput
            label={t('水路幅', 'Channel Width')}
            symbol="B"
            symbolTex="B"
            value={inputs.width}
            min={0.5}
            max={10}
            step={0.5}
            unit="m"
            onChange={(v) => setInputs((p) => ({ ...p, width: v }))}
          />
          <SliderInput
            label={t('上流（対象）水深', 'Upstream Depth')}
            symbol="h₁"
            symbolTex="h_1"
            value={inputs.depth1}
            min={0.15}
            max={2.5}
            step={0.05}
            unit="m"
            onChange={(v) => setInputs((p) => ({ ...p, depth1: v }))}
          />

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs app-text-muted">{t('上流の流況', 'Upstream Regime')}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${regimeBadgeClass}`}>
              <MathText text={`${regimeLabel} ($Fr_1 = ${res.froude1}$)`} />
            </span>
          </div>

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1.5 font-mono-num">
            <div className="flex justify-between gap-2">
              <span className="app-text-muted">
                <MathText text={t('単位幅流量 $q = Q/B$:', 'Unit Discharge $q = Q/B$:')} />
              </span>
              <span className="font-bold">{res.unitDischarge} m²/s</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="app-text-muted">
                <MathText text={t('限界水深 $h_c$ / $E_{\\min}$:', 'Critical $h_c$ / $E_{\\min}$:')} />
              </span>
              <span className="font-bold text-amber-800 dark:text-amber-300">
                {res.criticalDepth} m / {res.minSpecificEnergy} m
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="app-text-muted">
                <MathText text={t('上流流速 $v_1$ / 比エネルギー $E_1$:', 'Velocity $v_1$ / $E_1$:')} />
              </span>
              <span className="font-bold">
                {res.velocity1} m/s / {res.specificEnergy1} m
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="app-text-muted">
                <MathText text={t('交代水深 $h_{\\text{alt}}$（同 $E_1$）:', 'Alternate $h_{\\text{alt}}$ (same $E_1$):')} />
              </span>
              <span className="font-bold text-sky-700 dark:text-sky-300">
                {res.alternateDepth} m
              </span>
            </div>
            <div className="border-t border-[var(--border-subtle)] pt-1.5 space-y-1">
              <div className="flex justify-between gap-2">
                <span className="app-text-muted">{t('跳水分類:', 'Jump Type:')}</span>
                <span className="font-bold text-right">{jumpTypeLabel}</span>
              </div>
              {res.canJump && res.sequentDepth !== null && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="app-text-muted">
                      <MathText text={t('共役水深 $h_2$ ($Fr_2$):', 'Sequent Depth $h_2$ ($Fr_2$):')} />
                    </span>
                    <span className="font-bold text-teal-800 dark:text-teal-300">
                      {res.sequentDepth} m ({res.froude2})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="app-text-muted">
                      <MathText text={t('エネルギー損失 $\\Delta E$:', 'Energy Loss $\\Delta E$:')} />
                    </span>
                    <span className="font-bold text-red-800 dark:text-red-300">
                      {res.energyLoss} m ({res.energyLossRatioPercent}%)
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 右：2枚の同期 SVG 図解 */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SVG 1: 比エネルギー曲線 */}
          <section className="app-surface rounded-xl shadow-sm overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-semibold">
                <MathText text={t('比エネルギー曲線（$E$–$h$ 図）', 'Specific Energy Curve ($E$–$h$)')} />
              </h2>
              <span className="text-xs app-text-muted font-mono-num">
                <MathText text={`$q = ${res.unitDischarge}$ m²/s`} />
              </span>
            </div>
            <div className="p-2.5">
              <svg
                viewBox={`0 0 ${ehW} ${ehH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={mathMarkupToPlain(
                  t(
                    `単位幅流量 ${res.unitDischarge} m²/s の比エネルギー曲線。限界水深 $h_c = ${res.criticalDepth}$ m、最小比エネルギー $E_{\\min} = ${res.minSpecificEnergy}$ m、上流状態（$E_1 = ${res.specificEnergy1}$ m, $h_1 = ${inputs.depth1}$ m）。`,
                    `Specific energy curve for q = ${res.unitDischarge} m²/s. Critical depth h_c = ${res.criticalDepth} m, E_min = ${res.minSpecificEnergy} m, upstream state (E_1 = ${res.specificEnergy1} m, h_1 = ${inputs.depth1} m).`
                  )
                )}
              >
                {/* 軸 */}
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={ehH - padB}
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <line
                  x1={padL}
                  y1={ehH - padB}
                  x2={ehW - padR}
                  y2={ehH - padB}
                  stroke="currentColor"
                  strokeWidth="1.5"
                />

                {/* 45度漸近線 E = h */}
                <line
                  x1={toEhX(0)}
                  y1={toEhY(0)}
                  x2={toEhX(diagMax)}
                  y2={toEhY(diagMax)}
                  stroke="currentColor"
                  strokeOpacity="0.35"
                  strokeDasharray="4 4"
                />
                <text
                  x={Math.max(padL + 36, toEhX(diagMax) - 6)}
                  y={toEhY(diagMax) + 14}
                  textAnchor="end"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3}
                  className="text-[11px] fill-[var(--text-muted)]"
                >
                  E = h
                </text>

                {/* 限界水深水平線 h = hc */}
                <line
                  x1={padL}
                  y1={hcY}
                  x2={ehW - padR}
                  y2={hcY}
                  stroke="var(--diagram-amber)"
                  strokeWidth="1.3"
                  strokeDasharray="5 3"
                />
                <SvgMathText
                  x={ehW - padR - 4}
                  y={hcY - 5}
                  textAnchor="end"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-semibold fill-[var(--diagram-amber)] font-mono-num"
                  text={t(
                    `常流 (Fr < 1) ↑ / h_c = ${res.criticalDepth} m / 射流 ↓`,
                    `Subcritical ↑ / h_c = ${res.criticalDepth} m / Super ↓`
                  )}
                />

                {/* E(h) 曲線 */}
                <polyline
                  points={curvePolyline}
                  fill="none"
                  stroke="var(--diagram-blue)"
                  strokeWidth="2.8"
                />

                {/* 限界点 (E_min, h_c) */}
                <circle
                  cx={toEhX(res.minSpecificEnergy)}
                  cy={toEhY(res.criticalDepth)}
                  r="4.5"
                  fill="var(--diagram-amber)"
                />

                {/* 同一比エネルギーの交代水深縦線 */}
                <line
                  x1={toEhX(res.specificEnergy1)}
                  y1={toEhY(inputs.depth1)}
                  x2={toEhX(res.specificEnergy1)}
                  y2={toEhY(res.alternateDepth)}
                  stroke="var(--diagram-sky)"
                  strokeWidth="1.3"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={toEhX(res.specificEnergy1)}
                  cy={toEhY(res.alternateDepth)}
                  r="4"
                  fill="var(--diagram-sky)"
                />

                {/* 跳水遷移 (E1, h1) -> (E2, h2) */}
                {res.canJump && res.sequentDepth !== null && res.specificEnergy2 !== null && (() => {
                  const jumpX = toEhX(res.specificEnergy2);
                  const jumpY = toEhY(res.sequentDepth);
                  const jumpAnchorEnd = jumpX > ehW - 130;
                  return (
                    <g>
                      <line
                        x1={state1X}
                        y1={state1Y}
                        x2={jumpX}
                        y2={jumpY}
                        stroke="var(--diagram-teal)"
                        strokeWidth="2.2"
                        strokeDasharray="4 2"
                      />
                      <circle
                        cx={jumpX}
                        cy={jumpY}
                        r="5"
                        fill="var(--diagram-teal)"
                      />
                      <SvgMathText
                        x={jumpAnchorEnd ? jumpX - 8 : jumpX + 8}
                        y={Math.max(padT + 14, jumpY - 7)}
                        textAnchor={jumpAnchorEnd ? 'end' : 'start'}
                        paintOrder="stroke"
                        stroke="var(--diagram-halo)"
                        strokeWidth={3.5}
                        className="text-[11px] font-bold fill-[var(--diagram-teal)] font-mono-num"
                        text={t(
                          `跳水後 (h_2 = ${res.sequentDepth})`,
                          `Post-jump (h_2 = ${res.sequentDepth})`
                        )}
                      />
                    </g>
                  );
                })()}

                {/* 現在点 (E1, h1) */}
                <circle
                  cx={state1X}
                  cy={state1Y}
                  r="5.5"
                  fill="var(--diagram-red)"
                  stroke="var(--diagram-halo)"
                  strokeWidth="1.5"
                />
                <SvgMathText
                  x={state1AnchorEnd ? Math.min(ehW - padR - 4, state1X - 9) : Math.min(ehW - padR - 4, state1X + 9)}
                  y={state1LabelY}
                  textAnchor={state1AnchorEnd ? 'end' : 'start'}
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
                  text={t(
                    `状態1 (h_1 = ${inputs.depth1})`,
                    `State 1 (h_1 = ${inputs.depth1})`
                  )}
                />

                {/* 軸タイトル */}
                <text
                  x={padL + plotW / 2}
                  y={ehH - 10}
                  textAnchor="middle"
                  className="text-xs font-semibold fill-current"
                >
                  {t('比エネルギー E (m)', 'Specific Energy E (m)')}
                </text>
                <text
                  x={16}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 16 ${padT + plotH / 2})`}
                  className="text-xs font-semibold fill-current"
                >
                  {t('水深 h (m)', 'Flow Depth h (m)')}
                </text>
              </svg>
            </div>
          </section>

          {/* SVG 2: 跳水縦断プロファイル */}
          <section className="app-surface rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-semibold">
                {t('縦断プロファイル・エネルギー線 (EGL)', 'Longitudinal Profile & EGL')}
              </h2>
              <span className="text-xs app-text-muted font-mono-num">
                <MathText text={res.canJump ? `$\\Delta E = ${res.energyLoss}$ m` : t('跳水なし', 'No Jump')} />
              </span>
            </div>
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <svg
                viewBox={`0 0 ${jpW} ${jpH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={
                  res.canJump && res.sequentDepth !== null
                    ? t(
                        `上流射流水深${inputs.depth1}mから共役水深${res.sequentDepth}mへ跳水し、比エネルギー損失${res.energyLoss}mが発生する縦断図`,
                        `Hydraulic jump longitudinal profile from upstream supercritical depth ${inputs.depth1} m to sequent depth ${res.sequentDepth} m with energy loss ${res.energyLoss} m`
                      )
                    : t(
                        `水深${inputs.depth1}mの常流・限界流の縦断図（跳水は発生しない）`,
                        `Longitudinal profile at depth ${inputs.depth1} m (subcritical/critical flow, no jump)`
                      )
                }
              >
                {/* 水路底面 */}
                <rect x="20" y={bedY} width={jpW - 40} height="16" fill="currentColor" fillOpacity="0.12" />
                <line x1="20" y1={bedY} x2={jpW - 20} y2={bedY} stroke="currentColor" strokeWidth="2.5" />

                {res.canJump && res.sequentDepth !== null && res.specificEnergy2 !== null ? (
                  <>
                    {/* 水塊ポリゴン（上流 h1 → 跳水ローラー → 下流 h2） */}
                    <path
                      d={`M 24 ${bedY} L 24 ${toProfY(inputs.depth1)} L 155 ${toProfY(inputs.depth1)} C 185 ${toProfY(inputs.depth1)}, 205 ${toProfY(res.sequentDepth) - 6}, 235 ${toProfY(res.sequentDepth)} L ${jpW - 24} ${toProfY(res.sequentDepth)} L ${jpW - 24} ${bedY} Z`}
                      fill="var(--diagram-blue-fill)"
                      stroke="var(--diagram-blue)"
                      strokeWidth="2.2"
                    />
                    {/* 跳水渦ロールの表現 */}
                    <path
                      d={`M 168 ${toProfY((inputs.depth1 + res.sequentDepth) * 0.48)} Q 192 ${toProfY(res.sequentDepth) - 10} 218 ${toProfY(res.sequentDepth) + 4}`}
                      fill="none"
                      stroke="var(--diagram-teal)"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />

                    {/* EGL (エネルギー線 E1 -> E2) */}
                    <polyline
                      points={`24,${toProfY(res.specificEnergy1)} 165,${toProfY(res.specificEnergy1)} 230,${toProfY(res.specificEnergy2)} ${jpW - 24},${toProfY(res.specificEnergy2)}`}
                      fill="none"
                      stroke="var(--diagram-red)"
                      strokeWidth="2"
                      strokeDasharray="6 3"
                    />
                    <SvgMathText
                      x="30"
                      y={Math.max(16, toProfY(res.specificEnergy1) - 6)}
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
                      text={`E_1 = ${res.specificEnergy1} m`}
                    />
                    <SvgMathText
                      x={jpW - 28}
                      y={Math.max(16, toProfY(res.specificEnergy2) - 6)}
                      textAnchor="end"
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
                      text={`E_2 = ${res.specificEnergy2} m (ΔE = ${res.energyLoss} m)`}
                    />

                    {/* 水深ラベル */}
                    <SvgMathText
                      x="88"
                      y={h1LabelY}
                      textAnchor="middle"
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-xs font-bold fill-[var(--diagram-blue)] font-mono-num"
                      text={t(
                        `h_1 = ${inputs.depth1} m (射流)`,
                        `h_1 = ${inputs.depth1} m (Super)`
                      )}
                    />
                    <SvgMathText
                      x="315"
                      y={h2LabelY}
                      textAnchor="middle"
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-xs font-bold fill-[var(--diagram-teal)] font-mono-num"
                      text={t(
                        `h_2 = ${res.sequentDepth} m (常流)`,
                        `h_2 = ${res.sequentDepth} m (Sub)`
                      )}
                    />
                  </>
                ) : (
                  <>
                    <rect
                      x="24"
                      y={toProfY(inputs.depth1)}
                      width={jpW - 48}
                      height={bedY - toProfY(inputs.depth1)}
                      fill="var(--diagram-blue-fill)"
                      stroke="var(--diagram-blue)"
                      strokeWidth="2.2"
                    />
                    <line
                      x1="24"
                      y1={toProfY(res.specificEnergy1)}
                      x2={jpW - 24}
                      y2={toProfY(res.specificEnergy1)}
                      stroke="var(--diagram-red)"
                      strokeWidth="2"
                      strokeDasharray="6 3"
                    />
                    <SvgMathText
                      x={jpW / 2}
                      y={Math.max(16, toProfY(res.specificEnergy1) - 6)}
                      textAnchor="middle"
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-xs font-bold fill-[var(--diagram-red)] font-mono-num"
                      text={`EGL: E_1 = ${res.specificEnergy1} m`}
                    />
                    <SvgMathText
                      x={jpW / 2}
                      y={h1LabelY}
                      textAnchor="middle"
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth={3.5}
                      className="text-[11px] font-bold fill-[var(--diagram-blue)]"
                      text={t(
                        `h_1 = ${inputs.depth1} m（${res.regime1}：跳水は射流 Fr_1 > 1 のみ発生）`,
                        `h_1 = ${inputs.depth1} m (${regimeLabel}: jump requires Fr_1 > 1)`
                      )}
                    />
                  </>
                )}
              </svg>

              <details className="mt-2 app-surface-subtle rounded-lg px-3 py-2 text-xs">
                <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold select-none">
                  <span>
                    {t(
                      '水理計算値一覧（支援技術・検算用）',
                      'Hydraulic Summary (Screen Reader & Verification)'
                    )}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </summary>
                <div className="mt-2 font-mono-num space-y-1">
                  <div>
                    <MathText
                      text={`$q = ${res.unitDischarge}$ m²/s, $h_c = ${res.criticalDepth}$ m, $E_{\\min} = ${res.minSpecificEnergy}$ m`}
                    />
                  </div>
                  <div>
                    <MathText
                      text={`$h_1 = ${inputs.depth1}$ m, $v_1 = ${res.velocity1}$ m/s, $Fr_1 = ${res.froude1}$, $E_1 = ${res.specificEnergy1}$ m, $h_{\\text{alt}} = ${res.alternateDepth}$ m`}
                    />
                  </div>
                  {res.canJump && res.sequentDepth !== null && (
                    <div>
                      <MathText
                        text={`$h_2 = ${res.sequentDepth}$ m, $v_2 = ${res.velocity2}$ m/s, $Fr_2 = ${res.froude2}$, $\\Delta E = ${res.energyLoss}$ m (${res.energyLossRatioPercent}%)`}
                      />
                    </div>
                  )}
                </div>
              </details>
            </div>
          </section>
        </div>
      </div>

      {/* 途中式・検算パネル */}
      <section className="app-surface rounded-xl shadow-sm overflow-hidden">
        <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            {t(
              '途中式・検算パネル（比エネルギーと運動量保存）',
              'Step-by-Step Verification (Specific Energy & Momentum)'
            )}
          </h2>
          <span className="text-xs app-text-muted">
            <MathText text="$g = 9.80665$ m/s²" />
          </span>
        </div>
        <div className="@container p-4 grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm">
          <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('1. 限界水深と最小比エネルギー', '1. Critical Depth & Minimum Specific Energy')}
            </h3>
            <MathFormula
              wrap
              math={`q = \\frac{${inputs.discharge}}{${inputs.width}} = ${res.unitDischarge}\\text{ m}^2/\\text{s}`}
            />
            <MathFormula
              wrap
              math={`h_c = \\left(\\frac{q^2}{g}\\right)^{1/3} = ${res.criticalDepth}\\text{ m}`}
            />
            <MathFormula
              wrap
              math={`E_{\\min} = \\frac{3}{2}h_c = ${res.minSpecificEnergy}\\text{ m}`}
            />
          </div>
          <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('2. 上流比エネルギーと交代水深', '2. Upstream Energy & Alternate Depth')}
            </h3>
            <MathFormula
              wrap
              math={`\\begin{aligned} E_1 &= h_1 + \\frac{v_1^2}{2g} \\\\ &= ${inputs.depth1} + \\frac{${res.velocity1}^2}{2g} = ${res.specificEnergy1}\\text{ m} \\end{aligned}`}
            />
            <MathFormula
              wrap
              math={`Fr_1 = \\frac{v_1}{\\sqrt{g h_1}} = ${res.froude1}`}
            />
            <MathFormula
              wrap
              math={`h_{\\text{alt}} = ${res.alternateDepth}\\text{ m}`}
            />
          </div>
          <div className="@2xl:col-span-2 app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('3. ベランジェの跳水方程式と減勢損失', '3. Belanger Jump Equation & Energy Loss')}
            </h3>
            {res.canJump && res.sequentDepth !== null ? (
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-2 items-center">
                <MathFormula
                  wrap
                  math={`h_2 = \\frac{h_1}{2}\\left(\\sqrt{1 + 8 Fr_1^2} - 1\\right) = ${res.sequentDepth}\\text{ m}`}
                />
                <MathFormula
                  wrap
                  math={`\\Delta E = \\frac{(h_2 - h_1)^3}{4 h_1 h_2} = ${res.energyLoss}\\text{ m}\\ (${res.energyLossRatioPercent}\\%)`}
                />
              </div>
            ) : (
              <p className="text-xs app-text-muted leading-relaxed">
                {t('現在は ', 'Currently ')}
                <MathFormula math={`Fr_1 = ${res.froude1} \\le 1`} />
                {t(
                  '（常流または限界流）のため跳水は発生しません。水深 ',
                  ' (subcritical/critical), so no jump occurs. Lower depth '
                )}
                <MathFormula math="h_1" />
                {t(' を限界水深 ', ' below critical depth ')}
                <MathFormula math={`h_c = ${res.criticalDepth}\\text{ m}`} />
                {t(
                  ' 未満へ下げると射流から常流への跳水が現れます。',
                  ' to trigger a hydraulic jump.'
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      <ChapterExercisePanel
        chapterTitle={t('比エネルギー曲線・限界水深・跳水', 'Specific Energy Curve & Hydraulic Jump')}
        heading={t(
          '比エネルギー・跳水のオリジナル演習（自動採点・シミュレーター検算対応）',
          'Specific Energy & Hydraulic Jump Practice Problems (Auto-Graded)'
        )}
        progressLabel={t('この単元の演習達成', 'Exercises')}
        exercises={exercises}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
    </div>
  );
};

export default SpecificEnergyModule;
