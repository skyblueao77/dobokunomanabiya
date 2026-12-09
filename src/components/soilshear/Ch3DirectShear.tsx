import React, { useMemo, useState } from 'react';
import {
  calculateDirectShearResponse,
  round2,
  type DirectShearBoundary,
  type SoilDensityState,
} from '../../utils/soilShearPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

interface Ch3Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch3DirectShear: React.FC<Ch3Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const [boundary, setBoundary] = useState<DirectShearBoundary>('constant-pressure');
  const [density, setDensity] = useState<SoilDensityState>('dense');
  const [sigma0Kpa, setSigma0Kpa] = useState(100);
  const [phiCvDeg, setPhiCvDeg] = useState(32);
  const [cKpa, setCKpa] = useState(0);
  const [deltaMm, setDeltaMm] = useState(2.2);
  const [showAreaCorrected, setShowAreaCorrected] = useState(false);

  const res = useMemo(
    () =>
      calculateDirectShearResponse({
        boundary,
        density,
        sigma0Kpa,
        phiCvDeg,
        cKpa,
        deltaMm,
      }),
    [boundary, density, sigma0Kpa, phiCvDeg, cKpa, deltaMm]
  );

  // Also compute opposite density curve for direct visual comparison
  const comparisonCurve = useMemo(
    () =>
      calculateDirectShearResponse({
        boundary,
        density: density === 'dense' ? 'loose' : 'dense',
        sigma0Kpa,
        phiCvDeg,
        cKpa,
        deltaMm,
      }).curve,
    [boundary, density, sigma0Kpa, phiCvDeg, cKpa, deltaMm]
  );

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'shear-ch3-q1',
        title: t(
          '問1：一面せん断における定圧条件 vs 等体積条件の応答予測',
          'Q1: Constant-Pressure vs. Constant-Volume Direct Shear Response'
        ),
        category: t('一面せん断の境界条件', 'Direct Shear Boundary Conditions'),
        statement: t(
          '密な砂（正のダイレイタンシー傾向）を「定圧条件（$\\sigma = \\text{const.}$）」および「等体積条件（$e = \\text{const.}$）」でそれぞれ一面せん断したとき、大きなせん断変位領域における体積変化 $\\Delta V$ と垂直応力変化 $\\Delta\\sigma$ の組み合わせとして最も適切なものはどれか。',
          'When dense sand (positive dilatancy) is tested in direct shear under constant pressure ($\\sigma = \\text{const.}$) vs. constant volume ($e = \\text{const.}$), which pair of large-displacement responses ($\\Delta V$, $\\Delta\\sigma$) occurs?'
        ),
        kind: 'choice',
        choices: [
          {
            id: 'a',
            label: t(
              '定圧条件では膨張（$\\Delta V > 0$）し、等体積条件では膨張が拘束されて垂直応力が増加（$\\Delta\\sigma > 0$）する',
              'Under constant pressure it dilates ($\\Delta V > 0$); under constant volume dilation is suppressed, increasing normal stress ($\\Delta\\sigma > 0$)'
            ),
          },
          {
            id: 'b',
            label: t(
              '定圧条件では収縮（$\\Delta V < 0$）し、等体積条件では垂直応力が減少（$\\Delta\\sigma < 0$）する',
              'Under constant pressure it contracts ($\\Delta V < 0$); under constant volume normal stress decreases ($\\Delta\\sigma < 0$)'
            ),
          },
          {
            id: 'c',
            label: t(
              '定圧条件では膨張（$\\Delta V > 0$）し、等体積条件では垂直応力が減少（$\\Delta\\sigma < 0$）する',
              'Under constant pressure it dilates ($\\Delta V > 0$); under constant volume normal stress decreases ($\\Delta\\sigma < 0$)'
            ),
          },
          {
            id: 'd',
            label: t(
              'どちらの条件でも体積・垂直応力ともに一切変化しない',
              'Neither volume nor normal stress changes under either boundary condition'
            ),
          },
        ],
        correctChoiceId: 'a',
        hint: t(
          '密な砂はせん断されると膨張したい（正のダイレイタンシー）性質を持ちます。等体積条件で高さを固定すると、膨張しようとする力を抑え込むために垂直荷重が増加します。',
          'Dense sand tends to dilate upon shearing. Locking specimen height in constant-volume mode forces the vertical load cell reaction to rise to hold the volume fixed.'
        ),
        steps: [
          {
            label: t('定圧条件（$\\sigma =$ 一定）での応答', 'Constant-pressure ($\\sigma =$ const.) response'),
            math: t(
              '\\text{密な砂の正のダイレイタンシー} \\implies \\text{上箱/載荷板が押し上げられ体積膨張 } (\\Delta V > 0)',
              '\\text{Positive dilatancy of dense sand} \\implies \\text{Upper plate lifted, dilation } (\\Delta V > 0)'
            ),
          },
          {
            label: t('等体積条件（$e =$ 一定, $\\Delta H = 0$）での応答', 'Constant-volume ($e =$ const., $\\Delta H = 0$) response'),
            math: t(
              '\\text{体積膨張を拘束} \\implies \\text{垂直荷重計の反力が増大 } (\\Delta \\sigma > 0)',
              '\\text{Dilation suppressed} \\implies \\text{Normal load reaction increases } (\\Delta \\sigma > 0)'
            ),
          },
        ],
        answerSummary: t(
          '定圧条件では体積膨張（$\\Delta V > 0$）、等体積条件では垂直応力増加（$\\Delta\\sigma > 0$）',
          'Constant pressure: dilation ($\\Delta V > 0$); Constant volume: normal stress rises ($\\Delta\\sigma > 0$)'
        ),
        onApplyPreset: () => {
          setBoundary('constant-volume');
          setDensity('dense');
          setCKpa(0);
          setDeltaMm(4.0);
        },
      },
      {
        id: 'shear-ch3-q2',
        title: t(
          '問2：クーロンの破壊規準によるせん断強度 $\\tau_f$ の算定',
          'Q2: Computing Shear Strength $\\tau_f$ via Coulomb Failure Criterion'
        ),
        category: t('クーロンの破壊規準', 'Coulomb Failure Criterion'),
        statement: t(
          '一面せん断試験（定圧条件）より、粘着力 $c = 10$ kPa、内部摩擦角 $\\phi = 30^\\circ$ が得られた。垂直応力 $\\sigma = 100$ kPa のときのせん断強度 $\\tau_f$ (kPa) を小数第1位まで求めよ（$\\tan 30^\\circ \\approx 0.5774$）。',
          'A constant-pressure direct shear test yields cohesion $c = 10$ kPa and friction angle $\\phi = 30^\\circ$. Find the shear strength $\\tau_f$ (kPa, to one decimal place) at normal stress $\\sigma = 100$ kPa ($\\tan 30^\\circ \\approx 0.5774$).'
        ),
        kind: 'numeric',
        expectedValue: 67.7,
        tolerance: 0.6,
        unit: 'kPa',
        inputHint: t(
          'クーロンの破壊規準 $\\tau_f = c + \\sigma \\tan\\phi$ に数値を代入します。',
          'Substitute into the Coulomb criterion $\\tau_f = c + \\sigma \\tan\\phi$.'
        ),
        hint: t(
          '$\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74$ となります。',
          '$\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74$.'
        ),
        steps: [
          {
            label: t('クーロンの破壊規準を確認する', 'Recall the Coulomb failure criterion'),
            math: '\\tau_f = c + \\sigma \\tan\\phi',
          },
          {
            label: t('$c = 10$ kPa, $\\sigma = 100$ kPa, $\\phi = 30^\\circ$ を代入する', 'Substitute $c = 10$ kPa, $\\sigma = 100$ kPa, and $\\phi = 30^\\circ$'),
            math: '\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74 = 67.7\\text{ kPa}',
          },
        ],
        answerSummary: '67.7 kPa',
        onApplyPreset: () => {
          setBoundary('constant-pressure');
          setDensity('loose');
          setSigma0Kpa(100);
          setPhiCvDeg(30);
          setCKpa(10);
          setDeltaMm(8.0);
        },
      },
    ],
    [t]
  );

  // Chart scaling for τ - δ curve
  const maxTau = Math.max(
    100,
    ...res.curve.map((p) => (showAreaCorrected ? p.tauCorrectedKpa : p.tauNomKpa)),
    ...comparisonCurve.map((p) => p.tauNomKpa)
  ) * 1.12;
  const mapX = (d: number) => 38 + (d / 8) * 204;
  const mapTauY = (t: number) => 148 - (t / maxTau) * 122;

  // Secondary chart scaling: ΔH (mm) for constant-pressure, σ (kPa) for constant-volume
  const mapSecY = (pt: { deltaHMm: number; sigmaKpa: number }) => {
    if (boundary === 'constant-pressure') {
      // -0.9 mm ~ +0.9 mm mapped to 148 ~ 26 (0 at 87)
      return 87 - (pt.deltaHMm / 0.9) * 58;
    }
    const maxSig = sigma0Kpa * 1.65;
    return 148 - (pt.sigmaKpa / maxSig) * 120;
  };

  // Shear box animation geometry
  const shiftPx = (deltaMm / 8) * 32;
  const vertPx = boundary === 'constant-pressure' ? -res.current.deltaHMm * 16 : 0; // negative y is upward expansion

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：一面せん断（直接せん断）の試験機構・応答曲線・構造的課題',
              '1. Understand: Direct Shear Box Apparatus, Curves & Structural Limitations'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：一面せん断（直接せん断）', 'Ch. 3: Direct Shear Test')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('① 試験機構と2つの境界条件', '1. Apparatus & Two Boundary Conditions')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  A circular specimen (diameter <strong>6 cm</strong>, height <strong>2 cm</strong>)
                  sits in split upper/lower shear boxes. Normal stress{' '}
                  <MathFormula math="\sigma = N/A" /> is applied while measuring horizontal force{' '}
                  <MathFormula math="T" /> (<MathFormula math="\tau = T/A" />) and displacement{' '}
                  <MathFormula math="\delta" />.
                </>
              ) : (
                <>
                  直径 <strong>6 cm</strong>・高さ <strong>2 cm</strong>{' '}
                  の円盤供試体を上下2段（固定箱・移動箱）のせん断箱に入れ、垂直応力{' '}
                  <MathFormula math="\sigma = N/A" /> を与えて水平力 <MathFormula math="T" />（
                  <MathFormula math="\tau = T/A" />）と変位 <MathFormula math="\delta" />{' '}
                  を計測します。
                </>
              )}
            </p>
            <ul className="text-xs app-text-muted list-disc pl-4 space-y-1">
              <li>
                <strong>
                  {t('定圧条件（', 'Constant Pressure (')}
                  <MathFormula math="\sigma = \text{const.}" />
                  {t('）', ')')}
                </strong>
                {t(
                  '：鉛直変位が自由で',
                  ': free vertical displacement reveals '
                )}
                <strong>{t('ダイレイタンシー', 'dilatancy')}</strong>
                {t('を直接観察可能。', ' directly.')}
              </li>
              <li>
                <strong>
                  {t('等体積条件（', 'Constant Volume (')}
                  <MathFormula math="e = \text{const.}" />
                  {t('）', ')')}
                </strong>
                {t(
                  '：供試体高さを固定するため、体積変化の代わりに',
                  ': specimen height is locked, so '
                )}
                <strong>{t('垂直応力 ', 'normal stress ')}<MathFormula math="\sigma" /></strong>
                {t(' が増減。', ' fluctuates instead.')}
              </li>
            </ul>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('② 密度別応答とクーロン破壊規準', '2. Density Response & Coulomb Failure')}
            </h3>
            <p className="text-xs app-text-muted">
              <strong>{t('密な土', 'Dense soil')}</strong>
              {t(
                'はピーク強度後に軟化して残留強度へ収束し（正のダイレイタンシー）、',
                ' reaches a peak strength before softening toward residual strength (positive dilatancy), whereas '
              )}
              <strong>{t('緩い土', 'loose soil')}</strong>
              {t(
                'は単調増加・単調収縮して同じ限界状態へ漸近します。破壊線は次式で表されます。',
                ' hardens and contracts monotonically toward the same critical state:'
              )}
            </p>
            <MathFormula wrap math={`\\tau_f = c + \\sigma \\tan\\phi`} />
            <p className="text-xs app-text-muted">
              {t('残留状態では ', 'At critical state ')}
              <MathFormula math="c \approx 0" />
              {t(
                ' となる一方、密な土のピーク強度線では見かけの粘着力 ',
                ', while dense peak envelopes can exhibit apparent cohesion '
              )}
              <MathFormula math="c > 0" />
              {t(' が現れることがあります。', '.')}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 border-l-4 border-l-amber-600 dark:border-l-amber-400">
            <h3 className="font-bold text-sm">
              {t('③ 必ず把握すべき3つの構造的課題', '3. Three Key Mechanical Limitations')}
            </h3>
            <ol className="text-xs app-text-muted list-decimal pl-4 space-y-1">
              <li>
                <strong>{t('せん断面積の減少', 'Shrinking Contact Area')}</strong>
                {t('：', ': as ')}
                <MathFormula math="\delta" />
                {t(' の増加に伴い接触断面積 ', ' grows, the effective contact area ')}
                <MathFormula math="A(\delta)" />
                {t(' が減少し、公称値 ', ' shrinks, causing nominal ')}
                <MathFormula math="T/A_0" />
                {t(' と真の応力が乖離する。', ' to diverge from true stress.')}
              </li>
              <li>
                <strong>{t('リング壁面摩擦の影響', 'Box Wall Friction')}</strong>
                {t('：鉛直変位に伴いリング内壁に摩擦力 ', ': friction ')}
                <MathFormula math="F" />
                {t(' が働き、真の垂直応力 ', ' on the ring walls makes true normal stress ')}
                <MathFormula math="(N \pm F)/A" />
                {t(' の評価が難しい。', ' difficult to quantify.')}
              </li>
              <li>
                <strong>{t('変形・体積変化の不均一性', 'Non-Uniform Shear Zone')}</strong>
                {t('：せん断面付近の', ': deformation concentrates in a ')}
                <strong>{t('レンズ状の局所領域', 'lens-shaped shear zone')}</strong>
                {t(
                  'に変形が集中するため、ひずみや間隙比変化を正確に定量化できない。',
                  ', preventing accurate measurement of internal strain and void ratio changes.'
                )}
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 2. 想像 */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('2. 想像：一面せん断インタラクティブ実験室', '2. Imagine: Interactive Direct Shear Lab')}
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">
              {t('境界条件', 'Boundary Condition')}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                aria-pressed={boundary === 'constant-pressure'}
                onClick={() => setBoundary('constant-pressure')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  boundary === 'constant-pressure'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text={t('定圧条件 ($\\sigma = \\text{const.}$)', 'Const. Pressure ($\\sigma = \\text{const.}$)')} />
              </button>
              <button
                type="button"
                aria-pressed={boundary === 'constant-volume'}
                onClick={() => setBoundary('constant-volume')}
                className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${
                  boundary === 'constant-volume'
                    ? 'bg-indigo-700 text-white border-indigo-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                <MathText text={t('等体積条件 ($e = \\text{const.}$)', 'Const. Volume ($e = \\text{const.}$)')} />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">
              {t('供試体の初期密度', 'Initial Specimen Density')}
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
                {t('密な砂 (Dense)', 'Dense Sand')}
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
                {t('緩い砂 (Loose)', 'Loose Sand')}
              </button>
            </div>
          </div>

          <SliderInput
            label={t('初期垂直応力', 'Initial normal stress')}
            symbol="σ₀"
            symbolTex="\\sigma_0"
            unit="kPa"
            value={sigma0Kpa}
            min={50}
            max={300}
            step={25}
            onChange={setSigma0Kpa}
          />
          <SliderInput
            label={t('限界状態摩擦角', 'Critical state friction angle')}
            symbol="φcv"
            symbolTex="\\phi_{cv}"
            unit="°"
            value={phiCvDeg}
            min={24}
            max={38}
            step={1}
            onChange={setPhiCvDeg}
          />
          <SliderInput
            label={t('粘着力', 'Cohesion')}
            symbol="c"
            symbolTex="c"
            unit="kPa"
            value={cKpa}
            min={0}
            max={30}
            step={2}
            onChange={setCKpa}
          />
          <SliderInput
            label={t('せん断変位', 'Shear displacement')}
            symbol="δ"
            symbolTex="\\delta"
            unit="mm"
            value={deltaMm}
            min={0}
            max={8}
            step={0.2}
            onChange={setDeltaMm}
          />

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={showAreaCorrected}
              onChange={(e) => setShowAreaCorrected(e.target.checked)}
              className="rounded"
            />
            <span>
              <MathText
                text={t(
                  '面積減少補正（$\\tau_{\\text{corr}} = T / A(\\delta)$）を破線で重ね表示する',
                  'Overlay area-corrected stress ($\\tau_{\\text{corr}} = T / A(\\delta)$) as dashed curve'
                )}
              />
            </span>
          </label>

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
            <div>
              <MathText
                text={t(
                  `現在せん断応力（公称）: $\\tau_{\\text{nom}} = ${res.current.tauNomKpa}$ kPa`,
                  `Nominal shear stress: $\\tau_{\\text{nom}} = ${res.current.tauNomKpa}$ kPa`
                )}
              />
            </div>
            <div>
              <MathText
                text={t(
                  `有効接触面積比: $A(\\delta)/A_0 = ${res.areaRatioPct}\\%$ → $\\tau_{\\text{corr}} = ${res.current.tauCorrectedKpa}$ kPa`,
                  `Eff. area ratio: $A(\\delta)/A_0 = ${res.areaRatioPct}\\%$ → $\\tau_{\\text{corr}} = ${res.current.tauCorrectedKpa}$ kPa`
                )}
              />
            </div>
            {boundary === 'constant-pressure' ? (
              <div className="font-bold text-blue-700 dark:text-blue-300">
                <MathText
                  text={t(
                    `鉛直変位 $\\Delta H = ${
                      res.current.deltaHMm > 0 ? `+${res.current.deltaHMm}` : res.current.deltaHMm
                    }$ mm（${
                      res.current.deltaHMm > 0
                        ? '膨張・上昇'
                        : res.current.deltaHMm < 0
                          ? '収縮・沈下'
                          : '変化なし'
                    }）`,
                    `Vertical disp. $\\Delta H = ${
                      res.current.deltaHMm > 0 ? `+${res.current.deltaHMm}` : res.current.deltaHMm
                    }$ mm (${
                      res.current.deltaHMm > 0
                        ? 'dilation'
                        : res.current.deltaHMm < 0
                          ? 'contraction'
                          : 'unchanged'
                    })`
                  )}
                />
              </div>
            ) : (
              <div className="font-bold text-indigo-700 dark:text-indigo-300">
                <MathText
                  text={t(
                    `等体積垂直応力 $\\sigma = ${res.current.sigmaKpa}$ kPa（初期 ${sigma0Kpa} kPa から${
                      round2(res.current.sigmaKpa - sigma0Kpa) >= 0 ? '増加' : '減少'
                    }）`,
                    `Const.-vol. normal stress $\\sigma = ${res.current.sigmaKpa}$ kPa (${
                      round2(res.current.sigmaKpa - sigma0Kpa) >= 0 ? 'increased' : 'decreased'
                    } from ${sigma0Kpa} kPa)`
                  )}
                />
              </div>
            )}
          </div>
        </aside>

        <div className="@container lg:col-span-7 space-y-4">
          {/* せん断箱断面ライブ図 */}
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold flex items-center justify-between">
              <span>
                <MathText
                  text={t(
                    '一面せん断箱 断面イメージ（$\\phi 60$ mm × $H 20$ mm・レンズ状局所せん断帯）',
                    'Direct Shear Box Section ($\\phi 60$ mm × $H 20$ mm, Lens-Shaped Shear Zone)'
                  )}
                />
              </span>
              <span className="font-mono-num">
                <MathFormula math={`\\delta = ${deltaMm}\\text{ mm}`} />
              </span>
            </div>
            <div className="p-3 flex justify-center">
              <svg
                viewBox="0 0 380 165"
                className="w-full max-w-[380px] h-auto select-none"
                role="img"
                aria-label={t(
                  '上下せん断箱の相対変位 δ、有効接触断面積の減少、鉛直変位 ΔH、レンズ状せん断帯を示す断面図',
                  'Cross-section of upper/lower direct shear boxes showing horizontal displacement delta, area reduction, vertical change, and localized shear zone'
                )}
              >
                {/* Lower fixed shear box */}
                <rect x="85" y="92" width="170" height="44" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="2" />
                <text x="170" y="118" textAnchor="middle" className="text-[11px] font-semibold fill-current">
                  {t('固定箱（下箱）', 'Fixed Lower Box')}
                </text>

                {/* Upper moving shear box */}
                <rect
                  x={85 + shiftPx}
                  y={46 + vertPx}
                  width="170"
                  height="44"
                  fill="var(--diagram-teal-fill)"
                  stroke="var(--diagram-teal)"
                  strokeWidth="2"
                />
                <text
                  x={170 + shiftPx}
                  y={72 + vertPx}
                  textAnchor="middle"
                  className="text-[11px] font-semibold fill-current"
                >
                  {t('移動箱（上箱）', 'Moving Upper Box')}
                </text>

                {/* Lens-shaped localized shear zone */}
                <ellipse
                  cx={170 + shiftPx / 2}
                  cy="91"
                  rx={Math.max(30, 82 - shiftPx / 2)}
                  ry="8"
                  fill="var(--diagram-amber)"
                  fillOpacity="0.35"
                  stroke="var(--diagram-amber)"
                  strokeWidth="1.3"
                  strokeDasharray="3 2"
                />

                {/* Vertical load N arrow */}
                <line x1={170 + shiftPx} y1="8" x2={170 + shiftPx} y2={42 + vertPx} stroke="var(--diagram-red)" strokeWidth="2.2" />
                <polygon
                  points={`${165 + shiftPx},${36 + vertPx} ${175 + shiftPx},${36 + vertPx} ${170 + shiftPx},${44 + vertPx}`}
                  fill="var(--diagram-red)"
                />
                <text x={182 + shiftPx} y="22" className="text-xs font-mono-num font-bold fill-[var(--diagram-red)]">
                  σ = {res.current.sigmaKpa} kPa
                </text>

                {/* Horizontal shear force T arrow */}
                <line x1={42 + shiftPx} y1={68 + vertPx} x2={82 + shiftPx} y2={68 + vertPx} stroke="var(--diagram-indigo)" strokeWidth="2.2" />
                <polygon
                  points={`${76 + shiftPx},${63 + vertPx} ${76 + shiftPx},${73 + vertPx} ${84 + shiftPx},${68 + vertPx}`}
                  fill="var(--diagram-indigo)"
                />
                <text
                  x={38 + shiftPx}
                  y={72 + vertPx}
                  textAnchor="end"
                  className="text-xs font-mono-num font-bold fill-[var(--diagram-indigo)]"
                >
                  T (τ)
                </text>

                {/* Reduced contact area notice */}
                <SvgMathText
                  x={190}
                  y={155}
                  textAnchor="middle"
                  className="text-[11px] font-mono-num fill-current"
                  text={t(
                    `有効接触面積比 A(δ)/A_0 = ${res.areaRatioPct}%（強制水平せん断面）`,
                    `Eff. Area A(δ)/A_0 = ${res.areaRatioPct}% (forced shear plane)`
                  )}
                />
              </svg>
            </div>
          </div>

          {/* τ-δ 曲線 と ΔH/σ-δ 曲線 */}
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText
                  text={t(
                    'せん断応力－変位曲線 ($\\tau - \\delta$)',
                    'Shear Stress vs. Displacement ($\\tau - \\delta$)'
                  )}
                />
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 170"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    '密な砂と緩い砂の一面せん断応力 τ とせん断変位 δ の関係グラフ',
                    'Direct shear stress tau vs. displacement delta graph comparing dense and loose sand'
                  )}
                >
                  <line x1="38" y1="148" x2="245" y2="148" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <line x1="38" y1="18" x2="38" y2="148" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="245" y="162" textAnchor="end" className="text-[10px] fill-current">
                    {t('変位 δ (0〜8mm)', 'Disp. δ (0-8 mm)')}
                  </text>
                  <text x="42" y="24" className="text-[10px] fill-current">τ (kPa)</text>

                  {/* Comparison (opposite density) curve */}
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.32"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    points={comparisonCurve
                      .map((pt) => `${mapX(pt.deltaMm).toFixed(1)},${mapTauY(pt.tauNomKpa).toFixed(1)}`)
                      .join(' ')}
                  />

                  {/* Active curve */}
                  <polyline
                    fill="none"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.5"
                    points={res.curve
                      .map((pt) => `${mapX(pt.deltaMm).toFixed(1)},${mapTauY(pt.tauNomKpa).toFixed(1)}`)
                      .join(' ')}
                  />

                  {showAreaCorrected && (
                    <polyline
                      fill="none"
                      stroke="var(--diagram-red)"
                      strokeWidth="1.8"
                      strokeDasharray="3 2"
                      points={res.curve
                        .map((pt) => `${mapX(pt.deltaMm).toFixed(1)},${mapTauY(pt.tauCorrectedKpa).toFixed(1)}`)
                        .join(' ')}
                    />
                  )}

                  <circle
                    cx={mapX(res.current.deltaMm)}
                    cy={mapTauY(res.current.tauNomKpa)}
                    r="4.2"
                    fill="var(--diagram-blue)"
                  />
                  <text x="242" y="28" textAnchor="end" className="text-[10px] font-mono-num fill-[var(--diagram-blue)] font-bold">
                    {t(
                      `ピーク ${res.tauPeakKpa} / 残留 ${res.tauResidualKpa} kPa`,
                      `Peak ${res.tauPeakKpa} / Resid. ${res.tauResidualKpa} kPa`
                    )}
                  </text>
                </svg>
              </div>
            </div>

            <div className="app-surface rounded-xl overflow-hidden shadow-sm">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                <MathText
                  text={
                    boundary === 'constant-pressure'
                      ? t(
                          '鉛直変位－せん断変位曲線 ($\\Delta H - \\delta$)',
                          'Vertical vs. Shear Displacement ($\\Delta H - \\delta$)'
                        )
                      : t(
                          '垂直応力－せん断変位曲線 ($\\sigma - \\delta$)',
                          'Normal Stress vs. Displacement ($\\sigma - \\delta$)'
                        )
                  }
                />
              </div>
              <div className="p-3">
                <svg
                  viewBox="0 0 265 170"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    '定圧条件における鉛直変位 ΔH または等体積条件における垂直応力 σ の変化グラフ',
                    'Vertical displacement delta-H under constant pressure or normal stress sigma under constant volume'
                  )}
                >
                  <line
                    x1="38"
                    y1={boundary === 'constant-pressure' ? 87 : 148}
                    x2="245"
                    y2={boundary === 'constant-pressure' ? 87 : 148}
                    stroke="currentColor"
                    strokeOpacity="0.55"
                    strokeWidth="1.3"
                  />
                  <line x1="38" y1="18" x2="38" y2="148" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
                  <text x="245" y="162" textAnchor="end" className="text-[10px] fill-current">
                    {t('変位 δ (0〜8mm)', 'Disp. δ (0-8 mm)')}
                  </text>
                  <text x="42" y="24" className="text-[10px] fill-current">
                    {boundary === 'constant-pressure'
                      ? t('ΔH (+膨張 / −収縮)', 'ΔH (+ dilate / − shrink)')
                      : 'σ (kPa)'}
                  </text>

                  {/* Comparison curve */}
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.32"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    points={comparisonCurve
                      .map((pt) => `${mapX(pt.deltaMm).toFixed(1)},${mapSecY(pt).toFixed(1)}`)
                      .join(' ')}
                  />

                  {/* Active curve */}
                  <polyline
                    fill="none"
                    stroke={boundary === 'constant-pressure' ? 'var(--diagram-emerald)' : 'var(--diagram-indigo)'}
                    strokeWidth="2.5"
                    points={res.curve
                      .map((pt) => `${mapX(pt.deltaMm).toFixed(1)},${mapSecY(pt).toFixed(1)}`)
                      .join(' ')}
                  />

                  <circle
                    cx={mapX(res.current.deltaMm)}
                    cy={mapSecY(res.current)}
                    r="4.2"
                    fill={boundary === 'constant-pressure' ? 'var(--diagram-emerald)' : 'var(--diagram-indigo)'}
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第3章：一面せん断（直接せん断）', 'Ch. 3: Direct Shear Test')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
