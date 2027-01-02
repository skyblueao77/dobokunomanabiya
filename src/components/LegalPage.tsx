import { Accessibility, ArrowLeft, BookOpen, ExternalLink, Lock, Scale, ShieldAlert } from 'lucide-react';
import { UNIT_METADATA_LIST } from '../data/unitRegistry';
import { buildRoutePath, handleSpaLinkClick } from '../utils/router';
import { useI18n } from '../utils/i18n';

const CURRENT_YEAR = new Date().getFullYear();
const TOTAL_EXERCISE_COUNT = UNIT_METADATA_LIST.reduce((sum, unit) => sum + unit.exerciseIds.length, 0);

const LEGAL_TOC_SECTIONS = [
  { id: 'about', ja: 'このノートについて', en: 'About' },
  { id: 'disclaimer', ja: '免責事項', en: 'Disclaimer' },
  { id: 'terms', ja: '利用規約', en: 'Terms of Use' },
  { id: 'privacy', ja: 'プライバシー・外部送信', en: 'Privacy' },
  { id: 'ethics', ja: '技術者倫理', en: 'Engineering Ethics' },
  { id: 'accessibility', ja: 'アクセシビリティ方針', en: 'Accessibility' },
  { id: 'copyright', ja: '著作権・OSSライセンス', en: 'Copyright & OSS' },
] as const;

interface LegalPageProps {
  onBackToPortal: () => void;
}

