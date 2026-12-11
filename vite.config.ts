import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import {
  MAX_FEEDBACK_BODY_BYTES,
  validateFeedbackPayload,
} from './src/utils/feedbackCore.js'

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [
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
        // Precache only lightweight core shell assets; includeAssets handles icons & lazy chunks cache on demand
        globPatterns: ['assets/index-*.js', 'registerSW.js', 'manifest.webmanifest'],
        globIgnores: ['assets/index-*.css', 'og-image.png'],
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
                      const html = await response.clone().text()
                      const stripped = html
                        .replace(
                          /<!--\s*Cloudflare Web Analytics\s*-->[\s\S]*?<!--\s*End Cloudflare Web Analytics\s*-->\s*/gi,
                          ''
                        )
                        .replace(
                          /<script\b[^>]*\bsrc=["']https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js["'][^>]*>\s*<\/script>\s*/gi,
                          ''
                        )
                      const headers = new Headers(response.headers)
                      const csp = headers.get('Content-Security-Policy')
                      const updatedCsp = csp
                        ? csp
                            .replace(
                              /\s+https:\/\/static\.cloudflareinsights\.com(?:\/beacon\.min\.js)?/gi,
                              ''
                            )
                            .replace(/\s+https:\/\/cloudflareinsights\.com\b/gi, '')
                        : null
                      if (stripped === html && updatedCsp === csp) {
                        return response
                      }
                      headers.delete('Content-Length')
                      headers.delete('Content-Encoding')
                      if (updatedCsp !== null) {
                        headers.set('Content-Security-Policy', updatedCsp)
                      }
                      return new Response(stripped, {
                        status: response.status,
                        statusText: response.statusText,
                        headers,
                      })
                    } catch {
                      return null
                    }
                  },
                  handlerDidError: async ({ request }) => {
                    const cacheApi = (
                      globalThis as unknown as {
                        caches?: {
                          match(request: string): Promise<Response | undefined>;
                          open(name: string): Promise<{
                            match(request: string): Promise<Response | undefined>;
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
                        const assetCached = await cacheApi.match(match[1]);
                        return Boolean(assetCached);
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
                    const enCached = isEnPath ? await cacheApi.match('/en') : undefined;
                    if (enCached && (await hasBootableAssets(enCached))) {
                      return enCached;
                    }
                    const rootCached = await cacheApi.match('/');
                    if (rootCached && (await hasBootableAssets(rootCached))) {
                      return rootCached;
                    }
                    const pageCache = await cacheApi.open('html-pages-cache');
                    const keys = await pageCache.keys();
                    let firstAnyCached: Response | undefined;
                    for (const key of keys) {
                      const candidate = await pageCache.match(key.url);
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
            urlPattern: /\/assets\/.*\.(?:js|css|woff2)$/i,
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
            urlPattern: /\.(?:woff|ttf)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'legacy-fonts-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
})
