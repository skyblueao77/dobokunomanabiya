import React, { useEffect, useState } from 'react';
import { ChevronRight, Lightbulb, Scale, ShieldAlert } from 'lucide-react';
import type { UnitId } from '../data/unitRegistry';
import type { SubjectThemeKey } from '../data/subjectCatalog';
import type { UnitAssumptionSpec } from '../data/unitAssumptions';
import { useI18n } from '../utils/i18n';

interface UnitAssumptionsCardProps {
  unitId: UnitId;
  subjectTheme: SubjectThemeKey;
  defaultOpen?: boolean;
}

type AssumptionsMap = Record<UnitId, UnitAssumptionSpec>;

// Module-level promise cache so navigating between units only fetches the chunk once.
let cachedAssumptionsPromise: Promise<AssumptionsMap> | null = null;

function loadUnitAssumptions(): Promise<AssumptionsMap> {
  if (!cachedAssumptionsPromise) {
    cachedAssumptionsPromise = import('../data/unitAssumptions')
      .then((mod) => mod.UNIT_ASSUMPTIONS)
      .catch((err) => {
        cachedAssumptionsPromise = null;
        throw err;
      });
  }
  return cachedAssumptionsPromise;
}

/**
 * Collapsible "Basic Assumptions & Limitations" disclosure shown inside the
 * Notes & assumptions tab (defaultOpen inside the tab panel).
 *
 * Dynamically imports `src/data/unitAssumptions.ts` after mount so the bilingual
 * catalog stays out of Entry JS, SW precache, and CourseModuleShell chunks.
 */
export const UnitAssumptionsCard: React.FC<UnitAssumptionsCardProps> = ({
  unitId,
  subjectTheme,
  defaultOpen = false,
}) => {
  const { locale, t } = useI18n();
  const [assumptionsMap, setAssumptionsMap] = useState<AssumptionsMap | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    loadUnitAssumptions()
      .then((map) => {
        if (active) {
          setAssumptionsMap(map);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const spec = assumptionsMap ? assumptionsMap[unitId] : null;
  const localized = spec ? spec[locale] : null;

  return (
    <details
      open={defaultOpen || undefined}
      data-subject-theme={subjectTheme}
      data-unit-tab-section="notes"
      className="app-surface rounded-sm overflow-hidden group border-l-4 border-l-[var(--subj-accent,var(--accent-color))]"
    >
      <summary className="diagram-summary flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2 min-h-[44px] cursor-pointer list-none hover:bg-[var(--surface-subtle)] transition-colors select-none">
        <span className="flex items-center gap-2 min-w-0">
          <ChevronRight
            className="h-4 w-4 shrink-0 app-text-muted motion-safe:transition-transform motion-safe:duration-150 group-open:rotate-90"
            aria-hidden="true"
          />
          <Scale
            className="h-3.5 w-3.5 shrink-0 text-[var(--subj-text,var(--accent-color))]"
            aria-hidden="true"
          />
          <span className="text-xs sm:text-[13px] font-semibold truncate">
            {t('基本仮定と適用限界', 'Assumptions & Limitations')}
          </span>
          <span className="hidden sm:inline text-xs app-text-muted truncate">
            {t('モデルの前提・適用外条件を確認', 'Model scope, sign convention & limits')}
          </span>
        </span>
        <span className="text-xs font-semibold text-[var(--subj-text,var(--accent-color))] shrink-0">
          <span className="group-open:hidden">{t('開く', 'Show')}</span>
          <span className="hidden group-open:inline">{t('閉じる', 'Hide')}</span>
        </span>
      </summary>

      <div className="border-t border-[var(--border-subtle)] px-3 sm:px-4 py-3 text-xs sm:text-[13px] leading-relaxed">
        {localized ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold app-surface-subtle border border-[var(--border-subtle)]">
                {t('規約：', 'Convention: ')}
                {localized.convention}
              </span>
            </div>

            {localized.pitfallTip && (
              <div
                data-pitfall-tip={unitId}
                className="rounded-md border border-[var(--border-subtle)] border-l-4 border-l-[var(--diagram-amber)] bg-[var(--surface-page)] px-3 py-2 text-xs sm:text-[13px] leading-relaxed"
              >
                <p className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 mr-2">
                  <Lightbulb
                    className="h-3.5 w-3.5 shrink-0 text-[var(--diagram-amber)]"
                    aria-hidden="true"
                  />
                  <span>{t('つまずきポイント', 'Watch out for')}</span>
                </p>
                <span className="app-text-muted">{localized.pitfallTip}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="app-surface-subtle rounded-lg p-2.5 sm:p-3 space-y-1.5 min-w-0">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Scale
                    className="h-3.5 w-3.5 shrink-0 text-[var(--subj-text,var(--accent-color))]"
                    aria-hidden="true"
                  />
                  <span>{t('基本仮定（モデル前提）', 'Key Assumptions')}</span>
                </p>
                <ul className="list-disc pl-4 space-y-1 app-text-muted break-words">
                  {localized.assumptions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="app-surface-subtle rounded-lg p-2.5 sm:p-3 space-y-1.5 min-w-0 border border-[var(--border-subtle)]">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldAlert
                    className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span>{t('適用限界・対象外', 'Limitations & Out of Scope')}</span>
                </p>
                <ul className="list-disc pl-4 space-y-1 app-text-muted break-words">
                  {localized.limitations.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : loadError ? (
          <p className="app-text-muted">
            {t(
              '基本仮定データの読み込みに失敗しました。ページを再読み込みしてください。',
              'Failed to load unit assumptions. Please reload the page.'
            )}
          </p>
        ) : (
          <p className="app-text-muted" aria-live="polite">
            {t('読み込み中…', 'Loading…')}
          </p>
        )}
      </div>
    </details>
  );
};
