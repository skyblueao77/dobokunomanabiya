import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquareWarning,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type { SubjectThemeKey } from '../data/subjectCatalog';
import type { UnitId } from '../data/unitRegistry';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import type { FeedbackContext } from '../utils/feedback';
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
  showPrintButton = false,
  exerciseSummary,
  secondaryLink,
}) => {
  const { locale, t } = useI18n();

  return (
    <header
      data-subject-theme={subjectTheme}
      className="app-surface rounded-xl p-3 sm:p-5 border-t-4 border-t-[var(--subj-accent)] flex flex-wrap items-center justify-between gap-2 sm:gap-3 shadow-sm"
    >
      <div className="space-y-1 sm:space-y-1.5 max-w-2xl min-w-0">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 no-print">
          <a
            href={buildRoutePath('home', 'all', '', locale)}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onBackToPortal();
              }
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('ポータル一覧に戻る', 'Back to Portal')}
          </a>
          <span className="subject-pill inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold">
            {subjectName}
          </span>
          {secondaryLink && (
            <a
              href={secondaryLink.href}
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  secondaryLink.onClick();
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              {secondaryLink.label}
            </a>
          )}
        </div>

        <h1 id="main-content" tabIndex={-1} className="portal-h1 font-bold outline-none">
          <PhraseText text={title} />
        </h1>
        <p className="text-xs sm:text-sm app-text-muted leading-snug sm:leading-relaxed max-md:line-clamp-2">{description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 no-print">
        {exerciseSummary && (
          <span className="app-surface-subtle rounded-lg px-3 py-1.5 text-xs font-semibold font-mono-num">
            {exerciseSummary}
          </span>
        )}
        <CopyShareButton getTextToCopy={() => window.location.href} />
        {onResetDefaults && (
          <button
            type="button"
            onClick={onResetDefaults}
            className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('初期値', 'Reset')}
          </button>
        )}
        {showPrintButton && (
          <button
            type="button"
            onClick={() => window.print()}
            className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            {t('印刷 / PDF', 'Print / PDF')}
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            onOpenFeedback({
              unitId,
              unitTitle: title,
              category: 'formula',
            })
          }
          className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <MessageSquareWarning className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          {t('誤り・改善を報告', 'Report Error')}
        </button>
        <button
          type="button"
          aria-pressed={isCompleted}
          onClick={onToggleUnitComplete}
          className={`interactive-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
            isCompleted
              ? 'bg-emerald-700 text-white border-emerald-800 dark:border-emerald-500'
              : 'app-surface'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {isCompleted
            ? t('単元完了済み', 'Completed')
            : t('この単元を完了にする', 'Mark Complete')}
        </button>
      </div>
    </header>
  );
};
