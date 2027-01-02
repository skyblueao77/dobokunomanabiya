import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  getSubjectMeta,
  getUnitExerciseProgress,
  type LearningUnit,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import type { SyllabusChapterItem } from '../data/syllabusCatalog';
import { type StudyProgress } from '../utils/storage';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { PhraseText } from './PhraseText';

interface PortalUnitCardProps {
  unit: LearningUnit;
  title: string;
  description: string;
  chapterNumber: number;
  chapters?: readonly SyllabusChapterItem[];
  progress: StudyProgress;
  onOpenUnit: (unitId: UnitId, search?: string) => void;
}

/**
 * Published textbook syllabus row with dynamic chapter number, bold title link,
 * concise 1-line description, direct Simulator / Exercises action links, and
 * indented chapter sub-TOC for multi-chapter courses.
 */
export const PortalUnitCard: React.FC<PortalUnitCardProps> = ({
  unit,
  title,
  description,
  chapterNumber,
  chapters,
  progress,
  onOpenUnit,
}) => {
  const { locale, isEn, t } = useI18n();
  const subject = getSubjectMeta(unit.subjectId);
  const isCourse = unit.chapterCount > 1;
  const isDone = progress.completedUnits.includes(unit.id);
  const unitEx = getUnitExerciseProgress(unit.id, progress);
  const allExSolved = unitEx.total > 0 && unitEx.solved === unitEx.total;
  const simHref = buildRoutePath(unit.id, 'all', '', locale);
  const exerciseHref = buildRoutePath(unit.id, 'all', '?tab=exercise', locale);
  const formattedNumber = String(chapterNumber).padStart(2, '0');

  return (
    <li
      data-subject-theme={subject.themeKey}
      data-syllabus-status="published"
      className={`unit-card-wrapper${isCourse ? ' unit-card-course' : ''} px-3 py-2.5 sm:px-4 sm:py-3`}
    >
      <div className="grid grid-cols-[2rem_minmax(0,1fr)] md:grid-cols-[2.25rem_minmax(0,1fr)_auto] gap-x-2.5 sm:gap-x-3 gap-y-2 items-start md:items-center">
        {/* Col 1: Dynamic chapter anchor number */}
        <div className="flex flex-col items-start gap-0.5 pt-0.5 md:pt-0">
          <span
            aria-hidden="true"
            className="font-num text-xs sm:text-sm font-semibold text-[var(--subj-text,var(--text-primary))]"
          >
            {formattedNumber}
          </span>
          {isDone && (
            <span
              className="inline-flex items-center text-[var(--diagram-emerald)]"
              title={t('単元完了済み', 'Unit completed')}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="visually-hidden">{t('学習済み', 'Completed')}</span>
            </span>
          )}
        </div>

        {/* Col 2: Bold title (primary link to simulator) + concise 1-line summary */}
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="text-[15px] sm:text-base font-bold leading-snug text-[var(--text-primary)]">
              <a
                href={simHref}
                onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id))}
                className="hover:underline hover:text-[var(--subj-text,var(--accent-color))] text-[var(--text-primary)]"
              >
                <PhraseText text={title} />
              </a>
            </h3>
            {isCourse && (
              <span className="font-num text-[11px] app-text-muted whitespace-nowrap">
                {isEn ? `(${unit.chapterCount} ch)` : `（全${unit.chapterCount}章）`}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-[13px] app-text-muted leading-snug line-clamp-2 md:line-clamp-1">
            {description}
          </p>
        </div>

        {/* Col 3: Discreet auxiliary exercise link (title itself opens the simulator) */}
        <div className="col-start-2 md:col-start-auto flex items-center gap-3 shrink-0">
          {(() => {
            const missedCount = progress.missedExercisesByUnit?.[unit.id]?.length ?? 0;
            if (missedCount <= 0) return null;
            return (
              <a
                href={exerciseHref}
                aria-label={
                  isEn
                    ? `${missedCount} missed to review: ${title}`
                    : `要復習 ${missedCount} 問（${title}）`
                }
                onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id, '?tab=exercise'))}
                className="inline-flex items-center rounded border border-amber-500/45 bg-amber-500/12 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap hover:underline"
              >
                {t(`要復習 ${missedCount}`, `${missedCount} missed`)}
              </a>
            );
          })()}
          <a
            href={exerciseHref}
            onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id, '?tab=exercise'))}
            aria-label={
              isEn
                ? `Ex. ${unitEx.solved}/${unitEx.total}: ${title}`
                : `演習 ${unitEx.solved}/${unitEx.total}（${title}）`
            }
            className={`inline-flex items-center gap-1 py-1 min-h-[32px] md:min-h-[28px] text-xs font-num whitespace-nowrap underline-offset-4 hover:underline ${
              allExSolved
                ? 'font-semibold text-[var(--diagram-emerald)]'
                : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>
              {t('演習', 'Ex.')} {unitEx.solved}/{unitEx.total}
            </span>
          </a>
        </div>
      </div>

      {/* Indented sub-TOC for multi-chapter courses */}
      {isCourse && chapters && chapters.length > 0 && (
        <ul
          role="list"
          aria-label={isEn ? `Chapters in ${title}` : `${title}の章一覧`}
          className="syllabus-subtoc mt-2 ml-[2.625rem] sm:ml-[3rem] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 text-xs"
        >
          {chapters.map((ch, idx) => {
            const chSearch = ch.ch === 1 ? '' : `?ch=${ch.ch}`;
            const chHref = buildRoutePath(unit.id, 'all', chSearch, locale);
            const chLabel = isEn ? ch.titleEn : ch.titleJa;
            return (
              <li key={ch.ch} className="min-w-0">
                <a
                  href={chHref}
                  onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id, chSearch))}
                  className="inline-flex items-baseline gap-1.5 py-0.5 text-[var(--text-muted)] hover:text-[var(--subj-text,var(--accent-color))] hover:underline max-w-full"
                >
                  <span
                    aria-hidden="true"
                    className="font-num text-[11px] shrink-0"
                  >
                    {idx + 1}.
                  </span>
                  <span className="truncate">{chLabel}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
};

interface PlannedSyllabusRowProps {
  title: string;
  description: string;
  chapterNumber: number;
  subjectId: SubjectId;
  onRequestPriority?: (title: string) => void;
}

/**
 * Planned (not yet published) textbook syllabus row.
 * Rendered as non-clickable muted text with AA+ contrast and a discreet
 * "Request priority" link that prefills the feedback dialog.
 */
export const PlannedSyllabusRow: React.FC<PlannedSyllabusRowProps> = ({
  title,
  description,
  chapterNumber,
  subjectId,
  onRequestPriority,
}) => {
  const { locale, isEn, t } = useI18n();
  const formattedNumber = String(chapterNumber).padStart(2, '0');
  const requestSearch = `?feedback=request&topic=${encodeURIComponent(title)}`;
  const requestHref = buildRoutePath('home', subjectId, requestSearch, locale);

  return (
    <li
      data-syllabus-status="planned"
      className="syllabus-row-planned px-3 py-2 sm:px-4 sm:py-2.5"
    >
      <div className="grid grid-cols-[2rem_minmax(0,1fr)] md:grid-cols-[2.25rem_minmax(0,1fr)_auto] gap-x-2.5 sm:gap-x-3 gap-y-1.5 items-start md:items-center">
        {/* Col 1: Dynamic chapter anchor number (muted) */}
        <span
          aria-hidden="true"
          className="font-num text-xs sm:text-sm font-normal app-text-muted pt-0.5 md:pt-0"
        >
          {formattedNumber}
        </span>

        {/* Col 2: Non-clickable title + Planned badge + short 1-line summary */}
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-sm sm:text-[15px] font-normal app-text-muted leading-snug">
              {title}
            </span>
            <span className="inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[11px] leading-none app-text-muted whitespace-nowrap">
              {t('準備中', 'Planned')}
            </span>
          </div>
          {description && (
            <p className="text-xs app-text-muted leading-snug line-clamp-1">
              {description}
            </p>
          )}
        </div>

        {/* Col 3: Discreet priority request link prefilling feedback form */}
        <div className="col-start-2 md:col-start-auto flex items-center md:justify-end shrink-0">
          {onRequestPriority && (
            <a
              href={requestHref}
              onClick={(e) => handleSpaLinkClick(e, () => onRequestPriority(title))}
              aria-label={
                isEn
                  ? `Request priority: ${title}`
                  : `優先リクエスト：${title}`
              }
              className="text-xs app-text-muted hover:text-[var(--accent-color)] hover:underline whitespace-nowrap py-1 min-h-[28px] inline-flex items-center"
            >
              {t('優先リクエスト', 'Request priority')}
            </a>
          )}
        </div>
      </div>
    </li>
  );
};
