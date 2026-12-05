import React, { useId, useMemo, useState } from 'react';
import {
  calculateStrainDefinitions,
  round2,
  round3,
  type StrainSignConvention,
} from '../../utils/soilShearPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface Ch1Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch1StrainDefinition: React.FC<Ch1Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const tableCaptionId = useId();
  const [convention, setConvention] = useState<StrainSignConvention>('compression');
  const [h0Mm, setH0Mm] = useState(100);
  const [deltaHMm, setDeltaHMm] = useState(-2.5);
  const [deltaDMm, setDeltaDMm] = useState(0.5);
  const [gammaXYPct, setGammaXYPct] = useState(2.0);
  const [e0, setE0] = useState(0.8);

  const res = useMemo(
    () =>
      calculateStrainDefinitions({
        convention,
        h0Mm,
        deltaHMm,
        d0Mm: 50,
        deltaDMm,
        gammaXYPct,
        e0,
      }),
    [convention, h0Mm, deltaHMm, deltaDMm, gammaXYPct, e0]
  );

  const exercises: ContinuumExercise[] = [
    {
      id: 'shear-ch1-q1',
      title: '問1：圧縮正規約に基づく軸ひずみ $\\varepsilon_a$ の符号と値',
      category: 'ひずみの定義・符号規約',
      statement:
        '初期高さ $H_0 = 100$ mm の円柱土供試体を軸方向に圧縮したところ、変形後の高さが $H = 97.5$ mm（$\\Delta H = -2.5$ mm）となった。日本の土質力学標準（圧縮正）における軸ひずみ $\\varepsilon_a$ (%) はいくらか。',
      kind: 'numeric',
      expectedValue: 2.5,
      tolerance: 0.05,
      unit: '%',
      inputHint: '縮みを正とする定義式 $\\varepsilon_a = -(H - H_0)/H_0$ に代入して % で答えてください。',
      hint: '$H - H_0 = 97.5 - 100 = -2.5$ mm であり、土質力学では先頭にマイナス符号を付けて正の値にします。',
      steps: [
        {
          label: '高さ変化量 $\\Delta H = H - H_0$ を求める',
          math: '\\Delta H = 97.5 - 100 = -2.5\\text{ mm}',
        },
        {
          label: '圧縮正の軸ひずみ定義式に代入する',
          math: '\\varepsilon_a = -\\frac{\\Delta H}{H_0} = -\\frac{-2.5}{100} = +0.025 = +2.5\\%',
        },
      ],
      answerSummary: '$+2.5$ %（圧縮を正とするため正値）',
      onApplyPreset: () => {
        setConvention('compression');
        setH0Mm(100);
        setDeltaHMm(-2.5);
      },
    },
    {
      id: 'shear-ch1-q2',
      title: '問2：工学せん断ひずみ $\\gamma$ とテンソルせん断ひずみ $\\varepsilon_{xy}$ の使い分け',
      category: 'せん断ひずみの定義',
      statement:
        'せん断弾性係数 $G$ を用いたフックの法則 $\\tau = G\\gamma$、およびモールのひずみ円の縦軸として用いるひずみ量の組み合わせとして正しいものはどれか。',
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: 'フックの法則には工学せん断ひずみ $\\gamma$、モールのひずみ円縦軸には $\\gamma/2$（$= \\varepsilon_{xy}$）を用いる',
        },
        {
          id: 'b',
          label: 'フックの法則にはテンソルせん断ひずみ $\\gamma/2$、モールのひずみ円縦軸には $\\gamma$ を用いる',
        },
        {
          id: 'c',
          label: 'フックの法則・モールのひずみ円ともに必ず $2\\gamma$ を用いる',
        },
        {
          id: 'd',
          label: '工学せん断ひずみ $\\gamma$ とテンソルせん断ひずみ $\\varepsilon_{xy}$ は常に同じ値である',
        },
      ],
      correctChoiceId: 'a',
      hint: '2階対称テンソルとしての座標変換規則を応力テンソルと一致させるため、モール円の縦軸はテンソル成分 $\\varepsilon_{xy} = \\gamma/2$ をとります。',
      steps: [
        {
          label: '工学せん断ひずみとテンソルせん断ひずみの関係を確認する',
          math: '\\gamma_{xy} = \\frac{\\partial u}{\\partial y} + \\frac{\\partial v}{\\partial x},\\qquad \\varepsilon_{xy} = \\frac{1}{2}\\gamma_{xy}',
        },
        {
          label: '構成式とモールのひずみ円の対応を整理する',
          math: '\\tau_{xy} = G\\gamma_{xy}\\text{（工学ひずみ）},\\qquad \\text{モールひずみ円縦軸} = \\frac{\\gamma}{2} = \\varepsilon_{xy}',
        },
      ],
      answerSummary: 'フックの法則は工学せん断ひずみ $\\gamma$、モールひずみ円縦軸は $\\gamma/2$（$= \\varepsilon_{xy}$）',
    },
  ];

  // SVG 1: Deformed element visualization (amplified for visual clarity)
  const boxW = 90;
  const boxH = 110;
  const cx = 140;
  const cy = 112;
  const axialRatio = deltaHMm / Math.max(1, h0Mm); // negative = shortening
  const radialRatio = deltaDMm / 50; // positive = widening
  const dhPx = Math.max(-36, Math.min(36, axialRatio * 340));
  const ddPx = Math.max(-30, Math.min(30, radialRatio * 340));
  const shearPx = Math.max(-36, Math.min(36, (gammaXYPct / 100) * 520));

  const newHalfW = (boxW + ddPx) / 2;
  const newHalfH = (boxH + dhPx) / 2;
  const polyPts = [
    `${(cx - newHalfW + shearPx / 2).toFixed(1)},${(cy - newHalfH).toFixed(1)}`,
    `${(cx + newHalfW + shearPx / 2).toFixed(1)},${(cy - newHalfH).toFixed(1)}`,
    `${(cx + newHalfW - shearPx / 2).toFixed(1)},${(cy + newHalfH).toFixed(1)}`,
    `${(cx - newHalfW - shearPx / 2).toFixed(1)},${(cy + newHalfH).toFixed(1)}`,
  ].join(' ');

  // SVG 2: Mohr's strain circle (x: ε %, y: γ/2 %)
  const mCx = 135;
  const mCy = 110;
  const maxAbsEps = Math.max(
    4,
    Math.abs(res.mohrStrainCenterPct) + res.mohrStrainRadiusPct + 1.2
  );
  const scaleM = 76 / maxAbsEps;
  const circleCxPx = mCx + res.mohrStrainCenterPct * scaleM;
  const circleRPx = Math.max(2, res.mohrStrainRadiusPct * scaleM);
  const ptAxX = mCx + res.epsAxialPct * scaleM;
  const ptAxY = mCy - res.epsTensorXYPct * scaleM;
  const ptRadX = mCx + res.epsRadialPct * scaleM;
  const ptRadY = mCy + res.epsTensorXYPct * scaleM;

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            1. 理解：ひずみの定義と分野間の符号規約
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300 border border-amber-500/35">
              圧縮正規約（土質力学標準）
            </span>
            <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
              第1章：ひずみの定義
            </span>
          </div>
        </div>

        <p className="text-sm app-text-muted leading-relaxed">
          日本の土木工学教育で学習者が最も混同しやすいのが<strong>正負の符号規約（Sign Convention）</strong>です。鋼材やコンクリート等の引張・曲げを主に扱う構造力学系とは異なり、粒状体で常に圧縮応力場にある地盤を扱う土質力学では<strong>圧縮（縮み・体積収縮）を正</strong>と定義します。
        </p>

        {/* 分野別符号規約比較テーブル (responsive-table ガイド準拠) */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <caption id={tableCaptionId} className="sr-only">
              構造力学系と土質力学系の応力・ひずみ符号規約の比較
            </caption>
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">物理量・規約</th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">構造力学・材料力学・連続体力学</th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">土質力学・地盤工学（本単元標準）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  <MathText text="直応力 $\sigma$ の正負" />
                </th>
                <td data-label="構造・材料力学" className="px-3.5 py-2.5">
                  <MathText text="引張応力を正（$\sigma > 0$）" />
                </td>
                <td data-label="土質力学標準" className="px-3.5 py-2.5 font-semibold text-blue-700 dark:text-blue-300">
                  <MathText text="圧縮応力を正（$\sigma > 0$）" />
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  <MathText text="直ひずみ $\varepsilon$ の正負" />
                </th>
                <td data-label="構造・材料力学" className="px-3.5 py-2.5">
                  <MathText text="伸び（引張）を正（$\Delta l / l_0$）" />
                </td>
                <td data-label="土質力学標準" className="px-3.5 py-2.5 font-semibold text-blue-700 dark:text-blue-300">
                  <MathText text="縮み（圧縮）を正（$-\Delta H / H_0$）" />
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  <MathText text="体積ひずみ $\varepsilon_v$ の正負" />
                </th>
                <td data-label="構造・材料力学" className="px-3.5 py-2.5">
                  <MathText text="体積膨張を正（$+\Delta V / V_0$）" />
                </td>
                <td data-label="土質力学標準" className="px-3.5 py-2.5 font-semibold text-blue-700 dark:text-blue-300">
                  <MathText text="体積収縮（圧縮）を正（$-\Delta V / V_0$）" />
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">適用背景・例外</th>
                <td data-label="構造・材料力学" className="px-3.5 py-2.5 app-text-muted">
                  鋼材等の曲げ・引張破壊の照査が主目的（※FEM 地盤数値解析では引張正もあり）
                </td>
                <td data-label="土質力学標準" className="px-3.5 py-2.5 app-text-muted">
                  土は引張に抵抗できない粒状体であり、地盤内は常に圧縮場であるため
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 4つの厳密数式カード */}
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText text="① 直ひずみ（軸ひずみ）$\varepsilon_a$" />
            </h3>
            <p className="text-xs app-text-muted">
              初期高さ <MathFormula math="H_0" /> が変形後に <MathFormula math="H = H_0 + \Delta H" /> となったとき、縮みを正として定義します。無次元量（または % 表示）です。
            </p>
            <MathFormula wrap math={`\\varepsilon_a = -\\frac{H - H_0}{H_0} = -\\frac{\\Delta H}{H_0}`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText text="② 体積ひずみ $\varepsilon_v$ と間隙比変化 $\Delta e$" />
            </h3>
            <p className="text-xs app-text-muted">
              微小ひずみでは3つの直交主ひずみの和に等しく、土粒子の体積不変（<MathFormula math="V_0 \propto 1 + e_0" />）から間隙比変化とも直接結び付きます。
            </p>
            <MathFormula
              wrap
              math={`\\varepsilon_v = -\\frac{\\Delta V}{V_0} \\approx \\varepsilon_1 + \\varepsilon_2 + \\varepsilon_3 = -\\frac{\\Delta e}{1 + e_0}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText text="③ 工学せん断ひずみ $\gamma$ とテンソルせん断ひずみ $\varepsilon_{xy}$" />
            </h3>
            <p className="text-xs app-text-muted">
              直交2線素のなす角 <MathFormula math="\pi/2" /> からの変化量（rad）が工学せん断ひずみ <MathFormula math="\gamma_{xy}" /> で、フックの法則 <MathFormula math="\tau = G\gamma" /> に用います。テンソル成分は <MathFormula math="\gamma/2" /> であり、モールのひずみ円縦軸に対応します。
            </p>
            <MathFormula
              wrap
              math={`\\gamma_{xy} = \\frac{\\partial u}{\\partial y} + \\frac{\\partial v}{\\partial x},\\qquad \\varepsilon_{xy} = \\frac{1}{2}\\gamma_{xy}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">④ 三軸軸対称応力状態のせん断ひずみ指標</h3>
            <p className="text-xs app-text-muted">
              三軸圧縮（<MathFormula math="\varepsilon_2 = \varepsilon_3 = \varepsilon_r,\; \varepsilon_1 = \varepsilon_a" />）では最大せん断ひずみ <MathFormula math="\gamma_{\max}" /> と軸差応力 <MathFormula math="q" /> に仕事共役な偏差ひずみ <MathFormula math="\varepsilon_s" /> を用います。非排水飽和土（<MathFormula math="\varepsilon_v = 0,\; \nu = 0.5" />）では <MathFormula math="\gamma = 1.5\varepsilon_a" /> となります。
            </p>
            <MathFormula
              wrap
              math={`\\gamma_{\\max} = \\varepsilon_a - \\varepsilon_r,\\qquad \\varepsilon_s = \\frac{2}{3}(\\varepsilon_a - \\varepsilon_r)`}
            />
          </div>
        </div>
      </section>

      {/* 2. 想像 */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            2. 想像：符号規約反転＆ひずみ成分シミュレーター
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">符号規約の切り替え</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                aria-pressed={convention === 'compression'}
                onClick={() => setConvention('compression')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  convention === 'compression'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                土質力学（圧縮正）
              </button>
              <button
                type="button"
                aria-pressed={convention === 'tension'}
                onClick={() => setConvention('tension')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  convention === 'tension'
                    ? 'bg-indigo-700 text-white border-indigo-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                構造力学（引張正）
              </button>
            </div>
          </div>

          <SliderInput
            label="初期高さ"
            symbol="H₀"
            symbolTex="H_0"
            unit="mm"
            value={h0Mm}
            min={50}
            max={200}
            step={10}
            onChange={setH0Mm}
          />
          <SliderInput
            label="高さ変化 (負=縮み)"
            symbol="ΔH"
            symbolTex="\\Delta H"
            unit="mm"
            value={deltaHMm}
            min={-10}
            max={6}
            step={0.5}
            onChange={setDeltaHMm}
          />
          <SliderInput
            label="直径変化 (初期径 50 mm、正=膨らみ)"
            symbol="ΔD"
            symbolTex="\\Delta D"
            unit="mm"
            value={deltaDMm}
            min={-2.5}
            max={3.5}
            step={0.1}
            onChange={setDeltaDMm}
          />
          <SliderInput
            label="工学せん断ひずみ"
            symbol="γxy"
            symbolTex="\\gamma_{xy}"
            unit="%"
            value={gammaXYPct}
            min={-5}
            max={5}
            step={0.2}
            onChange={setGammaXYPct}
          />
          <SliderInput
            label="初期間隙比"
            symbol="e₀"
            symbolTex="e_0"
            unit=""
            value={e0}
            min={0.4}
            max={1.4}
            step={0.05}
            onChange={setE0}
          />

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold">
              {convention === 'compression'
                ? '現在：土質力学規約（縮み・体積収縮を正）'
                : '現在：構造力学規約（伸び・体積膨張を正）'}
            </div>
            <p className="app-text-muted">
              <MathText
                text={`同じ物理変形（$\\Delta H = ${deltaHMm}$ mm, $\\Delta D = ${deltaDMm}$ mm）でも、規約を切り替えると直ひずみ $\\varepsilon_a, \\varepsilon_r$ と体積ひずみ $\\varepsilon_v$ の符号が反転します。`}
              />
            </p>
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            {/* 供試体変形 SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText text="微小要素の変形（工学せん断角 $\gamma$ vs 幾何変化）" />
              </div>
              <div className="p-3 flex flex-col items-center">
                <svg
                  viewBox="0 0 280 232"
                  className="w-full max-w-[270px] h-auto select-none"
                  role="img"
                  aria-label="初期形状と変形後の直ひずみ・工学せん断ひずみ γ の比較図"
                >
                  {/* Initial dashed rectangle */}
                  <rect
                    x={cx - boxW / 2}
                    y={cy - boxH / 2}
                    width={boxW}
                    height={boxH}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  {/* Deformed parallelogram */}
                  <polygon
                    points={polyPts}
                    fill="var(--diagram-blue-fill)"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.4"
                  />
                  {/* Angle indicator at bottom-left */}
                  <line
                    x1={cx - boxW / 2}
                    y1={cy + boxH / 2}
                    x2={cx - boxW / 2}
                    y2={cy - boxH / 2 - 12}
                    stroke="var(--diagram-amber)"
                    strokeWidth="1.3"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={cx}
                    y="23"
                    textAnchor="middle"
                    className="text-[11px] font-mono-num fill-[var(--diagram-amber)] font-bold"
                  >
                    工学せん断ひずみ γ = {round2(res.gammaXYPct)}%（角度変化）
                  </text>
                  <text x={cx} y="202" textAnchor="middle" className="text-[11px] font-mono-num fill-current">
                    H = {round2(h0Mm + deltaHMm)} mm (ΔH = {deltaHMm} mm)
                  </text>
                  <SvgMathText
                    x={cx}
                    y={220}
                    textAnchor="middle"
                    className="text-[11px] font-mono-num fill-[var(--diagram-blue)] font-bold"
                    text={`ε_a = ${res.epsAxialPct > 0 ? '+' : ''}${res.epsAxialPct}% / ε_v = ${res.epsVolPct > 0 ? '+' : ''}${res.epsVolPct}%`}
                  />
                </svg>
              </div>
            </div>

            {/* モールのひずみ円 SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText text="モールのひずみ円（縦軸はテンソル成分 $\gamma/2 = \varepsilon_{xy}$）" />
              </div>
              <div className="p-3 flex flex-col items-center">
                <svg
                  viewBox="0 0 280 232"
                  className="w-full max-w-[270px] h-auto select-none"
                  role="img"
                  aria-label="横軸に直ひずみ ε、縦軸にテンソルせん断ひずみ γ/2 をとったモールのひずみ円"
                >
                  {/* Axes */}
                  <line x1="20" y1={mCy} x2="226" y2={mCy} stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
                  <line x1={mCx} y1="20" x2={mCx} y2="192" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
                  <text x="274" y={mCy - 6} textAnchor="end" className="text-[11px] fill-current">
                    ε ({convention === 'compression' ? '圧縮＋' : '引張＋'})
                  </text>
                  <SvgMathText
                    x={mCx + 6}
                    y={26}
                    className="text-[11px] fill-current"
                    text="γ/2 = ε_{xy} (%)"
                  />

                  {/* Mohr Strain Circle */}
                  <circle
                    cx={circleCxPx}
                    cy={mCy}
                    r={circleRPx}
                    fill="var(--diagram-teal-fill)"
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.2"
                  />
                  {/* Diameter between (ε_a, γ/2) and (ε_r, -γ/2) */}
                  <line
                    x1={ptAxX}
                    y1={ptAxY}
                    x2={ptRadX}
                    y2={ptRadY}
                    stroke="var(--diagram-indigo)"
                    strokeWidth="1.6"
                  />
                  <circle cx={ptAxX} cy={ptAxY} r="4.5" fill="var(--diagram-blue)" />
                  <circle cx={ptRadX} cy={ptRadY} r="4.5" fill="var(--diagram-amber)" />

                  <SvgMathText
                    x={140}
                    y={208}
                    textAnchor="middle"
                    className="text-[11px] font-mono-num fill-current"
                    text={`中心 C_ε = ${res.mohrStrainCenterPct}% / 半径 R_ε = ${res.mohrStrainRadiusPct}%`}
                  />
                  <SvgMathText
                    x={140}
                    y={224}
                    textAnchor="middle"
                    className="text-[11px] font-mono-num fill-[var(--diagram-teal)] font-bold"
                    text={`ε_1 = ${res.epsPrincipal1Pct}%, ε_3 = ${res.epsPrincipal3Pct}%`}
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* ライブ計算結果グリッド */}
          <div className="app-surface rounded-xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold border-b border-[var(--border-subtle)] pb-1.5">
              各種ひずみ指標のリアルタイム算出結果
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono-num">
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="軸ひずみ $\varepsilon_a$:" />
                </span>
                <div className="text-sm font-bold mt-0.5">{res.epsAxialPct} %</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="体積ひずみ $\varepsilon_v$:" />
                </span>
                <div className="text-sm font-bold mt-0.5">{res.epsVolPct} %</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="間隙比変化 $\Delta e$:" />
                </span>
                <div className="text-sm font-bold mt-0.5">{res.deltaE}</div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="工学せん断 $\gamma_{xy}$:" />
                </span>
                <div className="text-sm font-bold mt-0.5 text-amber-700 dark:text-amber-300">
                  {res.gammaXYPct} %
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="テンソル成分 $\varepsilon_{xy} = \gamma/2$:" />
                </span>
                <div className="text-sm font-bold mt-0.5 text-teal-700 dark:text-teal-300">
                  {res.epsTensorXYPct} %
                </div>
              </div>
              <div className="app-surface-subtle rounded-lg p-2.5">
                <span className="app-text-muted font-sans">
                  <MathText text="三軸偏差ひずみ $\varepsilon_s$:" />
                </span>
                <div className="text-sm font-bold mt-0.5">
                  {round3(res.epsDeviatoricCompPct)} %
                </div>
              </div>
            </div>
            <p className="text-xs app-text-muted">
              三軸最大せん断ひずみ（圧縮正）:{' '}
              <strong className="font-mono-num">
                <MathFormula math={`\\gamma_{\\max} = \\varepsilon_a - \\varepsilon_r = ${res.gammaMaxCompPct}\\text{ \\%}`} />
              </strong>
              （非排水飽和土 <MathFormula math="\nu = 0.5" /> 換算なら{' '}
              <strong className="font-mono-num">
                <MathFormula math={`1.5\\varepsilon_a = ${res.undrainedGammaEquivPct}\\text{ \\%}`} />
              </strong>
              ）
            </p>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle="第1章：ひずみの定義と符号規約"
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
