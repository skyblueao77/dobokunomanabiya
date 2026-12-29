import React, { useId, useMemo, useState } from 'react';
import {
  evaluateSoilFailureCriteria,
  round2,
  type PiPlanePoint,
} from '../../utils/soilFailurePhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildSoilShearCh5Exercises,
  type SoilShearCh5Preset,
} from './ch5FailureCriteriaExercises';
import { useI18n } from '../../utils/i18n';
import type { StandardChapterProps } from '../CourseModuleShell';

function polygonPath(pts: PiPlanePoint[], cx: number, cy: number, scale: number): string {
  if (pts.length === 0) return '';
  return (
    pts
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${(cx + p.x * scale).toFixed(1)} ${(cy - p.y * scale).toFixed(1)}`
      )
      .join(' ') + ' Z'
  );
}

export const Ch5FailureCriteria: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const tableCaptionId = useId();
  const [phiPrimeDeg, setPhiPrimeDeg] = useState(30);
  const [cPrimeKpa, setCPrimeKpa] = useState(0);
  const [pPrimeKpa, setPPrimeKpa] = useState(120);
  const [cuKpa, setCuKpa] = useState(72);
  const [bParam, setBParam] = useState(0);
  const [peakDeltaPhiDeg, setPeakDeltaPhiDeg] = useState(6);
  const [dpMatch, setDpMatch] = useState<'compression' | 'extension'>('compression');
  const [showPressureIndep, setShowPressureIndep] = useState(true);

  const res = useMemo(
    () =>
      evaluateSoilFailureCriteria({
        phiPrimeDeg,
        cPrimeKpa,
        pPrimeKpa,
        cuKpa,
        bParam,
        peakDeltaPhiDeg,
        dpMatch,
      }),
    [phiPrimeDeg, cPrimeKpa, pPrimeKpa, cuKpa, bParam, peakDeltaPhiDeg, dpMatch]
  );

  const exercises = useMemo(
    () =>
      buildSoilShearCh5Exercises((preset: SoilShearCh5Preset) => {
        setPhiPrimeDeg(preset.phiPrimeDeg);
        setCPrimeKpa(preset.cPrimeKpa);
        setPPrimeKpa(preset.pPrimeKpa);
        setCuKpa(preset.cuKpa);
        setBParam(preset.bParam);
        if (preset.peakDeltaPhiDeg !== undefined) setPeakDeltaPhiDeg(preset.peakDeltaPhiDeg);
        if (preset.dpMatch !== undefined) setDpMatch(preset.dpMatch);
      }, t),
    [t]
  );

  // π-plane SVG scaling
  const piCx = 160;
  const piCy = 148;
  const piMaxPx = 90;
  const piScale = piMaxPx / res.maxRadius;
  const axisR = 104;
  const s120 = Math.sin((120 * Math.PI) / 180);
  const c120 = Math.cos((120 * Math.PI) / 180);
  const s60 = Math.sin((60 * Math.PI) / 180);
  const c60 = Math.cos((60 * Math.PI) / 180);

  // Ordered sector wedge: σ'_1 >= σ'_2 >= σ'_3 (0° to 60° clockwise from +σ'_1)
  const sectorPath = `M ${piCx} ${piCy} L ${piCx} ${piCy - piMaxPx} A ${piMaxPx} ${piMaxPx} 0 0 1 ${(piCx + piMaxPx * s60).toFixed(1)} ${(piCy - piMaxPx * c60).toFixed(1)} Z`;

  // Active b ray points
  const bTipX = piCx + res.bDirX * (piMaxPx + 6);
  const bTipY = piCy - res.bDirY * (piMaxPx + 6);
  const bMcX = piCx + res.bDirX * res.rhoMcAtB * piScale;
  const bMcY = piCy - res.bDirY * res.rhoMcAtB * piScale;
  const bTrX = piCx + res.bDirX * res.rhoTrescaAtB * piScale;
  const bTrY = piCy - res.bDirY * res.rhoTrescaAtB * piScale;

  // p'-q plane SVG scaling
  const pqOx = 44;
  const pqOy = 202;
  const pqW = 248;
  const pqH = 162;
  const maxP = Math.max(240, pPrimeKpa * 1.35);
  const qPeakAtMaxP = res.mcPeak * maxP + res.q0CompKpa;
  const qCompAtMaxP = res.mc * maxP + res.q0CompKpa;
  const maxQ = Math.max(220, Math.min(qPeakAtMaxP, qCompAtMaxP * 1.3), res.qfUndrainedKpa * 1.25);
  const mapP = (p: number) => pqOx + (p / maxP) * pqW;
  const mapQ = (q: number) => pqOy - Math.min(1, Math.max(0, q / maxQ)) * pqH;

  // Clip peak line to box top
  const clipLineEnd = (slope: number, intercept: number): { x: number; y: number } => {
    if (intercept >= maxQ) return { x: mapP(0), y: mapQ(maxQ) };
    const pAtTop = slope > 1e-6 ? (maxQ - intercept) / slope : maxP;
    const pEnd = Math.min(maxP, pAtTop);
    return { x: mapP(pEnd), y: mapQ(slope * pEnd + intercept) };
  };

  const mcLineEnd = clipLineEnd(res.mc, res.q0CompKpa);
  const meLineEnd = clipLineEnd(res.me, res.q0ExtKpa);
  const peakLineEnd = clipLineEnd(res.mcPeak, res.q0CompKpa);

  const pTickMid = Math.round(maxP / 2 / 10) * 10;
  const qTickMid = Math.round(maxQ / 2 / 10) * 10;

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section data-unit-tab-section="notes" className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：土の破壊条件（有効応力・全応力・3次元破壊曲面）',
              '1. Understand: Soil Failure Criteria (Effective, Total & 3D Surfaces)'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第5章：土の破壊条件', 'Ch. 5: Soil Failure Criteria')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText
                text={t(
                  "① 排水条件（有効応力 $c', \\phi'$）と非排水条件（全応力 $\\phi_u = 0$）",
                  "1. Drained ($c', \\phi'$) vs. Undrained ($\\phi_u = 0$) Envelopes"
                )}
              />
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Soil skeleton failure is fundamentally governed by <strong>effective stress</strong>. Under drained or pore-pressure-measured conditions, shear strength follows the Mohr–Coulomb envelope with effective parameters <MathFormula math="c', \phi'" />. In contrast, rapid loading of saturated clay prevents drainage; all cell-pressure changes shift into pore pressure (<MathFormula math="\Delta u = \Delta\sigma_3" />), yielding an apparent horizontal total-stress envelope (<MathFormula math="\phi_u = 0" />).
                </>
              ) : (
                <>
                  土骨格の破壊は本質的に<strong>有効応力</strong>に支配されます。排水条件や間隙水圧計測下では有効応力定数 <MathFormula math="c', \phi'" /> を用いたモール・クーロン規準が成り立ちます。一方、飽和粘土への急速載荷（非排水）では側圧増分がそのまま水圧へ転嫁される（<MathFormula math="\Delta u = \Delta\sigma_3" />）ため、全応力上は水平な包絡線（<MathFormula math="\phi_u = 0" />）として扱います。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`\\tau_f = c' + \\sigma'\\tan\\phi' \\quad\\text{vs.}\\quad \\tau_f = c_u = s_u = \\frac{q_f}{2}\\;(\\phi_u = 0)`}
            />
            <p className="text-xs app-text-muted">
              {t(
                '長期安定・砂質土地盤・掘削検討には有効応力定数、飽和粘土の短期安定・急速盛土検討には全応力強度が実務で使い分けられます。',
                'Effective parameters govern long-term stability, sands, and excavations, while total-stress undrained strength applies to short-term rapid loading on saturated clay.'
              )}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText
                text={t(
                  "② ピーク強度（$\\phi'_p$）と限界状態・残留強度（$\\phi'_{cv}$）",
                  "2. Peak ($\\phi'_p$) vs. Critical-State ($\\phi'_{cv}$) Strength"
                )}
              />
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  In dense sands and heavily overconsolidated clays, grains must ride over one another to shear. This interlocking and positive dilatancy raise the peak friction angle <MathFormula math="\phi'_p" /> above the critical-state (constant-volume) angle <MathFormula math="\phi'_{cv}" />. After large shear strain, volume change ceases and mobilized resistance settles toward <MathFormula math="\phi'_{cv}" /> (or lower residual angle <MathFormula math="\phi'_r" /> in platy clay minerals oriented along a slickenside).
                </>
              ) : (
                <>
                  密な砂や強過圧密粘土では、粒子同士の噛み合いを乗り越える膨張仕事が加わるため、ピーク内部摩擦角 <MathFormula math="\phi'_p" /> が限界状態（定体積）摩擦角 <MathFormula math="\phi'_{cv}" /> より大きくなります。大変形後は体積変化が止まって <MathFormula math="\phi'_{cv}" /> に収束します（板状粘土鉱物がすべり面で配向するとさらに低い残留強度 <MathFormula math="\phi'_r" /> を示します）。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`M_c = \\frac{6\\sin\\phi'}{3 - \\sin\\phi'},\\qquad M_e = \\frac{6\\sin\\phi'}{3 + \\sin\\phi'}\\quad (M_c > M_e)`}
            />
            <p className="text-xs app-text-muted">
              <MathText
                text={t(
                  '圧縮正の規約では、三軸圧縮の破壊線勾配 $M_c$ は常に三軸伸張の勾配 $M_e$ より急になります。',
                  'Under compression-positive convention, the triaxial compression slope $M_c$ is always steeper than the extension slope $M_e$.'
                )}
              />
            </p>
          </div>
        </div>

        {/* 3次元破壊規準の比較テーブル */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <caption id={tableCaptionId} className="sr-only">
              {t(
                '3次元主応力空間における4つの代表的な破壊規準（Mohr–Coulomb、Drucker–Prager、Tresca、von Mises）の比較',
                'Comparison of four 3D failure criteria (Mohr–Coulomb, Drucker–Prager, Tresca, von Mises) in principal stress space'
              )}
            </caption>
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('破壊規準', 'Criterion')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  <MathText text={t('$\\pi$ 平面断面', '$\\pi$-Plane Section')} />
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  <MathText text={t('静水圧 $p\'$ 依存', 'Mean Stress $p\'$')} />
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  <MathText text={t('中間主応力 $\\sigma\'_2$', 'Intermediate $\\sigma\'_2$')} />
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('主な適用対象', 'Typical Use')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">Mohr–Coulomb</th>
                <td data-label={t('断面形状', 'Shape')} className="px-3.5 py-2.5">
                  {t('不等辺六角形', 'Irregular hexagon')}
                </td>
                <td data-label={t('静水圧依存', 'p′ dep.')} className="px-3.5 py-2.5">
                  {t('あり（線形）', 'Yes (linear)')}
                </td>
                <td data-label={t('σ′₂ 依存', 'σ′₂ dep.')} className="px-3.5 py-2.5">
                  {t('非依存', 'Independent')}
                </td>
                <td data-label={t('適用対象', 'Use')} className="px-3.5 py-2.5 app-text-muted">
                  {t('排水状態の砂・粘土の標準破壊判定', 'Standard effective-stress soil failure')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">Drucker–Prager</th>
                <td data-label={t('断面形状', 'Shape')} className="px-3.5 py-2.5">
                  {t('円（滑らかな円錐）', 'Circle (smooth cone)')}
                </td>
                <td data-label={t('静水圧依存', 'p′ dep.')} className="px-3.5 py-2.5">
                  {t('あり（線形）', 'Yes (linear)')}
                </td>
                <td data-label={t('σ′₂ 依存', 'σ′₂ dep.')} className="px-3.5 py-2.5">
                  <MathText text={t('依存（$J_2$ ベース）', 'Dependent ($J_2$)')} />
                </td>
                <td data-label={t('適用対象', 'Use')} className="px-3.5 py-2.5 app-text-muted">
                  {t('数値解析で角点を平滑化した地盤モデル', 'FEM-friendly smooth cone approximation')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">Tresca</th>
                <td data-label={t('断面形状', 'Shape')} className="px-3.5 py-2.5">
                  {t('正六角形', 'Regular hexagon')}
                </td>
                <td data-label={t('静水圧依存', 'p′ dep.')} className="px-3.5 py-2.5">
                  <MathText text={t('なし（$\\phi_u = 0$）', 'No ($\\phi_u = 0$)')} />
                </td>
                <td data-label={t('σ′₂ 依存', 'σ′₂ dep.')} className="px-3.5 py-2.5">
                  {t('非依存', 'Independent')}
                </td>
                <td data-label={t('適用対象', 'Use')} className="px-3.5 py-2.5 app-text-muted">
                  {t('飽和粘土の非排水・最大せん断応力判定', 'Undrained clay & max-shear yielding')}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">von Mises</th>
                <td data-label={t('断面形状', 'Shape')} className="px-3.5 py-2.5">
                  {t('円（円柱）', 'Circle (cylinder)')}
                </td>
                <td data-label={t('静水圧依存', 'p′ dep.')} className="px-3.5 py-2.5">
                  <MathText text={t('なし（$\\phi_u = 0$）', 'No ($\\phi_u = 0$)')} />
                </td>
                <td data-label={t('σ′₂ 依存', 'σ′₂ dep.')} className="px-3.5 py-2.5">
                  <MathText text={t('依存（$J_2$ ベース）', 'Dependent ($J_2$)')} />
                </td>
                <td data-label={t('適用対象', 'Use')} className="px-3.5 py-2.5 app-text-muted">
                  {t('非排水粘土の平滑近似・金属塑性の標準規準', 'Smooth undrained clay & ductile metals')}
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
            {t(
              '2. 想像：3次元破壊曲面（π平面）＆ p′−q 破壊線シミュレーター',
              '2. Imagine: 3D Failure Surfaces (π-Plane) & p′–q Envelope Simulator'
            )}
          </h2>

          <SliderInput
            label={t('有効内部摩擦角（限界状態）', 'Effective friction angle')}
            symbol="φ′"
            symbolTex="\phi'"
            unit="°"
            value={phiPrimeDeg}
            min={15}
            max={42}
            step={1}
            onChange={setPhiPrimeDeg}
          />
          <SliderInput
            label={t('有効粘着力', 'Effective cohesion')}
            symbol="c′"
            symbolTex="c'"
            unit="kPa"
            value={cPrimeKpa}
            min={0}
            max={40}
            step={2}
            onChange={setCPrimeKpa}
          />
          <SliderInput
            label={t('平均有効応力（π平面断面位置）', 'Mean eff. stress (π-plane slice)')}
            symbol="p′"
            symbolTex="p'"
            unit="kPa"
            value={pPrimeKpa}
            min={40}
            max={250}
            step={10}
            onChange={setPPrimeKpa}
          />
          <SliderInput
            label={t('中間主応力係数', 'Intermediate principal stress ratio')}
            symbol="b"
            symbolTex="b"
            unit=""
            value={bParam}
            min={0}
            max={1}
            step={0.05}
            onChange={setBParam}
          />
          <SliderInput
            label={t('非排水せん断強度（Tresca / Mises）', 'Undrained strength (Tresca / Mises)')}
            symbol="c_u"
            symbolTex="c_u"
            unit="kPa"
            value={cuKpa}
            min={20}
            max={160}
            step={4}
            onChange={setCuKpa}
          />
          <SliderInput
            label={t('ピーク強度増分（噛み合い寄与）', 'Peak interlocking increment')}
            symbol="Δφ′"
            symbolTex="\Delta\phi'"
            unit="°"
            value={peakDeltaPhiDeg}
            min={0}
            max={12}
            step={1}
            onChange={setPeakDeltaPhiDeg}
          />

          <div className="space-y-2 text-xs">
            <div className="font-semibold">
              {t('Drucker–Prager の整合基準', 'Drucker–Prager Match Vertex')}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={dpMatch === 'compression'}
                onClick={() => setDpMatch('compression')}
                className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  dpMatch === 'compression'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('圧縮頂点一致', 'Match Comp.')}
              </button>
              <button
                type="button"
                aria-pressed={dpMatch === 'extension'}
                onClick={() => setDpMatch('extension')}
                className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  dpMatch === 'extension'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('伸張頂点一致', 'Match Ext.')}
              </button>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPressureIndep}
                onChange={(e) => setShowPressureIndep(e.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              <span>
                <MathText
                  text={t(
                    'Tresca / von Mises（$\\phi_u = 0$）を重ねて表示',
                    'Overlay Tresca / von Mises ($\\phi_u = 0$)'
                  )}
                />
              </span>
            </label>
          </div>

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
            <div>
              <MathText
                text={t(
                  `勾配: $M_c = ${res.mc.toFixed(3)}$, $M_e = ${res.me.toFixed(3)}$（比 $M_e/M_c = ${res.meToMcRatio.toFixed(3)}$）`,
                  `Slopes: $M_c = ${res.mc.toFixed(3)}$, $M_e = ${res.me.toFixed(3)}$ (ratio $M_e/M_c = ${res.meToMcRatio.toFixed(3)}$)`
                )}
              />
            </div>
            <div>
              <MathText
                text={t(
                  `破壊時軸差応力: 圧縮 $q_{f,c} = ${res.qfCompKpa}$ kPa / 伸張 $q_{f,e} = ${res.qfExtKpa}$ kPa`,
                  `Failure deviator: Comp. $q_{f,c} = ${res.qfCompKpa}$ kPa / Ext. $q_{f,e} = ${res.qfExtKpa}$ kPa`
                )}
              />
            </div>
            <div className="text-blue-700 dark:text-blue-300 font-bold">
              <MathText
                text={t(
                  `現在 $b = ${bParam.toFixed(2)}$（Lode角 $\\theta_L = ${res.lodeAngleDeg}^\\circ$）: $\\rho_{\\text{MC}}(b)/\\rho_{\\text{MC},c} = ${res.mcRadiusRatioAtB.toFixed(3)}$`,
                  `At $b = ${bParam.toFixed(2)}$ (Lode $\\theta_L = ${res.lodeAngleDeg}^\\circ$): $\\rho_{\\text{MC}}(b)/\\rho_{\\text{MC},c} = ${res.mcRadiusRatioAtB.toFixed(3)}$`
                )}
              />
            </div>
            <div>
              <MathText
                text={t(
                  `Tresca 比 $\\rho_{\\text{Tr}}(b)/\\rho_{\\text{Tr},c} = ${res.trescaRadiusRatioAtB.toFixed(3)}$ / 非排水 $q_f = 2c_u = ${res.qfUndrainedKpa}$ kPa`,
                  `Tresca ratio $\\rho_{\\text{Tr}}(b)/\\rho_{\\text{Tr},c} = ${res.trescaRadiusRatioAtB.toFixed(3)}$ / Undrained $q_f = 2c_u = ${res.qfUndrainedKpa}$ kPa`
                )}
              />
            </div>
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            {/* π-plane SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                <MathText
                  className="min-w-0"
                  text={t(
                    '偏差面（$\\pi$ 平面）破壊曲面比較',
                    'Deviatoric ($\\pi$-Plane) Failure Cross-Sections'
                  )}
                />
                <span className="font-mono-num app-text-muted shrink-0 whitespace-nowrap">p′={pPrimeKpa} kPa</span>
              </div>
              <div className="p-3 space-y-2">
                <svg
                  viewBox="0 0 320 270"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    'π平面上の Mohr–Coulomb 不等辺六角形、Drucker–Prager 円、Tresca 正六角形、von Mises 円の比較図',
                    'Comparison on the deviatoric π plane of Mohr–Coulomb hexagon, Drucker–Prager circle, Tresca hexagon, and von Mises circle'
                  )}
                >
                  {/* Reference sector σ'_1 >= σ'_2 >= σ'_3 */}
                  <path d={sectorPath} fill="var(--diagram-blue-fill)" fillOpacity="0.45" />

                  {/* Faint reference circle */}
                  <circle
                    cx={piCx}
                    cy={piCy}
                    r={piMaxPx}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeWidth="1"
                  />

                  {/* Projected principal stress axes */}
                  <line
                    x1={piCx}
                    y1={piCy}
                    x2={piCx}
                    y2={piCy - axisR}
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <line
                    x1={piCx}
                    y1={piCy}
                    x2={piCx + axisR * s120}
                    y2={piCy - axisR * c120}
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <line
                    x1={piCx}
                    y1={piCy}
                    x2={piCx - axisR * s120}
                    y2={piCy - axisR * c120}
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  {/* Extension guide ray (60° clockwise from σ'_1) */}
                  <line
                    x1={piCx}
                    y1={piCy}
                    x2={piCx + (axisR - 8) * s60}
                    y2={piCy - (axisR - 8) * c60}
                    stroke="currentColor"
                    strokeOpacity="0.3"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Pressure-independent criteria (Tresca & von Mises) */}
                  {showPressureIndep && (
                    <>
                      <path
                        d={polygonPath(res.vonMisesPolygon, piCx, piCy, piScale)}
                        fill="none"
                        stroke="var(--diagram-amber)"
                        strokeWidth="2.1"
                        strokeDasharray="6 3"
                      />
                      <path
                        d={polygonPath(res.trescaPolygon, piCx, piCy, piScale)}
                        fill="none"
                        stroke="var(--diagram-emerald)"
                        strokeWidth="2.1"
                        strokeDasharray="3 2"
                      />
                    </>
                  )}

                  {/* Drucker-Prager circle */}
                  <path
                    d={polygonPath(res.dpPolygon, piCx, piCy, piScale)}
                    fill="none"
                    stroke="var(--diagram-violet)"
                    strokeWidth="2.2"
                    strokeDasharray="8 4"
                  />

                  {/* Mohr-Coulomb irregular hexagon */}
                  <path
                    d={polygonPath(res.mcPolygon, piCx, piCy, piScale)}
                    fill="var(--diagram-blue-fill)"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.6"
                  />

                  {/* Active b ray and intersection markers */}
                  <line
                    x1={piCx}
                    y1={piCy}
                    x2={bTipX}
                    y2={bTipY}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.5"
                    strokeDasharray="4 2"
                  />
                  <circle cx={bMcX} cy={bMcY} r="4.5" fill="var(--diagram-blue)" stroke="var(--diagram-halo)" strokeWidth="1.2" />
                  {showPressureIndep && (
                    <circle cx={bTrX} cy={bTrY} r="3.6" fill="var(--diagram-emerald)" stroke="var(--diagram-halo)" strokeWidth="1.2" />
                  )}

                  {/* Axis labels kept clear of polygons */}
                  <SvgMathText
                    x={piCx}
                    y={28}
                    textAnchor="middle"
                    className="text-[11px] font-bold fill-current"
                    text={t('σ′_1（圧縮 b=0）', 'σ′_1 (Comp. b=0)')}
                  />
                  <SvgMathText
                    x={piCx + (axisR - 2) * s60}
                    y={piCy - (axisR - 2) * c60 - 4}
                    textAnchor="start"
                    className="text-[10px] fill-[var(--diagram-muted)] font-semibold"
                    text={t('伸張 b=1', 'Ext. b=1')}
                  />
                  <SvgMathText
                    x={piCx + axisR * s120 + 6}
                    y={piCy - axisR * c120 + 6}
                    textAnchor="start"
                    className="text-[11px] font-bold fill-current"
                    text="σ′_2"
                  />
                  <SvgMathText
                    x={piCx - axisR * s120 - 6}
                    y={piCy - axisR * c120 + 6}
                    textAnchor="end"
                    className="text-[11px] font-bold fill-current"
                    text="σ′_3"
                  />
                  <SvgMathText
                    x={10}
                    y={258}
                    className="text-[9.5px] font-mono-num fill-[var(--diagram-red)] font-semibold"
                    text={t(
                      `赤線: b = ${bParam.toFixed(2)} (ρ_{MC} = ${round2(res.rhoMcAtB)} kPa)`,
                      `Red ray: b = ${bParam.toFixed(2)} (ρ_{MC} = ${round2(res.rhoMcAtB)} kPa)`
                    )}
                  />
                </svg>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-1 border-t border-[var(--border-subtle)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 bg-[var(--diagram-blue)]" />
                    Mohr–Coulomb
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-violet)]" />
                    Drucker–Prager
                  </span>
                  {showPressureIndep && (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block w-3 h-0.5 border-t-2 border-dotted border-[var(--diagram-emerald)]" />
                        Tresca
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-amber)]" />
                        von Mises
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* p'-q plane SVG */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                <MathText
                  className="min-w-0"
                  text={t(
                    "$p'-q$ 平面上の破壊包絡線比較",
                    "$p'-q$ Plane Failure Envelopes"
                  )}
                />
                <span className="font-mono-num app-text-muted shrink-0 whitespace-nowrap">φ′={phiPrimeDeg}°</span>
              </div>
              <div className="p-3 space-y-2">
                <svg
                  viewBox="0 0 320 245"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    'p′−q 平面上の三軸圧縮勾配 Mc、三軸伸張勾配 Me、ピーク強度、および非排水 φu=0 水平線の比較図',
                    'Comparison on the p′–q plane of triaxial compression slope Mc, extension slope Me, peak envelope, and undrained φu = 0 line'
                  )}
                >
                  {/* Grid lines */}
                  <line x1={mapP(pTickMid)} y1="36" x2={mapP(pTickMid)} y2={pqOy} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                  <line x1={pqOx} y1={mapQ(qTickMid)} x2={pqOx + pqW} y2={mapQ(qTickMid)} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />

                  {/* Axes */}
                  <line x1={pqOx} y1={pqOy} x2={pqOx + pqW + 6} y2={pqOy} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1={pqOx} y1="28" x2={pqOx} y2={pqOy} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />

                  <text x={pqOx + pqW + 6} y={pqOy + 18} textAnchor="end" className="text-[10px] fill-current">
                    p′, p (kPa)
                  </text>
                  <text x={pqOx + 4} y="24" className="text-[10px] fill-current">
                    q (kPa)
                  </text>
                  <text x={pqOx - 6} y={pqOy + 14} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">0</text>
                  <text x={mapP(pTickMid)} y={pqOy + 14} textAnchor="middle" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">{pTickMid}</text>
                  <text x={pqOx - 6} y={mapQ(qTickMid) + 3} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">{qTickMid}</text>

                  {/* Peak MC envelope */}
                  {peakDeltaPhiDeg > 0 && (
                    <line
                      x1={mapP(0)}
                      y1={mapQ(res.q0CompKpa)}
                      x2={peakLineEnd.x}
                      y2={peakLineEnd.y}
                      stroke="var(--diagram-amber)"
                      strokeWidth="1.8"
                      strokeDasharray="5 3"
                    />
                  )}

                  {/* MC Compression (M_c) */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(res.q0CompKpa)}
                    x2={mcLineEnd.x}
                    y2={mcLineEnd.y}
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.4"
                  />

                  {/* MC Extension (M_e) */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(res.q0ExtKpa)}
                    x2={meLineEnd.x}
                    y2={meLineEnd.y}
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.2"
                  />

                  {/* Undrained φ_u = 0 (q = 2 c_u) */}
                  {showPressureIndep && (
                    <line
                      x1={pqOx}
                      y1={mapQ(res.qfUndrainedKpa)}
                      x2={pqOx + pqW}
                      y2={mapQ(res.qfUndrainedKpa)}
                      stroke="var(--diagram-red)"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Slice line at active p' */}
                  <line
                    x1={mapP(pPrimeKpa)}
                    y1={mapQ(0)}
                    x2={mapP(pPrimeKpa)}
                    y2={mapQ(res.qfCompKpa)}
                    stroke="currentColor"
                    strokeOpacity="0.4"
                    strokeWidth="1.2"
                    strokeDasharray="2 2"
                  />
                  <circle cx={mapP(pPrimeKpa)} cy={mapQ(res.qfCompKpa)} r="4.2" fill="var(--diagram-blue)" stroke="var(--diagram-halo)" strokeWidth="1.2" />
                  <circle cx={mapP(pPrimeKpa)} cy={mapQ(res.qfExtKpa)} r="4.2" fill="var(--diagram-teal)" stroke="var(--diagram-halo)" strokeWidth="1.2" />

                  <SvgMathText
                    x={pqOx + pqW}
                    y={24}
                    textAnchor="end"
                    className="text-[10px] font-mono-num fill-[var(--diagram-blue)] font-bold"
                    text={`M_c = ${res.mc.toFixed(3)} / M_e = ${res.me.toFixed(3)}`}
                  />
                  <SvgMathText
                    x={pqOx + pqW}
                    y={37}
                    textAnchor="end"
                    className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]"
                    text={`q_{f,c}=${round2(res.qfCompKpa)} / q_{f,e}=${round2(res.qfExtKpa)}`}
                  />
                </svg>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-1 border-t border-[var(--border-subtle)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 bg-[var(--diagram-blue)]" />
                    <MathText text={t('圧縮 ($M_c$)', 'Comp. ($M_c$)')} />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 bg-[var(--diagram-teal)]" />
                    <MathText text={t('伸張 ($M_e$)', 'Ext. ($M_e$)')} />
                  </span>
                  {peakDeltaPhiDeg > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-amber)]" />
                      <MathText text={t(`ピーク ($\\phi'_p=${res.phiPeakDeg}^\\circ$)`, `Peak ($\\phi'_p=${res.phiPeakDeg}^\\circ$)`)} />
                    </span>
                  )}
                  {showPressureIndep && (
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-red)]" />
                      <MathText text={t('非排水 ($2c_u$)', 'Undrained ($2c_u$)')} />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第5章：土の破壊条件', 'Ch. 5: Soil Failure Criteria')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
