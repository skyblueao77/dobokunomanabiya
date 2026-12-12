import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  calculateRigidVirtualWork,
  clampNum,
  round2,
  type RigidVirtualWorkMode,
} from '../../utils/structuralEnergyPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface EnergyCh1Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const EnergyCh1RigidVirtualWork: React.FC<EnergyCh1Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const uid = useId();
  const arrowRedId = `${uid}-arrow-red`;
  const arrowBlueId = `${uid}-arrow-blue`;
  const arrowEmeraldId = `${uid}-arrow-emerald`;

  const [mode, setMode] = useState<RigidVirtualWorkMode>('moment');
  const [span, setSpan] = useState(8);
  const [loadP, setLoadP] = useState(40);
  const [loadPosA, setLoadPosA] = useState(2);
  const [sectionXc, setSectionXc] = useState(4);
  const [deltaScale, setDeltaScale] = useState(1.0);

  const safeA = clampNum(loadPosA, 0.5, span - 0.5);
  const safeXc = clampNum(sectionXc, 0.5, span - 0.5);

  const res = useMemo(
    () =>
      calculateRigidVirtualWork({
        mode,
        span,
        loadP,
        loadPosA: safeA,
        sectionXc: safeXc,
        deltaScale,
      }),
    [mode, span, loadP, safeA, safeXc, deltaScale]
  );

  // SVG layout coordinates (viewBox 0 0 640 310)
  const xLeft = 64;
  const xRight = 576;
  const beamW = xRight - xLeft;
  const yBeam = 128;
  const xOf = (xm: number) => xLeft + (xm / res.span) * beamW;
  const yScalePx = 58 / Math.max(0.25, res.mechanismAmplitude);

  const xLoadPx = xOf(res.loadPosA);
  const xSecPx = xOf(res.sectionXc);
  const yLoadVirtual = yBeam + res.deltaAtLoadDown * yScalePx;

  const mechPathLeft = res.profileLeft
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(pt.x).toFixed(1)} ${(yBeam + pt.vDown * yScalePx).toFixed(1)}`)
    .join(' ');
  const mechPathRight = res.profileRight
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(pt.x).toFixed(1)} ${(yBeam + pt.vDown * yScalePx).toFixed(1)}`)
    .join(' ');

  // Prevent label collisions at extreme min/max slider settings
  const loadLabelOffset = Math.abs(xLoadPx - xSecPx) < 95 ? -20 : 0;
  const loadTextX = clampNum(xLoadPx, 95, 545);
  const secTextX = clampNum(xSecPx, 95, 545);

  const forceSymbol = mode === 'reaction' ? 'R_A' : mode === 'moment' ? 'M_C' : 'V_C';
  const forceUnit = mode === 'moment' ? 'kN·m' : 'kN';

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'energy-ch1-q1',
        title: t(
          '問1：剛体の仮想仕事による支点反力 $R_A$ の算定',
          'Q1: Support Reaction $R_A$ via Rigid-Body Virtual Work'
        ),
        category: t('仮想仕事（支点反力）', 'Virtual Work (Reactions)'),
        statement: t(
          'スパン $L = 8$ m の単純梁において、左端 A から $a = 2$ m の位置に下向き集中荷重 $P = 40$ kN が作用する。支点 A に上向きの仮想変位 $\\delta_A = 1$ を与えて仮想仕事の原理 $\\delta W = 0$ を立てるとき、支点反力 $R_A$ (kN) を求めよ。',
          'A simply supported beam of span $L = 8$ m carries a downward point load $P = 40$ kN at $a = 2$ m from left support A. Release vertical support A with an upward virtual displacement $\\delta_A = 1$ and apply $\\delta W = 0$ to find $R_A$ (kN).'
        ),
        mathContext: '\\delta W = R_A\\,\\delta_A - P\\,\\delta y_P = 0,\\quad \\delta y_P = \\delta_A\\left(1 - \\frac{a}{L}\\right)',
        kind: 'numeric',
        expectedValue: 30,
        tolerance: 0.1,
        unit: 'kN',
        inputHint: t('例: 30', 'e.g. 30'),
        hint: t(
          '支点 B を回転中心として剛体回転させると、荷重 $P$ の位置の下向き仮想変位（上向きを正とした逆符号）は $\\delta_A (L - a)/L = 1 \\times (8 - 2)/8 = 0.75$ です。',
          'Rotating rigidly about support B gives an upward virtual displacement at $P$ of $\\delta_A (L - a)/L = 1 \\times (8 - 2)/8 = 0.75$.'
        ),
        steps: [
          {
            label: t('荷重点 $x = a$ における仮想変位を求める', 'Compute the virtual displacement at load position $x = a$'),
            math: '\\delta y_{\\text{up}}(a) = \\delta_A \\frac{L - a}{L} = 1 \\times \\frac{8 - 2}{8} = 0.75',
          },
          {
            label: t('仮想仕事式 $\\delta W = 0$ から $R_A$ を解く', 'Solve for $R_A$ from $\\delta W = 0$'),
            math: 'R_A \\cdot 1 - 40 \\times 0.75 = 0 \\implies R_A = 30\\text{ kN}',
          },
        ],
        answerSummary: t('$R_A = 30$ kN', '$R_A = 30$ kN'),
        onApplyPreset: () => {
          setMode('reaction');
          setSpan(8);
          setLoadP(40);
          setLoadPosA(2);
          setDeltaScale(1.0);
        },
      },
      {
        id: 'energy-ch1-q2',
        title: t(
          '問2：仮想ヒンジを用いた曲げモーメント $M_C$ の直接計算',
          'Q2: Bending Moment $M_C$ via a Virtual Hinge Mechanism'
        ),
        category: t('仮想仕事（断面力）', 'Virtual Work (Internal Forces)'),
        statement: t(
          'スパン $L = 6$ m の単純梁の中央断面 $x_C = 3$ m に仮想ヒンジを入れ、相対角 $\\delta\\theta$ を与えた。荷重 $P = 24$ kN が $a = 2$ m の位置に下向きに作用するとき、断面 C の曲げモーメント $M_C$ (kN·m、下側引張正) を求めよ。',
          'A virtual hinge with relative rotation $\\delta\\theta$ is inserted at midspan $x_C = 3$ m of a simply supported beam ($L = 6$ m). A downward point load $P = 24$ kN acts at $a = 2$ m. Find bending moment $M_C$ (kN·m, tension-side positive).'
        ),
        mathContext: '\\delta_C = \\frac{x_C(L - x_C)}{L}\\delta\\theta,\\quad M_C\\,\\delta\\theta = P\\,\\delta y_{\\text{down}}(a)',
        kind: 'numeric',
        expectedValue: 24,
        tolerance: 0.1,
        unit: 'kN·m',
        inputHint: t('例: 24', 'e.g. 24'),
        hint: t(
          'ヒンジの垂下量 $\\delta_C = (3 \\times 3 / 6)\\delta\\theta = 1.5\\,\\delta\\theta$。荷重点 $a = 2$ m は $x_C = 3$ m までの比例配分で $\\delta y(2) = (2/3)\\delta_C = 1.0\\,\\delta\\theta$ となります。',
          'Hinge drop $\\delta_C = (3 \\times 3 / 6)\\delta\\theta = 1.5\\,\\delta\\theta$. By linear interpolation along $[0, 3]$, $\\delta y(2) = (2/3)\\delta_C = 1.0\\,\\delta\\theta$.'
        ),
        steps: [
          {
            label: t('仮想ヒンジの幾何関係から $\\delta_C$ と $\\delta y(a)$ を求める', 'Find hinge drop $\\delta_C$ and load deflection $\\delta y(a)$'),
            math: '\\delta_C = \\frac{3(6 - 3)}{6}\\delta\\theta = 1.5\\,\\delta\\theta,\\quad \\delta y(2) = \\frac{2}{3}\\delta_C = 1.0\\,\\delta\\theta',
          },
          {
            label: t('外力仕事と内力仕事のつり合いから $M_C$ を解く', 'Equate external and internal virtual work'),
            math: 'P\\,\\delta y(2) - M_C\\,\\delta\\theta = 0 \\implies M_C = 24 \\times 1.0 = 24\\text{ kN}\\cdot\\text{m}',
          },
        ],
        answerSummary: '$M_C = 24\\text{ kN}\\cdot\\text{m}$',
        onApplyPreset: () => {
          setMode('moment');
          setSpan(6);
          setLoadP(24);
          setLoadPosA(2);
          setSectionXc(3);
          setDeltaScale(1.0);
        },
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：剛体の仮想仕事の原理とミューラー・ブレスローの機構法',
              '1. Understand: Rigid-Body Virtual Work & Mechanism Method'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第1章：剛体の仮想仕事', 'Chapter 1: Rigid-Body Virtual Work')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              <MathText text={t('仮想変位と仮想仕事 $\\delta W = 0$', 'Virtual Displacement & $\\delta W = 0$')} />
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  A rigid body in equilibrium performs <strong>zero total virtual work</strong> under any
                  small, kinematically admissible virtual displacement field{' '}
                  <MathFormula math="\delta \mathbf{u}" />. Because the displacement is purely geometric
                  and imaginary, real forces stay constant during <MathFormula math="\delta \mathbf{u}" />.
                </>
              ) : (
                <>
                  つり合い状態にある剛体に、幾何学的拘束を満たす任意の微小な<strong>仮想変位</strong>{' '}
                  <MathFormula math="\delta \mathbf{u}" /> を与えたとき、すべての外力と拘束力・内力がなす
                  <strong>仮想仕事の総和はゼロ</strong>になります。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\delta W = \\sum \\mathbf{F}_i \\cdot \\delta \\mathbf{u}_i + \\sum M_j\\,\\delta\\theta_j = 0`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                '求める未知力だけを解放する（1自由度機構）',
                'Release Only the Target Force (1-DOF Mechanism)'
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Instead of solving simultaneous equilibrium equations, release only the target reaction{' '}
                  <MathFormula math="R_A" />, moment <MathFormula math="M_C" />, or shear{' '}
                  <MathFormula math="V_C" /> to form a 1-DOF rigid mechanism. All other reactions remain
                  rigid and do zero virtual work!
                </>
              ) : (
                <>
                  連立つり合い式を解く代わりに、求めたい反力 <MathFormula math="R_A" />・曲げモーメント{' '}
                  <MathFormula math="M_C" />・せん断力 <MathFormula math="V_C" /> の拘束だけをピンやスライドで解放すると、
                  他の未知力は仕事をせず<strong>1本の式で直接算出</strong>できます。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={
                mode === 'reaction'
                  ? `R_A\\,\\delta_A - P\\,\\delta y_{\\text{up}}(a) = 0 \\implies R_A = P\\frac{L - a}{L}`
                  : mode === 'moment'
                    ? `P\\,\\delta y_{\\text{down}}(a) - M_C\\,\\delta\\theta = 0,\\quad \\delta_C = \\frac{x_C(L - x_C)}{L}\\delta\\theta`
                    : `P\\,\\delta y_{\\text{down}}(a) - V_C\\,\\delta_V = 0\\quad (\\delta_L = \\tfrac{x_C}{L}\\delta_V,\\; \\delta_R = \\tfrac{L - x_C}{L}\\delta_V)`
              }
            />
          </div>
        </div>
      </section>

      {/* 2. 想像（インタラクティブ図解シミュレーター） */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {t('2. 想像：仮想機構シミュレーター', '2. Visualize: Virtual Mechanism Simulator')}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              {t(
                'モードを切り替えて、解放した拘束が描く剛体移動と仮想仕事のつり合いを確認します。',
                'Switch target unknown to inspect the rigid-body mechanism and virtual work balance.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('解析対象の選択', 'Select target unknown')}>
            {(
              [
                { id: 'reaction', ja: '支点反力 R_A', en: 'Reaction R_A' },
                { id: 'moment', ja: '曲げモーメント M_C', en: 'Moment M_C' },
                { id: 'shear', ja: 'せん断力 V_C', en: 'Shear V_C' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-pressed={mode === btn.id}
                onClick={() => setMode(btn.id)}
                className={`interactive-btn rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  mode === btn.id
                    ? 'bg-blue-700 text-white border-blue-800 dark:border-blue-500'
                    : 'app-surface-subtle'
                }`}
              >
                <MathText text={btn.id === 'reaction' ? t('支点反力 $R_A$', 'Reaction $R_A$') : btn.id === 'moment' ? t('曲げモーメント $M_C$', 'Moment $M_C$') : t('せん断力 $V_C$', 'Shear $V_C$')} />
              </button>
            ))}
          </div>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="simulator-controls lg:col-span-4 app-surface-subtle rounded-xl p-4 space-y-3.5">
            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
              {t('梁・荷重・機構パラメータ', 'Beam & Mechanism Parameters')}
            </h3>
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
                if (sectionXc >= nextL) setSectionXc(nextL - 1);
              }}
            />
            <SliderInput
              label={t('集中荷重', 'Point Load')}
              symbol="P"
              symbolTex="P"
              unit="kN"
              value={loadP}
              min={5}
              max={80}
              step={1}
              onChange={setLoadP}
            />
            <SliderInput
              label={t('荷重位置', 'Load Position')}
              symbol="a"
              symbolTex="a"
              unit="m"
              value={safeA}
              min={0.5}
              max={span - 0.5}
              step={0.5}
              onChange={setLoadPosA}
            />
            {mode !== 'reaction' && (
              <SliderInput
                label={t('断面位置', 'Cut Section')}
                symbol="xC"
                symbolTex="x_C"
                unit="m"
                value={safeXc}
                min={0.5}
                max={span - 0.5}
                step={0.5}
                onChange={setSectionXc}
              />
            )}
            <SliderInput
              label={t('仮想変位倍率', 'Virtual Scale')}
              symbol="δ"
              symbolTex="\delta"
              unit="-"
              value={deltaScale}
              min={0.2}
              max={1.5}
              step={0.1}
              onChange={setDeltaScale}
            />
          </aside>

          <div className="lg:col-span-8 space-y-4 min-w-0">
            <div className="app-surface-subtle rounded-xl p-3">
              <svg
                viewBox="0 0 640 310"
                className="w-full h-auto"
                role="img"
                aria-label={t(
                  '剛体の仮想仕事による変位機構と仮想仕事量の図解',
                  'Rigid-body virtual displacement mechanism and virtual work diagram'
                )}
              >
                <defs>
                  <marker id={arrowRedId} markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                    <path d="M 0 1 L 8 4 L 0 7 z" fill="var(--diagram-red)" />
                  </marker>
                  <marker id={arrowBlueId} markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                    <path d="M 0 1 L 8 4 L 0 7 z" fill="var(--diagram-blue)" />
                  </marker>
                  <marker id={arrowEmeraldId} markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                    <path d="M 0 1 L 8 4 L 0 7 z" fill="var(--diagram-emerald)" />
                  </marker>
                </defs>

                {/* Title caption */}
                <SvgMathText
                  x={320}
                  y={24}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={
                    mode === 'reaction'
                      ? t('支点 A の仮想変位 (R_A を解放)', 'Virtual Support Lift at A (Release R_A)')
                      : mode === 'moment'
                        ? t('断面 x_C の仮想ヒンジ (M_C を解放)', 'Virtual Hinge at x_C (Release M_C)')
                        : t('断面 x_C の平行すべり機構 (V_C を解放)', 'Parallel Shear Slide at x_C (Release V_C)')
                  }
                />

                {/* Original beam centerline */}
                <line
                  x1={xLeft}
                  y1={yBeam}
                  x2={xRight}
                  y2={yBeam}
                  stroke="var(--diagram-muted)"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />

                {/* Supports A & B */}
                {mode === 'reaction' ? (
                  <>
                    <line
                      x1={xLeft}
                      y1={yBeam + 26}
                      x2={xLeft}
                      y2={yBeam - res.deltaScale * yScalePx + 4}
                      stroke="var(--diagram-emerald)"
                      strokeWidth="2.2"
                      markerEnd={`url(#${arrowEmeraldId})`}
                    />
                    <SvgMathText
                      x={xLeft + 10}
                      y={clampNum(yBeam - res.deltaScale * yScalePx - 10, 44, 118)}
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--diagram-emerald)"
                      text={`R_A (δ_A=${round2(res.deltaScale)})`}
                    />
                  </>
                ) : (
                  <polygon
                    points={`${xLeft},${yBeam + 2} ${xLeft - 10},${yBeam + 18} ${xLeft + 10},${yBeam + 18}`}
                    fill="none"
                    stroke="var(--text-primary)"
                    strokeWidth="1.8"
                  />
                )}

                <polygon
                  points={`${xRight},${yBeam + 2} ${xRight - 10},${yBeam + 16} ${xRight + 10},${yBeam + 16}`}
                  fill="none"
                  stroke="var(--text-primary)"
                  strokeWidth="1.8"
                />
                <circle cx={xRight} cy={yBeam + 20} r="3.5" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />

                <SvgMathText x={xLeft} y={yBeam + 36} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-primary)" text="A (x=0)" />
                <SvgMathText x={xRight} y={yBeam + 36} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-primary)" text={`B (x=${res.span}m)`} />

                {/* Real Point Load P */}
                <line
                  x1={xLoadPx}
                  y1={yBeam - 46}
                  x2={xLoadPx}
                  y2={yBeam - 5}
                  stroke="var(--diagram-red)"
                  strokeWidth="2.6"
                  markerEnd={`url(#${arrowRedId})`}
                />
                <SvgMathText
                  x={loadTextX}
                  y={66 + loadLabelOffset}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--diagram-red)"
                  text={`P = ${res.loadP} kN (a=${round2(res.loadPosA)}m)`}
                />

                {/* Rigid mechanism displaced shape */}
                {mechPathLeft && (
                  <path d={mechPathLeft} fill="none" stroke="var(--diagram-blue)" strokeWidth="3.5" />
                )}
                {mechPathRight && (
                  <path d={mechPathRight} fill="none" stroke="var(--diagram-blue)" strokeWidth="3.5" />
                )}

                {/* Hinge or Shear Cut Marker at xC */}
                {mode === 'moment' && (
                  <>
                    <circle
                      cx={xSecPx}
                      cy={yBeam + res.mechanismAmplitude * yScalePx}
                      r="5.5"
                      fill="var(--surface-card)"
                      stroke="var(--diagram-amber)"
                      strokeWidth="2.4"
                    />
                    <SvgMathText
                      x={secTextX}
                      y={clampNum(yBeam + res.mechanismAmplitude * yScalePx + 24, 150, 260)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--diagram-amber)"
                      text={`x_C=${round2(res.sectionXc)}m, δθ=${round2(res.deltaScale)}`}
                    />
                  </>
                )}

                {mode === 'shear' && (
                  <>
                    <line
                      x1={xSecPx}
                      y1={yBeam - (res.sectionXc / res.span) * res.deltaScale * yScalePx}
                      x2={xSecPx}
                      y2={yBeam + ((res.span - res.sectionXc) / res.span) * res.deltaScale * yScalePx}
                      stroke="var(--diagram-amber)"
                      strokeWidth="2.4"
                      strokeDasharray="3 2"
                    />
                    <SvgMathText
                      x={secTextX}
                      y={246}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="var(--diagram-amber)"
                      text={`x_C=${round2(res.sectionXc)}m, δ_V=${round2(res.deltaScale)}`}
                    />
                  </>
                )}

                {/* Virtual displacement vector at load P */}
                {Math.abs(yLoadVirtual - yBeam) > 2 && (
                  <line
                    x1={xLoadPx}
                    y1={yBeam}
                    x2={xLoadPx}
                    y2={yLoadVirtual}
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.2"
                    markerEnd={`url(#${arrowBlueId})`}
                  />
                )}

                {/* Bottom summary bar */}
                <rect x="44" y="266" width="552" height="32" rx="6" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                <SvgMathText
                  x={320}
                  y={286}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={
                    res.atShearDiscontinuity
                      ? `${forceSymbol}: ${round2(res.shearLeftOfLoad)} -> ${round2(res.shearRightOfLoad)} ${forceUnit} | δW_P + δW_{int} = 0`
                      : `δy_{down}(a)=${round2(res.deltaAtLoadDown)} | ${forceSymbol} = ${round2(res.generalizedForce)} ${forceUnit} | ΣδW = ${round2(res.totalVirtualWork)}`
                  }
                />
              </svg>
            </div>

            {/* Live numerical & equation verification */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('荷重点の仮想仕事', 'External Load Work')}</div>
                <div className="text-base font-bold font-mono-num text-red-700 dark:text-red-400 mt-0.5">
                  <MathFormula math={`\\delta W_P = ${round2(res.externalWorkP)}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('解放力の仮想仕事', 'Released Force Work')}</div>
                <div className="text-base font-bold font-mono-num text-blue-700 dark:text-blue-400 mt-0.5">
                  <MathFormula math={`\\delta W_Q = ${round2(res.unknownForceWork)}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('算定された力 / モーメント', 'Solved Force / Moment')}</div>
                <div className="text-base font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {res.atShearDiscontinuity ? (
                    <MathFormula
                      math={`V_C^- = ${round2(res.shearLeftOfLoad)},\\; V_C^+ = ${round2(res.shearRightOfLoad)}`}
                    />
                  ) : (
                    <MathFormula
                      math={`${forceSymbol} = ${round2(res.generalizedForce)}\\text{ ${forceUnit}}`}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第1章の演習', 'Chapter 1 Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
