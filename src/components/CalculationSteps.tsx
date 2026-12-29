import React from 'react';
import { type MohrInputs, type MohrResult } from '../utils/mohrPhysics';
import { useI18n } from '../utils/i18n';
import { MathFormula } from './MathFormula';
import { MathText } from './MathText';
import { ResultSummaryStrip } from './UnitTabs';

interface CalculationStepsProps {
  inputs: MohrInputs;
  result: MohrResult;
}

export const CalculationSteps: React.FC<CalculationStepsProps> = ({ inputs, result }) => {
  const { t } = useI18n();
  const isEff = inputs.useEffectiveStress;
  const cSym = isEff ? "C'" : 'C';
  const cohesionSym = isEff ? "c'" : 'c';
  const phiSym = isEff ? "\\phi'" : '\\phi';
  const s1Sym = isEff ? "\\sigma'_1" : '\\sigma_1';
  const s3Sym = isEff ? "\\sigma'_3" : '\\sigma_3';
  const sThetaSym = isEff ? "\\sigma'_\\theta" : '\\sigma_\\theta';

  const s1 = result.activeSigma1;
  const s3 = result.activeSigma3;
  const center = result.activeCenter;

  return (
    <section className="@container app-surface rounded-sm overflow-hidden">
      <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          {t('途中計算', 'Step-by-step calculation')}
        </h2>
        <span className="text-xs app-text-muted">
          {isEff ? t('有効応力基準', 'Effective Stress') : t('全応力基準', 'Total Stress')}
        </span>
      </div>

      <ResultSummaryStrip
        items={[
          { label: `$${cSym}$`, value: `${center} kPa` },
          { label: '$R$', value: `${result.radius} kPa` },
          { label: `$${sThetaSym}$`, value: `${result.activeSigmaTheta} kPa` },
          { label: '$\\tau_\\theta$', value: `${result.tauTheta} kPa` },
          { label: '$R_f$', value: `${result.isTensionLoss ? 0 : result.maxAllowableRadius} kPa` },
          {
            label: t('判定', 'Check'),
            value: result.isTensionLoss
              ? t('引張破壊域', 'Tension loss')
              : result.isFailure
                ? t('破壊条件到達', 'Failure')
                : t('安定', 'Safe'),
            tone: result.isFailure ? 'danger' : 'ok',
          },
        ]}
      />

      <div className="p-4 grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm">
        <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
          <h3 className="text-xs font-semibold app-text-muted mb-1.5">
            {t('1. モール円の中心と半径', "1. Mohr's Circle Center and Radius")}
          </h3>
          {isEff && (
            <div className="text-xs text-indigo-700 dark:text-indigo-300 mb-1 space-y-0.5">
              <MathFormula
                wrap
                math={`\\sigma'_1 = ${inputs.sigma1} - ${inputs.u} = ${s1}\\text{ kPa}`}
              />
              <MathFormula
                wrap
                math={`\\sigma'_3 = ${inputs.sigma3} - ${inputs.u} = ${s3}\\text{ kPa}`}
              />
            </div>
          )}
          <MathFormula
            wrap
            math={`${cSym} = \\frac{${s1Sym} + ${s3Sym}}{2} = \\frac{${s1} + ${s3}}{2} = ${center}\\text{ kPa}`}
          />
          <MathFormula
            wrap
            math={`R = \\frac{${s1Sym} - ${s3Sym}}{2} = \\frac{${s1} - ${s3}}{2} = ${result.radius}\\text{ kPa}`}
          />
        </div>

        <div className="app-surface-subtle rounded-lg p-3.5 min-w-0">
          <h3 className="text-xs font-semibold app-text-muted mb-1.5">
            {t('2. 任意角', '2. Stress on Plane')}{' '}
            <MathFormula math={`\\theta = ${inputs.theta}^\\circ`} />{' '}
            {t('の応力', '')}
          </h3>
          <MathFormula
            block
            math={`\\begin{aligned} ${sThetaSym} &= ${cSym} + R\\cos(2\\theta) \\\\ &= ${center} + ${result.radius}\\cos(${2 * inputs.theta}^\\circ) \\\\ &= ${result.activeSigmaTheta}\\text{ kPa} \\end{aligned}`}
          />
          <MathFormula
            block
            math={`\\begin{aligned} \\tau_\\theta &= R\\sin(2\\theta) \\\\ &= ${result.radius}\\sin(${2 * inputs.theta}^\\circ) \\\\ &= ${result.tauTheta}\\text{ kPa} \\end{aligned}`}
          />
        </div>

        <div
          className={`@2xl:col-span-2 rounded-lg p-3.5 min-w-0 border ${
            result.isFailure
              ? 'bg-red-500/10 border-red-500/35'
              : 'bg-emerald-500/10 border-emerald-500/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h3 className="text-xs font-semibold">
              {t('3. モール・クーロンの破壊規準判定（', '3. Mohr–Coulomb Failure Check (')}
              <MathFormula math={`${cohesionSym} = ${inputs.c}\\text{ kPa},\\ ${phiSym} = ${inputs.phi}^\\circ`} />
              {t('）', ')')}
            </h3>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded ${
                result.isFailure
                  ? 'bg-red-500/20 text-red-800 dark:text-red-300'
                  : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {result.isTensionLoss ? (
                <MathText
                  text={t(
                    `$${cSym}\\sin${phiSym} + ${cohesionSym}\\cos${phiSym} \\le 0$（有効応力喪失・引張破壊域）`,
                    `$${cSym}\\sin${phiSym} + ${cohesionSym}\\cos${phiSym} \\le 0$ (Zero Effective Stress / Tensile Failure)`
                  )}
                />
              ) : result.isFailure ? (
                <MathText
                  text={t(
                    `$R \\ge R_f$（破壊条件を満たす）`,
                    `$R \\ge R_f$ (Failure Condition Reached)`
                  )}
                />
              ) : (
                <MathText
                  text={t(`$R < R_f$（破壊しない）`, `$R < R_f$ (Safe / No Failure)`)}
                />
              )}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <MathFormula
              block
              math={
                result.isTensionLoss
                  ? `\\begin{aligned} R_f &= \\max\\left(0,\\ ${cSym}\\sin${phiSym} + ${cohesionSym}\\cos${phiSym}\\right) \\\\ &= 0\\text{ kPa} \\end{aligned}`
                  : `\\begin{aligned} R_f &= ${cSym}\\sin${phiSym} + ${cohesionSym}\\cos${phiSym} \\\\ &= ${center}\\sin(${inputs.phi}^\\circ) + ${inputs.c}\\cos(${inputs.phi}^\\circ) \\\\ &= ${result.maxAllowableRadius}\\text{ kPa} \\end{aligned}`
              }
            />
            <div className="border-t border-[var(--border-subtle)] pt-1.5">
              <MathFormula
                wrap
                math={`\\theta_f = 45^\\circ + \\frac{${phiSym}}{2} = 45^\\circ + \\frac{${inputs.phi}^\\circ}{2} = ${result.thetaF}^\\circ`}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
