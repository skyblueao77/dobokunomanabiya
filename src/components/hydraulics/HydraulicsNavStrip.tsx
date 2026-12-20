import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  getUnitStepLabel,
  getUnitTitle,
  LEARNING_UNITS,
  type UnitId,
} from '../../data/curriculum';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath, isPlainLeftClick } from '../../utils/router';

interface HydraulicsNavStripProps {
  currentUnitId: UnitId;
  onNavigateUnit: (unitId: UnitId) => void;
}

/**
 * Compact prev/next navigation strip across registered Hydraulics units.
 * Derives ordering directly from LEARNING_UNITS so only live routes are linked.
 */
export const HydraulicsNavStrip: React.FC<HydraulicsNavStripProps> = ({
  currentUnitId,
  onNavigateUnit,
}) => {
  const { locale, t } = useI18n();
  const units = LEARNING_UNITS.filter((u) => u.subjectId === 'hydraulics');
  const idx = units.findIndex((u) => u.id === currentUnitId);
  if (idx === -1 || units.length <= 1) return null;

  const prevUnit = idx > 0 ? units[idx - 1] : null;
  const nextUnit = idx < units.length - 1 ? units[idx + 1] : null;

  return (
    <nav
      aria-label={t('水理学の前後単元', 'Hydraulics unit sequence')}
      className="app-surface rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print"
    >
      <div className="min-w-0 sm:max-w-[46%]">
        {prevUnit ? (
          <a
            href={buildRoutePath(prevUnit.id, 'all', '', locale)}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onNavigateUnit(prevUnit.id);
              }
            }}
            className="interactive-btn app-surface-subtle rounded-lg px-3 py-2 flex items-center gap-2.5 text-left min-h-[44px]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--accent-color)]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold app-text-muted">
                {t('前の単元', 'Previous')} · {getUnitStepLabel(prevUnit, locale)}
              </span>
              <span className="block text-xs sm:text-sm font-bold truncate">
                {getUnitTitle(prevUnit, locale)}
              </span>
            </span>
          </a>
        ) : (
          <span className="block text-xs app-text-muted px-2">
            {t('水理学コースの先頭単元です', 'First unit in Hydraulics')}
          </span>
        )}
      </div>

      <div className="min-w-0 sm:max-w-[46%] sm:ml-auto">
        {nextUnit ? (
          <a
            href={buildRoutePath(nextUnit.id, 'all', '', locale)}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onNavigateUnit(nextUnit.id);
              }
            }}
            className="interactive-btn app-surface-subtle rounded-lg px-3 py-2 flex items-center justify-end gap-2.5 text-right min-h-[44px]"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold app-text-muted">
                {t('次の単元', 'Next')} · {getUnitStepLabel(nextUnit, locale)}
              </span>
              <span className="block text-xs sm:text-sm font-bold truncate">
                {getUnitTitle(nextUnit, locale)}
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-color)]" aria-hidden="true" />
          </a>
        ) : (
          <span className="block text-xs app-text-muted px-2 sm:text-right">
            {t('水理学コースの最終単元です', 'Final unit in Hydraulics')}
          </span>
        )}
      </div>
    </nav>
  );
};
