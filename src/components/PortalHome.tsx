import React, { useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Search,
  Sparkles,
} from 'lucide-react';
import { getPortalHomeUiCatalog } from '../data/seoHomeUiData';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectDescription,
  getSubjectMeta,
  getSubjectName,
  getTotalExerciseProgress,
  getUnitExerciseProgress,
  getUnitLevelLabel,
  getUnitStepLabel,
  getUnitSubtitle,
  getUnitTags,
  getUnitTitle,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { type StudyProgress } from '../utils/storage';
import { type FeedbackContext } from '../utils/feedback';
import { PhraseText } from './PhraseText';
import { SubjectBadgeIcon } from './SubjectBadgeIcon';
import { UnitPreviewGraphic } from './UnitPreviewGraphic';

type QuickFilterMode = 'all' | 'beginner' | 'incomplete';
type SortMode = 'catalog' | 'recommended';

interface PortalHomeProps {
  progress: StudyProgress;
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId) => void;
  onOpenFeedback?: (contextOverride?: Partial<FeedbackContext>) => void;
}

export const PortalHome: React.FC<PortalHomeProps> = ({
  progress,
  selectedSubject,
  onSelectSubject,
  onOpenUnit,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const seoHomeCatalog = getPortalHomeUiCatalog(locale);

  const [query, setQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('catalog');
  const tabBaseId = useId();
  const tabRefs = useRef<Partial<Record<SubjectId, HTMLButtonElement | null>>>({});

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
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }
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

  return (
    <div className="space-y-3 sm:space-y-8">
      {/* ポータル概要（設計方眼モチーフ） + 進捗トラッカー */}
      <section
        data-subject-theme={selectedSubjectInfo?.themeKey}
        className="app-surface app-hero-blueprint rounded-2xl p-3 sm:p-6 lg:p-8 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-6">
          <div className="space-y-1.5 sm:space-y-2.5 max-w-2xl min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-wider text-[var(--subj-text,var(--accent-color))]">
              {selectedSubjectInfo && <SubjectBadgeIcon iconKey={selectedSubjectInfo.iconKey} />}
              <span>
                {selectedSubjectInfo
                  ? isEn
                    ? `${selectedSubjectInfo.englishName} | ${seoHomeCatalog.siteName}`
                    : `${selectedSubjectInfo.name}（${selectedSubjectInfo.englishName}）｜${seoHomeCatalog.siteName}`
                  : t(
                      '土木工学・数理計画 インタラクティブ学習ポータル',
                      'Interactive Civil Engineering & Optimization Portal'
                    )}
              </span>
            </p>
            <h1 id="main-content" tabIndex={-1} className="portal-h1 font-bold tracking-tight">
              <PhraseText
                text={
                  activeSubjectMeta?.h1 ??
                  (selectedSubjectInfo
                    ? isEn
                      ? `${selectedSubjectInfo.englishName} | Interactive Learning Units`
                      : `${selectedSubjectInfo.name}｜インタラクティブ学習単元`
                    : seoHomeCatalog.home.h1)
                }
              />
            </h1>
            <p className="text-xs sm:text-base app-text-muted leading-snug sm:leading-relaxed max-md:line-clamp-2">
              {activeSubjectMeta?.lead ??
                (selectedSubjectInfo
                  ? getSubjectDescription(selectedSubjectInfo, locale)
                  : seoHomeCatalog.home.lead)}
            </p>
            <div className="no-scrollbar flex flex-nowrap md:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto pt-0.5 text-[11px] sm:text-xs app-text-muted">
              {(!selectedSubjectInfo || selectedSubjectInfo.id === 'soil') && (
                <span className="app-surface-subtle rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-medium shrink-0 whitespace-nowrap">
                  {t('土質力学：圧縮正（＋）', 'Soil Mechanics: Compression (+)')}
                </span>
              )}
              {(!selectedSubjectInfo || selectedSubjectInfo.id === 'structural') && (
                <span className="app-surface-subtle rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-medium shrink-0 whitespace-nowrap">
                  {t('BMD：下側引張正', 'BMD: Tension-Side Positive')}
                </span>
              )}
              {selectedSubjectInfo?.id === 'hydraulics' && (
                <span className="app-surface-subtle rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-medium shrink-0 whitespace-nowrap">
                  {t('水理学：g = 9.80665 m/s²・下り勾配正', 'Hydraulics: g = 9.80665 m/s² · downward slope (+)')}
                </span>
              )}
              {selectedSubjectInfo?.id === 'math-programming' && (
                <span className="app-surface-subtle rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-medium shrink-0 whitespace-nowrap">
                  {t('数理計画：双対性・凸最適化・感度分析', 'Optimization: Duality · Convexity · Sensitivity')}
                </span>
              )}
              <span className="app-surface-subtle rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-medium shrink-0 whitespace-nowrap">
                {selectedSubjectInfo
                  ? isEn
                    ? `${LEARNING_UNITS.filter((u) => u.subjectId === selectedSubjectInfo.id).length} Units in Subject · Free`
                    : `この分野 ${LEARNING_UNITS.filter((u) => u.subjectId === selectedSubjectInfo.id).length} 単元（全 ${LEARNING_UNITS.length} 単元）・無料`
                  : isEn
                    ? `${LEARNING_UNITS.length} Units · Free · No Login`
                    : `全 ${LEARNING_UNITS.length} 単元・登録不要・無料`}
              </span>
            </div>
          </div>

          <div className="app-surface rounded-xl p-2.5 sm:p-4 w-full lg:w-auto lg:min-w-[272px] space-y-2 sm:space-y-3 shadow-xs">
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 sm:gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold gap-1.5">
                  <span className="truncate">
                    {selectedSubjectInfo
                      ? t('単元マスター進捗（全科目）', 'Units Completed (All)')
                      : t('単元マスター進捗', 'Units Completed')}
                  </span>
                  <span className="font-mono-num shrink-0">
                    {progress.completedUnits.length}/{LEARNING_UNITS.length}
                    <span className="hidden sm:inline"> ({completionRatio}%)</span>
                  </span>
                </div>
                <progress
                  value={progress.completedUnits.length}
                  max={LEARNING_UNITS.length}
                  aria-label={t('単元マスター進捗', 'Units completed progress')}
                  className="w-full h-2 rounded-full overflow-hidden"
                />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold gap-1.5">
                  <span className="truncate">
                    {selectedSubjectInfo
                      ? t('演習問題達成（全科目）', 'Exercises Solved (All)')
                      : t('演習問題達成', 'Exercises Solved')}
                  </span>
                  <span className="font-mono-num shrink-0">
                    {isEn ? (
                      <>
                        {totalExercises.solved}/{totalExercises.total}
                        <span className="hidden sm:inline"> ({exerciseRatio}%)</span>
                      </>
                    ) : (
                      <>
                        {totalExercises.solved}/{totalExercises.total}
                        <span className="hidden sm:inline"> 問 ({exerciseRatio}%)</span>
                      </>
                    )}
                  </span>
                </div>
                <progress
                  value={totalExercises.solved}
                  max={totalExercises.total}
                  aria-label={t('全演習問題の達成進捗', 'Total exercises solved progress')}
                  className="w-full h-2 rounded-full overflow-hidden"
                />
              </div>
            </div>
            {progress.lastVisitedUnit ? (
              <a
                href={buildRoutePath(progress.lastVisitedUnit, 'all', '', locale)}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenUnit(progress.lastVisitedUnit!);
                  }
                }}
                className="text-xs font-semibold text-[var(--accent-color)] hover:underline inline-flex items-center gap-1 min-h-[44px] sm:min-h-6 -my-2 sm:my-0 py-1 sm:py-0.5 cursor-pointer"
              >
                {t('前回の続きを開く', 'Resume Last Unit')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              starterUnit && (
                <a
                  href={buildRoutePath(starterUnit.id, 'all', '', locale)}
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      onOpenUnit(starterUnit.id);
                    }
                  }}
                  className="text-xs font-semibold text-[var(--accent-color)] hover:underline inline-flex items-center gap-1 min-h-[44px] sm:min-h-6 -my-2 sm:my-0 py-1 sm:py-0.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {t('はじめての方：入門単元から始める', 'New here? Start with an intro unit')}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )
            )}
          </div>
        </div>
      </section>

      {/* 科目フィルタータブ & 単元検索・クイック絞り込み */}
      <section className="space-y-2.5 sm:space-y-4">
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
                  className="tab-item px-3.5 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-[var(--surface-subtle)] rounded-t-lg transition-colors"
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
              placeholder={t('単元・公式を検索...', 'Search units & formulas...')}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="app-surface w-full rounded-lg pl-9 pr-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm"
            />
          </search>
        </div>

        {/* 学習段階フィルター・並び順・表示件数バー */}
        <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-1.5 md:gap-2.5">
          <div
            className="chip-scroller no-scrollbar items-center"
            role="group"
            aria-label={t('学習レベル絞り込み', 'Filter by difficulty level')}
          >
            {(
              [
                { id: 'all', label: t('すべて', 'All') },
                { id: 'beginner', label: t('基礎から始める', 'Start with Basics') },
                { id: 'incomplete', label: t('未完了のみ', 'Incomplete Only') },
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
                ? t('並び順：初学者おすすめ順', 'Sort: Recommended Path')
                : t('並び順：標準順', 'Sort: Catalog Order')}
            </button>
          </div>

          <p role="status" aria-live="polite" className="text-xs app-text-muted">
            {isEn ? (
              <>
                Showing <span className="font-mono-num font-semibold">{filteredUnits.length}</span>{' '}
                {filteredUnits.length === 1 ? 'unit' : 'units'}
                {query.trim() ? ` (filtered by "${query.trim()}")` : ''}
              </>
            ) : (
              <>
                表示中の単元：<span className="font-mono-num font-semibold">{filteredUnits.length}</span> 件
                {query.trim() ? `（「${query.trim()}」で絞り込み中）` : ''}
              </>
            )}
          </p>
        </div>

        {/* 単元カードグリッド（科目別 h2 → 単元 h3 の論理見出し階層） */}
        <div role="tabpanel" aria-labelledby={`${tabBaseId}-tab-${selectedSubject}`}>
          {filteredUnits.length === 0 ? (
            <div className="app-surface rounded-xl p-8 text-center text-sm app-text-muted space-y-3">
              <p>
                {t(
                  '一致する学習単元が見つかりませんでした。検索条件やフィルターを変更してください。',
                  'No matching learning units were found. Try clearing your search query or filters.'
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setQuickFilter('all');
                }}
                className="interactive-btn app-surface rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t('絞り込みをリセット', 'Reset Filters')}
              </button>
            </div>
          ) : (() => {
            const renderUnitCard = (unit: (typeof filteredUnits)[number]) => {
              const subject = getSubjectMeta(unit.subjectId);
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
                  key={unit.id}
                  data-subject-theme={subject.themeKey}
                  className="unit-card-wrapper app-surface rounded-xl p-3 sm:p-5 shadow-sm flex flex-col justify-between gap-2 sm:gap-3"
                >
                  {/* 領域1: 概念図解プレビュー & 科目/進捗メタ */}
                  <header className="space-y-1.5 sm:space-y-2.5">
                    <UnitPreviewGraphic
                      previewKind={unit.previewKind}
                      themeKey={subject.themeKey}
                    />
                    <div className="unit-card-meta-row text-[11px] sm:text-xs">
                      <a
                        href={buildRoutePath('home', subject.id, '', locale)}
                        onClick={(e) => {
                          if (isPlainLeftClick(e)) {
                            e.preventDefault();
                            onSelectSubject(subject.id);
                          }
                        }}
                        className="subject-pill inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold hover:underline truncate"
                      >
                        <SubjectBadgeIcon iconKey={subject.iconKey} className="h-3 w-3 shrink-0" />
                        <span>{getSubjectName(subject, locale)}</span>
                      </a>

                      <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
                        <span className="app-surface-subtle rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-medium whitespace-nowrap">
                          {getUnitLevelLabel(unit.level, locale)}
                        </span>
                        <span
                          className={`rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-mono-num font-semibold whitespace-nowrap ${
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
                  <h3 className="text-[15px] sm:text-lg font-bold leading-snug">
                    <a
                      href={unitHref}
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          onOpenUnit(unit.id);
                        }
                      }}
                      className="card-link hover:underline"
                    >
                      <PhraseText text={unitTitle} />
                    </a>
                  </h3>

                  {/* 領域3: 説明文 & タグ */}
                  <div className="space-y-1.5 sm:space-y-2.5">
                    <p className="text-[13px] sm:text-sm app-text-muted leading-snug sm:leading-relaxed max-md:line-clamp-2">
                      {unitSubtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                      <span className="subject-pill rounded px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-medium">
                        {unitStepLabel}
                      </span>
                      {unitTags.map((tag, tagIdx) => (
                        <span
                          key={tag}
                          className={`app-surface-subtle rounded px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs${
                            tagIdx >= 2 ? ' unit-tag-extra' : ''
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                      {unitTags.length > 2 && (
                        <span className="unit-tag-overflow-count app-surface-subtle rounded px-1.5 py-0.5 text-[11px] font-mono-num app-text-muted">
                          +{unitTags.length - 2}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 領域4: フッター（所要時間 + 視覚的CTA） */}
                  <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 sm:pt-3 border-t border-[var(--border-subtle)] self-end">
                    <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs app-text-muted font-mono-num">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isEn
                          ? `Est. ${unit.estimatedMinutes} min${unit.chapterCount > 1 ? ` · ${unit.chapterCount} chapters` : ''}`
                          : `目安 ${unit.estimatedMinutes}分${unit.chapterCount > 1 ? `・全${unit.chapterCount}章` : ''}`}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-lg bg-blue-700 text-white px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-xs sm:text-sm font-semibold">
                      <span>{t('シミュレーターを開く', 'Open Simulator')}</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </span>
                  </footer>
                </article>
              );
            };

            if (selectedSubject === 'all' && sortMode === 'catalog') {
              return (
                <div className="space-y-5 sm:space-y-9">
                  {SUBJECTS.map((subject) => {
                    const groupUnits = filteredUnits.filter((u) => u.subjectId === subject.id);
                    if (groupUnits.length === 0) return null;
                    const headingId = `${tabBaseId}-subject-heading-${subject.id}`;
                    const subjectHref = buildRoutePath('home', subject.id, '', locale);
                    return (
                      <section
                        key={subject.id}
                        aria-labelledby={headingId}
                        data-subject-theme={subject.themeKey}
                        className="space-y-2.5 sm:space-y-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5 sm:pb-2">
                          <h2
                            id={headingId}
                            className="text-base sm:text-xl font-bold inline-flex items-center gap-2 text-[var(--text-primary)]"
                          >
                            <SubjectBadgeIcon
                              iconKey={subject.iconKey}
                              className="h-4 w-4 shrink-0 text-[var(--subj-text,var(--accent-color))]"
                            />
                            <span>{getSubjectName(subject, locale)}</span>
                            <span className="text-xs font-mono-num font-semibold app-text-muted">
                              ({isEn ? `${groupUnits.length} units` : `${groupUnits.length}単元`})
                            </span>
                          </h2>
                          <a
                            href={subjectHref}
                            onClick={(e) => {
                              if (isPlainLeftClick(e)) {
                                e.preventDefault();
                                onSelectSubject(subject.id);
                              }
                            }}
                            className="text-xs font-semibold text-[var(--subj-text,var(--accent-color))] hover:underline inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 -my-2 sm:my-0"
                          >
                            <span>
                              {isEn
                                ? `View ${subject.enShortName} overview`
                                : `${subject.name}一覧を見る`}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                        <div className="unit-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                          {groupUnits.map(renderUnitCard)}
                        </div>
                      </section>
                    );
                  })}
                </div>
              );
            }

            const sectionHeading =
              selectedSubjectInfo
                ? isEn
                  ? `${selectedSubjectInfo.englishName} Learning Units (${filteredUnits.length})`
                  : `${selectedSubjectInfo.name}の収録単元（${filteredUnits.length}単元）`
                : isEn
                  ? `Recommended Learning Path (${filteredUnits.length} units)`
                  : `初学者おすすめ順の単元一覧（${filteredUnits.length}単元）`;

            return (
              <section aria-labelledby={`${tabBaseId}-active-grid-heading`} className="space-y-3.5">
                <h2
                  id={`${tabBaseId}-active-grid-heading`}
                  className="text-lg sm:text-xl font-bold text-[var(--text-primary)]"
                >
                  {sectionHeading}
                </h2>
                <div className="unit-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {filteredUnits.map(renderUnitCard)}
                </div>
              </section>
            );
          })()}
        </div>
      </section>

      {/* ホーム画面フィードバック・単元リクエスト窓口 */}
      {onOpenFeedback && (
        <section
          aria-labelledby="portal-feedback-heading"
          className="app-surface rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 deferred-section"
        >
          <div className="space-y-1.5 max-w-2xl">
            <h2
              id="portal-feedback-heading"
              className="text-base sm:text-lg font-bold inline-flex items-center gap-2"
            >
              <MessageSquareWarning className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>
                {t(
                  'みんなで作る「土木の学び舎」— 誤りのご指摘・単元リクエスト',
                  'Help Improve Doboku no Manabiya — Report Errors or Request Units'
                )}
              </span>
            </h2>
            <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
              {t(
                '計算式・符号規約・解説文の誤りや図解の見づらさ、これから追加してほしい土木単元（コンクリート工学・測量学・交通工学など）があれば、ログイン不要ですぐにお知らせいただけます。',
                'Spotted a formula typo, sign-convention slip, or unreadable diagram? Or want a new civil engineering topic (concrete, surveying, transportation)? Submit anonymous feedback with zero login.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenFeedback({ category: 'formula' })}
              className="interactive-btn app-surface rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {t('数式・解説の誤りを報告', 'Report Formula / Text Error')}
            </button>
            <button
              type="button"
              onClick={() => onOpenFeedback({ category: 'request' })}
              className="interactive-btn rounded-lg bg-blue-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {t('新しい単元をリクエスト', 'Request a New Unit')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
