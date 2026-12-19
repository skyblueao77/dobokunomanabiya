import { Accessibility, ArrowLeft, BookOpen, ExternalLink, Lock, Scale, ShieldAlert } from 'lucide-react';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { useI18n } from '../utils/i18n';

const CURRENT_YEAR = new Date().getFullYear();

interface LegalPageProps {
  onBackToPortal: () => void;
}

export default function LegalPage({ onBackToPortal }: LegalPageProps) {
  const { locale, isEn, t } = useI18n();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={buildRoutePath('home', 'all', '', locale)}
          onClick={(e) => {
            if (isPlainLeftClick(e)) {
              e.preventDefault();
              onBackToPortal();
            }
          }}
          className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-[var(--border-control)] px-3 py-1.5 text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('ポータルへ戻る', 'Back to Portal')}
        </a>

        <nav
          aria-label={t('法的・倫理的情報ナビゲーション', 'Legal & policy sections')}
          className="flex flex-wrap gap-2 text-xs"
        >
          <a
            href="#disclaimer"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                scrollToSection('disclaimer');
              }
            }}
            className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
          >
            {t('免責事項', 'Disclaimer')}
          </a>
          <a
            href="#terms"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                scrollToSection('terms');
              }
            }}
            className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
          >
            {t('利用規約', 'Terms of Use')}
          </a>
          <a
            href="#privacy"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                scrollToSection('privacy');
              }
            }}
            className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
          >
            {t('プライバシー・外部送信', 'Privacy')}
          </a>
          <a
            href="#ethics"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                scrollToSection('ethics');
              }
            }}
            className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
          >
            {t('技術者倫理', 'Engineering Ethics')}
          </a>
          <a
            href="#accessibility"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                scrollToSection('accessibility');
              }
            }}
            className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
          >
            {t('アクセシビリティ方針', 'Accessibility')}
          </a>
        </nav>
      </div>

      <header className="app-surface rounded-xl p-4 sm:p-6 space-y-2">
        <h1 id="main-content" tabIndex={-1} className="text-lg sm:text-2xl font-bold">
          {isEn ? (
            'Terms, Disclaimer, Privacy Policy, Engineering Ethics & Accessibility'
          ) : (
            <>
              利用規約・<wbr />免責事項・<wbr />プライバシーポリシー・<wbr />技術者倫理・<wbr />アクセシビリティ方針
            </>
          )}
        </h1>
        <p className="text-sm app-text-muted">
          {t(
            '「土木の学び舎」（以下「本サイト」といいます）をご利用いただくにあたり、法的・倫理的・アクセシビリティの観点から以下の事項をご確認ください。本サイトを利用した時点で、これらの内容に同意したものとみなします。',
            'Please review the following legal, ethical, and accessibility policies before using Doboku no Manabiya ("this site"). By using this site, you agree to these terms.'
          )}
        </p>
        <p className="text-xs app-text-muted font-mono-num">
          {t(
            '制定日：2026年11月16日 ／ 最終改定日：2026年12月18日',
            'Established: Nov 16, 2026 / Last Updated: Dec 18, 2026'
          )}
        </p>
      </header>

      {/* 1. 免責事項 */}
      <section id="disclaimer" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t('1. 免責事項（実務設計への使用禁止）', '1. Disclaimer (Practical Engineering Use Prohibited)')}
          </h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed">
          <div className="app-notice-banner rounded-lg p-4 space-y-1.5">
            <p className="font-bold app-notice-accent">
              {t(
                '開発中（WIP）のお知らせ：本サイトには多くの誤りが含まれる可能性があります',
                'Work in Progress (WIP): This site may contain significant errors'
              )}
            </p>
            <p>
              {isEn ? (
                <>
                  This site is an experimental educational prototype currently under active
                  development. Explanations, formulas, computation logic, numerical outputs,
                  diagrams, and exercise solutions may contain{' '}
                  <strong>errors or unverified statements</strong>. Always verify against
                  university/KOSEN textbooks and official design standards, and use solely as a
                  supplementary learning aid.
                </>
              ) : (
                <>
                  本サイトは現在開発中の試作・学習支援サイトであり、掲載されている解説文、数式、計算ロジック、数値結果、グラフ・図解および演習問題の解答には
                  <strong>多くの誤りや未検証の記述</strong>
                  が含まれる可能性があります。必ず大学・高専の教科書や公的基準と照合のうえ、補助的な参考資料としてのみご利用ください。
                </>
              )}
            </p>
          </div>

          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 space-y-1.5">
            <p className="font-bold text-amber-700 dark:text-amber-300">
              {t(
                '重要：教育・学習目的限定（実務設計・経営判断への使用禁止）',
                'Important: Educational Use Only (No Design or Operational Use)'
              )}
            </p>
            <p>
              {isEn ? (
                <>
                  Calculation results, charts, diagrams, and simulations on this site are provided
                  solely to aid conceptual learning in civil engineering and mathematical
                  programming.{' '}
                  <strong>
                    Never use them for real civil or building structural design, construction
                    planning, safety checks, regulatory submissions, capital investment, procurement,
                    emergency dispatch, or budget allocation.
                  </strong>{' '}
                  In practice, always follow applicable laws, official standards (highway bridge
                  specifications, geotechnical codes, hydraulic handbooks, etc.), and licensed
                  professional engineers.
                </>
              ) : (
                <>
                  本サイトで提供される計算結果、グラフ、図解およびシミュレーションは、土木工学および数理計画の概念理解と学習支援のみを目的としています。
                  <strong>
                    実際の土木構造物・建築物の設計、施工計画、安全照査、公的機関への申請、ならびに事業投資判断、資材調達・発注、緊急配車、予算配分などの実務意思決定には絶対に使用しないでください。
                  </strong>
                  実務においては、必ず関係法令、最新の各種設計基準（道路橋示方書、地盤工学会基準、水理公式集等）および有資格者（技術士等）の専門的判断に従ってください。
                </>
              )}
            </p>
          </div>

          <ul className="list-disc pl-5 space-y-2 app-text-muted">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('開発途上の品質と誤りの存在：', 'Work-in-progress quality & errors: ')}
              </strong>
              {t(
                '本サイトは継続的な開発・検証の途上にあり、物理式・境界条件・符号規約・表示文言・数値計算の実装に多数の誤りが残存している可能性があります。内容の正確性・完全性・最新性は一切保証されません。',
                'This site is under continuous development and verification; errors may remain in equations, boundary conditions, sign conventions, wording, and numerical routines. Accuracy, completeness, and timeliness are not warranted.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('モデルの単純化と計算精度：', 'Model simplifications & precision: ')}
              </strong>
              {t(
                '本サイトのシミュレーションは教育上の分かりやすさを優先し、一様地盤・理想弾塑性体・定常流などの物理的単純化や、確定論的・線形近似・単一目的関数による数理計画モデルの単純化に基づいています。また、数値計算上の丸め誤差・局所解への収束やプログラム上の不具合等により、厳密解や実際の現象と異なる結果が生じる場合があります。',
                'Simulations prioritize pedagogical clarity via idealized assumptions (homogeneous soil, ideal elasticity, steady flow, deterministic/linear models, single objectives). Floating-point rounding, local minima, or software bugs may cause results to differ from exact values or real behavior.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('損害賠償の免責：', 'Limitation of liability: ')}
              </strong>
              {t(
                '本サイトの利用、または利用できなかったことにより生じた直接的・間接的ないかなる損害についても、運営者の故意または重過失による場合を除き、運営者は一切の責任を負いません。',
                'Except in cases of willful misconduct or gross negligence, the maintainers assume no liability for any direct or indirect damages arising from the use or inability to use this site.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('外部リンク：', 'External links: ')}
              </strong>
              {t(
                '本サイトから外部サイトへのリンクが含まれる場合、リンク先の内容や安全性について運営者は責任を負いません。',
                'The maintainers are not responsible for the content or safety of any external websites linked from this site.'
              )}
            </li>
          </ul>
        </div>
      </section>

      {/* 2. 利用規約 */}
      <section id="terms" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <Scale className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">{t('2. 利用規約', '2. Terms of Use')}</h2>
        </div>

        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed app-text-muted">
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('適用範囲：', 'Scope: ')}
            </strong>
            {t(
              '本規約は、本サイトの閲覧およびすべての機能の利用に適用されます。',
              'These terms govern all browsing and use of features on this site.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('知的財産権：', 'Intellectual property: ')}
            </strong>
            {t(
              '本サイトの公開ソースコードは MIT License に基づき提供されています。一方、教材の解説文章・オリジナル演習問題・図表・ブランド表記等の著作権および知的財産権は運営者または正当な権利者に帰属し、私的学習利用や著作権法上の適法な引用の範囲を超えた無断転載・複製・商用再配布を禁止します。',
              'The public source code of this site is provided under the MIT License. Instructional explanations, original exercises, diagrams, and branding remain the intellectual property of their respective authors; unauthorized reproduction or commercial redistribution beyond private study and fair quotation is prohibited.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('禁止事項：', 'Prohibited conduct: ')}
            </strong>
            {t(
              '本サイトの運営を妨害する行為、過度な負荷をかける自動アクセス、不正アクセス、法令または公序良俗に反する行為を禁止します。',
              'Disrupting site operations, excessive automated traffic, unauthorized access, or any unlawful or abusive conduct is prohibited.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('内容の変更・終了：', 'Changes & termination: ')}
            </strong>
            {t(
              '運営者は、事前の予告なく本サイトの内容を変更、一時中断、または終了する場合があります。',
              'The maintainers may modify, suspend, or discontinue the site at any time without prior notice.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('運営者・連絡窓口：', 'Maintainer & contact: ')}
            </strong>
            {t(
              '本サイトは個人（ハンドルネーム：skyblueao77）が教育・学習支援を目的として非営利で開発・運営しています。お問い合わせ・誤りの指摘等は、',
              'This site is developed and maintained non-commercially by an individual (handle: skyblueao77) for educational purposes. For inquiries or corrections, please reach out via '
            )}
            <a
              href="https://github.com/skyblueao77/dobokunomanabiya/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="underline inline-flex items-center gap-0.5 text-[var(--text-primary)] hover:text-blue-700 dark:hover:text-blue-400"
            >
              {t('GitHub Issues', 'GitHub Issues')}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            {t(' よりご連絡ください（本サイト内での特定商取引法に基づく有償販売等は行っておりません）。', ' (no paid goods or services are sold on this site).')}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('準拠法・管轄：', 'Governing law & jurisdiction: ')}
            </strong>
            {t(
              '本規約の解釈にあたっては日本法を準拠法とし、本サイトに関して紛争が生じた場合には、運営者の住所地を管轄する日本の裁判所を第一審の専属的合意管轄裁判所とします。',
              'These terms are governed by the laws of Japan, and any dispute shall be subject to the exclusive jurisdiction of the Japanese court having jurisdiction over the maintainer’s residence in the first instance.'
            )}
          </li>
        </ul>
      </section>

      {/* 3. プライバシーポリシー・外部送信 */}
      <section id="privacy" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <Lock className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t(
              '3. プライバシーポリシーおよび外部送信について',
              '3. Privacy Policy & External Data Transmission'
            )}
          </h2>
        </div>

        <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed app-text-muted">
          <li>
            <strong className="text-[var(--text-primary)]">
              {t(
                '個人情報の不収集と任意の誤り報告：',
                'No personal data collection & optional bug reports: '
              )}
            </strong>
            {t(
              '本サイトは通常の閲覧・学習においてブラウザ上で完結する静的ウェブアプリケーションであり、氏名、メールアドレス、アカウント情報などの個人情報をサーバー側で収集・保存することはありません。ただし、利用者が任意で「誤りの報告・改善リクエスト」フォームを送信した場合に限り、入力された報告内容および再現確認用の対象ページURL（個人情報を除いた技術情報）が本サイトのサーバー（Cloudflare Workers）へ送信・記録されます。送信されたデータは内容の確認および教材・機能の改善目的のみに使用し、対応完了等により不要になり次第速やかに削除します。報告フォームには氏名や連絡先などの個人情報を入力しないでください。',
              'This site runs client-side in your browser during normal browsing and study and collects no names, emails, or account credentials on a server. Only when you voluntarily submit the "Report Error / Feedback" form are the report text and target route/parameters (with automated email/phone masking) sent to our Cloudflare Workers backend. Submitted data is used solely to verify and improve the site and is promptly deleted once no longer needed. Please do not enter personal contact information in feedback submissions.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('ブラウザ保存領域（localStorage）の利用：', 'Use of localStorage: ')}
            </strong>
            {isEn ? (
              <>
                To persist completed units and exercises (under{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v2
                </code>
                , plus legacy{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v1
                </code>
                ) and display theme preferences (
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  color-scheme
                </code>
                ), this site uses browser{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  localStorage
                </code>
                . This data stays solely on your device and is never sent to external servers; you can
                clear it anytime in browser site settings.
              </>
            ) : (
              <>
                本サイトでは、学習の進捗状況（完了した単元・演習問題：キー{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v2
                </code>{' '}
                および旧{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v1
                </code>
                ）および画面表示テーマ設定（ライト／ダークモード：キー{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  color-scheme
                </code>
                ）を保持するために、お使いのブラウザの{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  localStorage
                </code>{' '}
                を使用しています。これらのデータはお客様の端末内にのみ保存され、外部サーバーへ送信されることはありません。ブラウザの設定からサイトデータを消去することでいつでも削除可能です。
              </>
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t(
                'フォント表示と外部フォント CDN 通信の不使用：',
                'Self-hosted math fonts & zero external CDN requests: '
              )}
            </strong>
            {t(
              '本サイトでは、お使いの端末に標準搭載されているシステムフォント（日本語ゴシック体・等幅フォント）および自己ホストした数式表示用フォント（KaTeX）のみを使用しており、Google Fonts 等の外部フォント CDN への通信（IP アドレスや User-Agent の外部送信）は行いません。',
              'This site uses only OS system fonts and self-hosted KaTeX math fonts. It makes zero outbound requests to third-party font CDNs such as Google Fonts.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t(
                'アクセス解析（Cloudflare Web Analytics）：',
                'Privacy-first analytics (Cloudflare Web Analytics): '
              )}
            </strong>
            {isEn ? (
              <>
                To understand aggregate site usage and measure Core Web Vitals performance, this
                site uses cookieless Cloudflare Web Analytics (script:{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://static.cloudflareinsights.com/beacon.min.js
                </code>
                ; telemetry endpoint:{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://cloudflareinsights.com
                </code>
                ). It does not set cookies, use{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  localStorage
                </code>{' '}
                for tracking, collect personal identifiers, or track visitors across websites.
              </>
            ) : (
              <>
                サイトの利用状況の把握と表示性能（Core Web Vitals）改善のため、Cookie を使用しないプライバシー重視のアクセス解析ツール「Cloudflare Web Analytics」（スクリプト配信元：
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://static.cloudflareinsights.com/beacon.min.js
                </code>
                、計測送信先：
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://cloudflareinsights.com
                </code>
                ）を導入しています。Cookie の発行、
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  localStorage
                </code>{' '}
                による行動追跡、個人を特定する情報の収集、およびサイト横断のトラッキングは一切行いません。
              </>
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('Cookie・広告トラッキングの不使用：', 'No cookies or ad tracking: ')}
            </strong>
            {t(
              '本サイトは広告配信や個人を横断的に追跡するサードパーティ Cookie・行動ターゲティング広告を使用していません。',
              'This site uses no advertising cookies or cross-site behavioral ad tracking.'
            )}
          </li>
          <li>
            <strong className="text-[var(--text-primary)]">
              {t('ホスティング基盤における通信ログ：', 'Hosting infrastructure logs: ')}
            </strong>
            {t(
              '本サイトの配信には Cloudflare 等の静的ホスティング基盤を利用しており、インフラ提供者のセキュリティおよび安定運用のため、アクセス元の IP アドレス等の標準的な通信ログが処理される場合があります。',
              'Static assets and edge routes are served via Cloudflare infrastructure, which may process standard network access logs (such as client IP addresses) for security and reliability.'
            )}
          </li>
        </ul>
      </section>

      {/* 4. 技術者倫理・学術的誠実性 */}
      <section id="ethics" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t('4. 技術者倫理と学術的誠実性', '4. Engineering Ethics & Academic Integrity')}
          </h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed app-text-muted">
          <p>
            {t(
              '土木工学および社会基盤計画は、道路・橋梁・河川・地盤・輸送網などの社会インフラを通じて、人々の生命・財産および安全な暮らしを支える重要な学問・技術分野です。本サイトは、以下の倫理的姿勢を重視しています。',
              'Civil engineering and infrastructure planning protect public safety, livelihoods, and resilience across roads, bridges, rivers, foundations, and transport networks. This site emphasizes the following ethical principles:'
            )}
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('ブラックボックス化への戒め：', 'Guard against black-box usage: ')}
              </strong>
              {t(
                '計算ツールやソフトウェアの出力を無批判に鵜呑みにせず、常に背後にある力学原理・最適化条件・仮定条件・物理的および工学的意味を理解し、妥当性を自ら検証する姿勢を大切にしてください。',
                'Never accept software output uncritically; always examine the underlying mechanics, optimality conditions, modeling assumptions, and physical plausibility.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('数理最適化における価値判断と社会的責任：', 'Value judgments in optimization: ')}
              </strong>
              {t(
                '最適化手法が示す「最適解」は、設定した単一の目的関数と制約のもとでの数学的帰結に過ぎません。実務の計画立案では、総費用や総距離といった効率性だけでなく、公平性・人命や構造物の安全性・環境負荷・災害時の冗長性（レジリエンス）など、数値化しにくい価値判断との両立が技術者に求められます。',
                'An "optimal solution" is merely the mathematical consequence of a chosen objective function and constraints. Real infrastructure planning requires balancing cost efficiency with safety, equity, environmental impact, and disaster resilience.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('学術的誠実性（Academic Integrity）：', 'Academic integrity: ')}
              </strong>
              {t(
                '本サイトの計算機能や演習解説は、自らの理解を深めるための補助教材として提供されています。学校の課題や試験において、理解を伴わないまま結果を転記する等の不正行為には使用しないでください。',
                'Calculators and worked steps are provided to support genuine understanding. Do not copy outputs blindly for graded assignments or examinations.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('知的財産権および講義資料等の適切な取り扱い：', 'Respect for instructional copyright: ')}
              </strong>
              {t(
                '本サイトの教材・問題設定・解説文は、著作権の保護対象とならない一般的な学術理論および標準的手法に基づき独自に作成されています。大学等の学習管理システム（LMS）等で配布される講義資料・スライド・授業動画の無断転載や再配布は一切行わない方針をとっており、利用者の皆様にも各教育機関の規程および著作権の遵守を求めます。',
                'Content on this site is authored independently from standard engineering theory and public mathematical methods. We do not reproduce third-party university slides or LMS materials and ask learners to respect institutional policies as well.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('カリキュラム編成方針：', 'Curriculum design policy: ')}
              </strong>
              {t(
                '本サイトの科目・単元構成は、公的な教育参照基準および一般的な土木工学・数理計画のカリキュラム体系を参考に独自に編成しています。特定の大学・高専の講義シラバスや教科書と同一の構成を意図するものではありません。',
                'The subject and unit structure is independently organized with reference to public educational standards and general civil engineering / optimization curriculum frameworks, rather than any single university syllabus or textbook.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('生成AIの利用について：', 'Use of generative AI: ')}
              </strong>
              {t(
                '本サイトのプログラム実装、解説文・演習問題の下書き作成、翻訳および検証作業の一部において生成AIを活用しています。生成AIの出力には誤りや不適切な表現が含まれる可能性があるため、必ず教科書・公的基準と照合のうえ学習補助としてご利用ください。',
                'Generative AI tools are used to assist with parts of software implementation, drafting explanations and exercises, translation, and verification. Because AI-generated output may contain errors, always verify formulas and explanations against standard textbooks and official design codes.'
              )}
            </li>
          </ul>
        </div>
      </section>

      {/* 5. ウェブアクセシビリティ方針 */}
      <section id="accessibility" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <Accessibility className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t('5. ウェブアクセシビリティ方針（合理的配慮）', '5. Web Accessibility Policy')}
          </h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed app-text-muted">
          <p>
            {t(
              '「土木の学び舎」は、改正障害者差別解消法の趣旨および日本産業規格（JIS X 8341-3:2016）ならびに国際規格 WCAG 2.2（ISO/IEC 40500:2025）の考え方を踏まえ、年齢や障害の有無、利用環境にかかわらず誰もが土木工学・数理計画を学べるウェブサイトの実現を目指しています。',
              'Guided by JIS X 8341-3:2016 and WCAG 2.2 (ISO/IEC 40500:2025), Doboku no Manabiya aims to make civil engineering and optimization education accessible across devices and assistive technologies.'
            )}
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('対象範囲と目標とする達成基準：', 'Scope & target conformance: ')}
              </strong>
              {t(
                '本サイト全体（ポータル一覧、各単元シミュレーター、公式・単位換算ページ /reference、法務・方針ページ /legal、および英語版 /en）において、WCAG 2.2 レベル AA（および JIS X 8341-3:2016 適合レベル AA）への準拠を目標として設計・改善を行っています。',
                'All pages—portal, interactive unit simulators, formula reference (/reference), legal policies (/legal), and the English edition (/en)—are designed and audited against WCAG 2.2 Level AA (and JIS X 8341-3:2016 AA).'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('主な取り組み：', 'Key accessibility measures: ')}
              </strong>
              {t(
                'キーボード操作（スキップリンク、フォーカス可視化、スティッキーヘッダーによるフォーカス遮蔽の防止）、スクリーンリーダー向けの見出し階層・ランドマーク・ライブリージョン通知、ライト／ダークモードおよび強制カラーモード（Forced Colors）対応、タッチ操作に配慮したターゲットサイズ確保を実施しています。',
                'Full keyboard navigation (skip links, visible focus rings, sticky-header scroll padding), semantic landmarks and heading hierarchy, aria-live announcements, light/dark/forced-colors support, and generous touch target sizing.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('今後の課題と合理的配慮のご相談：', 'Feedback & accommodations: ')}
              </strong>
              {t(
                'インタラクティブな SVG 図解やリアルタイム数式表示（KaTeX）の一部において、支援技術での詳細な読み上げに制約が残る場合があります。利用上の障壁や代替手段・合理的配慮に関するご要望は、',
                'Some complex interactive SVG diagrams or live KaTeX formulas may still present assistive-technology limitations. Please share accessibility barriers or requests via '
              )}{' '}
              <a
                href="https://github.com/skyblueao77/dobokunomanabiya/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="underline inline-flex items-center gap-0.5 text-[var(--text-primary)] hover:text-blue-700 dark:hover:text-blue-400"
              >
                {t('GitHub Issues（土木の学び舎）', 'GitHub Issues (Doboku no Manabiya)')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {isEn ? '.' : ' よりお知らせください。'}
            </li>
          </ul>
        </div>
      </section>

      {/* 6. 著作権表記およびオープンソースライセンス */}
      <section className="app-surface rounded-xl p-4 sm:p-6 space-y-3 text-sm app-text-muted">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {t(
            '6. 著作権表記およびオープンソースソフトウェア（OSS）ライセンス',
            '6. Copyright Notice & Open-Source Software Licenses'
          )}
        </h2>
        <p className="text-xs leading-relaxed">
          {t(
            '本サイトのフロントエンド構築および数式・UI 表示には、以下のオープンソースソフトウェアを利用しています：React / React DOM（MIT License）、KaTeX（MIT License）、Lucide React（ISC License）、@oddbird/popover-polyfill（BSD-3-Clause License）。各ライブラリの著作権はそれぞれの開発者に帰属します。',
            'This frontend is built with React / React DOM (MIT License), KaTeX (MIT License), Lucide React (ISC License), and @oddbird/popover-polyfill (BSD-3-Clause License). All trademarks and copyrights belong to their respective maintainers.'
          )}
        </p>
        <p className="pt-1 text-xs">
          © {CURRENT_YEAR}{' '}
          {t('土木の学び舎', 'Doboku no Manabiya')} (Source code licensed under the MIT License).
        </p>
      </section>
    </div>
  );
}
