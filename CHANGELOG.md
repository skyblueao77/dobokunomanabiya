# Changelog

All notable changes to **土木の学び舎（Doboku no Manabiya）** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.1.1] - 2027-01-02

### Security
- **フィードバック API の Cloudflare Turnstile 統合**: 厳格 CSP / Trusted Types（`app-turnstile`）対応でボット検証を導入し、本番 `TURNSTILE_HOSTNAMES` を `wrangler.jsonc` に設定（#120, #121）。
- **依存関係の脆弱性対応**: `minimatch` を `11.0.31`（CVE-2026-162207）へ更新、`glob` を上書き更新（#119, #120）。
- **PII マスク強化**: `maskPii()` を全角英数記号メール/電話、国際表記 `+81`、括弧付き国内電話、`targetPath` クエリに対応させ、7 桁 ID 誤マスクを防止・入れ子量指定子を平坦化（#124）。

### Fixed
- **クライアント保存データ（`localStorage`）保護ガード**: 未知の将来スキーマ（`v3+` 等）の上書き拒否、破損 JSON・未知 ID・インポート置換時の `dobokunomanabiya-progress-backup` への自動退避、未知トップレベルフィールド保持、`schema: dobokunomanabiya-progress-v2` 明示保存、明示リセット時のバックアップ含むクリーン削除、および移行用 `UNIT_ID_ALIASES` / `EXERCISE_ID_ALIASES` を追加（#124）。
- **ID 互換コントラクトテスト追加**: 公開済み全 18 単元 ID・246 演習 ID を固定する `src/data/storageIdContract.test.ts` を追加（#124）。
- **Worker / E2E / lint 整理**: `worker/index.js` の重複 Markdown 整形ヘルパーを `feedbackCore.js` へ共通化し、`e2e/accessibility.spec.ts` の多章タブ監査をルート別に分割して並列タイムアウトを解消。SSR エントリ `src/entry-server.tsx` の Fast Refresh 警告を抑制（#124）。

### Changed
- **AI 利用・検証範囲・保存データ免責文言の整備**: `LegalPage`（最終改定日 `2027-01-02`）、`PortalSettingsPanel`、`seoHomeCatalog*.json` FAQ、`README.md` を実運用に合わせ、端末内保存データの保持保証なし・消失時の非責任（故意または重過失を除く）・`JSON保存` 推奨および `trusted-types app-turnstile` / Turnstile / `dobokunomanabiya-progress-backup` を明記（#123, #124）。

---

### English Summary

