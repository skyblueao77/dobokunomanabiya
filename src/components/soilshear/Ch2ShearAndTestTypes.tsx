import React, { useId, useMemo, useState } from 'react';
import {
  calculateConsolidationVsShear,
  type LoadingProcess,
  type SoilDensityState,
} from '../../utils/soilShearPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

interface Ch2Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch2ShearAndTestTypes: React.FC<Ch2Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const tableCaptionId = useId();
  const [process, setProcess] = useState<LoadingProcess>('shear');
  const [density, setDensity] = useState<SoilDensityState>('dense');
  const [p0Kpa, setP0Kpa] = useState(100);
  const [phiDeg, setPhiDeg] = useState(32);
  const [progressPct, setProgressPct] = useState(80);

  const res = useMemo(
    () =>
      calculateConsolidationVsShear({
        process,
        density,
        p0Kpa,
        k0: 0.5,
        phiDeg,
        progress: progressPct / 100,
      }),
    [process, density, p0Kpa, phiDeg, progressPct]
  );

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'shear-ch2-q1',
        title: t(
          '問1：圧密とせん断の本質的違い（応力比による区別）',
          'Q1: Fundamental Distinction Between Consolidation & Shearing (Stress Ratio)'
        ),
        category: t('せん断の定義', 'Definition of Shear'),
        statement: t(
          '一次元圧密（$K_0$ 圧密）とせん断載荷では、いずれも主応力差 $q$ が増大し得る。両者を応力比に着目して区別する現象論的定義として正しいものはどれか。',
          'Deviator stress $q$ can increase during both 1D ($K_0$) consolidation and shearing. Which phenomenological definition correctly distinguishes them via stress ratio?'
        ),
        kind: 'choice',
        choices: [
          {
            id: 'a',
            label: t(
              '圧密は応力比（$\\tau/\\sigma\'$ や $q/p\'$）が一定のまま応力が増大する過程、せん断は応力比が増大して破壊に向かう過程',
              'Consolidation increases stresses at a constant stress ratio ($\\tau/\\sigma\'$ or $q/p\'$), whereas shearing increases the stress ratio toward failure'
            ),
          },
          {
            id: 'b',
            label: t(
              '圧密は体積が膨張する過程、せん断は体積が常に一定に保たれる過程',
              'Consolidation causes volume expansion, whereas shearing always keeps volume constant'
            ),
          },
          {
            id: 'c',
            label: t(
              '圧密はせん断応力 $\\tau$ が常にゼロの過程、せん断は垂直応力 $\\sigma$ がゼロの過程',
              'Consolidation has $\\tau = 0$ everywhere, whereas shearing has $\\sigma = 0$ everywhere'
            ),
          },
          {
            id: 'd',
            label: t(
              '圧密は砂のみに起きる現象、せん断は粘土のみに起きる現象',
              'Consolidation occurs only in sand, and shearing occurs only in clay'
            ),
          },
        ],
        correctChoiceId: 'a',
        hint: t(
          '$K_0$ 圧密では水平有効応力と鉛直有効応力の比 $\\sigma\'_r / \\sigma\'_a = K_0$ が一定のまま圧密（密実化）が進むため、破壊線には到達しません。',
          'During $K_0$ consolidation, $\\sigma\'_r / \\sigma\'_a = K_0$ stays constant as the soil densifies, so the stress path never reaches the failure line.'
        ),
        steps: [
          {
            label: t('圧密過程の応力比を確認する', 'Check the stress ratio in consolidation'),
            math: '\\frac{\\sigma\'_r}{\\sigma\'_a} = K_0 = \\text{const.} \\implies \\frac{q}{p\'} = \\frac{3(1-K_0)}{1+2K_0} = \\text{const.}',
          },
          {
            label: t('せん断過程の応力比変化を確認する', 'Check the stress ratio in shearing'),
            math: t(
              '\\frac{\\tau}{\\sigma\'} \\text{ または } \\frac{q}{p\'} \\text{ が増大し、破壊線 } q = Mp\' \\text{ へ接近する}',
              '\\frac{\\tau}{\\sigma\'} \\text{ or } \\frac{q}{p\'} \\text{ increases toward failure line } q = Mp\''
            ),
          },
        ],
        answerSummary: t(
          '圧密は応力比一定（密実化）、せん断は応力比増大（破壊・すべりへ向かう過程）',
          'Consolidation: constant stress ratio (densification); Shearing: increasing stress ratio toward failure'
        ),
        onApplyPreset: () => {
          setProcess('consolidation');
          setProgressPct(90);
        },
      },
      {
        id: 'shear-ch2-q2',
        title: t(
          '問2：ダイレイタンシーと排水・吸水挙動',
          'Q2: Dilatancy & Drainage vs. Water Intake'
        ),
        category: t('ダイレイタンシー特性', 'Dilatancy Behavior'),
        statement: t(
          '排水条件のもとでせん断応力を作用させたとき、「密な砂・過圧密粘土」と「緩い砂・正規圧密粘土」が示すダイレイタンシー挙動の組み合わせとして正しいものはどれか。',
          'During drained shearing, which pair correctly describes the dilatancy of dense sand / overconsolidated clay vs. loose sand / normally consolidated clay?'
        ),
        kind: 'choice',
        choices: [
          {
            id: 'a',
            label: t(
              '密な砂は正のダイレイタンシー（体積膨張・吸水）、緩い砂は負のダイレイタンシー（体積収縮・排水）を示す',
              'Dense sand shows positive dilatancy (dilation & water intake); loose sand shows negative dilatancy (contraction & drainage)'
            ),
          },
          {
            id: 'b',
            label: t(
              '密な砂は負のダイレイタンシー（体積収縮・排水）、緩い砂は正のダイレイタンシー（体積膨張・吸水）を示す',
              'Dense sand shows negative dilatancy (contraction & drainage); loose sand shows positive dilatancy (dilation & water intake)'
            ),
          },
          {
            id: 'c',
            label: t(
              '密な砂・緩い砂ともにせん断中は体積変化が一切生じない',
              'Neither dense nor loose sand changes volume during shearing'
            ),
          },
          {
            id: 'd',
            label: t(
              '正のダイレイタンシーでは間隙水が外部へ排水される',
              'Positive dilatancy expels pore water out of the specimen'
            ),
          },
        ],
        correctChoiceId: 'a',
        hint: t(
          '密に詰まった粒子は乗り越え合うために隙間が広がって（膨張して）周囲から水を吸い込みます。',
          'Tightly packed grains climb over one another during shear, expanding the voids and drawing water inward.'
        ),
        steps: [
          {
            label: t(
              '正のダイレイタンシー（密な砂・過圧密粘土）',
              'Positive dilatancy (dense sand / OC clay)'
            ),
            math: t(
              '\\text{粒子同士が乗り越え合う} \\implies \\text{体積膨張 } (\\Delta V > 0,\\; \\varepsilon_v < 0) \\implies \\text{周囲から吸水}',
              '\\text{Grains climb over neighbors} \\implies \\text{Dilation } (\\Delta V > 0,\\; \\varepsilon_v < 0) \\implies \\text{Water intake}'
            ),
          },
          {
            label: t(
              '負のダイレイタンシー（緩い砂・正規圧密粘土）',
              'Negative dilatancy (loose sand / NC clay)'
            ),
            math: t(
              '\\text{粒子が隙間に落ち込む} \\implies \\text{体積収縮 } (\\Delta V < 0,\\; \\varepsilon_v > 0) \\implies \\text{間隙水を排水}',
              '\\text{Grains fall into voids} \\implies \\text{Contraction } (\\Delta V < 0,\\; \\varepsilon_v > 0) \\implies \\text{Water drainage}'
            ),
          },
        ],
        answerSummary: t(
          '密な砂は正のダイレイタンシー（膨張・吸水）、緩い砂は負のダイレイタンシー（収縮・排水）',
          'Dense sand: positive dilatancy (dilation & intake); Loose sand: negative dilatancy (contraction & drainage)'
        ),
        onApplyPreset: () => {
          setProcess('shear');
          setDensity('dense');
          setProgressPct(85);
        },
      },
    ],
    [t]
  );

  // p'-q plot coordinates
  const maxP = Math.max(260, res.pPrime * 1.15);
  const maxQ = Math.max(220, res.criticalSlopeM * maxP * 1.05);
  const mapP = (p: number) => 36 + (p / maxP) * 208;
  const mapQ = (q: number) => 162 - (q / maxQ) * 120;

  // Mohr circle coordinates
  const maxSig = Math.max(320, res.sigmaA * 1.15);
  const scaleSig = 205 / maxSig;
  const mOriginX = 32;
  const mOriginY = 166;
  const tanPhi = Math.tan((phiDeg * Math.PI) / 180);
  const envLen = Math.min(205, (mOriginY - 42) / Math.max(0.01, tanPhi));

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：せん断とは？／ダイレイタンシー／直接せん断と間接せん断',
              '1. Understand: What is Shear? / Dilatancy / Direct vs. Indirect Shear'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第2章：土のせん断特性と試験分類', 'Ch. 2: Soil Shear & Test Types')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('① 「せん断」の力学的・現象論的定義', '1. Mechanical Definition of Shear')}
            </h3>
            <p className="text-xs app-text-muted">
              {t('地盤内部の任意の面に', 'When ')}
              <strong>{t('せん断応力 ', 'shear stress ')}<MathFormula math="\tau" /></strong>
              {t(' が作用して形状変化（せん断変形）が生じ、進行とともに局所的なズレ（', ' acts on an internal plane, distortion occurs and eventually localizes into a ')}
              <strong>{t('せん断面・すべり面', 'shear band / slip plane')}</strong>
              {t('）が顕在化します。抵抗の限界値が', '. The peak resistance is the ')}
              <strong>{t('せん断強度 ', 'shear strength ')}<MathFormula math="\tau_f" /></strong>
              {t(' です。', '.')}
            </p>
            <ul className="text-xs app-text-muted list-disc pl-4 space-y-1">
              <li>
                <strong>{t('圧密', 'Consolidation')}</strong>
                {t('：応力比（', ': densification with ')}
                <MathFormula math="\sigma'_r/\sigma'_a = K_0" />
                {t('）が', ' held ')}
                <strong>{t('一定', 'constant')}</strong>
                {t('のまま密実化する過程', '')}
              </li>
              <li>
                <strong>{t('せん断', 'Shearing')}</strong>
                {t('：応力比（', ': loading with ')}
                <MathFormula math="\tau/\sigma'" />
                {t(' や ', ' or ')}
                <MathFormula math="q/p'" />
                {t('）が', ' ')}
                <strong>{t('増大', 'increasing')}</strong>
                {t('して破壊へ向かう過程', ' toward failure')}
              </li>
            </ul>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('② 支配5要因とダイレイタンシー', '2. Five Controlling Factors & Dilatancy')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Shear behavior depends on soil type plus 5 key factors:{' '}
                  <strong>
                    moisture, density, confining stress, stress history (NC/OC), and drainage
                  </strong>
                  . Volume change induced by shearing (rather than isotropic compression) is called{' '}
                  <strong>dilatancy</strong>.
                </>
              ) : (
                <>
                  せん断特性は土の種類に加え、
                  <strong>
                    含水状態・密度状態・応力状態（拘束圧）・応力履歴（正規／過圧密）・排水条件
                  </strong>
                  の5要因に支配されます。等方応力ではなく
                  <strong>せん断による体積変化</strong>を<strong>ダイレイタンシー</strong>
                  と呼びます。
                </>
              )}
            </p>
            <ul className="text-xs app-text-muted list-disc pl-4 space-y-1">
              <li>
                <strong>{t('正のダイレイタンシー', 'Positive dilatancy')}</strong>
                {t('（密な砂・過圧密粘土）：乗り越えにより', ' (dense sand / OC clay): grains climb -> ')}
                <strong>{t('膨張・吸水', 'dilation & intake')}</strong>
              </li>
              <li>
                <strong>{t('負のダイレイタンシー', 'Negative dilatancy')}</strong>
                {t('（緩い砂・正規圧密粘土）：落ち込みにより', ' (loose sand / NC clay): grains drop -> ')}
                <strong>{t('収縮・排水', 'contraction & drainage')}</strong>
              </li>
            </ul>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('③ 直接せん断 vs 間接せん断の概要', '3. Direct Shear vs. Indirect Shear')}
            </h3>
            <p className="text-xs app-text-muted">
              {t('室内せん断試験は、せん断応力を供試体に与える機構によって', 'Laboratory tests are classified by how shear stress is applied: ')}
              <strong>{t('直接せん断試験', 'direct shear tests')}</strong>
              {t('（一面せん断など）と', ' (e.g., shear box) vs. ')}
              <strong>{t('間接せん断試験', 'indirect shear tests')}</strong>
              {t('（三軸圧縮試験など）に大別されます。', ' (e.g., triaxial compression).')}
            </p>
            <MathFormula
              wrap
              math={t(
                `\\text{直接: } \\tau = \\frac{T}{A} \\quad\\text{vs}\\quad \\text{間接: } q = \\sigma_a - \\sigma_r`,
                `\\text{Direct: } \\tau = \\frac{T}{A} \\quad\\text{vs}\\quad \\text{Indirect: } q = \\sigma_a - \\sigma_r`
              )}
            />
          </div>
        </div>

        {/* 直接せん断と間接せん断の比較表 */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <caption id={tableCaptionId} className="sr-only">
              {t(
                '直接せん断試験（一面せん断）と間接せん断試験（三軸圧縮）の比較',
                'Comparison between direct shear and indirect (triaxial) shear tests'
              )}
            </caption>
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('比較項目', 'Criterion')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('直接せん断試験（代表：一面せん断試験）', 'Direct Shear Test (e.g., Direct Shear Box)')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('間接せん断試験（代表：三軸圧縮試験）', 'Indirect Shear Test (e.g., Triaxial Test)')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('せん断応力の与え方', 'Shear Application')}
                </th>
                <td data-label={t('直接せん断', 'Direct Shear')} className="px-3.5 py-2.5">
                  {t('設定したせん断面にせん断応力 ', 'Applies and measures shear stress ')}
                  <MathFormula math="\tau" />
                  {t(' を', ' ')}
                  <strong>{t('直接', 'directly')}</strong>
                  {t('作用・計測する', ' on a predetermined plane')}
                </td>
                <td data-label={t('間接せん断', 'Indirect Shear')} className="px-3.5 py-2.5">
                  {t('軸圧 ', 'Controls axial ')}
                  <MathFormula math="\sigma_a" />
                  {t(' と側圧 ', ' and radial ')}
                  <MathFormula math="\sigma_r" />
                  {t(' の差（', ' stress difference (')}
                  <MathFormula math="q = \sigma_a - \sigma_r" />
                  {t('）を制御し、モール円を介して', '), inducing ')}
                  <strong>{t('間接的', 'indirectly')}</strong>
                  {t('に ', ' ')}
                  <MathFormula math="\tau" />
                  {t(' を発生させる', ' via Mohr’s circle')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('せん断面の決定', 'Failure Plane')}
                </th>
                <td data-label={t('直接せん断', 'Direct Shear')} className="px-3.5 py-2.5">
                  {t('上下せん断箱の境界面に', '')}
                  <strong>{t('強制的に固定', 'Forced along')}</strong>
                  {t('される', ' the horizontal gap between upper/lower boxes')}
                </td>
                <td data-label={t('間接せん断', 'Indirect Shear')} className="px-3.5 py-2.5">
                  {t('供試体内部の最も弱く破壊規準に達した面に', '')}
                  <strong>{t('自律的に発生', 'Forms naturally')}</strong>
                  {t('する', ' along the weakest plane reaching failure')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('主応力・応力経路', 'Principal Stresses & Path')}
                </th>
                <td data-label={t('直接せん断', 'Direct Shear')} className="px-3.5 py-2.5">
                  {t(
                    'せん断中に主応力方向が回転し、全応力・有効応力の厳密な分離が難しい',
                    'Principal stress axes rotate during shear; hard to separate total and effective stress paths strictly'
                  )}
                </td>
                <td data-label={t('間接せん断', 'Indirect Shear')} className="px-3.5 py-2.5">
                  {t('2主応力（', 'Independently controls ')}
                  <MathFormula math="\sigma_1, \sigma_3" />
                  {t('）と間隙水圧 ', ' and measures pore pressure ')}
                  <MathFormula math="u" />
                  {t(' を独立制御・計測でき、応力経路（', ', enabling exact ')}
                  <MathFormula math="p'" />−<MathFormula math="q" />
                  {t(' 空間）を厳密追跡可能', ' effective stress tracking')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('排水制御と実用性', 'Drainage & Practicality')}
                </th>
                <td data-label={t('直接せん断', 'Direct Shear')} className="px-3.5 py-2.5">
                  {t(
                    '装置・操作が簡便で大型化も容易だが、排水・水圧制御が困難',
                    'Simple apparatus and easy to scale up, but drainage and pore-pressure control are difficult'
                  )}
                </td>
                <td data-label={t('間接せん断', 'Indirect Shear')} className="px-3.5 py-2.5">
                  {t(
                    '排水・非排水の切り替えと間隙水圧計測が精密に行え、信頼性が高い',
                    'Allows precise drained/undrained switching and pore-pressure measurement with high reliability'
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 想像 */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            <MathText
              text={t(
                "2. 想像：圧密 vs せん断（$p'$−$q$ 経路＆モール円連動）",
                "2. Imagine: Consolidation vs. Shear ($p'$–$q$ Path & Mohr's Circle)"
              )}
            />
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">
              {t('載荷過程の選択', 'Loading Process')}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                aria-pressed={process === 'consolidation'}
                onClick={() => setProcess('consolidation')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  process === 'consolidation'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text={t('$K_0$ 圧密（応力比一定）', '$K_0$ Consolidation (const. ratio)')} />
              </button>
              <button
                type="button"
                aria-pressed={process === 'shear'}
                onClick={() => setProcess('shear')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  process === 'shear'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('せん断載荷（応力比増大）', 'Shearing (ratio increases)')}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">
              {t('土の初期密度状態', 'Initial Soil Density')}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                aria-pressed={density === 'dense'}
                onClick={() => setDensity('dense')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  density === 'dense'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('密な砂（正のダイレイタンシー）', 'Dense Sand (+ Dilatancy)')}
              </button>
              <button
                type="button"
                aria-pressed={density === 'loose'}
                onClick={() => setDensity('loose')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  density === 'loose'
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('緩い砂（負のダイレイタンシー）', 'Loose Sand (- Dilatancy)')}
              </button>
            </div>
          </div>

          <SliderInput
            label={t('初期有効平均応力', 'Initial eff. mean stress')}
            symbol="p′₀"
            symbolTex="p'_0"
            unit="kPa"
            value={p0Kpa}
            min={50}
            max={180}
            step={10}
            onChange={setP0Kpa}
          />
          <SliderInput
            label={t('内部摩擦角', 'Friction angle')}
            symbol="φ′"
            symbolTex="\\phi'"
            unit="°"
            value={phiDeg}
            min={24}
            max={40}
            step={1}
            onChange={setPhiDeg}
          />
          <SliderInput
            label={t('載荷進行度', 'Loading progress')}
            symbol="step"
            symbolTex="\\text{step}"
            unit="%"
            value={progressPct}
            min={0}
            max={100}
            step={5}
            onChange={setProgressPct}
          />

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
            <div>
              <MathText text={`$\\sigma'_a = ${res.sigmaA}$ kPa, $\\sigma'_r = ${res.sigmaR}$ kPa`} />
            </div>
            <div>
              <MathText text={`$p' = ${res.pPrime}$ kPa, $q = ${res.q}$ kPa`} />
            </div>
            <div className="font-bold text-blue-700 dark:text-blue-300">
              <MathText
                text={t(
                  `応力比 $q/p' = ${res.stressRatioEta}$（破壊線 $M = ${res.criticalSlopeM}$）`,
                  `Stress ratio $q/p' = ${res.stressRatioEta}$ (Failure $M = ${res.criticalSlopeM}$)`
                )}
              />
            </div>
            <div>
              <MathText
                text={t(
                  `体積ひずみ $\\varepsilon_v = ${res.volumetricStrainPct}\\%$（${
                    res.dilatancyTendency === 'dilation'
                      ? '膨張・吸水'
                      : res.dilatancyTendency === 'densification'
                        ? '圧密・密実化'
                        : '収縮・排水'
                  }）`,
                  `Volumetric strain $\\varepsilon_v = ${res.volumetricStrainPct}\\%$ (${
                    res.dilatancyTendency === 'dilation'
                      ? 'dilation & intake'
                      : res.dilatancyTendency === 'densification'
                        ? 'consolidation'
                        : 'contraction & drainage'
                  })`
                )}
              />
            </div>
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            {/* p'-q 応力経路 SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText
                  text={t(
                    "$p'$−$q$ 空間の応力経路と限界状態線 $M$",
                    "$p'$–$q$ Stress Path & Critical State Line $M$"
                  )}
                />
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 185"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    "p'-q 平面における圧密とせん断の応力経路および破壊線の比較図",
                    "p'-q stress path diagram comparing consolidation and shearing against the failure line"
                  )}
                >
                  <line x1="36" y1="162" x2="250" y2="162" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1="36" y1="16" x2="36" y2="162" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="248" y="176" textAnchor="end" className="text-[11px] fill-current">p′ (kPa)</text>
                  <text x="40" y="24" className="text-[11px] fill-current">q (kPa)</text>

                  {/* Failure line q = M p' */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(0)}
                    x2={mapP(maxP * 0.92)}
                    y2={mapQ(res.criticalSlopeM * maxP * 0.92)}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.8"
                    strokeDasharray="5 3"
                  />
                  <text x="246" y="30" textAnchor="end" className="text-[10px] fill-[var(--diagram-red)] font-bold">
                    {t('破壊線 q = M p′', 'Failure line q = M p′')}
                  </text>

                  {/* K0 reference line */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(0)}
                    x2={mapP(maxP * 0.95)}
                    y2={mapQ(0.75 * maxP * 0.95)}
                    stroke="var(--diagram-teal)"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeDasharray="2 3"
                  />

                  {/* Stress path */}
                  <polyline
                    fill="none"
                    stroke={process === 'consolidation' ? 'var(--diagram-teal)' : 'var(--diagram-blue)'}
                    strokeWidth="2.8"
                    points={res.pathPoints.map((pt) => `${mapP(pt.pPrime).toFixed(1)},${mapQ(pt.q).toFixed(1)}`).join(' ')}
                  />
                  <circle
                    cx={mapP(res.pPrime)}
                    cy={mapQ(res.q)}
                    r="4.5"
                    fill={res.isFailureReached ? 'var(--diagram-red)' : 'var(--diagram-blue)'}
                  />
                </svg>
              </div>
            </div>

            {/* モールの応力円 SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText
                  text={t(
                    "モールの応力円と破壊包絡線 $\\tau_f = \\sigma' \\tan\\phi'$",
                    "Mohr's Stress Circle & Envelope $\\tau_f = \\sigma' \\tan\\phi'$"
                  )}
                />
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 192"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    '圧密過程とせん断過程におけるモールの応力円と破壊包絡線の変化図',
                    "Mohr's stress circle and failure envelope during consolidation vs. shearing"
                  )}
                >
                  <line x1={mOriginX} y1={mOriginY} x2="250" y2={mOriginY} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1={mOriginX} y1="28" x2={mOriginX} y2={mOriginY} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="248" y="181" textAnchor="end" className="text-[11px] fill-current">σ′ (kPa)</text>
                  <text x={mOriginX + 5} y="36" className="text-[11px] fill-current">τ (kPa)</text>

                  {/* Failure envelope */}
                  <line
                    x1={mOriginX}
                    y1={mOriginY}
                    x2={mOriginX + envLen}
                    y2={mOriginY - envLen * tanPhi}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.8"
                    strokeDasharray="5 3"
                  />

                  {/* Mohr semicircle */}
                  <path
                    d={`M ${(mOriginX + res.sigmaR * scaleSig).toFixed(1)} ${mOriginY} A ${(res.mohrRadius * scaleSig).toFixed(1)} ${(res.mohrRadius * scaleSig).toFixed(1)} 0 0 1 ${(mOriginX + res.sigmaA * scaleSig).toFixed(1)} ${mOriginY}`}
                    fill="var(--diagram-blue-fill)"
                    stroke={res.isFailureReached ? 'var(--diagram-red)' : 'var(--diagram-blue)'}
                    strokeWidth="2.4"
                  />
                  <text x="133" y="18" textAnchor="middle" className="text-[11px] font-bold fill-current">
                    {process === 'consolidation'
                      ? t('圧密：相似拡大し破壊線に接しない', 'Consolidation: below failure line')
                      : res.isFailureReached
                        ? t('せん断破壊線に到達！', 'Shear failure envelope reached!')
                        : t('せん断：円が拡大し破壊線へ接近', 'Shear: circle grows to envelope')}
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* 粒子構造とダイレイタンシー模式図 */}
          <div className="app-surface rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4">
            <svg
              viewBox="0 0 190 95"
              className="w-48 shrink-0 h-auto select-none"
              role="img"
              aria-label={t(
                '砂粒子の噛み合わせとダイレイタンシー（体積膨張または体積収縮）の模式図',
                'Schematic diagram of particle interlocking and shear dilatancy (dilation or contraction)'
              )}
            >
              {density === 'dense' && process === 'shear' ? (
                <>
                  {/* Dense particles riding over each other -> expansion */}
                  <circle cx="44" cy="66" r="14" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                  <circle cx="74" cy="66" r="14" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                  <circle cx="104" cy="66" r="14" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                  <circle cx="70" cy="36" r="14" fill="var(--diagram-emerald)" fillOpacity="0.25" stroke="var(--diagram-emerald)" strokeWidth="2" />
                  <circle cx="100" cy="38" r="14" fill="var(--diagram-emerald)" fillOpacity="0.25" stroke="var(--diagram-emerald)" strokeWidth="2" />
                  <path d="M 156 54 L 156 22 M 150 28 L 156 22 L 162 28" stroke="var(--diagram-emerald)" strokeWidth="2.2" fill="none" />
                  <text x="156" y={isEn ? 70 : 74} textAnchor="middle" className="text-[10px] font-bold fill-[var(--diagram-emerald)]">
                    {t('膨張・吸水', 'Dilation')}
                    {isEn && <tspan x="156" dy="11">(intake)</tspan>}
                  </text>
                </>
              ) : (
                <>
                  {/* Loose or consolidation -> particles drop into voids / densify */}
                  <circle cx="42" cy="66" r="14" fill="var(--diagram-amber)" fillOpacity="0.22" stroke="var(--diagram-amber)" strokeWidth="1.8" />
                  <circle cx="80" cy="66" r="14" fill="var(--diagram-amber)" fillOpacity="0.22" stroke="var(--diagram-amber)" strokeWidth="1.8" />
                  <circle cx="112" cy="66" r="14" fill="var(--diagram-amber)" fillOpacity="0.22" stroke="var(--diagram-amber)" strokeWidth="1.8" />
                  <circle cx="61" cy="46" r="13" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                  <circle cx="95" cy="48" r="13" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                  <path d="M 156 22 L 156 54 M 150 48 L 156 54 L 162 48" stroke="var(--diagram-amber)" strokeWidth="2.2" fill="none" />
                  <text x="156" y={isEn ? 70 : 74} textAnchor="middle" className="text-[10px] font-bold fill-[var(--diagram-amber)]">
                    {t('収縮・排水', 'Shrinkage')}
                    {isEn && <tspan x="156" dy="11">(drain)</tspan>}
                  </text>
                </>
              )}
            </svg>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm">
                {process === 'consolidation'
                  ? t('圧密過程：応力比一定の密実化', 'Consolidation: Densification at Constant Stress Ratio')
                  : density === 'dense'
                    ? t('正のダイレイタンシー（密な砂のせん断）', 'Positive Dilatancy (Dense Sand Shear)')
                    : t('負のダイレイタンシー（緩い砂のせん断）', 'Negative Dilatancy (Loose Sand Shear)')}
              </div>
              <p className="app-text-muted leading-relaxed">
                <MathText
                  text={
                    process === 'consolidation'
                      ? t(
                          "応力比 $q/p'$ が一定のまま等方・$K_0$ 圧縮されるため、モールの応力円は破壊包絡線に接することなく密実化（体積収縮 $\\varepsilon_v > 0$）のみが進行します。",
                          "Under isotropic or $K_0$ compression at constant $q/p'$, Mohr's circle stays away from the failure envelope while densification ($\\varepsilon_v > 0$) progresses."
                        )
                      : density === 'dense'
                        ? t(
                            '密に噛み合った土粒子同士がせん断に伴って乗り越え合うため、体積が膨張（$\\varepsilon_v < 0$）し、排水条件では周囲から水を吸い込みます。',
                            'Tightly interlocked grains ride over one another during shear, expanding the volume ($\\varepsilon_v < 0$) and drawing water inward when drained.'
                          )
                        : t(
                            '緩く詰まった粒子がせん断により空隙へ落ち込むため、体積が単調に収縮（$\\varepsilon_v > 0$）し、排水条件では間隙水が外部へ絞り出されます。',
                            'Loosely packed grains settle into voids during shear, causing monotonic contraction ($\\varepsilon_v > 0$) and expelling pore water.'
                          )
                  }
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第2章：せん断とは？／直接・間接せん断', 'Ch. 2: What is Shear? / Direct vs. Indirect')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
