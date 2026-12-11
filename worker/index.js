import {
  MAX_FEEDBACK_BODY_BYTES,
  validateFeedbackPayload,
} from '../src/utils/feedbackCore.js';

const GSC_VERIFICATION_PATH = '/googlee9c930fab0503349.html';
const GSC_VERIFICATION_BODY = 'google-site-verification: googlee9c930fab0503349.html';

export function generateNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildStrictCsp(nonce) {
  return [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'report-sample'`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data:",
    "connect-src 'self' https://cloudflareinsights.com",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "require-trusted-types-for 'script'",
    'trusted-types app-jsonld app-sw',
  ].join('; ');
}

export function normalizeTrailingSlashUrl(url) {
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    const normalized = new URL(url.toString());
    normalized.pathname = url.pathname.replace(/\/+$/, '') || '/';
    return normalized;
  }
  return null;
}

const TRUSTED_SCRIPT_IDS = new Set(['theme-init', 'vite-plugin-pwa:register-sw']);
const CLOUDFLARE_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

export function isTrustedBuildScript(element) {
  const type = element.getAttribute('type');
  if (type === 'application/ld+json') return false;
  const id = element.getAttribute('id');
  if (id && TRUSTED_SCRIPT_IDS.has(id)) return true;
  const src = element.getAttribute('src');
  if (type === 'module' && typeof src === 'string') {
    if (src.startsWith('/assets/') || src === CLOUDFLARE_BEACON_SRC) {
      return true;
    }
  }
  return false;
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

/**
 * ストリームを上限バイト数まで安全に読み取り、巨大ペイロードによるメモリ枯渇を防ぐ。
 */
async function readBoundedText(request, maxBytes) {
  const declaredLen = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    return { tooLarge: true, text: '' };
  }

  if (!request.body) {
    return { tooLarge: false, text: '' };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => {});
      return { tooLarge: true, text: '' };
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { tooLarge: false, text: new TextDecoder().decode(merged) };
}

const PRODUCTION_FEEDBACK_ORIGIN = 'https://dobokunomanabiya.skyblueao77.workers.dev';
const FEEDBACK_RATE_LIMIT_WINDOW_MS = 60_000;
const FEEDBACK_RATE_LIMIT_MAX_PER_IP = 5;
const FEEDBACK_D1_BURST_LIMIT_PER_MIN = 30;
const MAX_RATE_LIMIT_BUCKETS = 1000;

/** @type {Map<string, number[]>} */
const feedbackRateBuckets = new Map();

export function resetFeedbackRateLimitForTests() {
  feedbackRateBuckets.clear();
}

export function isAllowedFeedbackOrigin(origin) {
  if (typeof origin !== 'string' || !origin) return false;
  if (origin === PRODUCTION_FEEDBACK_ORIGIN) return true;
  try {
    const parsed = new URL(origin);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function verifyFeedbackRequestOrigin(request) {
  const origin = request.headers.get('Origin');
  if (origin !== null) {
    return isAllowedFeedbackOrigin(origin);
  }

  const referer = request.headers.get('Referer');
  if (referer !== null) {
    try {
      return isAllowedFeedbackOrigin(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite === 'cross-site') {
    return false;
  }

  return true;
}

async function hashClientIp(request) {
  const rawIp =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'anonymous';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawIp));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function pruneExpiredRateBuckets(now) {
  if (feedbackRateBuckets.size < MAX_RATE_LIMIT_BUCKETS) return;
  const cutoff = now - FEEDBACK_RATE_LIMIT_WINDOW_MS;
  for (const [key, timestamps] of feedbackRateBuckets.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      feedbackRateBuckets.delete(key);
    } else {
      feedbackRateBuckets.set(key, active);
    }
  }
}

async function checkFeedbackRateLimit(request, env, now = Date.now()) {
  const ipHash = await hashClientIp(request);
  const cutoff = now - FEEDBACK_RATE_LIMIT_WINDOW_MS;
  const existing = feedbackRateBuckets.get(ipHash) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);

  if (recent.length >= FEEDBACK_RATE_LIMIT_MAX_PER_IP) {
    feedbackRateBuckets.set(ipHash, recent);
    return { allowed: false };
  }

  if (env && env.FEEDBACK_DB && typeof env.FEEDBACK_DB.prepare === 'function') {
    try {
      const windowStartIso = new Date(cutoff).toISOString();
      const stmt = env.FEEDBACK_DB.prepare(
        'SELECT COUNT(*) AS cnt FROM feedback_reports WHERE submitted_at >= ?'
      ).bind(windowStartIso);
      if (stmt && typeof stmt.first === 'function') {
        const row = await stmt.first();
        const cnt = Number(row?.cnt ?? 0);
        if (Number.isFinite(cnt) && cnt >= FEEDBACK_D1_BURST_LIMIT_PER_MIN) {
          return { allowed: false };
        }
      }
    } catch {
      // D1 参照失敗時はユーザー送信を止めない（フェイルオープン）
    }
  }

  pruneExpiredRateBuckets(now);
  const current = (feedbackRateBuckets.get(ipHash) ?? []).filter((ts) => ts > cutoff);
  if (current.length >= FEEDBACK_RATE_LIMIT_MAX_PER_IP) {
    feedbackRateBuckets.set(ipHash, current);
    return { allowed: false };
  }
  current.push(now);
  feedbackRateBuckets.set(ipHash, current);
  return { allowed: true };
}

async function handleFeedbackSubmission(request, env, ctx) {
  if (request.method !== 'POST') {
    return jsonResponse(
      { ok: false, error: 'Method Not Allowed' },
      405,
      { Allow: 'POST' }
    );
  }

  if (!verifyFeedbackRequestOrigin(request)) {
    return jsonResponse(
      { ok: false, error: '許可されていないオリジンからのリクエストです。' },
      403
    );
  }

  const rate = await checkFeedbackRateLimit(request, env);
  if (!rate.allowed) {
    return jsonResponse(
      {
        ok: false,
        error: '送信回数が上限に達しました。しばらく時間をおいてから再度お試しください。',
      },
      429,
      { 'Retry-After': '60' }
    );
  }

  const { tooLarge, text } = await readBoundedText(request, MAX_FEEDBACK_BODY_BYTES);
  if (tooLarge) {
    return jsonResponse(
      { ok: false, error: '送信データが大きすぎます（上限 8 KB）。' },
      413
    );
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(text);
  } catch {
    return jsonResponse(
      { ok: false, field: 'form', error: 'JSON 形式が正しくありません。' },
      400
    );
  }

  const validation = validateFeedbackPayload(parsedBody);
  if (!validation.ok) {
    if (validation.spam) {
      return jsonResponse({ ok: true, accepted: true }, 202);
    }
    return jsonResponse(
      { ok: false, field: validation.field, error: validation.error },
      400
    );
  }

  const reportId = crypto.randomUUID();
  const submittedAt = new Date().toISOString();
  const record = {
    event: 'feedback_report',
    reportId,
    submittedAt,
    category: validation.data.category,
    targetPath: validation.data.targetPath,
    unitId: validation.data.unitId,
    locationHint: validation.data.locationHint,
    message: validation.data.message,
  };

  // Cloudflare Workers Observability 構造化ログへ永続出力（バインディング不要の標準保存）
  console.log(JSON.stringify(record));

  const backgroundTasks = [];

  if (env && env.FEEDBACK_DB && typeof env.FEEDBACK_DB.prepare === 'function') {
    const dbTask = env.FEEDBACK_DB.prepare(
      'INSERT INTO feedback_reports (id, submitted_at, category, target_path, unit_id, location_hint, message) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        reportId,
        submittedAt,
        record.category,
        record.targetPath,
        record.unitId,
        record.locationHint,
        record.message
      )
      .run()
      .catch((err) => {
        console.error(
          JSON.stringify({
            event: 'feedback_db_error',
            reportId,
            error: err instanceof Error ? err.message : String(err),
          })
        );
      });
    backgroundTasks.push(dbTask);
  }

  if (env && typeof env.FEEDBACK_WEBHOOK_URL === 'string' && env.FEEDBACK_WEBHOOK_URL) {
    const webhookTask = fetch(env.FEEDBACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    }).catch((err) => {
      console.error(
        JSON.stringify({
          event: 'feedback_webhook_error',
          reportId,
          error: err instanceof Error ? err.message : String(err),
        })
      );
    });
    backgroundTasks.push(webhookTask);
  }

  if (backgroundTasks.length > 0) {
    const combined = Promise.allSettled(backgroundTasks);
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(combined);
    } else {
      await combined;
    }
  }

  return jsonResponse({ ok: true, reportId, submittedAt }, 201);
}

function stripConditionalRequestHeaders(request) {
  if (!request.headers.has('If-None-Match') && !request.headers.has('If-Modified-Since')) {
    return request;
  }
  const headers = new Headers(request.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');
  return new Request(request.url, {
    method: request.method,
    headers,
    redirect: request.redirect,
  });
}

function rewriteHtmlWithNonce(response, statusOverride) {
  const nonce = generateNonce();
  const headers = new Headers(response.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Content-Security-Policy', buildStrictCsp(nonce));
  // Preserve BFCache (avoid no-store) while removing validators so browsers never
  // receive a 304 Not Modified that pairs a fresh CSP header nonce with a stale HTML body.
  headers.set('Cache-Control', 'private, no-cache, must-revalidate');
  headers.delete('ETag');
  headers.delete('Last-Modified');

  const rewritten = new HTMLRewriter()
    .on('script', {
      element(element) {
        if (isTrustedBuildScript(element)) {
          element.setAttribute('nonce', nonce);
        }
      },
    })
    .transform(response);

  return new Response(rewritten.body, {
    status: statusOverride ?? response.status,
    statusText: statusOverride === 404 ? 'Not Found' : response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/feedback') {
      return handleFeedbackSubmission(request, env, ctx);
    }
    if (url.pathname === GSC_VERIFICATION_PATH) {
      return new Response(GSC_VERIFICATION_BODY, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    if (url.pathname.startsWith('/.well-known/')) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const redirectUrl = normalizeTrailingSlashUrl(url);
    if (redirectUrl) {
      return new Response(null, {
        status: 308,
        headers: {
          Location: redirectUrl.pathname + redirectUrl.search,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // Markdown guides allow conditional caching; HTML documents must bypass 304 so
    // per-request CSP nonces in HTTP headers and <script> attributes always match.
    const isMarkdownAsset = url.pathname.endsWith('.md');
    const assetRequest = isMarkdownAsset ? request : stripConditionalRequestHeaders(request);
    let assetRes = await env.ASSETS.fetch(assetRequest);

    if (assetRes.status === 404) {
      const notFoundPath =
        url.pathname === '/en' || url.pathname.startsWith('/en/') ? '/en/404.html' : '/404.html';
      const notFoundReq = stripConditionalRequestHeaders(
        new Request(new URL(notFoundPath, url.origin), {
          method: request.method === 'HEAD' ? 'HEAD' : 'GET',
          headers: request.headers,
        })
      );
      const notFoundRes = await env.ASSETS.fetch(notFoundReq);
      if (notFoundRes.ok) {
        return rewriteHtmlWithNonce(notFoundRes, 404);
      }
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const contentType = assetRes.headers.get('Content-Type') || '';
    if (!contentType.toLowerCase().includes('text/html')) {
      return assetRes;
    }

    // Defensive guard in case an upstream asset store still returns 304 for HTML
    if (assetRes.status === 304) {
      assetRes = await env.ASSETS.fetch(
        new Request(request.url, { method: request.method === 'HEAD' ? 'HEAD' : 'GET' })
      );
    }

    return rewriteHtmlWithNonce(assetRes);
  },
};
