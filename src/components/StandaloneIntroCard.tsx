import React from 'react';
import { BookOpen, Building2, ChevronDown } from 'lucide-react';
import { useI18n } from '../utils/i18n';
import { MathText } from './MathText';

interface StandaloneIntroCardProps {
  /** One-line core intuition visible directly in the collapsed summary bar. */
  quickTakeaway: string;
  /** Sign convention pill text (e.g. 下側引張正 / 圧縮正). */
  conventionLabel: string;
  /** 2–4 concise beginner-friendly bullets explaining why/how the physics works. */
  points: readonly string[];
  /** Concise title for the single real-world structure connection box. */
  fieldTitle: string;
  /** 2–3 lines connecting theory directly to real civil infrastructure. */
  fieldConnection: string;
  /** Render expanded by default (used inside the Notes & assumptions tab). */
  defaultOpen?: boolean;
}

/**
 * Collapsible "Key points & real-world connection" card for standalone units,
 * displayed expanded inside the "Notes & assumptions" tab.
 */
export const StandaloneIntroCard: React.FC<StandaloneIntroCardProps> = ({
  quickTakeaway,
  conventionLabel,
  points,
  fieldTitle,
  fieldConnection,
  defaultOpen = false,
}) => {
  const { t } = useI18n();

  return (
    <details
      open={defaultOpen || undefined}
      data-unit-tab-section="notes"
      className="app-surface rounded-sm overflow-hidden group no-print"
    >
      <summary className="diagram-summary flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-2.5 min-h-[44px] cursor-pointer list-none hover:bg-[var(--surface-subtle)] transition-colors">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/12 px-2 py-0.5 text-[11px] font-bold text-blue-800 dark:text-blue-200 border border-blue-500/30 shrink-0">
            <BookOpen className="h-3 w-3" aria-hidden="true" />
            {t('1. 要点', '1. Key points')}
          </span>
          <span className="text-xs sm:text-[13px] font-medium truncate min-w-0 flex-1">
            <MathText text={quickTakeaway} />
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium app-surface-subtle app-text-muted">
            {conventionLabel}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <span className="group-open:hidden">{t('要点・実例を開く', 'Show guide')}</span>
            <span className="hidden group-open:inline">{t('閉じる', 'Hide')}</span>
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </div>
      </summary>

      <div className="border-t border-[var(--border-subtle)] p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs sm:text-[13px] leading-relaxed">
        <div className="md:col-span-7 app-surface-subtle rounded-lg p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold">
              {t('物理的意味とキーポイント', 'Core Physical Intuition')}
            </h2>
            <span className="md:hidden rounded px-1.5 py-0.5 text-[11px] font-medium app-surface app-text-muted">
              {conventionLabel}
            </span>
          </div>
          <ul className="list-disc pl-4 space-y-1 app-text-muted">
            {points.map((pt, idx) => (
              <li key={idx}>
                <MathText text={pt} />
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-5 rounded-lg p-3 space-y-1.5 app-surface-subtle border-l-4 border-l-[var(--subj-accent,var(--accent-color))]">
          <h2 className="text-xs font-bold inline-flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-[var(--subj-text,var(--accent-color))] shrink-0" aria-hidden="true" />
            <span>{t(`実構造物との接続：${fieldTitle}`, `Real Structure: ${fieldTitle}`)}</span>
          </h2>
          <p className="app-text-muted">
            <MathText text={fieldConnection} />
          </p>
        </div>
      </div>
    </details>
  );
};
