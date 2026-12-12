import React, { useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  round2,
  round3,
  solvePlaneElasticityMesh,
  type PlaneElasticityLoadCase,
  type PlaneElasticityMode,
} from '../../utils/matrixFemPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface FemCh4Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type HeatmapField = 'sigmaX' | 'vonMises' | 'tauXY';

function fieldColor(val: number, minVal: number, maxVal: number, signed: boolean): string {
  if (signed) {
    const absMax = Math.max(1e-6, Math.abs(minVal), Math.abs(maxVal));
    const norm = Math.max(-1, Math.min(1, val / absMax));
    if (norm >= 0) {
      const r = 239;
      const g = Math.round(235 - norm * 167);
      const b = Math.round(235 - norm * 167);
      return `rgb(${r}, ${g}, ${b})`;
    }
    const tNeg = -norm;
    const r = Math.round(235 - tNeg * 198);
    const g = Math.round(235 - tNeg * 136);
    const b = 239;
    return `rgb(${r}, ${g}, ${b})`;
  }
  const span = Math.max(1e-6, maxVal - minVal);
  const t = Math.max(0, Math.min(1, (val - minVal) / span));
  const r = Math.round(239 - t * 20);
  const g = Math.round(244 - t * 186);
  const b = Math.round(255 - t * 186);
  return `rgb(${r}, ${g}, ${b})`;
}

