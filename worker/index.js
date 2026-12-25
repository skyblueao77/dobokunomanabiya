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
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'report-sample' 'self'`,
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

export const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const RESTRICTIVE_CSP =
  "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

function buildWorkerHeaders(extraHeaders = {}, csp = RESTRICTIVE_CSP) {
  return {
    ...BASE_SECURITY_HEADERS,
    'Content-Security-Policy': csp,
    ...extraHeaders,
  };
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: buildWorkerHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    }),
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
const DEFAULT_GITHUB_REPO = 'skyblueao77/dobokunomanabiya';
const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const GITHUB_API_VERSION = '2022-11-28';
const GITHUB_USER_AGENT = 'dobokunomanabiya-feedback-worker';
const GITHUB_ISSUE_TITLE_MAX_LENGTH = 256;
const GITHUB_ERROR_BODY_MAX_LENGTH = 500;

/**
 * @typedef {object} Env
 * @property {{ fetch: typeof fetch }} [ASSETS]
 * @property {{ limit: (opts: { key: string }) => Promise<{ success?: boolean }> }} [FEEDBACK_RATE_LIMITER]
 * @property {string} [IP_HASH_SALT]
 * @property {string} [GITHUB_TOKEN]
 * @property {string} [GITHUB_REPO]
 */

function resolveGitHubRepo(env) {
  const raw = env && typeof env.GITHUB_REPO === 'string' ? env.GITHUB_REPO.trim() : '';
  if (!raw) return DEFAULT_GITHUB_REPO;
  return GITHUB_REPO_RE.test(raw) ? raw : null;
}

function getMaxBacktickRun(text) {
  const matches = text.match(/`+/g);
  if (!matches) return 0;
  let max = 0;
  for (const run of matches) {
    if (run.length > max) max = run.length;
  }
  return max;
}

function formatInlineCode(value) {
  const singleLine = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  const content = singleLine || '（未入力）';
  const fence = '`'.repeat(Math.max(1, getMaxBacktickRun(content) + 1));
  const padded = content.startsWith('`') || content.endsWith('`') ? ` ${content} ` : content;
  return `${fence}${padded}${fence}`;
}

function formatFencedCodeBlock(value) {
  const text = String(value ?? '');
  const fence = '`'.repeat(Math.max(3, getMaxBacktickRun(text) + 1));
  return `${fence}text\n${text}\n${fence}`;
}

function buildFeedbackIssueTitle(record) {
  const shortReportId = String(record.reportId ?? '').slice(0, 8);
  const cleanPath = String(record.targetPath ?? '/').replace(/[\r\n]+/g, ' ').trim() || '/';
  const prefix = `[feedback][${record.category}] `;
  const suffix = ` (${shortReportId})`;
  const maxPathChars = Math.max(0, GITHUB_ISSUE_TITLE_MAX_LENGTH - prefix.length - suffix.length);
  const pathChars = Array.from(cleanPath);
  const truncatedPath =
    pathChars.length > maxPathChars
      ? maxPathChars > 1
        ? `${pathChars.slice(0, maxPathChars - 1).join('')}…`
        : pathChars.slice(0, maxPathChars).join('')
      : cleanPath;
  const title = `${prefix}${truncatedPath}${suffix}`;
  const titleChars = Array.from(title);
  return titleChars.length > GITHUB_ISSUE_TITLE_MAX_LENGTH
    ? titleChars.slice(0, GITHUB_ISSUE_TITLE_MAX_LENGTH).join('')
    : title;
}

function buildFeedbackIssueBody(record) {
  return [
    'この Issue はサイト内「誤り報告」フォームから自動起票されました。',
    '',
    `- **reportId**: ${formatInlineCode(record.reportId)}`,
    `- **submittedAt**: ${formatInlineCode(record.submittedAt)}`,
    `- **category**: ${formatInlineCode(record.category)}`,
    `- **targetPath**: ${formatInlineCode(record.targetPath)}`,
    `- **locationHint**: ${formatInlineCode(record.locationHint)}`,
    '',
    '### 内容',
    '',
    formatFencedCodeBlock(record.message),
  ].join('\n');
}

function redactToken(text, token) {
  if (!text) return '';
  const sanitized = token ? text.replaceAll(token, '[REDACTED]') : text;
  return sanitized.slice(0, GITHUB_ERROR_BODY_MAX_LENGTH);
}

