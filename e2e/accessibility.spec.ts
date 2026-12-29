import { expect, test } from './fixtures';
import AxeBuilder from '@axe-core/playwright';
import { waitForLayout, waitForPageReady } from './auditHelpers';
import { CORE_ROUTES } from './routes';

const A11Y_ROUTES = CORE_ROUTES.filter(
  (r) => !r.startsWith('/subject/') && !r.startsWith('/en/subject/')
);

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('WCAG 2.2 AA automated accessibility audit (axe-core)', () => {
  test.setTimeout(60_000);

  for (const route of A11Y_ROUTES) {
    const expectedLang = route === '/en' || route.startsWith('/en/') ? 'en' : 'ja';

    test(`${route} has zero WCAG 2.2 AA violations (light & dark mode)`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'load' });
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await waitForPageReady(page, route);

      const lightResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(lightResults.violations, `${route} (light)`).toEqual([]);

      await page.evaluate(() => {
        window.localStorage.setItem('color-scheme', 'dark');
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', 'dark');
      });
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
      await waitForLayout(page);

      const darkResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(darkResults.violations, `${route} (dark)`).toEqual([]);
    });
  }

  test('FeedbackDialog modal has zero WCAG 2.2 AA violations when open (JA & EN)', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);
    await page.getByRole('button', { name: '誤りを報告', exact: true }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();

    const jaResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(jaResults.violations).toEqual([]);

    await page.goto('/en', { waitUntil: 'load' });
    await waitForPageReady(page);
    await page.getByRole('button', { name: 'Report error', exact: true }).first().click();
    await expect(page.locator('dialog[open]')).toBeVisible();

    const enResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(enResults.violations).toEqual([]);
  });

  test('audited multi-chapter tabs have zero WCAG 2.2 AA violations (light & dark mode)', async ({
    page,
  }) => {
    const routes = [
      '/unit/finite-element-method?ch=2',
      '/en/unit/finite-element-method?ch=2',
      '/unit/gradually-varied-flow?ch=3',
      '/en/unit/gradually-varied-flow?ch=3',
      '/unit/lp-optimization?ch=4',
      '/en/unit/lp-optimization?ch=4',
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'load' });
      await waitForPageReady(page, route);

      const lightResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(lightResults.violations, `${route} (light)`).toEqual([]);

      if (route.includes('finite-element-method?ch=2')) {
        const formulaToggleLabel = route.startsWith('/en/')
          ? 'Show Formulas (=fx)'
          : '数式表示 (=fx)';
        await page.getByRole('button', { name: formulaToggleLabel, exact: true }).click();
        await waitForLayout(page);
        const formulaLightResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(formulaLightResults.violations, `${route} (formulas, light)`).toEqual([]);
      }

      await page.evaluate(() => {
        window.localStorage.setItem('color-scheme', 'dark');
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', 'dark');
      });
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
      await waitForLayout(page);

      const darkResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(darkResults.violations, `${route} (dark)`).toEqual([]);

      await page.evaluate(() => {
        window.localStorage.setItem('color-scheme', 'light');
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', 'light');
      });
    }
  });
});
