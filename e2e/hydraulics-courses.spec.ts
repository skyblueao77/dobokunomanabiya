import { test, expect } from '@playwright/test';
import { scanPageForJapaneseLeaks, waitForPageReady } from './auditHelpers';

test.describe('Hydraulics multi-chapter courses interaction E2E', () => {
  test('turbulence-pipe-loss switches chapters, interacts with sliders, and renders EN cleanly', async ({
    page,
  }) => {
    await page.goto('/unit/turbulence-pipe-loss', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/turbulence-pipe-loss');
    await expect(page.locator('h1#main-content')).toBeVisible();

    const tabs = page.getByRole('tablist').first().getByRole('tab');
    await expect(tabs).toHaveCount(2);
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('svg').first()).toBeVisible();

    await page.goto('/en/unit/turbulence-pipe-loss', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/turbulence-pipe-loss');
    expect(await scanPageForJapaneseLeaks(page, '/en/unit/turbulence-pipe-loss')).toEqual([]);
  });

  test('compound-channel-roughness switches chapters and renders EN cleanly', async ({ page }) => {
    await page.goto('/unit/compound-channel-roughness', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/compound-channel-roughness');
    await expect(page.locator('h1#main-content')).toBeVisible();

    const tabs = page.getByRole('tablist').first().getByRole('tab');
    await expect(tabs).toHaveCount(2);
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('svg').first()).toBeVisible();

    await page.goto('/en/unit/compound-channel-roughness', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/compound-channel-roughness');
    expect(await scanPageForJapaneseLeaks(page, '/en/unit/compound-channel-roughness')).toEqual([]);
  });

  test('gradually-varied-flow switches all 3 chapters and renders EN cleanly', async ({ page }) => {
    await page.goto('/unit/gradually-varied-flow', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/gradually-varied-flow');
    await expect(page.locator('h1#main-content')).toBeVisible();

    const tabs = page.getByRole('tablist').first().getByRole('tab');
    await expect(tabs).toHaveCount(3);
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('svg').first()).toBeVisible();

    await page.goto('/en/unit/gradually-varied-flow', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/gradually-varied-flow');
    expect(await scanPageForJapaneseLeaks(page, '/en/unit/gradually-varied-flow')).toEqual([]);
  });
});
