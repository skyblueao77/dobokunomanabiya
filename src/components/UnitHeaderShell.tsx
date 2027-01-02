import React, { useEffect, useId, useRef } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  MessageSquareWarning,
  MoreHorizontal,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type { SubjectThemeKey } from '../data/subjectCatalog';
import type { UnitId } from '../data/unitRegistry';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import type { FeedbackContext } from '../utils/feedback';
import { hidePopoverSafe, positionPopoverFallback } from '../utils/popoverUtils';
import { CopyShareButton } from './CopyShareButton';
import { PhraseText } from './PhraseText';

interface UnitHeaderShellProps {
  unitId: UnitId;
  subjectTheme: SubjectThemeKey;
  subjectName: string;
  title: string;
  description: React.ReactNode;
  isCompleted: boolean;
  onToggleUnitComplete: () => void;
  onBackToPortal: () => void;
  onOpenFeedback: (contextOverride?: Partial<FeedbackContext>) => void;
  onResetDefaults?: () => void;
  showPrintButton?: boolean;
  exerciseSummary?: string;
  secondaryLink?: {
    label: string;
    href: string;
    onClick: () => void;
  };
}

export const UnitHeaderShell: React.FC<UnitHeaderShellProps> = ({
  unitId,
  subjectTheme,
  subjectName,
  title,
  description,
  isCompleted,
  onToggleUnitComplete,
  onBackToPortal,
  onOpenFeedback,
  onResetDefaults,
  showPrintButton = true,
  exerciseSummary,
  secondaryLink,
}) => {
  const { locale, t } = useI18n();
  const menuId = `${useId()}-unit-actions`;
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuPopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const pop = menuPopRef.current;
    const btn = menuBtnRef.current;
    if (!pop || !btn) return;
    const onToggle = (e: Event) => {
      const toggleEvent = e as Event & { newState?: string };
      if (toggleEvent.newState === 'open') {
        positionPopoverFallback(pop, btn, true);
      } else {
        pop.style.top = '';
        pop.style.left = '';
      }
    };
    pop.addEventListener('toggle', onToggle);
    return () => pop.removeEventListener('toggle', onToggle);
  }, []);

  const closeMenu = () => hidePopoverSafe(menuPopRef.current);

  return (
    <header
      data-subject-theme={subjectTheme}
      className="app-surface rounded-sm px-3 py-2.5 sm:px-4 sm:py-3 border-t-2 border-t-[var(--subj-accent)] space-y-1"
    >
      {/* Top compact row: back link + subject + compact utility controls */}
      <div className="flex items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <a
            href={buildRoutePath('home', 'all', '', locale)}
            onClick={(e) => handleSpaLinkClick(e, onBackToPortal)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('ポータル一覧', 'Portal')}</span>
            <span className="sm:hidden">{t('一覧', 'Back')}</span>
          </a>
          <span className="subject-pill inline-flex items-center rounded-sm px-1.5 py-0.5 text-[11px] font-semibold shrink-0">
            {subjectName}
          </span>
          {exerciseSummary && (
            <span className="hidden md:inline-flex app-surface-subtle rounded-sm px-2 py-0.5 text-[11px] font-semibold font-num shrink-0">
              {exerciseSummary}
            </span>
          )}
          {secondaryLink && (
            <a
              href={secondaryLink.href}
              onClick={(e) => handleSpaLinkClick(e, secondaryLink.onClick)}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer truncate"
            >
              {secondaryLink.label}
            </a>
          )}
        </div>

        {/* Consolidated compact utility actions: Complete toggle + More menu (⋯) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-pressed={isCompleted}
            onClick={onToggleUnitComplete}
            aria-label={
              isCompleted
                ? t('単元完了済み（解除する）', 'Done (unmark unit)')
                : t('この単元を完了にする', 'Mark done (this unit)')
            }
            className={`interactive-btn inline-flex items-center gap-1 rounded-sm px-2 sm:px-2.5 py-1 min-h-[34px] sm:min-h-[30px] text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              isCompleted
                ? 'bg-emerald-700 text-white border-emerald-800 dark:border-emerald-500'
                : 'app-surface'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isCompleted ? t('完了済', 'Done') : t('完了', 'Mark done')}</span>
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            aria-controls={menuId}
            aria-label={t('その他の操作', 'More actions')}
            title={t('その他の操作', 'More actions')}
            className="interactive-btn app-surface unit-actions-trigger inline-flex items-center justify-center rounded-sm min-h-[34px] min-w-[34px] sm:min-h-[30px] sm:min-w-[30px] cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            ref={menuPopRef}
            id={menuId}
            popover="auto"
            className="popover-panel unit-actions-popover app-surface rounded-sm p-1.5 shadow-xl w-52 space-y-0.5"
          >
            <CopyShareButton menuItem getTextToCopy={() => window.location.href} />
            {onResetDefaults && (
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onResetDefaults();
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-start text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer min-h-[40px] sm:min-h-[34px]"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('初期値に戻す', 'Reset parameters')}</span>
              </button>
            )}
            {showPrintButton && (
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  window.print();
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-start text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer min-h-[40px] sm:min-h-[34px]"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('印刷 / PDF', 'Print / PDF')}</span>
              </button>
            )}
            <div className="border-t border-[var(--border-subtle)] my-1" />
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenFeedback({
                  unitId,
                  unitTitle: title,
                  category: 'formula',
                });
              }}
              className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-start text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer min-h-[40px] sm:min-h-[34px]"
            >
              <MessageSquareWarning
                className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>{t('誤り・改善を報告', 'Report error')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Title & concise description */}
      <div className="space-y-0.5 min-w-0">
        <h1 id="main-content" tabIndex={-1} className="portal-h1 outline-none">
          <PhraseText text={title} />
        </h1>
        <p className="text-xs sm:text-[13px] app-text-muted leading-snug prose-measure max-md:line-clamp-2">
          {description}
        </p>
      </div>
    </header>
  );
};
