import React from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';

interface WipNoticeBannerProps {
  showDisclaimerLink?: boolean;
  showFeedbackButton?: boolean;
  onOpenDisclaimer?: () => void;
  onOpenFeedback?: () => void;
}

export const WipNoticeBanner: React.FC<WipNoticeBannerProps> = ({
  showDisclaimerLink = true,
  showFeedbackButton = true,
  onOpenDisclaimer,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();

  return (
    <aside
      aria-label={t(
        '学習補助専用および内容の正確性に関するお知らせ',
        'Notice on study-aid-only use and content verification'
      )}
      className="app-notice-banner rounded-sm px-2.5 sm:px-3 py-0.5 md:py-0 mb-2 md:mb-2.5 text-xs leading-snug"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <details className="wip-disclosure group flex-1 min-w-0">
          <summary className="wip-summary flex flex-nowrap items-center gap-1.5 min-h-[36px] md:min-h-[30px] cursor-pointer list-none">
            <span className="flex-1 min-w-0 truncate text-[12px]">
              {t(
                '学習補助専用（実務設計不可・教科書と照合してください）',
                'Study aid only — not for practical design; verify with textbooks'
              )}
            </span>
            <span aria-hidden="true" className="text-[var(--border-control)] shrink-0">
              {t('｜', '|')}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[12px] font-medium app-notice-accent hover:underline shrink-0 whitespace-nowrap">
              <span>{t('詳細・免責', 'Details & disclaimer')}</span>
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </span>
          </summary>
          <div className="py-2 mt-0.5 border-t border-[var(--notice-border)] space-y-2 text-xs sm:text-[13px]">
            <p>
              {t(
                '本サイトは公開後も継続的に内容の検証・改善を行っています。解説文・数式・計算ロジック・図解・演習問題の解答には誤りやモデルの単純化が含まれる可能性があるため、学習の補助参考としてのみご利用いただき、必ず大学・高専の教科書や公的基準と照合してください。実務設計・施工・試験解答等への利用はできません。',
                'This site undergoes ongoing verification and improvement. Explanations, formulas, calculation logic, diagrams, and exercise solutions may contain errors or idealized simplifications. Use only as a supplementary study aid and always verify against textbooks and official design standards. Do not use for practical design, construction, or exam submissions.'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {showDisclaimerLink && onOpenDisclaimer && (
                <a
                  href={buildRoutePath('legal', 'all', '', locale)}
                  onClick={(e) => handleSpaLinkClick(e, onOpenDisclaimer)}
                  className="app-notice-accent inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2 cursor-pointer min-h-[44px] md:min-h-0 py-1"
                >
                  {t('免責事項・利用規約・検証方針', 'Disclaimer, terms & verification policy')}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {showFeedbackButton && onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="md:hidden interactive-btn inline-flex items-center gap-1 text-xs font-semibold app-notice-accent underline underline-offset-2 px-1 py-2 min-h-[44px] cursor-pointer shrink-0 no-print"
                >
                  <span>{t('誤り報告', 'Report error')}</span>
                </button>
              )}
            </div>
          </div>
        </details>

        {showFeedbackButton && onOpenFeedback && (
          <div className="hidden md:inline-flex items-center gap-2 shrink-0 no-print">
            <span aria-hidden="true" className="text-[var(--border-control)]">
              {t('｜', '|')}
            </span>
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center text-[12px] font-medium app-notice-accent hover:underline cursor-pointer whitespace-nowrap min-h-[30px]"
            >
              <span>{t('誤り報告', 'Report error')}</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
