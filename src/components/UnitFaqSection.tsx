import React from 'react';
import { ArrowRight, BookOpen, HelpCircle, MessageSquareWarning } from 'lucide-react';
import { getSeoUnitsCatalog } from '../data/seoUnitsData';
import {
  LEARNING_UNITS,
  getSubjectMeta,
  getSubjectName,
  getUnitTitle,
  getUnitsBySubject,
  type UnitId,
} from '../data/curriculum';
import type { FeedbackContext } from '../utils/feedback';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { MathFormula } from './MathFormula';
import { MathText } from './MathText';

interface UnitFaqSectionProps {
  unitId: UnitId;
  onOpenFeedback?: (contextOverride?: Partial<FeedbackContext>) => void;
  onNavigateUnit?: (unitId: UnitId) => void;
  onOpenReference?: () => void;
}

type RichKeyFormula = {
  name: string;
  formula: string;
  tex?: string;
  meaning: string;
  meaningMath?: string;
};

interface UnitCatalogEntry {
  shortTitle: string;
  keyFormulas: RichKeyFormula[];
}

interface RichFaqMath {
  questionMath?: string;
  answerMath?: string;
}

export const UnitFaqSection: React.FC<UnitFaqSectionProps> = ({
  unitId,
  onOpenFeedback,
  onNavigateUnit,
  onOpenReference,
}) => {
  const { locale, t } = useI18n();
  const seoUnitsCatalog = getSeoUnitsCatalog(locale);

  const unitMeta = (seoUnitsCatalog.units as Record<string, UnitCatalogEntry | undefined>)[
    unitId
  ];
  const faqs =
    (
      seoUnitsCatalog.unitFaqs as Record<
        string,
        Array<{ question: string; answer: string }> | undefined
      >
    )[unitId] ?? [];
  const faqsMath =
    (seoUnitsCatalog.unitFaqsMath as Record<string, RichFaqMath[] | undefined>)[unitId] ?? [];
  const unitInfo = LEARNING_UNITS.find((u) => u.id === unitId);
  const subjectInfo = unitInfo ? getSubjectMeta(unitInfo.subjectId) : undefined;
  const siblingUnits = unitInfo
    ? getUnitsBySubject(unitInfo.subjectId).filter((u) => u.id !== unitId)
    : [];

  if ((!unitMeta || (faqs.length === 0 && unitMeta.keyFormulas.length === 0)) && !onOpenFeedback) {
    return null;
  }

  return (
    <section
      aria-labelledby={`unit-faq-heading-${unitId}`}
      className="app-surface rounded-xl p-5 space-y-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <h2
          id={`unit-faq-heading-${unitId}`}
          className="text-base font-bold inline-flex items-center gap-2"
        >
          <HelpCircle className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          {t(
            'この単元の重要公式・よくある質問（FAQ）',
            'Key Formulas & Frequently Asked Questions (FAQ)'
          )}
        </h2>
        <span className="text-xs app-text-muted">
          {t('学習ポイントの整理', 'Unit Summary')}
        </span>
      </div>

      {unitMeta && unitMeta.keyFormulas.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold">{t('主要公式と定義', 'Key Formulas & Definitions')}</h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unitMeta.keyFormulas.map((rawItem) => {
              const item = rawItem as RichKeyFormula;
              return (
                <div key={item.name} className="app-surface-subtle rounded-lg p-3 space-y-1 min-w-0">
                  <dt className="text-xs font-bold">{item.name}</dt>
                  <dd className="text-blue-700 dark:text-blue-300 font-semibold">
                    <MathFormula wrap math={item.tex ?? item.formula} />
                  </dd>
                  <dd className="text-xs app-text-muted leading-relaxed">
                    <MathText text={item.meaningMath ?? item.meaning} />
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}

      {faqs.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <h3 className="text-sm font-bold">{t('よくある質問（FAQ）', 'Frequently Asked Questions')}</h3>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const rich = faqsMath[idx];
              return (
                <article
                  key={faq.question}
                  className="app-surface-subtle rounded-lg p-3.5 space-y-1"
                >
                  <h4 className="text-xs sm:text-sm font-bold">
                    <MathText text={rich?.questionMath ?? faq.question} />
                  </h4>
                  <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
                    <MathText text={rich?.answerMath ?? faq.answer} />
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {unitInfo && (
        <nav
          aria-label={t('関連単元とリファレンス', 'Related units and reference')}
          className="border-t border-[var(--border-subtle)] pt-3 space-y-2 no-print"
        >
          <h3 className="text-xs sm:text-sm font-bold">
            {t(
              `関連単元（${subjectInfo ? getSubjectName(subjectInfo, locale) : ''}）・リファレンス`,
              `Related ${subjectInfo ? getSubjectName(subjectInfo, locale) : ''} Units & Reference`
            )}
          </h3>
          <ul className="flex flex-wrap gap-2 text-xs">
            {siblingUnits.map((rel) => (
              <li key={rel.id}>
                <a
                  href={buildRoutePath(rel.id, 'all', '', locale)}
                  onClick={(e) => {
                    if (onNavigateUnit && isPlainLeftClick(e)) {
                      e.preventDefault();
                      onNavigateUnit(rel.id);
                    }
                  }}
                  className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium hover:underline"
                >
                  <span>{getUnitTitle(rel, locale)}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
            <li>
              <a
                href={buildRoutePath('reference', 'all', '', locale)}
                onClick={(e) => {
                  if (onOpenReference && isPlainLeftClick(e)) {
                    e.preventDefault();
                    onOpenReference();
                  }
                }}
                className="interactive-btn app-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--accent-color)] hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t('公式チートシート・単位換算', 'Formula Cheat Sheet & Unit Converter')}
                </span>
              </a>
            </li>
          </ul>
        </nav>
      )}

      {onOpenFeedback && (
        <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
          <span className="app-text-muted">
            {t(
              'この単元の数式・符号・図解・演習問題にお気づきの点がありますか？',
              'Spotted a formula, sign convention, diagram, or exercise issue in this unit?'
            )}
          </span>
          <button
            type="button"
            onClick={() =>
              onOpenFeedback({
                unitId,
                unitTitle: unitInfo ? getUnitTitle(unitInfo, locale) : unitMeta?.shortTitle,
                category: 'formula',
              })
            }
            className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <span>
              {t('現在の計算条件付きで誤りを報告する', 'Report Error with Current Parameters')}
            </span>
          </button>
        </div>
      )}
    </section>
  );
};
