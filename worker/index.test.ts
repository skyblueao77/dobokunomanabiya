import { describe, expect, it } from 'vitest';
import worker, * as workerModule from './index.js';
import {
  BASE_SECURITY_HEADERS,
  buildStrictCsp,
  generateNonce,
  hashClientIp,
  isAllowedFeedbackOrigin,
  isTrustedBuildScript,
  normalizeTrailingSlashUrl,
} from './index.js';

const PROD_ORIGIN = 'https://dobokunomanabiya.skyblueao77.workers.dev';
const PROD_FEEDBACK_URL = `${PROD_ORIGIN}/api/feedback`;

function createMockRateLimiter(limitPerKey = 5) {
  const counts = new Map<string, number>();
  const seenKeys: string[] = [];
  return {
    seenKeys,
    binding: {
      limit: async ({ key }: { key: string }) => {
        seenKeys.push(key);
        const current = counts.get(key) ?? 0;
        if (current >= limitPerKey) {
          return { success: false };
        }
        counts.set(key, current + 1);
        return { success: true };
      },
    },
  };
}

function expectBaseSecurityHeaders(res: Response) {
  for (const [header, value] of Object.entries(BASE_SECURITY_HEADERS)) {
    expect(res.headers.get(header)).toBe(value);
  }
}

