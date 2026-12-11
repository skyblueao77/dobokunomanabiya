import { beforeEach, describe, expect, it } from 'vitest';
import worker, {
  buildStrictCsp,
  generateNonce,
  isAllowedFeedbackOrigin,
  isTrustedBuildScript,
  normalizeTrailingSlashUrl,
  resetFeedbackRateLimitForTests,
} from './index.js';

describe('Cloudflare Worker Strict CSP, Nonce, Redirects & 404', () => {
  it('generates distinct base64 nonces of 128-bit entropy', () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(b).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(a).not.toBe(b);
  });

  it('builds Strict CSP with nonce, strict-dynamic, report-sample, base-uri none, Cloudflare insights connect-src, and Trusted Types', () => {
    const csp = buildStrictCsp('TEST_NONCE_123');
    expect(csp).toContain("script-src 'nonce-TEST_NONCE_123' 'strict-dynamic' 'report-sample'");
    expect(csp).toContain("connect-src 'self' https://cloudflareinsights.com");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("require-trusted-types-for 'script'");
    expect(csp).toContain('trusted-types app-jsonld app-sw');
  });

  it('only stamps CSP nonces on known build-time script tags', () => {
    const makeEl = (attrs: Record<string, string>) => ({
      getAttribute: (name: string) => attrs[name] ?? null,
    });
    expect(isTrustedBuildScript(makeEl({ id: 'theme-init' }))).toBe(true);
    expect(
      isTrustedBuildScript(makeEl({ id: 'vite-plugin-pwa:register-sw', src: '/registerSW.js' }))
    ).toBe(true);
    expect(
      isTrustedBuildScript(makeEl({ type: 'module', src: '/assets/index-abc123.js' }))
    ).toBe(true);
    expect(
      isTrustedBuildScript(
        makeEl({ type: 'module', src: 'https://static.cloudflareinsights.com/beacon.min.js' })
      )
    ).toBe(true);
    expect(isTrustedBuildScript(makeEl({ type: 'application/ld+json' }))).toBe(false);
    expect(
      isTrustedBuildScript(makeEl({ src: 'https://static.cloudflareinsights.com/beacon.min.js' }))
    ).toBe(false);
    expect(
      isTrustedBuildScript(
        makeEl({ type: 'module', src: 'https://static.cloudflareinsights.com/other.js' })
      )
    ).toBe(false);
    expect(isTrustedBuildScript(makeEl({ src: 'https://evil.example/x.js' }))).toBe(false);
    expect(isTrustedBuildScript(makeEl({}))).toBe(false);
  });

  it('normalizes trailing slash URLs while preserving root and query string', () => {
    expect(normalizeTrailingSlashUrl(new URL('https://example.com/'))).toBeNull();
    expect(normalizeTrailingSlashUrl(new URL('https://example.com/unit/mohr-circle'))).toBeNull();
    expect(normalizeTrailingSlashUrl(new URL('https://example.com/en'))).toBeNull();
    const enRoot = normalizeTrailingSlashUrl(new URL('https://example.com/en/'));
    expect(enRoot?.pathname).toBe('/en');
    const normalized = normalizeTrailingSlashUrl(
      new URL('https://example.com/en/unit/mohr-circle/?s1=200')
    );
    expect(normalized?.pathname).toBe('/en/unit/mohr-circle');
    expect(normalized?.search).toBe('?s1=200');
  });

  it('returns 308 Permanent Redirect for trailing slash paths including /en/', async () => {
    const req = new Request('https://dobokunomanabiya.skyblueao77.workers.dev/unit/mohr-circle/?s1=200');
    const res = await worker.fetch(req, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(res.status).toBe(308);
    expect(res.headers.get('Location')).toBe('/unit/mohr-circle?s1=200');

    const enReq = new Request('https://dobokunomanabiya.skyblueao77.workers.dev/en/');
    const enRes = await worker.fetch(enReq, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(enRes.status).toBe(308);
    expect(enRes.headers.get('Location')).toBe('/en');
  });

  it('strips If-None-Match/If-Modified-Since before fetching HTML so 304 never mismatches nonces', async () => {
    let seenIfNoneMatch: string | null = 'unset';
    let seenIfModifiedSince: string | null = 'unset';
    // Minimal HTMLRewriter polyfill for Node unit test environment
    const originalRewriter = (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter;
    class MockHTMLRewriter {
      on() {
        return this;
      }
      transform(res: Response) {
        return res;
      }
    }
    (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = MockHTMLRewriter;
    try {
      const req = new Request('https://dobokunomanabiya.skyblueao77.workers.dev/', {
        headers: {
          'If-None-Match': '"abc123"',
          'If-Modified-Since': 'Wed, 21 Oct 2025 07:28:00 GMT',
        },
      });
      const res = await worker.fetch(req, {
        ASSETS: {
          fetch: async (forwarded: Request) => {
            seenIfNoneMatch = forwarded.headers.get('If-None-Match');
            seenIfModifiedSince = forwarded.headers.get('If-Modified-Since');
            return new Response('<!doctype html><html><body>OK</body></html>', {
              status: 200,
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                ETag: '"abc123"',
                'Last-Modified': 'Wed, 21 Oct 2025 07:28:00 GMT',
              },
            });
          },
        },
      });
      expect(seenIfNoneMatch).toBeNull();
      expect(seenIfModifiedSince).toBeNull();
      expect(res.status).toBe(200);
      expect(res.headers.get('ETag')).toBeNull();
      expect(res.headers.get('Last-Modified')).toBeNull();
      expect(res.headers.get('Cache-Control')).toBe('private, no-cache, must-revalidate');
      expect(res.headers.get('Content-Security-Policy')).toContain("'strict-dynamic' 'report-sample'");
    } finally {
      (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = originalRewriter;
    }
  });

  it('serves localized /en/404.html for missing /en/* paths and /404.html for missing JA paths', async () => {
    const originalRewriter = (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter;
    class MockHTMLRewriter {
      on() {
        return this;
      }
      transform(res: Response) {
        return res;
      }
    }
    (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = MockHTMLRewriter;
    try {
      const fetchedPaths: string[] = [];
      const mockEnv = {
        ASSETS: {
          fetch: async (req: Request) => {
            const p = new URL(req.url).pathname;
            fetchedPaths.push(p);
            if (p === '/en/404.html') {
              return new Response('<!doctype html><html lang="en"><body>404 EN</body></html>', {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              });
            }
            if (p === '/404.html') {
              return new Response('<!doctype html><html lang="ja"><body>404 JA</body></html>', {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              });
            }
            return new Response('Not Found', { status: 404 });
          },
        },
      };

      const jaRes = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/nonexistent-page'),
        mockEnv
      );
      expect(jaRes.status).toBe(404);
      expect(await jaRes.text()).toContain('lang="ja"');

      const enRes = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/en/nonexistent-page'),
        mockEnv
      );
      expect(enRes.status).toBe(404);
      expect(await enRes.text()).toContain('lang="en"');
      expect(fetchedPaths).toEqual([
        '/nonexistent-page',
        '/404.html',
        '/en/nonexistent-page',
        '/en/404.html',
      ]);
    } finally {
      (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = originalRewriter;
    }
  });

  it('handles POST /api/feedback with validation, PII masking, structured logs, and optional D1', async () => {
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };

    const boundArgs: unknown[][] = [];
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => {
          if (sql.trimStart().toUpperCase().startsWith('INSERT')) {
            boundArgs.push(args);
          }
          return {
            run: async () => ({ success: true }),
          };
        },
      }),
    };

    try {
      const req = new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'formula',
          message: '符号規約の確認です user@example.com まで',
          locationHint: '第1章',
          targetPath: '/unit/mohr-circle?s1=250',
          unitId: 'mohr-circle',
          website: '',
        }),
      });
      const res = await worker.fetch(
        req,
        {
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_DB: mockDb,
        },
        undefined
      );
      expect(res.status).toBe(201);
      const body = (await res.json()) as { ok: boolean; reportId: string };
      expect(body.ok).toBe(true);
      expect(body.reportId).toMatch(/^[0-9a-f-]{36}$/i);

      expect(logs.length).toBe(1);
      const logged = JSON.parse(logs[0]) as { event: string; message: string; targetPath: string };
      expect(logged.event).toBe('feedback_report');
      expect(logged.message).toContain('[メール非表示]');
      expect(logged.targetPath).toBe('/unit/mohr-circle?s1=250');

      expect(boundArgs.length).toBe(1);
      expect(boundArgs[0][2]).toBe('formula');
      expect(boundArgs[0][4]).toBe('mohr-circle');
    } finally {
      console.log = origLog;
    }
  });

  it('enforces method, size limit, validation errors, and honeypot on /api/feedback', async () => {
    const dummyEnv = { ASSETS: { fetch: async () => new Response('unused', { status: 500 }) } };

    const getRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', { method: 'GET' }),
      dummyEnv
    );
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get('Allow')).toBe('POST');

    const badRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: 'typo', message: '短い', targetPath: '/' }),
      }),
      dummyEnv
    );
    expect(badRes.status).toBe(400);

    const spamRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'request',
          message: '正常長さのスパムテスト本文',
          targetPath: '/',
          website: 'http://bot.example',
        }),
      }),
      dummyEnv
    );
    expect(spamRes.status).toBe(202);

    const oversizedRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'request',
          message: 'a'.repeat(9000),
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(oversizedRes.status).toBe(413);
  });

  it('rejects messages over 1,000 chars, invalid types, and strips disallowed extra fields', async () => {
    resetFeedbackRateLimitForTests();
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };

    const dummyEnv = { ASSETS: { fetch: async () => new Response('unused', { status: 500 }) } };

    try {
      const tooLongRes = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: 'request',
            message: 'あ'.repeat(1001),
            targetPath: '/',
          }),
        }),
        dummyEnv
      );
      expect(tooLongRes.status).toBe(400);

      const invalidTypeRes = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: 'request',
            message: 123456,
            targetPath: '/',
          }),
        }),
        dummyEnv
      );
      expect(invalidTypeRes.status).toBe(400);

      const okRes = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: 'typo',
            message: 'あ'.repeat(1000),
            targetPath: '/unit/mohr-circle',
            extraMaliciousField: 'x'.repeat(500),
            isAdmin: true,
          }),
        }),
        dummyEnv
      );
      expect(okRes.status).toBe(201);
      expect(logs.length).toBe(1);
      const logged = JSON.parse(logs[0]) as Record<string, unknown>;
      expect(logged.extraMaliciousField).toBeUndefined();
      expect(logged.isAdmin).toBeUndefined();
    } finally {
      console.log = origLog;
    }
  });

  it('blocks unauthorized cross-origin requests and allows production and localhost origins', async () => {
    resetFeedbackRateLimitForTests();
    expect(isAllowedFeedbackOrigin('https://dobokunomanabiya.skyblueao77.workers.dev')).toBe(true);
    expect(isAllowedFeedbackOrigin('http://localhost:5173')).toBe(true);
    expect(isAllowedFeedbackOrigin('http://127.0.0.1:4173')).toBe(true);
    expect(isAllowedFeedbackOrigin('https://evil.example')).toBe(false);
    expect(isAllowedFeedbackOrigin('https://localhost.evil.example')).toBe(false);
    expect(isAllowedFeedbackOrigin('null')).toBe(false);

    const dummyEnv = { ASSETS: { fetch: async () => new Response('unused', { status: 500 }) } };

    const evilOriginRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
        },
        body: JSON.stringify({
          category: 'request',
          message: '不正なオリジンからの送信テスト',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(evilOriginRes.status).toBe(403);

    const crossSiteRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({
          category: 'request',
          message: 'cross-site ヘッダ経由の送信テスト',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(crossSiteRes.status).toBe(403);

    const localOriginRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
        },
        body: JSON.stringify({
          category: 'request',
          message: 'ローカル開発環境からの正常送信テスト',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(localOriginRes.status).toBe(201);
  });

  it('rate-limits repeated submissions from the same IP and D1 burst traffic with HTTP 429', async () => {
    resetFeedbackRateLimitForTests();
    const dummyEnv = { ASSETS: { fetch: async () => new Response('unused', { status: 500 }) } };

    for (let i = 0; i < 5; i += 1) {
      const res = await worker.fetch(
        new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '203.0.113.10',
          },
          body: JSON.stringify({
            category: 'request',
            message: `連続送信テスト ${i + 1} 回目です`,
            targetPath: '/',
          }),
        }),
        dummyEnv
      );
      expect(res.status).toBe(201);
    }

    const blockedRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.10',
        },
        body: JSON.stringify({
          category: 'request',
          message: '連続送信テスト 6 回目で制限されるはずです',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get('Retry-After')).toBe('60');

    // Different IP is unaffected
    const otherIpRes = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.99',
        },
        body: JSON.stringify({
          category: 'request',
          message: '別IPからの送信は通常通り受け付けられます',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(otherIpRes.status).toBe(201);

    // D1 burst guard triggers 429 when recent DB writes exceed threshold
    const burstEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => ({ cnt: 30 }),
            run: async () => ({ success: true }),
          }),
        }),
      },
    };
    const burstBlocked = await worker.fetch(
      new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.42',
        },
        body: JSON.stringify({
          category: 'request',
          message: 'D1バースト上限超過テストです',
          targetPath: '/',
        }),
      }),
      burstEnv
    );
    expect(burstBlocked.status).toBe(429);

    // Concurrent requests from the same IP with FEEDBACK_DB bound must not exceed 5 admissions
    resetFeedbackRateLimitForTests();
    const concurrentEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => {
              await Promise.resolve();
              return { cnt: 0 };
            },
            run: async () => ({ success: true }),
          }),
        }),
      },
    };
    const concurrentResponses = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        worker.fetch(
          new Request('https://dobokunomanabiya.skyblueao77.workers.dev/api/feedback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'CF-Connecting-IP': '198.51.100.77',
            },
            body: JSON.stringify({
              category: 'request',
              message: `同時リクエスト競合テスト ${idx + 1} 件目です`,
              targetPath: '/',
            }),
          }),
          concurrentEnv
        )
      )
    );
    const createdCount = concurrentResponses.filter((r) => r.status === 201).length;
    const limitedCount = concurrentResponses.filter((r) => r.status === 429).length;
    expect(createdCount).toBe(5);
    expect(limitedCount).toBe(3);
  });
});

beforeEach(() => {
  resetFeedbackRateLimitForTests();
});
