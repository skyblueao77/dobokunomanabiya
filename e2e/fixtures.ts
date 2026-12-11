import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.route('https://static.cloudflareinsights.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: 'export {};\n',
      });
    });
    await page.route('https://cloudflareinsights.com/**', async (route) => {
      await route.fulfill({
        status: 204,
        body: '',
      });
    });
    await runTest(page);
  },
});

export { expect };
