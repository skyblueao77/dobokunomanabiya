import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import {
  MAX_FEEDBACK_BODY_BYTES,
  validateFeedbackPayload,
} from './src/utils/feedbackCore.js'
import {
  interpolatePortalFaqs,
  interpolatePortalHomeUi,
  projectPortalFaqs,
  projectPortalHomeUi,
  type RawPortalHomeCatalog,
} from './src/data/seoHomeUiProjection.ts'
import { SUBJECT_CATALOG } from './src/data/subjectCatalog.ts'
import { buildSeoCatalogCounts } from './src/utils/seoCountTokens.ts'

function resolveGitLastModifiedDate(): string {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs'], {
      cwd: path.dirname(fileURLToPath(import.meta.url)),
      encoding: 'utf8',
    }).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out
  } catch {
    // Fallback to current UTC date when git metadata is unavailable
  }
  return new Date().toISOString().slice(0, 10)
}

function readSeoCountsFromRegistry() {
  const regPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'src/data/unitRegistry.ts')
  const regText = fs.readFileSync(regPath, 'utf8')
  const listSection = regText.split('export const UNIT_LOADERS')[0] ?? regText
  const subjectIds = Array.from(listSection.matchAll(/subjectId:\s*'([a-z0-9-]+)'/g)).map((m) => m[1])
  const exerciseBlocks = Array.from(
    listSection.matchAll(
      /exerciseIds:\s*(?:seqIds\('[^']+',\s*(\d+)\)|chIds\('[^']*',\s*\[([^\]]*)\]\)|\[([^\]]*)\])/g
    )
  ).map((m) => {
    if (m[1]) return Number(m[1])
    if (m[2]) {
      return Array.from(m[2].matchAll(/\d+/g)).reduce((acc, n) => acc + Number(n[0]), 0)
    }
    return Array.from((m[3] ?? '').matchAll(/'[^']+'/g)).length
  })
  const units = subjectIds.map((subjectId, idx) => ({
    subjectId,
    exerciseCount: exerciseBlocks[idx] ?? 0,
  }))
  return buildSeoCatalogCounts(SUBJECT_CATALOG, units)
}

const APP_LAST_MODIFIED = resolveGitLastModifiedDate()
const SEO_COUNTS = readSeoCountsFromRegistry()

function feedbackApiMockPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      route: string,
      handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
    ) => void
  }) => {
    middlewares.use('/api/feedback', (req, res, next) => {
      if (req.url && req.url !== '/' && req.url !== '') {
        next()
        return
      }
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.setHeader('Allow', 'POST')
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }))
        return
      }

      const chunks: Buffer[] = []
      let total = 0
      let tooLarge = false
      req.on('data', (chunk: Buffer) => {
        total += chunk.byteLength
        if (total > MAX_FEEDBACK_BODY_BYTES) {
          tooLarge = true
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        if (tooLarge) {
          res.statusCode = 413
          res.end(JSON.stringify({ ok: false, error: '送信データが大きすぎます（上限 8 KB）。' }))
          return
        }
        let parsed: unknown
        try {
          parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ ok: false, field: 'form', error: 'JSON 形式が正しくありません。' }))
          return
        }
        const validation = validateFeedbackPayload(parsed)
        if (!validation.ok) {
          if (validation.spam) {
            res.statusCode = 202
            res.end(JSON.stringify({ ok: true, accepted: true }))
            return
          }
          res.statusCode = 400
          res.end(
            JSON.stringify({
              ok: false,
              field: validation.field,
              error: validation.error,
            })
          )
          return
        }
        const rawTurnstileToken =
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)['cf-turnstile-response']
            : undefined
        if (
          typeof rawTurnstileToken !== 'string' ||
          rawTurnstileToken.length === 0 ||
          rawTurnstileToken.length > 2048
        ) {
          res.statusCode = 403
          res.end(
            JSON.stringify({
              ok: false,
              field: 'turnstile',
              error: 'セキュリティ確認に失敗しました。もう一度お試しください。',
            })
          )
          return
        }
        res.statusCode = 201
        res.end(
          JSON.stringify({
            ok: true,
            reportId: randomUUID(),
            submittedAt: new Date().toISOString(),
          })
        )
      })
    })
  }

  return {
    name: 'feedback-api-local-handler',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
      // Serve extensionless clean URLs (/en, /en/unit/..., /reference) from dist/<path>/index.html
      server.middlewares.use((req, res, next) => {
        if ((req.method !== 'GET' && req.method !== 'HEAD') || !req.url) {
          next()
          return
        }
        const rawPath = req.url.split('?')[0]
        if (!rawPath || rawPath === '/' || rawPath.includes('.')) {
          next()
          return
        }
        const cleanRel = rawPath.replace(/^\/+|\/+$/g, '')
        const candidateHtml = path.join(server.config.root, server.config.build.outDir, cleanRel, 'index.html')
        if (fs.existsSync(candidateHtml)) {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(candidateHtml))
          return
        }
        next()
      })
    },
  }
}

