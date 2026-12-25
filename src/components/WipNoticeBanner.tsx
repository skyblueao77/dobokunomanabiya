import React from 'react';
import { AlertTriangle, ArrowRight, ChevronDown, MessageSquareWarning } from 'lucide-react';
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
        '学習補助専用および内容の正確性に関する重要なお知らせ',
        'Important notice on study-aid-only use and content verification'
      )}
      className="app-notice-banner rounded-xl px-3 py-1 md:py-1.5 mb-2 md:mb-2.5 text-xs sm:text-sm leading-snug"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <details className="wip-disclosure group flex-1 min-w-0">
          <summary className="wip-summary flex flex-nowrap items-center gap-1.5 md:gap-2 min-h-[40px] md:min-h-[30px] cursor-pointer list-none">
            <AlertTriangle
              className="h-4 w-4 shrink-0 app-notice-accent"
              aria-hidden="true"
            />
            <span className="app-notice-badge inline-flex items-center rounded px-1.5 md:px-2 py-0.5 text-[11px] font-bold tracking-wide shrink-0">
              <span className="md:hidden">{t('学習補助', 'Study Aid')}</span>
              <span className="hidden md:inline">{t('継続検証中', 'Ongoing Verification')}</span>
            </span>
            <span className="font-semibold flex-1 min-w-0 truncate text-xs sm:text-[13px]">
              {t(
                '教育・学習補助専用（実務設計への利用禁止・教科書との照合必須）',
                'Educational use only — never use for practical engineering design; verify with textbooks'
              )}
            </span>
            <span className="inline-flex items-center gap-0.5 md:gap-1 text-xs font-semibold app-notice-accent shrink-0">
              <span>{t('詳細', 'Details')}</span>
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </span>
          </summary>
          <div className="pt-2.5 mt-1.5 border-t border-[var(--notice-border)]/30 space-y-2 text-xs sm:text-sm">
            <p>
              {t(
                '本サイトは公開後も継続的に内容の検証・改善を行っています。解説文・数式・計算ロジック・図解・演習問題の解答には誤りやモデルの単純化が含まれる可能性があるため、学習の補助参考としてのみご利用いただき、必ず大学・高専の教科書や公的基準と照合してください（実務設計・施工・試験解答等への利用は厳禁です）。',
                'This site undergoes ongoing verification and improvement. Explanations, formulas, calculation logic, diagrams, and exercise solutions may contain errors or idealized simplifications. Use only as a supplementary study aid and always verify against university/KOSEN textbooks and official design standards (practical design, construction, or exam submission use is strictly prohibited).'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {showDisclaimerLink && onOpenDisclaimer && (
                <a
                  href={buildRoutePath('legal', 'all', '', locale)}
                  onClick={(e) => handleSpaLinkClick(e, onOpenDisclaimer)}
                  className="app-notice-accent inline-flex items-center gap-1 text-xs font-bold underline underline-offset-2 cursor-pointer min-h-[44px] md:min-h-0 py-1"
                >
                  {t(
                    '免責事項・利用規約・検証方針を確認する',
                    'Review Disclaimer, Terms & Verification Policy'
                  )}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {showFeedbackButton && onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="md:hidden interactive-btn app-notice-badge inline-flex items-center gap-1 rounded-lg px-3 py-2 min-h-[44px] text-xs font-bold cursor-pointer shrink-0 no-print"
                >
                  <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('誤りを報告', 'Report Error')}</span>
                </button>
              )}
            </div>
          </div>
        </details>

        {showFeedbackButton && onOpenFeedback && (
          <button
            type="button"
            onClick={onOpenFeedback}
            className="hidden md:inline-flex interactive-btn app-notice-badge items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer shrink-0 no-print"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('誤りを報告', 'Report Error')}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
