import React, { useId, useMemo, useState } from 'react';
import {
  calculateTriaxialResponse,
  round2,
  type TriaxialSoilHistory,
  type TriaxialTestType,
} from '../../utils/soilShearPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface Ch4Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch4TriaxialShear: React.FC<Ch4Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const tableCaptionId = useId();
  const [testType, setTestType] = useState<TriaxialTestType>('CU-bar');
  const [soilHistory, setSoilHistory] = useState<TriaxialSoilHistory>('nc-loose');
  const [sigmaCPrimeKpa, setSigmaCPrimeKpa] = useState(120);
  const [backPressureKpa, setBackPressureKpa] = useState(40);
  const [phiPrimeDeg, setPhiPrimeDeg] = useState(30);
  const [skemptonAf, setSkemptonAf] = useState(0.75);
  const [skemptonB, setSkemptonB] = useState(1.0);
  const [loadPct, setLoadPct] = useState(85);

  const handleSelectHistory = (next: TriaxialSoilHistory) => {
    setSoilHistory(next);
    setSkemptonAf(next === 'nc-loose' ? 0.75 : -0.25);
  };

  const res = useMemo(
    () =>
      calculateTriaxialResponse({
        testType,
        soilHistory,
        sigmaCPrimeKpa,
        backPressureKpa,
        skemptonB,
        skemptonAf,
        phiPrimeDeg,
        cPrimeKpa: 0,
        loadRatio: loadPct / 100,
      }),
    [testType, soilHistory, sigmaCPrimeKpa, backPressureKpa, skemptonB, skemptonAf, phiPrimeDeg, loadPct]
  );

  const exercises: ContinuumExercise[] = [
    {
      id: 'shear-ch4-q1',
      title: '問1：側圧一定非排水三軸試験からのスケンプトン係数 $A$ と有効主応力算出',
      category: 'スケンプトンの間隙水圧係数',
      statement:
        '完全飽和粘土（$B = 1.0, \\phi\' = 30^\\circ$）の側圧一定 CŪ 試験において、等方圧密状態（$\\sigma_r = 100$ kPa, $u_0 = 0$ kPa）から側圧を保ったまま軸圧を $\\sigma_a = 180$ kPa まで増加させたところ、過剰間隙水圧が $\\Delta u = 60$ kPa 発生して破壊に至った。このときのスケンプトン係数 $A$ を求めよ。',
      kind: 'numeric',
      expectedValue: 0.75,
      tolerance: 0.02,
      unit: '',
      inputHint: '$B = 1.0$、$\\Delta\\sigma_3 = 0$ より $A = \\Delta u / \\Delta\\sigma_1$ で算出します。',
      hint: '$\\Delta\\sigma_1 = \\sigma_a - \\sigma_r = 180 - 100 = 80$ kPa であり、$A = \\Delta u / \\Delta\\sigma_1 = 60 / 80$ となります。また有効主応力は $\\sigma\'_1 = 120$ kPa, $\\sigma\'_3 = 40$ kPa です。',
      steps: [
        {
          label: '軸応力増分 $\\Delta\\sigma_1$（側圧一定 $\\Delta\\sigma_3 = 0$）を求める',
          math: '\\Delta\\sigma_1 = \\sigma_a - \\sigma_r = 180 - 100 = 80\\text{ kPa},\\qquad \\Delta\\sigma_3 = 0',
        },
        {
          label: 'スケンプトンの式から係数 $A$ を算出する',
          math: '\\Delta u = B[\\Delta\\sigma_3 + A(\\Delta\\sigma_1 - \\Delta\\sigma_3)] \\implies A = \\frac{\\Delta u}{\\Delta\\sigma_1} = \\frac{60}{80} = 0.75',
        },
        {
          label: '有効主応力 $\\sigma\'_1, \\sigma\'_3$ を確認する',
          math: '\\sigma\'_1 = 180 - 60 = 120\\text{ kPa},\\qquad \\sigma\'_3 = 100 - 60 = 40\\text{ kPa}',
        },
      ],
      answerSummary: '$A = 0.75$（有効主応力 $\\sigma\'_1 = 120$ kPa, $\\sigma\'_3 = 40$ kPa）',
      onApplyPreset: () => {
        setTestType('CU-bar');
        setSoilHistory('nc-loose');
        setSigmaCPrimeKpa(100);
        setBackPressureKpa(0);
        setPhiPrimeDeg(30);
        setSkemptonB(1.0);
        setSkemptonAf(0.75);
        setLoadPct(100);
      },
    },
    {
      id: 'shear-ch4-q2',
      title: '問2：非排水せん断（CŪ 試験）における過剰間隙水圧と有効応力経路',
      category: '有効応力経路とダイレイタンシー',
      statement:
        '負のダイレイタンシー傾向を持つ緩い飽和砂（または正規圧密粘土）に対して側圧一定の非排水三軸圧縮試験（CŪ）を行うと、せん断中にどのような応答が生じるか。',
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: '体積収縮が拘束されて正の過剰間隙水圧（$\\Delta u > 0$）が発生し、有効平均応力 $p\'$ が減少して有効応力経路が左上方へ曲がる',
        },
        {
          id: 'b',
          label: '負の過剰間隙水圧（$\\Delta u < 0$）が発生し、有効応力経路が右側へ大きく張り出す',
        },
        {
          id: 'c',
          label: '$\\Delta u = 0$ となり、有効応力経路は常に勾配 $\\Delta q/\\Delta p\' = 3$ の直線になる',
        },
        {
          id: 'd',
          label: '排水バルブを開放してビュレット水位の上昇を計測する',
        },
      ],
      correctChoiceId: 'a',
      hint: '排水できない状態で粒子が隙間に落ち込もうとするため、間隙水が押し出されて水圧が上昇（$\\Delta u > 0$）し、有効応力が減少します。これが液状化の素因です。',
      steps: [
        {
          label: '非排水条件下でのダイレイタンシーの「裏返し」',
          math: '\\text{収縮したいが排水不可 } (\\varepsilon_v = 0) \\implies \\Delta u > 0',
        },
        {
          label: '有効平均応力 $p\'$ への影響',
          math: 'p\' = p - (u_0 + \\Delta u) \\text{ が全応力より小さくなり、有効応力円が左へ移動して低い } q_f \\text{ で破壊}',
        },
      ],
      answerSummary: '$\\Delta u > 0$ が発生して $p\'$ が減少し、有効応力経路が左上方へ曲がる',
      onApplyPreset: () => {
        setTestType('CU-bar');
        setSoilHistory('nc-loose');
        setSkemptonAf(0.8);
        setLoadPct(90);
      },
    },
  ];

  // Mohr circle plot (total vs effective stress circles)
  const maxSig = Math.max(380, res.sigma1Total * 1.15);
  const mOriginX = 32;
  const mOriginY = 152;
  const scaleSig = 205 / maxSig;
  const tanPhi = Math.tan((phiPrimeDeg * Math.PI) / 180);
  const envLen = Math.min(205, (mOriginY - 38) / Math.max(0.01, tanPhi));

  const rTotal = (res.sigma1Total - res.sigma3Total) / 2;
  const rPrime = (res.sigma1Prime - res.sigma3Prime) / 2;

  // p'-q stress path plot (TSP vs ESP)
  const maxP = Math.max(320, res.pTotal * 1.15, res.pPrime * 1.25);
  const maxQ = Math.max(240, res.criticalSlopeM * maxP * 1.05, res.qFailure * 1.25);
  const mapP = (p: number) => 36 + (p / maxP) * 204;
  const mapQ = (q: number) => 158 - (q / maxQ) * 114;

  const isDrained = testType === 'CD';

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            1. 理解：三軸せん断（間接せん断）の試験機構・4種類の試験・スケンプトン係数
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            第4章：三軸せん断（間接せん断）
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText text="① 試験機構と有効応力・$p'$−$q$ 応力パラメータ" />
            </h3>
            <p className="text-xs app-text-muted">
              円柱供試体（直径 3.5〜5 cm・高さ 7〜10 cm）をゴム膜で密封して三軸セル内に置き、側圧 <MathFormula math="\sigma_r" /> と軸圧 <MathFormula math="\sigma_a" /> を作用させます。多孔質板とバルブにより間隙水圧 <MathFormula math="u" /> を制御・計測でき、有効応力が厳密に求まります。
            </p>
            <MathFormula
              wrap
              math={`\\sigma'_a = \\sigma_a - u,\\quad \\sigma'_r = \\sigma_r - u,\\quad p' = \\frac{\\sigma'_a + 2\\sigma'_r}{3},\\quad q = \\sigma_a - \\sigma_r`}
            />
            <p className="text-xs app-text-muted">
              等方応力状態（<MathFormula math="\sigma_a = \sigma_r \implies q = 0" />）ではモールの応力円は点となりせん断は生じず、圧縮せん断（<MathFormula math="\sigma_a > \sigma_r" />）または伸長せん断（<MathFormula math="\sigma_a < \sigma_r" />）により <MathFormula math="q \neq 0" /> となってせん断が進行します。
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">② 排水 vs 非排水とスケンプトンの間隙水圧係数</h3>
            <p className="text-xs app-text-muted">
              <strong>CD 試験</strong>では <MathFormula math="\Delta u = 0" /> のため全応力と有効応力の増分が一致し（側圧一定なら <MathFormula math="\Delta q / \Delta p' = 3" />）、一方 <strong>CŪ 試験</strong>では体積一定の代償として過剰間隙水圧 <MathFormula math="\Delta u" /> が生じます。
            </p>
            <MathFormula
              wrap
              math={`\\Delta u = B\\left[\\Delta\\sigma_3 + A(\\Delta\\sigma_1 - \\Delta\\sigma_3)\\right] \\xrightarrow{B=1,\\;\\Delta\\sigma_3=0} A = \\frac{\\Delta u}{\\Delta\\sigma_1}`}
            />
            <p className="text-xs app-text-muted">
              正規圧密粘土・緩い砂では <MathFormula math="A > 0" />（<MathFormula math="\Delta u > 0" /> で <MathFormula math="p'" /> 減少・液状化の素因）、過圧密粘土・密な砂では <MathFormula math="A < 0" />（負の過剰間隙水圧で強度見かけ上昇）となります。
            </p>
          </div>
        </div>

        {/* 4種類の三軸試験比較テーブル (JGS 0520~0524) */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <caption id={tableCaptionId} className="sr-only">
              圧密・排水条件による4種類の三軸試験（JGS 0520〜0524準拠）の分類と適用場面
            </caption>
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">試験区分</th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">せん断前の圧密</th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">せん断中の排水</th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">実務上の主な適用場面</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">UU 試験（非圧密非排水）</th>
                <td data-label="せん断前圧密" className="px-3.5 py-2.5">なし</td>
                <td data-label="せん断中排水" className="px-3.5 py-2.5">なし</td>
                <td data-label="実務適用" className="px-3.5 py-2.5 app-text-muted">
                  粘土地盤の施工中など、排水を伴わない短期的な安定検討・支持力評価
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">CU 試験（圧密非排水）</th>
                <td data-label="せん断前圧密" className="px-3.5 py-2.5">あり</td>
                <td data-label="せん断中排水" className="px-3.5 py-2.5">なし</td>
                <td data-label="実務適用" className="px-3.5 py-2.5 app-text-muted">
                  盛土や構造物により地盤を圧密させた後の急激な載荷に対する短期安定検討
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">CŪ 試験（間隙水圧測定付 CU）</th>
                <td data-label="せん断前圧密" className="px-3.5 py-2.5">あり</td>
                <td data-label="せん断中排水" className="px-3.5 py-2.5">
                  なし（<MathFormula math="u" /> を計測）
                </td>
                <td data-label="実務適用" className="px-3.5 py-2.5 app-text-muted">
                  過剰間隙水圧 <MathFormula math="\Delta u" /> を測定して有効応力経路を把握し、有効応力定数（<MathFormula math="c', \phi'" />）を取得
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">CD 試験（圧密排水）</th>
                <td data-label="せん断前圧密" className="px-3.5 py-2.5">あり</td>
                <td data-label="せん断中排水" className="px-3.5 py-2.5">あり</td>
                <td data-label="実務適用" className="px-3.5 py-2.5 app-text-muted">
                  透水性の高い砂質土地盤の安定・支持力、または粘性土地盤の長期安定・掘削検討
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
            2. 想像：三軸試験・有効応力円＆応力経路シミュレーター
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">試験条件の切り替え</div>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(
                [
                  { id: 'CD', label: 'CD（圧密排水）' },
                  { id: 'CU-bar', label: 'CŪ（水圧測定）' },
                  { id: 'UU', label: 'UU（非圧密非排水）' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={testType === m.id}
                  onClick={() => setTestType(m.id)}
                  className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                    testType === m.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface-subtle border-[var(--border-control)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">土質・圧密履歴</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                aria-pressed={soilHistory === 'nc-loose'}
                onClick={() => handleSelectHistory('nc-loose')}
                className={`px-2.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                  soilHistory === 'nc-loose'
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text="正規圧密 / 緩い砂 ($A > 0$)" />
              </button>
              <button
                type="button"
                aria-pressed={soilHistory === 'oc-dense'}
                onClick={() => handleSelectHistory('oc-dense')}
                className={`px-2.5 py-2 rounded-lg border font-semibold cursor-pointer ${
                  soilHistory === 'oc-dense'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text="過圧密 / 密な砂 ($A < 0$)" />
              </button>
            </div>
          </div>

          <SliderInput
            label="圧密有効側圧"
            symbol="σ′c"
            symbolTex="\\sigma'_c"
            unit="kPa"
            value={sigmaCPrimeKpa}
            min={40}
            max={220}
            step={10}
            onChange={setSigmaCPrimeKpa}
          />
          <SliderInput
            label="背圧（初期水圧）"
            symbol="u₀"
            symbolTex="u_0"
            unit="kPa"
            value={backPressureKpa}
            min={0}
            max={100}
            step={10}
            onChange={setBackPressureKpa}
          />
          <SliderInput
            label="有効内部摩擦角"
            symbol="φ′"
            symbolTex="\\phi'"
            unit="°"
            value={phiPrimeDeg}
            min={20}
            max={40}
            step={1}
            onChange={setPhiPrimeDeg}
          />
          {!isDrained && (
            <>
              <SliderInput
                label="スケンプトン係数"
                symbol="Af"
                symbolTex="A_f"
                unit=""
                value={skemptonAf}
                min={-0.35}
                max={1.1}
                step={0.05}
                onChange={setSkemptonAf}
              />
              <SliderInput
                label="スケンプトン係数 (飽和度)"
                symbol="B"
                symbolTex="B"
                unit=""
                value={skemptonB}
                min={0.4}
                max={1.0}
                step={0.05}
                onChange={setSkemptonB}
              />
            </>
          )}
          <SliderInput
            label="軸差応力載荷率"
            symbol="q/qf"
            symbolTex="q/q_f"
            unit="%"
            value={loadPct}
            min={0}
            max={100}
            step={5}
            onChange={setLoadPct}
          />

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
            <div>
              <MathText text={`全応力: $\\sigma_1 = ${res.sigma1Total}$ kPa, $\\sigma_3 = ${res.sigma3Total}$ kPa`} />
            </div>
            <div>
              <MathText text={`有効応力: $\\sigma'_1 = ${res.sigma1Prime}$ kPa, $\\sigma'_3 = ${res.sigma3Prime}$ kPa`} />
            </div>
            <div className="font-bold text-blue-700 dark:text-blue-300">
              <MathText
                text={`過剰間隙水圧 $\\Delta u = ${res.deltaU > 0 ? `+${res.deltaU}` : res.deltaU}$ kPa（全水圧 $u = ${res.uTotal}$ kPa）`}
              />
            </div>
            <div>
              <MathText
                text={`軸差応力 $q = ${res.q}$ kPa（${
                  res.isFailureUnbounded ? `上限表示 $q = ${res.qFailure}$ kPa` : `破壊時 $q_f = ${res.qFailure}$ kPa`
                }）${
                  isDrained
                    ? ` / 体積ひずみ $\\varepsilon_v = ${res.epsVolPct}\\%$`
                    : ` / 即時 $A = ${res.skemptonAInstant}$`
                }`}
              />
            </div>
            {res.isFailureUnbounded && (
              <div className="font-sans text-amber-700 dark:text-amber-300 font-semibold">
                ※ 負の過剰間隙水圧が大きく、理論上は非排水破壊に達しない（キャビテーション限界超過）条件です。
              </div>
            )}
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          {/* 三軸セル模式図 SVG */}
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between">
              <span>三軸セル・バルブ状態＆応力／水圧ライブ表示</span>
              <span className="font-mono-num">
                {isDrained ? <MathText text="排水バルブ：開 ($\Delta u = 0$)" /> : '排水バルブ：閉 (体積一定)'}
              </span>
            </div>
            <div className="p-3 flex justify-center">
              <svg
                viewBox="0 0 390 156"
                className="w-full max-w-[390px] h-auto select-none"
                role="img"
                aria-label="三軸圧力セル、ゴム膜密封供試体、側圧、軸圧、排水バルブおよび間隙水圧計の模式図"
              >
                {/* Pressure cell wall */}
                <rect x="115" y="20" width="130" height="114" rx="8" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="1.6" />
                {/* Specimen inside membrane */}
                <rect
                  x={152 - (loadPct / 100) * 3}
                  y={38 + (loadPct / 100) * 4}
                  width={56 + (loadPct / 100) * 6}
                  height={78 - (loadPct / 100) * 4}
                  rx="2"
                  fill="var(--diagram-teal-fill)"
                  stroke="var(--diagram-teal)"
                  strokeWidth="2"
                />
                {/* Failure plane preview when near failure */}
                {res.isAtFailure && (
                  <line
                    x1="152"
                    y1="97"
                    x2="208"
                    y2="54"
                    stroke="var(--diagram-red)"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                )}
                {/* Axial rod & σ_a */}
                <line x1="180" y1="3" x2="180" y2={38 + (loadPct / 100) * 4} stroke="var(--diagram-red)" strokeWidth="3" />
                <SvgMathText
                  x={190}
                  y={14}
                  className="text-[11px] font-mono-num font-bold fill-[var(--diagram-red)]"
                  text={`σ_a = ${res.sigma1Total} kPa`}
                />
                {/* Cell pressure σ_r arrows */}
                <line x1="122" y1="77" x2="146" y2="77" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                <line x1="238" y1="77" x2="214" y2="77" stroke="var(--diagram-blue)" strokeWidth="1.8" />
                <SvgMathText
                  x={108}
                  y={81}
                  textAnchor="end"
                  className="text-[11px] font-mono-num font-bold fill-[var(--diagram-blue)]"
                  text={`σ_r = ${res.sigma3Total}`}
                />

                {/* Drainage line & valve + pore pressure / burette */}
                <polyline points="200,116 200,142 276,142" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.8" />
                <circle
                  cx="256"
                  cy="142"
                  r="6"
                  fill={isDrained ? 'var(--diagram-emerald)' : 'var(--diagram-red)'}
                />
                <text x="256" y="130" textAnchor="middle" className="text-[10px] font-bold fill-current">
                  {isDrained ? '弁:開' : '弁:閉'}
                </text>
                <rect x="276" y="94" width="106" height="48" rx="6" fill="var(--surface-subtle)" stroke="var(--border-control)" />
                <text x="329" y="112" textAnchor="middle" className="text-[9.5px] font-semibold fill-current">
                  {isDrained ? 'ビュレット体積変化' : '間隙水圧計 (u)'}
                </text>
                <SvgMathText
                  x={329}
                  y={132}
                  textAnchor="middle"
                  className="text-[11px] font-mono-num font-bold fill-[var(--diagram-indigo)]"
                  text={
                    isDrained
                      ? `ε_v = ${res.epsVolPct}%`
                      : `Δu = ${res.deltaU > 0 ? `+${res.deltaU}` : res.deltaU} kPa`
                  }
                />
              </svg>
            </div>
          </div>

          {/* 全応力円 vs 有効応力円 & p'-q 有効応力経路 */}
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                全応力円（破線）vs 有効応力円（実線）
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 176"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label="間隙水圧 u によるモールの全応力円と有効応力円の水平シフト比較図"
                >
                  <line x1={mOriginX} y1={mOriginY} x2="250" y2={mOriginY} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1={mOriginX} y1="16" x2={mOriginX} y2={mOriginY} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="248" y="167" textAnchor="end" className="text-[10px] fill-current">σ, σ′ (kPa)</text>
                  <text x={mOriginX + 5} y="23" className="text-[10px] fill-current">τ (kPa)</text>

                  {/* Failure envelope */}
                  <line
                    x1={mOriginX}
                    y1={mOriginY}
                    x2={mOriginX + envLen}
                    y2={mOriginY - envLen * tanPhi}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.7"
                    strokeDasharray="5 3"
                  />

                  {/* Total stress circle (dashed) */}
                  <path
                    d={`M ${(mOriginX + res.sigma3Total * scaleSig).toFixed(1)} ${mOriginY} A ${(rTotal * scaleSig).toFixed(1)} ${(rTotal * scaleSig).toFixed(1)} 0 0 1 ${(mOriginX + res.sigma1Total * scaleSig).toFixed(1)} ${mOriginY}`}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.5"
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                  />

                  {/* Effective stress circle (solid) */}
                  <path
                    d={`M ${(mOriginX + Math.max(0, res.sigma3Prime) * scaleSig).toFixed(1)} ${mOriginY} A ${(rPrime * scaleSig).toFixed(1)} ${(rPrime * scaleSig).toFixed(1)} 0 0 1 ${(mOriginX + res.sigma1Prime * scaleSig).toFixed(1)} ${mOriginY}`}
                    fill="var(--diagram-blue-fill)"
                    stroke={res.isAtFailure ? 'var(--diagram-red)' : 'var(--diagram-blue)'}
                    strokeWidth="2.4"
                  />
                  <text x="244" y="25" textAnchor="end" className="text-[10px] font-mono-num fill-[var(--diagram-blue)] font-bold">
                    ズレ u = {round2(res.uTotal)} kPa
                  </text>
                </svg>
              </div>
            </div>

            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText text="$p$−$q$ 全応力経路 (TSP) vs 有効応力経路 (ESP)" />
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 182"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label="三軸圧縮試験における全応力経路 TSP（勾配 3:1）と有効応力経路 ESP の比較図"
                >
                  <line x1="36" y1="158" x2="248" y2="158" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1="36" y1="16" x2="36" y2="158" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="246" y="173" textAnchor="end" className="text-[10px] fill-current">p, p′ (kPa)</text>
                  <text x="40" y="23" className="text-[10px] fill-current">q (kPa)</text>

                  {/* CSL: q = M p' */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(0)}
                    x2={mapP(maxP * 0.9)}
                    y2={mapQ(res.criticalSlopeM * maxP * 0.9)}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.7"
                    strokeDasharray="5 3"
                  />

                  {/* TSP (dashed) */}
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.48"
                    strokeWidth="1.8"
                    strokeDasharray="4 3"
                    points={res.espPoints
                      .map((pt) => `${mapP(pt.pTotal).toFixed(1)},${mapQ(pt.q).toFixed(1)}`)
                      .join(' ')}
                  />

                  {/* ESP (solid) */}
                  <polyline
                    fill="none"
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.6"
                    points={res.espPoints
                      .map((pt) => `${mapP(pt.pPrime).toFixed(1)},${mapQ(pt.q).toFixed(1)}`)
                      .join(' ')}
                  />
                  <circle
                    cx={mapP(res.pPrime)}
                    cy={mapQ(res.q)}
                    r="4.2"
                    fill={res.isAtFailure ? 'var(--diagram-red)' : 'var(--diagram-teal)'}
                  />
                  <text x="244" y="24" textAnchor="end" className="text-[10px] fill-[var(--diagram-teal)] font-bold">
                    実線: ESP / 破線: TSP
                  </text>
                  <text x="244" y="37" textAnchor="end" className="text-[10px] fill-[var(--diagram-red)] font-bold">
                    破壊線: q = M p′
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle="第4章：三軸せん断（間接せん断）"
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
