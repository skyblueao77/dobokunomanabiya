import React, { Suspense, useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { SubjectThemeKey } from '../data/subjectCatalog';
import type { UnitId } from '../data/unitRegistry';
import {
  getNextTabIndex,
  getSearchParamFromLocation,
  normalizePathname,
  replaceHistoryUrl,
} from '../utils/router';
import type { FeedbackContext } from '../utils/feedback';
import {
  parseSafeExerciseIdParam,
} from '../utils/exerciseUtils';
import { useUnitQuerySync } from '../utils/unitQueryParams';
import { useI18n } from '../utils/i18n';
import { scrollToTopSafe } from '../utils/mediaQuery';
import { UnitHeaderShell } from './UnitHeaderShell';
import { UnitAssumptionsCard } from './UnitAssumptionsCard';
import { UnitTabsProvider } from './UnitTabs';

export interface StandardChapterProps {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

export interface CourseChapterDescriptor<TChapter extends number> {
  id: TChapter;
  shortTitle: string;
  exerciseIds: readonly string[];
}

interface CourseModuleShellProps<TChapter extends number> {
  unitId: UnitId;
  subjectTheme: SubjectThemeKey;
  subjectName: string;
  unitPath: string;
  title: string;
  description: string;
  tablistAriaLabel: string;
  chapters: readonly CourseChapterDescriptor<TChapter>[];
  isCompleted: boolean;
  onToggleUnitComplete: () => void;
  completedExerciseIds: string[];
  onBackToPortal: () => void;
  onOpenFeedback: (contextOverride?: Partial<FeedbackContext>) => void;
  renderChapter: (chapterId: TChapter) => React.ReactNode;
}

export function CourseModuleShell<TChapter extends number>({
  unitId,
  subjectTheme,
  subjectName,
  unitPath,
  title,
  description,
  tablistAriaLabel,
  chapters,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onBackToPortal,
  onOpenFeedback,
  renderChapter,
}: CourseModuleShellProps<TChapter>) {
  const { isEn, t } = useI18n();
  const firstChapterId = chapters[0].id;
  const lastChapterId = chapters[chapters.length - 1].id;
  const validChapterIds = chapters.map((c) => c.id);

  const parseInitialChapter = (): TChapter => {
    try {
      const ch = Number(getSearchParamFromLocation('ch'));
      if (Number.isInteger(ch) && validChapterIds.includes(ch as TChapter)) {
        return ch as TChapter;
      }
      const exId = parseSafeExerciseIdParam(getSearchParamFromLocation('ex'));
      if (exId) {
        const matched = chapters.find((c) => c.exerciseIds.includes(exId));
        if (matched) return matched.id;
      }
      return firstChapterId;
    } catch {
      return firstChapterId;
    }
  };

  const [activeChapter, setActiveChapter] = useState<TChapter>(() => parseInitialChapter());
  const tabBaseId = useId();
  const tabRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    const onLocationChange = () => {
      const next = parseInitialChapter();
      setActiveChapter((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitPath]);

  useUnitQuerySync(unitPath, {
    ch: activeChapter === firstChapterId ? null : String(activeChapter),
  });

  const selectChapter = (ch: TChapter, focusTab = false) => {
    if (normalizePathname(window.location.pathname) === unitPath) {
      const currentEx = parseSafeExerciseIdParam(getSearchParamFromLocation('ex'));
      const currentGen = getSearchParamFromLocation('gen');
      const currentSeed = getSearchParamFromLocation('seed');
      const targetChapter = chapters.find((c) => c.id === ch);
      const exBelongsToTarget = currentEx ? !!targetChapter?.exerciseIds.includes(currentEx) : false;
      const ownParams = ch === firstChapterId ? null : new URLSearchParams({ ch: String(ch) });
      if ((currentEx && !exBelongsToTarget) || currentGen || currentSeed || getSearchParamFromLocation('tab')) {
        const cleanedUrl = ownParams?.toString() ? `${unitPath}?${ownParams.toString()}` : unitPath;
        replaceHistoryUrl(cleanedUrl);
      }
    }
    setActiveChapter(ch);
    const el = tabRefs.current[ch];
    if (el) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focusTab) el.focus();
    }
    if (!focusTab) {
      scrollToTopSafe();
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const nextIndex = getNextTabIndex(e.key, currentIndex, chapters.length);
    if (nextIndex !== null) {
      e.preventDefault();
      selectChapter(chapters[nextIndex].id, true);
    }
  };

  const totalExerciseCount = chapters.reduce((acc, ch) => acc + ch.exerciseIds.length, 0);
  const solvedTotal = chapters.reduce(
    (acc, ch) => acc + ch.exerciseIds.filter((id) => completedExerciseIds.includes(id)).length,
    0
  );
  const currentChapterDesc = chapters.find((c) => c.id === activeChapter);
  const activeChapterSolvedCount = currentChapterDesc
    ? currentChapterDesc.exerciseIds.filter((id) => completedExerciseIds.includes(id)).length
    : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme={subjectTheme}
        subjectName={subjectName}
        title={title}
        description={description}
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        exerciseSummary={
          isEn
            ? `Course: ${solvedTotal}/${totalExerciseCount}`
            : `演習: ${solvedTotal}/${totalExerciseCount}`
        }
        onOpenFeedback={(override) =>
          onOpenFeedback({
            unitId,
            unitTitle: title,
            locationHint: currentChapterDesc?.shortTitle,
            ...override,
          })
        }
      />

      {/* 単一行スクロール対応 章タブナビゲーション */}
      <div className="app-surface rounded-sm px-2 pt-1">
        <div
          role="tablist"
          aria-label={tablistAriaLabel}
          className="tab-scroller border-b border-[var(--border-subtle)]"
        >
          {chapters.map((ch, idx) => {
            const selected = activeChapter === ch.id;
            const chSolved = ch.exerciseIds.filter((id) =>
              completedExerciseIds.includes(id)
            ).length;
            return (
              <button
                key={ch.id}
                ref={(el) => {
                  tabRefs.current[ch.id] = el;
                }}
                id={`${tabBaseId}-tab-${ch.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectChapter(ch.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="tab-item px-3 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors inline-flex items-center gap-1.5"
              >
                <span>{ch.shortTitle}</span>
                {ch.exerciseIds.length > 0 && chSolved === ch.exerciseIds.length && (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                    aria-label={t('章演習完了', 'Chapter exercises completed')}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 章コンテンツパネル（章内3タブ：シミュレーター / 要点・仮定 / 演習） */}
      <div>
        {chapters.map((ch, idx) => {
          const isCurrent = activeChapter === ch.id;
          const prevChapter = idx > 0 ? chapters[idx - 1] : null;
          const nextChapter = idx < chapters.length - 1 ? chapters[idx + 1] : null;
          return (
            <div
              key={ch.id}
              role="tabpanel"
              aria-labelledby={`${tabBaseId}-tab-${ch.id}`}
              hidden={!isCurrent}
            >
              {isCurrent && (
                <div className="space-y-4">
                  <UnitTabsProvider
                    exerciseCount={currentChapterDesc?.exerciseIds.length ?? 0}
                    solvedCount={activeChapterSolvedCount}
                    resetKey={ch.id}
                  >
                    {({ activeTab, panelId, activeTabId }) => (
                      <div
                        id={panelId}
                        role="tabpanel"
                        aria-labelledby={activeTabId}
                        className="space-y-4"
                      >
                        {activeTab === 'notes' && (
                          <UnitAssumptionsCard
                            unitId={unitId}
                            subjectTheme={subjectTheme}
                            defaultOpen
                          />
                        )}
                        <div
                          className="course-chapter-body"
                          data-active-tab={activeTab}
                        >
                          <Suspense
                            fallback={
                              <div
                                aria-busy="true"
                                className="app-surface loading-panel-md rounded-sm p-6 flex flex-col justify-center items-center text-center text-sm app-text-muted space-y-3"
                              >
                                <progress
                                  aria-label={t('章コンテンツを読み込み中', 'Loading chapter content')}
                                  className="w-40"
                                />
                                <p>{t('章コンテンツを読み込んでいます…', 'Loading chapter content…')}</p>
                              </div>
                            }
                          >
                            {renderChapter(ch.id)}
                          </Suspense>
                        </div>
                      </div>
                    )}
                  </UnitTabsProvider>

                  {/* 前後章ナビゲーション */}
                  <div className="app-surface rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                    {prevChapter ? (
                      <button
                        type="button"
                        onClick={() => selectChapter(prevChapter.id)}
                        className="interactive-btn app-surface-subtle inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer w-full sm:w-auto"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isEn
                            ? `Previous: ${prevChapter.shortTitle}`
                            : `前の章へ（${prevChapter.shortTitle}）`}
                        </span>
                      </button>
                    ) : (
                      <span className="hidden sm:inline" />
                    )}

                    {nextChapter ? (
                      <button
                        type="button"
                        onClick={() => selectChapter(nextChapter.id)}
                        className="interactive-btn inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer w-full sm:w-auto"
                      >
                        <span>
                          {isEn
                            ? `Next: ${nextChapter.shortTitle}`
                            : `次の章へ（${nextChapter.shortTitle}）`}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      ch.id === lastChapterId && (
                        <button
                          type="button"
                          aria-pressed={isCompleted}
                          onClick={onToggleUnitComplete}
                          className="interactive-btn inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer w-full sm:w-auto"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {isCompleted
                              ? t('単元完了済み', 'Completed')
                              : t('コース完了として記録する', 'Mark Course Complete')}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
