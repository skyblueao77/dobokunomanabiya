import React, { useMemo, useState } from 'react';
import {
  flipTensorSign,
  round2,
  type SignConvention,
  type StressTensor3D,
} from '../../utils/continuumPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from './ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

interface Ch1Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

const DEFAULT_TENSOR: StressTensor3D = {
  sxx: 120,
  syy: 80,
  szz: 200,
  txy: 35,
  tyz: -15,
  tzx: 25,
};

export const Ch1StressTensor: React.FC<Ch1Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const [tensor, setTensor] = useState<StressTensor3D>(DEFAULT_TENSOR);
  const [convention, setConvention] = useState<SignConvention>('compression');

  const handleToggleConvention = (next: SignConvention) => {
    if (next === convention) return;
    setConvention(next);
    setTensor((prev) => flipTensorSign(prev));
  };

  // 物理的な圧縮量（>0 が圧縮、<0 が引張）を矢印向き決定用に統一算出
  const physicalComp = useMemo(
    () => (convention === 'compression' ? tensor : flipTensorSign(tensor)),
    [tensor, convention]
  );

  const update = (k: keyof StressTensor3D, v: number) =>
    setTensor((prev) => ({ ...prev, [k]: v }));

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'ch1-q1',
        title: t(
          '問1：応力テンソルの独立成分が6個になる物理的理由',
          'Q1: Why Does the 3D Stress Tensor Have Only 6 Independent Components?'
        ),
        category: t('対称性・つり合い', 'Symmetry & Equilibrium'),
        statement: t(
          '3次元空間の応力テンソルは $3\\times 3$ の9成分で表されるが、独立な成分は6個に減る（$\\tau_{xy} = \\tau_{yx}$ など）。その理由として正しいものはどれか。',
          'A 3D stress tensor is a $3\\times 3$ matrix (9 entries), yet reduces to 6 independent components ($\\tau_{xy} = \\tau_{yx}$, etc.). What physical principle explains this?'
        ),
        kind: 'choice',
        choices: [
          {
            id: 'a',
            label: t(
              '微小要素まわりの力のモーメントのつり合いが成り立つため',
              'Moment (angular momentum) equilibrium about the infinitesimal element center'
            ),
          },
          {
            id: 'b',
            label: t(
              '地盤が等方弾性体でありポアソン比が 0.5 であるため',
              'Soil is isotropic elastic with Poisson’s ratio equal to 0.5'
            ),
          },
          {
            id: 'c',
            label: t(
              '体積力（自重）が鉛直方向にしか働かないため',
              'Body force (gravity) acts strictly in the vertical direction'
            ),
          },
          {
            id: 'd',
            label: t(
              '主応力座標系では垂直応力がすべて等しくなるため',
              'Normal stresses are always equal in principal coordinates'
            ),
          },
        ],
        correctChoiceId: 'a',
        hint: t(
          '微小立方体の中心まわりの回転（角運動量のつり合い）を考えます。体積力や慣性モーメントは辺長の高次の微小量として消えます。',
          'Consider rotational moment equilibrium about the cube center; body forces and inertia vanish as higher-order infinitesimals.'
        ),
        steps: [
          {
            label: t(
              '微小立方体 $(dx, dy, dz)$ の中心まわりのモーメントのつり合い式を立てる',
              'Write moment equilibrium about the center of an element $(dx, dy, dz)$'
            ),
            math: '\\sum M_z = (\\tau_{xy}\\,dy\\,dz)\\cdot dx - (\\tau_{yx}\\,dx\\,dz)\\cdot dy = 0',
          },
          {
            label: t(
              '体積 $dx\\,dy\\,dz$ で割ると対称性が導かれる',
              'Divide by volume $dx\\,dy\\,dz$ to obtain tensor symmetry'
            ),
            math: '\\tau_{xy} = \\tau_{yx},\\quad \\tau_{yz} = \\tau_{zy},\\quad \\tau_{zx} = \\tau_{xz}',
          },
        ],
        answerSummary: t(
          '微小要素まわりのモーメントのつり合い（対称性 $\\tau_{ij} = \\tau_{ji}$）',
          'Moment equilibrium of the infinitesimal element (symmetry $\\tau_{ij} = \\tau_{ji}$)'
        ),
      },
      {
        id: 'ch1-q2',
        title: t('問2：圧縮正規約と引張正規約の変換', 'Q2: Converting Tension-Positive to Compression-Positive'),
        category: t('符号規約', 'Sign Conventions'),
        statement: t(
          '連続体力学（引張正）の解析で、ある土要素の応力状態が $\\sigma_z = -180$ kPa, $\\sigma_x = -90$ kPa, $\\tau_{zx} = 30$ kPa と得られた。日本の土質力学教科書（圧縮正）の規約に読み替えたときの鉛直応力 $\\sigma_z$ の値はいくらか。',
          'In a tension-positive continuum FEM output, a soil element has $\\sigma_z = -180$ kPa, $\\sigma_x = -90$ kPa, $\\tau_{zx} = 30$ kPa. What is the vertical stress $\\sigma_z$ under compression-positive (+) geotechnical conventions?'
        ),
        kind: 'numeric',
        expectedValue: 180,
        tolerance: 0.5,
        unit: 'kPa',
        inputHint: t(
          '圧縮を正（＋）として数値を入力してください。',
          'Enter value with compression positive (+).'
        ),
        hint: t(
          '引張正で負（−）の値は圧縮状態を表します。圧縮正の規約では符号を反転します。',
          'Negative values under tension-positive represent compression; flip the sign for compression-positive.'
        ),
        steps: [
          {
            label: t('符号規約の変換式を適用する', 'Apply sign conversion rule'),
            math: t(
              '\\sigma^{(\\text{圧縮正})} = -\\sigma^{(\\text{引張正})}',
              '\\sigma^{(\\text{comp.+})} = -\\sigma^{(\\text{tens.+})}'
            ),
          },
          {
            label: t(
              '$\\sigma_z = -180$ kPa を圧縮正へ変換する',
              'Convert $\\sigma_z = -180$ kPa to compression-positive'
            ),
            math: t(
              '\\sigma_z^{(\\text{圧縮正})} = -(-180) = +180\\text{ kPa}',
              '\\sigma_z^{(\\text{comp.+})} = -(-180) = +180\\text{ kPa}'
            ),
          },
        ],
        answerSummary: t('180 kPa（圧縮）', '180 kPa (compression)'),
        onApplyPreset: () => {
          setConvention('compression');
          setTensor({ sxx: 90, syy: 90, szz: 180, txy: 0, tyz: 0, tzx: -30 });
        },
      },
    ],
    [t]
  );

  // アイソメトリック座標投影 (x: 右下, y: 左下, z: 上)
  const cx = 190;
  const cy = 135;
  const iso = (x: number, y: number, z: number): [number, number] => [
    cx + (x - y) * 0.866,
    cy + (x + y) * 0.5 - z,
  ];
  const s = 54;
  const p000 = iso(0, 0, 0);
  const p100 = iso(s, 0, 0);
  const p110 = iso(s, s, 0);
  const p010 = iso(0, s, 0);
  const p001 = iso(0, 0, s);
  const p101 = iso(s, 0, s);
  const p111 = iso(s, s, s);
  const p011 = iso(0, s, s);
  const pts = (arr: [number, number][]) => arr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  // 各面中心
  const topC = iso(s / 2, s / 2, s); // +z 面
  const frontRightC = iso(s, s / 2, s / 2); // +x 面
  const frontLeftC = iso(s / 2, s, s / 2); // +y 面

  // 最小矢印長を立方体中心〜外枠距離(約27px)より大きくし、ラベルをさらに外側へ配置する
  const arrowScale = (val: number) => Math.max(34, Math.min(52, 26 + (Math.abs(val) / 250) * 26));
  const zLen = arrowScale(physicalComp.szz);
  const xLen = arrowScale(physicalComp.sxx);
  const yLen = arrowScale(physicalComp.syy);
  const zLabelDist = Math.max(zLen, 36) + 12;
  const xLabelDist = Math.max(xLen, 36) + 14;
  const yLabelDist = Math.max(yLen, 36) + 14;

  const zIsComp = physicalComp.szz >= 0;
  const xIsComp = physicalComp.sxx >= 0;
  const yIsComp = physicalComp.syy >= 0;

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：なぜ「応力」はベクトルではなく 3×3 テンソルなのか？',
              '1. Concept: Why Is Stress a 3×3 Tensor Instead of a Vector?'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第1章：多次元場での応力の表現', 'Ch. 1: Multidimensional Stress Representation')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('2つの方向情報（面の向き × 力の向き）', 'Two Directional Indices (Plane Normal × Force Axis)')}
            </h3>
            <p className="app-text-muted text-xs sm:text-sm">
              {t(
                <>
                  地盤内の1点でも、<strong>「どの向きの面を切るか（法線 <MathFormula math="i" />）」</strong>と<strong>「その面に働く力の成分方向（軸 <MathFormula math="j" />）」</strong>の2つの添字が必要なため、応力は 9成分を持つ2階テンソル <MathFormula math="\sigma_{ij}" /> で表されます。
                </>,
                <>
                  At any point in the ground, stress requires both <strong>which plane normal <MathFormula math="i" /> is cut</strong> and <strong>which coordinate axis <MathFormula math="j" /> the force acts along</strong>, forming a 2nd-order 9-component tensor <MathFormula math="\sigma_{ij}" />.
                </>
              )}
            </p>
            <MathFormula
              block
              math={`\\boldsymbol{\\sigma} = \\begin{pmatrix} \\sigma_x & \\tau_{xy} & \\tau_{xz} \\\\ \\tau_{yx} & \\sigma_y & \\tau_{yz} \\\\ \\tau_{zx} & \\tau_{zy} & \\sigma_z \\end{pmatrix}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('対称性と符号規約の使い分け', 'Tensor Symmetry & Sign Conventions')}
            </h3>
            <ul className="text-xs sm:text-sm app-text-muted space-y-1.5 list-disc pl-4">
              <li>
                {t(
                  <>
                    <strong>対称テンソル（独立成分は6個）</strong>：微小立方体の回転つり合いから <MathFormula math="\tau_{xy}=\tau_{yx},\ \tau_{yz}=\tau_{zy},\ \tau_{zx}=\tau_{xz}" /> が必ず成立します。
                  </>,
                  <>
                    <strong>Symmetric tensor (6 independent components)</strong>: Rotational equilibrium guarantees <MathFormula math="\tau_{xy}=\tau_{yx},\ \tau_{yz}=\tau_{zy},\ \tau_{zx}=\tau_{xz}" />.
                  </>
                )}
              </li>
              <li>
                {t(
                  <>
                    <strong>土質力学は「圧縮正」</strong>：土は引張に弱く常に自重で圧縮されているため、圧縮を正（＋）とします（構造力学・弾性論の「引張正」とは符号が逆です）。
                  </>,
                  <>
                    <strong>Soil mechanics uses compression positive (+)</strong>: Because soil resists little tension and stays under overburden compression, compression is positive (opposite to tension-positive structural elasticity).
                  </>
                )}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2. 想像パート（シミュレーター） */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">
              {t('2. 想像：3次元応力テンソル操作', '2. Explore: 3D Stress Tensor Controls')}
            </h2>
            <div className="inline-flex rounded-lg border border-[var(--border-control)] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => handleToggleConvention('compression')}
                className={`px-2.5 py-1 font-semibold cursor-pointer ${
                  convention === 'compression'
                    ? 'bg-blue-700 text-white'
                    : 'app-surface-subtle'
                }`}
              >
                {t('圧縮正 (土質)', '+Comp. (Soil)')}
              </button>
              <button
                type="button"
                onClick={() => handleToggleConvention('tension')}
                className={`px-2.5 py-1 font-semibold cursor-pointer ${
                  convention === 'tension'
                    ? 'bg-amber-700 text-white'
                    : 'app-surface-subtle'
                }`}
              >
                {t('引張正 (連続体)', '+Tens. (Mech)')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              {
                label: '初期値 (一般3D)',
                labelEn: 'Default (3D)',
                v: DEFAULT_TENSOR,
              },
              {
                label: '等方圧縮',
                labelEn: 'Isotropic',
                v: { sxx: 150, syy: 150, szz: 150, txy: 0, tyz: 0, tzx: 0 },
              },
              {
                label: '静止土圧 ($K_0=0.5$)',
                labelEn: 'At-Rest ($K_0=0.5$)',
                v: { sxx: 100, syy: 100, szz: 200, txy: 0, tyz: 0, tzx: 0 },
              },
              {
                label: '純粋せん断',
                labelEn: 'Pure Shear',
                v: { sxx: 0, syy: 0, szz: 0, txy: 60, tyz: 0, tzx: 0 },
              },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  setTensor(convention === 'compression' ? p.v : flipTensorSign(p.v))
                }
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer"
              >
                <MathText text={isEn ? p.labelEn : p.label} />
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <SliderInput
              label={t('x面垂直応力', 'Normal Stress on x-plane')}
              symbol="σx"
              symbolTex="\sigma_x"
              unit="kPa"
              value={tensor.sxx}
              min={-250}
              max={250}
              step={5}
              onChange={(v) => update('sxx', v)}
            />
            <SliderInput
              label={t('y面垂直応力', 'Normal Stress on y-plane')}
              symbol="σy"
              symbolTex="\sigma_y"
              unit="kPa"
              value={tensor.syy}
              min={-250}
              max={250}
              step={5}
              onChange={(v) => update('syy', v)}
            />
            <SliderInput
              label={t('z面垂直応力 (鉛直)', 'Vertical Normal Stress (z)')}
              symbol="σz"
              symbolTex="\sigma_z"
              unit="kPa"
              value={tensor.szz}
              min={-250}
              max={250}
              step={5}
              onChange={(v) => update('szz', v)}
            />
            <SliderInput
              label={t('xy せん断応力', 'xy Shear Stress')}
              symbol="τxy = τyx"
              symbolTex="\tau_{xy} = \tau_{yx}"
              unit="kPa"
              value={tensor.txy}
              min={-100}
              max={100}
              step={5}
              onChange={(v) => update('txy', v)}
            />
            <SliderInput
              label={t('yz せん断応力', 'yz Shear Stress')}
              symbol="τyz = τzy"
              symbolTex="\tau_{yz} = \tau_{zy}"
              unit="kPa"
              value={tensor.tyz}
              min={-100}
              max={100}
              step={5}
              onChange={(v) => update('tyz', v)}
            />
            <SliderInput
              label={t('zx せん断応力', 'zx Shear Stress')}
              symbol="τzx = τxz"
              symbolTex="\tau_{zx} = \tau_{xz}"
              unit="kPa"
              value={tensor.tzx}
              min={-100}
              max={100}
              step={5}
              onChange={(v) => update('tzx', v)}
            />
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-4">
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-sm font-semibold">
                {t(
                  '微小土要素の3次元応力イメージ（矢印は実際の力の向き）',
                  '3D Soil Element Stress View (Arrows Show Physical Force)'
                )}
              </span>
              <span className="text-xs app-text-muted">
                {t('現在:', 'Mode:')}{' '}
                <strong>
                  {convention === 'compression'
                    ? t('圧縮正（＋が内向き）', '+Comp. (+ inward)')
                    : t('引張正（＋が外向き）', '+Tens. (+ outward)')}
                </strong>
              </span>
            </div>

            <div className="p-4 flex flex-col items-center">
              <svg
                viewBox="0 0 380 280"
                className="w-full max-w-[440px] h-auto select-none"
                role="img"
                aria-label={t(
                  '3次元微小立方体要素に作用する垂直応力とせん断応力の向き',
                  'Normal and shear stress vectors acting on a 3D infinitesimal soil cube'
                )}
              >
                <defs>
                  <marker id="c1-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-blue)" />
                  </marker>
                  <marker id="c1-arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-red)" />
                  </marker>
                  <marker id="c1-arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-teal)" />
                  </marker>
                </defs>

                {/* 座標軸ミニガイド */}
                <g className="text-xs font-bold fill-[var(--text-muted)]">
                  <line x1="36" y1="242" x2="66" y2="259" stroke="var(--text-muted)" strokeWidth="1.5" />
                  <text x="70" y="263">x</text>
                  <line x1="36" y1="242" x2="10" y2="257" stroke="var(--text-muted)" strokeWidth="1.5" />
                  <text x="4" y="267">y</text>
                  <line x1="36" y1="242" x2="36" y2="209" stroke="var(--text-muted)" strokeWidth="1.5" />
                  <text x="33" y="203">z</text>
                </g>

                {/* 立方体 3面 (+z 上面, +x 右前面, +y 左前面) */}
                <polygon points={pts([p001, p101, p111, p011])} fill="var(--diagram-blue)" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.78" strokeWidth="1.6" />
                <polygon points={pts([p100, p110, p111, p101])} fill="var(--diagram-blue)" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.78" strokeWidth="1.6" />
                <polygon points={pts([p010, p110, p111, p011])} fill="var(--diagram-blue)" fillOpacity="0.20" stroke="currentColor" strokeOpacity="0.78" strokeWidth="1.6" />
                <polygon points={pts([p000, p100, p110, p010])} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 3" />

                {/* σ_z 矢印 (+z面) */}
                {Math.abs(physicalComp.szz) > 1 && (
                  <line
                    x1={topC[0]}
                    y1={zIsComp ? topC[1] - zLen : topC[1]}
                    x2={topC[0]}
                    y2={zIsComp ? topC[1] : topC[1] - zLen}
                    stroke={zIsComp ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    strokeWidth="2.5"
                    markerEnd={`url(#${zIsComp ? 'c1-arr-blue' : 'c1-arr-red'})`}
                  />
                )}
                <SvgMathText
                  x={topC[0]}
                  y={topC[1] - zLabelDist}
                  textAnchor="middle"
                  stroke="var(--diagram-halo)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  className="text-xs font-bold fill-current font-mono-num"
                  text={`σ_z=${round2(tensor.szz)}`}
                />

                {/* σ_x 矢印 (+x面 = 右側面、法線方向は (+0.866, +0.5)) */}
                {Math.abs(physicalComp.sxx) > 1 && (
                  <line
                    x1={xIsComp ? frontRightC[0] + xLen * 0.866 : frontRightC[0]}
                    y1={xIsComp ? frontRightC[1] + xLen * 0.5 : frontRightC[1]}
                    x2={xIsComp ? frontRightC[0] : frontRightC[0] + xLen * 0.866}
                    y2={xIsComp ? frontRightC[1] : frontRightC[1] + xLen * 0.5}
                    stroke={xIsComp ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    strokeWidth="2.5"
                    markerEnd={`url(#${xIsComp ? 'c1-arr-blue' : 'c1-arr-red'})`}
                  />
                )}
                <SvgMathText
                  x={frontRightC[0] + xLabelDist * 0.866}
                  y={frontRightC[1] + xLabelDist * 0.5 + 4}
                  textAnchor="start"
                  stroke="var(--diagram-halo)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  className="text-xs font-bold fill-current font-mono-num"
                  text={`σ_x=${round2(tensor.sxx)}`}
                />

                {/* σ_y 矢印 (+y面 = 左前面、法線方向は (-0.866, +0.5)) */}
                {Math.abs(physicalComp.syy) > 1 && (
                  <line
                    x1={yIsComp ? frontLeftC[0] - yLen * 0.866 : frontLeftC[0]}
                    y1={yIsComp ? frontLeftC[1] + yLen * 0.5 : frontLeftC[1]}
                    x2={yIsComp ? frontLeftC[0] : frontLeftC[0] - yLen * 0.866}
                    y2={yIsComp ? frontLeftC[1] : frontLeftC[1] + yLen * 0.5}
                    stroke={yIsComp ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
                    strokeWidth="2.5"
                    markerEnd={`url(#${yIsComp ? 'c1-arr-blue' : 'c1-arr-red'})`}
                  />
                )}
                <SvgMathText
                  x={frontLeftC[0] - yLabelDist * 0.866}
                  y={frontLeftC[1] + yLabelDist * 0.5 + 4}
                  textAnchor="end"
                  stroke="var(--diagram-halo)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  className="text-xs font-bold fill-current font-mono-num"
                  text={`σ_y=${round2(tensor.syy)}`}
                />

                {/* せん断矢印の例 (τ_zx 上面x方向, τ_xy 前面) */}
                {Math.abs(tensor.tzx) > 1 && (
                  <line
                    x1={topC[0] - Math.sign(physicalComp.tzx) * 14}
                    y1={topC[1] - Math.sign(physicalComp.tzx) * 8}
                    x2={topC[0] + Math.sign(physicalComp.tzx) * 14}
                    y2={topC[1] + Math.sign(physicalComp.tzx) * 8}
                    stroke="var(--diagram-teal)"
                    strokeWidth="2"
                    markerEnd="url(#c1-arr-teal)"
                  />
                )}
                {Math.abs(tensor.txy) > 1 && (
                  <line
                    x1={frontRightC[0] + Math.sign(physicalComp.txy) * 12}
                    y1={frontRightC[1] - Math.sign(physicalComp.txy) * 7}
                    x2={frontRightC[0] - Math.sign(physicalComp.txy) * 12}
                    y2={frontRightC[1] + Math.sign(physicalComp.txy) * 7}
                    stroke="var(--diagram-teal)"
                    strokeWidth="2"
                    markerEnd="url(#c1-arr-teal)"
                  />
                )}
                {Math.abs(tensor.tyz) > 1 && (
                  <line
                    x1={frontLeftC[0]}
                    y1={frontLeftC[1] + Math.sign(physicalComp.tyz) * 14}
                    x2={frontLeftC[0]}
                    y2={frontLeftC[1] - Math.sign(physicalComp.tyz) * 14}
                    stroke="var(--diagram-teal)"
                    strokeWidth="2"
                    markerEnd="url(#c1-arr-teal)"
                  />
                )}
              </svg>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs app-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--diagram-blue)] inline-block" aria-hidden="true" />
                  {t('圧縮応力（内向き）', 'Compression (Inward)')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--diagram-red)] inline-block" aria-hidden="true" />
                  {t('引張応力（外向き）', 'Tension (Outward)')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--diagram-teal)] inline-block" aria-hidden="true" />
                  {t('せん断応力成分', 'Shear Stress')}
                </span>
              </div>
            </div>
          </div>

          <div className="app-surface rounded-xl p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-bold app-text-muted">
              {t(
                `現在の 3×3 対称応力テンソル行列（${convention === 'compression' ? '圧縮正' : '引張正'}・kPa）`,
                `Current 3×3 Symmetric Stress Tensor (${convention === 'compression' ? 'Compression +' : 'Tension +'}, kPa)`
              )}
            </h3>
            <MathFormula
              block
              math={`\\boldsymbol{\\sigma} = \\begin{pmatrix} ${round2(tensor.sxx)} & ${round2(tensor.txy)} & ${round2(tensor.tzx)} \\\\ ${round2(tensor.txy)} & ${round2(tensor.syy)} & ${round2(tensor.tyz)} \\\\ ${round2(tensor.tzx)} & ${round2(tensor.tyz)} & ${round2(tensor.szz)} \\end{pmatrix}`}
            />
            <p className="text-xs app-text-muted">
              {t(
                <>
                  対角成分（<MathFormula math="\sigma_x, \sigma_y, \sigma_z" />）が垂直応力、非対角成分（<MathFormula math="\tau_{xy}=\tau_{yx}" /> 等）が対称なせん断応力です。
                </>,
                <>
                  Diagonal entries (<MathFormula math="\sigma_x, \sigma_y, \sigma_z" />) are normal stresses; off-diagonal entries (<MathFormula math="\tau_{xy}=\tau_{yx}" />, etc.) are symmetric shear stresses.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第1章：多次元場での応力の表現', 'Ch. 1: Multidimensional Stress Representation')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