function katexFontDisplaySwapPlugin(): Plugin {
  return {
    name: 'katex-font-display-swap',
    enforce: 'pre',
    transform(code, id) {
      if (/[\\/]katex[\\/].*\.css(?:\?.*)?$/i.test(id)) {
        return {
          code: code.replace(/font-display\s*:\s*block\b/g, 'font-display:swap'),
          map: null,
        }
      }
      return null
    },
  }
}

function pruneSeoHomeUiPlugin(): Plugin {
  const rootDir = path.dirname(fileURLToPath(import.meta.url))
  const jaPath = path.resolve(rootDir, 'src/data/seoHomeCatalog.json')
  const enPath = path.resolve(rootDir, 'src/data/seoHomeCatalog.en.json')

  return {
    name: 'prune-seo-home-ui',
    apply: 'build',
    transform(_code, id) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/')
      const isHomeUi = cleanId.endsWith('/src/data/seoHomeUiData.ts')
      const isPortalFaqs = cleanId.endsWith('/src/data/seoPortalFaqsData.ts')
      if (!isHomeUi && !isPortalFaqs) {
        return null
      }
      this.addWatchFile(jaPath)
      this.addWatchFile(enPath)
      const jaRaw = JSON.parse(fs.readFileSync(jaPath, 'utf8')) as RawPortalHomeCatalog
      const enRaw = JSON.parse(fs.readFileSync(enPath, 'utf8')) as RawPortalHomeCatalog
      if (isPortalFaqs) {
        const jaFaqs = interpolatePortalFaqs(projectPortalFaqs(jaRaw), SEO_COUNTS)
        const enFaqs = interpolatePortalFaqs(projectPortalFaqs(enRaw), SEO_COUNTS)
        return {
          code: [
            `const PORTAL_FAQS_JA = ${JSON.stringify(jaFaqs)};`,
            `const PORTAL_FAQS_EN = ${JSON.stringify(enFaqs)};`,
            'export function getPortalFaqs(locale) {',
            "  return locale === 'en' ? PORTAL_FAQS_EN : PORTAL_FAQS_JA;",
            '}',
            '',
          ].join('\n'),
          map: null,
        }
      }
      const jaUi = interpolatePortalHomeUi(projectPortalHomeUi(jaRaw), SEO_COUNTS)
      const enUi = interpolatePortalHomeUi(projectPortalHomeUi(enRaw), SEO_COUNTS)
      return {
        code: [
          `const PORTAL_HOME_UI_JA = ${JSON.stringify(jaUi)};`,
          `const PORTAL_HOME_UI_EN = ${JSON.stringify(enUi)};`,
          'export function getPortalHomeUiCatalog(locale) {',
          "  return locale === 'en' ? PORTAL_HOME_UI_EN : PORTAL_HOME_UI_JA;",
          '}',
          '',
        ].join('\n'),
        map: null,
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  build: {
    // Support Android 7+ (Chrome/WebView 64-119+), iOS/iPadOS 15.0+, Safari 15+, Firefox 67+, Edge 79+
    target: ['chrome64', 'edge79', 'firefox67', 'safari15', 'ios15'],
  },
  define: {
    __APP_LAST_MODIFIED__: JSON.stringify(APP_LAST_MODIFIED),
  },
  plugins: [
    pruneSeoHomeUiPlugin(),
    feedbackApiMockPlugin(),
    katexFontDisplaySwapPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: false,
      includeAssets: ['favicon.ico', 'favicon.png', 'favicon.svg', 'icon-192.png'],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        dontCacheBustURLsMatching: /(?:^|\/)assets\/.+-[A-Za-z0-9_-]{6,}\.(?:js|css|woff2)$/,
        // Precache core shell, shared rolldown runtime, and settings recovery chunk; other lazy chunks cache on demand
        globPatterns: ['assets/index-*.js', 'assets/rolldown-runtime-*.js', 'assets/PortalSettingsPanel-*.js', 'registerSW.js', 'manifest.webmanifest'],
        globIgnores: ['assets/index-*.css', 'og-image.png', 'og-image-en.png'],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-pages-cache',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [200],
              },
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) => {
                    if (!response || response.status !== 200) return null
                    const contentType = response.headers.get('Content-Type') || ''
                    if (!contentType.toLowerCase().includes('text/html')) {
                      return response
                    }
                    try {
                      const originalHtml = await response.clone().text()
                      let html = originalHtml
                      const beaconHost = 'static.cloudflareinsights.com/beacon.min.js'
                      const startMarker = '<!-- Cloudflare Web Analytics -->'
                      const endMarker = '<!-- End Cloudflare Web Analytics -->'

                      while (true) {
                        const markerStart = html.indexOf(startMarker)
                        if (markerStart === -1) break
                        const markerEnd = html.indexOf(endMarker, markerStart + startMarker.length)
                        if (markerEnd === -1) break
                        const segment = html.slice(markerStart, markerEnd + endMarker.length)
                        if (!segment.toLowerCase().includes(beaconHost)) break
                        html = html.slice(0, markerStart) + html.slice(markerEnd + endMarker.length)
                      }

                      while (true) {
                        const lower = html.toLowerCase()
                        let removed = false
                        let cursor = 0
                        while (cursor < lower.length) {
                          const start = lower.indexOf('<script', cursor)
                          if (start === -1) break
                          const nextCh = lower[start + 7]
                          if (nextCh !== undefined && nextCh !== '>' && !/\s/.test(nextCh)) {
                            cursor = start + 7
                            continue
                          }
                          const openEnd = html.indexOf('>', start + 7)
                          if (openEnd === -1) break
                          let closeStart = lower.indexOf('</script', openEnd + 1)
                          while (closeStart !== -1) {
                            const closeCh = lower[closeStart + 8]
                            if (closeCh === '>' || (closeCh !== undefined && /\s/.test(closeCh))) {
                              break
                            }
                            closeStart = lower.indexOf('</script', closeStart + 8)
                          }
                          if (closeStart === -1) break
                          const closeEnd = html.indexOf('>', closeStart + 8)
                          if (closeEnd === -1) break
                          const openTag = lower.slice(start, openEnd + 1)
                          if (openTag.includes(beaconHost)) {
                            html = html.slice(0, start) + html.slice(closeEnd + 1)
                            removed = true
                            break
                          }
                          cursor = closeEnd + 1
                        }
                        if (!removed) break
                      }

                      if (html.toLowerCase().includes(beaconHost)) {
                        return null
                      }

                      const headers = new Headers(response.headers)
                      const csp = headers.get('Content-Security-Policy')
                      const blockedTokens = new Set([
                        'https://static.cloudflareinsights.com',
                        'https://static.cloudflareinsights.com/beacon.min.js',
                        'https://cloudflareinsights.com',
                      ])
                      const updatedCsp = csp
                        ? csp
                            .split(';')
                            .map((directive) => {
                              const trimmed = directive.trim()
                              if (!trimmed) return ''
                              return trimmed
                                .split(/\s+/)
                                .filter((tok) => !blockedTokens.has(tok.toLowerCase()))
                                .join(' ')
                            })
                            .filter(Boolean)
                            .join('; ')
                        : null

                      if (html === originalHtml && updatedCsp === csp) {
                        return response
                      }
                      headers.delete('Content-Length')
                      headers.delete('Content-Encoding')
                      if (updatedCsp !== null) {
                        headers.set('Content-Security-Policy', updatedCsp)
                      }
                      return new Response(html, {
                        status: response.status,
                        statusText: response.statusText,
                        headers,
                      })
                    } catch {
                      return null
                    }
                  },
                  cachedResponseWillBeUsed: async ({ cachedResponse }) => {
                    if (!cachedResponse) return null;
                    const cacheApi = (
                      globalThis as unknown as {
                        caches?: {
                          match(
                            request: string,
                            options?: { ignoreSearch?: boolean }
                          ): Promise<Response | undefined>;
                        };
                      }
                    ).caches;
                    if (!cacheApi) return cachedResponse;
                    const hasBootableAssets = async (res: Response): Promise<boolean> => {
                      try {
                        const html = await res.clone().text();
                        const match = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/);
                        if (!match) return true;
                        const assetCached = await cacheApi.match(match[1], { ignoreSearch: true });
                        if (!assetCached) return false;
                        const runtimeMatch = html.match(
                          /href=["'](\/assets\/rolldown-runtime-[^"']+\.js)["']/
                        );
                        if (runtimeMatch) {
                          const runtimeCached = await cacheApi.match(runtimeMatch[1], {
                            ignoreSearch: true,
                          });
                          if (!runtimeCached) return false;
                        }
                        return true;
                      } catch {
                        return true;
                      }
                    };
                    return (await hasBootableAssets(cachedResponse)) ? cachedResponse : null;
                  },
                  handlerDidError: async ({ request }) => {
                    const cacheApi = (
                      globalThis as unknown as {
                        caches?: {
                          match(
                            request: string,
                            options?: { ignoreSearch?: boolean }
                          ): Promise<Response | undefined>;
                          open(name: string): Promise<{
                            match(
                              request: string,
                              options?: { ignoreSearch?: boolean }
                            ): Promise<Response | undefined>;
                            keys(): Promise<readonly Request[]>;
                          }>;
                        };
                      }
                    ).caches;
                    if (!cacheApi) return Response.error();
                    const hasBootableAssets = async (res: Response | undefined): Promise<boolean> => {
                      if (!res) return false;
                      try {
                        const html = await res.clone().text();
                        const match = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/);
                        if (!match) return true;
                        const assetCached = await cacheApi.match(match[1], { ignoreSearch: true });
                        if (!assetCached) return false;
                        const runtimeMatch = html.match(
                          /href=["'](\/assets\/rolldown-runtime-[^"']+\.js)["']/
                        );
                        if (runtimeMatch) {
                          const runtimeCached = await cacheApi.match(runtimeMatch[1], {
                            ignoreSearch: true,
                          });
                          if (!runtimeCached) return false;
                        }
                        return true;
                      } catch {
                        return true;
                      }
                    };
                    let isEnPath = false;
                    try {
                      const pathname = new URL(request.url).pathname;
                      isEnPath = pathname === '/en' || pathname.startsWith('/en/');
                    } catch {
                      isEnPath = false;
                    }
                    const enCached = isEnPath
                      ? await cacheApi.match('/en', { ignoreSearch: true })
                      : undefined;
                    if (enCached && (await hasBootableAssets(enCached))) {
                      return enCached;
                    }
                    const rootCached = await cacheApi.match('/', { ignoreSearch: true });
                    if (rootCached && (await hasBootableAssets(rootCached))) {
                      return rootCached;
                    }
                    const pageCache = await cacheApi.open('html-pages-cache');
                    const keys = await pageCache.keys();
                    let firstAnyCached: Response | undefined;
                    for (const key of keys) {
                      const candidate = await pageCache.match(key.url, { ignoreSearch: true });
                      if (!candidate) continue;
                      if (!firstAnyCached) firstAnyCached = candidate;
                      if (await hasBootableAssets(candidate)) {
                        return candidate;
                      }
                    }
                    return enCached ?? rootCached ?? firstAnyCached ?? Response.error();
                  },
                },
              ],
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /\/assets\/.*\.(?:js|css|woff2)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'hashed-assets-cache',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /\.(?:woff|ttf)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'legacy-fonts-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
        ],
      },
    }),
  ],
})
