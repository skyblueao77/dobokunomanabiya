import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  calculateInfluenceLine,
  calculateReciprocalBeam,
  clampNum,
  round2,
  round3,
  type InfluenceTarget,
} from '../../utils/structuralEnergyPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface EnergyCh3Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const EnergyCh3ReciprocalInfluence: React.FC<EnergyCh3Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const uid = useId();
  const arrowRedId = `${uid}-red`;
  const arrowBlueId = `${uid}-blue`;

  // Reciprocal theorem state
  const [x1, setX1] = useState(3.0);
  const [x2, setX2] = useState(7.0);
  const [recP1, setRecP1] = useState(20);
  const [recP2, setRecP2] = useState(30);

  // Influence line state
  const [span, setSpan] = useState(10);
  const [target, setTarget] = useState<InfluenceTarget>('MC');
  const [sectionXc, setSectionXc] = useState(4.0);
  const [loadPosX, setLoadPosX] = useState(4.0);
  const [loadP1, setLoadP1] = useState(50);
  const [loadP2, setLoadP2] = useState(30);
  const [axleDist, setAxleDist] = useState(2.5);
  const [liveUdl, setLiveUdl] = useState(0);

  const safeX1 = clampNum(x1, 1.0, span - 1.0);
  const safeX2 = clampNum(x2, 1.0, span - 1.0);
  const safeXc = clampNum(sectionXc, 1.0, span - 1.0);
  const safePosX = clampNum(loadPosX, 0, span);

  const rec = useMemo(
    () =>
      calculateReciprocalBeam({
        span,
        ei: 8000,
        x1: safeX1,
        x2: safeX2,
        p1: recP1,
        p2: recP2,
      }),
    [span, safeX1, safeX2, recP1, recP2]
  );

  const inf = useMemo(
    () =>
      calculateInfluenceLine({
        span,
        target,
        sectionXc: safeXc,
        loadPosX: safePosX,
        loadP1,
        loadP2,
        axleDist,
        liveUdl,
      }),
    [span, target, safeXc, safePosX, loadP1, loadP2, axleDist, liveUdl]
  );

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'energy-ch3-q1',
        title: t(
          '問1：ベッティの相反定理を用いたたわみの算定',
          "Q1: Deflection via Betti's Reciprocal Theorem"
        ),
        category: t('相反定理', 'Reciprocal Theorem'),
        statement: t(
          '線形弾性梁において、点 A に下向き荷重 $P_1 = 20$ kN を作用させたとき点 B の下向き変位が $\\delta_{BA} = 6.0$ mm であった。次に点 B にのみ下向き荷重 $P_2 = 30$ kN を作用させたとき、点 A に生じる下向き変位 $\\delta_{AB}$ (mm) を求めよ。',
          'On a linear elastic beam, a downward force $P_1 = 20$ kN at point A causes a downward deflection $\\delta_{BA} = 6.0$ mm at point B. When only a downward force $P_2 = 30$ kN acts at point B, find the downward deflection $\\delta_{AB}$ (mm) at point A.'
        ),
        mathContext: 'P_1 \\delta_{AB} = P_2 \\delta_{BA}',
        kind: 'numeric',
        expectedValue: 9.0,
        tolerance: 0.05,
        unit: 'mm',
        inputHint: t('例: 9.0', 'e.g. 9.0'),
        hint: t(
          'ベッティの相反定理 $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$ に $P_1 = 20$ kN、$P_2 = 30$ kN、$\\delta_{BA} = 6.0$ mm を代入します。',
          'Substitute $P_1 = 20$ kN, $P_2 = 30$ kN, and $\\delta_{BA} = 6.0$ mm into $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$.'
        ),
        steps: [
          {
            label: t('ベッティの相反定理の式を立てる', "Write Betti's reciprocal work equality"),
            math: '20 \\times \\delta_{AB} = 30 \\times 6.0',
          },
          {
            label: t('$\\delta_{AB}$ について解く', 'Solve for $\\delta_{AB}$'),
            math: '\\delta_{AB} = \\frac{30 \\times 6.0}{20} = 9.0\\text{ mm}',
          },
        ],
        answerSummary: '$\\delta_{AB} = 9.0\\text{ mm}$',
        onApplyPreset: () => {
          setSpan(10);
          setX1(2.5);
          setX2(7.0);
          setRecP1(20);
          setRecP2(30);
        },
      },
      {
        id: 'energy-ch3-q2',
        title: t(
          '問2：曲げモーメント影響線を用いた移動荷重最大値の算定',
          'Q2: Maximum Bending Moment Using an Influence Line'
        ),
        category: t('影響線と移動荷重', 'Influence Lines'),
        statement: t(
          'スパン $L = 10$ m の単純梁において、左端から $x_C = 4$ m の断面 C を考える。この梁上を単独集中荷重 $P = 50$ kN が移動するとき、断面 C に生じる最大曲げモーメント $M_{C,\\max}$ (kN·m) を影響線の縦距から求めよ（等分布荷重 $w = 0$）。',
          'Consider section C at $x_C = 4$ m on a simply supported beam of span $L = 10$ m. A single moving point load $P = 50$ kN crosses the span ($w = 0$). Using the influence line ordinate for $M_C$, find the maximum bending moment $M_{C,\\max}$ (kN·m).'
        ),
        mathContext: 'I_{M_C}(x_C) = \\frac{x_C (L - x_C)}{L},\\quad M_{C,\\max} = P \\cdot I_{M_C}(x_C)',
        kind: 'numeric',
        expectedValue: 120,
        tolerance: 0.5,
        unit: 'kN·m',
        inputHint: t('例: 120', 'e.g. 120'),
        hint: t(
          '$M_C$ の影響線は $x = x_C = 4$ m で頂点 $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m をとる三角形です。',
          'The influence line for $M_C$ peaks at $x = x_C = 4$ m with ordinate $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m.'
        ),
        steps: [
          {
            label: t('影響線の最大縦距を求める', 'Compute peak influence ordinate at $x = x_C$'),
            math: 'I_{M_C}(4) = \\frac{4 \\times (10 - 4)}{10} = 2.4\\text{ m}',
          },
          {
            label: t('移動集中荷重を頂点位置に載荷する', 'Place the moving load at the peak ordinate'),
            math: 'M_{C,\\max} = 50 \\times 2.4 = 120\\text{ kN}\\cdot\\text{m}',
          },
        ],
        answerSummary: '$M_{C,\\max} = 120\\text{ kN}\\cdot\\text{m}$',
        onApplyPreset: () => {
          setSpan(10);
          setTarget('MC');
          setSectionXc(4);
          setLoadPosX(4);
          setLoadP1(50);
          setLoadP2(0);
          setLiveUdl(0);
        },
      },
    ],
    [t]
  );

  // Reciprocal beam SVG coordinates (viewBox 0 0 640 245)
  const rxL = 68;
  const rxR = 572;
  const rW = rxR - rxL;
  const xRecOf = (xm: number) => rxL + (xm / rec.span) * rW;
  const maxRecV = Math.max(
    1,
    ...rec.curveState1Mm.map((p) => p.vMm),
    ...rec.curveState2Mm.map((p) => p.vMm)
  );
  const rScale = 26 / maxRecV;
  const yRow1 = 68;
  const yRow2 = 158;

  const recPath1 = rec.curveState1Mm
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xRecOf(p.x).toFixed(1)} ${(yRow1 + p.vMm * rScale).toFixed(1)}`)
    .join(' ');
  const recPath2 = rec.curveState2Mm
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xRecOf(p.x).toFixed(1)} ${(yRow2 + p.vMm * rScale).toFixed(1)}`)
    .join(' ');

  // Influence line SVG coordinates (viewBox 0 0 640 290)
  const ixL = 68;
  const ixR = 572;
  const iW = ixR - ixL;
  const xInfOf = (xm: number) => ixL + (xm / inf.span) * iW;
  const yBeam = 78;
  const yZero = 196;
  const maxAbsOrd = Math.max(1, ...inf.points.map((p) => Math.abs(p.ordinate)));
  const yInfOf = (ord: number) => yZero - (ord / maxAbsOrd) * 54;

  const infPolyline = inf.points
    .map((p) => `${xInfOf(p.x).toFixed(1)},${yInfOf(p.ordinate).toFixed(1)}`)
    .join(' ');
  const infPolygon = `${xInfOf(0).toFixed(1)},${yZero} ${infPolyline} ${xInfOf(inf.span).toFixed(1)},${yZero}`;

  const xAxle1 = xInfOf(inf.loadPosX);
  const xAxle2 = inf.axle2PosX !== null ? xInfOf(inf.axle2PosX) : null;
  const axle1LabelX = clampNum(xAxle1, 86, 554);
  const axle2LabelX =
    xAxle2 !== null
      ? Math.abs(xAxle1 - xAxle2) < 92
        ? clampNum(xAxle2 - 40, 68, 520)
        : clampNum(xAxle2, 86, 554)
      : 0;

  const targetUnit = target === 'MC' ? 'kN·m' : 'kN';
  const targetOrdUnit = target === 'MC' ? 'm' : '-';
  const targetSymbol = target === 'RA' ? 'R_A' : target === 'VC' ? 'V_C' : 'M_C';

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：マクスウェル・ベッティの相反定理と影響線の原理',
              '1. Understand: Maxwell–Betti Reciprocal Theorem & Influence Lines'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：相反定理と影響線', 'Chapter 3: Reciprocal & Influence Lines')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                'ベッティの相反定理とマクスウェルの対称性',
                "Betti's Reciprocal Work & Maxwell's Symmetry"
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  In any linear elastic structure, the virtual work done by force system{' '}
                  <MathFormula math="\mathbf{P}^{(1)}" /> riding through displacements caused by{' '}
                  <MathFormula math="\mathbf{P}^{(2)}" /> equals the reverse work. Setting{' '}
                  <MathFormula math="P_1 = P_2 = 1" /> yields flexibility symmetry{' '}
                  <MathFormula math="\delta_{12} = \delta_{21}" /> (used directly in the stiffness matrix!).
                </>
              ) : (
                <>
                  線形弾性体では、荷重系 1 が「荷重系 2 による変位」の上でする仮想仕事と、荷重系 2 が
                  「荷重系 1 による変位」の上でする仮想仕事が等しくなります。特に単位荷重とすれば柔軟係数（たわみ性行列）の対称性{' '}
                  <MathFormula math="\delta_{12} = \delta_{21}" /> が導かれます。
                </>
              )}
            </p>
            <MathFormula wrap math={`P_1\\,\\delta_{12} = P_2\\,\\delta_{21},\\qquad \\delta_{12} = \\delta_{21}\\;(\\text{${isEn ? 'Maxwell' : 'マクスウェル'}})`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                '影響線 (Influence Line) と移動荷重の重ね合わせ',
                'Influence Lines & Moving-Load Superposition'
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  An influence line <MathFormula math="I(x)" /> plots a fixed section&apos;s response
                  (<MathFormula math="R_A, V_C, M_C" />) as a unit load <MathFormula math="P=1" /> moves
                  across <MathFormula math="x \in [0, L]" />. Unlike SFD/BMD (fixed loads, varying{' '}
                  <MathFormula math="x" />), an influence line holds the section fixed and varies the load
                  position!
                </>
              ) : (
                <>
                  影響線 <MathFormula math="I(x)" /> は、単位移動荷重 <MathFormula math="P = 1" /> の位置{' '}
                  <MathFormula math="x" /> に対する着目断面（支点反力・せん断力・曲げモーメント）の変化を表します。複数の軸重{' '}
                  <MathFormula math="P_k" /> と等分布活荷重 <MathFormula math="q" /> は縦距と面積の積で重ね合わせられます。
                </>
              )}
            </p>
            <MathFormula wrap math={`R(x_{P1}) = \\sum_k P_k\\, I(x_k) + q \\int_{\\text{loaded}} I(x)\\,dx`} />
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {t(
                '2. 想像：相反定理（A↔B）＆移動荷重・影響線シミュレーター',
                '2. Visualize: Reciprocal Beam (A↔B) & Moving-Load Influence Simulator'
              )}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              {t(
                '相反性の数値一致を確かめつつ、移動する2軸車両荷重による最大断面力を探索します。',
                'Verify Betti/Maxwell equality while exploring maximum responses under a moving 2-axle truck.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('影響線の対象断面力', 'Select influence line target')}>
            {(
              [
                { id: 'RA', label: t('支点反力 R_A', 'Reaction R_A') },
                { id: 'VC', label: t('せん断力 V_C', 'Shear V_C') },
                { id: 'MC', label: t('曲げモーメント M_C', 'Moment M_C') },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-pressed={target === btn.id}
                onClick={() => setTarget(btn.id)}
                className={`interactive-btn rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  target === btn.id
                    ? 'bg-blue-700 text-white border-blue-800 dark:border-blue-500'
                    : 'app-surface-subtle'
                }`}
              >
                <MathText
                  text={
                    btn.id === 'RA'
                      ? t('支点反力 $R_A$', 'Reaction $R_A$')
                      : btn.id === 'VC'
                        ? t('せん断力 $V_C$', 'Shear $V_C$')
                        : t('曲げモーメント $M_C$', 'Moment $M_C$')
                  }
                />
              </button>
            ))}
          </div>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="simulator-controls lg:col-span-4 app-surface-subtle rounded-xl p-4 space-y-3.5">
            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
              {t('影響線・移動荷重パラメータ', 'Influence Line & Moving Load')}
            </h3>
            <SliderInput
              label={t('スパン長', 'Span')}
              symbol="L"
              symbolTex="L"
              unit="m"
              value={span}
              min={6}
              max={16}
              step={1}
              onChange={(nextL) => {
                setSpan(nextL);
                if (sectionXc >= nextL) setSectionXc(nextL - 1);
                if (loadPosX > nextL) setLoadPosX(nextL);
                if (x1 >= nextL) setX1(nextL - 1);
                if (x2 >= nextL) setX2(nextL - 1);
              }}
            />
            {target !== 'RA' && (
              <SliderInput
                label={t('着目断面位置', 'Section Position')}
                symbol="xC"
                symbolTex="x_C"
                unit="m"
                value={safeXc}
                min={1}
                max={span - 1}
                step={0.5}
                onChange={setSectionXc}
              />
            )}
            <SliderInput
              label={t('前輪位置', 'Front Axle Pos')}
              symbol="xP"
              symbolTex="x_{P1}"
              unit="m"
              value={safePosX}
              min={0}
              max={span}
              step={0.5}
              onChange={setLoadPosX}
            />
            <SliderInput
              label={t('前輪荷重', 'Front Axle Load')}
              symbol="P1"
              symbolTex="P_1"
              unit="kN"
              value={loadP1}
              min={10}
              max={100}
              step={5}
              onChange={setLoadP1}
            />
            <SliderInput
              label={t('後輪荷重', 'Rear Axle Load')}
              symbol="P2"
              symbolTex="P_2"
              unit="kN"
              value={loadP2}
              min={0}
              max={100}
              step={5}
              onChange={setLoadP2}
            />
            <SliderInput
              label={t('軸間距離', 'Axle Spacing')}
              symbol="d"
              symbolTex="d"
              unit="m"
              value={axleDist}
              min={1}
              max={4}
              step={0.5}
              onChange={setAxleDist}
            />
            <SliderInput
              label={t('全スパン等分布活荷重', 'Live UDL')}
              symbol="q"
              symbolTex="q"
              unit="kN/m"
              value={liveUdl}
              min={0}
              max={20}
              step={1}
              onChange={setLiveUdl}
            />

            <h3 className="text-sm font-bold border-b border-[var(--border-subtle)] pt-2 pb-1.5">
              {t('相反定理 載荷点設定', 'Reciprocal Points A ↔ B')}
            </h3>
            <SliderInput
              label={t('点 A の位置', 'Point A Position')}
              symbol="x1"
              symbolTex="x_1"
              unit="m"
              value={safeX1}
              min={1}
              max={span - 1}
              step={0.5}
              onChange={setX1}
            />
            <SliderInput
              label={t('点 B の位置', 'Point B Position')}
              symbol="x2"
              symbolTex="x_2"
              unit="m"
              value={safeX2}
              min={1}
              max={span - 1}
              step={0.5}
              onChange={setX2}
            />
            <SliderInput
              label={t('状態1 荷重', 'State 1 Load')}
              symbol="P1*"
              symbolTex="P_1"
              unit="kN"
              value={recP1}
              min={10}
              max={80}
              step={5}
              onChange={setRecP1}
            />
            <SliderInput
              label={t('状態2 荷重', 'State 2 Load')}
              symbol="P2*"
              symbolTex="P_2"
              unit="kN"
              value={recP2}
              min={10}
              max={80}
              step={5}
              onChange={setRecP2}
            />
          </aside>

          <div className="lg:col-span-8 space-y-4 min-w-0">
            {/* SVG A: Maxwell-Betti Reciprocity */}
            <div className="app-surface-subtle rounded-xl p-3">
              <svg
                viewBox="0 0 640 245"
                className="w-full h-auto"
                role="img"
                aria-label={t('マクスウェル・ベッティの相反定理の可視化図', 'Maxwell-Betti reciprocal theorem beam visualization')}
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
                  y={20}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('相反定理：状態1 (Aに載荷) と 状態2 (Bに載荷)', 'Reciprocal Beam: State 1 (Load at A) vs State 2 (Load at B)')}
                />

                {/* Row 1: Load P1 at x1, measure v21 at x2 */}
                <line x1={rxL} y1={yRow1} x2={rxR} y2={yRow1} stroke="var(--diagram-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
                <path d={recPath1} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />
                <line
                  x1={xRecOf(rec.x1)}
                  y1={yRow1 - 24}
                  x2={xRecOf(rec.x1)}
                  y2={yRow1 - 4}
                  stroke="var(--diagram-red)"
                  strokeWidth="2.2"
                  markerEnd={`url(#${arrowRedId})`}
                />
                <SvgMathText
                  x={clampNum(xRecOf(rec.x1), 110, 530)}
                  y={38}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-red)"
                  text={`P_1=${rec.p1}kN @ x_1=${round2(rec.x1)}m`}
                />
                <circle
                  cx={xRecOf(rec.x2)}
                  cy={yRow1 + rec.v21Mm * rScale}
                  r="4"
                  fill="var(--diagram-emerald)"
                />
                <SvgMathText
                  x={clampNum(xRecOf(rec.x2), 115, 525)}
                  y={108}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`v_{21}=${round2(rec.v21Mm)}mm (δ_{21}=${round3(rec.delta21MmPerKn)})`}
                />

                {/* Row 2: Load P2 at x2, measure v12 at x1 */}
                <line x1={rxL} y1={yRow2} x2={rxR} y2={yRow2} stroke="var(--diagram-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
                <path d={recPath2} fill="none" stroke="var(--diagram-teal)" strokeWidth="2.4" />
                <line
                  x1={xRecOf(rec.x2)}
                  y1={yRow2 - 24}
                  x2={xRecOf(rec.x2)}
                  y2={yRow2 - 4}
                  stroke="var(--diagram-blue)"
                  strokeWidth="2.2"
                  markerEnd={`url(#${arrowBlueId})`}
                />
                <SvgMathText
                  x={clampNum(xRecOf(rec.x2), 110, 530)}
                  y={128}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-blue)"
                  text={`P_2=${rec.p2}kN @ x_2=${round2(rec.x2)}m`}
                />
                <circle
                  cx={xRecOf(rec.x1)}
                  cy={yRow2 + rec.v12Mm * rScale}
                  r="4"
                  fill="var(--diagram-emerald)"
                />
                <SvgMathText
                  x={clampNum(xRecOf(rec.x1), 115, 525)}
                  y={198}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`v_{12}=${round2(rec.v12Mm)}mm (δ_{12}=${round3(rec.delta12MmPerKn)})`}
                />

                <rect x="44" y="212" width="552" height="24" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                <SvgMathText
                  x={320}
                  y={228}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={`Betti: P_1 v_{12} = ${round2(rec.bettiWork12Nm)} N·m  =  P_2 v_{21} = ${round2(rec.bettiWork21Nm)} N·m`}
                />
              </svg>
            </div>

            {/* SVG B: Influence Line & 2-Axle Moving Load */}
            <div className="app-surface-subtle rounded-xl p-3">
              <svg
                viewBox="0 0 640 290"
                className="w-full h-auto"
                role="img"
                aria-label={t('単純梁の影響線と2軸移動荷重の図解', 'Simply supported beam influence line and 2-axle moving load')}
              >
                {/* Live UDL strip */}
                {inf.liveUdl > 0 && (
                  <rect
                    x={ixL}
                    y={yBeam - 14}
                    width={iW}
                    height="14"
                    fill="var(--diagram-blue-fill)"
                    stroke="var(--diagram-blue)"
                    strokeWidth="1"
                  />
                )}

                {/* Beam + supports */}
                <line x1={ixL} y1={yBeam} x2={ixR} y2={yBeam} stroke="var(--text-primary)" strokeWidth="3" />
                <polygon points={`${ixL},${yBeam + 2} ${ixL - 8},${yBeam + 14} ${ixL + 8},${yBeam + 14}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
                <polygon points={`${ixR},${yBeam + 2} ${ixR - 8},${yBeam + 14} ${ixR + 8},${yBeam + 14}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />

                {/* Section xC marker */}
                {target !== 'RA' && (
                  <>
                    <line
                      x1={xInfOf(inf.sectionXc)}
                      y1={yBeam - 6}
                      x2={xInfOf(inf.sectionXc)}
                      y2={yZero + 42}
                      stroke="var(--diagram-amber)"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <SvgMathText
                      x={clampNum(xInfOf(inf.sectionXc), 72, 568)}
                      y={104}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="var(--diagram-amber)"
                      text={`x_C=${round2(inf.sectionXc)}m`}
                    />
                  </>
                )}

                {/* Moving Truck Axle 1 & Axle 2 */}
                <line
                  x1={xAxle1}
                  y1={yBeam - 34}
                  x2={xAxle1}
                  y2={yBeam - 4}
                  stroke="var(--diagram-red)"
                  strokeWidth="2.4"
                  markerEnd={`url(#${arrowRedId})`}
                />
                <SvgMathText
                  x={axle1LabelX}
                  y={20}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-red)"
                  text={`P_1=${inf.loadP1}kN (${round2(inf.loadPosX)}m)`}
                />

                {xAxle2 !== null && inf.loadP2 > 0 && (
                  <>
                    <line
                      x1={xAxle2}
                      y1={yBeam - 22}
                      x2={xAxle2}
                      y2={yBeam - 4}
                      stroke="var(--diagram-indigo)"
                      strokeWidth="2.2"
                      markerEnd={`url(#${arrowBlueId})`}
                    />
                    <SvgMathText
                      x={axle2LabelX}
                      y={41}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="var(--diagram-indigo)"
                      text={`P_2=${inf.loadP2}kN`}
                    />
                  </>
                )}

                {/* Influence Line Baseline and Shape */}
                <line x1={ixL} y1={yZero} x2={ixR} y2={yZero} stroke="var(--border-control)" strokeWidth="1.4" />
                <polygon points={infPolygon} fill="var(--diagram-teal-fill)" />
                <polyline points={infPolyline} fill="none" stroke="var(--diagram-emerald)" strokeWidth="2.5" />

                {/* Active Ordinate Markers */}
                <circle
                  cx={xAxle1}
                  cy={yInfOf(inf.ordinateAtP1)}
                  r="4.5"
                  fill="var(--diagram-red)"
                />
                {xAxle2 !== null && inf.loadP2 > 0 && (
                  <circle
                    cx={xAxle2}
                    cy={yInfOf(inf.ordinateAtP2)}
                    r="4"
                    fill="var(--diagram-indigo)"
                  />
                )}

                <SvgMathText x={ixL} y={yZero + 52} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text="0" />
                <SvgMathText x={ixR} y={yZero + 52} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`${inf.span} m`} />
                <SvgMathText
                  x={320}
                  y={124}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`I_{${target}}(x_{P1}) = ${round3(inf.ordinateAtP1)} ${targetOrdUnit} | Area = ${round2(inf.influenceArea)}`}
                />

                <rect x="44" y="256" width="552" height="25" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
                <SvgMathText
                  x={320}
                  y={272}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={`${targetSymbol} = ${round2(inf.totalResponse)} ${targetUnit}  |  Max=${round2(inf.maxTotalResponse)} ${targetUnit} (@ x_{P1}=${round2(inf.maxTruckFrontX)}m)`}
                />
              </svg>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('現在位置の断面力', 'Current Response')}</div>
                <div className="text-base font-bold font-mono-num text-blue-700 dark:text-blue-400 mt-0.5">
                  <MathFormula math={`${targetSymbol} = ${round2(inf.totalResponse)}\\text{ ${targetUnit}}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('移動荷重包絡 最大値', 'Envelope Max')}</div>
                <div className="text-base font-bold font-mono-num text-emerald-700 dark:text-emerald-400 mt-0.5">
                  <MathFormula math={`\\max = ${round2(inf.maxTotalResponse)}\\text{ ${targetUnit}}`} />
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                <div className="app-text-muted">{t('移動荷重包絡 最小値', 'Envelope Min')}</div>
                <div className="text-base font-bold font-mono-num text-amber-700 dark:text-amber-400 mt-0.5">
                  <MathFormula math={`\\min = ${round2(inf.minTotalResponse)}\\text{ ${targetUnit}}`} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第3章の演習', 'Chapter 3 Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