export const FemCh4PlaneElasticity: React.FC<FemCh4Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();

  const [mode, setMode] = useState<PlaneElasticityMode>('plane-stress');
  const [loadCase, setLoadCase] = useState<PlaneElasticityLoadCase>('uniaxial-tension');
  const [field, setField] = useState<HeatmapField>('sigmaX');
  const [nx, setNx] = useState(4);
  const [ny, setNy] = useState(2);
  const [height, setHeight] = useState(0.4);
  const [poisson, setPoisson] = useState(0.25);
  const [loadMagnitude, setLoadMagnitude] = useState(500);
  const [selectedElId, setSelectedElId] = useState(0);

  const length = 2.0;
  const thickness = 0.05;
  const youngsGPa = 200;

  const res = useMemo(
    () =>
      solvePlaneElasticityMesh({
        length,
        height,
        thickness,
        youngsGPa,
        poisson,
        nx,
        ny,
        mode,
        loadCase,
        loadMagnitude,
      }),
    [height, poisson, nx, ny, mode, loadCase, loadMagnitude]
  );

  const safeEl = res.elements[selectedElId] ?? res.elements[0];

  const fieldValues = res.elements.map((el) =>
    field === 'sigmaX' ? el.sigmaX_MPa : field === 'vonMises' ? el.vonMises_MPa : el.tauXY_MPa
  );
  const minF = Math.min(...fieldValues, 0);
  const maxF = Math.max(...fieldValues, 0.1);

  // Mesh SVG layout (viewBox 0 0 640 280)
  const padX = 72;
  const maxMeshW = 480;
  const maxMeshH = 152;
  const scalePx = Math.min(maxMeshW / res.length, maxMeshH / res.height);
  const meshWpx = res.length * scalePx;
  const meshHpx = res.height * scalePx;
  const ox = padX + (maxMeshW - meshWpx) / 2;
  const oyBot = 196;

  // Exaggerate displacements slightly so deformed shape is visible
  const maxDispMm = Math.max(
    1e-4,
    ...res.nodes.map((n) => Math.hypot(n.uxMm, n.uyMm))
  );
  const defScalePx = Math.min(18 / maxDispMm, 60);

  const xPx = (xm: number) => ox + xm * scalePx;
  const yPx = (ym: number) => oyBot - ym * scalePx;

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'fem-ch4-q1',
        kind: 'numeric',
        category: t('平面応力パッチテスト', 'Plane-Stress Patch Test'),
        title: t(
          '問1：平面応力一様引張パッチテストの垂直応力 $\\sigma_x$',
          'Q1: Uniaxial Plane-Stress Patch Test Axial Stress $\\sigma_x$'
        ),
        statement: t(
          '断面高さ $H = 0.4\\text{ m}$、板厚 $t = 0.05\\text{ m}$（断面積 $A_c = H\\cdot t = 0.02\\text{ m}^2$）の平面応力板に、右端一様軸引張荷重合計 $P_x = 500\\text{ kN}$ を作用させる。すべての CST 要素で再現される一定垂直応力 $\\sigma_x$ (MPa) を求めよ。',
          'A plane-stress plate of height $H = 0.4\\text{ m}$ and thickness $t = 0.05\\text{ m}$ ($A_c = 0.02\\text{ m}^2$) carries a total uniform axial tension $P_x = 500\\text{ kN}$. Find the exact uniform stress $\\sigma_x$ (MPa) reproduced across every CST element.'
        ),
        mathContext:
          '\\sigma_x = \\frac{P_x}{H \\cdot t},\\qquad \\mathbf{\\sigma} = \\mathbf{D}\\mathbf{B}\\mathbf{u}_e',
        expectedValue: 25,
        tolerance: 0.2,
        unit: 'MPa',
        inputHint: t('例: 25.0', 'e.g. 25.0'),
        hint: t(
          '$P_x = 500\\text{ kN}$ を断面積 $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ で割ると $25{,}000\\text{ kPa} = 25\\text{ MPa}$ です。定ひずみ三角形要素は一定応力状態を厳密に再現する（パッチテスト合格）ことがわかります。',
          'Divide $P_x = 500\\text{ kN}$ by $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ to obtain $25{,}000\\text{ kPa} = 25\\text{ MPa}$. Constant-strain triangles pass the constant-stress patch test exactly.'
        ),
        steps: [
          {
            label: t('断面積と平均軸応力を計算する', 'Compute cross-sectional area and axial stress'),
            math: 'A_c = 0.4 \\times 0.05 = 0.02\\text{ m}^2,\\quad \\sigma_x = \\frac{500\\text{ kN}}{0.02\\text{ m}^2} = 25{,}000\\text{ kPa} = 25.0\\text{ MPa}',
          },
        ],
        answerSummary: '$\\sigma_x = 25.0\\text{ MPa}$',
        onApplyPreset: () => {
          setMode('plane-stress');
          setLoadCase('uniaxial-tension');
          setHeight(0.4);
          setPoisson(0.25);
          setLoadMagnitude(500);
          setField('sigmaX');
        },
      },
      {
        id: 'fem-ch4-q2',
        kind: 'numeric',
        category: t('平面応力とポアソン効果', 'Plane Stress & Poisson Effect'),
        title: t(
          '問2：平面応力下における一軸引張時の横ひずみ比 $\\varepsilon_y / \\varepsilon_x$（ポアソン効果）',
          'Q2: Transverse-to-Axial Strain Ratio $\\varepsilon_y / \\varepsilon_x$ under Plane Stress'
        ),
        statement: t(
          'ポアソン比 $\\nu = 0.25$ の平面応力状態（$\\sigma_z = 0$）で一軸引張（$\\sigma_x = 25\\text{ MPa},\\; \\sigma_y = 0$）が作用するとき、ひずみ比 $\\varepsilon_y / \\varepsilon_x$ を符号付きで求めよ。',
          'Under plane stress ($\\sigma_z = 0$) with Poisson ratio $\\nu = 0.25$ and uniaxial tension ($\\sigma_x = 25\\text{ MPa}$, $\\sigma_y = 0$), find the signed strain ratio $\\varepsilon_y / \\varepsilon_x$.'
        ),
        mathContext:
          '\\varepsilon_x = \\frac{\\sigma_x}{E},\\qquad \\varepsilon_y = -\\frac{\\nu \\sigma_x}{E} \\implies \\frac{\\varepsilon_y}{\\varepsilon_x} = -\\nu',
        expectedValue: -0.25,
        tolerance: 0.01,
        unit: '',
        inputHint: t('例: -0.25', 'e.g. -0.25'),
        hint: t(
          '一軸引張では軸方向に伸びる（$\\varepsilon_x > 0$）と同時に横方向に縮む（$\\varepsilon_y < 0$）ため、比は負の値 $-\\nu$ になります。',
          'Axial elongation ($\\varepsilon_x > 0$) causes lateral Poisson contraction ($\\varepsilon_y < 0$), giving $-\\nu = -0.25$.'
        ),
        steps: [
          {
            label: t('平面応力フックの法則からひずみ比を求める', 'Evaluate ratio from plane-stress Hooke law'),
            math: '\\frac{\\varepsilon_y}{\\varepsilon_x} = \\frac{-\\nu\\sigma_x/E}{\\sigma_x/E} = -\\nu = -0.25',
          },
        ],
        answerSummary: '$\\varepsilon_y / \\varepsilon_x = -0.25$',
        onApplyPreset: () => {
          setMode('plane-stress');
          setLoadCase('uniaxial-tension');
          setPoisson(0.25);
          setHeight(0.4);
          setLoadMagnitude(500);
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
              '第4章（トピック14）：有限要素法による平面弾性問題（平面応力・平面ひずみ・CST要素）',
              'Ch. 4 (Topic 14): 2D Plane Elasticity FEM (Plane Stress/Strain & CST Elements)'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第4章 / 全4章', 'Chapter 4 of 4')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 定ひずみ三角形要素 (CST: 3節点6自由度)', '1. Constant Strain Triangle (CST: 3 Nodes, 6 DOFs)')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Interpolating <MathFormula math="u, v" /> linearly over triangle area{' '}
                  <MathFormula math="A" /> yields a constant{' '}
                  <MathFormula math="3\times 6" /> strain matrix <MathFormula math="\mathbf{B}" />{' '}
                  from edge differences <MathFormula math="b_i = y_j - y_k" /> and{' '}
                  <MathFormula math="c_i = x_k - x_j" />, giving element stiffness{' '}
                  <MathFormula math="\mathbf{k}_e = t A \mathbf{B}^\top \mathbf{D} \mathbf{B}" />.
                </>
              ) : (
                <>
                  三角形要素内の変位 <MathFormula math="(u, v)" /> を面積座標で線形補間すると、節点座標差{' '}
                  <MathFormula math="b_i = y_j - y_k,\; c_i = x_k - x_j" /> から一定値のみの{' '}
                  <MathFormula math="3\times 6" /> ひずみ-変位行列 <MathFormula math="\mathbf{B}" />{' '}
                  が求まり、積分なしで <MathFormula math="\mathbf{k}_e = t A \mathbf{B}^\top \mathbf{D} \mathbf{B}" /> を構築できます。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\mathbf{k}_e = t A\\,\\mathbf{B}^\\top\\mathbf{D}\\mathbf{B},\\qquad \\begin{Bmatrix}\\sigma_x\\\\\\sigma_y\\\\\\tau_{xy}\\end{Bmatrix} = \\mathbf{D}\\mathbf{B}\\mathbf{u}_e`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 構成則行列 D（平面応力 vs 平面ひずみ）', '2. Constitutive Matrix D (Plane Stress vs Plane Strain)')}
            </h3>
            <div className="space-y-2">
              <MathFormula
                wrap
                math={`\\mathbf{D}_{\\sigma\\text{ (stress)}} = \\frac{E}{1-\\nu^2}\\begin{pmatrix}1 & \\nu & 0 \\\\ \\nu & 1 & 0 \\\\ 0 & 0 & \\frac{1-\\nu}{2}\\end{pmatrix}`}
              />
              <MathFormula
                wrap
                math={`\\mathbf{D}_{\\varepsilon\\text{ (strain)}} = \\frac{E}{(1+\\nu)(1-2\\nu)}\\begin{pmatrix}1-\\nu & \\nu & 0 \\\\ \\nu & 1-\\nu & 0 \\\\ 0 & 0 & \\frac{1-2\\nu}{2}\\end{pmatrix}`}
              />
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div
          className="table-scroll-region rounded-lg border border-[var(--border-subtle)]"
          tabIndex={0}
          role="region"
          aria-label={t('平面応力と平面ひずみの比較表', 'Comparison of Plane Stress vs Plane Strain')}
        >
          <table className="responsive-data-table w-full text-xs border-collapse">
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)] text-left">
                <th scope="col" className="px-3 py-2">{t('仮定条件', 'Formulation')}</th>
                <th scope="col" className="px-3 py-2">{t('面外条件（z方向）', 'Out-of-Plane Condition')}</th>
                <th scope="col" className="px-3 py-2">{t('代表的な土木構造物', 'Civil Engineering Applications')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <td data-label={t('仮定条件', 'Formulation')} className="px-3 py-2 font-semibold">
                  {t('平面応力 (Plane Stress)', 'Plane Stress')}
                </td>
                <td data-label={t('面外条件（z方向）', 'Out-of-Plane Condition')} className="px-3 py-2">
                  <MathText text="$t \ll L, H \implies \sigma_z = 0,\; \varepsilon_z \ne 0$" />
                </td>
                <td data-label={t('代表的な土木構造物', 'Civil Engineering Applications')} className="px-3 py-2 app-text-muted">
                  {t('鋼プレートガーターのウェブ、ガセットプレート、薄肉耐震壁', 'Steel plate girder webs, gusset plates, thin shear walls')}
                </td>
              </tr>
              <tr>
                <td data-label={t('仮定条件', 'Formulation')} className="px-3 py-2 font-semibold">
                  {t('平面ひずみ (Plane Strain)', 'Plane Strain')}
                </td>
                <td data-label={t('面外条件（z方向）', 'Out-of-Plane Condition')} className="px-3 py-2">
                  <MathText text="$L_z \gg L, H \implies \varepsilon_z = 0,\; \sigma_z = \nu(\sigma_x+\sigma_y)$" />
                </td>
                <td data-label={t('代表的な土木構造物', 'Civil Engineering Applications')} className="px-3 py-2 app-text-muted">
                  {t('重力式コンクリートダム、擁壁断面、トンネル地山解析', 'Concrete gravity dams, retaining walls, tunnel cross-sections')}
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
                '2. 想像：2D CST 要素メッシュ・応力コンター可視化と要素インスペクタ',
                '2. Visualize: Live 2D CST Mesh Stress Contour & Element Inspector'
              )}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              {t(
                'メッシュ上の三角形要素をクリックすると、その要素の B 行列・ひずみ・応力成分 (σx, σy, τxy, σ1, σ2, von Mises) を確認できます。',
                'Click any CST triangle to inspect its exact B matrix, strains, and stress invariants (σx, σy, τxy, σ1, σ2, von Mises).'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="flex gap-1" role="group" aria-label={t('弾性モデル選択', 'Select elasticity mode')}>
              {(
                [
                  { id: 'plane-stress', label: t('平面応力', 'Plane Stress') },
                  { id: 'plane-strain', label: t('平面ひずみ', 'Plane Strain') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    mode === m.id ? 'bg-blue-600 text-white' : 'app-surface-subtle hover:opacity-80'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1" role="group" aria-label={t('荷重条件選択', 'Select load case')}>
              {(
                [
                  { id: 'uniaxial-tension', label: t('一軸引張パッチ', 'Uniaxial Patch') },
                  { id: 'cantilever-tip-shear', label: t('片持ちせん断', 'Cantilever Shear') },
                ] as const
              ).map((lc) => (
                <button
                  key={lc.id}
                  type="button"
                  aria-pressed={loadCase === lc.id}
                  onClick={() => setLoadCase(lc.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    loadCase === lc.id ? 'bg-emerald-600 text-white' : 'app-surface-subtle hover:opacity-80'
                  }`}
                >
                  {lc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 app-surface-subtle rounded-lg p-4 space-y-2.5">
            <div className="flex flex-wrap gap-1 pb-1" role="group" aria-label={t('表示応力成分', 'Select contour stress field')}>
              {(
                [
                  { id: 'sigmaX', label: 'σx' },
                  { id: 'vonMises', label: 'von Mises' },
                  { id: 'tauXY', label: 'τxy' },
                ] as const
              ).map((fItem) => (
                <button
                  key={fItem.id}
                  type="button"
                  aria-pressed={field === fItem.id}
                  onClick={() => setField(fItem.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    field === fItem.id
                      ? 'bg-amber-600 text-white'
                      : 'app-surface border border-[var(--border-control)]'
                  }`}
                >
                  {fItem.label}
                </button>
              ))}
            </div>

            <SliderInput label={t('x方向分割数', 'Mesh nx')} symbol="nx" symbolTex="n_x" unit="" value={nx} min={1} max={8} step={1} onChange={setNx} />
            <SliderInput label={t('y方向分割数', 'Mesh ny')} symbol="ny" symbolTex="n_y" unit="" value={ny} min={1} max={4} step={1} onChange={setNy} />
            <SliderInput label={t('高さ H', 'Height H')} symbol="H" unit="m" value={height} min={0.2} max={1.2} step={0.1} onChange={setHeight} />
            <SliderInput label={t('ポアソン比', 'Poisson Ratio')} symbol="ν" unit="" value={poisson} min={0.1} max={0.45} step={0.05} onChange={setPoisson} />
            <SliderInput label={t('右端合計荷重 P', 'Total Load P')} symbol="P" unit="kN" value={loadMagnitude} min={50} max={500} step={50} onChange={setLoadMagnitude} />

            <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
              <div className="app-surface rounded-md p-2">
                <div className="app-text-muted">{t('総要素 / 総DOF', 'Elems / DOFs')}</div>
                <div className="font-mono font-bold">
                  {res.elements.length} / {res.totalDofs}
                </div>
              </div>
              <div className="app-surface rounded-md p-2">
                <div className="app-text-muted">{t('最大 von Mises', 'Max von Mises')}</div>
                <div className="font-mono font-bold text-rose-600 dark:text-rose-400">
                  {round2(res.maxVonMisesMPa)} MPa
                </div>
              </div>
              <div className="app-surface rounded-md p-2">
                <div className="app-text-muted">{t('右端平均 ux', 'Mean Right ux')}</div>
                <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {round3(res.rightEdgeMeanUxMm)} mm
                </div>
              </div>
              <div className="app-surface rounded-md p-2">
                <div className="app-text-muted">{t('つり合い ΣR+ΣF', 'Residual Σ(R+F)')}</div>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {round2(res.reactionSumX_kN + res.appliedSumX_kN)}, {round2(res.reactionSumY_kN + res.appliedSumY_kN)}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="app-surface-subtle rounded-lg p-3">
              <svg
                viewBox="0 0 640 260"
                className="w-full h-auto"
                role="img"
                aria-label={t('2次元 CST 要素メッシュ応力コンター図', '2D CST mesh stress contour heatmap')}
              >
                <SvgMathText
                  x={16}
                  y={20}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t(
                    `CSTメッシュコンター（${field === 'sigmaX' ? 'σ_x' : field === 'vonMises' ? 'σ_{vM}' : 'τ_{xy}'} [MPa]、破線＝拡大変形後）`,
                    `CST Stress Contour (${field === 'sigmaX' ? 'σ_x' : field === 'vonMises' ? 'σ_{vM}' : 'τ_{xy}'} [MPa], Dashed = Deformed)`
                  )}
                />

                {/* Fixed left edge hatching */}
                <line x1={ox - 3} y1={oyBot - meshHpx - 6} x2={ox - 3} y2={oyBot + 6} stroke="var(--text-muted)" strokeWidth="2.5" />

                {/* Triangle stress polygons */}
                {res.elements.map((el, idx) => {
                  const val = fieldValues[idx] ?? 0;
                  const pts = el.nodeIds
                    .map((nid) => {
                      const n = res.nodes[nid];
                      return `${xPx(n.x).toFixed(1)},${yPx(n.y).toFixed(1)}`;
                    })
                    .join(' ');
                  const defPts = el.nodeIds
                    .map((nid) => {
                      const n = res.nodes[nid];
                      return `${(xPx(n.x) + n.uxMm * defScalePx).toFixed(1)},${(yPx(n.y) - n.uyMm * defScalePx).toFixed(1)}`;
                    })
                    .join(' ');
                  const isSel = safeEl?.id === el.id;

                  return (
                    <g key={el.id}>
                      <polygon
                        points={pts}
                        fill={fieldColor(val, minF, maxF, field !== 'vonMises')}
                        stroke={isSel ? 'var(--diagram-amber)' : '#1e293b'}
                        strokeWidth={isSel ? 2.6 : 0.9}
                        className="cursor-pointer"
                        onClick={() => setSelectedElId(el.id)}
                      />
                      <polygon
                        points={defPts}
                        fill="none"
                        stroke="var(--diagram-teal)"
                        strokeWidth="0.9"
                        strokeDasharray="3 2"
                        pointerEvents="none"
                      />
                    </g>
                  );
                })}

                <SvgMathText
                  x={16}
                  y={224}
                  fontSize="10.5"
                  fill="var(--text-muted)"
                  text={`Min = ${round2(minF)} MPa   |   Max = ${round2(maxF)} MPa   |   Selected: Elem #${(safeEl?.id ?? 0) + 1}`}
                />
                <SvgMathText
                  x={16}
                  y={244}
                  fontSize="10"
                  fill="var(--diagram-blue)"
                  text={`Elem #${(safeEl?.id ?? 0) + 1}: σ_x=${round2(safeEl?.sigmaX_MPa ?? 0)} MPa, σ_y=${round2(safeEl?.sigmaY_MPa ?? 0)} MPa, τ_{xy}=${round2(safeEl?.tauXY_MPa ?? 0)} MPa, σ_{vM}=${round2(safeEl?.vonMises_MPa ?? 0)} MPa`}
                />
              </svg>
            </div>

            {/* Selected Element Inspector */}
            {safeEl && (
              <div className="app-surface-subtle rounded-lg p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    {t(
                      `選択要素インスペクタ：Element #${safeEl.id + 1}（節点 [${safeEl.nodeIds.map((n) => n + 1).join(', ')}]）`,
                      `Element Inspector: Element #${safeEl.id + 1} (Nodes [${safeEl.nodeIds.map((n) => n + 1).join(', ')}])`
                    )}
                  </span>
                  <span className="font-mono app-text-muted">
                    A = {round3(safeEl.area)} m² · Aspect = {round2(safeEl.aspectRatio)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\sigma_x = ${round2(safeEl.sigmaX_MPa)}$ MPa`} />
                  </div>
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\sigma_y = ${round2(safeEl.sigmaY_MPa)}$ MPa`} />
                  </div>
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\tau_{xy} = ${round2(safeEl.tauXY_MPa)}$ MPa`} />
                  </div>
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\sigma_1 = ${round2(safeEl.sigma1_MPa)}$ MPa`} />
                  </div>
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\sigma_2 = ${round2(safeEl.sigma2_MPa)}$ MPa`} />
                  </div>
                  <div className="app-surface rounded p-2">
                    <MathText text={`$\\varepsilon_x = ${round2(safeEl.strain[0] * 1e6)}$ με`} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. 確認・定着パート */}
      <ChapterExercisePanel
        chapterTitle={t('第4章の確認演習', 'Chapter 4 Practice Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
