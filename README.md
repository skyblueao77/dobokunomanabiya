# 土木の学び舎｜土木工学・数理計画インタラクティブ学習ポータル

日本の大学・高専の土木系学生向けのインタラクティブ学習 Web アプリケーション「土木の学び舎」です。
React 19 + TypeScript + Vite 8（PWA）の高速なフロントエンドと、Cloudflare Workers（厳格な CSP / Trusted Types、静的アセット無料枠配信、Markdown コンテンツネゴシエーション、フィードバック API 防御・GitHub Issues 自動起票・Observability 構造化ログ）で構成されています。

- **日英バイリンガル対応**: 日本語（`/` 配下）と英語（`/en` 配下）を宣言型単一レジストリで提供（`hreflang` 相互リンク・言語別 `sitemap.xml`・`llms.txt` / `en/llms.txt` 出力）
- **土木工学の標準符号規約に準拠**: 土質力学は**圧縮正（＋）**、構造力学の BMD は**下側引張正・鉛直たわみ下向き正**、水理学は $g = 9.80665\,\text{m/s}^2$・下り勾配 $I > 0$ を正
- **モバイル最適化・アクセシビリティ**: レスポンシブ SVG 図解、WCAG 2.2 AA 準拠（`axe-core` E2E 検証）、ライト／ダークテーマ・`forced-colors` 対応

## 収録単元（全4科目・17単元／43章・オリジナル演習224問）

### 構造力学（Structural Mechanics）— 5単元・64問
- **単純梁の SFD・BMD 解析**: 集中荷重・等分布荷重を受ける静定ばりの支点反力と最大曲げモーメント（演習8問）
- **片持ち梁の SFD・BMD とたわみ解析**: 固定端反力・集中モーメント・断面二次モーメント $EI$・弾性曲線による自由端たわみ（演習8問）
- **仮想仕事・エネルギー法と影響線**: 剛体の仮想仕事（機構法）・弾性体の単位荷重法・マクスウェル／ベッティの相反定理と影響線・カステリアーノの第1／第2定理と最小仕事の原理（全4章・演習20問）
- **マトリックス構造力学（直接剛性法）**: ばね・2Dトラスの座標変換・全体剛性行列の組み立て・境界条件適用（$K_{ff} u_f = f_f$）・2要素連続梁（演習8問）
- **有限要素法 (FEM) コース**: 弱形式とガラーキン法、Excel（`MINVERSE` / `MMULT` + CSV出力）による実装、収束性・ロッキング対策・境界条件、定ひずみ三角形 CST 平面弾性解析（全4章・演習20問）

### 水理学（Hydraulics）— 6単元・54問
- **流体の運動方程式と層流（クエット・ハーゲン・ポアズイユ）**: 連続の式・オイラー／ナビエ・ストークス方程式の無次元化、平行平板間流れ、円管層流（$f = 64/\mathrm{Re}$）（全3章・演習12問）
- **乱流と管路の摩擦損失（レイノルズ方程式・ダルシー・ワイズバッハ）**: レイノルズ分解・レイノルズ応力、ダルシー・ワイズバッハ式、コールブルック・ホワイト式、ムーディ線図、EGL/HGL（全2章・演習9問）
- **開水路等流・マニングの公式**: 台形・長方形断面の径深 $R$、平均流速 $v$、流量 $Q$、フルード数による常流／射流判定（演習8問）
- **複断面水路と等価粗度（複合開水路の等流）**: 低水路・高水敷の領域分割（仮想境界面除外）、合成流量とエネルギー補正係数 $\alpha$、Horton–Einstein の等価粗度式（全2章・演習8問）
- **比エネルギー曲線・限界水深・跳水（Hydraulic Jump）**: 比エネルギー $E$-$h$ 曲線、限界水深 $h_c$・交代水深、ベランジェ式による共役水深と減勢損失 $\Delta E$（演習8問）
- **開水路の不等流（漸変流・水面形分類と直接ステップ法）**: 漸変流基礎方程式の符号解析、M1〜S3・C・H・A 水面形分類、直接ステップ法による縦断水面追跡（全3章・演習9問）

### 土質力学（Soil Mechanics・圧縮正規約準拠）— 4単元・66問
- **モールの応力円・破壊規準**: 圧縮正規約、回転角 $2\theta$、モール・クーロン破壊包絡線、有効応力と間隙水圧（演習8問）
- **ランキン土圧（主働・受働土圧）**: 擁壁背面の土圧係数 $K_a, K_p$、合力の作用位置、粘着力 $c$ の影響（演習8問）
- **ひずみの定義と土のせん断特性（一面せん断・三軸試験）**: 圧縮正規約によるひずみの定義・ダイレイタンシー・一面せん断・三軸試験とスケンプトン係数・有効応力経路（全4章・演習20問）
- **地盤の応力と変形（連続体力学〜弾性地盤）**: 多次元応力・コーシーの公式・主応力と不変量・モールの応力円と用極法・Boussinesq 弾性地盤内応力と変形（全6章・演習30問）

