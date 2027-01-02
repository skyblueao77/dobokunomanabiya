# 土木の学び舎｜Doboku no Manabiya

**日本の大学・高専の土木系カリキュラムに沿った、無料・登録不要・ブラウザ完結型の土木工学・数理計画インタラクティブ計算ノート**

- **公開URL（日本語版）**: https://dobokunomanabiya.skyblueao77.workers.dev/
- **English Edition**: https://dobokunomanabiya.skyblueao77.workers.dev/en
- **公式チートシート・単位換算**: https://dobokunomanabiya.skyblueao77.workers.dev/reference
- **更新履歴**: [CHANGELOG.md](./CHANGELOG.md) ／ [GitHub Releases](https://github.com/skyblueao77/dobokunomanabiya/releases)
- **誤り報告・改善提案**: https://github.com/skyblueao77/dobokunomanabiya/issues

> **利用上の注意**: 学習用の計算ノートです。実務の設計・施工・安全照査・試験解答等への利用はできません。符号や数値は教科書・公的基準と照合してください（詳細はサイト内の `/legal` を参照）。

---

## スクリーンショット

![土木の学び舎 ポータル一覧（白地・製図ノート調テーマ、4科目・20単元シラバス目次）](docs/screenshots/portal-home.png)

| 構造力学｜単純梁の SFD・BMD 解析 | 土質力学｜モールの応力円・破壊規準 |
| :---: | :---: |
| ![単純梁の SFD・BMD 解析（3タブ構成・JIS風SVG製図・下側引張正）](docs/screenshots/beam-sfd-bmd.png) | ![モールの応力円・破壊規準（3タブ構成・圧縮正規約・JIS風SVG製図）](docs/screenshots/mohr-circle.png) |

---

## 土木工学の標準符号規約（厳守）

一般機械工学と符号が反転する箇所を明示し、日本の大学・高専の標準教科書規約に統一しています（英語版 `/en` でも明記）。

- **土質力学（Soil Mechanics）**: **圧縮正（＋）・引張負（−）**
- **構造力学（Structural Mechanics）**: 曲げモーメント図（BMD）は**下側引張正**、鉛直たわみは**下向き正**
- **水理学（Hydraulics）**: 重力加速度 `g = 9.80665 m/s²`、下り勾配 `I > 0` を正

---

## 主な特徴

- **無料・登録不要・ブラウザ完結**: ログイン不要で全シミュレーターと演習問題を即座に利用可能。PWA によりオフライン環境でも起動・復旧できます。
- **日英バイリンガル対応**: 日本語（`/` 配下）と英語（`/en` 配下）を宣言型単一レジストリで提供（`hreflang` 相互リンク・言語別 OGP 画像・`sitemap.xml`・`llms.txt` / `en/llms.txt` 出力）。
- **学習進捗の端末内保存 & JSON バックアップ**: 単元完了・演習達成・テーマ設定を `localStorage`（`dobokunomanabiya-progress-v2`・移行保護用 `dobokunomanabiya-progress-backup`）に端末内保存し、JSON エクスポート／インポートに対応（データ保持の保証・消失時の補償は行わないため、必要な記録は定期的な JSON 保存を推奨）。
- **公式チートシート & 単位換算ツール**: 全20単元の代表公式集、応力・荷重・勾配・流量の単位換算、符号規約比較表を `/reference` に集約。
- **条件リンク共有 & 印刷 / PDF 対応**: 入力パラメータや章番号を URL クエリで再現でき、レポートや配布資料用に印刷最適化済み。
- **GitHub Issues 連携フィードバック**: 各画面の「誤りを報告」から現在の単元・パラメータ情報を添えて送信可能（`POST /api/feedback`）。
- **アクセシビリティ & テーマ対応**: JIS X 8341-3:2016 / WCAG 2.2 AA を目標に、レスポンシブ表示（320px〜）、ライト／ダーク／`forced-colors` 連動、キーボード操作・スキップリンク・ネイティブ `<dialog>` / Popover API を実装。

---

## 収録範囲（全4科目・20単元／53章・オリジナル演習270問）

| 科目 | 単元数 | 演習数 | 主なトピック |
| :--- | :---: | :---: | :--- |
| **構造力学（Structural Mechanics）** | 6 | 76 | 単純梁・片持ち梁の SFD/BMD・たわみ、仮想仕事・エネルギー法・影響線、不静定構造物の解法、直接剛性法、FEM |
| **水理学（Hydraulics）** | 7 | 66 | ベルヌーイの定理・運動量方程式、N–S 方程式と層流、乱流・管路摩擦損失、開水路等流、複断面水路、比エネルギー・跳水、漸変流 |
| **土質力学（Soil Mechanics）** | 5 | 88 | モールの応力円、ランキン土圧、ひずみ・せん断・破壊条件・応力経路、連続体力学〜弾性地盤、一次元圧密 |
| **数理計画（Mathematical Programming）** | 2 | 40 | 線形計画法（図解法・シンプレックス・双対・輸送）、非線形計画法（最適性・凸性・ニュートン法） |
| **合計** | **20** | **270** | 全53章・パラメータ生成ドリル・公式集・単位換算 |

### 構造力学（Structural Mechanics）— 6単元・76問
- **単純梁の SFD・BMD 解析**: 集中荷重・等分布荷重を受ける静定ばりの支点反力と最大曲げモーメント（演習8問）
- **片持ち梁の SFD・BMD とたわみ解析**: 固定端反力・集中モーメント・断面二次モーメント $EI$・弾性曲線による自由端たわみ（演習8問）
- **仮想仕事・エネルギー法と影響線**: 剛体の仮想仕事（機構法）・弾性体の単位荷重法・マクスウェル／ベッティの相反定理と影響線・カステリアーノの第1／第2定理と最小仕事の原理（全4章・演習20問）
- **不静定構造物の解法（応力法・たわみ角法・固定モーメント法）**: 不静定次数判定、応力法（片持ち支持梁・両端固定梁・支点沈下）、たわみ角法、固定モーメント法（ハーディ・クロス法）の反復収束（全3章・演習12問）
- **マトリックス構造力学（直接剛性法）**: ばね・2Dトラスの座標変換・全体剛性行列の組み立て・境界条件適用（$K_{ff} u_f = f_f$）・2要素連続梁（演習8問）
- **有限要素法 (FEM) コース**: 弱形式とガラーキン法、Excel（`MINVERSE` / `MMULT` + CSV出力）による実装、収束性・ロッキング対策・境界条件、定ひずみ三角形 CST 平面弾性解析（全4章・演習20問）

### 水理学（Hydraulics）— 7単元・66問
- **ベルヌーイの定理と運動量方程式（管路・堰・スラスト力）**: EGL/HGL・ベンチュリ計・ピトー管、オリフィス・長方形/三角堰・ボルダ–カルノー急拡大損失、ベンド管スラスト力と自由噴流（全3章・演習12問）
- **流体の運動方程式と層流（クエット・ハーゲン・ポアズイユ）**: 連続の式・オイラー／ナビエ・ストークス方程式の無次元化、平行平板間流れ、円管層流（$f = 64/\mathrm{Re}$）（全3章・演習12問）
- **乱流と管路の摩擦損失（レイノルズ方程式・ダルシー・ワイズバッハ）**: レイノルズ分解・レイノルズ応力、ダルシー・ワイズバッハ式、コールブルック・ホワイト式、ムーディ線図、EGL/HGL（全2章・演習9問）
- **開水路等流・マニングの公式**: 台形・長方形断面の径深 $R$、平均流速 $v$、流量 $Q$、フルード数による常流／射流判定（演習8問）
- **複断面水路と等価粗度（複合開水路の等流）**: 低水路・高水敷の領域分割（仮想境界面除外）、合成流量とエネルギー補正係数 $\alpha$、Horton–Einstein の等価粗度式（全2章・演習8問）
- **比エネルギー曲線・限界水深・跳水（Hydraulic Jump）**: 比エネルギー $E$-$h$ 曲線、限界水深 $h_c$・交代水深、ベランジェ式による共役水深と減勢損失 $\Delta E$（演習8問）
- **開水路の不等流（漸変流・水面形分類と直接ステップ法）**: 漸変流基礎方程式の符号解析、M1〜S3・C・H・A 水面形分類、直接ステップ法による縦断水面追跡（全3章・演習9問）

### 土質力学（Soil Mechanics・圧縮正規約準拠）— 5単元・88問
- **モールの応力円・破壊規準**: 圧縮正規約、回転角 $2\theta$、モール・クーロン破壊包絡線、有効応力と間隙水圧（演習8問）
- **ランキン土圧（主働・受働土圧）**: 擁壁背面の土圧係数 $K_a, K_p$、合力の作用位置、粘着力 $c$ の影響（演習8問）
- **ひずみの定義と土のせん断特性（一面・三軸・破壊条件・応力経路）**: 圧縮正規約によるひずみの定義・ダイレイタンシー・一面せん断・三軸試験とスケンプトン係数・土の破壊条件（3次元破壊曲面・$\pi$平面）・TSP/ESP応力経路と限界状態線（CSL）・液状化（全6章・演習30問）
- **地盤の応力と変形（連続体力学〜弾性地盤）**: 多次元応力・コーシーの公式・主応力と不変量・モールの応力円と用極法・Boussinesq 弾性地盤内応力と変形（全6章・演習30問）
- **一次元圧密（Terzaghi の圧密理論）**: 過剰間隙水圧の等時曲線、有効応力移行、時間係数 $T_v$ と圧密度 $U(T_v)$、$m_v$ 法・$C_c / e_0$ 法による沈下時間予測（全2章・演習12問）

### 数理計画（Mathematical Programming）— 2単元・40問
- **線形計画法（図解法〜シンプレックス・双対・輸送計画）**: 定式化・図解法・ピボット掃き出し法・シンプレックスタブロー・双対理論と相補性・感度分析・輸送／割当問題（全5章・演習25問）
- **非線形計画法（最適性条件・狭義凸性・ニュートン法）**: 一階／二階最適性条件とヘッセ行列・狭義凸性とパラメータ感度分析・包絡線定理・多変数ニュートン法（全3章・演習15問）

---

## 技術スタック・品質基盤

- **フロントエンド**: React 19 / TypeScript / Vite 8 / Tailwind CSS v4 / KaTeX / Lucide Icons / `vite-plugin-pwa`
- **ホスティング・エッジ**: Cloudflare Workers + Workers Static Assets（[wrangler.jsonc](./wrangler.jsonc)）
- **品質ゲート & テスト**:
  - 静的解析・型検査: `oxlint` / `tsc -b`
  - 単体テスト・ソルバー検証: Vitest（物理計算・カタログ整合性・数式デリミタ検証・Worker 防御）
  - E2E・アクセシビリティ: Playwright（Chromium / WebKit / iPad）+ `@axe-core/playwright`（WCAG 2.2 AA、レスポンシブ、日英混入検証）
  - 容量・互換性予算: `scripts/check-budgets.mjs`（Entry JS gzip `<= 115 KiB`、各 CourseShell raw `<= 15 KiB`、SW precache `<= 450 KiB`、iOS 15.0+ / Android 7+ 構文互換）
  - セキュリティ: 厳格な CSP / Trusted Types（`require-trusted-types-for 'script'`, `trusted-types app-jsonld app-sw app-turnstile`）、CodeQL 静的解析、Dependabot

---

## ローカル開発・検証

- **Node.js 要件**: `^22.12.0 || ^24.0.0 || >=26.0.0`（`.nvmrc` および CI は `24` を使用）

```bash
npm ci
npx playwright install chromium  # E2E 用ブラウザ（初回のみ）
npm run dev                      # 開発サーバー起動
npm run lint                     # oxlint 静的解析
npm test                         # Vitest 単体テスト（src / worker）
npm run typecheck                # TypeScript 型チェック（tsc -b）
npm run build                    # 型チェック + 本番ビルド + SSR/SEO/AEO プリレンダリング
npm run check:budgets            # Entry JS・CourseShell・SWプリキャッシュ容量予算チェック
npm run preview                  # ビルド成果物のローカルプレビュー
npm run verify                   # lint + test + build + check:budgets を一括実行
npm run test:e2e                 # Playwright E2E テスト（全プロジェクト）
npm run test:e2e:webkit          # WebKit E2E テスト
npm run test:e2e:ipad            # iPad WebKit E2E テスト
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

---

## Cloudflare Workers アーキテクチャ

- **静的アセット配信**: `/assets/*`・画像・CSS・JS・`.md`・`sw.js` 等は `run_worker_first` 対象外として Cloudflare Assets から配信。
- **正規化・AEO・OGP**: 末尾スラッシュ付き URL の `301`/`308` 正規化、`Accept: text/markdown` による Markdown 版配信、ビルド時のルート別 JSON-LD・OGP / Twitter Card・`sitemap.xml`・`robots.txt`・`llms.txt` / `en/llms.txt`・`404.html` / `en/404.html` 自動生成（言語別 OGP 画像 `/og-image.png`・`/og-image-en.png`）。
- **フィードバック API（`POST /api/feedback`）**: 入力長・型検証、`Content-Type: application/json`・`Origin`/`Referer` 検証、ハニーポット、Cloudflare Turnstile 検証（`TURNSTILE_SECRET` / `TURNSTILE_HOSTNAMES`）、Rate Limiting Binding（`FEEDBACK_RATE_LIMITER`：IP ハッシュ単位で 60 秒あたり 5 件超を `429` 制限）、Workers Observability 構造化ログ出力、Secret `GITHUB_TOKEN` 設定時の GitHub Issues 自動起票。
- **CI / CD**: [.github/workflows/ci.yml](./.github/workflows/ci.yml)（Lint / Test / Build / 容量予算 / Playwright E2E・`axe-core`）、[.github/workflows/codeql.yml](./.github/workflows/codeql.yml)（CodeQL）、[.github/dependabot.yml](./.github/dependabot.yml)、Cloudflare Workers Builds。

---

## ライセンス・免責・連絡窓口

- **ライセンス（MIT＋コンテンツ除外規定）**: ソフトウェアソースコードは [MIT License](./LICENSE) の下で提供されます。教材文章・演習問題・図表・ブランド資産は MIT ライセンスの対象外です（著作権留保・個人学習と適法な引用を除く無断転載・再配布・商用利用を禁止）。
- **免責事項・各種方針**: 教育・学習補助専用、実務設計禁止、生成 AI 活用開示、外部送信規律、技術者倫理、アクセシビリティ方針はサイト内の [利用規約・免責事項・プライバシー方針（`/legal`）](https://dobokunomanabiya.skyblueao77.workers.dev/legal) をご確認ください。
- **不具合・誤りの報告**: サイト内「誤りを報告」または [GitHub Issues](https://github.com/skyblueao77/dobokunomanabiya/issues)
- **セキュリティ脆弱性**: 公開 Issue ではなく [SECURITY.md](./SECURITY.md) に従い非公開でご連絡ください。
- **行動規範**: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
