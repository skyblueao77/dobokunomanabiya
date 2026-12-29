import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  getSubjectMeta,
  getSubjectName,
  getUnitExerciseProgress,
  getUnitLevelLabel,
  getUnitStepLabel,
  getUnitSubtitle,
  getUnitTags,
  getUnitTitle,
  type LearningUnit,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import { type StudyProgress } from '../utils/storage';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { PhraseText } from './PhraseText';
import { UnitPreviewGraphic } from './UnitPreviewGraphic';

interface PortalUnitCardProps {
  unit: LearningUnit;
  indexNumber: number;
  progress: StudyProgress;
  isPrimaryAction?: boolean;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId) => void;
}

/**
 * 技術ハンドブック目録形式の単元インデックス行（01〜17 の番号アンカー + 1px 罫線区切り）。
 */
export const PortalUnitCard: React.FC<PortalUnitCardProps> = ({
  unit,
  indexNumber,
  progress,
  isPrimaryAction = false,
  onSelectSubject,
  onOpenUnit,
}) => {
  const { locale, isEn, t } = useI18n();
  const subject = getSubjectMeta(unit.subjectId);
  const isCourse = unit.chapterCount > 1;
  const isDone = progress.completedUnits.includes(unit.id);
  const unitEx = getUnitExerciseProgress(unit.id, progress);
  const allExSolved = unitEx.total > 0 && unitEx.solved === unitEx.total;
  const unitHref = buildRoutePath(unit.id, 'all', '', locale);
  const unitTitle = getUnitTitle(unit, locale);
  const unitSubtitle = getUnitSubtitle(unit, locale);
  const unitTags = getUnitTags(unit, locale);
  const unitStepLabel = getUnitStepLabel(unit, locale);
  const formattedIndex = String(indexNumber).padStart(2, '0');

  return (
    <article
      data-subject-theme={subject.themeKey}
      className={`unit-card-wrapper${isCourse ? ' unit-card-course' : ''} px-3 py-3 sm:px-4 sm:py-3.5 grid grid-cols-[2.25rem_minmax(0,1fr)] md:grid-cols-[2.75rem_5.5rem_minmax(0,1fr)_auto] gap-x-3 gap-y-2 md:gap-x-4 items-start md:items-center`}
    >
      {/* 列1: 番号アンカー (01〜17) */}
      <div className="flex flex-col items-start gap-1 pt-0.5 md:pt-0">
        <span
          aria-hidden="true"
          className="font-mono-num text-xs sm:text-sm font-semibold text-[var(--text-muted)] tracking-tight"
        >
          {formattedIndex}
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

      {/* 列2: ミニ概念図解（デスクトップのみ、枠背景なし・製図線のみ） */}
      <div className="hidden md:flex items-center justify-center w-[5.5rem] h-11 shrink-0 border border-[var(--border-subtle)] bg-[var(--surface-page)] px-1">
        <UnitPreviewGraphic previewKind={unit.previewKind} themeKey={subject.themeKey} />
      </div>

      {/* 列3: 単元見出し・説明・静かなメタ情報 */}
      <div className="min-w-0 space-y-1">
        <h3 className="text-[15px] sm:text-base font-semibold leading-snug text-[var(--text-primary)]">
          <a
            href={unitHref}
            onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id))}
            className="card-link hover:underline"
          >
            <PhraseText text={unitTitle} />
          </a>
        </h3>

        <p className="text-[13px] sm:text-sm app-text-muted leading-snug sm:leading-normal prose-measure max-md:line-clamp-2">
          {unitSubtitle}
        </p>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5 text-[11px] sm:text-xs app-text-muted">
          <a
            href={buildRoutePath('home', subject.id, '', locale)}
            onClick={(e) => handleSpaLinkClick(e, () => onSelectSubject(subject.id))}
            className="font-semibold text-[var(--subj-text,var(--text-primary))] hover:underline"
          >
            {getSubjectName(subject, locale)}
          </a>
          <span aria-hidden="true" className="text-[var(--border-control)]">·</span>
          <span>
            {isCourse
              ? isEn
                ? `Course (${unit.chapterCount} ch)`
                : `体系コース・全${unit.chapterCount}章`
              : isEn
                ? `Simulator (${unitStepLabel})`
                : `単発・${unitStepLabel}`}
          </span>
          <span aria-hidden="true" className="text-[var(--border-control)]">·</span>
          <span>{getUnitLevelLabel(unit.level, locale)}</span>
          {unitTags.length > 0 && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--border-control)]">·</span>
              <span className="hidden sm:inline truncate">
                {unitTags.slice(0, 2).join(isEn ? ', ' : '、')}
              </span>
            </>
          )}
        </div>
      </div>

      {/* 列4: 数値統計と開くアクション（tabular-nums 右揃え） */}
      <div className="col-start-2 md:col-start-auto flex flex-wrap md:flex-nowrap items-center justify-between md:justify-end gap-3 md:gap-5 pt-1 md:pt-0 border-t border-[var(--border-subtle)]/60 md:border-t-0 shrink-0">
        <div className="flex items-center md:flex-col md:items-end gap-3 md:gap-0.5 text-xs font-mono-num shrink-0">
          <span
            className={`whitespace-nowrap ${
              allExSolved
                ? 'font-semibold text-[var(--diagram-emerald)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {t('演習', 'Ex.')} {unitEx.solved}/{unitEx.total}
          </span>
          <span className="app-text-muted whitespace-nowrap">
            {isEn ? `${unit.estimatedMinutes} min` : `約 ${unit.estimatedMinutes}分`}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
            isPrimaryAction
              ? 'bg-[var(--accent-color)] text-white dark:text-[#14171a]'
              : 'border border-[var(--border-control)] bg-[var(--surface-card)] text-[var(--text-primary)]'
          }`}
        >
          <span>{isCourse ? t('章を開く', 'Open course') : t('開く', 'Open')}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
};
