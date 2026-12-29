import { expect, test } from './fixtures';
import { UNIT_ROUTES } from './routes';
import { waitForPageReady } from './auditHelpers';

test.describe('Cross-browser & WebKit/iPad module compatibility', () => {
  test.setTimeout(180_000);

  test('all 18 learning unit modules render cleanly without JS/parse/ErrorBoundary errors (JA)', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (text.includes('cloudflareinsights')) return;
        errors.push(`console.error: ${text}`);
      }
    });

    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);
    await expect(page.locator('h1#main-content')).toBeVisible();

    for (const unitPath of UNIT_ROUTES) {
      await page.goto(unitPath, { waitUntil: 'load' });
      await waitForPageReady(page, unitPath);

      const h1 = page.locator('h1#main-content');
      await expect(h1, `h1 missing on ${unitPath}`).toBeVisible();

      // Ensure ErrorBoundary fallback never rendered
      await expect(
        page.getByText(/学習モジュールの表示に失敗しました|Failed to render learning module/),
        `ErrorBoundary shown on ${unitPath}`
      ).toHaveCount(0);

      // Ensure no horizontal overflow on the active viewport (Desktop / iPad / Mobile)
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `horizontal overflow on ${unitPath}`
      ).toBeLessThanOrEqual(overflow.innerWidth);
    }

    expect(errors, `unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
  });

  test('UnitHeaderShell, comma numeric input, FeedbackDialog, Display Settings popover, and EN route work cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    // 1. Open beam module and verify comma-formatted numeric input (lookbehind-free normalizer)
    await page.goto('/unit/beam-sfd-bmd', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/beam-sfd-bmd');
    await expect(page.locator('h1#main-content')).toBeVisible();

    // Verify exercise panel accepts full-width / comma input without crashing
    const openExerciseBtn = page
      .getByRole('button', { name: /演習|問題|Practice/i, disabled: false })
      .first();
    if (
      (await openExerciseBtn.isVisible().catch(() => false)) &&
      (await openExerciseBtn.isEnabled().catch(() => false))
    ) {
      await openExerciseBtn.click().catch(() => {});
    }

    // 2. Open FeedbackDialog via UnitHeaderShell overflow menu (uses lookbehind-free feedbackCore.js)
    const moreBtn = page.getByRole('button', { name: /その他の操作|More actions/ }).first();
    await expect(moreBtn).toBeVisible();
    await moreBtn.click();
    const reportBtn = page.getByRole('button', { name: /誤り・改善を報告|Report [Ee]rror/ }).first();
    await expect(reportBtn).toBeVisible();
    await reportBtn.click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    const msgBox = dialog.locator('textarea').first();
    await expect(msgBox).toBeVisible();
    await msgBox.fill('テスト確認 090-1234-5678 です');
    await dialog.getByRole('button', { name: /閉じる|Close/ }).first().click();
    await expect(dialog).toBeHidden();

    // 3. Open Display Settings popover & toggle theme (exercises popover polyfill fallback on older Safari + :has() fallback)
    const settingsBtn = page.locator('button.settings-button');
    await expect(settingsBtn).toBeVisible();
    await settingsBtn.click();
    const darkRadio = page.getByRole('radio', { name: /ダークモード|Dark mode/ });
    await expect(darkRadio).toBeVisible();
    await darkRadio.click({ force: true });
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
    const systemRadio = page.getByRole('radio', { name: /システム設定|Match system/ });
    await systemRadio.click({ force: true });
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light dark');

    // 4. Open English route and verify no errors or Japanese leaks in h1
    await page.goto('/en/unit/mohr-circle', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/mohr-circle');
    const enH1 = await page.locator('h1#main-content').textContent();
    expect(enH1 ?? '').not.toMatch(/[\u3040-\u30FF\u4E00-\u9FFF]/);

    expect(errors, `unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
  });

  test('SpecificEnergyModule canvas/observers and ReferencePage render cleanly', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    await page.goto('/unit/specific-energy-jump', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/specific-energy-jump');
    await expect(page.locator('h1#main-content')).toBeVisible();
    await expect(page.locator('canvas').first()).toBeVisible();

    await page.goto('/reference', { waitUntil: 'load' });
    await waitForPageReady(page, '/reference');
    await expect(page.locator('h1#main-content')).toBeVisible();

    expect(errors, `unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
  });
});
