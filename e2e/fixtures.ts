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
    await page.route('https://challenges.cloudflare.com/**', async (route) => {
      if (route.request().url().includes('/turnstile/v0/api.js')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: `
            window.turnstile = {
              _seq: 0,
              _widgets: {},
              render(container, options) {
                const id = 'e2e-turnstile-' + (++this._seq);
                this._widgets[id] = options;
                if (container) {
                  container.dataset.turnstileSitekey = options.sitekey || '';
                  container.dataset.turnstileAction = options.action || '';
                }
                if (options && typeof options.callback === 'function') {
                  queueMicrotask(() => options.callback('e2e-mock-turnstile-token-' + id));
                }
                return id;
              },
              reset(id) {
                const options = this._widgets[id];
                if (options && typeof options.callback === 'function') {
                  queueMicrotask(() => options.callback('e2e-mock-turnstile-token-reset-' + id));
                }
              },
              remove(id) {
                delete this._widgets[id];
              },
            };
          `,
        });
        return;
      }
      await route.abort();
    });
    await runTest(page);
  },
});

export { expect };
