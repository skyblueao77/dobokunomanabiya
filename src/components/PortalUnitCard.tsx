import React from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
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
import { SubjectBadgeIcon } from './SubjectBadgeIcon';
import { UnitPreviewGraphic } from './UnitPreviewGraphic';

interface PortalUnitCardProps {
  unit: LearningUnit;
  progress: StudyProgress;
  isPrimaryAction?: boolean;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId) => void;
}

export const PortalUnitCard: React.FC<PortalUnitCardProps> = ({
  unit,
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

  return (
    <article
      data-subject-theme={subject.themeKey}
      className={`unit-card-wrapper${isCourse ? ' unit-card-course' : ''} app-surface rounded-xl p-3 sm:p-4 shadow-sm flex flex-col justify-between gap-2 sm:gap-2.5`}
    >
      {/* 領域1: 概念図解プレビュー & 科目/進捗メタ */}
      <header className="space-y-1.5 sm:space-y-2">
        <UnitPreviewGraphic previewKind={unit.previewKind} themeKey={subject.themeKey} />
        <div className="unit-card-meta-row text-[11px] sm:text-xs">
          <a
            href={buildRoutePath('home', subject.id, '', locale)}
            onClick={(e) => handleSpaLinkClick(e, () => onSelectSubject(subject.id))}
            className="subject-pill inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold hover:underline truncate"
          >
            <SubjectBadgeIcon iconKey={subject.iconKey} className="h-3 w-3 shrink-0" />
            <span>{getSubjectName(subject, locale)}</span>
          </a>

          <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
            <span className="app-surface-subtle rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] font-medium whitespace-nowrap">
              {getUnitLevelLabel(unit.level, locale)}
            </span>
            <span
              className={`rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] font-mono-num font-semibold whitespace-nowrap ${
                allExSolved
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35'
                  : 'app-surface-subtle app-text-muted'
              }`}
            >
              {t('演習', 'Ex.')} {unitEx.solved}/{unitEx.total}
            </span>
            {isDone && (
              <span
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap"
                title={t('単元完了済み', 'Unit completed')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="visually-hidden">{t('学習済み', 'Completed')}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {/* 領域2: 見出し（Stretched Link によりカード全面クリック対応） */}
      <h3 className="text-[15px] sm:text-base font-bold leading-snug">
        <a
          href={unitHref}
          onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(unit.id))}
          className="card-link hover:underline"
        >
          <PhraseText text={unitTitle} />
        </a>
      </h3>

      {/* 領域3: 説明文 & 落ち着いた副次タグ */}
      <div className="space-y-1.5 sm:space-y-2">
        <p className="text-[13px] sm:text-xs app-text-muted leading-snug sm:leading-relaxed max-md:line-clamp-2">
          {unitSubtitle}
        </p>
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
              isCourse
                ? 'bg-indigo-500/12 text-indigo-800 dark:text-indigo-200 border border-indigo-500/30'
                : 'app-surface-subtle app-text-muted'
            }`}
          >
            {isCourse
              ? isEn
                ? `Course · ${unit.chapterCount} ch`
                : `体系コース・全${unit.chapterCount}章`
              : isEn
                ? `Simulator · ${unitStepLabel}`
                : `単発・${unitStepLabel}`}
          </span>
          {unitTags.map((tag, tagIdx) => (
            <span
              key={tag}
              className={`rounded px-1.5 py-0.5 text-[11px] app-text-muted bg-[var(--surface-subtle)]/70${
                tagIdx >= 2 ? ' unit-tag-extra' : ''
              }`}
            >
              {tag}
            </span>
          ))}
          {unitTags.length > 2 && (
            <span className="unit-tag-overflow-count rounded px-1 py-0.5 text-[11px] font-mono-num app-text-muted">
              +{unitTags.length - 2}
            </span>
          )}
        </div>
      </div>

      {/* 領域4: フッター（所要時間 + 控えめCTA／推奨のみ強調） */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] self-end">
        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs app-text-muted font-mono-num">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {isEn
              ? `Est. ${unit.estimatedMinutes} min`
              : `目安 ${unit.estimatedMinutes}分`}
          </span>
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1 text-xs font-semibold transition-colors ${
            isPrimaryAction
              ? 'bg-blue-700 text-white'
              : 'border border-[var(--border-control)] bg-[var(--surface-card)] text-[var(--text-primary)]'
          }`}
        >
          <span>
            {isCourse
              ? t('コースを開く', 'Open Course')
              : t('開く', 'Open')}
          </span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </footer>
    </article>
  );
};
