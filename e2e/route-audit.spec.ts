import { expect, test } from './fixtures';
import { CORE_ROUTES } from './routes';
import {
  expandAllHintsAndSteps,
  inspectSvgs,
  scanNotationViolations,
  scanPageForJapaneseLeaks,
  setAllSliders,
  waitForLayout,
  waitForPageReady,
  type SvgAuditReport,
} from './auditHelpers';

const VIEWPORTS = [
  { name: 'small-mobile-320', width: 320, height: 568 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

const SHARD_COUNT = 16;
const ROUTE_SHARDS: string[][] = Array.from({ length: SHARD_COUNT }, (_, idx) =>
  CORE_ROUTES.filter((_, routeIdx) => routeIdx % SHARD_COUNT === idx)
);

test.describe('Consolidated route audit (single pass per route across all checks)', () => {
  for (let shardIdx = 0; shardIdx < ROUTE_SHARDS.length; shardIdx++) {
    const routes = ROUTE_SHARDS[shardIdx];

    test(`shard ${shardIdx + 1}/${SHARD_COUNT} (${routes.length} routes): errors, responsive overflow, SVG labels, math notation, EN leaks`, async ({
      page,
    }) => {
      test.setTimeout(180_000);

      const runtimeErrors: string[] = [];
      const overflowErrors: string[] = [];
      const svgOutOfBounds: string[] = [];
      const svgInitialCollisions: SvgAuditReport['collisions'] = [];
      const notationViolations: string[] = [];
      const jpLeaks: string[] = [];

      await page.addInitScript(() => {
        window.addEventListener('securitypolicyviolation', (e) => {
          console.error(`[csp] ${e.effectiveDirective} blocked ${e.blockedURI}`);
        });
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') runtimeErrors.push(`[console] ${msg.text()}`);
      });
      page.on('pageerror', (err) => {
        runtimeErrors.push(`[pageerror] ${err.message}`);
      });

      const auditSvgStates = async (ctx: string) => {
        const initRes = await inspectSvgs(page, ctx, 'initial');
        svgOutOfBounds.push(...initRes.outOfBounds);
        svgInitialCollisions.push(...initRes.collisions);

        const minCount = await setAllSliders(page, 'min');
        if (minCount > 0) {
          const minRes = await inspectSvgs(page, ctx, 'min');
          svgOutOfBounds.push(...minRes.outOfBounds);
        }

        const maxCount = await setAllSliders(page, 'max');
        if (maxCount > 0) {
          const maxRes = await inspectSvgs(page, ctx, 'max');
          svgOutOfBounds.push(...maxRes.outOfBounds);
        }
      };

      for (const route of routes) {
        const isEn = route === '/en' || route.startsWith('/en/');
        const expectedLang = isEn ? 'en' : 'ja';
        const isUnit = route.startsWith('/unit/') || route.startsWith('/en/unit/');

        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(route, { waitUntil: 'load' });
        await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
        await waitForPageReady(page, route);

        // 1. Horizontal overflow check across all 4 viewports (ends back at 1280x800)
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          // PortalHeader switches between inline nav and popover via matchMedia('(min-width: 62rem)')
          await expect(page.locator('header.is-wide')).toHaveCount(vp.width >= 992 ? 1 : 0);
          await waitForLayout(page);
          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          if (overflow.scrollWidth > overflow.innerWidth) {
            overflowErrors.push(
              `${route} at ${vp.name} (${vp.width}px): scrollWidth=${overflow.scrollWidth}, innerWidth=${overflow.innerWidth}`
            );
          }
        }

        // 2. Unit chapter tabs, 3-tab views, SVG bounds/collisions, math notation & EN Japanese-leak checks
        if (isUnit) {
          const viewTabs = page.locator(
            '[role="tablist"]:is([aria-label="単元セクション切替"], [aria-label="Unit view tabs"]) [role="tab"]'
          );
          const chapterTabs = page.locator('.tab-scroller[role="tablist"] [role="tab"]');
          const auditViewTabs = async (baseCtx: string) => {
            const vCount = await viewTabs.count();
            for (let v = 0; v < vCount; v++) {
              const vTab = viewTabs.nth(v);
              const vName = (await vTab.innerText()).trim();
              await vTab.click();
              await expect(vTab).toHaveAttribute('aria-selected', 'true');
              await waitForLayout(page);
              const ctx = `${baseCtx} [${vName}]`;
              if (v === 0) {
                await auditSvgStates(ctx);
              }
              await expandAllHintsAndSteps(page);
              notationViolations.push(...(await scanNotationViolations(page, ctx)));
              if (isEn) {
                jpLeaks.push(...(await scanPageForJapaneseLeaks(page, ctx)));
              }
            }
          };

          const chCount = await chapterTabs.count();
          if (chCount > 0) {
            for (let i = 0; i < chCount; i++) {
              const tab = chapterTabs.nth(i);
              const tabName = (await tab.innerText()).trim();
              await tab.click();
              await expect(tab).toHaveAttribute('aria-selected', 'true');
              await expect(
                page.locator('[role="tabpanel"]:not([hidden]) [aria-busy="true"]')
              ).toHaveCount(0);
              await waitForLayout(page);
              await auditViewTabs(`${route} [${tabName}]`);
            }
            continue;
          }

          await auditViewTabs(route);
          continue;
        }

        await expandAllHintsAndSteps(page);
        notationViolations.push(...(await scanNotationViolations(page, route)));
        if (isEn) {
          jpLeaks.push(...(await scanPageForJapaneseLeaks(page, route)));
        }
      }

      expect(runtimeErrors, `Console/page/CSP errors:\n${runtimeErrors.join('\n')}`).toEqual([]);
      expect(overflowErrors, `Horizontal overflow errors:\n${overflowErrors.join('\n')}`).toEqual(
        []
      );
      expect(svgOutOfBounds, `SVG labels out of bounds:\n${svgOutOfBounds.join('\n')}`).toEqual([]);
      expect(
        svgInitialCollisions,
        `Initial SVG label collisions:\n${JSON.stringify(svgInitialCollisions, null, 2)}`
      ).toEqual([]);
      expect(
        notationViolations,
        `Found math notation violations:\n${notationViolations.slice(0, 50).join('\n')}`
      ).toEqual([]);
      expect(
        jpLeaks,
        `Japanese text leaked onto /en:\n${jpLeaks.slice(0, 50).join('\n')}`
      ).toEqual([]);
    });
  }
});
