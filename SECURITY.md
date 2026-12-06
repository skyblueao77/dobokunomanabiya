# Security Policy（セキュリティポリシー）

「土木の学び舎」の安全性維持にご協力いただきありがとうございます。

## サポート対象バージョン

| バージョン / ブランチ | セキュリティサポート |
| --- | --- |
| `main`（本番環境） | ✅ サポート対象 |
| その他の古いブランチ | ❌ 対象外 |

## 脆弱性の報告方法

セキュリティ上の脆弱性を発見された場合は、**公開 Issue（Public Issue）には投稿せず**、GitHub の **Private Vulnerability Reporting（非公開の脆弱性報告）** をご利用ください：

- [新しいセキュリティアドバイザリを作成する](https://github.com/skyblueao77/dobokunomanabiya/security/advisories/new)

報告時には可能な範囲で以下の情報を含めてください：
- 影響を受けるエンドポイント・コンポーネント（例：`worker/index.js` の `/api/feedback`、CSP / Trusted Types 設定など）
- 再現手順または概念実証（PoC）
- 想定される影響範囲

## 対象外（Out of Scope）

- 本番環境（`dobokunomanabiya.skyblueao77.workers.dev`）に対する過度な連続リクエスト送信や負荷テスト（DoS 相当の検証）
- ユーザーのブラウザ拡張機能等に起因する事象

## プライバシー・個人情報に関する方針

- フィードバック送信（`POST /api/feedback`）ではメールアドレス・電話番号の自動マスク処理と IP アドレスの SHA-256 ハッシュ化を行い、個人情報を保存しない設計としています。
- セキュリティ報告にも機微な個人情報を含めないようご協力をお願いいたします。
