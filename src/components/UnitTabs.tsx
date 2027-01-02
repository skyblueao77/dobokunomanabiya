import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ListChecks, SlidersHorizontal, X } from 'lucide-react';
import { getNextTabIndex } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { scrollToTopSafe } from '../utils/mediaQuery';
import {
  UnitTabsContext,
  resolveInitialUnitTabFromLocation,
  syncUnitTabInUrl,
  useUnitTabs,
  type HighlightExerciseRequest,
  type ReturnExerciseTarget,
  type UnitTabId,
} from '../utils/unitTabs';
import { scrollElementIntoViewSafe } from './continuum/exerciseUiHelpers';
import { MathText } from './MathText';

const TAB_ORDER: readonly UnitTabId[] = ['sim', 'notes', 'exercise'];

interface UnitTabsBarProps {
  activeTab: UnitTabId;
  onSelectTab: (tab: UnitTabId) => void;
  exerciseCount: number;
  solvedCount?: number;
  tabBaseId: string;
  panelId: string;
  compact?: boolean;
}

export const UnitTabsBar: React.FC<UnitTabsBarProps> = ({
  activeTab,
  onSelectTab,
  exerciseCount,
  solvedCount,
  tabBaseId,
  panelId,
  compact = false,
}) => {
  const { isEn, t } = useI18n();
  const tabRefs = useRef<Partial<Record<UnitTabId, HTMLButtonElement | null>>>({});

  const tabs: ReadonlyArray<{
    id: UnitTabId;
    label: React.ReactNode;
    Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: 'true' | boolean }>;
    badge?: string;
  }> = [
    {
      id: 'sim',
      label: t('シミュレーター', 'Simulator'),
      Icon: SlidersHorizontal,
    },
    {
      id: 'notes',
      label: (
        <>
          <span className="sm:hidden">{t('要点・仮定', 'Notes')}</span>
          <span className="hidden sm:inline">{t('要点・仮定', 'Notes & assumptions')}</span>
        </>
      ),
      Icon: BookOpen,
    },
    {
      id: 'exercise',
      label: isEn ? `Exercises (${exerciseCount})` : `演習 (${exerciseCount}問)`,
      Icon: ListChecks,
      badge:
        solvedCount !== undefined && solvedCount > 0 && exerciseCount > 0
          ? `${solvedCount}/${exerciseCount}`
          : undefined,
    },
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIdx = getNextTabIndex(e.key, index, TAB_ORDER.length);
    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TAB_ORDER[nextIdx];
      onSelectTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div
      className={`app-surface rounded-sm px-1.5 sm:px-2 ${compact ? '' : 'border-b border-[var(--border-subtle)]'} no-print`}
    >
      <div
        role="tablist"
        aria-label={t('単元セクション切替', 'Unit view tabs')}
        className="flex flex-nowrap items-stretch gap-1 sm:gap-2 overflow-x-auto no-scrollbar"
      >
        {tabs.map(({ id, label, Icon, badge }, idx) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              id={`${tabBaseId}-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectTab(id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className="tab-item inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-[var(--surface-subtle)] transition-colors flex-1 sm:flex-initial"
            >
              <Icon className="hidden min-[380px]:block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
              {badge && (
                <span className="hidden sm:inline-flex font-num text-[11px] app-surface-subtle rounded px-1.5 py-0.5 leading-none app-text-muted">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const UnitReturnBar: React.FC = () => {
  const { t } = useI18n();
  const unitTabs = useUnitTabs();

  if (!unitTabs || unitTabs.activeTab !== 'sim' || !unitTabs.returnTarget) {
    return null;
  }

  const { returnTarget, returnToExercise, clearReturnTarget } = unitTabs;

  return (
    <div
      role="status"
      className="rounded-sm border border-[var(--accent-color)]/45 bg-[var(--surface-card)] px-3 py-1.5 flex items-center justify-between gap-2 text-xs no-print"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={returnToExercise}
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-color)] hover:underline cursor-pointer shrink-0 min-h-7 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {returnTarget.exNumber === 0
              ? t('類題ドリルに戻る', 'Back to drill')
              : t(
                  `演習の問${returnTarget.exNumber}に戻る`,
                  `Back to Q${returnTarget.exNumber}`
                )}
          </span>
        </button>
        <span className="hidden sm:inline truncate app-text-muted">
          {returnTarget.exTitle}
        </span>
      </div>
      <button
        type="button"
        onClick={clearReturnTarget}
        aria-label={t('戻り案内を閉じる', 'Dismiss return bar')}
        className="inline-flex items-center justify-center rounded p-1 min-h-7 min-w-7 app-text-muted hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

interface UnitTabsProviderProps {
  exerciseCount: number;
  solvedCount?: number;
  resetKey?: string | number;
  syncUrl?: boolean;
  children: (ctx: {
    activeTab: UnitTabId;
    panelId: string;
    activeTabId: string;
  }) => React.ReactNode;
}

export const UnitTabsProvider: React.FC<UnitTabsProviderProps> = ({
  exerciseCount,
  solvedCount,
  resetKey,
  syncUrl = true,
  children,
}) => {
  const [activeTab, setActiveTabState] = useState<UnitTabId>(() =>
    resolveInitialUnitTabFromLocation()
  );
  const [returnTarget, setReturnTarget] = useState<ReturnExerciseTarget | null>(null);
  const [highlightRequest, setHighlightRequest] = useState<HighlightExerciseRequest | null>(null);
  const tabBaseId = useId();
  const panelId = `${tabBaseId}-panel`;
  const prevResetKeyRef = useRef(resetKey);

  // Sync tab when browser history changes (back/forward or deep link)
  useEffect(() => {
    const onLocationChange = () => {
      const next = resolveInitialUnitTabFromLocation();
      setActiveTabState((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  // When switching chapters in a course, reset return banner and honor URL deep links
  useEffect(() => {
    if (prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      setReturnTarget(null);
      const next = resolveInitialUnitTabFromLocation();
      setActiveTabState(next);
    }
  }, [resetKey]);

  const setActiveTab = useCallback(
    (tab: UnitTabId) => {
      setActiveTabState(tab);
      if (syncUrl) {
        syncUnitTabInUrl(tab);
      }
    },
    [syncUrl]
  );

  const openSimulatorFromExercise = useCallback(
    (target: ReturnExerciseTarget, applyPreset: () => void) => {
      applyPreset();
      setReturnTarget(target);
      setActiveTabState('sim');
      if (syncUrl) {
        syncUnitTabInUrl('sim');
      }
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          scrollToTopSafe();
        });
      }
    },
    [syncUrl]
  );

  const returnToExercise = useCallback(() => {
    if (!returnTarget) return;
    const { exId } = returnTarget;
    setReturnTarget(null);
    setActiveTabState('exercise');
    if (syncUrl) {
      syncUnitTabInUrl('exercise');
    }
    setHighlightRequest((prev) => ({ exId, seq: (prev?.seq ?? 0) + 1 }));
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          scrollElementIntoViewSafe(document.getElementById(`exercise-${exId}`));
        });
      });
    }
  }, [returnTarget, syncUrl]);

  const clearReturnTarget = useCallback(() => {
    setReturnTarget(null);
  }, []);

  const contextValue = useMemo(
    () => ({
      activeTab,
      setActiveTab,
      returnTarget,
      clearReturnTarget,
      openSimulatorFromExercise,
      returnToExercise,
      highlightRequest,
    }),
    [
      activeTab,
      setActiveTab,
      returnTarget,
      clearReturnTarget,
      openSimulatorFromExercise,
      returnToExercise,
      highlightRequest,
    ]
  );

  return (
    <UnitTabsContext.Provider value={contextValue}>
      <div className="space-y-2.5 sm:space-y-3">
        <UnitTabsBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          exerciseCount={exerciseCount}
          solvedCount={solvedCount}
          tabBaseId={tabBaseId}
          panelId={panelId}
        />
        <UnitReturnBar />
        {children({
          activeTab,
          panelId,
          activeTabId: `${tabBaseId}-tab-${activeTab}`,
        })}
      </div>
    </UnitTabsContext.Provider>
  );
};

export interface SummaryMetricItem {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'ok' | 'danger';
}

export const ResultSummaryStrip: React.FC<{ items: readonly SummaryMetricItem[] }> = ({
  items,
}) => {
  const toneClass = (tone?: SummaryMetricItem['tone']) => {
    switch (tone) {
      case 'accent':
        return 'text-[var(--accent-color)]';
      case 'ok':
        return 'text-[var(--diagram-emerald)]';
      case 'danger':
        return 'text-[var(--diagram-red)]';
      default:
        return 'text-[var(--text-primary)]';
    }
  };

  return (
    <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-page)] px-3 sm:px-4 py-2 text-xs font-num">
      {items.map((item, idx) => (
        <div key={idx} className="inline-flex items-baseline gap-1.5 min-w-0">
          <dt className="app-text-muted font-sans font-medium whitespace-nowrap">
            <MathText text={item.label} />
          </dt>
          <dd className={`font-bold whitespace-nowrap ${toneClass(item.tone)}`}>
            <MathText text={item.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
};
