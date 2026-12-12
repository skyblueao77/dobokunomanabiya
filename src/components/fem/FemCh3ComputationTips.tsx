import React, { useId, useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  analyzeFemConvergence,
  clampNum,
  round2,
  round3,
  solvePlaneElasticityMesh,
} from '../../utils/matrixFemPhysics';
import { SliderInput } from '../SliderInput';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface FemCh3Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type BcDemoMode = 'unconstrained' | 'isostatic-3dof' | 'symmetry-half';

export const FemCh3ComputationTips: React.FC<FemCh3Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const uid = useId();
  const arrowRedId = `${uid}-arrow-red`;

  const [aspectBeamLength, setAspectBeamLength] = useState(4.0);
  const [beamHeight, setBeamHeight] = useState(0.5);
  const [bcDemo, setBcDemo] = useState<BcDemoMode>('isostatic-3dof');

  const convPoints = useMemo(
    () =>
      analyzeFemConvergence({
        length: aspectBeamLength,
        height: beamHeight,
        thickness: 0.1,
        youngsGPa: 200,
        poisson: 0.25,
        loadP: 50,
      }),
    [aspectBeamLength, beamHeight]
  );

  const coarseRes = useMemo(
    () =>
      solvePlaneElasticityMesh({
        length: aspectBeamLength,
        height: beamHeight,
        thickness: 0.1,
        youngsGPa: 200,
        poisson: 0.25,
        nx: 2,
        ny: 1,
        mode: 'plane-stress',
        loadCase: 'cantilever-tip-shear',
        loadMagnitude: 50,
      }),
    [aspectBeamLength, beamHeight]
  );

  // Convergence SVG plot: viewBox 0 0 640 250
  const xL = 72;
  const xR = 590;
  const yTop = 44;
  const yBot = 194;
  const maxDof = Math.max(10, convPoints[convPoints.length - 1]?.dofs ?? 90);
  const xDof = (dof: number) => clampNum(xL + (dof / maxDof) * (xR - xL), xL, xR);
  const yRatio = (r: number) => clampNum(yBot - clampNum(r, 0, 1.08) * (yBot - yTop), yTop - 6, yBot);
  const convPath = convPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xDof(pt.dofs).toFixed(1)} ${yRatio(pt.ratioToBeamTheory).toFixed(1)}`)
    .join(' ');

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'fem-ch3-q1',
        kind: 'choice',
        category: t('収束性とエネルギー下界', 'Convergence & Energy Bounds'),
        title: t(
          '問1：適合変位ベース FEM の収束性と剛性評価（上下界の性質）',
          'Q1: Monotonic Stiff-Side Convergence of Conforming Displacement FEM'
        ),
        statement: t(
          '同じ境界条件・荷重を受ける弾性体に対して、適合変位ベースの有限要素（1D線形要素や2D定ひずみ三角形 CST 要素）でメッシュを細分化（$h$-refinement）するとき、計算される変位・コンプライアンスの収束挙動として正しいものはどれか。',
          'For an elastic body discretized with conforming displacement-based finite elements (such as 1D linear bars or 2D CST triangles), how does the computed displacement converge under mesh refinement ($h$-refinement)?'
        ),
        choices: [
          {
            id: 'stiffer-lower-bound',
            label: t(
              'モデルが実際より硬く（変位が小さく）評価される下界解となり、細分化につれて下側から厳密解へ収束する',
              'Discrete FEM overestimates stiffness (smaller displacement / lower bound on strain energy) and converges monotonically from below toward the exact solution'
            ),
          },
          {
            id: 'softer-upper-bound',
            label: t(
              'モデルが実際より柔らかく（変位が大きく）評価されるため、細分化すると変位が減少して厳密解へ収束する',
              'Discrete FEM always underestimates stiffness (larger displacement) and converges from above'
            ),
          },
          {
            id: 'coarse-exact',
            label: t(
              'メッシュが粗い 1×1 分割でも曲げせん断ロッキングが起きないため、1要素で厳密たわみと一致する',
              'Even a coarse 1×1 CST mesh matches Euler-Bernoulli bending deflection exactly without locking'
            ),
          },
        ],
        correctChoiceId: 'stiffer-lower-bound',
        hint: t(
          '最小ポテンシャルエネルギーの原理により、許容変位を要素内の単純な補間空間に制限すると、ひずみエネルギーの下界（剛性の過大評価＝変位過小）となります。',
          'By Minimum Total Potential Energy, restricting admissible displacements to piecewise polynomials yields a stiffer model (smaller displacements) that converges upward toward exact compliance.'
        ),
        steps: [
          {
            label: t('変分原理に基づく下界性', 'Variational lower-bound property'),
            math: '\\Pi(u_{\\text{exact}}) \\le \\Pi(u_h) \\implies U(u_h) \\le U(u_{\\text{exact}}) \\implies |v_h| \\le |v_{\\text{exact}}|',
          },
        ],
        answerSummary: t(
          '適合変位 FEM は実際より硬め（変位過小＝下界）になり、メッシュ細分化で下から厳密解へ近づく',
          'Conforming displacement FEM is overly stiff (lower bound on displacement) and converges from below'
        ),
      },
      {
        id: 'fem-ch3-q2',
        kind: 'choice',
        category: t('境界条件と剛体自由度', 'Boundary Conditions & Rigid Modes'),
        title: t(
          '問2：2次元平面弾性モデルの剛体変位を完全に拘束する最小自由度数',
          'Q2: Minimum Boundary Conditions to Eliminate 2D Rigid-Body Modes'
        ),
        statement: t(
          '2次元平面弾性（$x$-$y$ 平面内）の有限要素モデルにおいて、全体剛性行列 $\\mathbf{K}$ の特異性（剛体運動モード）を取り除くために拘束が必要な最小の独立自由度数はいくつか。',
          'In a 2D plane-elasticity FEM model, what is the minimum number of non-collinear displacement DOFs that must be restrained to remove all rigid-body motions and make $\\mathbf{K}_{ff}$ invertible?'
        ),
        choices: [
          {
            id: 'three-dof',
            label: t(
              '3自由度（x並進、y並進、面内回転の3つの剛体運動を止めるピン＋ローラー拘束など）',
              '3 DOFs (blocking x-translation, y-translation, and in-plane rotation — e.g., pin u=v=0 at one node plus v=0 at a distinct node)'
            ),
          },
          {
            id: 'two-dof',
            label: t(
              '2自由度（1節点のみピン固定 $u=v=0$ とすれば面内回転も自動的に止まる）',
              '2 DOFs (pinning one node u=v=0 automatically prevents in-plane rotation)'
            ),
          },
          {
            id: 'six-dof',
            label: t(
              '6自由度（3次元と同様に6つの剛体自由度が存在するため）',
              '6 DOFs (identical to 3D solid mechanics)'
            ),
          },
        ],
        correctChoiceId: 'three-dof',
        hint: t(
          '2次元平面内の剛体運動は「$x$ 方向並進」「$y$ 方向並進」「$z$ 軸周り回転」の3種類です。',
          'Rigid-body motions in a 2D plane consist of two translations ($T_x, T_y$) and one in-plane rotation ($R_z$).'
        ),
        steps: [
          {
            label: t('2次元剛体自由度の構成', 'Count independent 2D rigid-body modes'),
            math: '\\text{Modes}(2\\text{D}) = \\{T_x,\\; T_y,\\; R_z\\} \\implies n_{\\text{min}} = 3',
          },
        ],
        answerSummary: t(
          '最小 3 自由度（ピン 2 成分 ＋ 離れた節点のローラー 1 成分）',
          'Minimum 3 DOFs (one pin u=v=0 plus one non-collinear roller support)'
        ),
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
              '第3章（トピック13）：有限要素法計算のポイント（メッシュ品質・収束性・境界条件・検証）',
              'Ch. 3 (Topic 13): Practical FEM Modeling & Numerical Verification Tips'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章 / 全4章', 'Chapter 3 of 4')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① メッシュ分割と下界収束・せん断ロッキング', '1. Mesh Refinement, Stiff Bound & Shear Locking')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn
                ? 'Linear 3-node CST triangles suffer parasitic shear stiffness in bending. Refining the mesh—especially across beam depth—mitigates shear locking as displacements converge from the stiff lower bound.'
                : '定ひずみ三角形（CST）要素で曲げを受ける部材を粗く分割すると「見かけのせん断剛性（せん断ロッキング）」で過度に硬くなります。高さ方向の分割数増や応力集中部の局所細分化が不可欠です。'}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 最小拘束（3DOF）と対称境界条件の活用', '2. Rigid-Body Restraints (3 DOFs) & Symmetry')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn
                ? 'In 2D, restraining fewer than 3 independent DOFs leaves det(K)=0. Exploiting structural symmetry cuts model size by half or quarter: constrain normal displacement to zero and shear traction to zero along the symmetry plane.'
                : '2次元では並進2＋回転1＝最小3自由度を止めないと求解不能になります。一方、過剰拘束は人工的な反力を生みます。対称構造では対称面上の法線変位を 0 に固定して計算規模を半分・1/4に削減できます。'}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ バンド幅・条件数・解析結果の健全性チェック', '3. Banded Storage, Conditioning & Sanity Checks')}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn
                ? 'Global stiffness K is symmetric and sparse/banded—renumbering nodes keeps bandwidth small. Always check reaction equilibrium (Sum F + Sum R = 0) and avoid extreme aspect ratios (> 5) or Young modulus jumps (> 1e6).'
                : '全体剛性行列 K は対称・疎（バンド行列）であり節点番号付けでメモリ効率が劇的に向上します。計算後は必ず「反力合計＋荷重合計＝0」、アスペクト比（< 5 推奨）、不連続応力ジャンプの大きさを確認します。'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-5 space-y-5 shadow-sm">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '2. 想像：メッシュ収束曲線（h-refinement）と境界条件・対称性診断',
              '2. Visualize: Mesh Convergence Curve (CST vs Beam Theory) & Boundary Conditions'
            )}
          </h2>
          <p className="text-xs app-text-muted mt-0.5">
            {t(
              'スパン比 L/H を変えて CST メッシュのせん断ロッキングと分割細分化（1×1 → 8×4）による収束を確認し、2D 拘束パターンの違いを切り替えて学べます。',
              'Vary L/H aspect ratio to observe CST shear locking vs h-refinement (1×1 to 8×4), and compare 2D boundary-condition configurations.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            <div className="app-surface-subtle rounded-lg p-4 space-y-2.5">
              <SliderInput
                label={t('片持ちはり長さ L', 'Cantilever Length L')}
                symbol="L"
                unit="m"
                value={aspectBeamLength}
                min={1.0}
                max={6.0}
                step={0.5}
                onChange={setAspectBeamLength}
              />
              <SliderInput
                label={t('はりせい H', 'Beam Depth H')}
                symbol="H"
                unit="m"
                value={beamHeight}
                min={0.3}
                max={2.0}
                step={0.1}
                onChange={setBeamHeight}
              />

              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div className="app-surface rounded-md p-2.5">
                  <div className="app-text-muted">{t('細長比 L/H', 'Slenderness L/H')}</div>
                  <div className="font-mono font-bold text-sm">
                    {round2(aspectBeamLength / beamHeight)}
                  </div>
                </div>
                <div className="app-surface rounded-md p-2.5">
                  <div className="app-text-muted">{t('2×1 粗メッシュ変位比', 'Coarse 2×1 Ratio')}</div>
                  <div className="font-mono font-bold text-sm text-rose-600 dark:text-rose-400">
                    {round3(coarseRes.beamTheoryRatio)} × Exact
                  </div>
                </div>
                <div className="app-surface rounded-md p-2.5">
                  <div className="app-text-muted">{t('8×4 メッシュ変位比', 'Fine 8×4 Ratio')}</div>
                  <div className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    {round3(convPoints[convPoints.length - 1]?.ratioToBeamTheory ?? 0)} × Exact
                  </div>
                </div>
                <div className="app-surface rounded-md p-2.5">
                  <div className="app-text-muted">{t('2×1 要素アスペクト比', '2×1 Max Aspect')}</div>
                  <div className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400">
                    {round2(coarseRes.maxAspectRatio)}
                  </div>
                </div>
              </div>
            </div>

            {/* BC Pattern switcher */}
            <div className="app-surface-subtle rounded-lg p-4 space-y-2.5">
              <div className="text-xs font-bold">
                {t('2次元境界条件パターンの切替', 'Inspect 2D Boundary Condition Cases')}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('境界条件比較パターン', 'Select boundary condition case')}>
                {(
                  [
                    { id: 'unconstrained', label: t('無拘束 (特異)', 'Unconstrained (Singular)') },
                    { id: 'isostatic-3dof', label: t('最小3自由度 (静定)', 'Min 3-DOF (Isostatic)') },
                    { id: 'symmetry-half', label: t('対称半モデル', 'Half Symmetry') },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={bcDemo === item.id}
                    onClick={() => setBcDemo(item.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      bcDemo === item.id
                        ? 'bg-blue-600 text-white'
                        : 'app-surface hover:opacity-80'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs app-text-muted leading-relaxed">
                {bcDemo === 'unconstrained' &&
                  t(
                    '拘束自由度が 0 個のため、剛体並進 (Tx, Ty) と剛体回転 (Rz) が抑えられず det(K) = 0 となり解けません。',
                    '0 restrained DOFs leave rigid-body Tx, Ty, and Rz free; det(K) = 0 prevents solving.'
                  )}
                {bcDemo === 'isostatic-3dof' &&
                  t(
                    '左下ピン (u=0, v=0) で並進2自由度、右下ローラー (v=0) で回転1自由度を止め、不要な拘束反力を発生させずに det(Kff) > 0 とします。',
                    'Pin at bottom-left (u=v=0) plus roller at bottom-right (v=0) locks all 3 rigid modes without introducing spurious thermal/Poisson restraint.'
                  )}
                {bcDemo === 'symmetry-half' &&
                  t(
                    '対称軸上（x=0）のすべての節点で法線方向変位 u=0 を与えることで計算コストを半減し、垂直反力とせん断零条件を自然に満たします。',
                    'Symmetry boundary x=0 constrains normal displacement u=0 along the centerline while leaving y-displacement free, halving total DOFs.'
                  )}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {/* SVG 1: Convergence Chart */}
            <div className="app-surface-subtle rounded-lg p-3">
              <svg
                viewBox="0 0 640 250"
                className="w-full h-auto"
                role="img"
                aria-label={t('CST要素メッシュ分割細分化によるたわみ収束曲線', 'CST mesh refinement convergence curve')}
              >
                <SvgMathText
                  x={16}
                  y={20}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={t('h-細分化（DOFs増加）による先端たわみ比 v_{FEM} / v_{Beam} の下界収束', 'Mesh Refinement (h-Refinement): Tip Deflection Ratio v_{FEM} / v_{Beam}')}
                />
                {/* Axes */}
                <line x1={xL} y1={yTop} x2={xL} y2={yBot} stroke="var(--text-muted)" strokeWidth="1.2" />
                <line x1={xL} y1={yBot} x2={xR} y2={yBot} stroke="var(--text-muted)" strokeWidth="1.2" />
                {/* 1.00 reference line */}
                <line
                  x1={xL}
                  y1={yRatio(1.0)}
                  x2={xR}
                  y2={yRatio(1.0)}
                  stroke="var(--diagram-emerald)"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                />
                <SvgMathText
                  x={xL - 6}
                  y={yRatio(1.0) + 4}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--diagram-emerald)"
                  text="1.00"
                />
                <SvgMathText
                  x={xL - 6}
                  y={yBot}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-muted)"
                  text="0.0"
                />

                <path d={convPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="3" />
                {convPoints.map((pt, i) => {
                  const cx = xDof(pt.dofs);
                  const cy = yRatio(pt.ratioToBeamTheory);
                  const labelY = i % 2 === 0 ? cy - 10 : cy + 16;
                  return (
                    <g key={pt.label}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r="4.5"
                        fill="var(--diagram-blue)"
                        stroke="var(--surface-card)"
                        strokeWidth="1.5"
                      />
                      <SvgMathText
                        x={clampNum(cx, xL + 18, xR - 18)}
                        y={clampNum(labelY, yTop + 10, yBot - 6)}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fill="var(--diagram-blue)"
                        text={`${pt.label}`}
                      />
                    </g>
                  );
                })}
                <SvgMathText
                  x={16}
                  y={236}
                  fontSize="10"
                  fill="var(--text-muted)"
                  text={t('細長比 L/H が大きいほど粗い 1×1 CST 要素はせん断ロッキングで硬くなり、分割増で 1.0 へ漸近', 'Higher L/H intensifies coarse-CST shear locking; refining nx×ny converges monotonically from below')}
                />
              </svg>
            </div>

            {/* SVG 2: Boundary Condition Diagram */}
            <div className="app-surface-subtle rounded-lg p-3">
              <svg
                viewBox="0 0 640 200"
                className="w-full h-auto"
                role="img"
                aria-label={t('2次元境界条件と剛体自由度モデル図', '2D boundary condition and rigid-body modes diagram')}
              >
                <defs>
                  <marker id={arrowRedId} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                    <polygon points="0,0 8,3 0,6" fill="var(--diagram-red)" />
                  </marker>
                </defs>
                <SvgMathText
                  x={16}
                  y={20}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="var(--text-primary)"
                  text={
                    bcDemo === 'unconstrained'
                      ? t('無拘束モデル：Tx, Ty, Rz が自由（det K = 0 で特異）', 'Unconstrained Mesh: Free Tx, Ty, Rz Rigid Modes (det K = 0)')
                      : bcDemo === 'isostatic-3dof'
                        ? t('静定最小拘束（3 DOF）：ピン(u=v=0) + ローラー(v=0)', 'Minimal 3-DOF Restraint: Pin (u=v=0) + Roller (v=0)')
                        : t('対称半モデル：対称線 x=0 で法線変位 u = 0 のみ固定', 'Half Symmetry Model: Normal Displacement u = 0 along Centerline')
                  }
                />

                {/* Mesh block */}
                <rect
                  x={190}
                  y={48}
                  width={260}
                  height={92}
                  rx="2"
                  fill="var(--diagram-blue-fill)"
                  stroke="var(--diagram-blue)"
                  strokeWidth="2"
                />
                <line x1={320} y1={48} x2={320} y2={140} stroke="var(--diagram-blue)" strokeWidth="1" strokeDasharray="4 3" />
                <line x1={190} y1={94} x2={450} y2={94} stroke="var(--diagram-blue)" strokeWidth="1" strokeDasharray="4 3" />

                {bcDemo === 'unconstrained' && (
                  <>
                    <line x1={470} y1={94} x2={526} y2={94} stroke="var(--diagram-red)" strokeWidth="2.4" markerEnd={`url(#${arrowRedId})`} />
                    <SvgMathText x={542} y={98} fontSize="11" fontWeight="700" fill="var(--diagram-red)" text="T_x" />
                    <line x1={320} y1={148} x2={320} y2={176} stroke="var(--diagram-red)" strokeWidth="2.4" markerEnd={`url(#${arrowRedId})`} />
                    <SvgMathText x={338} y={172} fontSize="11" fontWeight="700" fill="var(--diagram-red)" text="T_y, R_z ≠ 0" />
                  </>
                )}

                {bcDemo === 'isostatic-3dof' && (
                  <>
                    <polygon points="190,140 176,162 204,162" fill="var(--diagram-emerald-fill, var(--diagram-teal-fill))" stroke="var(--diagram-emerald)" strokeWidth="2" />
                    <SvgMathText x={190} y={182} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text="Pin: u = 0, v = 0" />
                    <polygon points="450,140 436,158 464,158" fill="none" stroke="var(--diagram-emerald)" strokeWidth="2" />
                    <circle cx="443" cy="164" r="3" fill="var(--diagram-emerald)" />
                    <circle cx="457" cy="164" r="3" fill="var(--diagram-emerald)" />
                    <SvgMathText x={450} y={184} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text="Roller: v = 0" />
                  </>
                )}

                {bcDemo === 'symmetry-half' && (
                  <>
                    <line x1={182} y1={38} x2={182} y2={154} stroke="var(--diagram-emerald)" strokeWidth="2.2" strokeDasharray="6 3" />
                    <circle cx="190" cy="48" r="4" fill="var(--diagram-emerald)" />
                    <circle cx="190" cy="94" r="4" fill="var(--diagram-emerald)" />
                    <circle cx="190" cy="140" r="4" fill="var(--diagram-emerald)" />
                    <SvgMathText x={165} y={96} textAnchor="end" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text="u = 0 (Sym)" />
                    <polygon points="450,140 436,158 464,158" fill="none" stroke="var(--diagram-emerald)" strokeWidth="2" />
                    <SvgMathText x={450} y={182} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text="v = 0" />
                  </>
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* Verification Checklist Table */}
        <div
          className="table-scroll-region rounded-lg border border-[var(--border-subtle)]"
          tabIndex={0}
          role="region"
          aria-label={t('FEM 計算結果の健全性チェックリスト', 'FEM Verification Checklist Table')}
        >
          <table className="responsive-data-table w-full text-xs border-collapse">
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)] text-left">
                <th scope="col" className="px-3 py-2">{t('検証項目', 'Verification Check')}</th>
                <th scope="col" className="px-3 py-2">{t('合格基準・確認方法', 'Criterion & Method')}</th>
                <th scope="col" className="px-3 py-2">{t('異常時の代表原因', 'Typical Failure Cause')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <td data-label={t('検証項目', 'Verification Check')} className="px-3 py-2 font-semibold">
                  {t('全体つり合い確認', 'Global Equilibrium')}
                </td>
                <td data-label={t('合格基準・確認方法', 'Criterion & Method')} className="px-3 py-2">
                  <MathText text="$\sum \mathbf{R} + \sum \mathbf{F} \approx \mathbf{0}$" />
                </td>
                <td data-label={t('異常時の代表原因', 'Typical Failure Cause')} className="px-3 py-2 app-text-muted">
                  {t('符号ミス・要素連結テーブルの節点番号逆順', 'Sign error or inverted element connectivity')}
                </td>
              </tr>
              <tr>
                <td data-label={t('検証項目', 'Verification Check')} className="px-3 py-2 font-semibold">
                  {t('メッシュ収束試験', 'Mesh Convergence')}
                </td>
                <td data-label={t('合格基準・確認方法', 'Criterion & Method')} className="px-3 py-2">
                  {t('要素サイズを半減して注目値の変化 < 2–5%', 'Halve element size and verify < 2–5% change')}
                </td>
                <td data-label={t('異常時の代表原因', 'Typical Failure Cause')} className="px-3 py-2 app-text-muted">
                  {t('曲げ部のせん断ロッキング・応力特異点近傍', 'Coarse-mesh shear locking or re-entrant corner singularity')}
                </td>
              </tr>
              <tr>
                <td data-label={t('検証項目', 'Verification Check')} className="px-3 py-2 font-semibold">
                  {t('パッチテスト (一様応力)', 'Constant-Stress Patch Test')}
                </td>
                <td data-label={t('合格基準・確認方法', 'Criterion & Method')} className="px-3 py-2">
                  {t('一様引張で全要素が厳密応力と一致', 'Uniform tension matches exact stress in every element')}
                </td>
                <td data-label={t('異常時の代表原因', 'Typical Failure Cause')} className="px-3 py-2 app-text-muted">
                  {t('過剰拘束（ポアソン横縮み阻害）や面積符号反転', 'Over-restrained lateral Poisson contraction or inverted Jacobian')}
                </td>
              </tr>
              <tr>
                <td data-label={t('検証項目', 'Verification Check')} className="px-3 py-2 font-semibold">
                  {t('要素形状品質', 'Element Aspect Ratio')}
                </td>
                <td data-label={t('合格基準・確認方法', 'Criterion & Method')} className="px-3 py-2">
                  {t('細長比 < 5、三角形内角 30°–120°', 'Aspect ratio < 5, interior angles 30°–120°')}
                </td>
                <td data-label={t('異常時の代表原因', 'Typical Failure Cause')} className="px-3 py-2 app-text-muted">
                  {t('針状要素による剛性行列条件数悪化', 'Needle-shaped elements causing ill-conditioned Kff')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. 確認・定着パート */}
      <ChapterExercisePanel
        chapterTitle={t('第3章の確認演習', 'Chapter 3 Practice Exercises')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
