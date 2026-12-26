import React from 'react';
import { formatRational, type SimplexStep } from '../../utils/mathProgramming';
import { useI18n } from '../../utils/i18n';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';

function formatVarTex(name: string): string {
  return name.replace(/^([A-Za-z]+)(\d+)$/, '$1_{$2}');
}

interface SimplexTableauViewProps {
  step: SimplexStep;
  highlightPivot?: boolean;
  highlightCols?: number[];
  overrideZRow?: number[];
  overrideZValue?: number;
  overrideRhs?: number[];
  highlightNegative?: boolean;
  caption?: string;
}

export const SimplexTableauView: React.FC<SimplexTableauViewProps> = ({
  step,
  highlightPivot = false,
  highlightCols = [],
  overrideZRow,
  overrideZValue,
  overrideRhs,
  highlightNegative = false,
  caption,
}) => {
  const { t } = useI18n();
  const zRow = overrideZRow ?? step.zRow;
  const zVal = overrideZValue ?? step.zValue;
  const rhs = overrideRhs ?? step.rhs;
  const highlightSet = new Set(highlightCols);
  const basisSet = new Set(step.basis);

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption ?? t('シンプレックス・タブロー', 'Simplex Tableau')}
      className="matrix-table-scroll rounded-lg border border-[var(--border-subtle)]"
    >
      <table className="w-full border-separate border-spacing-0 text-xs font-mono-num">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
            <th scope="col" className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-left font-bold whitespace-nowrap">
              {t('基底変数', 'Basic Var.')}
            </th>
            <th scope="col" className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-right font-bold whitespace-nowrap">
              {t('基底変数の値', 'RHS Value')}
            </th>
            <th scope="col" className="px-1.5 py-1.5 sm:px-2 sm:py-2 text-center font-bold">
              <MathFormula math="z" />
            </th>
            {step.varNames.map((name, colIdx) => {
              const isEntering = highlightPivot && step.enteringCol === colIdx;
              const isSpecCol = highlightSet.has(colIdx);
              return (
                <th
                  key={`${name}-${colIdx}`}
                  scope="col"
                  className={`px-2 py-1.5 sm:px-2.5 sm:py-2 text-right font-bold whitespace-nowrap ${
                    isEntering
                      ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300'
                      : isSpecCol
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : ''
                  }`}
                >
                  <MathFormula math={formatVarTex(name)} />
                </th>
              );
            })}
            {highlightPivot && (
              <th scope="col" className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-right font-bold whitespace-nowrap">
                <MathText text={t('最小比 ($b/a$)', 'Min Ratio ($b/a$)')} />
              </th>
            )}
          </tr>
        </thead>
        <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
          {/* z 行 */}
          <tr className="is-sticky-subtle bg-[var(--surface-subtle)]/50 font-semibold">
            <th scope="row" className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-left whitespace-nowrap">
              <MathFormula math="z" />
              {step.phase === 1 ? t(' (第1段階)', ' (Phase I)') : ''}
            </th>
            <td className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-right whitespace-nowrap">{formatRational(zVal)}</td>
            <td className="px-1.5 py-1.5 sm:px-2 sm:py-2 text-center">1</td>
            {zRow.map((val, colIdx) => {
              const isEntering = highlightPivot && step.enteringCol === colIdx;
              const isSpecCol = highlightSet.has(colIdx);
              const isNegAlert = highlightNegative && !basisSet.has(colIdx) && val < -1e-7;
              return (
                <td
                  key={`z-${colIdx}`}
                  className={`px-2 py-1.5 sm:px-2.5 sm:py-2 text-right whitespace-nowrap ${
                    isNegAlert
                      ? 'bg-red-500/20 text-red-700 dark:text-red-300 font-bold'
                      : isEntering
                        ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold'
                        : isSpecCol
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold'
                          : ''
                  }`}
                >
                  {formatRational(val)}
                </td>
              );
            })}
            {highlightPivot && (
              <td className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-right app-text-muted">—</td>
            )}
          </tr>

          {/* 制約行 */}
          {step.rows.map((row, rIdx) => {
            const bIdx = step.basis[rIdx];
            const bName = step.varNames[bIdx] ?? `v${bIdx}`;
            const isLeaving = highlightPivot && step.leavingRow === rIdx;
            const ratioVal = step.ratios[rIdx];
            const rhsVal = rhs[rIdx] ?? 0;
            const isRhsNeg = highlightNegative && rhsVal < -1e-7;

            return (
              <tr
                key={`row-${rIdx}`}
                className={isLeaving ? 'is-sticky-leaving bg-amber-500/10' : ''}
              >
                <th scope="row" className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-left font-bold whitespace-nowrap">
                  <MathFormula math={formatVarTex(bName)} />
                </th>
                <td
                  className={`px-2 py-1.5 sm:px-2.5 sm:py-2 text-right font-semibold whitespace-nowrap ${
                    isRhsNeg
                      ? 'bg-red-500/20 text-red-700 dark:text-red-300 font-bold'
                      : ''
                  }`}
                >
                  {formatRational(rhsVal)}
                </td>
                <td className="px-1.5 py-1.5 sm:px-2 sm:py-2 text-center app-text-muted">0</td>
                {row.map((val, colIdx) => {
                  const isEntering = highlightPivot && step.enteringCol === colIdx;
                  const isPivotCell = isEntering && isLeaving;
                  const isSpecCol = highlightSet.has(colIdx);
                  return (
                    <td
                      key={`r-${rIdx}-c-${colIdx}`}
                      className={`px-2 py-1.5 sm:px-2.5 sm:py-2 text-right whitespace-nowrap ${
                        isPivotCell
                          ? 'bg-amber-500/30 font-bold ring-2 ring-inset ring-amber-600 dark:ring-amber-400'
                          : isEntering
                            ? 'bg-blue-500/10'
                            : isSpecCol
                              ? 'bg-emerald-500/10'
                              : ''
                      }`}
                    >
                      {formatRational(val)}
                    </td>
                  );
                })}
                {highlightPivot && (
                  <td className="px-2 py-1.5 sm:px-2.5 sm:py-2 text-right whitespace-nowrap">
                    {step.enteringCol === null ? (
                      <span className="app-text-muted">—</span>
                    ) : ratioVal === null ? (
                      <span className="text-xs app-text-muted">
                        <MathText text={t('除外 ($\\le 0$)', 'Excl. ($\\le 0$)')} />
                      </span>
                    ) : (
                      <span className={isLeaving ? 'font-bold text-amber-700 dark:text-amber-300' : ''}>
                        {formatRational(ratioVal)}
                      </span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
