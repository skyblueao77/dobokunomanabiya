import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  calculateCastiglianoProppedCantilever,
  calculatePotentialEnergy1D,
  clampNum,
  round2,
  round3,
} from '../../utils/structuralEnergyPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface EnergyCh4Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const EnergyCh4CastiglianoEnergy: React.FC<EnergyCh4Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const tableCaptionId = useId();
  const uid = useId();
  const arrowRedId = `${uid}-red`;

  const [span, setSpan] = useState(8);
  const [udl, setUdl] = useState(12);
  const [pointLoad, setPointLoad] = useState(0);
  const [loadPosA, setLoadPosA] = useState(4);
  const [ei, setEi] = useState(10000);
  const [trialRb, setTrialRb] = useState(20);
  const [springU, setSpringU] = useState(20);

  const safeA = clampNum(loadPosA, 1, span - 1);
  const maxTrialSlider = Math.max(40, Math.ceil((pointLoad + udl * span) * 1.1));
  const safeTrial = clampNum(trialRb, 0, maxTrialSlider);

  const res = useMemo(
    () =>
      calculateCastiglianoProppedCantilever({
        span,
        ei,
        pointLoad,
        loadPosA: safeA,
        udl,
        trialRb: safeTrial,
      }),
    [span, ei, pointLoad, safeA, udl, safeTrial]
  );

  const pot1d = useMemo(() => calculatePotentialEnergy1D(2000, 40, springU), [springU]);

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'energy-ch4-q1',
        title: t(
          '問1：最小仕事の原理による1次不静定梁（一端固定・他端支持）の反力 $R_B$',
          'Q1: Propped Cantilever Roller Reaction $R_B$ via Principle of Least Work'
        ),
        category: t('最小仕事の原理', 'Principle of Least Work'),
        statement: t(
          'スパン $L = 8$ m の一端固定（A端）・他端ローラー支持（B端）の等断面梁に、全スパン等分布荷重 $w = 12$ kN/m が作用する（$P = 0$）。不静定反力 $R_B$ を余力として最小仕事の原理 $\\frac{\\partial U}{\\partial R_B} = 0$ を解いたとき、$R_B$ (kN) はいくらか。',
          'A propped cantilever beam ($L = 8$ m, constant $EI$, fixed at A, roller at B) carries a full-span UDL $w = 12$ kN/m ($P = 0$). Using the Principle of Least Work $\\frac{\\partial U}{\\partial R_B} = 0$, find the roller reaction $R_B$ (kN).'
        ),
        mathContext: 'M(s) = R_B s - \\frac{w s^2}{2},\\quad \\frac{\\partial U}{\\partial R_B} = \\int_0^L \\frac{M(s)}{EI}\\,s\\,ds = 0 \\implies R_B = \\frac{3}{8} w L',
        kind: 'numeric',
        expectedValue: 36,
        tolerance: 0.1,
        unit: 'kN',
        inputHint: t('例: 36', 'e.g. 36'),
        hint: t(
          'B端からの距離を $s$ とおくと $M(s) = R_B s - w s^2/2$。$\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ より $R_B = \\frac{3}{8}wL$ となります。',
          'With distance $s$ from roller B, $M(s) = R_B s - w s^2/2$. Solving $\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ yields $R_B = \\frac{3}{8}wL$.'
        ),
        steps: [
          {
            label: t('最小仕事の原理（カステリアーノ第2定理で $\\delta_B = 0$）を積分する', 'Apply $\\partial U / \\partial R_B = \\delta_B = 0$'),
            math: '\\frac{1}{EI}\\left(\\frac{R_B L^3}{3} - \\frac{w L^4}{8}\\right) = 0 \\implies R_B = \\frac{3}{8} w L',
          },
          {
            label: t('数値を代入する', 'Substitute $w = 12$ kN/m and $L = 8$ m'),
            math: 'R_B = \\frac{3}{8} \\times 12 \\times 8 = 36.0\\text{ kN}',
          },
        ],
        answerSummary: '$R_B = 36.0\\text{ kN}$',
        onApplyPreset: () => {
          setSpan(8);
          setUdl(12);
          setPointLoad(0);
          setEi(10000);
          setTrialRb(36);
        },
      },
      {
        id: 'energy-ch4-q2',
        title: t(
          '問2：中間集中荷重を受ける一端固定・他端支持梁の固定端モーメント $|M_A|$',
          'Q2: Fixed-End Moment $|M_A|$ Under Midspan Point Load'
        ),
        category: t('カステリアーノの第2定理', "Castigliano's 2nd Theorem"),
        statement: t(
          'スパン $L = 6$ m の一端固定（A）・他端ローラー支持（B）の梁において、スパン中央 $a = 3$ m に集中荷重 $P = 32$ kN が作用する（$w = 0$）。不静定反力 $R_B$ を求めた上で、固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
          'A propped cantilever ($L = 6$ m, fixed at A, roller at B) carries a midspan point load $P = 32$ kN at $a = 3$ m ($w = 0$). After finding $R_B$, compute the fixed-end bending moment magnitude $|M_A|$ (kN·m).'
        ),
        mathContext: 'R_B = \\frac{5}{16} P,\\quad M_A = R_B L - P\\frac{L}{2} = -\\frac{3}{16} P L',
        kind: 'numeric',
        expectedValue: 36,
        tolerance: 0.2,
        unit: 'kN·m',
        inputHint: t('例: 36', 'e.g. 36'),
        hint: t(
          'カステリアーノの定理より $R_B = \\frac{5}{16}P = 10$ kN。したがって $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m です。',
          "By Castigliano's theorem, $R_B = \\frac{5}{16}P = 10$ kN. Then $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m."
        ),
        steps: [
          {
            label: t('最小仕事からローラー反力 $R_B$ を求める', 'Solve redundant reaction $R_B$ from Least Work'),
            math: 'R_B = \\frac{P a^2 (3L - a)}{2 L^3} = \\frac{5}{16} P = \\frac{5}{16} \\times 32 = 10.0\\text{ kN}',
          },
          {
            label: t('A端のモーメントつり合いから $|M_A|$ を求める', 'Compute fixed-end moment from equilibrium'),
            math: 'M_A = R_B L - P a = 10 \\times 6 - 32 \\times 3 = -36\\text{ kN}\\cdot\\text{m} \\implies |M_A| = 36.0\\text{ kN}\\cdot\\text{m}',
          },
        ],
        answerSummary: '$|M_A| = 36.0\\text{ kN}\\cdot\\text{m}$',
        onApplyPreset: () => {
          setSpan(6);
          setUdl(0);
          setPointLoad(32);
          setLoadPosA(3);
          setEi(10000);
          setTrialRb(10);
        },
      },
    ],
    [t]
  );

  // SVG 1: Propped cantilever + BMD (viewBox 0 0 640 250)
  const xL = 72;
  const xR = 568;
  const wPx = xR - xL;
  const xOf = (xm: number) => xL + (xm / res.span) * wPx;
  const yBeam = 128;
  const maxAbsM = Math.max(
    1,
    ...res.bmdSamples.map((s) => Math.max(Math.abs(s.exactM), Math.abs(s.trialM)))
  );
  // Tension-side positive: negative (hogging) plotted UPWARD, positive (sagging) plotted DOWNWARD
  const mScale = 64 / maxAbsM;
  const bmdExactPath = res.bmdSamples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(s.x).toFixed(1)} ${(yBeam + s.exactM * mScale).toFixed(1)}`)
    .join(' ');
  const bmdExactFill = `M ${xL},${yBeam} ${res.bmdSamples
    .map((s) => `L ${xOf(s.x).toFixed(1)},${(yBeam + s.exactM * mScale).toFixed(1)}`)
    .join(' ')} L ${xR},${yBeam} Z`;
  const bmdTrialPath = res.bmdSamples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(s.x).toFixed(1)} ${(yBeam + s.trialM * mScale).toFixed(1)}`)
    .join(' ');

  // SVG 2: Strain energy parabola U(RB) (viewBox 0 0 640 215)
  const uxL = 82;
  const uxR = 576;
  const uyTop = 44;
  const uyBot = 172;
  const maxXCurve = Math.max(10, ...res.energyCurve.map((p) => p.xRb));
  const minU = Math.min(...res.energyCurve.map((p) => p.energyKJ));
  const maxU = Math.max(minU + 0.05, ...res.energyCurve.map((p) => p.energyKJ));
  const xCurveOf = (rbVal: number) => uxL + (clampNum(rbVal, 0, maxXCurve) / maxXCurve) * (uxR - uxL);
  const yCurveOf = (uVal: number) => uyBot - ((uVal - minU) / (maxU - minU)) * (uyBot - uyTop);
  const uCurvePath = res.energyCurve
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xCurveOf(p.xRb).toFixed(1)} ${yCurveOf(p.energyKJ).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：カステリアーノの第1・第2定理、最小仕事の原理とポテンシャルエネルギー',
              "1. Understand: Castigliano's Theorems, Least Work & Potential Energy"
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第4章：カステリアーノの定理など', "Chapter 4: Castigliano's Theorems")}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                'カステリアーノの第1定理 & 全ポテンシャルエネルギー最小の原理',
                "Castigliano's 1st Theorem & Minimum Total Potential Energy"
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Viewing strain energy <MathFormula math="U(\mathbf{u})" /> as a function of generalized
                  displacements, differentiating by <MathFormula math="u_i" /> returns the nodal force{' '}
                  <MathFormula math="P_i" /> (direct bridge to FEM <MathFormula math="\mathbf{Ku}=\mathbf{f}" />!).
                  Equivalently, equilibrium minimizes total potential energy <MathFormula math="\Pi = U - \mathbf{P}^\top\mathbf{u}" />.
                </>
              ) : (
                <>
                  ひずみエネルギーを一般化変位の関数 <MathFormula math="U(\mathbf{u})" /> とみたとき、変位{' '}
                  <MathFormula math="u_i" /> による偏微分が対応する外力 <MathFormula math="P_i" /> を与えます（第1定理）。これは全ポテンシャルエネルギー{' '}
                  <MathFormula math="\Pi = U - \sum P_i u_i" /> の停留・最小条件（<MathFormula math="\delta \Pi = 0" />）と同値であり、後の有限要素法へ直結します。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\frac{\\partial U(\\mathbf{u})}{\\partial u_i} = P_i \\iff \\frac{\\partial \\Pi}{\\partial u_i} = 0\\quad (\\Pi = U + V_{\\text{ext}})`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                'カステリアーノの第2定理 & 最小仕事の原理（メナブレア）',
                "Castigliano's 2nd Theorem & Menabrea's Principle of Least Work"
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  For linear elastic structures, differentiating <MathFormula math="U(\mathbf{P})" /> by
                  force <MathFormula math="P_i" /> gives the displacement <MathFormula math="\delta_i" /> along{' '}
                  <MathFormula math="P_i" />. For a statically indeterminate redundant <MathFormula math="X" />{' '}
                  with zero support settlement, <MathFormula math="\partial U/\partial X = 0" /> minimizes{' '}
                  <MathFormula math="U(X)" /> (Principle of Least Work).
                </>
              ) : (
                <>
                  線形弾性体でひずみエネルギーを荷重の関数 <MathFormula math="U(\mathbf{P})" /> で表せば、荷重偏微分が荷重点変位{' '}
                  <MathFormula math="\delta_i" /> を与えます（第2定理）。特に不静定構造の余力 <MathFormula math="X" /> の作用点変位がゼロなら{' '}
                  <MathFormula math="\partial U / \partial X = 0" /> となり、<strong>ひずみエネルギー最小の条件から余力が一意に決まります</strong>。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\frac{\\partial U(\\mathbf{P})}{\\partial P_i} = \\delta_i,\\qquad \\frac{\\partial U}{\\partial X} = 0\\;(\\text{${isEn ? 'Least Work' : '最小仕事の原理'}})`} />
          </div>
        </div>

        {/* Energy theorems comparison table */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-lg border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left text-xs">
            <caption id={tableCaptionId} className="sr-only">
              {t('エネルギー原理・定理の比較整理表', 'Summary comparison of structural energy theorems')}
            </caption>
            <thead className="app-surface-subtle border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-3 py-2 font-bold">{t('原理・定理', 'Theorem / Principle')}</th>
                <th className="px-3 py-2 font-bold">{t('基本変数', 'Primary Variable')}</th>
                <th className="px-3 py-2 font-bold">{t('数式表現', 'Mathematical Form')}</th>
                <th className="px-3 py-2 font-bold">{t('土木構造での主な用途', 'Primary Application')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3 py-2 font-semibold whitespace-nowrap">
                  {t('単位荷重法（弾性仮想仕事）', 'Unit Load (Elastic Virtual Work)')}
                </th>
                <td data-label={t('基本変数', 'Primary Variable')} className="px-3 py-2">
                  {t('仮想力系＋実変形', 'Virtual force + real strain')}
                </td>
                <td data-label={t('数式表現', 'Mathematical Form')} className="px-3 py-2">
                  <MathFormula math="1\cdot\delta = \int \bar{M}M/(EI)\,dx" />
                </td>
                <td data-label={t('主な用途', 'Primary Application')} className="px-3 py-2">
                  {t('任意点のたわみ・たわみ角の計算', 'Deflections & rotations at any point')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3 py-2 font-semibold whitespace-nowrap">
                  {t('カステリアーノの第1定理／最小ポテンシャル', "Castigliano's 1st / Min. Potential")}
                </th>
                <td data-label={t('基本変数', 'Primary Variable')} className="px-3 py-2">
                  <MathFormula math="\mathbf{u}" /> ({t('変位場', 'Displacements')})
                </td>
                <td data-label={t('数式表現', 'Mathematical Form')} className="px-3 py-2">
                  <MathFormula math="\partial\Pi/\partial u_i = 0,\; \partial U/\partial u_i = P_i" />
                </td>
                <td data-label={t('主な用途', 'Primary Application')} className="px-3 py-2">
                  {t('変位法・マトリックス法・FEM の基盤', 'Displacement method, Matrix & FEM')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3 py-2 font-semibold whitespace-nowrap">
                  {t('カステリアーノの第2定理／最小仕事', "Castigliano's 2nd / Least Work")}
                </th>
                <td data-label={t('基本変数', 'Primary Variable')} className="px-3 py-2">
                  <MathFormula math="\mathbf{P},\; X" /> ({t('荷重・余力', 'Forces & redundants')})
                </td>
                <td data-label={t('数式表現', 'Mathematical Form')} className="px-3 py-2">
                  <MathFormula math="\partial U/\partial P_i = \delta_i,\; \partial U/\partial X = 0" />
                </td>
                <td data-label={t('主な用途', 'Primary Application')} className="px-3 py-2">
                  {t('不静定構造物の余力決定・たわみ計算', 'Solving statically indeterminate forces')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {t(
                '2. 想像：不静定梁の最小仕事シミュレーター（一端固定・他端ローラー）',
                '2. Visualize: Principle of Least Work on a Propped Cantilever'
              )}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              <MathText
                text={t(
                  '試行反力 $R_B$ を動かすと B端の適合条件誤差 $\\delta_B = \\partial U/\\partial R_B$ とひずみエネルギー $U(R_B)$ が変化し、最小値で厳密解と一致します。',
                  'Vary trial reaction $R_B$ to see how compatibility gap $\\delta_B = \\partial U/\\partial R_B$ vanishes right at the minimum of strain energy $U(R_B)$.'
                )}
              />
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTrialRb(round2(res.exactRb))}
            className="interactive-btn rounded-lg bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <MathText text={t('最小仕事解 $R_B^*$ に合わせる', 'Snap to Exact Least-Work $R_B^*$')} />
          </button>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="simulator-controls lg:col-span-4 app-surface-subtle rounded-xl p-4 space-y-3.5">
            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
              {t('不静定梁＆試行余力パラメータ', 'Beam & Trial Redundant')}
            </h3>
            <SliderInput
              label={t('試行ローラー反力', 'Trial Roller Reaction')}
              symbol="RBtrial"
              symbolTex="R_{B,\\text{trial}}"
              unit="kN"
              value={safeTrial}
              min={0}
              max={maxTrialSlider}
              step={0.5}
              onChange={setTrialRb}
            />
            <SliderInput
              label={t('スパン長', 'Span')}
              symbol="L"
              symbolTex="L"
              unit="m"
              value={span}
              min={4}
              max={12}
              step={1}
              onChange={(nextL) => {
                setSpan(nextL);
                if (loadPosA >= nextL) setLoadPosA(nextL - 1);
              }}
            />
            <SliderInput
              label={t('等分布荷重', 'UDL')}
              symbol="w"
              symbolTex="w"
              unit="kN/m"
              value={udl}
              min={0}
              max={30}
              step={1}
              onChange={setUdl}
            />
            <SliderInput
              label={t('集中荷重', 'Point Load')}
              symbol="P"
              symbolTex="P"
              unit="kN"
              value={pointLoad}
              min={0}
              max={80}
              step={2}
              onChange={setPointLoad}
            />
            <SliderInput
              label={t('集中荷重位置', 'Load Position')}
              symbol="a"
              symbolTex="a"
              unit="m"
              value={safeA}
              min={1}
              max={span - 1}
              step={0.5}
              onChange={setLoadPosA}
            />
            <SliderInput
              label={t('曲げ剛性', 'Flexural Rigidity')}
              symbol="EI"
              symbolTex="EI"
              unit="kN·m²"
              value={ei}
              min={2000}
              max={40000}
              step={1000}
              onChange={setEi}
            />
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-xs font-bold">
                {t('1自由度ばね（第1定理・全ポテンシャル）', '1-DOF Spring (1st Theorem / Π)')}
              </div>
              <SliderInput
                label={t('仮想変位 u (k=2000, P=40)', 'Trial u (k=2000, P=40)')}
                symbol="u"
                symbolTex="u"
                unit="mm"
                value={springU}
                min={0}
                max={40}
                step={1}
                onChange={setSpringU}
              />
              <div className="text-xs app-text-muted font-mono-num">
                <MathFormula
                  math={`\\Pi = ${round2(pot1d.totalPotentialJ)}\\text{ J}\\; (\\text{min } ${round2(pot1d.minTotalPotentialJ)}\\text{ J @ } u^*=${round2(pot1d.uExactMm)}\\text{ mm})`}
                />
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8 space-y-4 min-w-0">
            {/* SVG 1: Propped Cantilever BMD Comparison */}
            <div className="app-surface-subtle rounded-xl p-3">
              <svg
                viewBox="0 0 640 260"
                className="w-full h-auto"
                role="img"
                aria-label={t('一端固定・他端ローラー梁の曲げモーメント図比較（下側引張正）', 'Propped cantilever BMD comparison (tension-side positive)')}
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
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('BMD 比較（下側引張正）：厳密解 R_B* vs 試行 R_{B,trial}', 'BMD Comparison (Tension-Side +): Exact R_B* vs Trial R_B')}
                />

                {/* Fixed wall at A and roller at B */}
                <line x1={xL} y1={yBeam - 22} x2={xL} y2={yBeam + 22} stroke="var(--text-primary)" strokeWidth="4" />
                <polygon points={`${xR},${yBeam + 2} ${xR - 8},${yBeam + 14} ${xR + 8},${yBeam + 14}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.6" />
                <circle cx={xR} cy={yBeam + 18} r="3.2" fill="none" stroke="var(--text-primary)" strokeWidth="1.4" />

                {/* BMD Exact fill + curve */}
                <path d={bmdExactFill} fill="var(--diagram-blue-fill)" />
                <path d={bmdExactPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />
                {/* BMD Trial dashed curve */}
                <path d={bmdTrialPath} fill="none" stroke="var(--diagram-amber)" strokeWidth="2" strokeDasharray="5 3" />

                {/* Beam centerline */}
                <line x1={xL} y1={yBeam} x2={xR} y2={yBeam} stroke="var(--text-primary)" strokeWidth="2.5" />

                {res.pointLoad > 0 && (
                  <>
                    <line
                      x1={xOf(res.loadPosA)}
                      y1={yBeam - 34}
                      x2={xOf(res.loadPosA)}
                      y2={yBeam - 4}
                      stroke="var(--diagram-red)"
                      strokeWidth="2.2"
                      markerEnd={`url(#${arrowRedId})`}
                    />
                    <SvgMathText
                      x={clampNum(xOf(res.loadPosA), 140, 500)}
                      y={66}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="var(--diagram-red)"
                      text={`P=${res.pointLoad}kN (a=${round2(res.loadPosA)}m)`}
                    />
                  </>
                )}

                <SvgMathText
                  x={72}
                  y={44}
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-blue)"
                  text={`M_A*=${round2(res.exactMa)} kN·m`}
                />
                <SvgMathText
                  x={568}
                  y={44}
                  textAnchor="end"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-amber)"
                  text={`R_B*=${round2(res.exactRb)} kN | δ_B=${round2(res.trialDeltaBMm)} mm`}
                />

                <rect x="44" y="226" width="552" height="24" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                <SvgMathText
                  x={320}
                  y={242}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('実線(青): 厳密解 BMD | 破線(橙): 試行反力 BMD | 固定端は上側引張(負)', 'Solid Blue: Exact BMD | Dashed Amber: Trial BMD | Hogging drawn upward')}
                />
              </svg>
            </div>

            {/* SVG 2: Strain Energy U(RB) Parabola */}
            <div className="app-surface-subtle rounded-xl p-3">
              <svg
                viewBox="0 0 640 232"
                className="w-full h-auto"
                role="img"
                aria-label={t('余力 R_B に対するひずみエネルギー U(R_B) の放物線と最小点', 'Strain energy parabola U(RB) showing minimum at exact reaction')}
              >
                <SvgMathText
                  x={320}
                  y={22}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('最小仕事の原理：ひずみエネルギー U(R_B) の極小点 = 厳密解', 'Principle of Least Work: Minimum of U(R_B) = Exact Solution')}
                />

                {/* Axes */}
                <line x1={uxL} y1={uyBot} x2={uxR} y2={uyBot} stroke="var(--border-control)" strokeWidth="1.5" />
                <line x1={uxL} y1={uyTop} x2={uxL} y2={uyBot} stroke="var(--border-control)" strokeWidth="1.5" />

                {/* Exact RB vertical marker */}
                <line
                  x1={xCurveOf(res.exactRb)}
                  y1={uyTop}
                  x2={xCurveOf(res.exactRb)}
                  y2={uyBot}
                  stroke="var(--diagram-emerald)"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />

                {/* Parabola */}
                <path d={uCurvePath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.6" />

                {/* Exact minimum point */}
                <circle
                  cx={xCurveOf(res.exactRb)}
                  cy={yCurveOf(res.minStrainEnergyKJ)}
                  r="5"
                  fill="var(--diagram-emerald)"
                />

                {/* Trial marker */}
                <circle
                  cx={xCurveOf(res.trialRb)}
                  cy={yCurveOf(res.trialStrainEnergyKJ)}
                  r="5.5"
                  fill="var(--diagram-amber)"
                  stroke="var(--surface-card)"
                  strokeWidth="1.5"
                />

                <SvgMathText
                  x={320}
                  y={42}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-amber)"
                  text={`Trial: R_B=${round2(res.trialRb)} kN -> U=${round3(res.trialStrainEnergyKJ)} kJ, dU/dR_B=${round2(res.trialDeltaBMm)} mm`}
                />

                <SvgMathText x={uxL} y={188} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text="0" />
                <SvgMathText
                  x={clampNum(xCurveOf(res.exactRb), 160, 480)}
                  y={188}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`R_B*=${round2(res.exactRb)} kN`}
                />
                <SvgMathText x={uxR} y={188} textAnchor="end" fontSize="10" fill="var(--text-muted)" text={`R_B=${round2(maxXCurve)}`} />

                <rect x="44" y="198" width="552" height="24" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                <SvgMathText
                  x={320}
                  y={214}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`U_{min}(R_B*) = ${round3(res.minStrainEnergyKJ)} kJ  |  dU/dR_B(R_B*) = 0`}
                />
              </svg>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">
                  <MathText text={t('最小仕事の厳密解 $R_B^*$', 'Exact Redundant $R_B^*$')} />
                </div>
                <div className="text-base font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                  <MathFormula math={`R_B^* = ${round2(res.exactRb)}\\text{ kN}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">
                  <MathText text={t('固定端反力 $R_A^*$ と $M_A^*$', 'Fixed Reactions $R_A^*, M_A^*$')} />
                </div>
                <div className="text-sm font-bold font-mono-num text-blue-700 dark:text-blue-400 mt-0.5">
                  <MathFormula math={`R_A^*=${round2(res.exactRa)}\\text{ kN},\\; M_A^*=${round2(res.exactMa)}\\text{ kN}\\cdot\\text{m}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">
                  <MathText text={t('試行反力での適合誤差 $\\delta_B$', 'Compatibility Error $\\delta_B$')} />
                </div>
                <div className="text-base font-bold font-mono-num text-amber-700 dark:text-amber-400 mt-0.5">
                  <MathFormula math={`\\delta_B = ${round2(res.trialDeltaBMm)}\\text{ mm}`} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第4章の演習', 'Chapter 4 Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
