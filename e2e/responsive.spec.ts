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

    await page.goto('/en/reference', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/reference');
    const enRefTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(enRefTheadDisplay).toBe('none');
  });

  test('desktop (1280px): 3-column unit grid, inline nav, and sticky simulator controls (JA & EN)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // Menu button hidden on wide desktop
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeHidden();

    // 3-column unit grid at xl (1280px)
    const gridCols = await page
      .locator('[role="tabpanel"] .unit-grid')
      .first()
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(gridCols).toBe(3);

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
});
