import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import { clampNum, round2, round3, solve1DBarFem } from '../../utils/matrixFemPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildFemCh1Exercises,
  buildFemCh1ParametricTemplates,
  type FemCh1Preset,
} from './femCh1Exercises';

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

  const exercises = useMemo(
    () =>
      buildFemCh1Exercises((preset: FemCh1Preset) => {
        setLength(preset.length);
        setAreaCm2(preset.areaCm2);
        setYoungsGPa(preset.youngsGPa);
        setBodyForceB(preset.bodyForceB);
        setTipLoadP(preset.tipLoadP);
        setNumElements(preset.numElements);
      }, t),
    [t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildFemCh1ParametricTemplates((preset: FemCh1Preset) => {
        setLength(preset.length);
        setAreaCm2(preset.areaCm2);
        setYoungsGPa(preset.youngsGPa);
        setBodyForceB(preset.bodyForceB);
        setTipLoadP(preset.tipLoadP);
        setNumElements(preset.numElements);
      }, t),
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '第1章：有限要素法 定式化（弱形式・ガラーキン法・形状関数）',
              'Ch. 1: FEM Formulation — Weak Form, Galerkin Method & Shape Functions'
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

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="simulator-controls lg:col-span-5 app-surface-subtle rounded-lg p-4 space-y-2.5">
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
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
