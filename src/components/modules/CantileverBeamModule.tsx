import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import {
  calculateCantileverBeam,
  type CantileverInputs,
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
import { useI18n, type TranslateFn } from '../../utils/i18n';

const DEFAULT_CANTILEVER: CantileverInputs = {
  span: 4,
  pointLoad: 20,
  loadPos: 4,
  udl: 0,
  endMoment: 0,
  elasticModulusGPa: 25,
  sectionWidth: 0.3,
  sectionHeight: 0.5,
};

interface CantileverPreset {
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  values: CantileverInputs;
}

const CANTILEVER_PRESETS: CantileverPreset[] = [
  {
    label: '自由端集中荷重（基本）',
    labelEn: 'Tip Point Load (Basic)',
    description: 'L=4m, P=20kN (先端), RC断面 300×500mm',
    descriptionEn: 'L=4m, P=20kN (tip), RC section 300×500mm',
    values: {
      span: 4,
      pointLoad: 20,
      loadPos: 4,
      udl: 0,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
  {
    label: '全スパン等分布荷重',
    labelEn: 'Full-Span UDL',
    description: 'L=4m, w=10kN/m, 固定端モーメント -wL²/2, たわみ wL⁴/(8EI)',
    descriptionEn: 'L=4m, w=10kN/m, fixed-end moment -wL²/2, deflection wL⁴/(8EI)',
    values: {
      span: 4,
      pointLoad: 0,
      loadPos: 2,
      udl: 10,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
  {
    label: '複合載荷（中間P＋等分布＋M0）',
    labelEn: 'Combined (Mid P + UDL + M0)',
    description: 'L=5m, P=15kN (a=3m), w=6kN/m, M0=10kN·m',
    descriptionEn: 'L=5m, P=15kN (a=3m), w=6kN/m, M0=10kN·m',
    values: {
      span: 5,
      pointLoad: 15,
      loadPos: 3,
      udl: 6,
      endMoment: 10,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
];

function buildCantileverExercises(
  applyPreset: (next: CantileverInputs) => void,
  t: TranslateFn
): ContinuumExercise[] {
  return [
    {
      id: 'cantilever-q1',
      title: t(
        '問1：自由端集中荷重による固定端曲げモーメント $|M_A|$',
        'Q1: Fixed-End Moment $|M_A|$ Under Tip Point Load'
      ),
      category: t('固定端反力', 'Fixed-End Reactions'),
      statement: t(
        'スパン $L = 4$ m の片持ち梁の自由端（$a = 4$ m）に集中荷重 $P = 20$ kN が作用する（$w = 0, M_0 = 0$）。固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A cantilever beam of span $L = 4$ m carries a point load $P = 20$ kN at the free end ($a = 4$ m; $w = 0, M_0 = 0$). Compute the magnitude $|M_A|$ (kN·m) of the fixed-end bending moment at support A.'
      ),
      mathContext: '|M_A| = P L',
      kind: 'numeric',
      unit: 'kN·m',
      inputHint: t('例: 65', 'e.g. 65'),
      expectedValue: 80,
      tolerance: 0.2,
      answerSummary: t(
        '$|M_A| = 20 \\times 4 = 80$ kN·m（下側引張正では $M_A = -80$ kN·m）',
        '$|M_A| = 20 \\times 4 = 80$ kN·m ($M_A = -80$ kN·m under tension-side positive BMD)'
      ),
      hint: t(
        '固定端回りのモーメントのつり合いより、腕の長さ $a = L = 4$ m を掛けます。',
        'From moment equilibrium about the fixed support, multiply $P$ by lever arm $a = L = 4$ m.'
      ),
      steps: [
        {
          label: t('1. 固定端反力とモーメントのつり合い', '1. Fixed-end equilibrium equations'),
          math: 'R_A = P = 20\\text{ kN},\\quad M_A = -P\\cdot a = -20 \\times 4 = -80\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('2. 大きさの読み取り', '2. Magnitude'),
          math: '|M_A| = 80\\text{ kN}\\cdot\\text{m}',
        },
      ],
      onApplyPreset: () => applyPreset(CANTILEVER_PRESETS[0].values),
    },
    {
      id: 'cantilever-q2',
      title: t(
        '問2：等分布荷重を受ける片持ち梁の自由端たわみ $\\delta_{\\max}$',
        'Q2: Tip Deflection $\\delta_{\\max}$ Under Uniformly Distributed Load'
      ),
      category: t('弾性曲線・たわみ', 'Elastic Deflection'),
      statement: t(
        'スパン $L = 4$ m、RC矩形断面 $b = 0.30$ m, $h = 0.50$ m, $E = 25$ GPa（$EI = 78,125$ kN·m²）の片持ち梁に、等分布荷重 $w = 10$ kN/m のみが作用する。自由端たわみ $\\delta_{\\max}$ (mm) を求めよ。',
        'A cantilever beam ($L = 4$ m, RC rectangular section $b = 0.30$ m, $h = 0.50$ m, $E = 25$ GPa, $EI = 78,125$ kN·m²) carries a UDL $w = 10$ kN/m only. Compute the free-end deflection $\\delta_{\\max}$ (mm).'
      ),
      mathContext: '\\delta_{\\max} = \\frac{w L^4}{8 E I}',
      kind: 'numeric',
      unit: 'mm',
      inputHint: t('例: 2.5', 'e.g. 2.5'),
      expectedValue: 4.1,
      tolerance: 0.1,
      answerSummary: '$\\delta_{\\max} = 10 \\times 4^4 / (8 \\times 78125) = 0.004096$ m $\\approx 4.10$ mm',
      hint: t(
        '$I = bh^3/12 = 0.003125$ m⁴、$1\\text{ GPa} = 10^6$ kN/m² より $EI = 78,125$ kN·m²。m を mm に換算（$\\times 1000$）します。',
        '$I = bh^3/12 = 0.003125$ m⁴ and $1\\text{ GPa} = 10^6$ kN/m², giving $EI = 78,125$ kN·m². Multiply meters by $1000$ for mm.'
      ),
      steps: [
        {
          label: t('1. 断面二次モーメントと曲げ剛性', '1. Second moment of area and flexural rigidity'),
          math: 'I = \\frac{0.30 \\times 0.50^3}{12} = 0.003125\\text{ m}^4,\\quad EI = 25\\times 10^6 \\times 0.003125 = 78125\\text{ kN}\\cdot\\text{m}^2',
        },
        {
          label: t('2. 自由端たわみ（$wL^4 / (8EI)$）', '2. Tip deflection ($wL^4 / (8EI)$)'),
          math: '\\delta_{\\max} = \\frac{10 \\times 4^4}{8 \\times 78125} = 0.004096\\text{ m} \\approx 4.10\\text{ mm}',
        },
      ],
      onApplyPreset: () => applyPreset(CANTILEVER_PRESETS[1].values),
    },
    {
      id: 'cantilever-q3',
      title: t(
        '問3：中間集中荷重＋先端モーメントの固定端モーメント $|M_A|$',
        'Q3: Fixed-End Moment $|M_A|$ Under Mid Point Load + Tip Couple'
      ),
      category: t('重ね合わせ', 'Superposition'),
      statement: t(
        'スパン $L = 4$ m の片持ち梁において、$x = 2$ m に集中荷重 $P = 30$ kN、自由端 $x = 4$ m に時計回りモーメント $M_0 = 15$ kN·m が作用する（$w = 0$）。固定端曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A cantilever beam ($L = 4$ m) carries a point load $P = 30$ kN at $x = 2$ m and a clockwise end moment $M_0 = 15$ kN·m at $x = 4$ m ($w = 0$). Compute the fixed-end bending moment magnitude $|M_A|$ (kN·m).'
      ),
      mathContext: '|M_A| = P a + M_0',
      kind: 'numeric',
      unit: 'kN·m',
      inputHint: t('例: 55', 'e.g. 55'),
      expectedValue: 75,
      tolerance: 0.2,
      answerSummary: '$|M_A| = 30 \\times 2 + 15 = 75$ kN·m',
      hint: t(
        '集中モーメント $M_0$ は作用位置によらず梁全体（$0 \\le x \\le L$）に一定の曲げモーメント $-M_0$ を加えます。',
        'The tip couple $M_0$ adds a constant negative (hogging) bending moment $-M_0$ along the entire beam ($0 \\le x \\le L$).'
      ),
      steps: [
        {
          label: t('1. 集中荷重による寄与', '1. Contribution from point load $P$'),
          math: 'M_{A,P} = -P a = -30 \\times 2 = -60\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('2. 先端モーメントとの重ね合わせ', '2. Superposition with tip moment $M_0$'),
          math: 'M_A = -60 - 15 = -75\\text{ kN}\\cdot\\text{m} \\implies |M_A| = 75\\text{ kN}\\cdot\\text{m}',
        },
      ],
      onApplyPreset: () =>
        applyPreset({
          span: 4,
          pointLoad: 30,
          loadPos: 2,
          udl: 0,
          endMoment: 15,
          elasticModulusGPa: 25,
          sectionWidth: 0.3,
          sectionHeight: 0.5,
        }),
    },
  ];
}

function clampNum(raw: string | null, fallback: number, min: number, max: number): number {
  if (raw === null) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseInitialCantilever(): CantileverInputs {
  if (typeof window === 'undefined') return DEFAULT_CANTILEVER;
  const span = clampNum(getSearchParamFromLocation('L'), DEFAULT_CANTILEVER.span, 1, 8);
  const loadPos = clampNum(getSearchParamFromLocation('a'), Math.min(span, DEFAULT_CANTILEVER.loadPos), 0.5, span);
  return {
    span,
    pointLoad: clampNum(getSearchParamFromLocation('P'), DEFAULT_CANTILEVER.pointLoad, 0, 80),
    loadPos,
    udl: clampNum(getSearchParamFromLocation('w'), DEFAULT_CANTILEVER.udl, 0, 30),
    endMoment: clampNum(getSearchParamFromLocation('M0'), DEFAULT_CANTILEVER.endMoment, 0, 60),
    elasticModulusGPa: clampNum(getSearchParamFromLocation('E'), DEFAULT_CANTILEVER.elasticModulusGPa, 5, 210),
    sectionWidth: clampNum(getSearchParamFromLocation('b'), DEFAULT_CANTILEVER.sectionWidth, 0.1, 0.8),
    sectionHeight: clampNum(getSearchParamFromLocation('h'), DEFAULT_CANTILEVER.sectionHeight, 0.15, 1.0),
  };
}

export const CantileverBeamModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitPath = buildRoutePath('cantilever-beam', 'all', '', locale);
  const [inputs, setInputs] = useState<CantileverInputs>(() => parseInitialCantilever());

  useEffect(() => {
    try {
      if (normalizePathname(window.location.pathname) !== unitPath) return;
      const isDefault =
        inputs.span === DEFAULT_CANTILEVER.span &&
        inputs.pointLoad === DEFAULT_CANTILEVER.pointLoad &&
        inputs.loadPos === DEFAULT_CANTILEVER.loadPos &&
        inputs.udl === DEFAULT_CANTILEVER.udl &&
        inputs.endMoment === DEFAULT_CANTILEVER.endMoment &&
        inputs.elasticModulusGPa === DEFAULT_CANTILEVER.elasticModulusGPa &&
        inputs.sectionWidth === DEFAULT_CANTILEVER.sectionWidth &&
        inputs.sectionHeight === DEFAULT_CANTILEVER.sectionHeight;
      if (isDefault) {
        if (window.location.pathname + window.location.search !== unitPath) {
          window.history.replaceState(null, '', unitPath);
        }
        return;
      }
      const params = new URLSearchParams();
      params.set('L', String(inputs.span));
      params.set('P', String(inputs.pointLoad));
      params.set('a', String(inputs.loadPos));
      params.set('w', String(inputs.udl));
      params.set('M0', String(inputs.endMoment));
      params.set('E', String(inputs.elasticModulusGPa));
      params.set('b', String(inputs.sectionWidth));
      params.set('h', String(inputs.sectionHeight));
      const nextUrl = `${unitPath}?${params.toString()}`;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // ignore history errors
    }
  }, [inputs, unitPath]);

  const res = useMemo(() => calculateCantileverBeam(inputs), [inputs]);
  const exercises = useMemo(
    () =>
      buildCantileverExercises(
        (next) => {
          setInputs(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        t
      ),
    [t]
  );
  const solvedCount = exercises.filter((ex) => completedExerciseIds.includes(ex.id)).length;

  // SVG 座標変換
  const svgW = 640;
  const svgH = 456;
  const leftX = 78;
  const rightX = 590;
  const plotW = rightX - leftX;
  const toX = (x: number) => leftX + (x / inputs.span) * plotW;

  const modelY = 72;
  const sfdZeroY = 180;
  const sfdHalfH = 42;
  const bmdZeroY = 286;
  const bmdHalfH = 46;
  const deflZeroY = 364;
  const deflMaxH = 46;

  const vScale = sfdHalfH / Math.max(res.maxShear, 1);
  const mScale = bmdHalfH / Math.max(res.maxAbsMoment, 1);
  const dScale = deflMaxH / Math.max(res.tipDeflectionMm, 0.5);

  const sfdPoints = res.samples
    .map((s) => `${toX(s.x).toFixed(1)},${(sfdZeroY - s.v * vScale).toFixed(1)}`)
    .join(' ');
  const sfdArea = `${leftX},${sfdZeroY} ${sfdPoints} ${rightX},${sfdZeroY}`;

  // 土木構造力学の慣例：下側引張正（M>0を下、M<0の片持ち梁ホギングを上へ描画）
  const bmdPoints = res.samples
    .map((s) => `${toX(s.x).toFixed(1)},${(bmdZeroY + s.m * mScale).toFixed(1)}`)
    .join(' ');
  const bmdArea = `${leftX},${bmdZeroY} ${bmdPoints} ${rightX},${bmdZeroY}`;

  const deflPoints = res.samples
    .map((s) => `${toX(s.x).toFixed(1)},${(deflZeroY + s.deflectionMm * dScale).toFixed(1)}`)
    .join(' ');

  const udlArrowCount = Math.max(5, Math.min(11, Math.round(inputs.span * 2)));
  const udlXs = Array.from(
    { length: udlArrowCount },
    (_, i) => leftX + (plotW * i) / (udlArrowCount - 1)
  );

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="structural"
        subjectName={t('構造力学', 'Structural Mechanics')}
        title={t('片持ち梁の SFD・BMD とたわみ解析', 'Cantilever Beam: SFD, BMD & Deflection')}
        description={
          <>
            {t('固定端反力 ', 'Inspect fixed-end reactions ')}
            <MathFormula math="R_A, M_A" />
            {t(
              '、せん断力図 (SFD)・曲げモーメント図 (BMD) に加え、弾性曲線方程式 ',
              ', SFD and tension-side BMD, plus elastic deflection via '
            )}
            <MathFormula math="EI\,y'' = -M(x)" />
            {t(' によるたわみ曲線と断面二次モーメント ', ' and second moment of area ')}
            <MathFormula math="I = bh^3/12" />
            {t(' の影響をリアルタイムに確認できます。', ' in real time.')}
          </>
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setInputs(DEFAULT_CANTILEVER)}
        showPrintButton
        onOpenFeedback={onOpenFeedback}
      />

      {/* プリセット */}
      <div className="app-surface rounded-xl p-3.5 shadow-sm flex flex-wrap items-center gap-2 no-print">
        <span className="text-xs font-semibold app-text-muted mr-1">
          {t('典型プリセット:', 'Presets:')}
        </span>
        {CANTILEVER_PRESETS.map((preset) => (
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
        {/* 左：荷重＆断面入力 */}
        <section
          aria-label={t('片持ち梁の荷重・断面条件設定', 'Cantilever beam load and section parameters')}
          className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="text-sm font-bold">
              {t('荷重・断面・材料条件', 'Loads, Section & Material')}
            </h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_CANTILEVER)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer no-print"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('リセット', 'Reset')}
            </button>
          </div>

          <SliderInput
            label={t('スパン長', 'Span Length')}
            symbol="L"
            symbolTex="L"
            value={inputs.span}
            min={1}
            max={8}
            step={0.5}
            unit="m"
            onChange={(v) =>
              setInputs((p) => ({ ...p, span: v, loadPos: Math.min(p.loadPos, v) }))
            }
          />
          <SliderInput
            label={t('集中荷重', 'Point Load')}
            symbol="P"
            symbolTex="P"
            value={inputs.pointLoad}
            min={0}
            max={80}
            step={5}
            unit="kN"
            onChange={(v) => setInputs((p) => ({ ...p, pointLoad: v }))}
          />
          <SliderInput
            label={t('集中荷重の作用位置', 'Point Load Position')}
            symbol="a"
            symbolTex="a"
            value={inputs.loadPos}
            min={0.5}
            max={inputs.span}
            step={0.5}
            unit="m"
            onChange={(v) => setInputs((p) => ({ ...p, loadPos: v }))}
          />
          <SliderInput
            label={t('等分布荷重', 'Uniformly Distributed Load')}
            symbol="w"
            symbolTex="w"
            value={inputs.udl}
            min={0}
            max={30}
            step={1}
            unit="kN/m"
            onChange={(v) => setInputs((p) => ({ ...p, udl: v }))}
          />
          <SliderInput
            label={t('自由端モーメント（時計回り）', 'Tip Moment (Clockwise)')}
            symbol="M₀"
            symbolTex="M_0"
            value={inputs.endMoment}
            min={0}
            max={60}
            step={5}
            unit="kN·m"
            onChange={(v) => setInputs((p) => ({ ...p, endMoment: v }))}
          />

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">
                <MathText
                  text={t(
                    '曲げ剛性 $EI$（矩形断面）',
                    'Flexural Rigidity $EI$ (Rectangular)'
                  )}
                />
              </span>
              <div className="flex gap-1 no-print">
                {[
                  { label: 'RC 25GPa', labelEn: 'RC 25GPa', e: 25 },
                  { label: '鋼 200GPa', labelEn: 'Steel 200GPa', e: 200 },
                  { label: '木 10GPa', labelEn: 'Timber 10GPa', e: 10 },
                ].map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => setInputs((p) => ({ ...p, elasticModulusGPa: m.e }))}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium border cursor-pointer ${
                      inputs.elasticModulusGPa === m.e
                        ? 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/35'
                        : 'app-surface-subtle'
                    }`}
                  >
                    {isEn ? m.labelEn : m.label}
                  </button>
                ))}
              </div>
            </div>
            <SliderInput
              label={t('ヤング率', "Young's Modulus")}
              symbol="E"
              symbolTex="E"
              value={inputs.elasticModulusGPa}
              min={5}
              max={210}
              step={5}
              unit="GPa"
              onChange={(v) => setInputs((p) => ({ ...p, elasticModulusGPa: v }))}
            />
            <SliderInput
              label={t('断面幅', 'Section Width')}
              symbol="b"
              symbolTex="b"
              value={inputs.sectionWidth}
              min={0.1}
              max={0.8}
              step={0.05}
              unit="m"
              onChange={(v) => setInputs((p) => ({ ...p, sectionWidth: v }))}
            />
            <SliderInput
              label={t('断面高さ', 'Section Depth')}
              symbol="h"
              symbolTex="h"
              value={inputs.sectionHeight}
              min={0.15}
              max={1.0}
              step={0.05}
              unit="m"
              onChange={(v) => setInputs((p) => ({ ...p, sectionHeight: v }))}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1.5 font-mono-num">
            <div className="flex justify-between">
              <span className="app-text-muted">
                <MathText text={t('固定端反力 $R_A$:', 'Fixed Reaction $R_A$:')} />
              </span>
              <span className="font-bold text-blue-700 dark:text-blue-300">
                {res.reactionForce} kN
              </span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted">
                <MathText text={t('固定端モーメント $M_A$:', 'Fixed Moment $M_A$:')} />
              </span>
              <span className="font-bold text-teal-800 dark:text-teal-300">
                {res.reactionMoment} kN·m
              </span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted">
                <MathText text={t('断面二次モーメント $I$:', '2nd Moment $I$:')} />
              </span>
              <span className="font-bold">{res.momentOfInertia.toFixed(6)} m⁴</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted">
                <MathText text={t('曲げ剛性 $EI$:', 'Rigidity $EI$:')} />
              </span>
              <span className="font-bold">{res.flexuralRigidity.toLocaleString()} kN·m²</span>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-1.5">
              <span className="app-text-muted">
                <MathText text={t('自由端たわみ $\\delta_{\\max}$:', 'Tip Deflection $\\delta_{\\max}$:')} />
              </span>
              <span className="font-bold text-violet-700 dark:text-violet-300">
                {res.tipDeflectionMm} mm
                {res.deflectionRatio ? <MathText text={` ($L/${res.deflectionRatio}$)`} /> : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted">
                <MathText text={t('自由端たわみ角 $\\theta_{\\max}$:', 'Tip Slope $\\theta_{\\max}$:')} />
              </span>
              <span className="font-bold">{res.tipSlopeMrad} mrad</span>
            </div>
          </div>
        </section>

        {/* 右：構造図・SFD・BMD・たわみ曲線 SVG */}
        <section
          aria-label={t('片持ち梁 SFD・BMD・たわみ曲線図', 'Cantilever beam SFD, BMD, and deflection diagram')}
          className="lg:col-span-8 app-surface rounded-xl shadow-sm overflow-hidden"
        >
          <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              {t(
                '構造モデル・SFD・BMD（下側引張正）・弾性たわみ曲線',
                'Structural Model, SFD, BMD (Tension Side Positive) & Deflection'
              )}
            </h2>
            <span className="text-xs app-text-muted font-mono-num">
              <MathText text={`$M_A = ${res.reactionMoment}$ kN·m / $\\delta_{\\max} = ${res.tipDeflectionMm}$ mm`} />
            </span>
          </div>
          <div className="p-3">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `スパン${inputs.span}mの片持ち梁の構造モデル、SFD（最大${res.maxShear}kN）、BMD（固定端${res.reactionMoment}kN·m）、および自由端たわみ${res.tipDeflectionMm}mmの弾性曲線`,
                `Cantilever beam (${inputs.span} m span) model, SFD (max ${res.maxShear} kN), BMD (fixed end ${res.reactionMoment} kN·m), and elastic curve (tip deflection ${res.tipDeflectionMm} mm)`
              )}
            >
              <defs>
                <marker
                  id="canti-arrow-red"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-red)" />
                </marker>
                <marker
                  id="canti-arrow-amber"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-amber)" />
                </marker>
                <marker
                  id="canti-arrow-blue"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-blue)" />
                </marker>
                <marker
                  id="canti-arrow-violet"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-violet)" />
                </marker>
              </defs>

              {/* 固定壁ハッチング */}
              <rect
                x={leftX - 18}
                y={modelY - 26}
                width="18"
                height="52"
                fill="currentColor"
                fillOpacity="0.1"
              />
              <line
                x1={leftX}
                y1={modelY - 28}
                x2={leftX}
                y2={modelY + 28}
                stroke="currentColor"
                strokeWidth="3"
              />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <line
                  key={`hatch-${i}`}
                  x1={leftX - 16}
                  y1={modelY - 20 + i * 9}
                  x2={leftX - 2}
                  y2={modelY - 28 + i * 9}
                  stroke="currentColor"
                  strokeOpacity="0.6"
                  strokeWidth="1.2"
                />
              ))}

              {/* 梁本体 */}
              <line
                x1={leftX}
                y1={modelY}
                x2={rightX}
                y2={modelY}
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* 等分布荷重 w */}
              {inputs.udl > 0 && (
                <g>
                  <line
                    x1={leftX}
                    y1={modelY - 28}
                    x2={rightX}
                    y2={modelY - 28}
                    stroke="var(--diagram-amber)"
                    strokeWidth="2"
                  />
                  {udlXs.map((ux, idx) => (
                    <line
                      key={`udl-${idx}`}
                      x1={ux}
                      y1={modelY - 28}
                      x2={ux}
                      y2={modelY - 6}
                      stroke="var(--diagram-amber)"
                      strokeWidth="1.4"
                      markerEnd="url(#canti-arrow-amber)"
                    />
                  ))}
                  <text
                    x={
                      inputs.pointLoad > 0
                        ? toX(inputs.loadPos) < leftX + plotW * 0.5
                          ? rightX - 6
                          : leftX + 6
                        : leftX + plotW * 0.5
                    }
                    y={modelY - 34}
                    textAnchor={
                      inputs.pointLoad > 0
                        ? toX(inputs.loadPos) < leftX + plotW * 0.5
                          ? 'end'
                          : 'start'
                        : 'middle'
                    }
                    className="text-xs font-bold fill-[var(--diagram-amber)] font-mono-num"
                  >
                    w = {inputs.udl} kN/m
                  </text>
                </g>
              )}

              {/* 集中荷重 P */}
              {inputs.pointLoad > 0 && (
                <g>
                  <line
                    x1={toX(inputs.loadPos)}
                    y1={modelY - 48}
                    x2={toX(inputs.loadPos)}
                    y2={modelY - 6}
                    stroke="var(--diagram-red)"
                    strokeWidth="2.8"
                    markerEnd="url(#canti-arrow-red)"
                  />
                  <text
                    x={Math.max(leftX + 60, Math.min(svgW - 64, toX(inputs.loadPos)))}
                    y={modelY - 52}
                    textAnchor="middle"
                    className="text-xs font-bold fill-[var(--diagram-red)] font-mono-num"
                  >
                    P = {inputs.pointLoad} kN (a={inputs.loadPos}m)
                  </text>
                </g>
              )}

              {/* 自由端時計回りモーメント M0 */}
              {inputs.endMoment > 0 && (
                <g>
                  <path
                    d={`M ${rightX - 10} ${modelY - 18} A 18 18 0 1 1 ${rightX - 10} ${modelY + 18}`}
                    fill="none"
                    stroke="var(--diagram-violet)"
                    strokeWidth="2.2"
                    markerEnd="url(#canti-arrow-violet)"
                  />
                  <SvgMathText
                    x={rightX + 10}
                    y={modelY + 34}
                    textAnchor="end"
                    className="text-xs font-bold fill-[var(--diagram-violet)] font-mono-num"
                    text={`M_0 = ${inputs.endMoment} kN·m`}
                  />
                </g>
              )}

              {/* 固定端反力 RA & MA */}
              <line
                x1={leftX + 10}
                y1={modelY + 34}
                x2={leftX + 10}
                y2={modelY + 8}
                stroke="var(--diagram-blue)"
                strokeWidth="2.2"
                markerEnd="url(#canti-arrow-blue)"
              />
              <SvgMathText
                x={leftX + 20}
                y={modelY + 34}
                className="text-xs font-bold fill-[var(--diagram-blue)] font-mono-num"
                text={`R_A = ${res.reactionForce} kN, M_A = ${res.reactionMoment} kN·m`}
              />

              {/* SFD */}
              <text x="12" y={sfdZeroY - 26} className="text-xs font-bold fill-[var(--diagram-blue)]">
                SFD
              </text>
              <text x="12" y={sfdZeroY - 12} className="text-[11px] fill-[var(--text-muted)]">
                (kN)
              </text>
              <line
                x1={leftX}
                y1={sfdZeroY}
                x2={rightX}
                y2={sfdZeroY}
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeDasharray="4 3"
              />
              <polygon points={sfdArea} fill="var(--diagram-blue-fill)" />
              <polyline
                points={sfdPoints}
                fill="none"
                stroke="var(--diagram-blue)"
                strokeWidth="2.5"
              />
              <text
                x={leftX + 6}
                y={sfdZeroY - res.maxShear * vScale - 6}
                className="text-xs font-bold fill-[var(--diagram-blue)] font-mono-num"
              >
                +{res.reactionForce} kN
              </text>

              {/* BMD（下側引張正 → 片持ち梁は負値・上側描画） */}
              <text x="12" y={bmdZeroY - 26} className="text-xs font-bold fill-[var(--diagram-teal)]">
                BMD
              </text>
              <text x="12" y={bmdZeroY - 12} className="text-[11px] fill-[var(--text-muted)]">
                (kN·m)
              </text>
              <line
                x1={leftX}
                y1={bmdZeroY}
                x2={rightX}
                y2={bmdZeroY}
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeDasharray="4 3"
              />
              <polygon points={bmdArea} fill="var(--diagram-teal-fill)" />
              <polyline
                points={bmdPoints}
                fill="none"
                stroke="var(--diagram-teal)"
                strokeWidth="2.5"
              />
              <SvgMathText
                x={leftX + 6}
                y={bmdZeroY + res.reactionMoment * mScale - 6}
                className="text-xs font-bold fill-[var(--diagram-teal)] font-mono-num"
                text={t(
                  `M_A = ${res.reactionMoment} kN·m（上側引張）`,
                  `M_A = ${res.reactionMoment} kN·m (top tension)`
                )}
              />

              {/* たわみ曲線 δ(x) */}
              <text x="12" y={deflZeroY + 4} className="text-xs font-bold fill-[var(--diagram-violet)]">
                {t('たわみ δ', 'Defl. δ')}
              </text>
              <text x="12" y={deflZeroY + 18} className="text-[11px] fill-[var(--text-muted)]">
                (mm)
              </text>
              <line
                x1={leftX}
                y1={deflZeroY}
                x2={rightX}
                y2={deflZeroY}
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeDasharray="4 3"
              />
              <polyline
                points={deflPoints}
                fill="none"
                stroke="var(--diagram-violet)"
                strokeWidth="2.8"
              />
              <circle
                cx={rightX}
                cy={deflZeroY + res.tipDeflectionMm * dScale}
                r="4.5"
                fill="var(--diagram-violet)"
              />
              <SvgMathText
                x={rightX - 6}
                y={deflZeroY + res.tipDeflectionMm * dScale + 18}
                textAnchor="end"
                className="text-xs font-bold fill-[var(--diagram-violet)] font-mono-num"
                text={`δ_{max} = ${res.tipDeflectionMm} mm`}
              />
            </svg>

            <details className="mt-2 app-surface-subtle rounded-lg px-3 py-2 text-xs">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold select-none">
                <span>
                  {t(
                    '断面力・たわみ計算値一覧（支援技術・検算用）',
                    'Section Forces & Deflection Summary (Screen Reader & Verification)'
                  )}
                </span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono-num">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] app-text-muted">
                      <th className="py-1 pr-3">{t('項目', 'Quantity')}</th>
                      <th className="py-1">{t('値', 'Value')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <td className="py-1 pr-3">
                        <MathText
                          text={t(
                            '固定端鉛直反力 $R_A$ / 曲げモーメント $M_A$',
                            'Fixed Reaction $R_A$ / Moment $M_A$'
                          )}
                        />
                      </td>
                      <td className="py-1">
                        {res.reactionForce} kN / {res.reactionMoment} kN·m
                      </td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <td className="py-1 pr-3">
                        <MathText
                          text={t(
                            '断面二次モーメント $I$ / 曲げ剛性 $EI$',
                            'Second Moment $I$ / Rigidity $EI$'
                          )}
                        />
                      </td>
                      <td className="py-1">
                        {res.momentOfInertia.toFixed(6)} m⁴ / {res.flexuralRigidity.toLocaleString()} kN·m²
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3">
                        <MathText
                          text={t(
                            '自由端たわみ $\\delta_{\\max}$ / たわみ角 $\\theta_{\\max}$',
                            'Tip Deflection $\\delta_{\\max}$ / Slope $\\theta_{\\max}$'
                          )}
                        />
                      </td>
                      <td className="py-1">
                        {res.tipDeflectionMm} mm / {res.tipSlopeMrad} mrad
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </section>
      </div>

      {/* 途中式・検算パネル */}
      <section className="@container app-surface rounded-xl shadow-sm overflow-hidden">
        <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {t('途中式・検算パネル（重ね合わせの原理）', 'Step-by-Step Verification (Principle of Superposition)')}
          </h2>
          <span className="text-xs app-text-muted">
            {t('下側引張正 / たわみ下向き正', 'Tension-side + BMD / Downward + Deflection')}
          </span>
        </div>
        <div className="p-4 grid grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-3 gap-4 text-sm">
          <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('1. 固定端反力（つり合い式）', '1. Fixed-End Reactions (Equilibrium)')}
            </h3>
            <MathFormula
              wrap
              math={`\\begin{aligned} R_A &= P + wL \\\\ &= ${inputs.pointLoad} + ${inputs.udl}\\times ${inputs.span} = ${res.reactionForce}\\text{ kN} \\end{aligned}`}
            />
            <MathFormula
              wrap
              math={`\\begin{aligned} M_A &= -\\left(Pa + \\frac{wL^2}{2} + M_0\\right) \\\\ &= ${res.reactionMoment}\\text{ kN}\\cdot\\text{m} \\end{aligned}`}
            />
          </div>
          <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('2. 断面二次モーメントと曲げ剛性', '2. Second Moment of Area & Rigidity')}
            </h3>
            <MathFormula
              wrap
              math={`\\begin{aligned} I &= \\frac{bh^3}{12} = \\frac{${inputs.sectionWidth}\\times ${inputs.sectionHeight}^3}{12} \\\\ &= ${res.momentOfInertia.toFixed(6)}\\text{ m}^4 \\end{aligned}`}
            />
            <MathFormula
              wrap
              math={`\\begin{aligned} EI &= ${inputs.elasticModulusGPa}\\times 10^6 \\times I \\\\ &= ${res.flexuralRigidity.toLocaleString()}\\text{ kN}\\cdot\\text{m}^2 \\end{aligned}`}
            />
          </div>
          <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
            <h3 className="text-xs font-semibold app-text-muted mb-1.5">
              {t('3. 自由端たわみの重ね合わせ', '3. Superposition for Free-End Deflection')}
            </h3>
            <MathFormula
              wrap
              math={`\\begin{aligned} \\delta_{\\max} &= \\frac{Pa^2(3L-a)}{6EI} \\\\ &\\quad + \\frac{wL^4}{8EI} + \\frac{M_0 L^2}{2EI} \\end{aligned}`}
            />
            <MathFormula
              wrap
              math={`\\begin{aligned} \\delta_{\\max} &= ${res.tipDeflectionMm}\\text{ mm} \\\\ \\theta_{\\max} &= ${res.tipSlopeMrad}\\text{ mrad} \\end{aligned}`}
            />
          </div>
        </div>
      </section>

      <ChapterExercisePanel
        chapterTitle={t('片持ち梁の SFD・BMD・たわみ', 'Cantilever Beam: SFD, BMD & Deflection')}
        heading={t(
          '片持ち梁のオリジナル演習（自動採点・シミュレーター検算対応）',
          'Cantilever Beam Practice Problems (Auto-Graded)'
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

export default CantileverBeamModule;
