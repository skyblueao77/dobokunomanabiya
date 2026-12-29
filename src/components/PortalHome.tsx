import React, { useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { getPortalHomeUiCatalog } from '../data/seoHomeUiData';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectDescription,
  getSubjectMeta,
  getSubjectName,
  getTotalExerciseProgress,
  getUnitSubtitle,
  getUnitTags,
  getUnitTitle,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import { buildRoutePath, getNextTabIndex, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { type StudyProgress } from '../utils/storage';
import { type FeedbackContext } from '../utils/feedback';
import { PhraseText } from './PhraseText';
import { PortalUnitCard } from './PortalUnitCard';

type QuickFilterMode = 'all' | 'beginner' | 'incomplete';
type SortMode = 'catalog' | 'recommended';

interface PortalHomeProps {
  progress: StudyProgress;
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId) => void;
  onOpenReference?: () => void;
  onOpenFeedback?: (contextOverride?: Partial<FeedbackContext>) => void;
}

export const PortalHome: React.FC<PortalHomeProps> = ({
  progress,
  selectedSubject,
  onSelectSubject,
  onOpenUnit,
  onOpenReference,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const seoHomeCatalog = getPortalHomeUiCatalog(locale);

  const [query, setQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('catalog');
  const tabBaseId = useId();
  const tabRefs = useRef<Partial<Record<SubjectId, HTMLButtonElement | null>>>({});

  // Fixed catalog index numbers (01..17) so every unit keeps a stable handbook anchor across filters
  const unitIndexMap = useMemo(() => {
    const map = new Map<UnitId, number>();
    let n = 1;
    for (const subject of SUBJECTS) {
      for (const unit of LEARNING_UNITS) {
        if (unit.subjectId === subject.id) {
          map.set(unit.id, n++);
        }
      }
    }
    return map;
  }, []);

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = LEARNING_UNITS.filter((unit) => {
      const subjectMatch = selectedSubject === 'all' || unit.subjectId === selectedSubject;
      if (!subjectMatch) return false;
      if (quickFilter === 'beginner' && unit.level !== '基礎') {
        return false;
      }
      if (quickFilter === 'incomplete' && progress.completedUnits.includes(unit.id)) {
        return false;
      }
      if (!q) return true;
      const unitTitle = getUnitTitle(unit, locale).toLowerCase();
      const unitSubtitle = getUnitSubtitle(unit, locale).toLowerCase();
      const unitTags = getUnitTags(unit, locale);
      return (
        unitTitle.includes(q) ||
        unitSubtitle.includes(q) ||
        unitTags.some((tag) => tag.toLowerCase().includes(q))
      );
    });

    if (sortMode === 'recommended') {
      return [...matched].sort((a, b) => a.recommendedOrder - b.recommendedOrder);
    }
    return matched;
  }, [selectedSubject, query, quickFilter, sortMode, progress.completedUnits, locale]);

  const completionRatio = Math.round(
    (progress.completedUnits.length / LEARNING_UNITS.length) * 100
  );
  const totalChapters = useMemo(
    () => LEARNING_UNITS.reduce((acc, unit) => acc + unit.chapterCount, 0),
    []
  );
  const totalExercises = useMemo(() => getTotalExerciseProgress(progress), [progress]);
  const exerciseRatio =
    totalExercises.total > 0
      ? Math.round((totalExercises.solved / totalExercises.total) * 100)
      : 0;

  const tabs: { id: SubjectId; label: string }[] = [
    { id: 'all', label: `${t('すべて', 'All')} (${LEARNING_UNITS.length})` },
    ...SUBJECTS.map((s) => ({
      id: s.id,
      label: `${getSubjectName(s, locale)} (${LEARNING_UNITS.filter((u) => u.subjectId === s.id).length})`,
    })),
  ];

  const handleSubjectTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const nextIndex = getNextTabIndex(e.key, index, tabs.length);
    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = tabs[nextIndex];
      const el = tabRefs.current[nextTab.id];
      if (el) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        el.focus();
      }
    }
  };

  const handleTabClick = (tabId: SubjectId) => {
    onSelectSubject(tabId);
    tabRefs.current[tabId]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const selectedSubjectInfo = selectedSubject === 'all' ? null : getSubjectMeta(selectedSubject);
  const activeSubjectMeta =
    selectedSubject === 'all'
      ? null
      : (
          seoHomeCatalog.subjects as Record<
            string,
            (typeof seoHomeCatalog.subjects)['structural'] | undefined
          >
        )[selectedSubject];

  const starterUnit = LEARNING_UNITS.find((u) => u.id === 'beam-sfd-bmd') ?? LEARNING_UNITS[0];
  const mohrUnit = LEARNING_UNITS.find((u) => u.id === 'mohr-circle');
  const hasStudyHistory = Boolean(
    progress.lastVisitedUnit &&
      (progress.completedUnits.length > 0 || totalExercises.solved > 0)
  );
  const primaryUnitId: UnitId = hasStudyHistory
    ? progress.lastVisitedUnit!
    : starterUnit.id;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Swiss Handbook Masthead + 直結導線 + 進捗台帳 */}
      <section
        data-subject-theme={selectedSubjectInfo?.themeKey}
        className="app-hero-blueprint border-b border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-3 sm:px-5 sm:py-5 lg:px-6 lg:py-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-4 lg:gap-6 items-start">
          <div className="space-y-2 sm:space-y-2.5 min-w-0">
            <h1
              id="main-content"
              tabIndex={-1}
              className="portal-hero-h1 text-[var(--text-primary)] outline-none"
            >
              <PhraseText
                text={
                  activeSubjectMeta?.h1 ??
                  (selectedSubjectInfo
                    ? isEn
                      ? `${selectedSubjectInfo.englishName}`
                      : `${selectedSubjectInfo.name}`
                    : seoHomeCatalog.home.h1)
                }
              />
            </h1>

            <p className="text-sm sm:text-base app-text-muted leading-relaxed max-w-[48rem] [word-break:auto-phrase] max-md:line-clamp-2">
              {activeSubjectMeta?.lead ??
                (selectedSubjectInfo
                  ? getSubjectDescription(selectedSubjectInfo, locale)
                  : seoHomeCatalog.home.lead)}
            </p>

            {/* 符号規約・収録規模（装飾ピルを使わないプレーンテキスト行） */}
            <p className="text-xs app-text-muted flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num">
              {(!selectedSubjectInfo || selectedSubjectInfo.id === 'soil') && (
                <span className="whitespace-nowrap">{t('土質力学: 圧縮正 (+)', 'Soil: compression (+)')}</span>
              )}
              {(!selectedSubjectInfo || selectedSubjectInfo.id === 'structural') && (
                <span className="whitespace-nowrap">{t('BMD: 下側引張正', 'BMD: tension-side (+)')}</span>
              )}
              {selectedSubjectInfo?.id === 'hydraulics' && (
                <span className="max-w-full">{t('水理学: g = 9.80665 m/s²・下り勾配正', 'Hydraulics: g = 9.80665 m/s² · downward (+)')}</span>
              )}
              {selectedSubjectInfo?.id === 'math-programming' && (
                <span className="max-w-full">{t('数理計画: 双対性・凸最適化・感度分析', 'Optimization: duality · convexity · sensitivity')}</span>
              )}
              <span className="max-w-full">
                {selectedSubjectInfo
                  ? isEn
                    ? `${LEARNING_UNITS.filter((u) => u.subjectId === selectedSubjectInfo.id).length} units`
                    : `${LEARNING_UNITS.filter((u) => u.subjectId === selectedSubjectInfo.id).length} 単元`
                  : isEn
                    ? `${LEARNING_UNITS.length} units · ${totalChapters} chapters · ${totalExercises.total} exercises`
                    : `全 ${LEARNING_UNITS.length} 単元・${totalChapters} 章・演習 ${totalExercises.total} 問`}
              </span>
            </p>

            {/* ファーストビュー直結アクション（代表シミュレーターへ直接遷移） */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={buildRoutePath(primaryUnitId, 'all', '', locale)}
                onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(primaryUnitId))}
                className="interactive-btn inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-color)] text-white dark:text-[#14171a] border border-[var(--accent-color)] px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <span>
                  {hasStudyHistory
                    ? t('前回の単元を開く', 'Open last unit')
                    : t('単純梁の SFD・BMD を開く', 'Open beam SFD/BMD')}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              {mohrUnit && (
                <a
                  href={buildRoutePath(mohrUnit.id, 'all', '', locale)}
                  onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(mohrUnit.id))}
                  className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  <span>{t('モールの応力円', "Mohr's circle")}</span>
                </a>
              )}
              <a
                href={buildRoutePath('reference', 'all', '', locale)}
                onClick={
                  onOpenReference
                    ? (e) => handleSpaLinkClick(e, onOpenReference)
                    : undefined
                }
                className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-color)] hover:underline px-1.5 py-2 whitespace-nowrap"
              >
                <span>{t('公式・単位換算', 'Formulas & units')}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* 進捗台帳（1px 左罫線区切り・tabular-nums） */}
          <div className="border-t lg:border-t-0 lg:border-s border-[var(--border-subtle)] pt-3 lg:pt-0 lg:ps-5 space-y-2.5 sm:space-y-3">
            <p className="text-xs font-semibold text-[var(--text-primary)] hidden lg:block">
              {t('学習進捗（ブラウザ保存）', 'Local progress')}
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between text-xs gap-1.5">
                  <span className="truncate app-text-muted">
                    {selectedSubjectInfo
                      ? t('完了単元（全科目）', 'Units completed (all)')
                      : t('完了単元', 'Units completed')}
                  </span>
                  <span className="font-mono-num font-semibold shrink-0 text-[var(--text-primary)]">
                    {progress.completedUnits.length}/{LEARNING_UNITS.length}
                    <span className="hidden sm:inline app-text-muted font-normal"> ({completionRatio}%)</span>
                  </span>
                </div>
                <progress
                  value={progress.completedUnits.length}
                  max={LEARNING_UNITS.length}
                  aria-label={t('完了単元の進捗', 'Units completed progress')}
                  className="w-full h-1.5"
                />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between text-xs gap-1.5">
                  <span className="truncate app-text-muted">
                    {selectedSubjectInfo
                      ? t('解答済み演習（全科目）', 'Exercises solved (all)')
                      : t('解答済み演習', 'Exercises solved')}
                  </span>
                  <span className="font-mono-num font-semibold shrink-0 text-[var(--text-primary)]">
                    {totalExercises.solved}/{totalExercises.total}
                    <span className="hidden sm:inline app-text-muted font-normal"> ({exerciseRatio}%)</span>
                  </span>
                </div>
                <progress
                  value={totalExercises.solved}
                  max={totalExercises.total}
                  aria-label={t('全演習問題の達成進捗', 'Total exercises solved progress')}
                  className="w-full h-1.5"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 科目フィルタータブ & 検索・絞り込み */}
      <section className="space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] pb-1.5 sm:pb-2">
          <div role="tablist" aria-label={t('土木科目フィルター', 'Subject filter')} className="tab-scroller">
            {tabs.map((tab, idx) => {
              const isSelected = selectedSubject === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`${tabBaseId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleTabClick(tab.id)}
                  onKeyDown={(e) => handleSubjectTabKeyDown(e, idx)}
                  className="tab-item px-3 sm:px-3.5 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <search aria-label={t('単元検索', 'Search units')} className="relative w-full sm:w-64">
            <label htmlFor="unit-search" className="visually-hidden">
              {t('単元・キーワード検索', 'Search units and keywords')}
            </label>
            <Search
              className="h-4 w-4 app-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="unit-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('単元・公式を検索…', 'Search units & formulas…')}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="app-surface w-full rounded-md pl-9 pr-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm"
            />
          </search>
        </div>

        {/* 状態トグル・並び順・表示件数 */}
        <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-1.5 md:gap-2.5">
          <div
            className="chip-scroller no-scrollbar items-center"
            role="group"
            aria-label={t('学習レベル絞り込み', 'Filter by difficulty level')}
          >
            {(
              [
                { id: 'all', label: t('すべて', 'All') },
                { id: 'beginner', label: t('基礎単元', 'Fundamentals') },
                { id: 'incomplete', label: t('未完了', 'Incomplete') },
              ] as const
            ).map((chip) => {
              const active = quickFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(chip.id)}
                  className={`interactive-btn shrink-0 snap-start rounded-full px-3.5 py-2 md:px-3 md:py-1 min-h-[44px] md:min-h-0 text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                      : 'app-surface-subtle'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={sortMode === 'recommended'}
              onClick={() =>
                setSortMode((prev) => (prev === 'catalog' ? 'recommended' : 'catalog'))
              }
              className={`interactive-btn shrink-0 snap-start rounded-full px-3.5 py-2 md:px-3 md:py-1 min-h-[44px] md:min-h-0 text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                sortMode === 'recommended'
                  ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                  : 'app-surface'
              }`}
            >
              {sortMode === 'recommended'
                ? t('並び順: 推奨順', 'Sort: Recommended')
                : t('並び順: 種別順', 'Sort: By type')}
            </button>
          </div>

          <p role="status" aria-live="polite" className="text-xs app-text-muted font-mono-num">
            {isEn ? (
              <>
                Showing <span className="font-semibold text-[var(--text-primary)]">{filteredUnits.length}</span>{' '}
                {filteredUnits.length === 1 ? 'unit' : 'units'}
                {query.trim() ? ` (query: "${query.trim()}")` : ''}
              </>
            ) : (
              <>
                表示中: <span className="font-semibold text-[var(--text-primary)]">{filteredUnits.length}</span> 件
                {query.trim() ? `（「${query.trim()}」）` : ''}
              </>
            )}
          </p>
        </div>

        {/* 単元目録（番号アンカー 01〜17 + 1px 罫線インデックス） */}
        <div role="tabpanel" aria-labelledby={`${tabBaseId}-tab-${selectedSubject}`}>
          {filteredUnits.length === 0 ? (
            <div className="app-surface p-8 text-center text-sm app-text-muted space-y-3">
              <p>
                {t(
                  '条件に一致する単元がありません。検索語または絞り込み条件を変更してください。',
                  'No matching units found. Clear or adjust the search query or filters.'
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setQuickFilter('all');
                }}
                className="interactive-btn app-surface rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('絞り込みを解除', 'Clear filters')}
              </button>
            </div>
          ) : (() => {
            const renderRow = (unit: (typeof filteredUnits)[number], fallbackIdx: number) => (
              <PortalUnitCard
                key={unit.id}
                unit={unit}
                indexNumber={unitIndexMap.get(unit.id) ?? fallbackIdx + 1}
                progress={progress}
                isPrimaryAction={unit.id === primaryUnitId}
                onSelectSubject={onSelectSubject}
                onOpenUnit={onOpenUnit}
              />
            );

            const formatMinutesRange = (items: readonly (typeof LEARNING_UNITS)[number][]) => {
              if (items.length === 0) return '';
              let min = items[0].estimatedMinutes;
              let max = min;
              for (const item of items) {
                if (item.estimatedMinutes < min) min = item.estimatedMinutes;
                if (item.estimatedMinutes > max) max = item.estimatedMinutes;
              }
              if (min === max) {
                return isEn ? `${min} min` : `${min}分`;
              }
              return isEn ? `${min}–${max} min` : `${min}〜${max}分`;
            };
            const standaloneRangeLabel = formatMinutesRange(
              LEARNING_UNITS.filter((u) => u.chapterCount <= 1)
            );
            const courseRangeLabel = formatMinutesRange(
              LEARNING_UNITS.filter((u) => u.chapterCount > 1)
            );

            const renderTieredGroups = (units: typeof filteredUnits, showSingleHeader: boolean) => {
              const standalone = units.filter((u) => u.chapterCount <= 1);
              const courses = units.filter((u) => u.chapterCount > 1);
              const hasBoth = standalone.length > 0 && courses.length > 0;
              if (!hasBoth && !showSingleHeader) {
                return (
                  <div className="unit-grid border-x border-[var(--border-subtle)]">
                    {units.map(renderRow)}
                  </div>
                );
              }
              return (
                <div className="space-y-3">
                  {standalone.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold app-text-muted pb-1.5">
                        {t(
                          `単発シミュレーター（${standaloneRangeLabel}）`,
                          `Standalone simulators (${standaloneRangeLabel})`
                        )}
                      </p>
                      <div className="unit-grid border-x border-[var(--border-subtle)]">
                        {standalone.map(renderRow)}
                      </div>
                    </div>
                  )}
                  {courses.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[var(--subj-text,var(--text-primary))] pb-1.5">
                        {t(
                          `体系コース（複数章・${courseRangeLabel}）`,
                          `Multi-chapter courses (${courseRangeLabel})`
                        )}
                      </p>
                      <div className="unit-grid border-x border-[var(--border-subtle)]">
                        {courses.map(renderRow)}
                      </div>
                    </div>
                  )}
                </div>
              );
            };

            if (selectedSubject === 'all' && sortMode === 'catalog') {
              return (
                <div className="space-y-6 sm:space-y-8">
                  {SUBJECTS.map((subject, subjectIdx) => {
                    const groupUnits = filteredUnits.filter((u) => u.subjectId === subject.id);
                    if (groupUnits.length === 0) return null;
                    const headingId = `${tabBaseId}-subject-heading-${subject.id}`;
                    const subjectHref = buildRoutePath('home', subject.id, '', locale);
                    return (
                      <section
                        key={subject.id}
                        aria-labelledby={headingId}
                        data-subject-theme={subject.themeKey}
                        className="space-y-2"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-[var(--text-primary)] pt-2 pb-1">
                          <h2
                            id={headingId}
                            className="text-base sm:text-xl font-semibold inline-flex items-baseline gap-2.5 text-[var(--text-primary)]"
                          >
                            <span className="font-mono-num text-xs sm:text-sm app-text-muted">
                              {String(subjectIdx + 1).padStart(2, '0')}
                            </span>
                            <span>{getSubjectName(subject, locale)}</span>
                            <span className="text-xs font-mono-num font-normal app-text-muted">
                              {isEn ? `${groupUnits.length} units` : `${groupUnits.length} 単元`}
                            </span>
                          </h2>
                          <a
                            href={subjectHref}
                            onClick={(e) => handleSpaLinkClick(e, () => onSelectSubject(subject.id))}
                            className="text-xs font-semibold text-[var(--subj-text,var(--accent-color))] hover:underline inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 -my-2 sm:my-0"
                          >
                            <span>
                              {isEn
                                ? `${subject.enShortName} overview`
                                : `${subject.name}の一覧`}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                        {renderTieredGroups(groupUnits, groupUnits.some((u) => u.chapterCount > 1))}
                      </section>
                    );
                  })}
                </div>
              );
            }

            const sectionHeading =
              selectedSubjectInfo
                ? isEn
                  ? `${selectedSubjectInfo.englishName} (${filteredUnits.length} units)`
                  : `${selectedSubjectInfo.name}（${filteredUnits.length} 単元）`
                : isEn
                  ? `Recommended sequence (${filteredUnits.length} units)`
                  : `推奨順の単元一覧（${filteredUnits.length} 単元）`;

            return (
              <section aria-labelledby={`${tabBaseId}-active-grid-heading`} className="space-y-3">
                <h2
                  id={`${tabBaseId}-active-grid-heading`}
                  className="text-lg sm:text-xl font-semibold text-[var(--text-primary)] border-t-2 border-[var(--text-primary)] pt-2"
                >
                  {sectionHeading}
                </h2>
                {sortMode === 'recommended' ? (
                  <div className="unit-grid border-x border-[var(--border-subtle)]">
                    {filteredUnits.map(renderRow)}
                  </div>
                ) : (
                  renderTieredGroups(filteredUnits, true)
                )}
              </section>
            );
          })()}
        </div>
      </section>

      {/* 誤り報告・単元リクエスト欄（フラットな罫線構成） */}
      {onOpenFeedback && (
        <section
          aria-labelledby="portal-feedback-heading"
          className="border-t-2 border-[var(--border-subtle)] pt-4 sm:pt-5 flex flex-col md:flex-row md:items-center justify-between gap-4 deferred-section"
        >
          <div className="space-y-1 max-w-[50rem] [word-break:auto-phrase]">
            <h2 id="portal-feedback-heading" className="text-base sm:text-lg font-semibold">
              {t(
                '誤りの報告・追加単元のリクエスト',
                'Report errors or request units'
              )}
            </h2>
            <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
              {t(
                '数式・符号規約・解説・図表の誤りや、コンクリート工学・測量学・交通工学などの追加希望をログイン不要で送信できます。',
                'Report formula typos, sign-convention discrepancies, or diagram issues, or request topics such as concrete, surveying, or transportation without logging in.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenFeedback({ category: 'formula' })}
              className="interactive-btn app-surface rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {t('誤りを報告する', 'Report error')}
            </button>
            <button
              type="button"
              onClick={() => onOpenFeedback({ category: 'request' })}
              className="interactive-btn rounded-md bg-[var(--accent-color)] text-white dark:text-[#14171a] border border-[var(--accent-color)] px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {t('単元をリクエスト', 'Request unit')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
