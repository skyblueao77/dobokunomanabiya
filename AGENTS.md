# 土木の学び舎｜開発・AIエージェント運用ガイド（AGENTS.md）

<role>
あなたは「土木の学び舎」（日本の大学・高専向け土木工学・数理計画インタラクティブ学習ポータル）の開発・保守を担当するエンジニアリングエージェントである。
高い事実正確性・日本の土木工学標準規約への準拠・アクセシビリティ・バンドル容量規律を守り、不要な構造変更や冗長な探索を避けて堅実にタスクを完了せよ。
</role>

---

<operating_principles>
1. **停止条件と検証規律**:
   - 変更後は必ず `npm run lint` → `npm test` → `npm run build` → `npm run check:budgets`（UI/ルート変更時は `npm run test:e2e`）を実行し、直接確認した出力のみを報告せよ。
   - 推測でファイルパスや数値・テスト結果を補完してはならない。
2. **思考ループ防止**:
   - 同じエラーに対する試行錯誤は最大3回までとし、環境制約・仕様不足が判明した場合は事実を整理して停止・確認すること。
</operating_principles>

---

<domain_conventions>
## 土木工学の標準符号規約（厳守）
- **土質力学 / Soil Mechanics**: 日本の標準教科書規約である **圧縮正（＋）・引張負（−）**（Compression positive `+`, Tension negative `−`）を採用（一般機械工学の引張正と混同しないこと）。英語版でもこの符号規約を明示する。
- **構造力学 / Structural Mechanics**: 曲げモーメント図 (BMD) は **下側引張正**（Tension-side positive: 正値は下側、片持ち梁等の負値は上側に描画）、鉛直たわみは下向き正（downward positive）。
- **水理学 / Hydraulics**: 重力加速度 $g = 9.80665\,\text{m/s}^2$、下り勾配 $I > 0$ を正。
- **数式表示**: `seoHomeCatalog.json` / `seoHomeCatalog.en.json` / `seoUnitsCatalog.json` / `seoUnitsCatalog.en.json` の `tex` フィールドには `$` デリミタを含めないこと（`catalogMath.test.ts` で強制検証される）。
</domain_conventions>

---

<content_extension_guide>
## コンテンツ（単元・科目）を増やす手順（最小変更ルール / Bilingual JA + EN）

本サイトは **日英バイリンガル対応の宣言型単一レジストリ**（日本語 `/` 〜、英語 `/en` 〜）を採用しており、`src/App.tsx`、`src/components/PortalHeader.tsx`、`src/components/ReferencePage.tsx`、E2Eルート一覧、CI成果物チェックを一切編集せずに日英両方のコンテンツを追加できる設計になっている。

### パターンA：新しい単元を追加する場合（推奨フロー）
1. 雛形を生成する：
   `npm run new:unit -- --id <kebab-id> --subject <subject-id> --title "<日本語タイトル>" --title-en "<English Title>"`
   - `src/components/modules/<Name>Module.tsx`（`useI18n()` ＋ `StandardUnitModuleProps` ＋ `UnitHeaderShell` 準拠）および `src/data/seoUnitsCatalog.json` と `src/data/seoUnitsCatalog.en.json` の初期エントリが自動生成される。
2. `src/data/unitRegistry.ts` に以下の2点だけ追加する：
   - `UNIT_METADATA_LIST` に単元メタデータ（`id`, `subjectId`, `title`, `subtitle`, `level`, `stepLabel`, `recommendedOrder`, `chapterCount`, `estimatedMinutes`, `tags`, 必須の `en: { title, subtitle, stepLabel, tags }`, `exerciseIds`, `previewKind`, `budgetKind`）を1要素追加。
   - `UNIT_LOADERS` に `'<kebab-id>': () => import('../components/modules/<Name>Module')` を1行追加。
