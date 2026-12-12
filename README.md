# 土木の学び舎｜土木工学・数理計画インタラクティブ学習ポータル

日本の大学・高専の土木系学生向けのインタラクティブ学習 Web アプリケーション「土木の学び舎」です。
React + TypeScript + Vite (PWA) の高速なフロントエンドと、Cloudflare Workers（厳格な CSP nonce / Trusted Types・静的アセット無料枠配信・フィードバック API のスパム/レート制限防御）および Cloudflare D1 によるフィードバック収集基盤（構造化ログ併用）で構成されています。

## 収録単元（全4科目・10単元 / オリジナル演習54問）

### 構造力学（Structural Mechanics）
- **単純梁の SFD・BMD 解析**: 集中荷重・等分布荷重を受ける静定ばりの支点反力と最大曲げモーメント（演習3問）
- **片持ち梁の SFD・BMD とたわみ解析**: 固定端反力・集中モーメント・断面二次モーメント $EI$・弾性曲線による自由端たわみ（演習3問）

### 水理学（Hydraulics）
- **開水路等流・マニングの公式**: 台形・長方形断面の径深 $R$、平均流速 $v$、流量 $Q$、フルード数による常流/射流判定（演習3問）
- **比エネルギー曲線・限界水深・跳水（Hydraulic Jump）**: 比エネルギー $E$-$h$ 曲線、限界水深 $h_c$・交代水深、ベランジェ式による共役水深と減勢損失 $\Delta E$（演習3問）

### 土質力学（Soil Mechanics・圧縮正規約準拠）
- **モールの応力円・破壊規準**: 圧縮正規約、回転角 $2\theta$、モール・クーロン破壊包絡線、有効応力と間隙水圧（演習3問）
- **ランキン土圧（主働・受働土圧）**: 擁壁背面の土圧係数 $K_a, K_p$、合力の作用位置、粘着力 $c$ の影響（演習3問）
- **ひずみの定義と土のせん断特性（一面せん断・三軸試験）**: 圧縮正規約によるひずみの定義・ダイレイタンシー・一面せん断・三軸試験とスケンプトン係数・有効応力経路（全4章・演習8問）
- **地盤の応力と変形（連続体力学〜弾性地盤）**: 多次元応力・コーシーの公式・主応力と不変量・モールの応力円と用極法・Boussinesq 弾性地盤内応力と変形（全6章・演習12問）

### 数理計画（Mathematical Programming）
- **線形計画法（図解法〜シンプレックス・双対・輸送計画）**: 定式化・図解法・ピボット掃き出し法・シンプレックスタブロー・双対理論と相補性・感度分析・輸送/割当問題（全5章・演習10問）
- **非線形計画法（最適性条件・狭義凸性・ニュートン法）**: 一階/二階最適性条件とヘッセ行列・狭義凸性とパラメータ感度分析・包絡線定理・多変数ニュートン法（全3章・演習6問）

## ローカル開発・検証

```bash
npm ci
npx playwright install chromium  # E2E 用ブラウザ（初回のみ）
npm run dev                      # 開発サーバー起動
npm run lint                     # oxlint 静的解析
npm test                         # Vitest 単体テスト（物理計算・カタログ整合性・Worker防御）
npm run build                    # TypeScript 型チェック + 本番ビルド + SEO/AEO プリレンダリング
npm run check:budgets            # エントリチャンク・CourseShell・SWプリキャッシュ容量予算チェック
npm run test:e2e                 # Playwright E2E テスト（アクセシビリティ・数式・SVG・操作検証）
```

## Cloudflare Workers デプロイ & CI/CD

- **Workers 構成**: [wrangler.jsonc](./wrangler.jsonc)（`main: "worker/index.js"`, `assets.directory: "./dist"`）
  - `/assets/*` や画像・CSS・JS・`.md`・`sw.js` 等の静的アセットは `run_worker_first` 対象外として Cloudflare Assets から無料枠（リクエスト無制限）で配信されます。
  - `/api/feedback` は入力長・型検証（本文上限 1,000 文字、余分なフィールド除外）、`Content-Type: application/json` 検証、厳格な `Origin` / `Referer` 検証（本番では `localhost` やヘッダ欠如を拒否）、および Cloudflare Workers Rate Limiting Binding（`FEEDBACK_RATE_LIMITER`：IP ハッシュ単位で 60 秒あたり 5 件超を `429 Too Many Requests` で制限、各 Cloudflare ロケーション内で共有される結果整合レート制限）を備えています。さらに、`FEEDBACK_DB` がバインドされ D1 読み取りが成功する環境では、D1 の直近 1 分間の総書き込み件数（30 件を目安とするベストエフォート上限であり、同時書き込みのタイミングにより超過する場合があります）によるバースト保護も動作します（デフォルトの D1 未バインド構成や D1 読み取り失敗時はスキップされます）。
- **Build command**: `npm run build`
- **Node.js version**: `20` 以上（CI は `24` を使用）
- **依存関係更新**: [.github/dependabot.yml](./.github/dependabot.yml) により週1回パッチ/マイナー更新をグループ化して PR 作成し、CI 通過後に確認・マージする運用としています。

## D1 データベースの本番作成・バインディング・マイグレーション

`POST /api/feedback` は D1 未設定時でも Workers Observability 構造化ログのみで安全に動作します。D1 へ永続保存する場合は、`npx wrangler login` で認証済みの状態で以下の順に作成・バインディング・マイグレーションを行ってください：

1. D1 データベースを作成します（`wrangler` は `npx` 経由で自動取得されます）。
   ```bash
   npm run db:create
   ```
2. 出力された `database_id` を [wrangler.jsonc](./wrangler.jsonc) の `d1_databases` ブロックに設定し、コメントを解除します。
3. マイグレーションを適用します（`wrangler.jsonc` の `d1_databases` 設定を参照します）。
   ```bash
   npm run db:migrate:remote
   ```
4. Cloudflare Workers へデプロイしてください（ローカル検証時は `npm run db:migrate:local` を使用できます）。

## ライセンス・セキュリティ・コントリビューション

- **ライセンス**: 公開ソースコードは [MIT License](./LICENSE) の下で提供されています。教材文章・演習問題・図表の取り扱いについてはサイト内の「利用規約・法的情報（`/legal`）」および [CONTRIBUTING.md](./CONTRIBUTING.md) をご確認ください。
- **セキュリティ**: 脆弱性の報告は公開 Issue ではなく [SECURITY.md](./SECURITY.md) に従い非公開でご連絡ください。
- **行動規範**: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
