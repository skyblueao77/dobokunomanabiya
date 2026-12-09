import { expect, test } from '@playwright/test';
import { CORE_ROUTES } from './routes';

const VIEWPORTS = [
  { name: 'small-mobile-320', width: 320, height: 568 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
] as const;

test.describe('Responsive layout verification across mobile, tablet, and desktop', () => {
  for (const vp of VIEWPORTS) {
    test(`no horizontal page overflow on all ${CORE_ROUTES.length} routes at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of CORE_ROUTES) {
        await page.goto(route, { waitUntil: 'networkidle' });
        await expect(page.locator('h1#main-content')).toBeVisible();

        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return {
            scrollWidth: doc.scrollWidth,
            innerWidth: window.innerWidth,
          };
        });

        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.width}px: scrollWidth=${overflow.scrollWidth}, innerWidth=${overflow.innerWidth}`
        ).toBeLessThanOrEqual(overflow.innerWidth);
      }
    });
  }

  test('mobile (390px): hamburger popover menu works and data tables stack into cards (JA & EN)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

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

    // Check stacked card table on PortalHome and ReferencePage
    await page.goto('/', { waitUntil: 'networkidle' });
    const homeTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(homeTheadDisplay).toBe('none');

    await page.goto('/reference', { waitUntil: 'networkidle' });
    const refTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(refTheadDisplay).toBe('none');

    // English mobile menu & stacked table checks
    await page.goto('/en', { waitUntil: 'networkidle' });
    const enMenuBtn = page.getByRole('button', { name: 'Menu' });
    await expect(enMenuBtn).toBeVisible();
    await enMenuBtn.click();
    await expect(menu).toBeVisible();
    const enStructuralBtn = menu.getByRole('button', { name: 'Structural Mechanics' });
    await enStructuralBtn.click();
    await menu.getByRole('link', { name: /Simply Supported Beam/ }).click();
    await expect(page).toHaveURL(/\/en\/unit\/beam-sfd-bmd$/);

    await page.goto('/en/reference', { waitUntil: 'networkidle' });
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
    await page.goto('/', { waitUntil: 'networkidle' });

    // Menu button hidden on wide desktop
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeHidden();

    // 3-column unit grid at xl (1280px)
    const gridCols = await page
      .locator('[role="tabpanel"] > div.grid')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(gridCols).toBe(3);

    // Table headers visible on desktop
    const homeTheadDisplay = await page
      .locator('.responsive-data-table thead')
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    expect(homeTheadDisplay).not.toBe('none');

    // Sticky simulator controls on unit page
    await page.goto('/en/unit/mohr-circle', { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    const controlsPosition = await page
      .locator('.simulator-controls')
      .first()
      .evaluate((el) => getComputedStyle(el).position);
    expect(controlsPosition).toBe('sticky');
  });
});
