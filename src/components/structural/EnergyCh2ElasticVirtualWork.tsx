import React, { useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  calculateElasticVirtualWork,
  round2,
  round3,
  type ElasticVirtualWorkModel,
} from '../../utils/structuralEnergyPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface EnergyCh2Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const EnergyCh2ElasticVirtualWork: React.FC<EnergyCh2Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const [model, setModel] = useState<ElasticVirtualWorkModel>('cantilever-tip-v');
  const [span, setSpan] = useState(4);
  const [pointLoad, setPointLoad] = useState(15);
  const [udl, setUdl] = useState(0);
  const [ei, setEi] = useState(4000);
  const [trussHeight, setTrussHeight] = useState(3);
  const [trussEA, setTrussEA] = useState(30000);

  const res = useMemo(
    () =>
      calculateElasticVirtualWork({
        model,
        span,
        pointLoad,
        udl,
        ei,
        trussHeight,
        trussEA,
      }),
    [model, span, pointLoad, udl, ei, trussHeight, trussEA]
  );

  const isTruss = model === 'truss-2bar';
  const isRotation = model === 'cantilever-tip-theta';
  const resultUnit = isRotation ? 'mrad' : 'mm';
  const resultSymbol = isRotation ? '\\theta_B' : model === 'simple-mid-v' ? '\\delta_{\\text{mid}}' : '\\delta';

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'energy-ch2-q1',
        title: t(
          '問1：単位荷重法による片持ち梁の自由端たわみ $\\delta_B$',
          'Q1: Cantilever Tip Deflection $\\delta_B$ via Unit Load Method'
        ),
        category: t('単位荷重法（片持ち梁）', 'Unit Load Method (Cantilever)'),
        statement: t(
          'スパン $L = 4$ m、曲げ剛性 $EI = 4000$ kN·m² の片持ち梁の自由端 B に集中荷重 $P = 15$ kN が作用する（$w = 0$）。単位荷重法 $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$ より、自由端たわみ $\\delta_B$ (mm) を求めよ。',
          'A cantilever beam of span $L = 4$ m and flexural rigidity $EI = 4000$ kN·m² carries a downward tip load $P = 15$ kN ($w = 0$). Using the unit load integral $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$, find the tip deflection $\\delta_B$ (mm).'
        ),
        mathContext: 'M(x) = -P(L - x),\\quad \\bar{M}(x) = -(L - x),\\quad \\delta_B = \\frac{P L^3}{3 E I}',
        kind: 'numeric',
        expectedValue: 80,
        tolerance: 0.5,
        unit: 'mm',
        inputHint: t('例: 80', 'e.g. 80'),
        hint: t(
          '$M(x) = -15(4 - x)$、先端に仮想単位荷重 $\\bar{P} = 1$ を載せたときのモーメントは $\\bar{M}(x) = -(4 - x)$ です。積 $\\bar{M}M$ は正になります。',
          'Real moment $M(x) = -15(4 - x)$ and virtual moment under $\\bar{P} = 1$ is $\\bar{M}(x) = -(4 - x)$, so $\\bar{M}M$ is positive.'
        ),
        steps: [
          {
            label: t('実モーメント $M(x)$ と仮想モーメント $\\bar{M}(x)$ の掛け算を積分', 'Integrate $\\bar{M}(x) M(x) / EI$ from $0$ to $L$'),
            math: '\\delta_B = \\int_0^L \\frac{(-(L-x))(-P(L-x))}{EI}\\,dx = \\frac{P L^3}{3 E I}',
          },
          {
            label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
            math: '\\delta_B = \\frac{15 \\times 4^3}{3 \\times 4000} = \\frac{960}{12000} = 0.080\\text{ m} = 80.0\\text{ mm}',
          },
        ],
        answerSummary: '$\\delta_B = 80.0\\text{ mm}$',
        onApplyPreset: () => {
          setModel('cantilever-tip-v');
          setSpan(4);
          setPointLoad(15);
          setUdl(0);
          setEi(4000);
        },
      },
      {
        id: 'energy-ch2-q2',
        title: t(
          '問2：弾性体の仮想仕事による単純梁の中央たわみ $\\delta_{\\text{mid}}$',
          'Q2: Simply Supported Midspan Deflection $\\delta_{\\text{mid}}$'
        ),
        category: t('単位荷重法（単純梁）', 'Unit Load Method (Simple Beam)'),
        statement: t(
          'スパン $L = 6$ m、曲げ剛性 $EI = 9000$ kN·m² の単純梁の中央に集中荷重 $P = 40$ kN が作用する（$w = 0$）。弾性体の仮想仕事の原理より、スパン中央たわみ $\\delta_{\\text{mid}}$ (mm) を求めよ。',
          'A simply supported beam ($L = 6$ m, $EI = 9000$ kN·m²) carries a midspan point load $P = 40$ kN ($w = 0$). Using elastic virtual work, find the midspan deflection $\\delta_{\\text{mid}}$ (mm).'
        ),
        mathContext: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{(x/2)(Px/2)}{EI}\\,dx = \\frac{P L^3}{48 E I}',
        kind: 'numeric',
        expectedValue: 20,
        tolerance: 0.2,
        unit: 'mm',
        inputHint: t('例: 20', 'e.g. 20'),
        hint: t(
          '対称性を利用して $0$ から $L/2$ までの積分を2倍すると $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$ が導けます。',
          'Using symmetry, twice the integral over $[0, L/2]$ gives $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$.'
        ),
        steps: [
          {
            label: t('半スパン $[0, L/2]$ で $M(x) = Px/2$, $\\bar{M}(x) = x/2$', 'On $[0, L/2]$, $M(x) = Px/2$ and $\\bar{M}(x) = x/2$'),
            math: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{P x^2}{4 EI}\\,dx = \\frac{P L^3}{48 E I}',
          },
          {
            label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
            math: '\\delta_{\\text{mid}} = \\frac{40 \\times 6^3}{48 \\times 9000} = \\frac{8640}{432000} = 0.020\\text{ m} = 20.0\\text{ mm}',
          },
        ],
        answerSummary: '$\\delta_{\\text{mid}} = 20.0\\text{ mm}$',
        onApplyPreset: () => {
          setModel('simple-mid-v');
          setSpan(6);
          setPointLoad(40);
          setUdl(0);
          setEi(9000);
        },
      },
    ],
    [t]
  );

  // SVG beam diagram scaling
  const xL = 68;
  const xR = 572;
  const wPx = xR - xL;
  const xOf = (xm: number) => xL + (xm / res.span) * wPx;
  const maxAbsRealM = Math.max(1, ...res.samples.map((s) => Math.abs(s.realM)));
  const maxAbsVirtualM = Math.max(0.5, ...res.samples.map((s) => Math.abs(s.virtualM)));
  const maxAbsIntegrand = Math.max(1e-6, ...res.samples.map((s) => Math.abs(s.integrand)));

  const buildBandPath = (
    yBase: number,
    ampPx: number,
    valFn: (s: (typeof res.samples)[number]) => number,
    maxVal: number
  ) => {
    if (res.samples.length === 0) return '';
    const topPts = res.samples
      .map((s) => `${xOf(s.x).toFixed(1)},${(yBase + (valFn(s) / maxVal) * ampPx).toFixed(1)}`)
      .join(' L ');
    return `M ${xL},${yBase} L ${topPts} L ${xR},${yBase} Z`;
  };

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：弾性体の仮想仕事と単位荷重法（モーメント積分・トラス）',
              '1. Understand: Elastic Virtual Work & Unit Load Method'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第2章：弾性体の仮想仕事', 'Chapter 2: Elastic Virtual Work')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('仮想力系と実変形の組み合わせ', 'Virtual Force System × Real Deformations')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  In deformable bodies, internal strain energy enters the balance:{' '}
                  <strong>Virtual Complementary Work</strong> equates external virtual unit force times
                  real displacement (<MathFormula math="1 \cdot \delta" />) to the integral of virtual
                  internal stress times real strain.
                </>
              ) : (
                <>
                  変形する弾性体では内部ひずみ仕事が加わります。求めたい変位方向に{' '}
                  <strong>単位仮想荷重</strong> <MathFormula math="\bar{P} = 1" />（または仮想モーメント{' '}
                  <MathFormula math="\bar{M} = 1" />）を載せた仮想力系と、実荷重による実変形（曲率{' '}
                  <MathFormula math="M/EI" /> や軸ひずみ <MathFormula math="N/EA" />）を掛け合わせます。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`1\\cdot\\delta = \\int_0^L \\frac{\\bar{M}(x)\\,M(x)}{EI}\\,dx + \\sum_{i=1}^{m} \\frac{\\bar{N}_i\\,N_i\\,L_i}{EA}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('図解法・代表積分パターンと符号規約', 'Sign Consistency & Standard Integrals')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Both <MathFormula math="M(x)" /> and <MathFormula math="\bar{M}(x)" /> must share the{' '}
                  <strong>exact same sign convention</strong> (tension-side positive). When both are hogging
                  (negative in a cantilever), their product <MathFormula math="\bar{M}M > 0" /> yields a
                  positive deflection in the direction of the unit load!
                </>
              ) : (
                <>
                  <MathFormula math="M(x)" /> と <MathFormula math="\bar{M}(x)" /> は必ず{' '}
                  <strong>同一の符号規約</strong>（下側引張正）で揃えます。片持ち梁のように両方が負（上側引張）でも積{' '}
                  <MathFormula math="\bar{M}M" /> は正となり、単位荷重の向き（下向き）と同方向のたわみが正値で求まります。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\text{${isEn ? 'Cantilever' : '片持ち梁'}}:\\; \\delta_B = \\frac{PL^3}{3EI} + \\frac{wL^4}{8EI},\\quad \\text{${isEn ? 'Simple' : '単純梁'}}:\\; \\delta_{\\text{mid}} = \\frac{PL^3}{48EI} + \\frac{5wL^4}{384EI}`}
            />
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {t('2. 想像：実モーメント × 仮想モーメント積分シミュレーター', '2. Visualize: Unit Load Integral & Truss Simulator')}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              {t(
                '実荷重による M(x) と仮想単位荷重による M̄(x) の積が、求める変位になる過程を3段図解で確認します。',
                'Inspect how the product of real M(x) and virtual M̄(x) integrates directly to the target displacement.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('構造モデルの選択', 'Select structural model')}>
            {(
              [
                { id: 'cantilever-tip-v', label: t('片持ち梁・先端たわみ', 'Cantilever Tip δ') },
                { id: 'cantilever-tip-theta', label: t('片持ち梁・先端回転角', 'Cantilever Tip θ') },
                { id: 'simple-mid-v', label: t('単純梁・中央たわみ', 'Simple Midspan δ') },
                { id: 'truss-2bar', label: t('対称2部材トラス', 'Symmetric 2-Bar Truss') },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-pressed={model === btn.id}
                onClick={() => setModel(btn.id)}
                className={`interactive-btn rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  model === btn.id
                    ? 'bg-blue-700 text-white border-blue-800 dark:border-blue-500'
                    : 'app-surface-subtle'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="simulator-controls lg:col-span-4 app-surface-subtle rounded-xl p-4 space-y-3.5">
            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
              {t('構造・荷重パラメータ', 'Structure & Load Parameters')}
            </h3>
            <SliderInput
              label={t('スパン長', 'Span')}
              symbol="L"
              symbolTex="L"
              unit="m"
              value={span}
              min={2}
              max={10}
              step={0.5}
              onChange={setSpan}
            />
            <SliderInput
              label={t('集中荷重', 'Point Load')}
              symbol="P"
              symbolTex="P"
              unit="kN"
              value={pointLoad}
              min={0}
              max={80}
              step={1}
              onChange={setPointLoad}
            />
            {!isTruss ? (
              <>
                <SliderInput
                  label={t('等分布荷重', 'UDL')}
                  symbol="w"
                  symbolTex="w"
                  unit="kN/m"
                  value={udl}
                  min={0}
                  max={25}
                  step={1}
                  onChange={setUdl}
                />
                <SliderInput
                  label={t('曲げ剛性', 'Flexural Rigidity')}
                  symbol="EI"
                  symbolTex="EI"
                  unit="kN·m²"
                  value={ei}
                  min={1000}
                  max={30000}
                  step={500}
                  onChange={setEi}
                />
              </>
            ) : (
              <>
                <SliderInput
                  label={t('トラス高さ', 'Truss Height')}
                  symbol="h"
                  symbolTex="h"
                  unit="m"
                  value={trussHeight}
                  min={1.5}
                  max={6}
                  step={0.5}
                  onChange={setTrussHeight}
                />
                <SliderInput
                  label={t('軸剛性', 'Axial Rigidity')}
                  symbol="EA"
                  symbolTex="EA"
                  unit="kN"
                  value={trussEA}
                  min={10000}
                  max={100000}
                  step={5000}
                  onChange={setTrussEA}
                />
              </>
            )}
          </aside>

          <div className="lg:col-span-8 space-y-4 min-w-0">
            <div className="app-surface-subtle rounded-xl p-3">
              {!isTruss ? (
                <svg
                  viewBox="0 0 640 330"
                  className="w-full h-auto"
                  role="img"
                  aria-label={t(
                    '実曲げモーメント図 M(x)、仮想モーメント図、および積分の図解',
                    'Real M(x), virtual unit-load moment, and integrand diagram'
                  )}
                >
                  {/* Band 1: Real M(x) */}
                  <SvgMathText
                    x={36}
                    y={24}
                    fontSize="11.5"
                    fontWeight="700"
                    fill="var(--diagram-red)"
                    text={t('実荷重 M(x) (下側引張正)', 'Real M(x) (Tension-Side +)')}
                  />
                  <SvgMathText
                    x={604}
                    y={24}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--text-muted)"
                    text={`|M|_{max} = ${round2(maxAbsRealM)} kN·m`}
                  />
                  <line x1={xL} y1={72} x2={xR} y2={72} stroke="var(--border-control)" strokeWidth="1.5" />
                  <path
                    d={buildBandPath(72, 34, (s) => s.realM, maxAbsRealM)}
                    fill="var(--diagram-red-fill)"
                    stroke="var(--diagram-red)"
                    strokeWidth="2"
                  />

                  {/* Band 2: Virtual Mbar(x) */}
                  <SvgMathText
                    x={36}
                    y={132}
                    fontSize="11.5"
                    fontWeight="700"
                    fill="var(--diagram-blue)"
                    text={
                      isRotation
                        ? t('仮想単位モーメント (M̄ = 1)', 'Virtual Unit Couple (M̄ = 1)')
                        : t('仮想単位荷重 (P̄ = 1)', 'Virtual Unit Load (P̄ = 1)')
                    }
                  />
                  <SvgMathText
                    x={604}
                    y={132}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--text-muted)"
                    text={`|M̄|_{max} = ${round2(maxAbsVirtualM)}`}
                  />
                  <line x1={xL} y1={178} x2={xR} y2={178} stroke="var(--border-control)" strokeWidth="1.5" />
                  <path
                    d={buildBandPath(178, 32, (s) => s.virtualM, maxAbsVirtualM)}
                    fill="var(--diagram-blue-fill)"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2"
                  />

                  {/* Band 3: Product Integrand */}
                  <SvgMathText
                    x={36}
                    y={236}
                    fontSize="11.5"
                    fontWeight="700"
                    fill="var(--diagram-emerald)"
                    text={t('積 M̄(x)M(x)/EI (面積 = 変位)', 'Product M̄(x)M(x)/EI (Area = Disp.)')}
                  />
                  <SvgMathText
                    x={604}
                    y={236}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--diagram-emerald)"
                    text={`${isRotation ? 'θ_B' : 'δ'} = ${round2(res.displacementMilli)} ${resultUnit}`}
                  />
                  <line x1={xL} y1={296} x2={xR} y2={296} stroke="var(--border-control)" strokeWidth="1.5" />
                  <path
                    d={buildBandPath(296, -42, (s) => s.integrand, maxAbsIntegrand)}
                    fill="var(--diagram-teal-fill)"
                    stroke="var(--diagram-emerald)"
                    strokeWidth="2"
                  />
                  <SvgMathText x={xL} y={316} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)" text="x = 0" />
                  <SvgMathText x={xR} y={316} textAnchor="middle" fontSize="10.5" fill="var(--text-muted)" text={`x = ${res.span} m`} />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 640 300"
                  className="w-full h-auto"
                  role="img"
                  aria-label={t('対称2部材トラスの軸力と仮想単位荷重による節点変位図', 'Symmetric 2-bar truss axial forces and unit-load deflection diagram')}
                >
                  <SvgMathText
                    x={320}
                    y={24}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="var(--text-primary)"
                    text={t('対称2部材トラスの仮想仕事 (引張正・圧縮負)', '2-Bar Truss Virtual Work (Tension +, Compression -)')}
                  />
                  {/* Nodes: A(120, 230), B(520, 230), Apex C(320, 90) */}
                  <line x1="120" y1="230" x2="320" y2="90" stroke="var(--diagram-blue)" strokeWidth="4" />
                  <line x1="520" y1="230" x2="320" y2="90" stroke="var(--diagram-blue)" strokeWidth="4" />
                  <line x1="120" y1="230" x2="520" y2="230" stroke="var(--border-subtle)" strokeWidth="1.5" strokeDasharray="5 4" />

                  <polygon points="120,232 108,250 132,250" fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
                  <polygon points="520,232 508,250 532,250" fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
                  <circle cx="320" cy="90" r="5" fill="var(--surface-card)" stroke="var(--diagram-red)" strokeWidth="2.5" />

                  {/* Downward load arrow */}
                  <line x1="320" y1="40" x2="320" y2="80" stroke="var(--diagram-red)" strokeWidth="2.5" />
                  <polygon points="320,84 315,74 325,74" fill="var(--diagram-red)" />
                  <SvgMathText x={338} y={58} fontSize="11.5" fontWeight="700" fill="var(--diagram-red)" text={`P = ${res.pointLoad} kN, P̄ = 1`} />

                  <SvgMathText x={188} y={145} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--diagram-blue)" text={`N_1 = ${round2(res.trussRealForce)} kN`} />
                  <SvgMathText x={452} y={145} fontSize="11" fontWeight="700" fill="var(--diagram-blue)" text={`N̄_2 = ${round2(res.trussVirtualForce)}`} />
                  <SvgMathText x={320} y={248} textAnchor="middle" fontSize="11" fill="var(--text-muted)" text={`L = ${res.span} m, h = ${res.trussHeight} m, L_m = ${round2(res.memberLength)} m`} />

                  <rect x="70" y="262" width="500" height="28" rx="6" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                  <SvgMathText
                    x={320}
                    y={280}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="var(--diagram-emerald)"
                    text={`δ_C = Σ (N̄_i N_i L_m / EA) = ${round3(res.displacementMilli)} mm`}
                  />
                </svg>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('解析解（積分合計）', 'Analytical Value')}</div>
                <div className="text-base font-bold font-mono-num text-blue-700 dark:text-blue-400 mt-0.5">
                  <MathFormula math={`${resultSymbol} = ${round2(res.displacementMilli)}\\text{ ${resultUnit}}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('集中荷重 P の寄与', 'Point Load Term')}</div>
                <div className="text-base font-bold font-mono-num mt-0.5">
                  <MathFormula math={`${round2(res.pointLoadContributionMilli)}\\text{ ${resultUnit}}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">
                  {isTruss ? t('実軸力 N (圧縮負)', 'Real Axial Force N') : t('Simpson 数値積分検証', 'Simpson Numerical Check')}
                </div>
                <div className="text-base font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {isTruss ? (
                    <MathFormula math={`N = ${round2(res.trussRealForce)}\\text{ kN}`} />
                  ) : (
                    <MathFormula math={`${round2(res.numericalIntegralMilli)}\\text{ ${resultUnit}}`} />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第2章の演習', 'Chapter 2 Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
