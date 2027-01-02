import { expect, test } from './fixtures';
import { waitForPageReady } from './auditHelpers';

test.describe('Responsive layout verification across mobile and desktop', () => {
  test('mobile (390px): hamburger popover menu works and data tables stack into cards (JA & EN)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // Mobile menu button is visible and toggles popover within viewport
    const menuBtn = page.getByRole('button', { name: 'メニュー' });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const menu = page.locator('.site-menu');
    await expect(menu).toBeVisible();
    const menuBox = await menu.boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox!.x).toBeGreaterThanOrEqual(0);
    expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(390);

    // Toggle subject accordion inside mobile menu
    const structuralBtn = menu.getByRole('button', { name: '構造力学' });
    await structuralBtn.click();
    await expect(structuralBtn).toHaveAttribute('aria-expanded', 'true');
    await menu.getByRole('link', { name: /単純梁/ }).click();
    await expect(page).toHaveURL(/\/unit\/beam-sfd-bmd$/);
    await waitForPageReady(page, '/unit/beam-sfd-bmd');

    // Check SliderInput decimal inputMode & touch range class
    const spanInput = page.getByRole('spinbutton', { name: /スパン長/ });
    await expect(spanInput).toHaveAttribute('inputmode', 'decimal');
    await expect(page.locator('input[type="range"].app-range-input').first()).toBeVisible();

    // Check stacked card table on ReferencePage
    await page.goto('/reference', { waitUntil: 'load' });
    await waitForPageReady(page, '/reference');
    const refTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(refTheadDisplay).toBe('none');

    // English mobile menu & stacked table checks
    await page.goto('/en', { waitUntil: 'load' });
    await waitForPageReady(page);
    const enMenuBtn = page.getByRole('button', { name: 'Menu' });
    await expect(enMenuBtn).toBeVisible();
    await enMenuBtn.click();
    await expect(menu).toBeVisible();
    const enStructuralBtn = menu.getByRole('button', { name: 'Structural Mechanics' });
    await enStructuralBtn.click();
    await menu.getByRole('link', { name: /Simply Supported Beam/ }).click();
    await expect(page).toHaveURL(/\/en\/unit\/beam-sfd-bmd$/);
    await waitForPageReady(page, '/en/unit/beam-sfd-bmd');

    await page.goto('/en/reference', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/reference');
    const enRefTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(enRefTheadDisplay).toBe('none');
  });

  test('desktop (1280px): Swiss index ledger, inline nav, and sticky simulator controls (JA & EN)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // Menu button hidden on wide desktop
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeHidden();

    // Swiss 1px-ruled index ledger on wide desktop (20 sequential rows)
    const ledgerMetrics = await page
      .locator('[role="tabpanel"] .unit-grid')
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return { display: style.display, flexDirection: style.flexDirection };
      });
    expect(ledgerMetrics.display).toBe('flex');
    expect(ledgerMetrics.flexDirection).toBe('column');

    // Table headers visible on desktop (/reference)
    await page.goto('/reference', { waitUntil: 'load' });
    await waitForPageReady(page, '/reference');
    const refTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(refTheadDisplay).not.toBe('none');

    // Sticky simulator controls on unit page
    await page.goto('/en/unit/mohr-circle', { waitUntil: 'load' });
    await waitForPageReady(page);
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    const controlsPosition = await page
      .locator('.simulator-controls')
      .first()
      .evaluate((el) => getComputedStyle(el).position);
    expect(controlsPosition).toBe('sticky');
  });

  test('mobile (375x812): first-view compression, compact cards, 44px targets, exclusive menu, and simultaneous simulator graph+sliders', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // 1. Zero horizontal overflow at 375px
    const homeOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(homeOverflow.scrollWidth).toBeLessThanOrEqual(homeOverflow.innerWidth);

    // 2. WIP banner collapsed to a single compact row (<= 56px) and expands cleanly
    const wipBox = await page.locator('aside.app-notice-banner').boundingBox();
    expect(wipBox).not.toBeNull();
    expect(wipBox!.height).toBeLessThanOrEqual(56);

    await page.locator('summary.wip-summary').click();
    const expandedWipBox = await page.locator('aside.app-notice-banner').boundingBox();
    expect(expandedWipBox!.height).toBeGreaterThan(wipBox!.height + 40);
    await expect(page.locator('aside.app-notice-banner').getByRole('button', { name: '誤り報告' })).toBeVisible();
    await page.locator('summary.wip-summary').click();

    // 3. First syllabus row starts within the 812px first view
    const firstCardBox = await page.locator('.unit-card-wrapper').first().boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(firstCardBox!.y).toBeLessThan(812);

    // 4. All 20 published rows + 13 planned rows render cleanly at compact height
    const cardStats = await page.evaluate(() => {
      const pubRows = Array.from(document.querySelectorAll('[data-syllabus-status="published"]'));
      const plannedRows = Array.from(document.querySelectorAll('[data-syllabus-status="planned"]'));
      const heights = pubRows.map((c) => c.getBoundingClientRect().height);
      const avg = heights.reduce((a, b) => a + b, 0) / heights.length;
      return { pubCount: pubRows.length, plannedCount: plannedRows.length, avg };
    });
    expect(cardStats.pubCount).toBe(20);
    expect(cardStats.plannedCount).toBe(13);
    expect(cardStats.avg).toBeLessThanOrEqual(265);

    // 5. Mobile header controls & category tabs meet 44px touch height and single-row layout
    const headerSizes = await page.evaluate(() => {
      const els = [
        document.querySelector('button.menu-button'),
        document.querySelector('button.settings-button'),
        document.querySelector('header a[lang="en"]'),
      ];
      return els.map((el) => {
        const r = el?.getBoundingClientRect();
        return r ? { w: r.width, h: r.height } : null;
      });
    });
    for (const sz of headerSizes) {
      expect(sz).not.toBeNull();
      expect(sz!.h).toBeGreaterThanOrEqual(44);
      expect(sz!.w).toBeGreaterThanOrEqual(44);
    }

    const tabMetrics = await page.evaluate(() => {
      const list = document.querySelector('[role="tablist"]');
      const tabs = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));
      return {
        listHeight: list?.getBoundingClientRect().height ?? 0,
        minTabHeight: Math.min(...tabs.map((t) => t.getBoundingClientRect().height)),
      };
    });
    expect(tabMetrics.listHeight).toBeLessThanOrEqual(56);
    expect(tabMetrics.minTabHeight).toBeGreaterThanOrEqual(44);

    // 6. Hamburger menu accordions toggle exclusively & have >= 44px triggers
    await page.getByRole('button', { name: 'メニュー' }).click();
    const menu = page.locator('.site-menu');
    await expect(menu).toBeVisible();
    const structuralBtn = menu.getByRole('button', { name: '構造力学' });
    const soilBtn = menu.getByRole('button', { name: '土質力学' });
    await menu.evaluate((el) =>
      Promise.allSettled(el.getAnimations({ subtree: true }).map((anim) => anim.finished))
    );
    const structuralBtnBox = await structuralBtn.boundingBox();
    expect(structuralBtnBox).not.toBeNull();
    // Allow 0.1px for subpixel layout rounding on 2.75rem (44px) minimum touch targets
    expect(structuralBtnBox!.height).toBeGreaterThanOrEqual(43.9);
    await structuralBtn.click();
    await expect(structuralBtn).toHaveAttribute('aria-expanded', 'true');
    await soilBtn.click();
    await expect(soilBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(structuralBtn).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'メニュー' }).click();

    // 7. Simultaneous graph + slider visibility on Beam, Matrix, and Mohr simulators
    for (const route of ['/unit/beam-sfd-bmd', '/unit/matrix-structural-analysis', '/unit/mohr-circle']) {
      await page.goto(route, { waitUntil: 'load' });
      await waitForPageReady(page, route);

      await page.locator('.simulator-controls').first().scrollIntoViewIfNeeded();
      const vis = await page.evaluate(() => {
        const stage = document.querySelector('.simulator-stage');
        const slider = document.querySelector('.simulator-controls input[type="range"]');
        const sr = stage?.getBoundingClientRect();
        const slr = slider?.getBoundingClientRect();
        return {
          stageVisible: !!sr && sr.top >= 0 && sr.bottom <= window.innerHeight,
          sliderVisible: !!slr && slr.top >= 0 && slr.bottom <= window.innerHeight,
        };
      });
      expect(vis.stageVisible, `${route} stage visible`).toBe(true);
      expect(vis.sliderVisible, `${route} slider visible`).toBe(true);

      // Pin toggle works
      const pinBtn = page.locator('.simulator-stage').getByRole('button', { name: /固定中|Pinned/ });
      await pinBtn.click();
      await expect(page.locator('.simulator-stage')).toHaveClass(/is-unpinned/);
    }

    // 8. Matrix structural 1D spring table fits without horizontal clipping at 375px
    await page.goto('/unit/matrix-structural-analysis', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/matrix-structural-analysis');
    const tableOverflow = await page.evaluate(() => {
      const region = document.querySelector('.simulator-details .table-scroll-region');
      return region ? region.scrollWidth - region.clientWidth : -1;
    });
    expect(tableOverflow).toBeLessThanOrEqual(2);
  });

  test('top pages (/ and /en) maintain CLS < 0.01 across desktop and mobile viewports', async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'layout-shift PerformanceObserver is Chromium-only');

    const cases = [
      { path: '/', width: 1350, height: 940, isMobile: false },
      { path: '/', width: 1280, height: 720, isMobile: false },
      { path: '/', width: 1024, height: 768, isMobile: false },
      { path: '/', width: 992, height: 800, isMobile: false },
      { path: '/', width: 991, height: 800, isMobile: false },
      { path: '/', width: 412, height: 823, isMobile: true },
      { path: '/en', width: 1350, height: 940, isMobile: false },
      { path: '/en', width: 1280, height: 720, isMobile: false },
      { path: '/en', width: 992, height: 800, isMobile: false },
      { path: '/en', width: 412, height: 823, isMobile: true },
    ] as const;

    for (const c of cases) {
      const ctx = await browser.newContext({
        baseURL: 'http://127.0.0.1:4173',
        viewport: { width: c.width, height: c.height },
        isMobile: c.isMobile,
        hasTouch: c.isMobile,
        serviceWorkers: 'block',
      });
      try {
        const page = await ctx.newPage();
        await page.route('https://static.cloudflareinsights.com/**', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/javascript; charset=utf-8',
            body: 'export {};\n',
          });
        });
        await page.route('https://cloudflareinsights.com/**', async (route) => {
          await route.fulfill({ status: 204, body: '' });
        });
        await page.addInitScript(() => {
          const w = window as unknown as {
            __clsValue: number;
            __clsEntries: Array<{ value: number; startTime: number }>;
          };
          w.__clsValue = 0;
          w.__clsEntries = [];
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const ls = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
              if (!ls.hadRecentInput && typeof ls.value === 'number') {
                w.__clsValue += ls.value;
                w.__clsEntries.push({ value: ls.value, startTime: ls.startTime });
              }
            }
          });
          observer.observe({ type: 'layout-shift', buffered: true });
        });

        await page.goto(c.path, { waitUntil: 'load' });
        await waitForPageReady(page, c.path);
        // Allow post-hydration layout/effects (e.g. header matchMedia sync) to settle
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
            )
        );
        await page.waitForTimeout(250);

        const result = await page.evaluate(() => {
          const w = window as unknown as {
            __clsValue: number;
            __clsEntries: Array<{ value: number; startTime: number }>;
          };
          return { cls: w.__clsValue, entries: w.__clsEntries };
        });

        expect(
          result.cls,
          `CLS regression on ${c.path} at ${c.width}x${c.height}: ${result.cls.toFixed(6)} (${JSON.stringify(result.entries)})`
        ).toBeLessThan(0.01);
      } finally {
        await ctx.close();
      }
    }
  });
});
