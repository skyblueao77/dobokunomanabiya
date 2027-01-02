import { describe, expect, it } from 'vitest';
import {
  MAX_LOCATION_HINT_LENGTH,
  buildPrefilledGitHubIssueUrl,
  maskPii,
  parseFeedbackQueryPrefill,
  validateFeedbackPayload,
} from './feedback';

describe('feedback validation, PII masking & GitHub fallback URL', () => {
  it('accepts valid feedback payload and masks accidental email/phone PII', () => {
    const result = validateFeedbackPayload({
      category: 'formula',
      message: 'ランキン土圧の式を確認してください。連絡先は test.user@example.com または 090-1234-5678 です。',
      locationHint: '第2問の解説',
      targetPath: '/unit/rankine-earth-pressure?H=6&mode=passive',
      unitId: 'rankine-earth-pressure',
      website: '',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.category).toBe('formula');
      expect(result.data.message).toContain('[メール非表示]');
      expect(result.data.message).toContain('[電話番号非表示]');
      expect(result.data.message).not.toContain('test.user@example.com');
      expect(result.data.message).not.toContain('090-1234-5678');
      expect(result.data.targetPath).toBe('/unit/rankine-earth-pressure?H=6&mode=passive');
      expect(result.data.unitId).toBe('rankine-earth-pressure');
    }
  });

  it('rejects too-short messages and detects honeypot spam', () => {
    const shortRes = validateFeedbackPayload({
      category: 'typo',
      message: 'ミス',
      targetPath: '/',
      website: '',
    });
    expect(shortRes.ok).toBe(false);
    if (!shortRes.ok) {
      expect(shortRes.spam).toBe(false);
      expect(shortRes.field).toBe('message');
    }

    const spamRes = validateFeedbackPayload({
      category: 'request',
      message: 'スパム本文テストメッセージです',
      targetPath: '/',
      website: 'https://spam.example.invalid',
    });
    expect(spamRes.ok).toBe(false);
    if (!spamRes.ok) {
      expect(spamRes.spam).toBe(true);
    }
  });

  it('masks PII in GitHub fallback issue URLs', () => {
    expect(maskPii('mail: foo@bar.co.jp')).toBe('mail: [メール非表示]');
    expect(maskPii('03-1234-5678 090-1234-5678')).toBe('[電話番号非表示] [電話番号非表示]');
    expect(maskPii('tel:03-1234-5678')).toBe('tel:[電話番号非表示]');
    expect(maskPii('ID103-1234-5678')).toBe('ID103-1234-5678');
    const url = buildPrefilledGitHubIssueUrl({
      category: 'calculation',
      targetPath: '/unit/beam-sfd-bmd?L=8',
      unitTitle: '単純梁の SFD・BMD 解析',
      locationHint: 'BMD最大値',
      message: '符号の向きを確認したい foo@example.org',
    });
    expect(url).toContain('https://github.com/skyblueao77/dobokunomanabiya/issues/new?');
    expect(url).not.toContain('foo@example.org');
    expect(decodeURIComponent(url)).toContain('/unit/beam-sfd-bmd?L=8');
  });

  it('fences backticks and Markdown injection payloads in prefilled GitHub issue URLs', () => {
    const jaUrl = buildPrefilledGitHubIssueUrl({
      category: 'typo',
      targetPath: '/unit/mohr-circle?x=`injected`',
      locationHint: '第1章 `hint`',
      message: '本文テスト\n```\n@everyone ![x](https://evil.example/a.png)\n```',
    });
    const jaBody = new URL(jaUrl).searchParams.get('body') ?? '';
    expect(jaBody).toContain('`` /unit/mohr-circle?x=`injected` ``');
    expect(jaBody).toContain('`` 第1章 `hint` ``');
    expect(jaBody).toContain('````text\n本文テスト\n```\n@everyone ![x](https://evil.example/a.png)\n```\n````');

    const enUrl = buildPrefilledGitHubIssueUrl(
      {
        category: 'formula',
        targetPath: '/en/unit/mohr-circle',
        locationHint: '`sec`',
        message: 'Check ```block``` content',
      },
      'en'
    );
    const enBody = new URL(enUrl).searchParams.get('body') ?? '';
    expect(enBody).toContain('`/en/unit/mohr-circle`');
    expect(enBody).toContain('`` `sec` ``');
    expect(enBody).toContain('````text\nCheck ```block``` content\n````');
  });

  it('parses feedback query prefill safely with PII masking and length cap', () => {
    expect(parseFeedbackQueryPrefill('?feedback=request&topic=%E9%9D%99%E6%B0%B4%E5%8A%9B%E5%AD%A6')).toEqual({
      category: 'request',
      topic: '静水力学',
    });
    expect(parseFeedbackQueryPrefill('?feedback=unknown&topic=foo')).toBeNull();
    expect(parseFeedbackQueryPrefill('')).toBeNull();
    const masked = parseFeedbackQueryPrefill('?feedback=request&topic=user@example.com');
    expect(masked?.topic).not.toContain('user@example.com');
    const longTopic = 'a'.repeat(MAX_LOCATION_HINT_LENGTH + 40);
    expect(parseFeedbackQueryPrefill(`?feedback=request&topic=${longTopic}`)?.topic.length).toBe(
      MAX_LOCATION_HINT_LENGTH
    );
  });

  it('rejects protocol-relative URLs, backslashes, and strips bidi control characters in targetPath', () => {
    const cases = ['//evil.com/phish', '/\\evil.com', 'https://evil.com'];
    for (const targetPath of cases) {
      const res = validateFeedbackPayload({
        category: 'typo',
        targetPath,
        message: 'セキュリティ検証テストの本文です。',
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.data.targetPath).toBe('/');
      }
    }
    const controlRes = validateFeedbackPayload({
      category: 'typo',
      targetPath: '/\u202Eunit/mohr-circle\u0007\u202E',
      message: '制御文字ストリップ検証テストの本文です。',
    });
    expect(controlRes.ok).toBe(true);
    if (controlRes.ok) {
      expect(controlRes.data.targetPath).toBe('/unit/mohr-circle');
    }
  });

  it('masks +81 international phones, parenthesized phones, full-width PII, and targetPath queries without false positives', () => {
    expect(maskPii('+81-90-1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('+81 3 1234 5678')).toBe('[電話番号非表示]');
    expect(maskPii('+81 (0)3-1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('03(1234)5678')).toBe('[電話番号非表示]');
    expect(maskPii('(03) 1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('(03)-1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('(03)1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('03-(1234)-5678')).toBe('[電話番号非表示]');
    expect(maskPii('（03）1234-5678')).toBe('[電話番号非表示]');
    expect(maskPii('連絡先(03-1234-5678)')).toBe('連絡先([電話番号非表示])');
    expect(maskPii('090(1234)5678')).toBe('[電話番号非表示]');
    expect(maskPii('０９０－１２３４－５６７８')).toBe('[電話番号非表示]');
    expect(maskPii('ｔｅｓｔ＠ｅｘａｍｐｌｅ．ｃｏｍ')).toBe('[メール非表示]');
    expect(maskPii('0120-123-456')).toBe('[電話番号非表示]');
    // 7-digit numeric IDs and >11-digit numbers must not be masked as phone numbers
    expect(maskPii('0012345')).toBe('0012345');
    expect(maskPii('012345678901')).toBe('012345678901');
    expect(maskPii('ID103-1234-5678')).toBe('ID103-1234-5678');

    const issueUrl = buildPrefilledGitHubIssueUrl(
      {
        category: 'typo',
        targetPath: '/unit/beam-sfd-bmd?email=user@example.com&tel=(03) 1234-5678',
        message: 'Check path masking',
      },
      'ja'
    );
    const issueBody = new URL(issueUrl).searchParams.get('body') ?? '';
    expect(issueBody).not.toContain('user@example.com');
    expect(issueBody).not.toContain('(03) 1234-5678');
    expect(issueBody).toContain('[メール非表示]');
    expect(issueBody).toContain('[電話番号非表示]');

    const enIssueUrl = buildPrefilledGitHubIssueUrl(
      {
        category: 'typo',
        targetPath: '/en/unit/beam-sfd-bmd?email=user@example.com&tel=（03）1234-5678',
        message: 'Check path masking',
      },
      'en'
    );
    const enIssueBody = new URL(enIssueUrl).searchParams.get('body') ?? '';
    expect(enIssueBody).not.toContain('user@example.com');
    expect(enIssueBody).not.toContain('（03）1234-5678');

    const result = validateFeedbackPayload({
      category: 'typo',
      message: 'リンク確認のお願い',
      targetPath: '/unit/beam-sfd-bmd?contact=user@example.com&tel=090-1234-5678',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.targetPath).not.toContain('user@example.com');
      expect(result.data.targetPath).not.toContain('090-1234-5678');
      expect(result.data.targetPath).toContain('[メール非表示]');
      expect(result.data.targetPath).toContain('[電話番号非表示]');
    }
  });
});
