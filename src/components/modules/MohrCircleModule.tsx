import React, { useCallback, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import { calculateMohrCircle, type MohrInputs } from '../../utils/mohrPhysics';
import { buildRoutePath, getSearchParamFromLocation } from '../../utils/router';
import { readLocationClampedParam, useUnitQuerySync } from '../../utils/unitQueryParams';
import { SliderInput } from '../SliderInput';
import { MohrCircleSVG } from '../MohrCircleSVG';
import { SoilElementSVG } from '../SoilElementSVG';
import { CalculationSteps } from '../CalculationSteps';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { buildMohrExercises, buildMohrParametricTemplates } from './mohrCircleExercises';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { UnitAssumptionsCard } from '../UnitAssumptionsCard';
import { UnitTabsProvider } from '../UnitTabs';
import { StandaloneIntroCard } from '../StandaloneIntroCard';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { useI18n } from '../../utils/i18n';

const DEFAULT_INPUTS: MohrInputs = {
  sigma1: 200,
  sigma3: 80,
  theta: 30,
  c: 20,
  phi: 30,
  u: 40,
  useEffectiveStress: false,
};

function parseInitialInputs(): MohrInputs {
  try {
    const sigma1 = readLocationClampedParam('s1', DEFAULT_INPUTS.sigma1, 0, 500);
    const sigma3 = readLocationClampedParam('s3', DEFAULT_INPUTS.sigma3, -50, sigma1);
    return {
      sigma1,
      sigma3,
      theta: readLocationClampedParam('th', DEFAULT_INPUTS.theta, 0, 90),
      c: readLocationClampedParam('c', DEFAULT_INPUTS.c, 0, 100),
      phi: readLocationClampedParam('phi', DEFAULT_INPUTS.phi, 0, 45),
      u: readLocationClampedParam('u', DEFAULT_INPUTS.u, 0, 200),
      useEffectiveStress: getSearchParamFromLocation('eff') === '1',
    };
  } catch {
    return DEFAULT_INPUTS;
  }
}

export const MohrCircleModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onNavigateUnit,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();
  const unitPath = buildRoutePath('mohr-circle', 'all', '', locale);
  const [inputs, setInputs] = useState<MohrInputs>(() => parseInitialInputs());

  const result = useMemo(() => calculateMohrCircle(inputs), [inputs]);

  const isDefault =
    inputs.sigma1 === DEFAULT_INPUTS.sigma1 &&
    inputs.sigma3 === DEFAULT_INPUTS.sigma3 &&
    inputs.theta === DEFAULT_INPUTS.theta &&
    inputs.c === DEFAULT_INPUTS.c &&
    inputs.phi === DEFAULT_INPUTS.phi &&
    inputs.u === DEFAULT_INPUTS.u &&
    inputs.useEffectiveStress === DEFAULT_INPUTS.useEffectiveStress;
  useUnitQuerySync(
    unitPath,
    isDefault
      ? null
      : {
          s1: String(inputs.sigma1),
          s3: String(inputs.sigma3),
          th: String(inputs.theta),
          c: String(inputs.c),
          phi: String(inputs.phi),
          u: String(inputs.u),
          eff: inputs.useEffectiveStress ? '1' : '0',
        }
  );

  const updateField = <K extends keyof MohrInputs>(key: K, value: MohrInputs[K]) => {
    setInputs((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'sigma1' && next.sigma3 > next.sigma1) {
        next.sigma3 = next.sigma1;
      } else if (key === 'sigma3' && next.sigma3 > next.sigma1) {
        next.sigma1 = next.sigma3;
      }
      return next;
    });
  };

  const handleLoadPreset = useCallback((preset: Partial<MohrInputs>) => {
    setInputs((prev) => ({
      ...prev,
      ...preset,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exercises = useMemo(
    () => buildMohrExercises(handleLoadPreset, t),
    [handleLoadPreset, t]
  );
  const parametricTemplates = useMemo(
    () => buildMohrParametricTemplates(handleLoadPreset, t),
    [handleLoadPreset, t]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="soil"
        subjectName={getSubjectName(getSubjectMeta('soil'), locale)}
        title={t('土質力学｜モールの応力円・破壊規準', "Soil Mechanics | Mohr's Circle & Failure Criterion")}
        description={t(
          '圧縮正（＋）・引張負（−）の教科書規約に基づき、主応力・任意面の応力・有効応力・破壊判定をリアルタイム可視化します。',
          'Visualize principal stresses, arbitrary plane stresses, effective stress, and failure evaluation in real time under compression-positive (+) soil mechanics conventions.'
        )}
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setInputs(DEFAULT_INPUTS)}
        onOpenFeedback={onOpenFeedback}
        secondaryLink={{
          label: t(
            '一般応力・用極法（応力と変形コース 第4章）へ →',
            'General Stress & Pole Method (Continuum Course Ch. 4) →'
          ),
          href: buildRoutePath('geomechanics-continuum', 'all', '?ch=4', locale),
          onClick: () => onNavigateUnit('geomechanics-continuum', '?ch=4'),
        }}
      />

      <UnitTabsProvider
        exerciseCount={exercises.length}
        solvedCount={completedExerciseIds.length}
      >
        {({ activeTab, panelId, activeTabId }) => (
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            data-active-tab={activeTab}
            className="unit-tab-content"
          >
            <div data-unit-tab-section="notes" className="space-y-3">
              <StandaloneIntroCard
                defaultOpen
                quickTakeaway={t(
                  '実空間の角 $\\theta$ が円上では $2\\theta$ となり、間隙水圧 $u$ が増えると円が左へ移動して破壊線に近づく。',
                  'Physical angle $\\theta$ maps to $2\\theta$ on the circle; higher pore pressure $u$ shifts it left toward failure.'
                )}
                conventionLabel={t('土質力学：圧縮正（＋）', 'Soil Mech.: Comp. (+)')}
                points={[
                  t(
                    '土要素を切る角度 $\\theta$ を変えると、直応力 $\\sigma$ とせん断応力 $\\tau$ の組み合わせが円周上を $2\\theta$ 回転する。',
                    'Rotating the cut plane by $\\theta$ moves the $(\\sigma, \\tau)$ stress point by $2\\theta$ around the circle.'
                  ),
                  t(
                    '円がモール・クーロン破壊包絡線に接する（$R \\ge R_f$）と、その接点に対応する角度 $\\theta_f = 45^\\circ + \\phi/2$（有効応力は $\\phi\'$）ですべり破壊が生じる。',
                    'When the circle touches the Mohr–Coulomb envelope ($R \\ge R_f$), shear failure develops along planes at $\\theta_f = 45^\\circ + \\phi/2$ ($\\phi\'$ for effective stress).'
                  ),
                  t(
                    '有効応力解析では間隙水圧 $u$ だけ円が左へ平行移動し（半径 $R$ は不変）、破壊余裕度が急速に失われる。',
                    'In effective stress, pore pressure $u$ shifts the circle left with unchanged radius $R$, shrinking the margin to failure.'
                  ),
                ]}
                fieldTitle={t('擁壁背面・盛土すべり面・地震時の液状化', 'Retaining Walls, Slopes & Liquefaction')}
                fieldConnection={t(
                  '豪雨時の斜面崩壊や地震時の地盤液状化は、「間隙水圧 $u$ が上がって有効応力円が左へ滑り、破壊包絡線にぶつかる」現象そのものである。三軸圧縮試験で得た $c\', \\phi\'$ と合わせて、盛土や擁壁背面のすべり安全性を評価する。',
                  'Rainfall-triggered slope failures and earthquake liquefaction happen when rising pore pressure $u$ shifts the effective Mohr circle leftward until it touches the failure envelope. Combined with triaxial parameters $c\'$ and $\\phi\'$, this governs stability checks for slopes and retaining-wall backfills.'
                )}
              />
              <UnitAssumptionsCard unitId={unitId} subjectTheme="soil" defaultOpen />
            </div>

            {/* シミュレーター本体 */}
            <div data-unit-tab-section="sim" className="simulator-grid simulator-workspace">
        <SimulatorStageCard
          title={
            <span className="text-xs sm:text-sm font-semibold">
              {t('モールの応力円（圧縮正・1:1 縮尺）', "Mohr's Circle (+Comp., 1:1)")}
            </span>
          }
          statusBadge={
            result.isFailure ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] sm:text-xs font-bold text-red-800 dark:text-red-300 border border-red-500/40">
                <span className="h-2 w-2 rounded-full bg-[var(--diagram-red)]" aria-hidden="true" />
                {t('破壊', 'Failure')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-emerald-800 dark:text-emerald-300 border border-emerald-500/30">
                <span className="h-2 w-2 rounded-full bg-[var(--diagram-emerald)]" aria-hidden="true" />
                {t('安定', 'Safe')}
              </span>
            )
          }
        >
          <MohrCircleSVG inputs={inputs} result={result} />
        </SimulatorStageCard>

        <aside className="simulator-controls app-surface rounded-xl p-3 sm:p-3.5 shadow-sm space-y-2.5 sm:space-y-3">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5">
            {t('応力状態・地盤定数の設定', 'Stress State & Soil Parameters')}
          </h2>

          <div className="space-y-2 sm:space-y-2.5">
            <SliderInput
              label={t('最大主応力', 'Major Principal Stress')}
              symbol="σ₁"
              symbolTex="\sigma_1"
              unit="kPa"
              value={inputs.sigma1}
              min={0}
              max={500}
              step={5}
              onChange={(v) => updateField('sigma1', v)}
            />
            <SliderInput
              label={t('最小主応力', 'Minor Principal Stress')}
              symbol="σ₃"
              symbolTex="\sigma_3"
              unit="kPa"
              value={inputs.sigma3}
              min={-50}
              max={400}
              step={5}
              onChange={(v) => updateField('sigma3', v)}
            />
            <SliderInput
              label={t('対象面の角度', 'Target Plane Angle')}
              symbol="θ"
              symbolTex="\theta"
              unit="°"
              value={inputs.theta}
              min={0}
              max={90}
              step={1}
              onChange={(v) => updateField('theta', v)}
            />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-2 sm:pt-2.5 space-y-2 sm:space-y-2.5">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              {t('モール・クーロンの破壊規準', 'Mohr–Coulomb Failure Criterion')}
            </div>
            <SliderInput
              label={
                inputs.useEffectiveStress
                  ? t('有効粘着力', 'Effective Cohesion')
                  : t('粘着力', 'Cohesion')
              }
              symbol={inputs.useEffectiveStress ? "c′" : 'c'}
              symbolTex={inputs.useEffectiveStress ? "c'" : 'c'}
              unit="kPa"
              value={inputs.c}
              min={0}
              max={100}
              step={1}
              onChange={(v) => updateField('c', v)}
            />
            <SliderInput
              label={
                inputs.useEffectiveStress
                  ? t('有効内部摩擦角', 'Effective Friction Angle')
                  : t('内部摩擦角', 'Internal Friction Angle')
              }
              symbol={inputs.useEffectiveStress ? "φ′" : 'φ'}
              symbolTex={inputs.useEffectiveStress ? "\\phi'" : '\\phi'}
              unit="°"
              value={inputs.phi}
              min={0}
              max={45}
              step={1}
              onChange={(v) => updateField('phi', v)}
            />
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-2 sm:pt-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="effective-stress-toggle"
                className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
              >
                {t('有効応力モード（全応力と比較）', 'Effective Stress Mode (vs. Total)')}
              </label>
              <button
                id="effective-stress-toggle"
                type="button"
                role="switch"
                aria-checked={inputs.useEffectiveStress}
                onClick={() =>
                  updateField('useEffectiveStress', !inputs.useEffectiveStress)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ${
                  inputs.useEffectiveStress
                    ? 'bg-indigo-600 dark:bg-indigo-500 border-indigo-700 dark:border-indigo-300'
                    : 'bg-slate-600 border-[var(--border-control)]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                    inputs.useEffectiveStress ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <SliderInput
              label={t('間隙水圧', 'Pore Water Pressure')}
              symbol="u"
              symbolTex="u"
              unit="kPa"
              value={inputs.u}
              min={0}
              max={200}
              step={5}
              onChange={(v) => updateField('u', v)}
            />
          </div>
        </aside>

        <div className="simulator-details min-w-0 space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className={`rounded-xl border p-4 shadow-sm flex flex-col justify-between gap-3 ${
                result.isFailure
                  ? 'border-red-500/40 bg-red-500/10'
                  : 'border-emerald-500/35 bg-emerald-500/10'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.isFailure ? (
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="text-xs space-y-1.5">
                  <div
                    className={`font-bold text-sm ${
                      result.isFailure
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {result.isTensionLoss
                      ? t('有効応力喪失・引張破壊域（液状化等）', 'Zero Effective Stress / Tensile Failure Region')
                      : result.isFailure
                        ? t('破壊状態（Failure）', 'Failure State')
                        : t('安定状態（Safe）', 'Safe State')}
                  </div>
                  <p>
                    {t('理論上のせん断面角度:', 'Theoretical shear plane angle:')}{' '}
                    <span className="font-bold">
                      <MathFormula math={`\\theta_f = ${result.thetaF}^\\circ`} />
                    </span>
                  </p>
                  {result.isTensionLoss ? (
                    <p className="text-red-700 dark:text-red-300">
                      <MathText
                        text={
                          inputs.useEffectiveStress
                            ? t(
                                "$C'\\sin\\phi' + c'\\cos\\phi' \\le 0$ のためせん断強さを喪失しています（$R_f = 0$ kPa）。",
                                "$C'\\sin\\phi' + c'\\cos\\phi' \\le 0$, so shear strength is lost ($R_f = 0$ kPa)."
                              )
                            : t(
                                '$C\\sin\\phi + c\\cos\\phi \\le 0$ のためせん断強さを喪失しています（$R_f = 0$ kPa）。',
                                '$C\\sin\\phi + c\\cos\\phi \\le 0$, so shear strength is lost ($R_f = 0$ kPa).'
                              )
                        }
                      />
                    </p>
                  ) : (
                    result.safetyFactor !== null && (
                      <p>
                        <MathText
                          text={t(
                            '破壊に対する余裕度 ($R_f / R$):',
                            'Margin against failure ($R_f / R$):'
                          )}
                        />{' '}
                        <span className="font-bold font-mono-num">{result.safetyFactor}</span>
                      </p>
                    )
                  )}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2 text-xs leading-relaxed">
                <div className="font-semibold">
                  {t('現在の応力状態の物理解釈', 'Physical Interpretation')}
                </div>
                <p className="app-text-muted">
                  <MathText
                    text={
                      result.isTensionLoss
                        ? t(
                            `土粒子どうしを押し付ける有効拘束圧が失われており、わずかなせん断力でも流動・破壊が進む危険域です（$u = ${inputs.u}$ kPa）。`,
                            `Effective confining stress between soil grains is lost; even tiny shear stress drives flow or tensile failure ($u = ${inputs.u}$ kPa).`
                          )
                        : result.isFailure
                          ? inputs.useEffectiveStress
                            ? t(
                                `モール円の半径 $R = ${result.radius}$ kPa が許容半径 $R_f = ${result.maxAllowableRadius}$ kPa を上回り、$\\tau > c' + \\sigma'\\tan\\phi'$ となる面が存在するためせん断破壊条件に達しています。間隙水圧 $u = ${inputs.u}$ kPa による左シフトが破壊を早めています。`,
                                `Circle radius $R = ${result.radius}$ kPa exceeds allowable $R_f = ${result.maxAllowableRadius}$ kPa; planes exist with $\\tau > c' + \\sigma'\\tan\\phi'$, triggering shear failure. Pore pressure $u = ${inputs.u}$ kPa shifts the circle closer to failure.`
                              )
                            : t(
                                `モール円の半径 $R = ${result.radius}$ kPa が許容半径 $R_f = ${result.maxAllowableRadius}$ kPa を上回り、$\\tau > c + \\sigma\\tan\\phi$ となる面が存在するためせん断破壊条件に達しています（理論すべり面 $\\theta_f = ${result.thetaF}^\\circ$）。`,
                                `Circle radius $R = ${result.radius}$ kPa exceeds allowable $R_f = ${result.maxAllowableRadius}$ kPa; planes exist with $\\tau > c + \\sigma\\tan\\phi$, reaching shear failure along $\\theta_f = ${result.thetaF}^\\circ$.`
                              )
                          : inputs.useEffectiveStress
                            ? t(
                                `すべての面で $\\tau < c' + \\sigma'\\tan\\phi'$ を満たし安定です（$R = ${result.radius}$ kPa $< R_f = ${result.maxAllowableRadius}$ kPa）。ここからさらに間隙水圧 $u$ が増えると円が左へ移動して包絡線に接近します。`,
                                `All planes satisfy $\\tau < c' + \\sigma'\\tan\\phi'$ ($R = ${result.radius}$ kPa $< R_f = ${result.maxAllowableRadius}$ kPa). Further pore-pressure rise $u$ will shift the circle left toward the envelope.`
                              )
                            : t(
                                `すべての面で $\\tau < c + \\sigma\\tan\\phi$ を満たし安定です（$R = ${result.radius}$ kPa $< R_f = ${result.maxAllowableRadius}$ kPa）。「有効応力モード」をオンにして間隙水圧 $u$ の影響を確認できます。`,
                                `All planes satisfy $\\tau < c + \\sigma\\tan\\phi$ ($R = ${result.radius}$ kPa $< R_f = ${result.maxAllowableRadius}$ kPa). Toggle Effective Stress Mode to see how pore pressure $u$ shifts the circle.`
                              )
                    }
                  />
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono-num">
                  <div className="app-surface rounded-lg px-2.5 py-1.5">
                    <span className="block text-[11px] font-sans app-text-muted">
                      {t('作用半径 R', 'Applied R')}
                    </span>
                    <span className="font-bold">{result.radius} kPa</span>
                  </div>
                  <div className="app-surface rounded-lg px-2.5 py-1.5">
                    <span className="block text-[11px] font-sans app-text-muted">
                      {t('限界半径 Rf', 'Limit Rf')}
                    </span>
                    <span className="font-bold">{result.maxAllowableRadius} kPa</span>
                  </div>
                </div>
              </div>
            </div>

            <SoilElementSVG inputs={inputs} result={result} />
          </div>

          <CalculationSteps inputs={inputs} result={result} />
        </div>
      </div>

            <ChapterExercisePanel
              chapterTitle={t('モールの応力円・破壊規準', "Mohr's Circle & Failure Criterion")}
              heading={t(
                `演習問題（全${exercises.length}問）`,
                `Practice problems (${exercises.length} questions)`
              )}
              progressLabel={t('演習達成', 'Exercises')}
              exercises={exercises}
              parametricTemplates={parametricTemplates}
              completedIds={completedExerciseIds}
              onToggleDone={onToggleExerciseDone}
              onMarkDone={onMarkExerciseDone}
            />
          </div>
        )}
      </UnitTabsProvider>
    </div>
  );
};

export default MohrCircleModule;