- **Security**: Integrated Cloudflare Turnstile with strict CSP / Trusted Types (`app-turnstile`) and production `TURNSTILE_HOSTNAMES` (#120, #121); updated `minimatch` (`11.0.31`, CVE-2026-162207) and `glob` overrides (#119, #120); hardened `maskPii()` for full-width PII, `+81` international & parenthesized JP phone numbers, `targetPath` queries, and 7-digit ID false positives (#124).
- **Fixed**: Added best-effort `localStorage` protection guards (refuse overwriting future `v3+` schemas, auto-backup malformed/unknown-ID/replaced data to `dobokunomanabiya-progress-backup`, preserve extra root fields, write explicit `schema`, clear backup on explicit reset, and declarative alias maps), added `storageIdContract.test.ts` freezing all 18 unit IDs & 246 exercise IDs, deduplicated Worker Markdown helpers, sharded multi-chapter `axe-core` E2E tests, and silenced the SSR-entry `only-export-components` warning (#124).
- **Changed**: Aligned AI usage, automated verification, and local-data no-liability disclaimer copy across `LegalPage` (updated `2027-01-02`), `PortalSettingsPanel`, `seoHomeCatalog*.json`, and `README.md` (including `app-turnstile`, Turnstile, and `dobokunomanabiya-progress-backup`) (#123, #124).

---

## [1.1.0] - 2026-12-30

**4科目・18単元・47章・演習246問（JA / EN）** — 本格公開および低メンテナンス運用に向けた刷新リリース。

### Added
- **土質力学: 一次元圧密（Terzaghi の圧密理論）**（全2章・演習12問）を追加（#94）。過剰間隙水圧の等時曲線、時間係数 Tᵥ と圧密度 U(Tᵥ)、mᵥ 法・C꜀ / e₀ 法による沈下時間予測を収録。
- **3タブ単元レイアウト**（解説・図解・演習）およびオーバーフローメニュー、サマリーストリップ、演習からの往復導線を導入（#110）。
- **教科書シラバス目次（TOC）** と科目別の動的ナンバリング（#111）。
- **18単元すべてのつまずき注意ヒント**、基本仮定のバリエーション、プリセット連携、選択肢バランス調整（#114）。
- **物理妥当性警告・現実スケール制約・JIS風 SVG 製図**（共通 `<DraftingDefs />`、線幅・矢印・ハッチング・寸法線）を強化（#116）。
- **デザイン指針 [DESIGN.md](./DESIGN.md)** および本 `CHANGELOG.md` を追加（#104）。

### Changed
- **白地・製図ノート調テーマ**（Swiss Skeleton × Civil Engineering Handbook）へ全面刷新：低彩度ニュートラル `#f5f4f0` + 製図ブルー `#1e4b75`、1px 罫線ベース、日本語組版・`palt`・KaTeX 揃え調整、過剰な SaaS 装飾・宣伝調マイクロコピーの削減（#104, #105, #106, #107, #109, #112, #113, #115）。
- **パフォーマンス改善**：デスクトップヘッダーの hydration CLS を解消し、静的 PWA ファイルのキャッシュを補強（#108）。
- **公開アセット・メタデータ同期**：`README.md` スクリーンショット、日英 OGP 画像（`/og-image.png`, `/og-image-en.png`）、`index.html`、`public/manifest.webmanifest`、`public/favicon.svg`、`DESIGN.md`、`LICENSE`（除外対象パス例記）、`llms.txt` / プリレンダリング注記を 4科目・18単元・製図ノート調へ完全同期。
- **フィードバック完了表示の改善**：`/api/feedback` 送信成功後にも進捗確認・追記用の GitHub Issues 案内を併記。
- **依存関係更新**：patch / minor 依存グループを更新（#99, #100）。

### Security
- **Cloudflare Worker 強化**：末尾スラッシュ正規化リダイレクト、`GITHUB_REPO` バリデーション、IP ハッシュ化、レート制限エラーログ出力を強化（#101）。
- **CI / リポジトリ衛生**：GitHub Actions の commit SHA 固定、CodeQL 権限最小化、`.env` / `.dev.vars` の `.gitignore` 追加（#102）。
- **フロントエンド・SW 強化**：Service Worker フォントキャッシュを同一オリジン 200 に限定、フォールバック Issue Markdown のエスケープ強化、JSON インポート上限を厳格化（#103）。

---

### English Summary

**4 subjects · 18 units · 47 chapters · 246 exercises (JA / EN)** — Production launch polish release moving toward low-maintenance operation.

- **Added**: Terzaghi 1D Soil Consolidation unit (2 chapters, 12 exercises) (#94); 3-tab unit layout with overflow menu & exercise roundtrip (#110); dynamic textbook syllabus TOC (#111); 18 pitfall tips, assumption variations & balanced choices (#114); physical validity warnings, realistic scales & JIS-style SVG drafting (`DraftingDefs`) (#116); `DESIGN.md` (#104) and `CHANGELOG.md`.
- **Changed**: Full drafting-note / Swiss handbook redesign (`#f5f4f0` paper, `#1e4b75` Prussian blue, hairline rules, refined JA/EN typography & KaTeX alignment, de-SaaS / de-AI microcopy) (#104–#107, #109, #112–#113, #115); header hydration CLS fix & static PWA caching (#108); refreshed README screenshots, JA/EN OGP images, `index.html` (18-unit JSON-LD & descriptions), `manifest.webmanifest`, `favicon.svg`, `DESIGN.md`, `LICENSE` exclusion notice examples, and `llms.txt` / prerender notice tone; added GitHub Issues follow-up link in feedback success view; routine dependency updates (#99, #100).
- **Security**: Hardened Worker redirects, `GITHUB_REPO` validation, IP hashing & rate-limit logging (#101); SHA-pinned GitHub Actions, trimmed CodeQL permissions & `.env`/`.dev.vars` ignores (#102); same-origin 200 SW font caching, escaped fallback Issue Markdown & bounded JSON imports (#103).

---

## [1.0.1] - 2026-12-26

### Added
- 全17単元共通「間違えた問題だけ再挑戦（Retry missed）」機能（既存進捗データ後方互換）（#95）。
- 全17単元共通「基本仮定と適用限界」折りたたみカード（JA / EN・遅延ロード）（#95）。

### Fixed
- 多章画面の WCAG 2.2 AA Serious 指摘3件を解消（FEM Excel セル名、GVF 共有ボタン、LP 感度分析バッジコントラスト）（#96）。
- Simplex 双対解復元、退化ゼロ面積 CST 要素ガード、水路幅ゼロ近傍摩擦勾配 `NaN` ガードを追加（#96）。
- `@container` 同一要素パターン8ファイル解消、375px 幅の行列・タブロー表と数式のモバイル表示改善（#95）。
- 英語版中黒・モバイル表区切り・プライム表記（`σ′`）統一、SVG ラベル重なり改善（#96）。
- `package.json` / `package-lock.json` のバージョンを `1.0.1` に同期（#97, #98）。

## [1.0.0] - 2026-12-26

- 4科目・17単元の初回正式リリース（`975420c`）。
- 日英バイリンガル対応（`/`・`/en`）、公式チートシート・単位換算（`/reference`）、厳格 CSP / Trusted Types、Playwright（Chromium / WebKit / iPad）+ `axe-core` WCAG 2.2 AA 自動検証、Cloudflare Workers + `/api/feedback` を整備。
