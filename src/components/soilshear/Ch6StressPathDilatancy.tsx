import React, { useId, useMemo, useState } from 'react';
import {
  calculateStressPathResponse,
  round2,
  type StressPathDrainage,
  type StressPathSoilState,
} from '../../utils/soilStressPathPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildSoilShearCh6Exercises,
  type SoilShearCh6Preset,
} from './ch6StressPathExercises';
import { useI18n } from '../../utils/i18n';
import type { StandardChapterProps } from '../CourseModuleShell';

export const Ch6StressPathDilatancy: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const tableCaptionId = useId();
  const [drainage, setDrainage] = useState<StressPathDrainage>('CU-bar');
  const [soilState, setSoilState] = useState<StressPathSoilState>('nc-clay');
  const [p0PrimeKpa, setP0PrimeKpa] = useState(120);
  const [backPressureKpa, setBackPressureKpa] = useState(40);
  const [criticalRatioM, setCriticalRatioM] = useState(1.2);
  const [progressPct, setProgressPct] = useState(100);

  const res = useMemo(
    () =>
      calculateStressPathResponse({
        drainage,
        soilState,
        p0PrimeKpa,
        backPressureKpa,
        criticalRatioM,
        progress: progressPct / 100,
      }),
    [drainage, soilState, p0PrimeKpa, backPressureKpa, criticalRatioM, progressPct]
  );

  const exercises = useMemo(
    () =>
      buildSoilShearCh6Exercises((preset: SoilShearCh6Preset) => {
        setDrainage(preset.drainage);
        setSoilState(preset.soilState);
        setP0PrimeKpa(preset.p0PrimeKpa);
        setBackPressureKpa(preset.backPressureKpa);
        setCriticalRatioM(preset.criticalRatioM);
        setProgressPct(Math.round(preset.progress * 100));
      }, t),
    [t]
  );

  const isUndrained = drainage === 'CU-bar';
  const isDense = soilState === 'oc-dense';

  // SVG 1: p'-q stress path diagram (TSP, ESP, CSL, PTL, horizontal u gap)
  const pqOx = 44;
  const pqOy = 202;
  const pqW = 248;
  const pqH = 160;
  const mapP = (p: number) => pqOx + Math.max(0, Math.min(1, p / res.maxPKpa)) * pqW;
  const mapQ = (q: number) => pqOy - Math.max(0, Math.min(1, q / res.maxQKpa)) * pqH;

  const lineEndAtSlope = (slope: number): { x: number; y: number } => {
    const pAtTop = slope > 1e-6 ? res.maxQKpa / slope : res.maxPKpa;
    const pEnd = Math.min(res.maxPKpa, pAtTop);
    return { x: mapP(pEnd), y: mapQ(slope * pEnd) };
  };
  const cslEnd = lineEndAtSlope(res.criticalRatioM);
  const ptlEnd = lineEndAtSlope(res.ptlRatioM);

  const tspPoints = res.activePath
    .map((pt) => `${mapP(pt.pTotal).toFixed(1)},${mapQ(pt.q).toFixed(1)}`)
    .join(' ');
  const espGuidePoints = res.fullPath
    .map((pt) => `${mapP(pt.pPrime).toFixed(1)},${mapQ(pt.q).toFixed(1)}`)
    .join(' ');
  const espActivePoints = res.activePath
    .map((pt) => `${mapP(pt.pPrime).toFixed(1)},${mapQ(pt.q).toFixed(1)}`)
    .join(' ');

  const pTickMid = Math.round(res.maxPKpa / 2 / 10) * 10;
  const qTickMid = Math.round(res.maxQKpa / 2 / 10) * 10;

  // SVG 2: Δu or ε_v vs axial strain ε_a
  const gOx = 46;
  const gOyTop = 36;
  const gOyBot = 198;
  const gW = 244;
  const gH = gOyBot - gOyTop;
  const mapEpsA = (ea: number) => gOx + (ea / 15) * gW;

  const yMinRaw = isUndrained ? Math.min(-20, res.minDeltaUKpa * 1.15) : Math.min(-1, res.minEpsVolPct * 1.15);
  const yMaxRaw = isUndrained ? Math.max(20, res.maxDeltaUKpa * 1.15) : Math.max(1, res.maxEpsVolPct * 1.15);
  const ySpan = Math.max(1e-3, yMaxRaw - yMinRaw);
  const mapY = (val: number) => gOyBot - ((val - yMinRaw) / ySpan) * gH;
  const yZero = mapY(0);

  const responseGuidePts = res.fullPath
    .map((pt) => `${mapEpsA(pt.axialStrainPct).toFixed(1)},${mapY(isUndrained ? pt.deltaU : pt.epsVolPct).toFixed(1)}`)
    .join(' ');
  const responseActivePts = res.activePath
    .map((pt) => `${mapEpsA(pt.axialStrainPct).toFixed(1)},${mapY(isUndrained ? pt.deltaU : pt.epsVolPct).toFixed(1)}`)
    .join(' ');

  const curRespVal = isUndrained ? res.current.deltaU : res.current.epsVolPct;
  const curGapPx = Math.abs(mapP(res.current.pTotal) - mapP(res.current.pPrime));

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section data-unit-tab-section="notes" className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：応力経路とダイレイタンシー（TSP/ESP・限界状態・液状化）',
              '1. Understand: Stress Paths & Dilatancy (TSP/ESP, CSL & Liquefaction)'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第6章：応力経路とダイレイタンシー', 'Ch. 6: Stress Paths & Dilatancy')}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText
                text={t(
                  "① 全応力経路（TSP）と有効応力経路（ESP）の水平差 $u$",
                  "1. Horizontal Separation $p - p' = u$ Between TSP and ESP"
                )}
              />
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  During triaxial compression (<MathFormula math="\sigma_2 = \sigma_3" />), plotting mean stress against deviator stress reveals how pore pressure alters effective confinement. Because pore water carries no shear stress, <MathFormula math="q" /> is identical in total and effective terms, so the horizontal distance between TSP and ESP equals <MathFormula math="u" /> exactly.
                </>
              ) : (
                <>
                  三軸圧縮（<MathFormula math="\sigma_2 = \sigma_3" />）では、水はせん断応力を受け持たないため軸差応力 <MathFormula math="q" /> は全応力・有効応力で同一です。したがって同一の <MathFormula math="q" /> における TSP と ESP の水平距離がそのまま間隙水圧 <MathFormula math="u" /> に一致します。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`p = \\frac{\\sigma_1 + 2\\sigma_3}{3},\\quad p' = p - u,\\quad q = \\sigma_1 - \\sigma_3,\\quad \\frac{\\Delta q}{\\Delta p} = 3\\;(\\Delta\\sigma_3 = 0)`}
            />
            <p className="text-xs app-text-muted">
              <MathText
                text={t(
                  '側圧一定の排水試験（CD）では $\\Delta u = 0$ のため、ESP は TSP と平行な勾配 3 の直線（$u_0 = 0$ なら一致）を描きます。',
                  'Under drained constant cell pressure (CD, $\\Delta u = 0$), ESP runs parallel to TSP with slope 3 (coinciding when $u_0 = 0$).'
                )}
              />
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              <MathText
                text={t(
                  "② 限界状態線（CSL）・変相線（PTL）・ダイレイタンシー角 $\\psi$",
                  "2. Critical State Line (CSL), PTL & Dilatancy Angle $\\psi$"
                )}
              />
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Regardless of drainage mode, effective stress paths converge toward the <strong>Critical State Line (CSL: <MathFormula math="q = M p'" />)</strong> where shear continues at constant volume. In undrained tests on dense or overconsolidated soil, contraction shifts to dilation at the <strong>Phase Transformation Line (PTL)</strong>, reversing pore pressure slope from rising to falling so the ESP bends right toward the CSL.
                </>
              ) : (
                <>
                  排水・非排水のいずれでも、大変形時の有効応力経路は体積変化が止まる<strong>限界状態線（CSL: <MathFormula math="q = M p'" />）</strong>へ収束します。過圧密粘土や密な砂の非排水せん断では、<strong>変相線（PTL）</strong>で収縮傾向から膨張傾向へ転じ、ESP が左曲がりから右曲がりへ反転します。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={`q = M p',\\qquad \\frac{\\tau}{\\sigma'} \\approx \\tan(\\phi'_{cv} + \\psi)`}
            />
            <p className="text-xs app-text-muted">
              {t(
                'のこぎり歯モデルに見られる通り、ダイレイタンシー角 ψ > 0 が大きいほど見かけのせん断抵抗角が増加します。',
                'As illustrated by the sawtooth block model, a larger dilatancy angle ψ > 0 increases the apparent mobilized friction angle.'
              )}
            </p>
          </div>
        </div>

        {/* 挙動対比テーブル */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full text-left border-collapse text-xs sm:text-sm">
            <caption id={tableCaptionId} className="sr-only">
              {t(
                '圧密状態・密実さと排水条件に応じたダイレイタンシー、間隙水圧、および有効応力経路の挙動対比',
                'Contrast of dilatancy, excess pore pressure, and effective stress path behavior by soil state and drainage condition'
              )}
            </caption>
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('土の状態', 'Soil State')}
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  <MathText text={t('CD（排水：$\\varepsilon_v$）', 'CD (Drained: $\\varepsilon_v$)')} />
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  <MathText text={t('CŪ（非排水：$\\Delta u$）', 'CŪ (Undrained: $\\Delta u$)')} />
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-bold">
                  {t('ESP の曲がり・特徴', 'ESP Shape & Engineering Implication')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('正規圧密粘土 / 緩い砂', 'NC Clay / Loose Sand')}
                </th>
                <td data-label={t('CD 応答', 'CD')} className="px-3.5 py-2.5">
                  <MathText text={t('収縮（$\\varepsilon_v > 0$）', 'Contraction ($\\varepsilon_v > 0$)')} />
                </td>
                <td data-label={t('CŪ 応答', 'CŪ')} className="px-3.5 py-2.5">
                  <MathText text={t('$\\Delta u > 0$（単調上昇）', '$\\Delta u > 0$ (rising)')} />
                </td>
                <td data-label={t('ESP 特徴', 'ESP')} className="px-3.5 py-2.5 app-text-muted">
                  <MathText
                    text={t(
                      "左上方へ曲がり低い $q_f$ で CSL 到達。極めて緩い砂では $p' \\to 0$（液状化）へ接近",
                      "Bends left to CSL at lower $q_f$; very loose sand drives $p' \\to 0$ (liquefaction)"
                    )}
                  />
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-3.5 py-2.5 font-semibold">
                  {t('過圧密粘土 / 密な砂', 'OC Clay / Dense Sand')}
                </th>
                <td data-label={t('CD 応答', 'CD')} className="px-3.5 py-2.5">
                  <MathText text={t('初期収縮→膨張（$\\varepsilon_v < 0$）', 'Brief contr. → Dilation ($\\varepsilon_v < 0$)')} />
                </td>
                <td data-label={t('CŪ 応答', 'CŪ')} className="px-3.5 py-2.5">
                  <MathText text={t('初期正→低下し負（$\\Delta u < 0$）', 'Init. + → drops negative ($\\Delta u < 0$)')} />
                </td>
                <td data-label={t('ESP 特徴', 'ESP')} className="px-3.5 py-2.5 app-text-muted">
                  {t(
                    '変相線（PTL）を越えて右上方へ反転し、p′ 増大により高い強度へ至る',
                    'Turns right after crossing PTL, restoring p′ and achieving higher shear strength'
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
            {t(
              '2. 想像：TSP / ESP 応力経路＆ダイレイタンシー連動シミュレーター',
              '2. Imagine: TSP / ESP Stress Path & Dilatancy Simulator'
            )}
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">{t('排水条件', 'Drainage Condition')}</div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                type="button"
                aria-pressed={drainage === 'CD'}
                onClick={() => setDrainage('CD')}
                className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                  drainage === 'CD'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text={t('CD（排水 / $\\Delta u=0$）', 'CD (Drained)')} />
              </button>
              <button
                type="button"
                aria-pressed={drainage === 'CU-bar'}
                onClick={() => setDrainage('CU-bar')}
                className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                  drainage === 'CU-bar'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text={t('CŪ（非排水 / $\\varepsilon_v=0$）', 'CŪ (Undrained)')} />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">{t('土の圧密・密実状態', 'Soil State / History')}</div>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <button
                type="button"
                aria-pressed={soilState === 'nc-clay'}
                onClick={() => setSoilState('nc-clay')}
                className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                  soilState === 'nc-clay'
                    ? 'bg-amber-700 text-white border-amber-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('正規圧密', 'NC Clay')}
              </button>
              <button
                type="button"
                aria-pressed={soilState === 'loose-sand'}
                onClick={() => setSoilState('loose-sand')}
                className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                  soilState === 'loose-sand'
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('緩い砂・液状化', 'Loose Sand')}
              </button>
              <button
                type="button"
                aria-pressed={soilState === 'oc-dense'}
                onClick={() => setSoilState('oc-dense')}
                className={`px-2 py-2 rounded-lg border font-semibold cursor-pointer ${
                  soilState === 'oc-dense'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {t('過圧密・密砂', 'OC / Dense')}
              </button>
            </div>
          </div>

          <SliderInput
            label={t('初期有効拘束圧', 'Initial eff. confining pressure')}
            symbol="p′₀"
            symbolTex="p'_0"
            unit="kPa"
            value={p0PrimeKpa}
            min={50}
            max={220}
            step={10}
            onChange={setP0PrimeKpa}
          />
          <SliderInput
            label={t('背圧（初期間隙水圧）', 'Back pressure (initial pore pressure)')}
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
            label={t('限界状態応力比', 'Critical state stress ratio')}
            symbol="M"
            symbolTex="M"
            unit=""
            value={criticalRatioM}
            min={0.85}
            max={1.55}
            step={0.05}
            onChange={setCriticalRatioM}
          />
          <SliderInput
            label={t('せん断進行度（軸ひずみ 0 → 15%）', 'Shear progress (axial strain 0 → 15%)')}
            symbol="Prog"
            symbolTex="\text{Prog}"
            unit="%"
            value={progressPct}
            min={0}
            max={100}
            step={5}
            onChange={setProgressPct}
          />

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
            <div>
              <MathText
                text={t(
                  `現在座標: $p = ${res.current.pTotal}$ kPa, $p' = ${res.current.pPrime}$ kPa, $q = ${res.current.q}$ kPa`,
                  `Current: $p = ${res.current.pTotal}$ kPa, $p' = ${res.current.pPrime}$ kPa, $q = ${res.current.q}$ kPa`
                )}
              />
            </div>
            <div className="text-blue-700 dark:text-blue-300 font-bold">
              <MathText
                text={t(
                  `水平差 $p - p' = u = ${res.current.uTotal}$ kPa（過剰水圧 $\\Delta u = ${res.current.deltaU > 0 ? `+${res.current.deltaU}` : res.current.deltaU}$ kPa）`,
                  `Horizontal gap $p - p' = u = ${res.current.uTotal}$ kPa (excess $\\Delta u = ${res.current.deltaU > 0 ? `+${res.current.deltaU}` : res.current.deltaU}$ kPa)`
                )}
              />
            </div>
            <div>
              <MathText
                text={t(
                  `体積ひずみ $\\varepsilon_v = ${res.current.epsVolPct}\\%$ / 応力比 $\\eta = ${res.current.eta.toFixed(3)}$（$M = ${res.criticalRatioM.toFixed(2)}, \\phi'_{cv} \\approx ${res.phiCvDeg}^\\circ$）`,
                  `Vol. strain $\\varepsilon_v = ${res.current.epsVolPct}\\%$ / ratio $\\eta = ${res.current.eta.toFixed(3)}$ ($M = ${res.criticalRatioM.toFixed(2)}, \\phi'_{cv} \\approx ${res.phiCvDeg}^\\circ$)`
                )}
              />
            </div>
            {isUndrained && !isDense && (
              <div className="text-rose-700 dark:text-rose-300 font-semibold">
                <MathText
                  text={t(
                    `有効応力低下率（液状化接近指標）: ${res.liquefactionIndexPct}%`,
                    `Effective stress drop (liquefaction index): ${res.liquefactionIndexPct}%`
                  )}
                />
              </div>
            )}
            {isDense && (
              <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                <MathText
                  text={t(
                    `のこぎり歯モデル参考: $\\phi'_{cv} + \\psi = ${res.phiCvDeg}^\\circ + ${res.peakDilatancyAngleDeg}^\\circ = ${res.apparentPeakPhiDeg}^\\circ$`,
                    `Sawtooth reference: $\\phi'_{cv} + \\psi = ${res.phiCvDeg}^\\circ + ${res.peakDilatancyAngleDeg}^\\circ = ${res.apparentPeakPhiDeg}^\\circ$`
                  )}
                />
              </div>
            )}
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            {/* SVG 1: p'-q Stress Path */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                <MathText
                  className="min-w-0"
                  text={t("$p'-q$ 応力経路（TSP / ESP）", "$p'-q$ Stress Paths (TSP / ESP)")}
                />
                <span className="font-mono-num app-text-muted shrink-0 whitespace-nowrap">M={res.criticalRatioM.toFixed(2)}</span>
              </div>
              <div className="p-3 space-y-2">
                <svg
                  viewBox="0 0 320 245"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    'p′−q 平面上の全応力経路 TSP、有効応力経路 ESP、限界状態線 CSL、および変相線 PTL の連動図',
                    'Linked p′–q diagram displaying TSP, ESP, Critical State Line (CSL), and Phase Transformation Line (PTL)'
                  )}
                >
                  {/* Grid */}
                  <line x1={mapP(pTickMid)} y1="36" x2={mapP(pTickMid)} y2={pqOy} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
                  <line x1={pqOx} y1={mapQ(qTickMid)} x2={pqOx + pqW} y2={mapQ(qTickMid)} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />

                  {/* Axes */}
                  <line x1={pqOx} y1={pqOy} x2={pqOx + pqW + 6} y2={pqOy} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1={pqOx} y1="28" x2={pqOx} y2={pqOy} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x={pqOx + pqW + 6} y={pqOy + 18} textAnchor="end" className="text-[10px] fill-current">p, p′ (kPa)</text>
                  <text x={pqOx + 4} y="24" className="text-[10px] fill-current">q (kPa)</text>
                  <text x={pqOx - 6} y={pqOy + 14} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">0</text>
                  <text x={mapP(pTickMid)} y={pqOy + 14} textAnchor="middle" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">{pTickMid}</text>
                  <text x={pqOx - 6} y={mapQ(qTickMid) + 3} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">{qTickMid}</text>

                  {/* CSL: q = M p' */}
                  <line
                    x1={mapP(0)}
                    y1={mapQ(0)}
                    x2={cslEnd.x}
                    y2={cslEnd.y}
                    stroke="var(--diagram-red)"
                    strokeWidth="2"
                    strokeDasharray="6 3"
                  />

                  {/* PTL for OC/dense */}
                  {isDense && (
                    <line
                      x1={mapP(0)}
                      y1={mapQ(0)}
                      x2={ptlEnd.x}
                      y2={ptlEnd.y}
                      stroke="var(--diagram-emerald)"
                      strokeWidth="1.6"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Full faint ESP preview */}
                  <polyline
                    fill="none"
                    stroke="var(--diagram-teal)"
                    strokeOpacity="0.25"
                    strokeWidth="1.8"
                    points={espGuidePoints}
                  />

                  {/* TSP (slope 3:1) */}
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.55"
                    strokeWidth="1.8"
                    strokeDasharray="5 3"
                    points={tspPoints}
                  />

                  {/* Horizontal gap u = p - p' at active state */}
                  {curGapPx > 2 && (
                    <line
                      x1={mapP(res.current.pPrime)}
                      y1={mapQ(res.current.q)}
                      x2={mapP(res.current.pTotal)}
                      y2={mapQ(res.current.q)}
                      stroke="var(--diagram-amber)"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Active ESP */}
                  <polyline
                    fill="none"
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.8"
                    points={espActivePoints}
                  />
                  <circle cx={mapP(res.current.pTotal)} cy={mapQ(res.current.q)} r="3.4" fill="var(--diagram-muted)" />
                  <circle
                    cx={mapP(res.current.pPrime)}
                    cy={mapQ(res.current.q)}
                    r="4.5"
                    fill={res.isAtCriticalState ? 'var(--diagram-red)' : 'var(--diagram-teal)'}
                    stroke="var(--diagram-halo)"
                    strokeWidth="1.2"
                  />

                  <text x={pqOx + pqW} y="24" textAnchor="end" className="text-[10px] font-mono-num fill-[var(--diagram-amber)] font-bold">
                    {`u = p − p′ = ${round2(res.current.uTotal)} kPa`}
                  </text>
                </svg>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-1 border-t border-[var(--border-subtle)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 bg-[var(--diagram-teal)]" />
                    ESP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-current opacity-60" />
                    TSP (3:1)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-red)]" />
                    CSL
                  </span>
                  {isDense && (
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block w-3 h-0.5 border-t-2 border-dotted border-[var(--diagram-emerald)]" />
                      PTL
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 border-t-2 border-dashed border-[var(--diagram-amber)]" />
                    <MathText text={t('水平差 $u$', 'Gap $u$')} />
                  </span>
                </div>
              </div>
            </div>

            {/* SVG 2: Δu or ε_v evolution */}
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                <MathText
                  className="min-w-0"
                  text={
                    isUndrained
                      ? t('過剰間隙水圧 $\\Delta u$ の推移', 'Excess Pore Pressure $\\Delta u$ History')
                      : t('体積ひずみ $\\varepsilon_v$ の推移（圧縮正）', 'Volumetric Strain $\\varepsilon_v$ (Comp. +)')
                  }
                />
                <span className="font-mono-num app-text-muted shrink-0 whitespace-nowrap">
                  <MathFormula math={`\\varepsilon_a = ${res.current.axialStrainPct}\\%`} />
                </span>
              </div>
              <div className="p-3 space-y-2">
                <svg
                  viewBox="0 0 320 250"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={
                    isUndrained
                      ? t('軸ひずみに対する過剰間隙水圧 Δu の変化グラフ', 'Graph of excess pore water pressure Δu versus axial strain εa')
                      : t('軸ひずみに対する体積ひずみ εv（圧縮正）の変化グラフ', 'Graph of compression-positive volumetric strain εv versus axial strain εa')
                  }
                >
                  {/* Zero baseline */}
                  <line x1={gOx} y1={yZero} x2={gOx + gW} y2={yZero} stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="4 3" />
                  <text x={gOx - 6} y={yZero + 3} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">0</text>

                  {/* Outer axes */}
                  <line x1={gOx} y1={gOyBot} x2={gOx + gW + 4} y2={gOyBot} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1={gOx} y1={gOyTop - 6} x2={gOx} y2={gOyBot} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />

                  <SvgMathText
                    x={gOx + gW / 2}
                    y={gOyBot + 31}
                    textAnchor="middle"
                    className="text-[10px] fill-current"
                    text="ε_a (%)"
                  />
                  <SvgMathText
                    x={gOx + 4}
                    y={24}
                    className="text-[10px] fill-current"
                    text={isUndrained ? 'Δu (kPa)' : 'ε_v (%)'}
                  />
                  <text x={mapEpsA(7.5)} y={gOyBot + 14} textAnchor="middle" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">7.5</text>
                  <text x={mapEpsA(15)} y={gOyBot + 14} textAnchor="end" className="text-[9.5px] font-mono-num fill-[var(--diagram-muted)]">15</text>
                  <text x={gOx - 6} y={mapY(yMaxRaw) + 8} textAnchor="end" className="text-[9px] font-mono-num fill-[var(--diagram-muted)]">
                    {Math.round(yMaxRaw)}
                  </text>
                  <text x={gOx - 6} y={mapY(yMinRaw) - 2} textAnchor="end" className="text-[9px] font-mono-num fill-[var(--diagram-muted)]">
                    {Math.round(yMinRaw)}
                  </text>

                  {/* Guide curve */}
                  <polyline
                    fill="none"
                    stroke={isUndrained ? 'var(--diagram-blue)' : 'var(--diagram-indigo)'}
                    strokeOpacity="0.25"
                    strokeWidth="1.8"
                    points={responseGuidePts}
                  />
                  {/* Active curve */}
                  <polyline
                    fill="none"
                    stroke={isUndrained ? 'var(--diagram-blue)' : 'var(--diagram-indigo)'}
                    strokeWidth="2.6"
                    points={responseActivePts}
                  />
                  <circle
                    cx={mapEpsA(res.current.axialStrainPct)}
                    cy={mapY(curRespVal)}
                    r="4.5"
                    fill={isUndrained ? 'var(--diagram-blue)' : 'var(--diagram-indigo)'}
                    stroke="var(--diagram-halo)"
                    strokeWidth="1.2"
                  />

                  <SvgMathText
                    x={gOx + gW}
                    y={24}
                    textAnchor="end"
                    className="text-[10px] font-mono-num font-bold fill-current"
                    text={
                      isUndrained
                        ? `Δu = ${curRespVal > 0 ? `+${curRespVal}` : curRespVal} kPa`
                        : `ε_v = ${curRespVal > 0 ? `+${curRespVal}` : curRespVal} %`
                    }
                  />
                </svg>

                <div className="text-[11px] app-text-muted pt-1 border-t border-[var(--border-subtle)]">
                  <MathText
                    text={
                      isUndrained
                        ? t(
                            '正側（$\\Delta u > 0$）＝収縮傾向（有効応力低下）、負側（$\\Delta u < 0$）＝膨張傾向（有効応力回復）',
                            '$\\Delta u > 0$: contractive tendency ($p\'$ falls); $\\Delta u < 0$: dilative tendency ($p\'$ recovers)'
                          )
                        : t(
                            '正側（$\\varepsilon_v > 0$）＝体積収縮（圧縮正）、負側（$\\varepsilon_v < 0$）＝体積膨張（正のダイレイタンシー）',
                            '$\\varepsilon_v > 0$: contraction (compression +); $\\varepsilon_v < 0$: expansion (positive dilation)'
                          )
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第6章：応力経路とダイレイタンシー', 'Ch. 6: Stress Paths & Dilatancy')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
