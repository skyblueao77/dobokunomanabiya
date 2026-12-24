# Contributing to 土木の学び舎

「土木の学び舎」へのご貢献を歓迎します！コントリビューションの前に以下の規約と方針をご確認ください。

## 1. 著作権・倫理面のルール（重要）

- 教材の解説文・演習問題・図表を追加・修正する際は、**大学等の講義資料・LMS 配布物・他者の著作物を無断転載しない**でください。標準的な学術理論に基づき独自に作成してください。
- 貢献されたコードは本リポジトリの **MIT License** の下で公開されることに同意したものとみなします。

## 2. 土木工学の標準符号規約（厳守）

- **土質力学**: 圧縮正（＋）・引張負（−）（英語版でも符号規約を明示）
- **構造力学**: 曲げモーメント図（BMD）は下側引張正、鉛直たわみは下向き正
- **水理学**: 重力加速度 $g = 9.80665\,\text{m/s}^2$、下り勾配 $I > 0$ を正

## 3. 日英バイリンガル対応（JA / EN）

- 本サイトは日本語（`/` 配下）と英語（`/en` 配下）の両方を提供しています。
- コンポーネント、SVG `<text>`、KaTeX `\text{...}`、演習問題、`seoUnitsCatalog.json` / `seoUnitsCatalog.en.json` は `useI18n()` を用いて日英両方に対応させ、`/en` ルート上で日本語が混入しないようにしてください。

## 4. 新しい単元を追加する場合

```bash
npm run new:unit -- --id <kebab-id> --subject <subject-id> --title "<日本語タイトル>" --title-en "<English Title>" [--level 基礎|応用|重要単元] [--minutes 20]
```

生成後、`src/data/unitRegistry.ts`（`UNIT_METADATA_LIST` と `UNIT_LOADERS`）へ登録し、`src/data/seoUnitsCatalog.json` / `src/data/seoUnitsCatalog.en.json` および物理計算・演習問題・テストを仕上げてください。詳細は [AGENTS.md](./AGENTS.md) を参照してください。

## 5. プルリクエスト前の検証コマンド

- **Node.js 要件**: `^22.12.0 || ^24.0.0 || >=26.0.0`（推奨：`24`）

```bash
npm run verify     # lint + test + build + check:budgets を一括実行
npm run test:e2e   # UI・ルート・翻訳変更時に実行（Playwright / axe-core）
```

個別実行する場合：

```bash
npm run lint
npm test
npm run typecheck
npm run build
npm run check:budgets
npm run test:e2e
```