async function createGitHubFeedbackIssue(record, env) {
  const token = env && typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  if (!token) return;

  const repo = resolveGitHubRepo(env);
  if (!repo) {
    console.error(
      JSON.stringify({
        event: 'feedback_github_issue_error',
        reportId: record.reportId,
        error: 'Invalid GITHUB_REPO format',
      })
    );
    return;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': GITHUB_API_VERSION,
        'User-Agent': GITHUB_USER_AGENT,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: buildFeedbackIssueTitle(record),
        body: buildFeedbackIssueBody(record),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      console.error(
        JSON.stringify({
          event: 'feedback_github_issue_error',
          reportId: record.reportId,
          status: res.status,
          body: redactToken(errorText, token),
        })
      );
      return;
    }

    await res.body?.cancel?.().catch(() => {});
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    console.error(
      JSON.stringify({
        event: 'feedback_github_issue_error',
        reportId: record.reportId,
        error: redactToken(rawMessage, token),
      })
    );
  }
}

function isLoopbackOriginUrl(parsedUrl) {
  return (
    (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') &&
    (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1')
  );
}

export function isAllowedFeedbackOrigin(origin, requestUrl = PRODUCTION_FEEDBACK_ORIGIN) {
  if (typeof origin !== 'string' || !origin) return false;
  if (origin === PRODUCTION_FEEDBACK_ORIGIN) return true;
  try {
    const reqUrl = requestUrl instanceof URL ? requestUrl : new URL(String(requestUrl));
    if (!isLoopbackOriginUrl(reqUrl)) {
      return false;
    }
    const parsedOrigin = new URL(origin);
    return isLoopbackOriginUrl(parsedOrigin);
  } catch {
    return false;
  }
}

function verifyFeedbackRequestOrigin(request) {
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('Origin');
  if (origin !== null) {
    return isAllowedFeedbackOrigin(origin, request.url);
  }

  const referer = request.headers.get('Referer');
  if (referer !== null) {
    try {
      return isAllowedFeedbackOrigin(new URL(referer).origin, request.url);
    } catch {
      return false;
    }
  }

  return false;
}

function isJsonContentType(request) {
  const raw = request.headers.get('Content-Type');
  if (!raw) return false;
  const mediaType = raw.split(';', 1)[0].trim().toLowerCase();
  return mediaType === 'application/json';
}

export async function hashClientIp(request, env) {
  const rawIp =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'anonymous';
  const salt =
    env && typeof env.IP_HASH_SALT === 'string' && env.IP_HASH_SALT.length > 0
      ? env.IP_HASH_SALT
      : '';
  const saltedInput = salt ? `${salt}:${rawIp}` : rawIp;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(saltedInput));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < 8; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function checkIpRateLimit(request, env) {
  if (env && env.FEEDBACK_RATE_LIMITER && typeof env.FEEDBACK_RATE_LIMITER.limit === 'function') {
    try {
      const ipHash = await hashClientIp(request, env);
      const result = await env.FEEDBACK_RATE_LIMITER.limit({ key: `feedback:${ipHash}` });
      if (!result?.success) {
        return { allowed: false };
      }
    } catch {
      // Rate Limiting Binding 参照失敗時はユーザー送信を止めない（フェイルオープン）
    }
  }
  return { allowed: true };
}

/**
 * @param {Request} request
 * @param {Env} env
 * @param {{ waitUntil?: (promise: Promise<unknown>) => void }} [ctx]
 */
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

  if (!isJsonContentType(request)) {
    return jsonResponse(
      { ok: false, error: 'Content-Type は application/json を指定してください。' },
      415
    );
  }

  // エッジ側 IP レート制限を先に評価し、巨大ボディ読み取りや DoS を抑止
  const ipRate = await checkIpRateLimit(request, env);
  if (!ipRate.allowed) {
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

  // ハニーポット・バリデーションをログ出力・Issue 起票より先に評価し、スパムで不要な処理を走らせない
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

  if (env && typeof env.GITHUB_TOKEN === 'string' && env.GITHUB_TOKEN.trim().length > 0) {
    const issueTask = createGitHubFeedbackIssue(record, env);
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(issueTask);
    } else {
      await issueTask;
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

function parseAcceptQuality(acceptHeader, targetType) {
  if (!acceptHeader) return 0;
  let best = 0;
  for (const rawPart of acceptHeader.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const [rawType, ...params] = part.split(';');
    const type = rawType.trim().toLowerCase();
    if (type !== targetType) continue;
    let q = 1;
    for (const p of params) {
      const m = p.trim().match(/^q\s*=\s*([0-9.]+)$/i);
      if (m) {
        const parsed = Number(m[1]);
        if (Number.isFinite(parsed)) q = Math.max(0, Math.min(1, parsed));
      }
    }
    if (q > best) best = q;
  }
  return best;
}

export function prefersMarkdownResponse(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const accept = request.headers.get('Accept');
  if (!accept || !accept.toLowerCase().includes('text/markdown')) return false;
  const mdQ = parseAcceptQuality(accept, 'text/markdown');
  if (mdQ <= 0) return false;
  const htmlQ = parseAcceptQuality(accept, 'text/html');
  return mdQ >= htmlQ;
}

export function resolveMarkdownAlternatePath(pathname) {
  if (pathname === '/') return '/llms-full.txt';
  if (pathname === '/en') return '/en/llms-full.txt';
  if (/^\/unit\/[a-z0-9-]+$/.test(pathname)) return `${pathname}.md`;
  if (/^\/en\/unit\/[a-z0-9-]+$/.test(pathname)) return `${pathname}.md`;
  return null;
}

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|woff2|woff|ttf|png|jpg|jpeg|webp|svg|ico|json|webmanifest|xml|txt|md)$/i;

export function isStaticAssetNotFoundPath(pathname) {
  return pathname.startsWith('/assets/') || STATIC_ASSET_EXT_RE.test(pathname);
}

function appendVaryAccept(headers) {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', 'Accept');
    return;
  }
  const tokens = existing.split(',').map((t) => t.trim().toLowerCase());
  if (!tokens.includes('accept')) {
    headers.set('Vary', `${existing}, Accept`);
  }
}

function rewriteHtmlWithNonce(response, statusOverride, varyAccept = false) {
  const nonce = generateNonce();
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(BASE_SECURITY_HEADERS)) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Content-Security-Policy', buildStrictCsp(nonce));
  // Preserve BFCache (avoid no-store) while removing validators so browsers never
  // receive a 304 Not Modified that pairs a fresh CSP header nonce with a stale HTML body.
  headers.set('Cache-Control', 'private, no-cache, must-revalidate');
  headers.delete('ETag');
  headers.delete('Last-Modified');
  if (varyAccept) {
    appendVaryAccept(headers);
  }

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
        headers: buildWorkerHeaders({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        }),
      });
    }
    if (url.pathname.startsWith('/.well-known/')) {
      return new Response('Not Found', {
        status: 404,
        headers: buildWorkerHeaders({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        }),
      });
    }

    const redirectUrl = normalizeTrailingSlashUrl(url);
    if (redirectUrl) {
      const redirectStatus = request.method === 'GET' || request.method === 'HEAD' ? 301 : 308;
      return new Response(null, {
        status: redirectStatus,
        headers: buildWorkerHeaders({
          Location: redirectUrl.pathname + redirectUrl.search,
          'Cache-Control': 'public, max-age=3600',
        }),
      });
    }

    const mdAlternatePath = resolveMarkdownAlternatePath(url.pathname);
    if (mdAlternatePath && prefersMarkdownResponse(request)) {
      const mdReq = new Request(new URL(mdAlternatePath, url.origin), {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: request.headers,
      });
      const mdRes = await env.ASSETS.fetch(mdReq);
      if (mdRes.ok) {
        const canonicalHtmlUrl = `${url.origin}${url.pathname}`;
        const mdHeaders = new Headers(mdRes.headers);
        for (const [key, value] of Object.entries(BASE_SECURITY_HEADERS)) {
          if (!mdHeaders.has(key)) {
            mdHeaders.set(key, value);
          }
        }
        mdHeaders.set('Content-Type', 'text/markdown; charset=utf-8');
        mdHeaders.set('Link', `<${canonicalHtmlUrl}>; rel="canonical"`);
        mdHeaders.set('Cache-Control', 'public, max-age=3600');
        appendVaryAccept(mdHeaders);
        return new Response(request.method === 'HEAD' ? null : mdRes.body, {
          status: mdRes.status,
          headers: mdHeaders,
        });
      }
      const notFoundPath =
        url.pathname === '/en' || url.pathname.startsWith('/en/') ? '/en/404.html' : '/404.html';
      const notFoundRes = await env.ASSETS.fetch(
        stripConditionalRequestHeaders(
          new Request(new URL(notFoundPath, url.origin), {
            method: request.method === 'HEAD' ? 'HEAD' : 'GET',
            headers: request.headers,
          })
        )
      );
      if (notFoundRes.ok) {
        return rewriteHtmlWithNonce(notFoundRes, 404, true);
      }
      return new Response('Not Found', {
        status: 404,
        headers: buildWorkerHeaders({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        }),
      });
    }

    // Markdown guides allow conditional caching; HTML documents must bypass 304 so
    // per-request CSP nonces in HTTP headers and <script> attributes always match.
    const isMarkdownAsset = url.pathname.endsWith('.md');
    const assetRequest = isMarkdownAsset ? request : stripConditionalRequestHeaders(request);
    let assetRes = await env.ASSETS.fetch(assetRequest);

    if (assetRes.status === 404) {
      if (isStaticAssetNotFoundPath(url.pathname)) {
        return new Response('Not Found', {
          status: 404,
          headers: buildWorkerHeaders({
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
          }),
        });
      }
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
        headers: buildWorkerHeaders({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        }),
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

    return rewriteHtmlWithNonce(assetRes, undefined, mdAlternatePath !== null);
  },
};