### 数理計画（Mathematical Programming）— 2単元・40問
- **線形計画法（図解法〜シンプレックス・双対・輸送計画）**: 定式化・図解法・ピボット掃き出し法・シンプレックスタブロー・双対理論と相補性・感度分析・輸送／割当問題（全5章・演習25問）
- **非線形計画法（最適性条件・狭義凸性・ニュートン法）**: 一階／二階最適性条件とヘッセ行列・狭義凸性とパラメータ感度分析・包絡線定理・多変数ニュートン法（全3章・演習15問）

## ローカル開発・検証

- **Node.js 要件**: `^22.12.0 || ^24.0.0 || >=26.0.0`（`.nvmrc` および CI は `24` を使用）

```bash
npm ci
npx playwright install chromium  # E2E 用ブラウザ（初回のみ）
npm run dev                      # 開発サーバー起動
npm run lint                     # oxlint 静的解析
npm test                         # Vitest 単体テスト（物理計算・カタログ整合性・Worker防御）
npm run typecheck                # TypeScript 型チェック（tsc -b）
npm run build                    # 型チェック + 本番ビルド + SSR/SEO/AEO プリレンダリング
npm run check:budgets            # Entry JS・CourseShell・SWプリキャッシュ容量予算チェック
npm run verify                   # lint + test + build + check:budgets を一括実行
npm run test:e2e                 # Playwright E2E テスト（アクセシビリティ・レスポンシブ・日英混入検証）
```

### コンテンツ追加・SEO 運用コマンド

```bash
# 新しい単元の雛形（日英コンポーネント & SEO カタログエントリ）を生成
npm run new:unit -- --id <kebab-id> --subject <subject-id> --title "<日本語タイトル>" --title-en "<English Title>"

# IndexNow 送信ペイロード確認（dry run）／本番デプロイ後の通知送信（--submit）
npm run indexnow:notify
npm run indexnow:notify -- --submit
```

単元・科目の追加手順やバンドル容量規律・i18n 共配置ルールの詳細は [AGENTS.md](./AGENTS.md) および [CONTRIBUTING.md](./CONTRIBUTING.md) を参照してください。

## Cloudflare Workers デプロイ & アーキテクチャ

- **Workers 構成**: [wrangler.jsonc](./wrangler.jsonc)（`main: "worker/index.js"`, `assets.directory: "./dist"`）
  - `/assets/*` や画像・CSS・JS・`.md`・`sw.js` 等の静的アセットは `run_worker_first` 対象外として Cloudflare Assets から無料枠（リクエスト無制限）で配信されます。
  - **ルート正規化・AEO 対応**: 末尾スラッシュ付きの静的ページは `301`（GET/HEAD）または `308` で正規化します。`Accept: text/markdown` リクエストには Markdown 版を配信し、ビルド時にはルート別 JSON-LD・引用しやすい静的 HTML・`sitemap.xml`・`robots.txt`・`llms.txt` / `en/llms.txt`・`404.html` / `en/404.html` を生成します。
  - **セキュリティ**: 厳格な CSP と Trusted Types（`require-trusted-types-for 'script'`, `trusted-types app-jsonld app-sw`）を適用しています。
  - **フィードバック API（`POST /api/feedback`）**: 入力長・型検証、`Content-Type: application/json` 検証、厳格な `Origin` / `Referer` 検証、Cloudflare Workers Rate Limiting Binding（`FEEDBACK_RATE_LIMITER`：IP ハッシュ単位で 60 秒あたり 5 件超を `429 Too Many Requests` で制限）を備えています。送信内容は Workers Observability 構造化ログへ常時出力され、Secret `GITHUB_TOKEN` 設定時は GitHub Issues へ自動起票されます。
- **Build command**: `npm run build`
- **CI / CD**: PR の検証（Lint / Test / Build / 容量予算 / Playwright E2E・axe-core）は [.github/workflows/ci.yml](./.github/workflows/ci.yml)、静的セキュリティ解析は [.github/workflows/codeql.yml](./.github/workflows/codeql.yml)、プレビュー・本番デプロイは Cloudflare Workers Builds が担当します。
- **依存関係更新**: [.github/dependabot.yml](./.github/dependabot.yml) により定期更新 PR を作成し、CI 通過後に確認・マージします。

## ライセンス・セキュリティ・コントリビューション

- **ライセンス**: 公開ソースコードは [MIT License](./LICENSE) の下で提供されています。教材文章・演習問題・図表の取り扱いについてはサイト内の「利用規約・法的情報（`/legal`）」および [CONTRIBUTING.md](./CONTRIBUTING.md) をご確認ください。
- **セキュリティ**: 脆弱性の報告は公開 Issue ではなく [SECURITY.md](./SECURITY.md) に従い非公開でご連絡ください。
- **行動規範**: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
