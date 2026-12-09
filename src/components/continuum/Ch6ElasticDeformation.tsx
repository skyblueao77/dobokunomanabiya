import React, { useMemo, useState } from 'react';
import {
  calculateBoussinesqSurfaceSettlement,
  calculateHookeDeformation,
  calculateStripElasticSettlement,
  round2,
  round4,
  type DeformationMode,
} from '../../utils/continuumPhysics';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { ChapterExercisePanel, type ContinuumExercise } from './ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

interface Ch6Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export const Ch6ElasticDeformation: React.FC<Ch6Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [eMpa, setEMpa] = useState(20);
  const [nu, setNu] = useState(0.25);
  const [mode, setMode] = useState<DeformationMode>('k0-1d');
  const [dSigmaZ, setDSigmaZ] = useState(120);
  const [dSigmaX, setDSigmaX] = useState(40);
  const [dSigmaY, setDSigmaY] = useState(40);
  const [dTauXZ, setDTauXZ] = useState(25);

  // 沈下パネルパラメータ
  const [stripQ, setStripQ] = useState(100);
  const [stripB, setStripB] = useState(4.0);
  const [layerH, setLayerH] = useState(8.0);
  const [pointP, setPointP] = useState(500);

  const def = useMemo(
    () =>
      calculateHookeDeformation({
        eMpa,
        nu,
        mode,
        dSigmaZ,
        dSigmaX,
        dSigmaY,
        dTauXZ,
      }),
    [eMpa, nu, mode, dSigmaZ, dSigmaX, dSigmaY, dTauXZ]
  );

  const settlement = useMemo(
    () => calculateStripElasticSettlement(stripQ, stripB, layerH, eMpa, nu, 6),
    [stripQ, stripB, layerH, eMpa, nu]
  );

  const surfaceProfile = useMemo(() => {
    const pts: { r: number; wMm: number }[] = [];
    for (let i = 1; i <= 24; i++) {
      const r = i * 0.25;
      pts.push({
        r,
        wMm: calculateBoussinesqSurfaceSettlement(pointP, r, eMpa, nu),
      });
    }
    return pts;
  }, [pointP, eMpa, nu]);

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'ch6-q1',
        title: t(
          '問1：一次元圧密（$K_0$ 拘束条件）における水平応力増分 $\\Delta\\sigma_x$',
          'Q1: Horizontal Stress Increment $\\Delta\\sigma_x$ Under 1D Constrained ($K_0$) Loading'
        ),
        category: t('一般化フックの法則・$K_0$', "Generalized Hooke's Law & $K_0$"),
        statement: t(
          'ポアソン比 $\\nu = 0.25$、ヤング率 $E = 20$ MPa の等方弾性地盤が側方変位拘束状態（$\\varepsilon_x = \\varepsilon_y = 0$）にある。鉛直応力増分 $\\Delta\\sigma_z = 120$ kPa が作用したときに生じる水平応力増分 $\\Delta\\sigma_x$ ($= \\Delta\\sigma_y$) を求めよ。',
          'An isotropic elastic soil with Poisson’s ratio $\\nu = 0.25$ and Young’s modulus $E = 20$ MPa is under lateral confinement ($\\varepsilon_x = \\varepsilon_y = 0$). Find the horizontal stress increment $\\Delta\\sigma_x$ ($= \\Delta\\sigma_y$) induced by a vertical stress increment $\\Delta\\sigma_z = 120$ kPa.'
        ),
        kind: 'numeric',
        expectedValue: 40,
        tolerance: 0.5,
        unit: 'kPa',
        inputHint: t(
          '$\\varepsilon_x = 0$ の条件から $K_0 = \\frac{\\nu}{1 - \\nu}$ を導いて計算します。',
          'Derive $K_0 = \\frac{\\nu}{1 - \\nu}$ from $\\varepsilon_x = 0$.'
        ),
        hint: t(
          '$\\varepsilon_x = [\\Delta\\sigma_x - \\nu(\\Delta\\sigma_y + \\Delta\\sigma_z)] / E = 0$ と $\\Delta\\sigma_x = \\Delta\\sigma_y$ より $(1 - \\nu)\\Delta\\sigma_x = \\nu \\Delta\\sigma_z$ となります。',
          'From $\\varepsilon_x = [\\Delta\\sigma_x - \\nu(\\Delta\\sigma_y + \\Delta\\sigma_z)] / E = 0$ and $\\Delta\\sigma_x = \\Delta\\sigma_y$, we get $(1 - \\nu)\\Delta\\sigma_x = \\nu \\Delta\\sigma_z$.'
        ),
        steps: [
          {
            label: t(
              '側方ひずみゼロ ($\\varepsilon_x = \\varepsilon_y = 0$) から弾性静止土圧係数 $K_0$ を求める',
              'Find the elastic $K_0$ from zero lateral strain ($\\varepsilon_x = \\varepsilon_y = 0$)'
            ),
            math: 'K_0 = \\frac{\\Delta\\sigma_x}{\\Delta\\sigma_z} = \\frac{\\nu}{1 - \\nu} = \\frac{0.25}{1 - 0.25} = \\frac{1}{3}',
          },
          {
            label: t(
              '$\\Delta\\sigma_z = 120$ kPa を掛けて $\\Delta\\sigma_x$ を計算する',
              'Multiply by $\\Delta\\sigma_z = 120$ kPa to compute $\\Delta\\sigma_x$'
            ),
            math: '\\Delta\\sigma_x = \\frac{1}{3} \\times 120 = 40\\text{ kPa}',
          },
        ],
        answerSummary: '40 kPa',
        onApplyPreset: () => {
          setEMpa(20);
          setNu(0.25);
          setMode('k0-1d');
          setDSigmaZ(120);
        },
      },
      {
        id: 'ch6-q2',
        title: t(
          '問2：一次元拘束弾性係数（圧密弾性係数）$E_{\\mathrm{oed}}$ の算出',
          'Q2: Computing 1D Constrained (Oedometer) Modulus $E_{\\mathrm{oed}}$'
        ),
        category: t('弾性定数と拘束変形', 'Elastic Constants & Constrained Deformation'),
        statement: t(
          '問1と同じ地盤（$E = 20$ MPa, $\\nu = 0.25$）において、側方ひずみゼロの条件のもとで $\\Delta\\sigma_z = E_{\\mathrm{oed}} \\cdot \\varepsilon_z$ を満たす拘束弾性係数 $E_{\\mathrm{oed}}$ (MPa) を求めよ。',
          'For the same soil ($E = 20$ MPa, $\\nu = 0.25$) under zero lateral strain, find the constrained modulus $E_{\\mathrm{oed}}$ (MPa) satisfying $\\Delta\\sigma_z = E_{\\mathrm{oed}} \\cdot \\varepsilon_z$.'
        ),
        kind: 'numeric',
        expectedValue: 24,
        tolerance: 0.5,
        unit: 'MPa',
        inputHint: t(
          '$E_{\\mathrm{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)}$ に数値を代入します。',
          'Substitute into $E_{\\mathrm{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)}$.'
        ),
        hint: t(
          '$E_{\\mathrm{oed}}$ は側方が拘束されているため、一軸状態のヤング率 $E=20$ MPa より大きくなります。',
          'Because lateral expansion is prevented, $E_{\\mathrm{oed}}$ is stiffer than uniaxial $E = 20$ MPa.'
        ),
        steps: [
          {
            label: t(
              '一次元拘束弾性係数 $E_{\\mathrm{oed}}$ の公式に $E = 20$ MPa, $\\nu = 0.25$ を代入する',
              'Substitute $E = 20$ MPa and $\\nu = 0.25$ into the $E_{\\mathrm{oed}}$ formula'
            ),
            math: 'E_{\\text{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)} = \\frac{20 \\times (1 - 0.25)}{(1 + 0.25)(1 - 0.5)}',
          },
          {
            label: t('分子・分母を計算する', 'Evaluate numerator and denominator'),
            math: 'E_{\\text{oed}} = \\frac{20 \\times 0.75}{1.25 \\times 0.5} = \\frac{15}{0.625} = 24\\text{ MPa}',
          },
        ],
        answerSummary: '24 MPa',
        onApplyPreset: () => {
          setEMpa(20);
          setNu(0.25);
          setMode('k0-1d');
          setDSigmaZ(120);
        },
      },
    ],
    [t]
  );

  // 変形要素SVG (圧縮正なので ε>0 で縮む。視覚的に見やすい倍率を適用)
  const boxSize = 100;
  const cx = 140;
  const cy = 115;
  const visScale = 12000; // 1000 με = 12 px
  const clampPx = (v: number) => Math.max(-34, Math.min(34, v));
  const dxPx = clampPx(-def.epsX * visScale); // 圧縮で幅減少
  const dzPx = clampPx(-def.epsZ * visScale); // 圧縮で高さ減少
  const shearPx = clampPx(def.gammaXZ * visScale * 0.7);

  const halfW = (boxSize + dxPx) / 2;
  const halfH = (boxSize + dzPx) / 2;
  // 平行四辺形の4隅 (上辺が shearPx だけ右へずれる)
  const polyPts = [
    `${cx - halfW + shearPx / 2},${cy - halfH}`,
    `${cx + halfW + shearPx / 2},${cy - halfH}`,
    `${cx + halfW - shearPx / 2},${cy + halfH}`,
    `${cx - halfW - shearPx / 2},${cy + halfH}`,
  ].join(' ');

  return (
    <div className="space-y-6">
      {/* 1. 理解 */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：ひずみ・適合条件・一般化フックの法則と地盤沈下',
              "1. Understand: Strain, Compatibility, Generalized Hooke's Law & Settlement"
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第6章：弾性地盤内の応力と変形', 'Ch. 6: Elastic Ground Stress & Deformation')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 微小ひずみと適合条件（つり合いとの対比）', '1. Small Strain & Compatibility (vs. Equilibrium)')}
            </h3>
            <p className="text-xs app-text-muted">
              {t(
                '応力に「力のつり合い条件」が要請されるように、ひずみ（6成分）には 3つの変位 ',
                'Just as stresses satisfy equilibrium, the 6 strain components require a '
              )}
              <MathFormula math="(u,v,w)" />
              {t(' から矛盾なく隙間や重なりなく連続変形できるための', ' field without gaps or overlaps—this is ')}
              <strong>{t('適合条件', 'compatibility')}</strong>
              {t('が要請されます。', '.')}
            </p>
            <MathFormula
              wrap
              math={`\\frac{\\partial^2\\varepsilon_x}{\\partial z^2}+\\frac{\\partial^2\\varepsilon_z}{\\partial x^2}=\\frac{\\partial^2\\gamma_{xz}}{\\partial x\\partial z}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 一般化フックの法則と体積・せん断分離', "2. Generalized Hooke's Law & Volumetric/Shear Split")}
            </h3>
            <p className="text-xs app-text-muted">
              {t('等方弾性体は 2つの定数 ', 'An isotropic elastic body is governed by 2 constants ')}
              <MathFormula math="(E,\nu)" />
              {t(' または ', ' or ')}
              <MathFormula math="(K,G)" />
              {t(' で完全に記述され、体積ひずみ ', ': volumetric strain ')}
              <MathFormula math="\varepsilon_v" />
              {t(' は平均応力 ', ' responds only to mean stress ')}
              <MathFormula math="\Delta p" />
              {t(' のみ、せん断変形は ', ', while shear responds only to ')}
              <MathFormula math="\Delta q" />
              {t(' のみに比例します。', '.')}
            </p>
            <MathFormula
              wrap
              math={`\\varepsilon_v = \\frac{\\Delta p}{K},\\quad K=\\frac{E}{3(1-2\\nu)},\\quad G=\\frac{E}{2(1+\\nu)}`}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ 境界拘束と弾性地盤の表面沈下', '3. Lateral Confinement & Elastic Surface Settlement')}
            </h3>
            <p className="text-xs app-text-muted">
              {t('実際の地盤は側方を周囲の土に拘束されるため（', 'Surrounding soil restrains lateral motion (')}
              <MathFormula math="K_0" />
              {t(' 状態）、見かけの剛性が ', ' state), stiffening the modulus to ')}
              <MathFormula math="E_{\text{oed}}" />
              {t(' へ高まります。また集中荷重下の表面沈下は ', '. Point-load surface settlement follows ')}
              <MathFormula math="w(r)=\frac{P(1-\nu^2)}{\pi E r}" />
              {t(' に従います。', '.')}
            </p>
            <MathFormula
              wrap
              math={`K_0=\\frac{\\nu}{1-\\nu},\\quad E_{\\text{oed}}=\\frac{E(1-\\nu)}{(1+\\nu)(1-2\\nu)}`}
            />
          </div>
        </div>

        {/* 適合条件の直感SVG比較 */}
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 pt-1">
          <div className="app-surface-subtle rounded-lg p-3 flex items-center gap-3 min-w-0">
            <svg viewBox="0 0 110 70" className="w-24 shrink-0 h-auto" aria-hidden="true">
              <polygon points="10,12 50,16 48,54 12,52" fill="var(--diagram-teal-fill)" stroke="var(--diagram-emerald)" strokeWidth="1.6" />
              <polygon points="50,16 95,12 93,52 48,54" fill="var(--diagram-teal-fill)" stroke="var(--diagram-emerald)" strokeWidth="1.6" />
            </svg>
            <div className="text-xs">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">
                {t('適合条件を満たす変形場', 'Compatible Deformation Field')}
              </div>
              <p className="app-text-muted">
                {t(
                  '隣接要素の境界がぴったり一致し、地中内に空隙や重なりが生じません。',
                  'Adjacent element boundaries match seamlessly with no voids or overlaps in the ground.'
                )}
              </p>
            </div>
          </div>

          <div className="app-surface-subtle rounded-lg p-3 flex items-center gap-3 min-w-0">
            <svg viewBox="0 0 110 70" className="w-24 shrink-0 h-auto" aria-hidden="true">
              <polygon points="10,12 45,14 42,52 12,50" fill="var(--diagram-red-fill)" stroke="var(--diagram-red)" strokeWidth="1.6" />
              <polygon points="56,16 96,12 94,54 48,46" fill="var(--diagram-red-fill)" stroke="var(--diagram-red)" strokeWidth="1.6" />
            </svg>
            <div className="text-xs">
              <div className="font-bold text-red-700 dark:text-red-300">
                {t('非適合な勝手なひずみ分布', 'Incompatible Strain Distribution')}
              </div>
              <p className="app-text-muted">
                {t(
                  '各要素のひずみを自由に与えると要素同士が離れたり重なったりして連続体が破綻します。',
                  'Arbitrary element strains cause gaps or overlaps, breaking continuum continuity.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 想像 */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t(
              '2. 想像：構成則・境界拘束・弾性沈下シミュレーター',
              '2. Imagine: Constitutive Law, Confinement & Elastic Settlement Simulator'
            )}
          </h2>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold">
              {t('境界拘束モード', 'Boundary Confinement Mode')}
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(
                [
                  { id: 'general-3d', label: t('一般3次元', 'General 3D') },
                  { id: 'plane-strain', label: t('平面ひずみ ($\\varepsilon_y=0$)', 'Plane Strain ($\\varepsilon_y=0$)') },
                  { id: 'k0-1d', label: t('$K_0$ 一次元 ($\\varepsilon_x=\\varepsilon_y=0$)', '$K_0$ 1D ($\\varepsilon_x=\\varepsilon_y=0$)') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    mode === m.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface-subtle border-[var(--border-control)]'
                  }`}
                >
                  <MathText text={m.label} />
                </button>
              ))}
            </div>
          </div>

          <SliderInput label={t('ヤング率', "Young's modulus")} symbol="E" symbolTex="E" unit="MPa" value={eMpa} min={2} max={100} step={1} onChange={setEMpa} />
          <SliderInput label={t('ポアソン比', "Poisson's ratio")} symbol="ν" symbolTex="\nu" unit="" value={nu} min={0} max={0.49} step={0.01} onChange={setNu} />
          <SliderInput label={t('鉛直応力増分', 'Vertical stress increment')} symbol="Δσz" symbolTex="\Delta\sigma_z" unit="kPa" value={dSigmaZ} min={-100} max={300} step={10} onChange={setDSigmaZ} />

          {mode !== 'k0-1d' && (
            <>
              <SliderInput label={t('水平応力増分 x', 'Horizontal stress inc. x')} symbol="Δσx" symbolTex="\Delta\sigma_x" unit="kPa" value={dSigmaX} min={-100} max={250} step={10} onChange={setDSigmaX} />
              {mode === 'general-3d' && (
                <SliderInput label={t('奥行き応力増分 y', 'Out-of-plane stress inc. y')} symbol="Δσy" symbolTex="\Delta\sigma_y" unit="kPa" value={dSigmaY} min={-100} max={250} step={10} onChange={setDSigmaY} />
              )}
              <SliderInput label={t('せん断応力増分', 'Shear stress increment')} symbol="Δτxz" symbolTex="\Delta\tau_{xz}" unit="kPa" value={dTauXZ} min={-100} max={100} step={5} onChange={setDTauXZ} />
            </>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {t('地表面載荷による即時沈下パラメータ', 'Immediate Settlement Parameters (Surface Load)')}
            </div>
            <SliderInput label={t('帯荷重強度', 'Strip load intensity')} symbol="q" symbolTex="q" unit="kPa" value={stripQ} min={20} max={250} step={10} onChange={setStripQ} />
            <SliderInput label={t('基礎幅', 'Footing width')} symbol="B" symbolTex="B" unit="m" value={stripB} min={1} max={8} step={0.5} onChange={setStripB} />
            <SliderInput label={t('圧縮対象層厚', 'Compressible layer thickness')} symbol="H" symbolTex="H" unit="m" value={layerH} min={2} max={16} step={1} onChange={setLayerH} />
            <SliderInput label={t('点荷重 (Boussinesq変位用)', 'Point load (Boussinesq disp.)')} symbol="P" symbolTex="P" unit="kN" value={pointP} min={100} max={2000} step={50} onChange={setPointP} />
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-4">
          {/* 弾性定数ライブ変換 & 変形要素SVG */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 app-surface rounded-xl overflow-hidden shadow-sm flex flex-col">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-2 text-xs font-semibold">
                {t('微小要素の変形イメージ（拡大表示）', 'Element Deformation Preview (Magnified)')}
              </div>
              <div className="p-3 flex-1 flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 280 230"
                  className="w-full max-w-[260px] h-auto select-none"
                  role="img"
                  aria-label={t(
                    '変形前後の微小土要素の体積変化とせん断ひずみ図',
                    'Volumetric change and shear distortion of an infinitesimal soil element'
                  )}
                >
                  {/* 元の正方形 (破線) */}
                  <rect
                    x={cx - boxSize / 2}
                    y={cy - boxSize / 2}
                    width={boxSize}
                    height={boxSize}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  {/* 変形後 (平行四辺形) */}
                  <polygon
                    points={polyPts}
                    fill="var(--diagram-blue-fill)"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.4"
                  />
                  <SvgMathText
                    x="140"
                    y="205"
                    textAnchor="middle"
                    className="text-xs font-mono-num fill-current"
                    text={`ε_z=${round4(def.epsZ * 100)}% / ε_x=${round4(def.epsX * 100)}%`}
                  />
                  <SvgMathText
                    x="140"
                    y="220"
                    textAnchor="middle"
                    className="text-xs font-mono-num fill-[var(--diagram-teal)] font-bold"
                    text={t(
                      `体積ひずみ ε_v=${round4(def.epsVol * 100)}%・γ_{xz}=${round4(def.gammaXZ * 100)}%`,
                      `Vol. ε_v=${round4(def.epsVol * 100)}% · γ_{xz}=${round4(def.gammaXZ * 100)}%`
                    )}
                  />
                </svg>
              </div>
            </div>

            <div className="md:col-span-7 app-surface rounded-xl p-4 shadow-sm space-y-3">
              <h3 className="text-xs font-bold border-b border-[var(--border-subtle)] pb-1.5">
                {t('弾性定数変換 & 体積／せん断ひずみの分離結果', 'Elastic Constants & Volumetric/Shear Decomposition')}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                <div className="app-surface-subtle rounded p-2">
                  <span className="app-text-muted font-sans">
                    <MathText text={t('せん断弾性係数 $G$:', 'Shear modulus $G$:')} />
                  </span><br />
                  <strong>{round2(def.constants.gKpa / 1000)} MPa</strong>
                </div>
                <div className="app-surface-subtle rounded p-2">
                  <span className="app-text-muted font-sans">
                    <MathText text={t('体積弾性係数 $K$:', 'Bulk modulus $K$:')} />
                  </span><br />
                  <strong>{round2(def.constants.kKpa / 1000)} MPa</strong>
                </div>
                <div className="app-surface-subtle rounded p-2">
                  <span className="app-text-muted font-sans">
                    <MathText text={t('拘束弾性係数 $E_{\\mathrm{oed}}$:', 'Constrained mod. $E_{\\mathrm{oed}}$:')} />
                  </span><br />
                  <strong>{round2(def.constants.eOedKpa / 1000)} MPa</strong>
                </div>
                <div className="app-surface-subtle rounded p-2">
                  <span className="app-text-muted font-sans">
                    <MathText text={t('弾性 $K_0 = \\frac{\\nu}{1-\\nu}$:', 'Elastic $K_0 = \\frac{\\nu}{1-\\nu}$:')} />
                  </span><br />
                  <strong>{round4(def.constants.k0Elastic)}</strong>
                </div>
              </div>

              <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1">
                <div className="font-semibold">
                  {t('有効応力増分と体積・せん断応答', 'Effective Stress Increments & Vol./Shear Response')}
                </div>
                <div className="font-mono-num">
                  <MathText
                    text={`$\\Delta\\sigma_x = ${round2(def.effectiveStresses.dSigmaX)}$ kPa, $\\Delta\\sigma_y = ${round2(def.effectiveStresses.dSigmaY)}$ kPa, $\\Delta\\sigma_z = ${round2(def.effectiveStresses.dSigmaZ)}$ kPa`}
                  />
                </div>
                <div className="font-mono-num text-blue-700 dark:text-blue-300">
                  <MathText
                    text={t(
                      `体積応答: $\\Delta p = ${round2(def.deltaP)}$ kPa → $\\varepsilon_v = \\Delta p/K = ${round2(def.epsVol * 1e6)}\\ \\mu\\varepsilon$`,
                      `Volumetric: $\\Delta p = ${round2(def.deltaP)}$ kPa → $\\varepsilon_v = \\Delta p/K = ${round2(def.epsVol * 1e6)}\\ \\mu\\varepsilon$`
                    )}
                  />
                </div>
                <div className="font-mono-num text-teal-700 dark:text-teal-300">
                  <MathText
                    text={t(
                      `せん断応答: $\\Delta q = ${round2(def.deltaQ)}$ kPa → $\\varepsilon_s = ${round2(def.epsShear * 1e6)}\\ \\mu\\varepsilon$`,
                      `Shear: $\\Delta q = ${round2(def.deltaQ)}$ kPa → $\\varepsilon_s = ${round2(def.epsShear * 1e6)}\\ \\mu\\varepsilon$`
                    )}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Boussinesq表面沈下曲線 & 層別弾性沈下 */}
          <div className="@container app-surface rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                {t('地表面載荷による弾性変位・即時沈下', 'Elastic Displacement & Immediate Settlement under Surface Loading')}
              </h3>
              <span className="text-xs font-mono-num font-bold text-blue-700 dark:text-blue-300">
                <MathText
                  text={t(
                    `帯荷重下の層別合計沈下 $S_e = ${settlement.totalSettlementMm}$ mm`,
                    `Total layered strip settlement $S_e = ${settlement.totalSettlementMm}$ mm`
                  )}
                />
              </span>
            </div>

            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 items-center">
              <div className="min-w-0">
                <div className="text-xs font-semibold app-text-muted mb-1">
                  <MathText
                    text={t(
                      `Boussinesq 点荷重 $P=${pointP}$ kN の表面沈下プロファイル $w(r)$`,
                      `Surface settlement profile $w(r)$ for point load $P=${pointP}$ kN`
                    )}
                  />
                </div>
                <svg
                  viewBox="0 0 260 150"
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label={t(
                    'Boussinesq 集中荷重による地表面沈下曲線',
                    'Surface settlement curve under a Boussinesq point load'
                  )}
                >
                  <line x1="30" y1="24" x2="245" y2="24" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" />
                  <line x1="30" y1="24" x2="30" y2="135" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" />
                  <text x="245" y="16" textAnchor="end" className="text-xs fill-current">
                    {t('距離 r (0〜6m)', 'Dist. r (0-6 m)')}
                  </text>
                  <text x="34" y="136" className="text-xs fill-current">
                    {t('沈下 w (mm)', 'Settlement w (mm)')}
                  </text>
                  <polyline
                    fill="none"
                    stroke="var(--diagram-blue)"
                    strokeWidth="2.4"
                    points={surfaceProfile
                      .map((pt) => {
                        const maxW = Math.max(5, surfaceProfile[0].wMm);
                        const xPx = 30 + (pt.r / 6) * 210;
                        const yPx = 24 + Math.min(102, (pt.wMm / maxW) * 98);
                        return `${xPx.toFixed(1)},${yPx.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>

              <div className="space-y-1.5 text-xs min-w-0">
                <div className="font-semibold app-text-muted">
                  <MathText
                    text={t(
                      `帯荷重 ($q=${stripQ}$ kPa, $B=${stripB}$ m, 層厚 $H=${layerH}$ m) 6層積算内訳`,
                      `6-Layer Summation ($q=${stripQ}$ kPa, $B=${stripB}$ m, $H=${layerH}$ m)`
                    )}
                  />
                </div>
                <div className="space-y-1">
                  {settlement.layerBreakdown.map((row, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 font-mono-num app-surface-subtle rounded px-2.5 py-1">
                      <span><MathText text={`$z=${row.depthMid}$ m`} /></span>
                      <span><MathText text={`$\\Delta\\sigma_z=${row.deltaSigmaZ}$ kPa`} /></span>
                      <span className="font-bold text-blue-700 dark:text-blue-300">
                        <MathText text={`$\\Delta H=${row.deltaHmm}$ mm`} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習 */}
      <ChapterExercisePanel
        chapterTitle={t('第6章：弾性地盤内の応力と変形', 'Ch. 6: Elastic Ground Stress & Deformation')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