export default function LegalPage({ onBackToPortal }: LegalPageProps) {
  const { locale, isEn, t } = useI18n();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={buildRoutePath('home', 'all', '', locale)}
          onClick={(e) => handleSpaLinkClick(e, onBackToPortal)}
          className="interactive-btn inline-flex items-center gap-2 rounded-lg border border-[var(--border-control)] px-3 py-1.5 text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('ポータルへ戻る', 'Back to Portal')}
        </a>

        <nav
          aria-label={t('法的・倫理的情報ナビゲーション', 'Legal & policy sections')}
          className="flex flex-wrap gap-2 text-xs"
        >
          {LEGAL_TOC_SECTIONS.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              onClick={(e) => handleSpaLinkClick(e, () => scrollToSection(sec.id))}
              className="interactive-btn rounded-md border border-[var(--border-control)] px-2.5 py-1 cursor-pointer"
            >
              {t(sec.ja, sec.en)}
            </a>
          ))}
        </nav>
      </div>

      <header className="app-surface rounded-xl p-4 sm:p-6 space-y-2">
        <h1 id="main-content" tabIndex={-1} className="text-lg sm:text-2xl font-bold">
          {isEn ? (
            'About, Terms, Disclaimer, Privacy, Engineering Ethics & Accessibility'
          ) : (
            <>
              このノートについて・<wbr />利用規約・<wbr />免責事項・<wbr />プライバシー・<wbr />技術者倫理・<wbr />アクセシビリティ方針
            </>
          )}
        </h1>
        <p className="text-sm app-text-muted">
          {t(
            '「土木の学び舎」の制作背景、検証している範囲、利用上のルールと方針をまとめています。',
            'Background on how Doboku no Manabiya is built and checked, along with its terms, privacy, ethics, and accessibility policies.'
          )}
        </p>
        <p className="text-xs app-text-muted font-num">
          {t(
            '制定日：2026年11月16日 ／ 最終改定日：2027年1月2日',
            'Established: Nov 16, 2026 / Last Updated: Jan 2, 2027'
          )}
        </p>
      </header>

      {/* 0. このノートについて */}
      <section id="about" className="app-surface rounded-xl p-4 sm:p-6 space-y-3 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <BookOpen className="h-5 w-5 text-[var(--accent-color)] shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t('この計算ノートについて', 'About this notebook')}
          </h2>
        </div>
        <div className="space-y-2.5 text-sm leading-relaxed app-text-muted">
          <p>
            {t(
              '土木工学の演習で「紙で出した答えの符号が合っているか分からない」「数式だけ見てもパラメータを動かしたときの変化が追えない」という場面を埋めるため、個人（skyblueao77）が学習・復習用の計算ノートとして作っています。',
              'This started as a personal calculation notebook (maintained by skyblueao77) for studying and reviewing signs, units, and parameter sensitivity alongside standard civil engineering exercises.'
            )}
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('生成AIの活用範囲：', 'How generative AI is used: ')}
              </strong>
              {t(
                'UIコード、計算ソルバー実装、解説文・演習問題の初稿、英語版テキストの翻訳など、制作全般で生成AIを活用しています。',
                'Generative AI is used across the project, including UI code, solver implementations, initial drafts of explanations and exercises, and English translations.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('自動テストと確認範囲：', 'Automated tests & verification scope: ')}
              </strong>
              {t(
                `主要ソルバーと演習${TOTAL_EXERCISE_COUNT}問の数値・境界条件・符号規約（土質力学＝圧縮正、BMD＝下側引張正）は、Vitest 単体テストおよび Playwright E2E テストによる自動検証でチェックしています（すべての問を網羅的に手計算で再検算しているわけではないため、誤りがあればお知らせください）。`,
                `Core solvers and all ${TOTAL_EXERCISE_COUNT} exercises—including sign conventions (soil compression+, tension-side BMD) and boundary cases—are checked through automated verification via Vitest unit tests and Playwright E2E tests (not every problem has been exhaustively re-checked by hand, so please let us know if you find any errors).`
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('間違いを見つけたら：', 'Spotted an error? ')}
              </strong>
              {t('符号の向き・単位・解説の違和感など、1行でも構わないので ', 'Even a one-line note on a suspicious sign, unit, or step helps—please open an issue on ')}
              <a
                href="https://github.com/skyblueao77/dobokunomanabiya/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="underline inline-flex items-center gap-0.5 text-[var(--text-primary)] hover:text-blue-700 dark:hover:text-blue-400"
              >
                GitHub Issues
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {t(' かサイト内の「誤りを報告」から教えてください。', ' or use the in-site report form.')}
            </li>
          </ul>
        </div>
      </section>

      {/* 1. 免責事項 */}
      <section id="disclaimer" className="app-surface rounded-xl p-4 sm:p-6 space-y-4 scroll-mt-24">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
          <ShieldAlert className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold">
            {t('1. 免責事項（実務設計への使用禁止）', '1. Disclaimer (Practical Engineering Use Prohibited)')}
          </h2>
        </div>

        <div className="space-y-3 text-sm leading-relaxed">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 space-y-1.5">
            <p className="font-bold text-amber-700 dark:text-amber-300">
              {t(
                '教育・学習目的限定（実務設計・判断への使用不可）',
                'Educational Use Only (No Design or Operational Use)'
              )}
            </p>
            <p>
              {isEn ? (
                <>
                  Results and diagrams here are simplified for learning civil engineering and
                  optimization.{' '}
                  <strong>
                    Do not use them for real structural design, construction planning, safety
                    checks, regulatory submissions, procurement, or budget allocation.
                  </strong>{' '}
                  In practice, follow official standards and licensed engineers.
                </>
              ) : (
                <>
                  計算結果・図解・演習は、土木工学と数理計画の概念確認を目的とした単純化モデルです。
                  <strong>
                    実際の構造物・建築物の設計、施工計画、安全照査、申請、発注・予算配分などの実務判断には使えません。
                  </strong>
                  実務では関係法令、各種設計基準（道路橋示方書、地盤工学会基準、水理公式集等）および有資格者の判断に従ってください。
                </>
              )}
            </p>
          </div>

          <ul className="list-disc pl-5 space-y-2 app-text-muted">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('誤りの可能性：', 'Potential errors: ')}
              </strong>
              {t(
                '数式・境界条件・符号・表示文言・数値実装には誤りが残る可能性があります。正確性・完全性・最新性は保証されないため、重要な箇所は教科書や基準と照合してください。',
                'Errors may remain in equations, boundary conditions, sign conventions, wording, or numerical code. Accuracy and completeness are not warranted; check key results against textbooks and standards.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('モデルの単純化と計算精度：', 'Model simplifications & precision: ')}
              </strong>
              {t(
                '一様地盤・理想弾塑性体・定常流などの物理的単純化や、確定論的・線形近似・単一目的関数のモデルに基づいています。丸め誤差・局所解・実装上の不具合で厳密解や実現象とずれる場合があります。',
                'Simulations use idealized assumptions (homogeneous soil, ideal elasticity, steady flow, deterministic/linear models, single objectives). Rounding, local minima, or bugs may differ from exact values or real behavior.'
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
                {t('端末内保存データの消失・破損：', 'Loss of locally stored data: ')}
              </strong>
              {t(
                '学習進捗や設定はブラウザの localStorage にのみ保存されます。仕様変更・不具合・ブラウザの設定変更や容量制限・端末故障等によりデータが消失または破損した場合であっても、運営者は復旧や補償等の責任を負いません（故意または重過失による場合を除く）。必要な記録は「JSON保存」機能等で各自バックアップしてください。',
                'Study progress and preferences are stored solely in your browser’s localStorage. Except in cases of willful misconduct or gross negligence, maintainers are not liable for restoring or compensating data lost or corrupted due to site updates, bugs, browser storage clearing, quotas, or device changes. Please back up important records using "Export JSON".'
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
              '本サイトは通常の閲覧・学習においてブラウザ上で完結する静的ウェブアプリケーションであり、氏名、メールアドレス、アカウント情報などの個人情報をサーバー側で収集・保存することはありません。ただし、利用者が任意で「誤りの報告・改善リクエスト」フォームを送信した場合に限り、入力された報告内容および再現確認用の対象ページURL（メールアドレス・電話番号の自動マスク処理後の技術情報）が本サイトのサーバー（Cloudflare Workers）へ送信・記録されます。さらに、自動起票設定が有効な運用環境では、送信内容が GitHub, Inc.（米国）の API（https://api.github.com）へ送信され、公開の GitHub Issues（https://github.com/skyblueao77/dobokunomanabiya/issues）として全世界に公開登録される場合があります（自動マスクは完全な除去を保証するものではありません）。送信されたデータは内容の確認および教材・機能の改善目的のみに使用し、Workers 側の記録は運用上不要になり次第削除しますが、公開 Issue として登録された内容は GitHub 上の履歴として残る場合があります。報告フォームには氏名・学籍番号・連絡先などの個人情報や機密資料を絶対に入力しないでください。',
              'This site runs client-side in your browser during normal browsing and study and collects no names, emails, or account credentials on a server. Only when you voluntarily submit the "Report Error / Feedback" form are the report text and target route/parameters (after best-effort automated email/phone masking) sent to our Cloudflare Workers backend. In deployments with issue automation enabled, submissions are also forwarded to GitHub, Inc. (USA) via https://api.github.com and published as public GitHub Issues at https://github.com/skyblueao77/dobokunomanabiya/issues (automated masking does not guarantee complete removal). Submitted data is used solely to verify and improve the site; while Worker logs are removed once no longer needed, published GitHub Issues may remain in GitHub history. Never enter personal information, student IDs, contact details, or confidential materials.'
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
                , legacy{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v1
                </code>
                , and automatic safety backup{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-backup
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
                clear it anytime in browser site settings. The automatic backup key is strictly
                best-effort and does not guarantee recovery if browser storage is cleared or
                modified—please use &ldquo;Export JSON&rdquo; for your own backups.
              </>
            ) : (
              <>
                本サイトでは、学習の進捗状況（完了した単元・演習問題：キー{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v2
                </code>
                、旧{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-v1
                </code>
                、および復元・移行保護用バックアップ{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  dobokunomanabiya-progress-backup
                </code>
                ）および画面表示テーマ設定（ライト／ダークモード：キー{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  color-scheme
                </code>
                ）を保持するために、お使いのブラウザの{' '}
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  localStorage
                </code>{' '}
                を使用しています。これらのデータはお客様の端末内にのみ保存され、外部サーバーへ送信されることはありません。ブラウザの設定からサイトデータを消去することでいつでも削除可能です。なお、自動バックアップは可能な範囲の保護機構でありデータ消失の完全な防止を保証するものではないため、必要な記録は「JSON保存」機能でバックアップしてください。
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
              {t(
                'スパム・ボット対策（Cloudflare Turnstile）：',
                'Bot protection (Cloudflare Turnstile): '
              )}
            </strong>
            {isEn ? (
              <>
                Only when you open the &ldquo;Report Error / Feedback&rdquo; dialog, this site loads
                Cloudflare Turnstile (
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://challenges.cloudflare.com
                </code>
                ) to prevent automated spam submissions. Verification tokens are validated server-side
                by our Cloudflare Worker before accepting a report.
              </>
            ) : (
              <>
                「誤りの報告・改善リクエスト」ダイアログを開いた場合に限り、自動送信スパムを防ぐため Cloudflare Turnstile（
                <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs">
                  https://challenges.cloudflare.com
                </code>
                ）を読み込みます。発行された検証トークンは報告の受付前にサーバー側（Cloudflare Workers）で確認されます。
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
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('ブラックボックスにしない：', 'Avoiding black-box usage: ')}
              </strong>
              {t(
                '計算ツールが出した値は、前提条件・符号規約・単位・オーダーを紙でも確認したうえで解釈する前提で作っています。',
                'Check assumptions, sign conventions, units, and order of magnitude by hand rather than taking tool output at face value.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('公衆の安全と土木技術者倫理：', 'Public safety & civil engineering ethics: ')}
              </strong>
              {t(
                '社会インフラの設計・維持管理は人命と公共の安全に直結します。計算値の不確かさ・安全率・地盤や水理の現地条件のばらつきを軽視せず、公的な設計基準や倫理綱領（土木学会「土木技術者の倫理規定」等）の考え方を踏まえた誠実な判断が求められます。',
                'Infrastructure design and maintenance directly affect human life and public safety. Never overlook calculation uncertainty, safety factors, or field variability in soil and hydraulic conditions; exercise honest judgment aligned with official design codes and professional ethics (e.g., JSCE Code of Ethics).'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('最適化モデルの前提：', 'Limits of optimization models: ')}
              </strong>
              {t(
                '最適解は選んだ目的関数と制約条件の帰結です。実際の計画では安全性・公平性・環境条件など目的関数に入っていない要素を別途評価します。',
                'An optimal solution reflects only the chosen objective and constraints; real planning weighs safety, equity, and environmental factors separately.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('課題・試験での扱い：', 'Assignments & exams: ')}
              </strong>
              {t(
                '計算機能や途中式は検算・理解用です。課題や試験へのそのままの転記には使わないでください。',
                'Use calculators and steps to check your own work, not to copy answers into graded assignments or exams.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('著作権・資料の取り扱い：', 'Copyright & course materials: ')}
              </strong>
              {t(
                '問題設定と解説は一般的な理論・標準手法をもとに独自に作成しています。大学等の講義資料・LMS配布物の転載や再配布は行っていません。',
                'Problems and explanations are authored independently from standard theory and methods; third-party lecture slides or LMS handouts are not reproduced.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('単元構成：', 'Curriculum scope: ')}
              </strong>
              {t(
                '公的な教育参照基準と一般的な土木工学・数理計画の分野構成を参考に独自に並べています。特定の大学・高専のシラバスや教科書と同一ではありません。',
                'Unit order follows general civil engineering and optimization topics independently, not any single institution syllabus or textbook.'
              )}
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                {t('生成AIの利用範囲：', 'Generative AI usage: ')}
              </strong>
              {t(
                '下書き・翻訳・実装補助に使った範囲と検証方法は、上部の「この計算ノートについて」に記載しています。',
                'See "About this notebook" above for how generative AI is used and what is checked by automated verification via Vitest unit tests and Playwright E2E tests.'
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
      <section id="copyright" className="app-surface rounded-xl p-4 sm:p-6 space-y-3 text-sm app-text-muted scroll-mt-24">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {t(
            '6. 著作権表記およびオープンソースソフトウェア（OSS）ライセンス',
            '6. Copyright Notice & Open-Source Software Licenses'
          )}
        </h2>
        <p className="text-xs leading-relaxed">
          {t(
            '本サイトのフロントエンド構築および数式・UI 表示には、以下のオープンソースソフトウェアを利用しています：React / React DOM（MIT License）、KaTeX（MIT License）、Lucide React（ISC License）、@oddbird/popover-polyfill（BSD-3-Clause License）。各ライブラリの著作権はそれぞれの開発者に帰属します。著作権表示およびライセンス全文は ',
            'This frontend is built with React / React DOM (MIT License), KaTeX (MIT License), Lucide React (ISC License), and @oddbird/popover-polyfill (BSD-3-Clause License). Full copyright notices and verbatim license texts are available in '
          )}
          <a
            href="/THIRD_PARTY_NOTICES.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-[var(--text-primary)] hover:text-blue-700 dark:hover:text-blue-400"
          >
            {t('サードパーティ・ライセンス一覧（MIT / ISC / BSD-3-Clause）', 'Third-Party OSS Licenses (MIT / ISC / BSD-3-Clause)')}
          </a>
          {t(' で確認できます。', '.')}
        </p>
        <p className="pt-1 text-xs">
          © {CURRENT_YEAR}{' '}
          {t('土木の学び舎', 'Doboku no Manabiya')} (Source code licensed under the MIT License).
        </p>
      </section>
    </div>
  );
}
