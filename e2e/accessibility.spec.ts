import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CORE_ROUTES } from './routes';

const A11Y_ROUTES = CORE_ROUTES.filter(
  (r) => !r.startsWith('/subject/') && !r.startsWith('/en/subject/')
);

test.describe('WCAG 2.2 AA automated accessibility audit (axe-core)', () => {
  for (const route of A11Y_ROUTES) {
    const expectedLang = route === '/en' || route.startsWith('/en/') ? 'en' : 'ja';

    test(`${route} has zero WCAG 2.2 AA violations (light mode)`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.locator('h1#main-content')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }

  for (const route of A11Y_ROUTES) {
    const expectedLang = route === '/en' || route.startsWith('/en/') ? 'en' : 'ja';

    test(`${route} has zero WCAG 2.2 AA violations (dark mode)`, async ({ page }) => {
      await page.addInitScript(() => {
        window.localStorage.setItem('color-scheme', 'dark');
      });
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
      await expect(page.locator('h1#main-content')).toBeVisible();
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }

  test('FeedbackDialog modal has zero WCAG 2.2 AA violations when open (JA & EN)', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: '誤りを報告', exact: true }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();

    const jaResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(jaResults.violations).toEqual([]);

    await page.goto('/en', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Report Error', exact: true }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();

    const enResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(enResults.violations).toEqual([]);
  });
});
