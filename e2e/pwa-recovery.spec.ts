import { expect, test } from './fixtures';
import { waitForPageReady } from './auditHelpers';

test.describe('PWA Service Worker precache & stale-cache fallback', () => {
  test.use({ serviceWorkers: 'allow' });

  test('registers SW, precaches boot assets, and falls back from stale cached HTML to bootable shell offline', async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    await page.addInitScript(() => {
      window.addEventListener('securitypolicyviolation', (e) => {
        console.error(`[csp] ${e.effectiveDirective} blocked ${e.blockedURI}`);
      });
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        const locUrl = msg.location()?.url ?? '';
        if (
          text.includes('cloudflareinsights') ||
          locUrl.includes('cloudflareinsights') ||
          (text.includes('http://127.0.0.1:4173') &&
            text.includes('Access-Control-Allow-Origin') &&
            text.includes('Status code: 204'))
        ) {
          return;
        }
        errors.push(`[console] ${text} (${locUrl})`);
      }
    });
    page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

    await page.route('https://cloudflareinsights.com/**', async (route) => {
      await route.fulfill({
        status: 204,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: '',
      });
    });

    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // Wait for SW registration & clientsClaim activation
    await page.waitForFunction(
      async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await navigator.serviceWorker.ready;
        return Boolean(reg.active && navigator.serviceWorker.controller);
      },
      undefined,
      { timeout: 20_000 }
    );

    // Reload once under SW control so "/" is stored in html-pages-cache
    await page.reload({ waitUntil: 'load' });
    await waitForPageReady(page);

    const cacheInfo = await page.evaluate(async () => {
      const keys = await caches.keys();
      const allUrls: string[] = [];
      for (const k of keys) {
        const c = await caches.open(k);
        const reqs = await c.keys();
        for (const r of reqs) {
          allUrls.push(`${k}::${new URL(r.url).pathname}`);
        }
      }
      const pageCache = await caches.open('html-pages-cache');
      const cachedRoot = await pageCache.match('/');
      const cachedRootHtml = cachedRoot ? await cachedRoot.text() : '';
      const hasRuntimeLink = /\/assets\/rolldown-runtime-[^"']+\.js/.test(cachedRootHtml);
      return {
        keys,
        allUrls,
        hasRuntimeLink,
        rootHasBeacon: cachedRootHtml.toLowerCase().includes('cloudflareinsights.com/beacon.min.js'),
      };
    });

    expect(cacheInfo.allUrls.some((u) => u.includes('/assets/index-') && u.endsWith('.js'))).toBe(
      true
    );
    if (cacheInfo.hasRuntimeLink) {
      expect(
        cacheInfo.allUrls.some((u) => u.includes('/assets/rolldown-runtime-') && u.endsWith('.js'))
      ).toBe(true);
    }
    expect(cacheInfo.keys).toContain('html-pages-cache');
    expect(cacheInfo.allUrls).toContain('html-pages-cache::/');
    expect(cacheInfo.rootHasBeacon).toBe(false);

    // Inject stale HTML referencing a deleted entry chunk into html-pages-cache
    await page.evaluate(async () => {
      const cache = await caches.open('html-pages-cache');
      const staleHtml =
        '<!doctype html><html lang="ja"><head><meta charset="UTF-8"><title>Stale</title>' +
        '<script type="module" crossorigin src="/assets/index-STALE999.js"></script>' +
        '</head><body><div id="root"></div></body></html>';
      await cache.put(
        new URL('/unit/beam-sfd-bmd', window.location.origin).toString(),
        new Response(staleHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
      );
    });

    expect(errors, `Unexpected errors during SW registration:\n${errors.join('\n')}`).toEqual([]);

    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      await context.setOffline(true);
      await page.goto('/unit/beam-sfd-bmd', { waitUntil: 'load' });
      // cachedResponseWillBeUsed rejects the stale HTML, handlerDidError falls back to bootable "/"
      await expect(page.locator('script[src*="index-STALE999"]')).toHaveCount(0);
      await expect(page.locator('header')).toBeVisible({ timeout: 15_000 });
      const alertBox = page.getByRole('alert');
      await expect(alertBox).toContainText('オフラインのため学習モジュールを読み込めませんでした', {
        timeout: 15_000,
      });
      await alertBox.getByRole('button', { name: 'ポータルに戻る' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('h1#main-content')).toBeVisible({ timeout: 15_000 });
    } finally {
      await context.setOffline(false);
    }

    expect(pageErrors, `Unexpected pageerrors during SW fallback:\n${pageErrors.join('\n')}`).toEqual(
      []
    );
  });

  test('settings cache refresh preserves localStorage online and refuses clearing while offline', async ({
    page,
    context,
  }) => {
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);
    await page.waitForFunction(
      async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await navigator.serviceWorker.ready;
        return Boolean(reg.active && navigator.serviceWorker.controller);
      },
      undefined,
      { timeout: 20_000 }
    );

    await page.evaluate(async () => {
      localStorage.setItem('color-scheme', 'dark');
      localStorage.setItem(
        'dobokunomanabiya-progress-v2',
        JSON.stringify({
          completedUnits: ['mohr-circle'],
          completedExercisesByUnit: {},
          lastVisitedUnit: 'mohr-circle',
        })
      );
      const cache = await caches.open('test-stale-cache');
      await cache.put('/stale-entry', new Response('stale', { status: 200 }));
    });

    // Offline check: cache must remain intact and offline notice must appear
    try {
      await context.setOffline(true);
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      });
      await page.getByRole('button', { name: '表示設定を開く' }).click();
      await page.getByRole('button', { name: '最新バージョンを確認・キャッシュ更新' }).click();
      await expect(page.getByText('現在オフラインのため更新できません')).toBeVisible();
      const hasStaleOffline = await page.evaluate(async () => {
        const keys = await caches.keys();
        return keys.includes('test-stale-cache');
      });
      expect(hasStaleOffline).toBe(true);
    } finally {
      await context.setOffline(false);
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
      });
    }

    // Online check: clears Cache Storage and reloads while keeping localStorage intact
    const reloadPromise = page.waitForEvent('load');
    await page.getByRole('button', { name: '最新バージョンを確認・キャッシュ更新' }).click();
    await reloadPromise;
    await waitForPageReady(page);

    const stateAfter = await page.evaluate(async () => ({
      theme: localStorage.getItem('color-scheme'),
      progress: localStorage.getItem('dobokunomanabiya-progress-v2'),
      hasStaleCache: (await caches.keys()).includes('test-stale-cache'),
    }));
    expect(stateAfter.theme).toBe('dark');
    expect(stateAfter.progress).toContain('mohr-circle');
    expect(stateAfter.hasStaleCache).toBe(false);
  });
});

