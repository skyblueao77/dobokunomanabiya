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
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TEST_TURNSTILE_SECRET = 'test-turnstile-secret-value';
const TEST_TURNSTILE_HOSTNAMES = 'dobokunomanabiya.skyblueao77.workers.dev';
const TEST_TURNSTILE_TOKEN = 'valid-turnstile-token-123';

function createTurnstileEnv(extra: Record<string, unknown> = {}) {
  return {
    TURNSTILE_SECRET: TEST_TURNSTILE_SECRET,
    TURNSTILE_HOSTNAMES: TEST_TURNSTILE_HOSTNAMES,
    ...extra,
  };
}

function installMockTurnstileFetch(
  otherHandler?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
) {
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === TURNSTILE_VERIFY_URL) {
      return new Response(
        JSON.stringify({
          success: true,
          action: 'feedback',
          hostname: TEST_TURNSTILE_HOSTNAMES,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (otherHandler) {
      return otherHandler(input, init);
    }
    return new Response('{}', { status: 201 });
  }) as typeof fetch;
  return () => {
    globalThis.fetch = origFetch;
  };
}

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

  it('builds Strict CSP with nonce, strict-dynamic, report-sample, base-uri none, Cloudflare insights connect-src, Turnstile frame/script-src, and Trusted Types', () => {
    const csp = buildStrictCsp('TEST_NONCE_123');
    expect(csp).toContain(
      "script-src 'nonce-TEST_NONCE_123' 'strict-dynamic' 'report-sample' 'self' https://challenges.cloudflare.com"
    );
    expect(csp).toContain("connect-src 'self' https://cloudflareinsights.com");
    expect(csp).toContain('frame-src https://challenges.cloudflare.com');
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("require-trusted-types-for 'script'");
    expect(csp).toContain('trusted-types app-jsonld app-sw app-turnstile');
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
    const protoRel = normalizeTrailingSlashUrl(new URL('https://example.com//evil.com/'));
    expect(protoRel?.pathname).toBe('/evil.com');
    const tripleSlash = normalizeTrailingSlashUrl(
      new URL('https://example.com///evil.com/?a=1')
    );
    expect(tripleSlash?.pathname).toBe('/evil.com');
    expect(tripleSlash?.search).toBe('?a=1');
  });

  it('returns 301 Moved Permanently for GET/HEAD trailing slash paths (including /en/) and 308 for non-idempotent methods', async () => {
    const req = new Request(`${PROD_ORIGIN}/unit/mohr-circle/?s1=200`);
    const res = await worker.fetch(req, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('/unit/mohr-circle?s1=200');
    expectBaseSecurityHeaders(res);
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");

    const enReq = new Request(`${PROD_ORIGIN}/en/`);
    const enRes = await worker.fetch(enReq, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(enRes.status).toBe(301);
    expect(enRes.headers.get('Location')).toBe('/en');
    expectBaseSecurityHeaders(enRes);

    const postReq = new Request(`${PROD_ORIGIN}/en/`, { method: 'POST' });
    const postRes = await worker.fetch(postReq, {
      ASSETS: { fetch: async () => new Response('unexpected', { status: 500 }) },
    });
    expect(postRes.status).toBe(308);
    expect(postRes.headers.get('Location')).toBe('/en');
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

      fetchedPaths.length = 0;
      const staleJsRes = await worker.fetch(
        new Request(`${PROD_ORIGIN}/assets/stale-chunk-abc.js`),
        mockEnv
      );
      expect(staleJsRes.status).toBe(404);
      expect(staleJsRes.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
      expect(staleJsRes.headers.get('Cache-Control')).toBe('no-store');
      expectBaseSecurityHeaders(staleJsRes);
      expect(fetchedPaths).toEqual(['/assets/stale-chunk-abc.js']);

      fetchedPaths.length = 0;
      const missingCssRes = await worker.fetch(
        new Request(`${PROD_ORIGIN}/styles/missing.css`),
        mockEnv
      );
      expect(missingCssRes.status).toBe(404);
      expect(missingCssRes.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
      expect(fetchedPaths).toEqual(['/styles/missing.css']);
    } finally {
      (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = originalRewriter;
    }
  });

  it('negotiates Markdown responses for Accept: text/markdown with Vary: Accept and canonical Link header', async () => {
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
      const mockAssets = {
        ASSETS: {
          fetch: async (req: Request) => {
            const p = new URL(req.url).pathname;
            if (p === '/llms-full.txt') {
              return new Response('# 土木の学び舎', {
                status: 200,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' },
              });
            }
            if (p === '/en/unit/mohr-circle.md') {
              return new Response("# Mohr's Circle", {
                status: 200,
                headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
              });
            }
            if (p === '/unit/mohr-circle') {
              return new Response('<!doctype html><html lang="ja"><body>HTML</body></html>', {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              });
            }
            if (p === '/404.html') {
              return new Response('<!doctype html><html lang="ja"><body>404</body></html>', {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              });
            }
            return new Response('Not Found', { status: 404 });
          },
        },
      };

      // Explicit Markdown preference on home
      const mdHome = await worker.fetch(
        new Request(`${PROD_ORIGIN}/`, { headers: { Accept: 'text/markdown' } }),
        mockAssets
      );
      expect(mdHome.status).toBe(200);
      expect(mdHome.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
      expect(mdHome.headers.get('Vary')).toContain('Accept');
      expect(mdHome.headers.get('Link')).toBe(`<${PROD_ORIGIN}/>; rel="canonical"`);
      expect(await mdHome.text()).toContain('# 土木の学び舎');

      // Explicit Markdown preference on EN unit
      const mdUnit = await worker.fetch(
        new Request(`${PROD_ORIGIN}/en/unit/mohr-circle`, {
          headers: { Accept: 'text/markdown;q=1.0, text/html;q=0.5' },
        }),
        mockAssets
      );
      expect(mdUnit.status).toBe(200);
      expect(mdUnit.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
      expect(mdUnit.headers.get('Link')).toBe(
        `<${PROD_ORIGIN}/en/unit/mohr-circle>; rel="canonical"`
      );

      // Browser Accept preferring HTML still returns HTML with Vary: Accept and nonce CSP
      const htmlUnit = await worker.fetch(
        new Request(`${PROD_ORIGIN}/unit/mohr-circle`, {
          headers: { Accept: 'text/html,application/xhtml+xml,text/markdown;q=0.5,*/*;q=0.8' },
        }),
        mockAssets
      );
      expect(htmlUnit.status).toBe(200);
      expect(htmlUnit.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
      expect(htmlUnit.headers.get('Vary')).toContain('Accept');
      expect(htmlUnit.headers.get('Cache-Control')).toBe('private, no-cache, must-revalidate');

      // Non-existent unit slug under Accept: text/markdown returns 404 (not soft-404)
      const missingMd = await worker.fetch(
        new Request(`${PROD_ORIGIN}/unit/does-not-exist`, {
          headers: { Accept: 'text/markdown' },
        }),
        mockAssets
      );
      expect(missingMd.status).toBe(404);

      // Missing /manifest.json returns 404 (not soft-404)
      const missingManifest = await worker.fetch(
        new Request(`${PROD_ORIGIN}/manifest.json`),
        mockAssets
      );
      expect(missingManifest.status).toBe(404);
    } finally {
      (globalThis as { HTMLRewriter?: unknown }).HTMLRewriter = originalRewriter;
    }
  });

  it('handles POST /api/feedback with validation, PII masking, structured logs, and security headers', async () => {
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    const restoreFetch = installMockTurnstileFetch();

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
          'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
        }),
      });
      const res = await worker.fetch(
        req,
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: rateLimiter.binding,
        }),
        undefined
      );
      expect(res.status).toBe(201);
      expectBaseSecurityHeaders(res);
      const body = (await res.json()) as { ok: boolean; reportId: string };
      expect(body.ok).toBe(true);
      expect(body.reportId).toMatch(/^[0-9a-f-]{36}$/i);

      expect(logs.length).toBe(1);
      const logged = JSON.parse(logs[0]) as {
        event: string;
        message: string;
        targetPath: string;
        'cf-turnstile-response'?: unknown;
      };
      expect(logged.event).toBe('feedback_report');
      expect(logged.message).toContain('[メール非表示]');
      expect(logged.targetPath).toBe('/unit/mohr-circle?s1=250');
      expect(logged['cf-turnstile-response']).toBeUndefined();
    } finally {
      console.log = origLog;
      restoreFetch();
    }
  });

  it('enforces method, Content-Type, size limit, validation errors, and honeypot on /api/feedback', async () => {
    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = createTurnstileEnv({
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    });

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
    const restoreFetch = installMockTurnstileFetch();

    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = createTurnstileEnv({
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    });

    try {
      const tooLongRes = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'request',
            message: 'あ'.repeat(1001),
            targetPath: '/',
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        dummyEnv
      );
      expect(okRes.status).toBe(201);
      expect(logs.length).toBe(1);
      const logged = JSON.parse(logs[0]) as Record<string, unknown>;
      expect(logged.extraMaliciousField).toBeUndefined();
      expect(logged.isAdmin).toBeUndefined();
      expect(logged['cf-turnstile-response']).toBeUndefined();
    } finally {
      console.log = origLog;
      restoreFetch();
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

    const restoreFetch = installMockTurnstileFetch();
    const rateLimiter = createMockRateLimiter(20);
    const dummyEnv = createTurnstileEnv({
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    });

    try {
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        dummyEnv
      );
      expect(localOriginRes.status).toBe(201);
    } finally {
      restoreFetch();
    }
  });

  it('rate-limits repeated submissions via Rate Limiting Binding with HTTP 429', async () => {
    const restoreFetch = installMockTurnstileFetch();
    const rateLimiter = createMockRateLimiter(5);
    const dummyEnv = createTurnstileEnv({
      ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
      FEEDBACK_RATE_LIMITER: rateLimiter.binding,
    });

    const errors: string[] = [];
    const origError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };

    try {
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
              'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        dummyEnv
      );
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.headers.get('Retry-After')).toBe('60');
      expectBaseSecurityHeaders(blockedRes);

      // Raw IP must never be passed directly to rate limiter key
      expect(rateLimiter.seenKeys[0]).toMatch(/^feedback:[0-9a-f]{32}$/);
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        dummyEnv
      );
      expect(otherIpRes.status).toBe(201);

      // Rate Limiting Binding failure fails open rather than blocking legitimate submissions,
      // and emits a structured error log for observability.
      const failingLimiterEnv = createTurnstileEnv({
        ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
        FEEDBACK_RATE_LIMITER: {
          limit: async () => {
            throw new Error('binding unavailable');
          },
        },
      });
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
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        failingLimiterEnv
      );
      expect(failOpenRes.status).toBe(201);
      expect(errors).toHaveLength(1);
      const parsedErr = JSON.parse(errors[0]) as { event: string; error: string };
      expect(parsedErr.event).toBe('feedback_rate_limiter_error');
      expect(parsedErr.error).toContain('binding unavailable');
      expect(errors[0]).not.toContain('203.0.113.55');
    } finally {
      console.error = origError;
      restoreFetch();
    }
  });

  it('salts IP hashes deterministically and returns 202 without logging or calling fetch on honeypot spam', async () => {
    const logs: string[] = [];
    const fetchCalls: string[] = [];
    const origLog = console.log;
    const origFetch = globalThis.fetch;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetchCalls.push(String(input));
      return new Response('{}', { status: 201 });
    }) as typeof fetch;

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

      // 2. Honeypot spam returns 202 without logging feedback_report or calling external APIs (including siteverify)
      const spamRes = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'request',
            message: 'スパムボットによる自動送信テストです',
            targetPath: '/',
            website: 'https://spam.example',
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
          GITHUB_TOKEN: 'ghp_should_not_be_called',
        })
      );
      expect(spamRes.status).toBe(202);
      expect(logs).toHaveLength(0);
      expect(fetchCalls).toHaveLength(0);
    } finally {
      console.log = origLog;
      globalThis.fetch = origFetch;
    }
  });

  it('enforces Turnstile fail-closed config, token validation, action/hostname matching, replay rejection, and upstream failures', async () => {
    const logs: string[] = [];
    const errors: string[] = [];
    const origLog = console.log;
    const origError = console.error;
    const origFetch = globalThis.fetch;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };

    const makeReq = (token?: unknown, ip = '203.0.113.42') =>
      new Request(PROD_FEEDBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: PROD_ORIGIN,
          'CF-Connecting-IP': ip,
        },
        body: JSON.stringify({
          category: 'formula',
          message: 'Turnstile 検証テスト用の本文です',
          targetPath: '/unit/mohr-circle',
          ...(token === undefined ? {} : { 'cf-turnstile-response': token }),
        }),
      });

    try {
      let fetchCalls: Array<{ url: string; body: string }> = [];
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        fetchCalls.push({ url: String(input), body: String(init?.body ?? '') });
        return new Response(
          JSON.stringify({
            success: true,
            action: 'feedback',
            hostname: TEST_TURNSTILE_HOSTNAMES,
          }),
          { status: 200 }
        );
      }) as typeof fetch;

      // 1. Missing TURNSTILE_SECRET -> fail closed 403 without calling siteverify
      const noSecretRes = await worker.fetch(makeReq(TEST_TURNSTILE_TOKEN), {
        ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
        FEEDBACK_RATE_LIMITER: createMockRateLimiter(20).binding,
        TURNSTILE_HOSTNAMES: TEST_TURNSTILE_HOSTNAMES,
      });
      expect(noSecretRes.status).toBe(403);
      expect((await noSecretRes.json()) as { field?: string }).toMatchObject({ field: 'turnstile' });
      expect(fetchCalls).toHaveLength(0);

      // 2. Missing TURNSTILE_HOSTNAMES -> fail closed 403 without calling siteverify
      const noHostnamesRes = await worker.fetch(makeReq(TEST_TURNSTILE_TOKEN), {
        ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
        FEEDBACK_RATE_LIMITER: createMockRateLimiter(20).binding,
        TURNSTILE_SECRET: TEST_TURNSTILE_SECRET,
      });
      expect(noHostnamesRes.status).toBe(403);
      expect(fetchCalls).toHaveLength(0);

      const configuredEnv = createTurnstileEnv({
        ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
        FEEDBACK_RATE_LIMITER: createMockRateLimiter(20).binding,
      });

      // 3. Missing, empty, non-string, or oversized token -> 403 without calling siteverify
      for (const badToken of [undefined, '', 12345, 't'.repeat(2049)]) {
        const res = await worker.fetch(makeReq(badToken), configuredEnv);
        expect(res.status).toBe(403);
      }
      expect(fetchCalls).toHaveLength(0);

      // 4. Valid verification sends secret, response, and remoteip and returns 201
      const okRes = await worker.fetch(makeReq(TEST_TURNSTILE_TOKEN), configuredEnv);
      expect(okRes.status).toBe(201);
      expect(fetchCalls).toHaveLength(1);
      expect(fetchCalls[0].url).toBe(TURNSTILE_VERIFY_URL);
      const sent = new URLSearchParams(fetchCalls[0].body);
      expect(sent.get('secret')).toBe(TEST_TURNSTILE_SECRET);
      expect(sent.get('response')).toBe(TEST_TURNSTILE_TOKEN);
      expect(sent.get('remoteip')).toBe('203.0.113.42');

      // 5. Invalid/replayed token, action mismatch, hostname mismatch (incl. localhost), upstream HTTP error, network error -> 403
      const rejectedResponses: Array<() => Promise<Response>> = [
        async () =>
          new Response(
            JSON.stringify({
              success: false,
              'error-codes': ['timeout-or-duplicate'],
            }),
            { status: 200 }
          ),
        async () =>
          new Response(
            JSON.stringify({
              success: true,
              action: 'other-action',
              hostname: TEST_TURNSTILE_HOSTNAMES,
            }),
            { status: 200 }
          ),
        async () =>
          new Response(
            JSON.stringify({
              success: true,
              action: 'feedback',
              hostname: 'localhost',
            }),
            { status: 200 }
          ),
        async () =>
          new Response(
            JSON.stringify({
              success: true,
              action: 'feedback',
              hostname: 'evil.example',
            }),
            { status: 200 }
          ),
        async () => new Response('upstream error', { status: 502 }),
        async () => {
          throw new Error('siteverify unreachable');
        },
      ];

      for (const responder of rejectedResponses) {
        globalThis.fetch = responder as typeof fetch;
        const res = await worker.fetch(makeReq(TEST_TURNSTILE_TOKEN), configuredEnv);
        expect(res.status).toBe(403);
        expect((await res.json()) as { field?: string }).toMatchObject({ field: 'turnstile' });
      }

      // Only the single valid submission emitted feedback_report, and no secret/token leaked into logs
      expect(logs).toHaveLength(1);
      expect(JSON.parse(logs[0]).event).toBe('feedback_report');
      expect(logs.join('\n')).not.toContain(TEST_TURNSTILE_SECRET);
      expect(errors.join('\n')).not.toContain(TEST_TURNSTILE_SECRET);
      expect(errors.join('\n')).not.toContain(TEST_TURNSTILE_TOKEN);
    } finally {
      console.log = origLog;
      console.error = origError;
      globalThis.fetch = origFetch;
    }
  });

  it('skips GitHub Issues API when GITHUB_TOKEN is unset and keeps 201 response and feedback_report log', async () => {
    const logs: string[] = [];
    const errors: string[] = [];
    const fetchCalls: string[] = [];
    const origLog = console.log;
    const origError = console.error;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };
    const restoreFetch = installMockTurnstileFetch(async (input: RequestInfo | URL) => {
      fetchCalls.push(String(input));
      return new Response('{}', { status: 201 });
    });

    try {
      const res = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'typo',
            message: 'トークン未設定時は GitHub API を呼ばないこと',
            locationHint: '第2章',
            targetPath: '/unit/mohr-circle',
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
        })
      );

      expect(res.status).toBe(201);
      expect(fetchCalls).toHaveLength(0);
      expect(errors).toHaveLength(0);
      expect(logs).toHaveLength(1);
      expect(JSON.parse(logs[0]).event).toBe('feedback_report');
    } finally {
      console.log = origLog;
      console.error = origError;
      restoreFetch();
    }
  });

  it('creates a GitHub Issue with required headers, truncated title, safe fenced body, and waitUntil when GITHUB_TOKEN is set', async () => {
    const logs: string[] = [];
    const errors: string[] = [];
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const waitUntilPromises: Promise<unknown>[] = [];
    const origLog = console.log;
    const origError = console.error;
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };
    const restoreFetch = installMockTurnstileFetch(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init });
        return new Response(JSON.stringify({ number: 42 }), { status: 201 });
      }
    );

    try {
      const longPath = `/unit/${'a'.repeat(290)}`;
      const res = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'calculation',
            message: '符号が逆では？ ```\n@octocat <b>html</b>\n```',
            locationHint: '計算フォーム `x`',
            targetPath: longPath,
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
          GITHUB_TOKEN: 'ghp_test_token_123456',
        }),
        {
          waitUntil: (p: Promise<unknown>) => {
            waitUntilPromises.push(p);
          },
        }
      );

      expect(res.status).toBe(201);
      const resBody = (await res.json()) as { ok: boolean; reportId: string; submittedAt: string };
      expect(resBody.ok).toBe(true);
      expect(waitUntilPromises).toHaveLength(1);
      await Promise.all(waitUntilPromises);

      expect(errors).toHaveLength(0);
      expect(logs).toHaveLength(1);
      expect(JSON.parse(logs[0]).event).toBe('feedback_report');

      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe('https://api.github.com/repos/skyblueao77/dobokunomanabiya/issues');
      expect(calls[0].init?.method).toBe('POST');
      expect(calls[0].init?.signal).toBeDefined();

      const headers = calls[0].init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer ghp_test_token_123456');
      expect(headers.Accept).toBe('application/vnd.github+json');
      expect(headers['X-GitHub-Api-Version']).toBe('2022-11-28');
      expect(headers['User-Agent']).toBe('dobokunomanabiya-feedback-worker');
      expect(headers['Content-Type']).toBe('application/json');

      const sentPayload = JSON.parse(String(calls[0].init?.body)) as {
        title: string;
        body: string;
        labels?: string[];
      };
      expect(sentPayload.labels).toBeUndefined();
      expect(Array.from(sentPayload.title).length).toBeLessThanOrEqual(256);
      expect(sentPayload.title.startsWith('[feedback][calculation] /unit/')).toBe(true);
      expect(sentPayload.title.endsWith(`(${resBody.reportId.slice(0, 8)})`)).toBe(true);

      expect(sentPayload.body).toContain(
        'この Issue はサイト内「誤り報告」フォームから自動起票されました。'
      );
      expect(sentPayload.body).toContain(resBody.reportId);
      expect(sentPayload.body).toContain(resBody.submittedAt);
      expect(sentPayload.body).toContain('calculation');
      expect(sentPayload.body).toContain(longPath);
      expect(sentPayload.body).toContain('計算フォーム `x`');
      // Message is wrapped in a 4-backtick fence because it contains triple backticks
      expect(sentPayload.body).toContain('````text\n符号が逆では？ ```\n@octocat <b>html</b>\n```\n````');
    } finally {
      console.log = origLog;
      console.error = origError;
      restoreFetch();
    }
  });

  it('logs GitHub API non-2xx errors (redacting token), network failures, and invalid GITHUB_REPO without breaking 201 response', async () => {
    const logs: string[] = [];
    const errors: string[] = [];
    const origLog = console.log;
    const origError = console.error;
    const origFetch = globalThis.fetch;
    const secretToken = 'ghp_secret_value_should_not_leak';
    console.log = (...args: unknown[]) => {
      logs.push(args.map(String).join(' '));
    };
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    };

    try {
      // 1. Non-2xx response with custom GITHUB_REPO and echoed token in body
      let seenUrl = '';
      installMockTurnstileFetch(async (input: RequestInfo | URL) => {
        seenUrl = String(input);
        return new Response(`Bad credentials: ${secretToken}`, { status: 401 });
      });

      const res401 = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'formula',
            message: 'GitHub API 401 エラーのフォールバック確認',
            targetPath: '/unit/mohr-circle',
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
          GITHUB_TOKEN: secretToken,
          GITHUB_REPO: 'example-org/custom-repo',
        })
      );
      expect(res401.status).toBe(201);
      expect(seenUrl).toBe('https://api.github.com/repos/example-org/custom-repo/issues');
      expect(logs).toHaveLength(1);
      expect(errors).toHaveLength(1);
      expect(errors[0]).not.toContain(secretToken);
      const parsed401 = JSON.parse(errors[0]) as {
        event: string;
        status: number;
        body: string;
      };
      expect(parsed401.event).toBe('feedback_github_issue_error');
      expect(parsed401.status).toBe(401);
      expect(parsed401.body).toContain('[REDACTED]');

      // 2. Invalid GITHUB_REPO values (including dot segments) are rejected before calling fetch
      let invalidRepoFetched = false;
      globalThis.fetch = origFetch;
      installMockTurnstileFetch(async () => {
        invalidRepoFetched = true;
        return new Response('{}', { status: 201 });
      });

      for (const badRepo of ['invalid/repo/extra', 'owner/..', '../repo', 'owner/.']) {
        const resBadRepo = await worker.fetch(
          new Request(PROD_FEEDBACK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
            body: JSON.stringify({
              category: 'request',
              message: `不正な GITHUB_REPO 形式 (${badRepo}) の拒否確認です`,
              targetPath: '/',
              'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
            }),
          }),
          createTurnstileEnv({
            ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
            FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
            GITHUB_TOKEN: secretToken,
            GITHUB_REPO: badRepo,
          })
        );
        expect(resBadRepo.status).toBe(201);
      }
      expect(invalidRepoFetched).toBe(false);
      expect(errors).toHaveLength(5);
      for (let i = 1; i <= 4; i += 1) {
        expect(JSON.parse(errors[i]).event).toBe('feedback_github_issue_error');
      }

      // 3. Network failure is caught and logged without throwing
      globalThis.fetch = origFetch;
      installMockTurnstileFetch(async () => {
        throw new Error(`network down for ${secretToken}`);
      });

      const resNetErr = await worker.fetch(
        new Request(PROD_FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: PROD_ORIGIN },
          body: JSON.stringify({
            category: 'request',
            message: 'ネットワーク例外時のフォールバック確認です',
            targetPath: '/',
            'cf-turnstile-response': TEST_TURNSTILE_TOKEN,
          }),
        }),
        createTurnstileEnv({
          ASSETS: { fetch: async () => new Response('unused', { status: 500 }) },
          FEEDBACK_RATE_LIMITER: createMockRateLimiter(10).binding,
          GITHUB_TOKEN: secretToken,
        })
      );
      expect(resNetErr.status).toBe(201);
      expect(errors).toHaveLength(6);
      expect(errors[5]).not.toContain(secretToken);
      expect(JSON.parse(errors[5]).event).toBe('feedback_github_issue_error');
      expect(JSON.parse(errors[5]).error).toContain('[REDACTED]');
    } finally {
      console.log = origLog;
      console.error = origError;
      globalThis.fetch = origFetch;
    }
  });
});
