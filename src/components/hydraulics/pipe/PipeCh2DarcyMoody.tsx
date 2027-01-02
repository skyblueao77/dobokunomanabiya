import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  buildMoodyCurves,
  calculatePipeFrictionLoss,
  type PipeFrictionInputs,
} from '../../../utils/hydraulicsPipePhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildPipeCh2Exercises,
  buildPipeCh2ParametricTemplates,
} from './pipeCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_PIPE: PipeFrictionInputs = {
  diameter: 0.2,
  length: 100,
  discharge: 0.05,
  kinematicViscosity: 1.0e-6,
  roughnessMm: 0.2,
  upstreamEgl: 20,
};

const PRESETS: { label: string; labelEn: string; inputs: PipeFrictionInputs }[] = [
  { label: '鋼管・水道配水（標準）', labelEn: 'Steel Water Main (Std)', inputs: DEFAULT_PIPE },
  { label: '塩ビ滑面管 (ε=0)', labelEn: 'Smooth Pipe (ε=0)', inputs: { ...DEFAULT_PIPE, roughnessMm: 0, discharge: 0.06 } },
  { label: '老朽鋳鉄管（粗面）', labelEn: 'Aged Rough Pipe', inputs: { ...DEFAULT_PIPE, roughnessMm: 2.0, discharge: 0.04 } },
  { label: '高粘性層流 (Re<2100)', labelEn: 'Laminar Viscous', inputs: { ...DEFAULT_PIPE, discharge: 0.01, kinematicViscosity: 5.0e-5, roughnessMm: 0.1 } },
];