test.describe('Chunk load recovery & ErrorBoundary UX', () => {
  test.use({ serviceWorkers: 'block' });

  test('reloads once on 404 HTML MIME chunk error, stops in cooldown, and resets ErrorBoundary on Return to Portal', async ({
    page,
  }) => {
    const chunkPattern = '**/assets/BeamDiagramModule-*.js';
    await page.route(chunkPattern, (route) =>
      route.fulfill({
        status: 404,
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><body>Not Found</body></html>',
      })
    );

    await page.goto('/unit/beam-sfd-bmd', { waitUntil: 'load' });

    // Cooldown prevents infinite reload loop; ErrorBoundary shows update guidance and both actions
    const alertBox = page.getByRole('alert');
    await expect(alertBox).toContainText('サイトが新しいバージョンに更新されました', {
      timeout: 15_000,
    });
    await expect(alertBox.getByRole('button', { name: 'ページを再読み込みする' })).toBeVisible();
    await expect(alertBox.getByRole('button', { name: 'ポータルに戻る' })).toBeVisible();

    const reloadTs = await page.evaluate(() =>
      window.sessionStorage.getItem('dobokunomanabiya-chunk-reload-ts')
    );
    expect(reloadTs).not.toBeNull();

    // Return to portal clears ErrorBoundary cleanly
    await alertBox.getByRole('button', { name: 'ポータルに戻る' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('h1#main-content')).toBeVisible();
    await expect(page.getByText('サイトが新しいバージョンに更新されました')).toHaveCount(0);

    // Header navigation also clears ErrorBoundary after a second failure during cooldown
    await page.locator('[data-syllabus-status="published"] h3 a[href="/unit/beam-sfd-bmd"]').click();
    await expect(page.getByRole('alert')).toContainText('サイトが新しいバージョンに更新されました');
    await page.unroute(chunkPattern);
    await page.locator('header a.site-logo').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('h1#main-content')).toBeVisible();
    await expect(page.getByText('サイトが新しいバージョンに更新されました')).toHaveCount(0);
  });

  test('shows offline-specific ErrorBoundary without auto-reloading when uncached chunk fails offline', async ({
    page,
    context,
  }) => {
    const chunkPattern = '**/assets/BeamDiagramModule-*.js';
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    await page.route(chunkPattern, (route) => route.abort('failed'));
    await context.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    });

    try {
      // Trigger SPA navigation into uncached unit while offline
      await page.locator('[data-syllabus-status="published"] h3 a[href="/unit/beam-sfd-bmd"]').click();
      const alertBox = page.getByRole('alert');
      await expect(alertBox).toContainText('オフラインのため学習モジュールを読み込めませんでした', {
        timeout: 15_000,
      });
      await expect(alertBox.getByRole('button', { name: 'ページを再読み込みする' })).toBeVisible();
      await expect(alertBox.getByRole('button', { name: 'ポータルに戻る' })).toBeVisible();

      // Must NOT have consumed reload cooldown while offline
      const reloadTs = await page.evaluate(() =>
        window.sessionStorage.getItem('dobokunomanabiya-chunk-reload-ts')
      );
      expect(reloadTs).toBeNull();

      await alertBox.getByRole('button', { name: 'ポータルに戻る' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('h1#main-content')).toBeVisible();
      await expect(
        page.getByText('オフラインのため学習モジュールを読み込めませんでした')
      ).toHaveCount(0);
    } finally {
      await context.setOffline(false);
    }
  });
});