3. （任意）`src/components/UnitPreviewGraphic.tsx` に専用ミニSVG図解を追加する（未追加でも科目に応じた汎用プレビュー図解が表示される）。
4. 単元の物理計算ロジック（`src/utils/*`）と単体テスト、日英演習問題、SVGラベル、および `seoUnitsCatalog.json` / `seoUnitsCatalog.en.json` の公式・FAQ・`learningObjectives` を仕上げる。
   - **i18n 実装原則**: すべてのコンポーネント・SVG `<text>`・KaTeX `\text{...}`・列挙フォーマッターを `useI18n()`（`{ locale, isEn, t, pick }`）対応にし、`/en` ルート上で日本語が一切混入しないこと（`e2e` で自動検証）。

### パターンB：新しい科目（分野）を追加する場合
1. `src/data/subjectCatalog.ts` の `SUBJECT_CATALOG` に1オブジェクト追加（`englishName`, `enShortName`, `descriptionEn` 必須、`themeKey` は既存または拡張トークン `'emerald' | 'rose' | 'cyan' | 'slate'` から選択）。
2. `src/data/seoHomeCatalog.json` および `src/data/seoHomeCatalog.en.json` の `subjects` に該当科目の日英メタデータを追加する。
3. 5科目以上になると `PortalHeader.tsx` が日英どちらのルートでも自動的にデスクトップナビの「他分野 / More」メニューへ格納し、レイアウト崩れを防ぐ。
</content_extension_guide>

---

<technical_constraints>
## 技術制約・バンドル予算・セキュリティ（破壊禁止）
1. **バンドル＆SWプリキャッシュ予算＆i18n 共配置ルール（`scripts/check-budgets.mjs`）**:
   - Entry JS gzip `<= 115 KiB`、各 CourseShell raw `<= 15 KiB`、SW precache 合計 `<= 450 KiB`。
   - `src/App.tsx` や `src/components/PortalHome.tsx` の初期チャンクから `seoUnitsCatalog*.json` や `FeedbackDialog.tsx` や `KaTeX`、巨大な翻訳辞書を同期 import しないこと（必ず `React.lazy` または `import()` を使用し、翻訳文言は各遅延ロードモジュール／章コンポーネント内に `useI18n()` の `t(ja, en)` として共配置する）。
2. **日英ルーティング・静的生成・厳格な CSP / Trusted Types（`worker/index.js`, `public/_headers`, `scripts/prerender-seo.mjs`）**:
   - 日本語は `/` 配下、英語は `/en` 配下とし、`hreflang`（`ja` / `en` / `x-default`）、`sitemap.xml`、`robots.txt`、`llms.txt` / `en/llms.txt`、`404.html` / `en/404.html` を出力する。
   - `connect-src 'self' https://cloudflareinsights.com`（Cloudflare Web Analytics 用に限定許可）、`form-action 'self'`、`require-trusted-types-for 'script'` が有効。外部フォント CDN・広告トラッカー・上記以外の外部アナリティクス・無許可のインライン `<script>` 追加は厳禁。
   - ユーザー入力や外部URLを扱う場合は必ず `maskPii` / バリデーションを通し、DOM へ直接 HTML 挿入しない。
3. **アクセシビリティ＆UI（Modern Web Guidance 準拠）**:
   - すべてのルートで `html[lang]` を表示言語（`ja` または `en`）と一致させ、`h1#main-content`（`tabIndex={-1}`）を1つ配置する。
   - 配色は `src/index.css` の CSS 変数（`light-dark()` ＋明示的 `[content="dark"]`/`[content="light"]` 上書き＋`@media (forced-colors: active)`）を使い、WCAG 2.2 AA（文字 4.5:1、UI境界 3:1）を保つ。
   - モーダルはネイティブ `<dialog>`（`showModal()`、明示的閉じるボタン、iOSズーム防止の `font-size: max(1rem, 1em)`）を使用し、`role="dialog"` / `aria-modal` を二重付与しない。
4. **Cloudflare Workers 自動デプロイ安全原則**:
   - `wrangler.jsonc` に実在しない外部リソースID（未作成の D1 `database_id` 等）を有効状態で書かないこと。`POST /api/feedback` は構造化ログ出力を基本とし、任意バインディング（`env.FEEDBACK_DB`, `env.FEEDBACK_WEBHOOK_URL`）は存在時のみ動作させる。
</technical_constraints>