export const PipeCh2DarcyMoody: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<PipeFrictionInputs>(DEFAULT_PIPE);

  const res = useMemo(() => calculatePipeFrictionLoss(inputs), [inputs]);
  const moody = useMemo(() => buildMoodyCurves(), []);

  const applyPreset = useCallback((next: PipeFrictionInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildPipeCh2Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildPipeCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // Moody SVG mapping (log10 Re vs linear f)
  const mW = 420;
  const mH = 260;
  const padL = 48;
  const padR = 18;
  const padT = 22;
  const padB = 40;
  const plotW = mW - padL - padR;
  const plotH = mH - padT - padB;
  const reMin = 600;
  const reMax = 1e8;
  const fMin = 0.008;
  const fMax = 0.1;
  const toMx = (re: number) =>
    padL + ((Math.log10(Math.max(reMin, Math.min(reMax, re))) - Math.log10(reMin)) / (Math.log10(reMax) - Math.log10(reMin))) * plotW;
  const toMy = (f: number) =>
    padT + plotH - ((Math.max(fMin, Math.min(fMax, f)) - fMin) / (fMax - fMin)) * plotH;

  // HGL / EGL longitudinal SVG
  const hW = 420;
  const hH = 220;
  const pipeY = 176;
  const maxHead = Math.max(res.egl1 * 1.12, 8);
  const toHy = (h: number) => pipeY - Math.max(0, Math.min(maxHead, h)) / maxHead * 136;

  const regimeLabel =
    res.regimeCode === 'laminar'
      ? t('層流 (Re ≤ 2100)', 'Laminar (Re ≤ 2100)')
      : res.regimeCode === 'transitional'
        ? t('遷移域 (2100 < Re < 4000)', 'Transitional')
        : t('乱流 (Re ≥ 4000)', 'Turbulent (Re ≥ 4000)');

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('ダルシー・ワイスバッハの式とムーディ線図', 'Darcy–Weisbach Equation & Moody Chart')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '円管の摩擦損失水頭 $h_f$ は管長 $L$・管径 $D$・速度水頭 $V^2/(2g)$（$g = 9.80665\\text{ m/s}^2$）および摩擦損失係数 $f$ で表されます。乱流域ではレイノルズ数 $Re$ と相対粗度 $\\varepsilon/D$ を用いてコールブルック・ホワイト式を反復求解し $f$ を求めます。',
              'Pipe friction head loss $h_f$ depends on length $L$, diameter $D$, velocity head $V^2/(2g)$ ($g = 9.80665\\text{ m/s}^2$), and Darcy friction factor $f$. In turbulent flow, $f$ is evaluated from Reynolds number $Re$ and relative roughness $\\varepsilon/D$ via the implicit Colebrook–White equation.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="h_f = f \frac{L}{D}\frac{V^2}{2g}, \qquad \frac{1}{\sqrt{f}} = -2\log_{10}\!\left(\frac{\varepsilon/D}{3.7} + \frac{2.51}{Re\sqrt{f}}\right)"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('管路・流体条件', 'Pipe & Fluid Parameters')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_PIPE)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputs(p.inputs)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? p.labelEn : p.label}
              </button>
            ))}
          </div>
          <SliderInput
            label={t('管内径', 'Pipe Diameter')}
            symbol="D"
            symbolTex="D"
            unit="m"
            value={inputs.diameter}
            min={0.05}
            max={1.0}
            step={0.05}
            onChange={(v) => setInputs((p) => ({ ...p, diameter: v }))}
          />
          <SliderInput
            label={t('管長', 'Pipe Length')}
            symbol="L"
            symbolTex="L"
            unit="m"
            value={inputs.length}
            min={10}
            max={500}
            step={10}
            onChange={(v) => setInputs((p) => ({ ...p, length: v }))}
          />
          <SliderInput
            label={t('流量', 'Discharge')}
            symbol="Q"
            symbolTex="Q"
            unit="m³/s"
            value={inputs.discharge}
            min={0}
            max={0.5}
            step={0.005}
            onChange={(v) => setInputs((p) => ({ ...p, discharge: v }))}
          />
          <SliderInput
            label={t('絶対粗度', 'Roughness')}
            symbol="ε"
            symbolTex="\varepsilon"
            unit="mm"
            value={inputs.roughnessMm}
            min={0}
            max={5}
            step={0.05}
            onChange={(v) => setInputs((p) => ({ ...p, roughnessMm: v }))}
          />
          <SliderInput
            label={t('動粘性係数', 'Kin. Viscosity')}
            symbol="ν"
            symbolTex="\nu"
            unit="mm²/s"
            value={roundTo(inputs.kinematicViscosity * 1e6, 2)}
            min={0.5}
            max={100}
            step={0.01}
            onChange={(v) => setInputs((p) => ({ ...p, kinematicViscosity: v * 1e-6 }))}
          />
          <div className="flex flex-wrap items-center gap-1 text-[11px]">
            <span className="app-text-muted mr-0.5">{t('水温目安:', 'Water:')}</span>
            {[
              { label: '5℃', nu: 1.52e-6 },
              { label: '10℃', nu: 1.31e-6 },
              { label: '20℃', nu: 1.0e-6 },
            ].map((wt) => (
              <button
                key={wt.label}
                type="button"
                onClick={() => setInputs((p) => ({ ...p, kinematicViscosity: wt.nu }))}
                className="interactive-btn app-surface-subtle rounded px-1.5 py-0.5 cursor-pointer border border-[var(--border-subtle)]"
              >
                {wt.label} ({(wt.nu * 1e6).toFixed(2)})
              </button>
            ))}
          </div>

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-num">
            <div className="flex justify-between">
              <span className="app-text-muted">{t('流況:', 'Regime:')}</span>
              <span className="font-bold">{regimeLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text="$Re$:" /></span>
              <span className="font-bold">{Math.round(res.reynoldsNumber).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text="$\varepsilon/D$:" /></span>
              <span className="font-bold">{res.relativeRoughness.toExponential(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text="$f$ (Colebrook):" /></span>
              <span className="font-bold text-blue-700 dark:text-blue-300">
                {res.frictionFactor !== null ? roundTo(res.frictionFactor, 4) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('損失水頭 $h_f$:', 'Head loss $h_f$:')} /></span>
              <span className="font-bold text-red-700 dark:text-red-300">{roundTo(res.headLoss, 3)} m</span>
            </div>
          </div>

          {inputs.discharge === 0 && (
            <p role="status" className="border-t border-[var(--border-subtle)] pt-2 text-xs text-amber-800 dark:text-amber-300">
              {t(
                '流量 Q = 0（静水状態）のため流速・レイノルズ数が 0 となり、摩擦損失係数 f は定義されません。',
                'With Q = 0 (no flow), Re = 0 and the friction factor f is undefined.'
              )}
            </p>
          )}
          {res.relativeRoughness > 0.05 && (
            <p role="status" className="border-t border-[var(--border-subtle)] pt-2 text-xs text-red-700 dark:text-red-300">
              {t(
                `注意：ε/D = ${res.relativeRoughness.toFixed(3)}（> 0.05）。ムーディ線図の標準適用範囲外です。`,
                `Warning: ε/D = ${res.relativeRoughness.toFixed(3)} (> 0.05) exceeds the standard Moody chart range.`
              )}
            </p>
          )}
          {res.regimeCode === 'transitional' && inputs.discharge > 0 && (
            <p className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t(
                '遷移域 (2100 < Re < 4000) は流れが不安定なため、表示値はコールブルック式の参考値です。',
                'Transitional flow (2100 < Re < 4000) is unstable; displayed f is a Colebrook reference estimate.'
              )}
            </p>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SVG 1: Moody Chart */}
            <section className="app-surface rounded-xl overflow-hidden">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-semibold">
                  {t('ムーディ線図と動作点', 'Moody Diagram & Operating Point')}
                </h2>
                <span className="text-xs font-num app-text-muted">
                  <MathText text={res.frictionFactor !== null ? `$f = ${roundTo(res.frictionFactor, 4)}$` : '—'} />
                </span>
              </div>
              <div className="p-2.5">
                <svg
                  viewBox={`0 0 ${mW} ${mH}`}
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={t(
                    `ムーディ線図。Re=${Math.round(res.reynoldsNumber)}、相対粗度=${res.relativeRoughness.toExponential(2)}、摩擦損失係数f=${res.frictionFactor !== null ? roundTo(res.frictionFactor, 4) : '未定義'}。`,
                    `Moody diagram operating point at Re=${Math.round(res.reynoldsNumber)}, relative roughness ${res.relativeRoughness.toExponential(2)}, friction factor f=${res.frictionFactor !== null ? roundTo(res.frictionFactor, 4) : 'undefined'}.`
                  )}
                >
                  {/* Transition band */}
                  <rect
                    x={toMx(2100)}
                    y={padT}
                    width={toMx(4000) - toMx(2100)}
                    height={plotH}
                    fill="var(--diagram-amber)"
                    fillOpacity="0.12"
                  />
                  {/* Axes */}
                  <line x1={padL} y1={padT} x2={padL} y2={mH - padB} stroke="currentColor" strokeWidth="1.4" />
                  <line x1={padL} y1={mH - padB} x2={mW - padR} y2={mH - padB} stroke="currentColor" strokeWidth="1.4" />
                  {/* Grid ticks */}
                  {[1e3, 1e4, 1e5, 1e6, 1e7, 1e8].map((rv) => (
                    <g key={rv}>
                      <line x1={toMx(rv)} y1={padT} x2={toMx(rv)} y2={mH - padB} stroke="currentColor" strokeOpacity="0.1" />
                      <SvgMathText
                        x={toMx(rv)}
                        y={mH - padB + 14}
                        textAnchor="middle"
                        className="text-[10px] font-num fill-[var(--diagram-muted)]"
                        text={`10^{${Math.round(Math.log10(rv))}}`}
                      />
                    </g>
                  ))}
                  {[0.02, 0.04, 0.06, 0.08, 0.1].map((fv) => (
                    <g key={fv}>
                      <line x1={padL} y1={toMy(fv)} x2={mW - padR} y2={toMy(fv)} stroke="currentColor" strokeOpacity="0.1" />
                      <text x={padL - 5} y={toMy(fv) + 3} textAnchor="end" className="text-[10px] font-num fill-[var(--diagram-muted)]">
                        {fv.toFixed(2)}
                      </text>
                    </g>
                  ))}
                  {/* Laminar line */}
                  <polyline
                    points={moody.laminar.map((p) => `${toMx(p.re).toFixed(1)},${toMy(p.f).toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke="var(--diagram-teal)"
                    strokeWidth="2.2"
                  />
                  {/* Turbulent curves */}
                  {moody.turbulent.map((curve) => (
                    <polyline
                      key={curve.relativeRoughness}
                      points={curve.points.map((p) => `${toMx(p.re).toFixed(1)},${toMy(p.f).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="var(--diagram-blue)"
                      strokeOpacity={curve.relativeRoughness === 0 ? 0.95 : 0.45}
                      strokeWidth={curve.relativeRoughness === 0 ? 2 : 1.3}
                    />
                  ))}
                  {/* Operating point */}
                  {res.frictionFactor !== null && (
                    <circle
                      cx={toMx(res.reynoldsNumber)}
                      cy={toMy(res.frictionFactor)}
                      r="5.5"
                      fill="var(--diagram-red)"
                      stroke="var(--diagram-halo)"
                      strokeWidth="1.5"
                    />
                  )}
                  <text x={padL + plotW / 2} y={mH - 8} textAnchor="middle" className="text-xs font-semibold fill-current">
                    Reynolds Re
                  </text>
                  <text x={13} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 13 ${padT + plotH / 2})`} className="text-xs font-semibold fill-current">
                    f
                  </text>
                </svg>
              </div>
            </section>

            {/* SVG 2: HGL / EGL longitudinal profile */}
            <section className="app-surface rounded-xl overflow-hidden">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-semibold">
                  {t('管路縦断 EGL / HGL', 'Longitudinal EGL & HGL')}
                </h2>
                <span className="text-xs font-num app-text-muted">
                  <MathText text={`$\\Delta p = ${roundTo(res.pressureDropKpa, 1)}$ kPa`} />
                </span>
              </div>
              <div className="p-2.5">
                <svg
                  viewBox={`0 0 ${hW} ${hH}`}
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={t(
                    `管長${inputs.length}mのエネルギー線と動水勾配線。摩擦損失水頭${roundTo(res.headLoss, 2)}m、速度水頭${roundTo(res.velocityHead, 3)}m。`,
                    `Longitudinal EGL and HGL over length ${inputs.length} m with friction loss ${roundTo(res.headLoss, 2)} m and velocity head ${roundTo(res.velocityHead, 3)} m.`
                  )}
                >
                  {/* Pipe body */}
                  <rect x="44" y={pipeY} width={hW - 88} height="18" rx="2" fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="2" />
                  {/* EGL */}
                  <line x1="44" y1={toHy(res.egl1)} x2={hW - 44} y2={toHy(res.egl2)} stroke="var(--diagram-red)" strokeWidth="2.4" strokeDasharray="6 3" />
                  {/* HGL */}
                  <line x1="44" y1={toHy(res.hgl1)} x2={hW - 44} y2={toHy(res.hgl2)} stroke="var(--diagram-blue)" strokeWidth="2.4" />
                  <SvgMathText
                    x="50"
                    y={Math.max(16, toHy(res.egl1) - 8)}
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth={3.5}
                    className="text-[11px] font-num font-bold fill-[var(--diagram-red)]"
                    text={`EGL_1 = ${roundTo(res.egl1, 1)} m`}
                  />
                  <SvgMathText
                    x={hW - 50}
                    y={Math.max(16, toHy(res.egl2) - 8)}
                    textAnchor="end"
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth={3.5}
                    className="text-[11px] font-num font-bold fill-[var(--diagram-red)]"
                    text={`EGL_2 = ${roundTo(res.egl2, 1)} m`}
                  />
                  <SvgMathText
                    x="50"
                    y={Math.min(pipeY - 8, toHy(res.hgl1) + 15)}
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth={3.5}
                    className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]"
                    text={`HGL_1 = ${roundTo(res.hgl1, 1)} m`}
                  />
                  <text x={hW / 2} y={pipeY + 34} textAnchor="middle" className="text-[11px] font-num font-semibold fill-current">
                    L = {inputs.length} m, D = {inputs.diameter} m
                  </text>
                </svg>
              </div>
            </section>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">
              {t('途中計算ステップ（コールブルック・ホワイト & ダルシー・ワイズバッハ）', 'Step-by-Step Colebrook–White & Darcy–Weisbach')}
            </h2>
            <div className="@container">
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula wrap math="\frac{1}{\sqrt{f}} = -2\log_{10}\left(\frac{\varepsilon/D}{3.7} + \frac{2.51}{Re\sqrt{f}}\right)" />
                  <MathFormula wrap math={`v = \\frac{Q}{A} = ${roundTo(res.velocity, 3)}\\text{ m/s},\\quad \\frac{v^2}{2g} = ${roundTo(res.velocityHead, 4)}\\text{ m}`} />
                </div>
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula
                    wrap
                    math={
                      res.frictionFactor !== null
                        ? `h_f = f\\frac{L}{D}\\frac{v^2}{2g} = ${roundTo(res.frictionFactor, 4)}\\times\\frac{${inputs.length}}{${inputs.diameter}}\\times${roundTo(res.velocityHead, 4)} = ${roundTo(res.headLoss, 3)}\\text{ m}`
                        : 'h_f = 0\\text{ m}'
                    }
                  />
                  <MathFormula wrap math={`I_f = \\frac{h_f}{L} = ${res.frictionSlope.toFixed(5)}`} />
                </div>
              </div>
            </div>
            <details className="border-t border-[var(--border-subtle)] pt-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('数値一覧', 'Numerical summary')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 font-num">
                <div><dt className="app-text-muted"><MathText text="$f$ (Swamee–Jain)" /></dt><dd className="font-bold">{res.swameeJainApprox !== null ? roundTo(res.swameeJainApprox, 4) : '—'}</dd></div>
                <div><dt className="app-text-muted">{t('反復回数', 'Iterations')}</dt><dd className="font-bold">{res.iterations}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('圧力損失 $\\Delta p$', 'Pressure drop $\\Delta p$')} /></dt><dd className="font-bold">{roundTo(res.pressureDropKpa, 2)} kPa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('断面積 $A$', 'Area $A$')} /></dt><dd className="font-bold">{roundTo(res.area, 4)} m²</dd></div>
              </dl>
            </details>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 管路の摩擦損失（ダルシー・ワイズバッハ式）', 'Ch.2 Pipe Friction Loss (Darcy–Weisbach)')}
        heading={t(`第2章 演習問題（全${exercises.length}問）`, `Ch.2 Practice Problems (${exercises.length} Questions)`)}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};
