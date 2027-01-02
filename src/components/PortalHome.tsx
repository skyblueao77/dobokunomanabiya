import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ListChecks,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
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
  type ConcreteSubjectId,
  type LearningUnit,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import {
  SYLLABUS_ENTRIES,
  numberSyllabusForSubject,
  type NumberedSyllabusItem,
} from '../data/syllabusCatalog';
import { buildRoutePath, getNextTabIndex, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { type StudyProgress } from '../utils/storage';
import { type FeedbackContext } from '../utils/feedback';
import { PhraseText } from './PhraseText';
import { PlannedSyllabusRow, PortalUnitCard } from './PortalUnitCard';

type QuickFilterMode = 'all' | 'beginner' | 'incomplete';
type SortMode = 'catalog' | 'recommended';

interface PortalHomeProps {
  progress: StudyProgress;
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId, search?: string) => void;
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
  const [filtersOpen, setFiltersOpen] = useState(false);

  const tabBaseId = useId();
  const filterPanelId = useId();
  const tabRefs = useRef<Partial<Record<SubjectId, HTMLButtonElement | null>>>({});

  const unitMap = useMemo(() => {
    const map = new Map<UnitId, LearningUnit>();
    for (const unit of LEARNING_UNITS) {
      map.set(unit.id, unit);
    }
    return map;
  }, []);

  const resolvePublishedMeta = useCallback(
    (unitId: UnitId) => {
      const unit = unitMap.get(unitId);
      if (!unit) return undefined;
      return {
        title: getUnitTitle(unit, locale),
        description: getUnitSubtitle(unit, locale),
      };
    },
    [unitMap, locale]
  );

  // Build dynamically numbered syllabus per subject BEFORE filtering so chapter numbers stay stable
  const syllabusBySubject = useMemo(() => {
    const map = new Map<ConcreteSubjectId, NumberedSyllabusItem[]>();
    for (const subject of SUBJECTS) {
      map.set(
        subject.id,
        numberSyllabusForSubject(SYLLABUS_ENTRIES, subject.id, resolvePublishedMeta, locale)
      );
    }
    return map;
  }, [resolvePublishedMeta, locale]);

  const normalizedQuery = query.trim().toLowerCase();
  const isFilteringPublishedOnly =
    quickFilter !== 'all' || sortMode === 'recommended';
  const activeAdvancedFilterCount =
    (quickFilter !== 'all' ? 1 : 0) + (sortMode !== 'catalog' ? 1 : 0);

  const matchesItem = useCallback(
    (item: NumberedSyllabusItem): boolean => {
      if (item.isPublished && item.entry.unitId) {
        const unit = unitMap.get(item.entry.unitId);
        if (!unit) return false;
        if (
          quickFilter === 'beginner' &&
          unit.level !== '基礎' &&
          !unit.stepLabel.startsWith('Step 1')
        ) {
          return false;
        }
        if (quickFilter === 'incomplete' && progress.completedUnits.includes(unit.id)) {
          return false;
        }
        if (!normalizedQuery) return true;
        const jaTags = getUnitTags(unit, 'ja');
        const enTags = getUnitTags(unit, 'en');
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery) ||
          getUnitTitle(unit, 'ja').toLowerCase().includes(normalizedQuery) ||
          getUnitTitle(unit, 'en').toLowerCase().includes(normalizedQuery) ||
          getUnitSubtitle(unit, 'ja').toLowerCase().includes(normalizedQuery) ||
          getUnitSubtitle(unit, 'en').toLowerCase().includes(normalizedQuery) ||
          jaTags.some((tag) => tag.toLowerCase().includes(normalizedQuery)) ||
          enTags.some((tag) => tag.toLowerCase().includes(normalizedQuery)) ||
          Boolean(
            item.entry.chapters?.some(
              (ch) =>
                ch.titleJa.toLowerCase().includes(normalizedQuery) ||
                ch.titleEn.toLowerCase().includes(normalizedQuery)
            )
          )
        );
      }

      // Planned entry: hidden under beginner / incomplete / recommended modes
      if (isFilteringPublishedOnly) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        (item.entry.titleJa ?? '').toLowerCase().includes(normalizedQuery) ||
        (item.entry.titleEn ?? '').toLowerCase().includes(normalizedQuery) ||
        (item.entry.shortDescJa ?? '').toLowerCase().includes(normalizedQuery) ||
        (item.entry.shortDescEn ?? '').toLowerCase().includes(normalizedQuery)
      );
    },
    [
      unitMap,
      quickFilter,
      progress.completedUnits,
      normalizedQuery,
      isFilteringPublishedOnly,
    ]
  );

  const visibleSubjects = useMemo(
    () =>
      selectedSubject === 'all'
        ? SUBJECTS
        : SUBJECTS.filter((s) => s.id === selectedSubject),
    [selectedSubject]
  );

  // Flattened filtered items (published prioritized before planned when searching)
  const { filteredPublished, filteredPlanned } = useMemo(() => {
    const pub: NumberedSyllabusItem[] = [];
    const plan: NumberedSyllabusItem[] = [];
    for (const subject of visibleSubjects) {
      const items = syllabusBySubject.get(subject.id) ?? [];
      for (const item of items) {
        if (!matchesItem(item)) continue;
        if (item.isPublished) {
          pub.push(item);
        } else {
          plan.push(item);
        }
      }
    }
    if (sortMode === 'recommended') {
      pub.sort((a, b) => {
        const ua = a.entry.unitId ? unitMap.get(a.entry.unitId) : undefined;
        const ub = b.entry.unitId ? unitMap.get(b.entry.unitId) : undefined;
        return (ua?.recommendedOrder ?? 999) - (ub?.recommendedOrder ?? 999);
      });
    }
    return { filteredPublished: pub, filteredPlanned: plan };
  }, [visibleSubjects, syllabusBySubject, matchesItem, sortMode, unitMap]);

  const totalExercises = useMemo(() => getTotalExerciseProgress(progress), [progress]);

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

  const handleRequestPriority = useCallback(
    (title: string) => {
      if (!onOpenFeedback) return;
      const requestSearch = `?feedback=request&topic=${encodeURIComponent(title)}`;
      onOpenFeedback({
        category: 'request',
        unitId: null,
        unitTitle: title,
        locationHint: title,
        targetPath: buildRoutePath('home', selectedSubject, requestSearch, locale),
      });
    },
    [onOpenFeedback, selectedSubject, locale]
  );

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

  const subjectUnits = useMemo(
    () =>
      selectedSubject === 'all'
        ? LEARNING_UNITS
        : LEARNING_UNITS.filter((u) => u.subjectId === selectedSubject),
    [selectedSubject]
  );
  const starterUnit =
    subjectUnits.find((u) => u.id === 'beam-sfd-bmd') ??
    subjectUnits[0] ??
    LEARNING_UNITS[0];
  const lastVisitedInScope = Boolean(
    progress.lastVisitedUnit &&
      (selectedSubject === 'all' ||
        unitMap.get(progress.lastVisitedUnit)?.subjectId === selectedSubject)
  );
  const hasStudyHistory = Boolean(
    lastVisitedInScope &&
      (progress.completedUnits.length > 0 || totalExercises.solved > 0)
  );
  const primaryUnitId: UnitId = hasStudyHistory
    ? progress.lastVisitedUnit!
    : starterUnit.id;

  const { totalMissedCount, firstMissedUnitId } = useMemo(() => {
    let count = 0;
    let firstUnit: UnitId | null = null;
    for (const unit of subjectUnits) {
      const missed = progress.missedExercisesByUnit?.[unit.id];
      if (missed && missed.length > 0) {
        count += missed.length;
        if (!firstUnit) firstUnit = unit.id;
      }
    }
    return { totalMissedCount: count, firstMissedUnitId: firstUnit };
  }, [subjectUnits, progress.missedExercisesByUnit]);

  const renderSyllabusItem = (item: NumberedSyllabusItem) => {
    if (item.isPublished && item.entry.unitId) {
      const unit = unitMap.get(item.entry.unitId);
      if (!unit) return null;
      return (
        <PortalUnitCard
          key={item.entry.id}
          unit={unit}
          title={item.title}
          description={item.description}
          chapterNumber={item.chapterNumber}
          chapters={item.entry.chapters}
          progress={progress}
          onOpenUnit={onOpenUnit}
        />
      );
    }
    return (
      <PlannedSyllabusRow
        key={item.entry.id}
        title={item.title}
        description={item.description}
        chapterNumber={item.chapterNumber}
        subjectId={item.entry.subjectId}
        onRequestPriority={onOpenFeedback ? handleRequestPriority : undefined}
      />
    );
  };

  const hasSearchOrFilter =
    normalizedQuery.length > 0 || quickFilter !== 'all' || sortMode !== 'catalog';

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Drafting-Note Hero + 3 Purpose-Driven Entry Links */}
      <section
        data-subject-theme={selectedSubjectInfo?.themeKey}
        className="app-hero-blueprint border-b border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-3 sm:px-5 sm:py-4 lg:px-6 lg:py-5"
      >
        <div className="space-y-2 sm:space-y-2.5 max-w-[54rem]">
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
                    ? selectedSubjectInfo.englishName
                    : selectedSubjectInfo.name
                  : seoHomeCatalog.home.h1)
              }
            />
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-[44rem] [word-break:auto-phrase]">
            {activeSubjectMeta?.lead ??
              (selectedSubjectInfo
                ? getSubjectDescription(selectedSubjectInfo, locale)
                : seoHomeCatalog.home.lead)}
          </p>

          {/* 3 Purpose-Based Entries */}
          <nav
            aria-label={t('用途別ショートカット', 'Quick start actions')}
            className="flex flex-wrap items-center gap-2 pt-1"
          >
            <a
              href={buildRoutePath(primaryUnitId, 'all', '', locale)}
              onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(primaryUnitId))}
              className="interactive-btn inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-color)] text-white dark:text-[#14171a] border border-[var(--accent-color)] px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('図を動かして検算する', 'Simulate & verify')}</span>
            </a>

            {(() => {
              const exTargetId = firstMissedUnitId ?? primaryUnitId;
              return (
                <a
                  href={buildRoutePath(exTargetId, 'all', '?tab=exercise', locale)}
                  onClick={(e) => handleSpaLinkClick(e, () => onOpenUnit(exTargetId, '?tab=exercise'))}
                  className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  <ListChecks className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {totalMissedCount > 0
                      ? t(`間違えた問題を解き直す (${totalMissedCount}問)`, `Retry missed (${totalMissedCount})`)
                      : t('演習・間違えた問題を解く', 'Practice exercises')}
                  </span>
                </a>
              );
            })()}

            <a
              href={buildRoutePath('reference', 'all', '', locale)}
              onClick={
                onOpenReference
                  ? (e) => handleSpaLinkClick(e, onOpenReference)
                  : undefined
              }
              className="interactive-btn inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent-color)]" aria-hidden="true" />
              <span>{t('公式・単位をすぐ引く', 'Formulas & units')}</span>
            </a>
          </nav>
        </div>
      </section>

      {/* Subject Tabs + Search + Collapsed Filter Disclosure + Slim Progress */}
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
                  aria-controls={`${tabBaseId}-tabpanel`}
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

          <search aria-label={t('単元検索', 'Search units')} className="relative w-full sm:w-64 shrink-0">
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

        {/* Compact TOC header strip: 1-click advanced filter toggle + slim numeric progress */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={filterPanelId}
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="interactive-btn inline-flex items-center gap-1.5 rounded-md border border-[var(--border-control)] bg-[var(--surface-card)] px-2.5 py-1.5 min-h-[32px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 app-text-muted" aria-hidden="true" />
              <span>
                {activeAdvancedFilterCount > 0
                  ? t(`絞り込み (${activeAdvancedFilterCount})`, `Filters (${activeAdvancedFilterCount})`)
                  : t('絞り込み・並び順', 'Filters & sort')}
              </span>
            </button>

            {hasSearchOrFilter && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setQuickFilter('all');
                  setSortMode('catalog');
                }}
                className="text-xs font-semibold text-[var(--accent-color)] hover:underline cursor-pointer py-1 px-1"
              >
                {t('リセット', 'Reset')}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-num app-text-muted">
            {hasSearchOrFilter && (
              <span role="status" aria-live="polite">
                {isEn ? (
                  <>
                    Showing <strong className="text-[var(--text-primary)]">{filteredPublished.length}</strong>{' '}
                    {filteredPublished.length === 1 ? 'unit' : 'units'}
                    {filteredPlanned.length > 0 && ` (+${filteredPlanned.length} planned)`}
                  </>
                ) : (
                  <>
                    表示中: <strong className="text-[var(--text-primary)]">{filteredPublished.length}</strong> 件
                    {filteredPlanned.length > 0 && `（準備中 ${filteredPlanned.length} 件）`}
                  </>
                )}
              </span>
            )}
            <span className="whitespace-nowrap">
              {isEn ? (
                <>
                  Done <strong className="text-[var(--text-primary)]">{progress.completedUnits.length}/{LEARNING_UNITS.length}</strong>
                  {' · '}Ex. <strong className="text-[var(--text-primary)]">{totalExercises.solved}/{totalExercises.total}</strong>
                </>
              ) : (
                <>
                  完了 <strong className="text-[var(--text-primary)]">{progress.completedUnits.length}/{LEARNING_UNITS.length}</strong>
                  ・演習 <strong className="text-[var(--text-primary)]">{totalExercises.solved}/{totalExercises.total}</strong>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Collapsible secondary filter controls (hidden by default to reduce noise) */}
        <div
          id={filterPanelId}
          hidden={!filtersOpen}
          className="app-surface-subtle rounded-md px-3 py-2 flex flex-wrap items-center gap-2"
        >
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={t('学習レベル絞り込み', 'Filter by difficulty level')}
          >
            {(
              [
                { id: 'all', label: t('すべて', 'All') },
                { id: 'beginner', label: t('基礎単元', 'Fundamentals') },
                { id: 'incomplete', label: t('未完了のみ', 'Incomplete only') },
              ] as const
            ).map((chip) => {
              const active = quickFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(chip.id)}
                  className={`interactive-btn rounded-md px-2.5 py-1.5 min-h-[32px] text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                      : 'app-surface'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-[var(--border-control)]">|</span>

          <button
            type="button"
            aria-pressed={sortMode === 'recommended'}
            onClick={() =>
              setSortMode((prev) => (prev === 'catalog' ? 'recommended' : 'catalog'))
            }
            className={`interactive-btn rounded-md px-2.5 py-1.5 min-h-[32px] text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              sortMode === 'recommended'
                ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                : 'app-surface'
            }`}
          >
            {sortMode === 'recommended'
              ? t('並び順: 推奨順', 'Sort: Recommended')
              : t('並び順: 目次順', 'Sort: Syllabus order')}
          </button>
        </div>

        {/* Textbook Syllabus Table of Contents */}
        <div id={`${tabBaseId}-tabpanel`} role="tabpanel" aria-labelledby={`${tabBaseId}-tab-${selectedSubject}`}>
          {filteredPublished.length === 0 && filteredPlanned.length === 0 ? (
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
                  setSortMode('catalog');
                }}
                className="interactive-btn app-surface rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('絞り込みを解除', 'Clear filters')}
              </button>
            </div>
          ) : normalizedQuery.length > 0 ? (
            /* When searching: always prioritize published units first, then show matching planned items below */
            <div className="space-y-5">
              {filteredPublished.length > 0 && (
                <section aria-labelledby={`${tabBaseId}-search-pub-heading`} className="space-y-2">
                  <h2
                    id={`${tabBaseId}-search-pub-heading`}
                    className="text-base sm:text-lg font-semibold text-[var(--text-primary)] border-t-2 border-[var(--text-primary)] pt-2"
                  >
                    {isEn
                      ? `Published units (${filteredPublished.length})`
                      : `公開中の単元（${filteredPublished.length} 件）`}
                  </h2>
                  <ol role="list" className="unit-grid border-x border-[var(--border-subtle)]">
                    {filteredPublished.map(renderSyllabusItem)}
                  </ol>
                </section>
              )}

              {filteredPlanned.length > 0 && (
                <section aria-labelledby={`${tabBaseId}-search-plan-heading`} className="space-y-2">
                  <h2
                    id={`${tabBaseId}-search-plan-heading`}
                    className="text-sm sm:text-base font-semibold app-text-muted border-t border-dashed border-[var(--border-subtle)] pt-2"
                  >
                    {isEn
                      ? `Planned chapters (${filteredPlanned.length})`
                      : `準備中の章（${filteredPlanned.length} 件）`}
                  </h2>
                  <ol role="list" className="unit-grid border-x border-[var(--border-subtle)]">
                    {filteredPlanned.map(renderSyllabusItem)}
                  </ol>
                </section>
              )}
            </div>
          ) : sortMode === 'recommended' || quickFilter !== 'all' ? (
            /* Recommended sort or quick filter: show matching published units cleanly */
            <section aria-labelledby={`${tabBaseId}-filtered-heading`} className="space-y-2">
              <h2
                id={`${tabBaseId}-filtered-heading`}
                className="text-base sm:text-lg font-semibold text-[var(--text-primary)] border-t-2 border-[var(--text-primary)] pt-2"
              >
                {sortMode === 'recommended'
                  ? isEn
                    ? `Recommended sequence (${filteredPublished.length} units)`
                    : `推奨順の単元一覧（${filteredPublished.length} 単元）`
                  : selectedSubjectInfo
                    ? isEn
                      ? `${selectedSubjectInfo.englishName} (${filteredPublished.length} units)`
                      : `${selectedSubjectInfo.name}（${filteredPublished.length} 単元）`
                    : isEn
                      ? `Filtered published units (${filteredPublished.length})`
                      : `絞り込み結果（公開単元 ${filteredPublished.length} 件）`}
              </h2>
              <ol role="list" className="unit-grid border-x border-[var(--border-subtle)]">
                {filteredPublished.map(renderSyllabusItem)}
              </ol>
            </section>
          ) : (
            /* Default Textbook Syllabus TOC grouped by subject with dynamic numbering */
            <div className="space-y-6 sm:space-y-8">
              {visibleSubjects.map((subject, subjectIdx) => {
                const subjectItems = syllabusBySubject.get(subject.id) ?? [];
                if (subjectItems.length === 0) return null;
                const pubCount = subjectItems.filter((i) => i.isPublished).length;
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
                        className="text-base sm:text-xl font-bold inline-flex items-baseline gap-2 text-[var(--text-primary)]"
                      >
                        <span aria-hidden="true" className="font-num text-xs sm:text-sm app-text-muted font-semibold">
                          {String(subjectIdx + 1).padStart(2, '0')}
                        </span>
                        <span>{getSubjectName(subject, locale)}</span>
                        <span className="text-xs font-num font-normal app-text-muted">
                          {isEn
                            ? `${pubCount} live / ${subjectItems.length} units`
                            : `公開 ${pubCount} / 全 ${subjectItems.length} 単元`}
                        </span>
                      </h2>
                      {selectedSubject === 'all' && (
                        <a
                          href={subjectHref}
                          onClick={(e) => handleSpaLinkClick(e, () => onSelectSubject(subject.id))}
                          className="text-xs font-semibold text-[var(--subj-text,var(--accent-color))] hover:underline inline-flex items-center gap-1 min-h-[32px]"
                        >
                          <span>
                            {isEn
                              ? `${subject.enShortName} syllabus`
                              : `${subject.name}の一覧`}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <ol role="list" className="unit-grid border-x border-[var(--border-subtle)]">
                      {subjectItems.map(renderSyllabusItem)}
                    </ol>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Report Error / Request Unit Section */}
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
                '数式・符号規約・解説・図表の誤りや、今後追加してほしい単元の希望をログイン不要で送信できます。',
                'Report formula typos, sign-convention discrepancies, or diagram issues, or request upcoming chapters without logging in.'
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
