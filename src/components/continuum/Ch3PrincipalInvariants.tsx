import React, { useMemo, useState } from 'react';
import {
  calculatePrincipalAndInvariants,
  rotateTensor3D,
  round2,
  round4,
  type StressTensor3D,
} from '../../utils/continuumPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { ChapterExercisePanel, type ContinuumExercise } from './ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

interface Ch3Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch3PrincipalInvariants: React.FC<Ch3Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [tensor, setTensor] = useState<StressTensor3D>({
    sxx: 180,
    syy: 110,
    szz: 140,
    txy: 45,
    tyz: -20,
    tzx: 25,
  });
  const [yaw, setYaw] = useState(35);
  const [pitch, setPitch] = useState(20);

  const orig = useMemo(() => calculatePrincipalAndInvariants(tensor), [tensor]);
  const rotatedTensor = useMemo(
    () => rotateTensor3D(tensor, yaw, pitch, 0),
    [tensor, yaw, pitch]
  );
  const rotatedRes = useMemo(
    () => calculatePrincipalAndInvariants(rotatedTensor),
    [rotatedTensor]
  );

  const update = (k: keyof StressTensor3D, v: number) =>
    setTensor((p) => ({ ...p, [k]: v }));

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'ch3-q1',
        title: t(
          '問1：固有値計算なしで応力の第1不変量 $I_1$ を求める',
          'Q1: Finding First Stress Invariant $I_1$ Without Eigenvalues'
        ),
        category: t('応力の不変量', 'Stress Invariants'),
        statement: t(
          'ある地盤内の応力テンソル（圧縮正）が $\\sigma_x = 150$ kPa, $\\sigma_y = 90$ kPa, $\\sigma_z = 90$ kPa, $\\tau_{xy} = 40$ kPa, $\\tau_{yz} = \\tau_{zx} = 0$ であるとき、第1不変量 $I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3$ を求めよ。',
          'For a compression-positive stress tensor $\\sigma_x = 150$ kPa, $\\sigma_y = 90$ kPa, $\\sigma_z = 90$ kPa, $\\tau_{xy} = 40$ kPa, $\\tau_{yz} = \\tau_{zx} = 0$, compute the first stress invariant $I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3$.'
        ),
        kind: 'numeric',
        expectedValue: 330,
        tolerance: 0.5,
        unit: 'kPa',
        inputHint: t(
          '$I_1$ は座標系によらず対角成分の和と一致することを利用します。',
          'Use the trace invariance of $I_1$ regardless of coordinate orientation.'
        ),
        hint: t(
          '固有値 $\\sigma_1, \\sigma_2, \\sigma_3$ をわざわざ求める必要はありません。$I_1 = \\mathrm{tr}(\\boldsymbol{\\sigma}) = \\sigma_x + \\sigma_y + \\sigma_z$ です。',
          'You do not need to compute the eigenvalues: $I_1 = \\mathrm{tr}(\\boldsymbol{\\sigma}) = \\sigma_x + \\sigma_y + \\sigma_z$.'
        ),
        steps: [
          {
            label: t(
              '第1不変量 $I_1$ の定義（テンソルのトレース）を用いる',
              'Use the trace definition of $I_1$'
            ),
            math: 'I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3 = \\sigma_x + \\sigma_y + \\sigma_z',
          },
          {
            label: t('成分を代入する', 'Substitute diagonal components'),
            math: 'I_1 = 150 + 90 + 90 = 330\\text{ kPa}',
          },
        ],
        answerSummary: '330 kPa',
        onApplyPreset: () => {
          setTensor({ sxx: 150, syy: 90, szz: 90, txy: 40, tyz: 0, tzx: 0 });
        },
      },
      {
        id: 'ch3-q2',
        title: t(
          '問2：三軸圧縮状態における偏差応力 $q = \\sqrt{3J_2}$',
          'Q2: Deviatoric Stress $q = \\sqrt{3J_2}$ in Triaxial Compression'
        ),
        category: t('等方成分と偏差成分', 'Mean vs. Deviatoric Stress'),
        statement: t(
          '三軸圧縮試験（軸対称状態）において、主応力が $\\sigma_1 = 240$ kPa, $\\sigma_2 = \\sigma_3 = 120$ kPa である。平均主応力 $p$ と偏差応力 $q = \\sqrt{3J_2}$ のうち、$q$ の値を求めよ。',
          'In an axisymmetric triaxial compression state with principal stresses $\\sigma_1 = 240$ kPa and $\\sigma_2 = \\sigma_3 = 120$ kPa, compute the deviatoric stress $q = \\sqrt{3J_2}$ (kPa).'
        ),
        kind: 'numeric',
        expectedValue: 120,
        tolerance: 0.5,
        unit: 'kPa',
        inputHint: t(
          '三軸条件 ($\\sigma_2 = \\sigma_3$) における $J_2$ または $q$ の式を計算してください。',
          'Evaluate $J_2$ or $q$ under triaxial symmetry ($\\sigma_2 = \\sigma_3$).'
        ),
        hint: t(
          '$J_2 = [(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2] / 6$ です。$\\sigma_2 = \\sigma_3$ のときは $q = \\sigma_1 - \\sigma_3$ に一致します。',
          '$J_2 = [(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2] / 6$, which simplifies to $q = \\sigma_1 - \\sigma_3$ when $\\sigma_2 = \\sigma_3$.'
        ),
        steps: [
          {
            label: t('第2偏差応力不変量 $J_2$ を求める', 'Compute second deviatoric invariant $J_2$'),
            math: 'J_2 = \\frac{1}{6}\\left[(240-120)^2 + (120-120)^2 + (120-240)^2\\right] = \\frac{2\\times 120^2}{6} = 4800\\text{ kPa}^2',
          },
          {
            label: t('偏差応力 $q = \\sqrt{3J_2}$ を計算する', 'Compute deviatoric stress $q = \\sqrt{3J_2}$'),
            math: 'q = \\sqrt{3 \\times 4800} = \\sqrt{14400} = 120\\text{ kPa}\\quad (= \\sigma_1 - \\sigma_3)',
          },
        ],
        answerSummary: t(
          '120 kPa (平均主応力 $p = 160$ kPa)',
          '120 kPa (mean stress $p = 160$ kPa)'
        ),
        onApplyPreset: () => {
          setTensor({ sxx: 120, syy: 120, szz: 240, txy: 0, tyz: 0, tzx: 0 });
        },
      },
    ],
    [t]
  );

  // 主応力バーの正規化
  const maxAbsP = Math.max(
    100,
    Math.abs(orig.principalStresses[0]),
    Math.abs(orig.principalStresses[2])
  );

  const principalLabels = [
    t('$\\sigma_1$ (最大)', '$\\sigma_1$ (Major)'),
    t('$\\sigma_2$ (中間)', '$\\sigma_2$ (Interm.)'),
    t('$\\sigma_3$ (最小)', '$\\sigma_3$ (Minor)'),
  ] as const;

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：主応力（固有値問題）と応力の不変量',
              '1. Concept: Principal Stresses (Eigenproblem) & Stress Invariants'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：主応力と応力の不変量', 'Ch. 3: Principal Stresses & Invariants')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('せん断応力がゼロになる面＝主応力面', 'Planes with Zero Shear Stress = Principal Planes')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {t(
                <>
                  ある特別な法線方向 <MathFormula math="\mathbf{v}" /> では、応力ベクトル <MathFormula math="\mathbf{t}=\boldsymbol{\sigma}\mathbf{v}" /> が法線と平行（<MathFormula math="\sigma\mathbf{v}" />）になり、<strong>せん断応力が消滅</strong>します。これが固有値方程式であり、3つの実固有値が主応力 <MathFormula math="\sigma_1 \ge \sigma_2 \ge \sigma_3" /> です。
                </>,
                <>
                  Along special normal directions <MathFormula math="\mathbf{v}" />, traction <MathFormula math="\mathbf{t}=\boldsymbol{\sigma}\mathbf{v}" /> is parallel to <MathFormula math="\mathbf{v}" /> (<MathFormula math="\sigma\mathbf{v}" />), so <strong>shear stress vanishes</strong>. The three real eigenvalues are the principal stresses <MathFormula math="\sigma_1 \ge \sigma_2 \ge \sigma_3" />.
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\det(\\boldsymbol{\\sigma} - \\sigma\\mathbf{I}) = 0 \\iff \\sigma^3 - I_1\\sigma^2 + I_2\\sigma - I_3 = 0`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              <MathText
                text={t(
                  '体積変化（$p$）とせん断変形・破壊（$J_2, q$）',
                  'Volumetric Compression ($p$) vs. Shear Distortion & Failure ($J_2, q$)'
                )}
              />
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {t(
                <>
                  3次方程式の係数 <MathFormula math="I_1, I_2, I_3" /> は座標軸をどう回転しても変わらない「<strong>不変量</strong>」です。地盤工学では特に平均応力 <MathFormula math="p = I_1/3" />（体積圧縮を支配）と偏差応力不変量 <MathFormula math="J_2" />・軸差応力 <MathFormula math="q = \sqrt{3J_2}" />（せん断破壊・降伏を支配）へ分解して用います。
                </>,
                <>
                  The characteristic coefficients <MathFormula math="I_1, I_2, I_3" /> are rotation <strong>invariants</strong>. Geomechanics splits stress into mean stress <MathFormula math="p = I_1/3" /> (volumetric compression) and deviatoric invariants <MathFormula math="J_2" />, <MathFormula math="q = \sqrt{3J_2}" /> (shear distortion and yield).
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\boldsymbol{\\sigma} = p\\mathbf{I} + \\mathbf{s},\\quad p = \\frac{I_1}{3},\\quad J_2 = \\frac{1}{2}\\mathbf{s}:\\mathbf{s},\\quad q = \\sqrt{3J_2}`}
            />
          </div>
        </div>
      </section>

      {/* 2. 想像 */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('2. 想像：応力成分と「座標回転不変性」実験', '2. Explore: Stress Components & Rotation Invariance')}
          </h2>

          <div className="space-y-2.5">
            <SliderInput label={t('x面垂直応力', 'Normal Stress x')} symbol="σx" symbolTex="\sigma_x" unit="kPa" value={tensor.sxx} min={-100} max={300} step={5} onChange={(v) => update('sxx', v)} />
            <SliderInput label={t('y面垂直応力', 'Normal Stress y')} symbol="σy" symbolTex="\sigma_y" unit="kPa" value={tensor.syy} min={-100} max={300} step={5} onChange={(v) => update('syy', v)} />
            <SliderInput label={t('z面垂直応力', 'Normal Stress z')} symbol="σz" symbolTex="\sigma_z" unit="kPa" value={tensor.szz} min={-100} max={300} step={5} onChange={(v) => update('szz', v)} />
            <SliderInput label={t('xy せん断応力', 'xy Shear Stress')} symbol="τxy" symbolTex="\tau_{xy}" unit="kPa" value={tensor.txy} min={-100} max={100} step={5} onChange={(v) => update('txy', v)} />
            <SliderInput label={t('yz せん断応力', 'yz Shear Stress')} symbol="τyz" symbolTex="\tau_{yz}" unit="kPa" value={tensor.tyz} min={-100} max={100} step={5} onChange={(v) => update('tyz', v)} />
            <SliderInput label={t('zx せん断応力', 'zx Shear Stress')} symbol="τzx" symbolTex="\tau_{zx}" unit="kPa" value={tensor.tzx} min={-100} max={100} step={5} onChange={(v) => update('tzx', v)} />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {t('座標軸を 3D 回転させて不変性を確かめる', 'Rotate 3D Axes to Verify Invariance')}
            </div>
            <SliderInput label={t('z軸まわり回転 (Yaw)', 'Rotation about z (Yaw)')} symbol="α" symbolTex="\alpha" unit="°" value={yaw} min={0} max={180} step={1} onChange={setYaw} />
            <SliderInput label={t('y軸まわり回転 (Pitch)', 'Rotation about y (Pitch)')} symbol="β" symbolTex="\beta" unit="°" value={pitch} min={-90} max={90} step={1} onChange={setPitch} />
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-4">
          {/* 主応力・八面体応力カード */}
          <div className="app-surface rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-sm font-bold">
                <MathText
                  text={t(
                    '算出された主応力 ($\\sigma_1 \\ge \\sigma_2 \\ge \\sigma_3$) と主方向',
                    'Principal Stresses ($\\sigma_1 \\ge \\sigma_2 \\ge \\sigma_3$) & Directions'
                  )}
                />
              </h3>
              <span className="text-xs font-mono-num app-text-muted">
                <MathText
                  text={t(
                    `最大せん断応力 $\\tau_{\\max} = ${round2(orig.tauMax)}$ kPa`,
                    `Max Shear $\\tau_{\\max} = ${round2(orig.tauMax)}$ kPa`
                  )}
                />
              </span>
            </div>

            <div className="space-y-2.5">
              {principalLabels.map((label, idx) => {
                const val = orig.principalStresses[idx];
                const dir = orig.principalDirections[idx];
                const pct = Math.min(100, Math.max(4, (Math.abs(val) / maxAbsP) * 100));
                const colors = [
                  'bg-[var(--diagram-blue)]',
                  'bg-[var(--diagram-indigo)]',
                  'bg-[var(--diagram-teal)]',
                ];
                return (
                  <div key={label} className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        <MathText text={label} /> = <span className="font-mono-num">{round2(val)} kPa</span>
                      </span>
                      <span className="font-mono-num app-text-muted">
                        <MathText
                          text={t(
                            `主方向 $\\mathbf{v}_{${idx + 1}} = (${round4(dir[0])},\\ ${round4(dir[1])},\\ ${round4(dir[2])})$`,
                            `Axis $\\mathbf{v}_{${idx + 1}} = (${round4(dir[0])},\\ ${round4(dir[1])},\\ ${round4(dir[2])})$`
                          )}
                        />
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
                      <div className={`h-full rounded-full ${colors[idx]}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
              <div className="app-surface-subtle rounded-lg p-2.5">
                <div className="app-text-muted">
                  <MathText text={t('平均応力 $p = \\sigma_{\\mathrm{oct}}$', 'Mean Stress $p = \\sigma_{\\mathrm{oct}}$')} />
                </div>
                <div className="font-bold font-mono-num text-sm">{round2(orig.meanStressP)} kPa</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <div className="app-text-muted">
                  <MathText text={t('偏差応力 $q = \\sqrt{3J_2}$', 'Deviatoric $q = \\sqrt{3J_2}$')} />
                </div>
                <div className="font-bold font-mono-num text-sm">{round2(orig.vonMisesQ)} kPa</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <div className="app-text-muted">
                  <MathText text={t('八面体せん断 $\\tau_{\\mathrm{oct}}$', 'Octahedral Shear $\\tau_{\\mathrm{oct}}$')} />
                </div>
                <div className="font-bold font-mono-num text-sm">{round2(orig.tauOct)} kPa</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <div className="app-text-muted">
                  <MathText text={t('第2偏差不変量 $J_2$', '2nd Dev. Invariant $J_2$')} />
                </div>
                <div className="font-bold font-mono-num text-sm">{round2(orig.j2)} kPa²</div>
              </div>
            </div>
          </div>

          {/* 回転前後での行列変化 vs 不変量の一致比較 */}
          <div className="@container app-surface rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                <MathText
                  text={t(
                    `回転座標変換（$\\alpha=${yaw}^\\circ, \\beta=${pitch}^\\circ$）前後での比較`,
                    `Comparison Before vs. After Rotation ($\\alpha=${yaw}^\\circ, \\beta=${pitch}^\\circ$)`
                  )}
                />
              </h3>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                <MathText
                  text={t(
                    '全成分が変化しても $I_1, I_2, I_3, J_2$ は不変！',
                    'Entries change, yet $I_1, I_2, I_3, J_2$ stay invariant!'
                  )}
                />
              </span>
            </div>

            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-xs">
              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto min-w-0">
                <div className="font-semibold mb-1">
                  <MathText
                    text={t(
                      '回転後の成分 $\\boldsymbol{\\sigma}\' = \\mathbf{Q}\\boldsymbol{\\sigma}\\mathbf{Q}^T$ (kPa)',
                      'Rotated Tensor $\\boldsymbol{\\sigma}\' = \\mathbf{Q}\\boldsymbol{\\sigma}\\mathbf{Q}^T$ (kPa)'
                    )}
                  />
                </div>
                <MathFormula
                  block
                  math={`\\begin{pmatrix} ${round2(rotatedTensor.sxx)} & ${round2(rotatedTensor.txy)} & ${round2(rotatedTensor.tzx)} \\\\ ${round2(rotatedTensor.txy)} & ${round2(rotatedTensor.syy)} & ${round2(rotatedTensor.tyz)} \\\\ ${round2(rotatedTensor.tzx)} & ${round2(rotatedTensor.tyz)} & ${round2(rotatedTensor.szz)} \\end{pmatrix}`}
                />
              </div>

              <div className="app-surface-subtle rounded-lg p-3 space-y-1.5 font-mono-num min-w-0">
                <div className="font-semibold font-sans mb-1">
                  {t('不変量の照合（回転前 vs 回転後）', 'Invariant Check (Original vs. Rotated)')}
                </div>
                <div className="flex justify-between">
                  <span><MathText text="$I_1$:" /></span>
                  <span>{round2(orig.i1)} = {round2(rotatedRes.i1)}</span>
                </div>
                <div className="flex justify-between">
                  <span><MathText text="$I_2$:" /></span>
                  <span>{round2(orig.i2)} = {round2(rotatedRes.i2)}</span>
                </div>
                <div className="flex justify-between">
                  <span><MathText text="$I_3$:" /></span>
                  <span>{round2(orig.i3)} = {round2(rotatedRes.i3)}</span>
                </div>
                <div className="flex justify-between text-indigo-700 dark:text-indigo-300 font-bold">
                  <span><MathText text="$J_2$:" /></span>
                  <span>{round2(orig.j2)} = {round2(rotatedRes.j2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第3章：主応力と応力の不変量', 'Ch. 3: Principal Stresses & Invariants')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