describe('Cloudflare Worker Strict CSP, Nonce, Redirects & 404', () => {
  it('does not expose test-only reset helpers in production worker exports', () => {
    expect('resetFeedbackRateLimitForTests' in workerModule).toBe(false);
  });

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

  it('returns 308 Permanent Redirect with security headers for trailing slash paths including /en/', async () => {
    const req = new Request(`${PROD_ORIGIN}/unit/mohr-circle/?s1=200`);
    const res = await worker.fetch(req, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(res.status).toBe(308);
    expect(res.headers.get('Location')).toBe('/unit/mohr-circle?s1=200');
    expectBaseSecurityHeaders(res);
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");

    const enReq = new Request(`${PROD_ORIGIN}/en/`);
    const enRes = await worker.fetch(enReq, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(enRes.status).toBe(308);
    expect(enRes.headers.get('Location')).toBe('/en');
    expectBaseSecurityHeaders(enRes);
  });

  it('attaches security headers to Worker-generated GSC verification, /.well-known/*, and fallback 404 responses', async () => {
    const dummyEnv = {
      ASSETS: { fetch: async () => new Response('Not Found', { status: 404 }) },
    };

    const gscRes = await worker.fetch(
      new Request(`${PROD_ORIGIN}/googlee9c930fab0503349.html`),
      dummyEnv
    );
    expect(gscRes.status).toBe(200);
    expect(await gscRes.text()).toContain('google-site-verification: googlee9c930fab0503349.html');
    expectBaseSecurityHeaders(gscRes);
    expect(gscRes.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");

    const wellKnownRes = await worker.fetch(
      new Request(`${PROD_ORIGIN}/.well-known/security.txt`),
      dummyEnv
    );
    expect(wellKnownRes.status).toBe(404);
    expectBaseSecurityHeaders(wellKnownRes);
    expect(wellKnownRes.headers.get('Content-Security-Policy')).toContain("default-src 'none'");

    const fallback404Res = await worker.fetch(
      new Request(`${PROD_ORIGIN}/missing-fallback`),
      dummyEnv
    );
    expect(fallback404Res.status).toBe(404);
    expectBaseSecurityHeaders(fallback404Res);
    expect(fallback404Res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
  });

  it('strips If-None-Match/If-Modified-Since before fetching HTML so 304 never mismatches nonces', async () => {
    let seenIfNoneMatch: string | null = 'unset';
    let seenIfModifiedSince: string | null = 'unset';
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
      const req = new Request(`${PROD_ORIGIN}/`, {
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
      expectBaseSecurityHeaders(res);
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

      const jaRes = await worker.fetch(new Request(`${PROD_ORIGIN}/nonexistent-page`), mockEnv);
      expect(jaRes.status).toBe(404);
      expect(await jaRes.text()).toContain('lang="ja"');

      const enRes = await worker.fetch(new Request(`${PROD_ORIGIN}/en/nonexistent-page`), mockEnv);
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

  it('handles POST /api/feedback with validation, PII masking, structured logs, security headers, and optional D1', async () => {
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
    const rateLimiter = createMockRateLimiter(5);

    try {
      const req = new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          Origin: PROD_ORIGIN,
        },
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
          FEEDBACK_RATE_LIMITER: rateLimiter.binding,
          FEEDBACK_DB: mockDb,
        },
        undefined
      );
      expect(res.status).toBe(201);
      expectBaseSecurityHeaders(res);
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

  it('enforces method, Content-Type, size limit, validation errors, and honeypot on /api/feedback', async () => {
    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    };

    const getRes = await worker.fetch(new Request(PROD_FEEDBACK_URL, { method: 'GET' }), dummyEnv);
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get('Allow')).toBe('POST');
    expectBaseSecurityHeaders(getRes);

    const noContentTypeRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: { Origin: PROD_ORIGIN },
        body: JSON.stringify({ category: 'typo', message: 'Content-Type 欠如テスト', targetPath: '/' }),
      }),
      dummyEnv
    );
    expect(noContentTypeRes.status).toBe(415);
    expectBaseSecurityHeaders(noContentTypeRes);

    const plainTextRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          Origin: PROD_ORIGIN,
        },
        body: JSON.stringify({ category: 'typo', message: 'text/plain 拒否テスト', targetPath: '/' }),
      }),
      dummyEnv
    );
    expect(plainTextRes.status).toBe(415);

    const badRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
        body: JSON.stringify({ category: 'typo', message: '短い', targetPath: '/' }),
      }),
      dummyEnv
    );
    expect(badRes.status).toBe(400);

    const spamRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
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
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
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
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };

    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    };

    try {
      const tooLongRes = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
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
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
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
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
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

  it('rejects localhost and missing Origin/Referer in production while allowing loopback in local dev', async () => {
    expect(isAllowedFeedbackOrigin(PROD_ORIGIN, PROD_FEEDBACK_URL)).toBe(true);
    expect(isAllowedFeedbackOrigin('http://localhost:5173', PROD_FEEDBACK_URL)).toBe(false);
    expect(isAllowedFeedbackOrigin('http://127.0.0.1:4173', PROD_FEEDBACK_URL)).toBe(false);
    expect(isAllowedFeedbackOrigin('http://localhost:5173', 'http://localhost:8787/api/feedback')).toBe(
      true
    );
    expect(isAllowedFeedbackOrigin('http://127.0.0.1:4173', 'http://127.0.0.1:8787/api/feedback')).toBe(
      true
    );
    expect(isAllowedFeedbackOrigin('https://evil.example', PROD_FEEDBACK_URL)).toBe(false);
    expect(isAllowedFeedbackOrigin('https://localhost.evil.example', 'http://localhost:8787/api/feedback')).toBe(
      false
    );
    expect(isAllowedFeedbackOrigin('null', PROD_FEEDBACK_URL)).toBe(false);

    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    };

    const evilOriginRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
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
    expectBaseSecurityHeaders(evilOriginRes);

    const prodLocalhostOriginRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
        },
        body: JSON.stringify({
          category: 'request',
          message: '本番エンドポイントへのlocalhost拒否テスト',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(prodLocalhostOriginRes.status).toBe(403);

    const missingOriginRefererRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: 'request',
          message: 'OriginとRefererの両方が欠如したリクエストは拒否されるべきです',
          targetPath: '/',
        }),
      }),
      dummyEnv
    );
    expect(missingOriginRefererRes.status).toBe(403);

    const crossSiteRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Sec-Fetch-Site': 'cross-site',
          Referer: `${PROD_ORIGIN}/`,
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

    const refererOnlyRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Referer: `${PROD_ORIGIN}/unit/mohr-circle`,
        },
        body: JSON.stringify({
          category: 'request',
          message: '許可されたRefererのみの正常送信テスト',
          targetPath: '/unit/mohr-circle',
        }),
      }),
      dummyEnv
    );
    expect(refererOnlyRes.status).toBe(201);

    const localOriginRes = await worker.fetch(
      new Request('http://localhost:8787/api/feedback', {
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

  it('rate-limits repeated submissions via Rate Limiting Binding and D1 burst traffic with HTTP 429', async () => {
    const rateLimiter = createMockRateLimiter(5);
    const dummyEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    };

    for (let i = 0; i < 5; i += 1) {
      const res = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: PROD_ORIGIN,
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
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: PROD_ORIGIN,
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
    expectBaseSecurityHeaders(blockedRes);

    // Raw IP must never be passed directly to rate limiter key
    expect(rateLimiter.seenKeys[0]).toMatch(/^feedback:[0-9a-f]{16}$/);
    expect(rateLimiter.seenKeys[0]).not.toContain('203.0.113.10');

    // Different IP is unaffected
    const otherIpRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: PROD_ORIGIN,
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

    // Rate Limiting Binding failure fails open rather than blocking legitimate submissions
    const failingLimiterEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: {
        limit: async () => {
          throw new Error('binding unavailable');
        },
      },
    };
    const failOpenRes = await worker.fetch(
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: PROD_ORIGIN,
          'CF-Connecting-IP': '203.0.113.55',
        },
        body: JSON.stringify({
          category: 'request',
          message: 'レート制限バインディング障害時のフェイルオープンテスト',
          targetPath: '/',
        }),
      }),
      failingLimiterEnv
    );
    expect(failOpenRes.status).toBe(201);

    // D1 burst guard triggers 429 when recent DB writes exceed threshold
    const burstEnv = {
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: createMockRateLimiter(5).binding,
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
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: PROD_ORIGIN,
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
  });

  it('logs feedback_webhook_error on HTTP 500 or network failure, attaches timeout signal, salts IP hashes, and skips D1 on honeypot spam', async () => {
    const errors: string[] = [];
    const origError = console.error;
    const origFetch = globalThis.fetch;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };

    try {
      // 1. IP_HASH_SALT alters hash deterministically while preserving unsalted backward compatibility
      const ipReq = new Request(PROD_FEEDBACK_URL, {
        headers: { 'CF-Connecting-IP': '203.0.113.77' },
      });
      const unsaltedA = await hashClientIp(ipReq);
      const unsaltedB = await hashClientIp(ipReq, {});
      const saltedA = await hashClientIp(ipReq, { IP_HASH_SALT: 'secret-salt-1' });
      const saltedB = await hashClientIp(ipReq, { IP_HASH_SALT: 'secret-salt-1' });
      const saltedOther = await hashClientIp(ipReq, { IP_HASH_SALT: 'secret-salt-2' });
      expect(unsaltedA).toBe(unsaltedB);
      expect(saltedA).toBe(saltedB);
      expect(saltedA).not.toBe(unsaltedA);
      expect(saltedA).not.toBe(saltedOther);

      // 2. Honeypot spam returns 202 without invoking D1 COUNT(*) or INSERT
      let d1CountCalls = 0;
      let d1InsertCalls = 0;
      const trackingDb = {
        prepare: (sql: string) => ({
          bind: () => ({
            first: async () => {
              if (sql.includes('COUNT(*)')) d1CountCalls += 1;
              return { cnt: 0 };
            },
            run: async () => {
              if (sql.trimStart().toUpperCase().startsWith('INSERT')) d1InsertCalls += 1;
              return { success: true };
            },
          }),
        }),
      };

      const spamRes = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'request',
            message: 'スパムボットによる自動送信テストです',
            targetPath: '/',
            website: 'https://spam.example',
          }),
        }),
        {
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
          FEEDBACK_DB: trackingDb,
        }
      );
      expect(spamRes.status).toBe(202);
      expect(d1CountCalls).toBe(0);
      expect(d1InsertCalls).toBe(0);

      // 3. Webhook HTTP 500 is captured and logged as feedback_webhook_error with AbortSignal
      let seenSignal: AbortSignal | undefined;
      globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
        seenSignal = init?.signal ?? undefined;
        return new Response('Internal Server Error', { status: 500 });
      }) as typeof fetch;

      const origLog = console.log;
      console.log = () => {};
      try {
        const res = await worker.fetch(
          new Request(PROD_FEEDBACK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
            body: JSON.stringify({
              category: 'formula',
              message: 'Webhook 500 エラー検知テストです',
              targetPath: '/unit/mohr-circle',
            }),
          }),
          {
            ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
            FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
            FEEDBACK_WEBHOOK_URL: 'https://hooks.example.test/feedback',
          }
        );
        expect(res.status).toBe(201);
      } finally {
        console.log = origLog;
      }

      expect(seenSignal).toBeDefined();
      expect(errors.length).toBe(1);
      const parsedError = JSON.parse(errors[0]) as { event: string; status?: number; error: string };
      expect(parsedError.event).toBe('feedback_webhook_error');
      expect(parsedError.status).toBe(500);
    } finally {
      console.error = origError;
      globalThis.fetch = origFetch;
    }
  });
});
