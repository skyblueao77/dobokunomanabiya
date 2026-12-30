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
        '学習用・実務利用不可に関する注意',
        'Notice on educational use and verification'
      )}
      className="app-notice-banner rounded-sm px-2.5 sm:px-3 py-0.5 md:py-0 mb-2 md:mb-2.5 text-xs leading-snug"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <details className="wip-disclosure group flex-1 min-w-0">
          <summary className="wip-summary flex flex-nowrap items-center gap-1.5 min-h-[36px] md:min-h-[30px] cursor-pointer list-none">
            <span className="flex-1 min-w-0 truncate text-[12px]">
              {t(
                '学習用の計算ノートです（実務設計には使わず、教科書と照合してください）',
                'Educational calculation notebook — not for practical design; cross-check with textbooks'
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
                '解説・数式・図解・演習の解答には誤りやモデルの単純化が残っている場合があります。符号や値は教科書・公的基準で確認のうえ使ってください。実務の設計・施工・試験解答への流用はできません。',
                'Explanations, formulas, diagrams, and exercise answers may contain errors or idealized simplifications. Check signs and values against textbooks and official standards. Do not use for practical design, construction, or exam submissions.'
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
