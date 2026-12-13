import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import { clampNum, round2, round3, solve1DBarFem } from '../../utils/matrixFemPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface FemCh1Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const FemCh1Formulation: React.FC<FemCh1Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const uid = useId();
  const arrowLoadId = `${uid}-arrow-load`;

  const [length, setLength] = useState(2.0);
  const [areaCm2, setAreaCm2] = useState(4.0);
  const [youngsGPa, setYoungsGPa] = useState(200);
  const [bodyForceB, setBodyForceB] = useState(16);
  const [tipLoadP, setTipLoadP] = useState(20);
  const [numElements, setNumElements] = useState(2);

  const res = useMemo(
    () =>
      solve1DBarFem({
        length,
        areaCm2,
        youngsGPa,
        bodyForceB,
        tipLoadP,
        numElements,
      }),
    [length, areaCm2, youngsGPa, bodyForceB, tipLoadP, numElements]
  );

  // Top Plot (Displacement u_h vs exact u): viewBox 0 0 640 240
  const xL = 68;
  const xR = 592;
  const plotW = xR - xL;
  const xOf = (xm: number) => xL + (xm / res.length) * plotW;

  const maxDisp = Math.max(
    0.05,
    ...res.samples.map((s) => Math.max(Math.abs(s.uFemMm), Math.abs(s.uExactMm)))
  );
  const uTopY = 46;
  const uBotY = 196;
  const uBaseY = uBotY;
  const uScale = (uBotY - uTopY) / (maxDisp * 1.15);
  const yU = (uMm: number) => clampNum(uBaseY - uMm * uScale, 32, 206);

  const uExactPath = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.x).toFixed(1)} ${yU(s.uExactMm).toFixed(1)}`)
    .join(' ');
  const uFemPath = res.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.x).toFixed(1)} ${yU(s.uFemMm).toFixed(1)}`)
    .join(' ');

  // Bottom Plot (Axial stress sigma_h stepped vs exact sigma): viewBox 0 0 640 220
  const maxStress = Math.max(
    5,
    ...res.samples.map((s) => Math.max(Math.abs(s.stressFemMPa), Math.abs(s.stressExactMPa)))
  );
  const sTopY = 38;
  const sBotY = 180;
  const sScale = (sBotY - sTopY) / (maxStress * 1.15);
  const yS = (sig: number) => clampNum(sBotY - sig * sScale, 26, 188);

  const exactSigPath = `M ${xOf(0).toFixed(1)} ${yS(res.samples[0]?.stressExactMPa ?? 0).toFixed(1)} L ${xOf(res.length).toFixed(1)} ${yS(res.samples[res.samples.length - 1]?.stressExactMPa ?? 0).toFixed(1)}`;
  const steppedSigPath = res.elementStressesMPa
    .map((sig, e) => {
      const x1 = xOf(e * res.elementLength).toFixed(1);
      const x2 = xOf((e + 1) * res.elementLength).toFixed(1);
      const y = yS(sig).toFixed(1);
      return `${e === 0 ? `M ${x1} ${y}` : `L ${x1} ${y}`} L ${x2} ${y}`;
    })
    .join(' ');

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'fem-ch1-q1',
        kind: 'numeric',
        category: t('ガラーキン法（1D棒要素）', 'Galerkin Method (1D Bar)'),
        title: t(
          '問1：1次元棒要素 FEM の先端変位（ガラーキン法）',
          'Q1: 1D Bar FEM Tip Displacement via Galerkin Formulation'
        ),
        statement: t(
          '左端固定（$u_1 = 0$）、長さ $L = 2.0\\text{ m}$、断面積 $A = 4.0\\text{ cm}^2$、ヤング率 $E = 200\\text{ GPa}$（$EA = 80\\text{ MN}$）の一様棒を2等分（$L_e = 1.0\\text{ m}$）し、物体力 $b = 0$、右端集中荷重 $P = 30\\text{ kN}$ を作用させる。ガラーキン法により求まる先端変位 $u_3$ (mm) を求めよ。',
          'A fixed-left 1D bar ($u_1 = 0$) of length $L = 2.0\\text{ m}$, area $A = 4.0\\text{ cm}^2$, and $E = 200\\text{ GPa}$ ($EA = 80\\text{ MN}$) is divided into 2 equal linear elements ($L_e = 1.0\\text{ m}$) with $b = 0$ and tip load $P = 30\\text{ kN}$. Find the FEM tip displacement $u_3$ (mm).'
        ),
        mathContext:
          '\\mathbf{k}_e = \\frac{EA}{L_e}\\begin{pmatrix}1 & -1 \\\\ -1 & 1\\end{pmatrix},\\qquad u_3 = \\frac{P L}{EA}',
        expectedValue: 0.75,
        tolerance: 0.01,
        unit: 'mm',
        inputHint: t('例: 0.75', 'e.g. 0.75'),
        hint: t(
          '線形1次元棒要素では集中先端荷重・等分布なしの場合、節点変位は厳密解 $PL/(EA)$ と一致します。単位換算 $80\\text{ MN} = 80{,}000\\text{ kN}$、$\\text{m} \\to \\text{mm}$ に注意してください。',
          'For constant $EA$ and $b = 0$, linear bar elements give exact nodal displacements $u_3 = PL/(EA)$. Watch units: $80\\text{ MN} = 80{,}000\\text{ kN}$ and convert meters to millimeters.'
        ),
        steps: [
          {
            label: t('要素剛性係数 $k_e = EA / L_e$ を計算する', 'Compute element axial stiffness $k_e = EA / L_e$'),
            math: 'EA = 200 \\times 10^6\\text{ kN/m}^2 \\times 4.0 \\times 10^{-4}\\text{ m}^2 = 80{,}000\\text{ kN},\\quad k_e = \\frac{80{,}000}{1.0} = 80{,}000\\text{ kN/m}',
          },
          {
            label: t('境界条件後の剛性方程式を解く', 'Solve reduced stiffness equations after $u_1 = 0$'),
            math: 'u_2 = \\frac{30}{80{,}000} = 0.000375\\text{ m},\\quad u_3 = 2u_2 = 0.00075\\text{ m} = 0.75\\text{ mm}',
          },
        ],
        answerSummary: '$u_3 = 0.75\\text{ mm}$',
        onApplyPreset: () => {
          setLength(2.0);
          setAreaCm2(4.0);
          setYoungsGPa(200);
          setBodyForceB(0);
          setTipLoadP(30);
          setNumElements(2);
        },
      },
      {
        id: 'fem-ch1-q2',
        kind: 'numeric',
        category: t('形状関数と階段状応力', 'Shape Functions & Stepped Stress'),
        title: t(
          '問2：線形要素の一定ひずみ・階段状応力分布の検証',
          'Q2: Piecewise-Constant Element Stress under Body Force'
        ),
        statement: t(
          '問1と同じ棒（$L = 2.0\\text{ m},\\; A = 4.0\\text{ cm}^2,\\; E = 200\\text{ GPa}$、2等分 $L_e = 1.0\\text{ m}$）に、先端荷重 $P = 0$、一様軸方向物体力 $b = 16\\text{ kN/m}$ のみを作用させる。第2要素（$1.0\\text{ m} \\le x \\le 2.0\\text{ m}$）内で一定と評価される軸応力 $\\sigma^{(2)}$ (MPa) を求めよ。',
          'Apply only a uniform axial body force $b = 16\\text{ kN/m}$ ($P = 0$) to the same 2-element bar ($L = 2.0\\text{ m}$, $A = 4.0\\text{ cm}^2$, $E = 200\\text{ GPa}$, $L_e = 1.0\\text{ m}$). Find the constant axial stress $\\sigma^{(2)}$ (MPa) recovered inside Element 2 ($1.0\\le x\\le 2.0\\text{ m}$).'
        ),
        mathContext:
          '\\mathbf{f}_e = \\frac{b L_e}{2}\\begin{pmatrix}1 \\\\ 1\\end{pmatrix},\\qquad \\sigma^{(e)} = E\\mathbf{B}\\mathbf{u}_e = E\\frac{u_{e+1}-u_e}{L_e}',
        expectedValue: 20,
        tolerance: 0.1,
        unit: 'MPa',
        inputHint: t('例: 20.0', 'e.g. 20.0'),
        hint: t(
          '第2要素からの等価節点力は節点2・節点3に各 $bL_e/2 = 8\\text{ kN}$。よって $f_3 = 8\\text{ kN}$ となり、第2要素の平均軸力は $N^{(2)} = 8\\text{ kN}$。$A = 4\\text{ cm}^2 = 400\\text{ mm}^2$ で割ります。',
          'Equivalent nodal load from Element 2 puts $bL_e/2 = 8\\text{ kN}$ at Node 3 ($f_3 = 8\\text{ kN}$). Divide $N^{(2)} = 8\\text{ kN} = 8000\\text{ N}$ by $A = 400\\text{ mm}^2$.'
        ),
        steps: [
          {
            label: t('等価節点力と節点変位差を求める', 'Evaluate consistent nodal force and element stretch'),
            math: 'f_3 = \\frac{16 \\times 1.0}{2} = 8\\text{ kN} \\implies u_3 - u_2 = \\frac{f_3}{k_e} = \\frac{8}{80{,}000} = 1.0\\times 10^{-4}\\text{ m}',
          },
          {
            label: t('構成則 $\\sigma^{(2)} = E\\varepsilon^{(2)}$ を計算する', 'Recover constant element stress $\\sigma^{(2)}$'),
            math: '\\sigma^{(2)} = 200\\times 10^3\\text{ MPa} \\times 1.0\\times 10^{-4} = 20.0\\text{ MPa}',
          },
        ],
        answerSummary: '$\\sigma^{(2)} = 20.0\\text{ MPa}$',
        onApplyPreset: () => {
          setLength(2.0);
          setAreaCm2(4.0);
          setYoungsGPa(200);
          setBodyForceB(16);
          setTipLoadP(0);
          setNumElements(2);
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
              '第1章（トピック10）：有限要素法 定式化（弱形式・ガラーキン法・形状関数）',
              'Ch. 1 (Topic 10): FEM Formulation — Weak Form, Galerkin Method & Shape Functions'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第1章 / 全4章', 'Chapter 1 of 4')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 強形式から弱形式（仮想仕事）へ', '1. From Strong Form to Weak Form')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Multiplying the differential equilibrium equation by test function{' '}
                  <MathFormula math="w(x)" /> with <MathFormula math="w(0) = 0" /> and integrating
                  by parts lowers the required derivative order from 2nd to 1st, producing the
                  virtual work integral directly.
                </>
              ) : (
                <>
                  微分方程式（強形式）に重み関数 <MathFormula math="w(x)" />（<MathFormula math="w(0)=0" />）を掛けて部分積分すると、2階微分が1階微分の積に緩和され、弾性体の仮想仕事の原理と一致する<strong>弱形式</strong>が得られます。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\int_0^L EA\\frac{dw}{dx}\\frac{du}{dx}\\,dx = \\int_0^L w\\,b\\,dx + w(L)P`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 形状関数とひずみ-変位行列 B', '2. Shape Functions & Strain Matrix B')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  On each linear 2-node element, displacement is interpolated via hat functions{' '}
                  <MathFormula math="\mathbf{N}(x) = [1 - \xi,\; \xi]" /> (
                  <MathFormula math="\xi = \bar{x}/L_e" />). Differentiating gives constant{' '}
                  <MathFormula math="\mathbf{B}" /> and element stiffness{' '}
                  <MathFormula math="\mathbf{k}_e = \int \mathbf{B}^\top EA \mathbf{B}\,dx" />.
                </>
              ) : (
                <>
                  線形2節点要素内を形状関数 <MathFormula math="\mathbf{N} = [1-\xi,\; \xi]" />（
                  <MathFormula math="\xi = \bar{x}/L_e" />）で補間し、微分して定数行列{' '}
                  <MathFormula math="\mathbf{B}" /> を得ます。ガラーキン法では{' '}
                  <MathFormula math="w" /> にも同じ <MathFormula math="\mathbf{N}" /> を用います。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\mathbf{B} = \\frac{1}{L_e}\\begin{bmatrix}-1 & 1\\end{bmatrix},\\quad \\mathbf{k}_e = \\frac{EA}{L_e}\\begin{pmatrix}1 & -1 \\\\ -1 & 1\\end{pmatrix}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ 等価節点力と不連続応力の意味', '3. Consistent Nodal Loads & Stepped Stress')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Distributed body forces <MathFormula math="b" /> map consistently via{' '}
                  <MathFormula math="\int \mathbf{N}^\top b\,dx" />. Even when nodal{' '}
                  <MathFormula math="u_i" /> matches exact theory,{' '}
                  <MathFormula math="du_h/dx" /> is constant per element so stress{' '}
                  <MathFormula math="\sigma_h" /> jumps at nodes.
                </>
              ) : (
                <>
                  物体力 <MathFormula math="b" /> は形状関数で配分され等価節点力{' '}
                  <MathFormula math="\mathbf{f}_e" /> になります。要素内のひずみが一定のため、節点変位が厳密でも応力{' '}
                  <MathFormula math="\sigma_h = E\mathbf{B}\mathbf{u}_e" /> は要素境界で階段状に跳躍します。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\mathbf{f}_e = \\int_0^{L_e} \\mathbf{N}^\\top b\\,dx = \\frac{b L_e}{2}\\begin{pmatrix}1 \\\\ 1\\end{pmatrix}`}
            />
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '2. 想像：線形1D要素の変位補間と階段状応力・メッシュ細分化の比較',
              '2. Visualize: Linear Interpolation, Stepped Element Stress & Mesh Refinement'
            )}
          </h2>
          <p className="text-xs app-text-muted mt-0.5">
            {t(
              '要素分割数 N や物体力 b を変えると、節点変位の収束と要素内応力（一定値）の階段状近似が厳密解に近づく様子を確認できます。',
              'Adjust element count N and body force b to compare piecewise-linear FEM displacement and stepped element stress against the exact closed-form curve.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 app-surface-subtle rounded-lg p-4 space-y-2.5">
            <SliderInput
              label={t('要素分割数 (1D線形要素)', 'Number of Elements')}
              symbol="N"
              unit=""
              value={numElements}
              min={1}
              max={8}
              step={1}
              onChange={setNumElements}
            />
            <SliderInput
              label={t('一様物体力（軸方向分布）', 'Uniform Body Force')}
              symbol="b"
              unit="kN/m"
              value={bodyForceB}
              min={0}
              max={50}
              step={2}
              onChange={setBodyForceB}
            />
            <SliderInput
              label={t('先端集中荷重', 'Tip Axial Load')}
              symbol="P"
              unit="kN"
              value={tipLoadP}
              min={0}
              max={100}
              step={5}
              onChange={setTipLoadP}
            />
            <SliderInput
              label={t('棒全長', 'Bar Length')}
              symbol="L"
              unit="m"
              value={length}
              min={1}
              max={6}
              step={0.5}
              onChange={setLength}
            />
            <SliderInput
              label={t('断面積', 'Cross-Section Area')}
              symbol="A"
              unit="cm²"
              value={areaCm2}
              min={2}
              max={20}
              step={1}
              onChange={setAreaCm2}
            />
            <SliderInput
              label={t('ヤング率', "Young's Modulus")}
              symbol="E"
              unit="GPa"
              value={youngsGPa}
              min={20}
              max={300}
              step={10}
              onChange={setYoungsGPa}
            />

            <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
              <div className="app-surface rounded-md p-2.5">
                <div className="app-text-muted">{t('FEM 先端変位', 'FEM Tip u(L)')}</div>
                <div className="font-mono font-bold text-sm text-blue-700 dark:text-blue-300">
                  {round3(res.nodalDisplacementsMm[res.nodalDisplacementsMm.length - 1])} mm
                </div>
              </div>
              <div className="app-surface rounded-md p-2.5">
                <div className="app-text-muted">{t('厳密先端変位', 'Exact Tip u(L)')}</div>
                <div className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-300">
                  {round3(res.exactNodalDisplacementsMm[res.exactNodalDisplacementsMm.length - 1])} mm
                </div>
              </div>
              <div className="app-surface rounded-md p-2.5">
                <div className="app-text-muted">{t('第1要素応力', 'Elem 1 Stress')}</div>
                <div className="font-mono font-bold text-sm text-rose-700 dark:text-rose-300">
                  {round2(res.elementStressesMPa[0] ?? 0)} MPa
                </div>
              </div>
              <div className="app-surface rounded-md p-2.5">
                <div className="app-text-muted">{t('最終要素応力', 'Tip Elem Stress')}</div>
                <div className="font-mono font-bold text-sm text-amber-800 dark:text-amber-300">
                  {round2(res.elementStressesMPa[res.elementStressesMPa.length - 1] ?? 0)} MPa
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {/* SVG 1: Displacement u(x) FEM vs Exact */}
            <div className="app-surface-subtle rounded-lg p-3">
              <svg
                viewBox="0 0 640 240"
                className="w-full h-auto"
                role="img"
                aria-label={t('1D棒要素の軸変位分布（FEM対厳密解）', '1D bar displacement plot: FEM vs exact')}
              >
                <defs>
                  <marker id={arrowLoadId} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                    <polygon points="0,0 8,3 0,6" fill="var(--diagram-red)" />
                  </marker>
                </defs>
                <SvgMathText
                  x={16}
                  y={20}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('軸方向変位 u_h(x)（青：FEM線形補間） vs u_{exact}(x)（緑破線）', 'Axial Displacement u_h(x) (Blue FEM) vs u_{exact}(x) (Green Dashed)')}
                />
                {/* Axes */}
                <line x1={xL} y1={uTopY} x2={xL} y2={uBaseY} stroke="var(--text-muted)" strokeWidth="1.2" />
                <line x1={xL} y1={uBaseY} x2={xR} y2={uBaseY} stroke="var(--text-muted)" strokeWidth="1.2" />

                {/* Element boundary guides */}
                {res.nodePositions.map((xp, idx) => (
                  <g key={`u-node-${idx}`}>
                    <line
                      x1={xOf(xp)}
                      y1={uTopY}
                      x2={xOf(xp)}
                      y2={uBaseY}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                    />
                    <SvgMathText
                      x={clampNum(xOf(xp), xL + 4, xR - 8)}
                      y={216}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--text-muted)"
                      text={`${round2(xp)}m`}
                    />
                  </g>
                ))}

                {/* Exact curve & FEM piecewise linear curve */}
                <path
                  d={uExactPath}
                  fill="none"
                  stroke="var(--diagram-emerald)"
                  strokeWidth="2.4"
                  strokeDasharray="6 4"
                />
                <path d={uFemPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.8" />

                {res.nodePositions.map((xp, idx) => (
                  <circle
                    key={`u-pt-${idx}`}
                    cx={xOf(xp)}
                    cy={yU(res.nodalDisplacementsMm[idx])}
                    r="4.2"
                    fill="var(--diagram-blue)"
                    stroke="var(--surface-card)"
                    strokeWidth="1.5"
                  />
                ))}

                <SvgMathText
                  x={xR}
                  y={34}
                  textAnchor="end"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-blue)"
                  text={`u_h(L) = ${round3(res.nodalDisplacementsMm[res.nodalDisplacementsMm.length - 1])} mm`}
                />
                <SvgMathText
                  x={16}
                  y={232}
                  fontSize="10"
                  fill="var(--text-muted)"
                  text={`N = ${res.numElements} | L_e = ${round2(res.elementLength)} m | EA = ${round2(res.eaKn / 1000)} MN`}
                />
              </svg>
            </div>

            {/* SVG 2: Stepped Element Stress vs Exact */}
            <div className="app-surface-subtle rounded-lg p-3">
              <svg
                viewBox="0 0 640 220"
                className="w-full h-auto"
                role="img"
                aria-label={t('要素内一定応力の階段状分布', 'Piecewise-constant element axial stress distribution')}
              >
                <SvgMathText
                  x={16}
                  y={20}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('軸応力 σ_h（赤階段：要素内一定） vs σ_{exact}(x)（緑破線）', 'Axial Stress σ_h (Red Stepped) vs σ_{exact}(x) (Green Dashed)')}
                />
                <line x1={xL} y1={sTopY} x2={xL} y2={sBotY} stroke="var(--text-muted)" strokeWidth="1.2" />
                <line x1={xL} y1={sBotY} x2={xR} y2={sBotY} stroke="var(--text-muted)" strokeWidth="1.2" />

                <path
                  d={exactSigPath}
                  fill="none"
                  stroke="var(--diagram-emerald)"
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />
                <path d={steppedSigPath} fill="none" stroke="var(--diagram-red)" strokeWidth="3" />

                <SvgMathText
                  x={xL + 8}
                  y={sTopY + 12}
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-red)"
                  text={`σ_1 = ${round2(res.elementStressesMPa[0] ?? 0)} MPa`}
                />
                <SvgMathText
                  x={xR}
                  y={sTopY + 12}
                  textAnchor="end"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text={`σ_{exact}(0) = ${round2(res.samples[0]?.stressExactMPa ?? 0)} MPa`}
                />
                <SvgMathText
                  x={16}
                  y={208}
                  fontSize="10"
                  fill="var(--text-muted)"
                  text={t('線形棒要素はひずみ・応力が要素内で一定となるため、物体力があるとき階段状に近似される', 'Linear elements give constant stress per element (stepped under body force b)')}
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 確認・定着パート */}
      <ChapterExercisePanel
        chapterTitle={t('第1章の確認演習', 'Chapter 1 Practice Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
