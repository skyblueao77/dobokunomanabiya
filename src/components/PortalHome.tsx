import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, HelpCircle, Search } from 'lucide-react';
import seoHomeCatalog from '../data/seoHomeCatalog.json';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectMeta,
  getTotalExerciseProgress,
  getUnitExerciseProgress,
  type SubjectId,
  type UnitId,
} from '../data/curriculum';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { type StudyProgress } from '../utils/storage';
import { PhraseText } from './PhraseText';

type MathFormulaComponent = React.ComponentType<{
  math: string;
  block?: boolean;
  wrap?: boolean;
  className?: string;
}>;

type RichHomeFormula =
  (typeof seoHomeCatalog.subjects)[Exclude<SubjectId, 'all'>]['keyFormulas'][number] & {
    tex?: string;
  };

interface PortalHomeProps {
  progress: StudyProgress;
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  onOpenUnit: (unitId: UnitId) => void;
  onOpenReference?: () => void;
}

export const PortalHome: React.FC<PortalHomeProps> = ({
  progress,
  selectedSubject,
  onSelectSubject,
  onOpenUnit,
  onOpenReference,
}) => {
  const [query, setQuery] = useState('');
  const [MathFormulaComp, setMathFormulaComp] = useState<MathFormulaComponent | null>(null);
  const tabBaseId = useId();
  const tabRefs = useRef<Partial<Record<SubjectId, HTMLButtonElement | null>>>({});
  const formulaSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (MathFormulaComp) return;
    let active = true;
    const loadMathFormula = () => {
      void import('./MathFormula')
        .then((m) => {
          if (active) {
            setMathFormulaComp(() => m.MathFormula);
          }
        })
        .catch(() => {
          // Optional enhancement: keep the accessible code fallback if offline/chunk fails.
        });
    };

    const el = formulaSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      loadMathFormula();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadMathFormula();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [MathFormulaComp]);

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEARNING_UNITS.filter((unit) => {
      const subjectMatch = selectedSubject === 'all' || unit.subjectId === selectedSubject;
      if (!subjectMatch) return false;
      if (!q) return true;
      return (
        unit.title.toLowerCase().includes(q) ||
        unit.subtitle.toLowerCase().includes(q) ||
        unit.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [selectedSubject, query]);

  const completionRatio = Math.round(
    (progress.completedUnits.length / LEARNING_UNITS.length) * 100
  );
  const totalExercises = useMemo(() => getTotalExerciseProgress(progress), [progress]);
  const exerciseRatio =
    totalExercises.total > 0
      ? Math.round((totalExercises.solved / totalExercises.total) * 100)
      : 0;

  const tabs: { id: SubjectId; label: string }[] = [
    { id: 'all', label: `すべて (${LEARNING_UNITS.length})` },
    ...SUBJECTS.map((s) => ({
      id: s.id,
      label: `${s.name} (${LEARNING_UNITS.filter((u) => u.subjectId === s.id).length})`,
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

  const activeSubjectMeta =
    selectedSubject === 'all' ? null : seoHomeCatalog.subjects[selectedSubject];

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* ポータル概要 + 進捗トラッカー */}
      <section className="app-surface rounded-2xl p-4 sm:p-6 lg:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 max-w-2xl min-w-0">
            <p className="text-xs font-semibold tracking-wider text-blue-700 dark:text-blue-400">
              {activeSubjectMeta
                ? `${activeSubjectMeta.name}（${activeSubjectMeta.englishName}）｜${seoHomeCatalog.siteName}`
                : '土木工学・数理計画 インタラクティブ学習ポータル'}
            </p>
            <h1 id="main-content" tabIndex={-1} className="portal-h1 font-bold tracking-tight">
              <PhraseText
                text={activeSubjectMeta ? activeSubjectMeta.h1 : seoHomeCatalog.routes.home.h1}
              />
            </h1>
            <p className="text-sm sm:text-base app-text-muted leading-relaxed">
              {activeSubjectMeta ? activeSubjectMeta.lead : seoHomeCatalog.routes.home.lead}
            </p>
          </div>

          <div className="app-surface-subtle rounded-xl p-4 w-full lg:w-auto lg:min-w-[260px] space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold gap-2">
                <span>単元マスター進捗</span>
                <span className="font-mono-num">
                  {progress.completedUnits.length} / {LEARNING_UNITS.length} ({completionRatio}%)
                </span>
              </div>
              <progress
                value={progress.completedUnits.length}
                max={LEARNING_UNITS.length}
                aria-label="単元マスター進捗"
                className="w-full h-2 rounded-full overflow-hidden"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold gap-2">
                <span>演習問題達成</span>
                <span className="font-mono-num">
                  {totalExercises.solved} / {totalExercises.total} 問 ({exerciseRatio}%)
                </span>
              </div>
              <progress
                value={totalExercises.solved}
                max={totalExercises.total}
                aria-label="全演習問題の達成進捗"
                className="w-full h-2 rounded-full overflow-hidden"
              />
            </div>
            {progress.lastVisitedUnit && (
              <a
                href={buildRoutePath(progress.lastVisitedUnit)}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenUnit(progress.lastVisitedUnit!);
                  }
                }}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 min-h-6 py-0.5 cursor-pointer"
              >
                前回の続きを開く
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* 科目フィルタータブ & 単元検索 */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2">
          <div
            role="tablist"
            aria-label="土木科目フィルター"
            className="tab-scroller"
          >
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
                  className="tab-item px-4 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-[var(--surface-subtle)] rounded-t-lg transition-colors"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <label htmlFor="unit-search" className="visually-hidden">
              単元・キーワード検索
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
              placeholder="単元・公式を検索..."
              className="app-surface w-full rounded-lg pl-9 pr-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <p role="status" aria-live="polite" className="text-xs app-text-muted">
          表示中の単元：<span className="font-mono-num font-semibold">{filteredUnits.length}</span> 件
          {query.trim() ? `（「${query.trim()}」で絞り込み中）` : ''}
        </p>

        {/* 単元カードグリッド */}
        <div role="tabpanel" aria-labelledby={`${tabBaseId}-tab-${selectedSubject}`}>
        {filteredUnits.length === 0 ? (
          <div className="app-surface rounded-xl p-8 text-center text-sm app-text-muted">
            一致する学習単元が見つかりませんでした。検索条件を変更してください。
          </div>
        ) : (
          <div className="unit-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredUnits.map((unit) => {
              const subject = getSubjectMeta(unit.subjectId);
              const isDone = progress.completedUnits.includes(unit.id);
              const unitEx = getUnitExerciseProgress(unit.id, progress);
              const allExSolved = unitEx.total > 0 && unitEx.solved === unitEx.total;
              const unitHref = buildRoutePath(unit.id);

              return (
                <article
                  key={unit.id}
                  className="unit-card-wrapper app-surface rounded-xl p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
                >
                  <div className="unit-card-body">
                    <div className="space-y-0.5">
                      <div className="unit-card-meta-row flex items-center justify-between gap-2 text-xs">
                        <a
                          href={buildRoutePath('home', subject.id)}
                          onClick={(e) => {
                            if (isPlainLeftClick(e)) {
                              e.preventDefault();
                              onSelectSubject(subject.id);
                            }
                          }}
                          className="inline-flex items-center min-h-6 font-semibold text-blue-700 dark:text-blue-400 hover:underline truncate"
                        >
                          {subject.name}
                        </a>

                        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
                          <span className="app-surface-subtle rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap">
                            {unit.level}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-mono-num font-semibold whitespace-nowrap ${
                              allExSolved
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35'
                                : 'app-surface-subtle app-text-muted'
                            }`}
                          >
                            演習 {unitEx.solved}/{unitEx.total}
                          </span>
                          {isDone && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              学習済み
                            </span>
                          )}
                        </div>
                      </div>
                      <div lang="en" className="text-[11px] app-text-muted">
                        {subject.englishName}
                      </div>
                    </div>

                    <h2 className="text-base sm:text-lg font-bold leading-snug">
                      <PhraseText text={unit.title} />
                    </h2>
                    <p className="text-sm app-text-muted leading-relaxed">{unit.subtitle}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {unit.tags.map((tag) => (
                        <span
                          key={tag}
                          className="app-surface-subtle rounded px-2 py-0.5 text-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                    <span className="inline-flex items-center gap-1 text-xs app-text-muted font-mono-num">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      目安 {unit.estimatedMinutes}分
                    </span>
                    <a
                      href={unitHref}
                      aria-label={`${unit.title}のシミュレーターを開く`}
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          onOpenUnit(unit.id);
                        }
                      }}
                      className="interactive-btn inline-flex items-center gap-1.5 rounded-lg bg-blue-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      シミュレーターを開く
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </div>
      </section>

      {/* AEO セクション1：収録4科目・主要公式リファレンス */}
      <section
        ref={formulaSectionRef}
        aria-labelledby="formula-reference-heading"
        className={`app-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-4${selectedSubject === 'all' ? ' deferred-section' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <h2 id="formula-reference-heading" className="text-base sm:text-lg font-bold inline-flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            収録4科目・主要公式リファレンス
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="app-text-muted">大学・高専標準カリキュラム対応</span>
            <a
              href={buildRoutePath('reference')}
              onClick={(e) => {
                if (onOpenReference && isPlainLeftClick(e)) {
                  e.preventDefault();
                  onOpenReference();
                }
              }}
              className="inline-flex items-center gap-1 min-h-6 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              公式チートシート・単位換算
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          本ポータルでは、構造力学・水理学・土質力学・数理計画の重要単元について、日本の教科書規約（土質力学：圧縮正、BMD：下側引張正）に沿った図解と計算途中式を提供しています。
        </p>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="formula-reference-heading"
          className="table-scroll-region rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="responsive-data-table w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                <th scope="col" className="px-3.5 py-2.5 text-left font-bold whitespace-nowrap">科目・対象</th>
                <th scope="col" className="px-3.5 py-2.5 text-left font-bold">収録単元</th>
                <th scope="col" className="px-3.5 py-2.5 text-left font-bold">代表的な公式・手法</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {SUBJECTS.map((subject) => {
                const sSeo = seoHomeCatalog.subjects[subject.id];
                const units = LEARNING_UNITS.filter((u) => u.subjectId === subject.id);
                return (
                  <tr key={subject.id} className="align-top">
                    <th scope="row" className="px-3.5 py-3 text-left whitespace-nowrap">
                      <a
                        href={buildRoutePath('home', subject.id)}
                        onClick={(e) => {
                          if (isPlainLeftClick(e)) {
                            e.preventDefault();
                            onSelectSubject(subject.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className="font-bold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center min-h-6"
                      >
                        {subject.name}
                      </a>
                      <span className="block text-xs font-normal app-text-muted">{sSeo.educationalLevel}</span>
                    </th>
                    <td data-label="収録単元" className="px-3.5 py-3">
                      <ul className="space-y-1.5 mt-1 sm:mt-0">
                        {units.map((u) => (
                          <li key={u.id}>
                            <a
                              href={buildRoutePath(u.id)}
                              onClick={(e) => {
                                if (isPlainLeftClick(e)) {
                                  e.preventDefault();
                                  onOpenUnit(u.id);
                                }
                              }}
                              className="inline-flex items-center min-h-6 py-0.5 font-medium hover:underline text-[var(--text-primary)] leading-snug"
                            >
                              {u.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td data-label="代表的な公式・手法" className="px-3.5 py-3 space-y-1.5">
                      {sSeo.keyFormulas.map((rawKf) => {
                        const kf = rawKf as RichHomeFormula;
                        return (
                          <div key={kf.name} className="text-xs flex flex-wrap items-baseline gap-x-1">
                            <span className="font-semibold">{kf.name}：</span>
                            {MathFormulaComp ? (
                              <span className="text-blue-700 dark:text-blue-300">
                                <MathFormulaComp math={kf.tex ?? kf.formula} />
                              </span>
                            ) : (
                              <code className="font-mono-num text-blue-700 dark:text-blue-300 bg-transparent p-0">
                                {kf.formula}
                              </code>
                            )}
                          </div>
                        );
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* AEO セクション2：よくある質問（JSON-LD FAQPage と 100% 同一テキスト） */}
      <section aria-labelledby="portal-faq-heading" className="app-surface rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 deferred-section">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <h2 id="portal-faq-heading" className="text-base sm:text-lg font-bold inline-flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            よくある質問（FAQ）
          </h2>
          <span className="text-xs app-text-muted">ご利用方法・符号規約・免責事項</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {seoHomeCatalog.portalFaqs.map((faq) => (
            <article
              key={faq.question}
              className="app-surface-subtle rounded-xl p-4 space-y-1.5"
            >
              <h3 className="text-sm font-bold leading-snug">{faq.question}</h3>
              <p className="text-xs sm:text-sm app-text-muted leading-relaxed">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
