import { expect, test } from './fixtures';
import {
  expandAllHintsAndSteps,
  inspectSvgs,
  openUnitTab,
  scanNotationViolations,
  scanPageForJapaneseLeaks,
  waitForLayout,
  waitForPageReady,
} from './auditHelpers';

test.describe('Soil 1D Consolidation (Terzaghi) unit E2E', () => {
  test('JA and EN chapters interact cleanly (drainage, presets, sliders, settlement methods, U-curve mode, exercise grading)', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (text.includes('cloudflareinsights')) return;
        errors.push(`[console] ${text}`);
      }
    });
    page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

    // 1. JA Ch 1: initial load, drainage toggle, preset, slider, exercise grading
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/unit/soil-consolidation', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/soil-consolidation');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.locator('h1#main-content')).toContainText('一次元圧密');
    await expect(page.locator('main svg').first()).toBeVisible();

    // Toggle drainage double -> single
    const singleBtn = page.getByRole('button', { name: '片面排水 (H)' });
    await singleBtn.click();
    await expect(singleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('6.00 m')).toBeVisible();

    // Switch back to double drainage and click U = 50% preset
    const doubleBtn = page.getByRole('button', { name: '両面排水 (H/2)' });
    await doubleBtn.click();
    await expect(doubleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('3.00 m')).toBeVisible();

    await page.getByRole('button', { name: /U = 50%/ }).click();
    await expect(page.getByText('0.197').first()).toBeVisible();

    // Interact with H slider
    const hInput = page.getByRole('spinbutton', { name: /粘土層厚/ });
    await hInput.fill('8');
    await hInput.press('Enter');
    await expect(page.getByText('4.00 m')).toBeVisible();

    // Auto-grade Ch 1 Q1 (50 kPa)
    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-consol-ch1-q1');
    await ch1Q1.fill('50');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-consol-ch1-q1')).toContainText('正解です！');

    // 2. Switch to JA Ch 2: settlement method toggle, U-curve mode toggle, exercise grading
    await page.getByRole('tab', { name: /2\. 時間係数・圧密度と沈下予測/ }).click();
    await expect(page).toHaveURL(/ch=2/);
    await waitForLayout(page);

    // Toggle settlement method mv -> Cc-e0
    const ccBtn = page.getByRole('button', { name: /C.*c.*e.*0/ });
    await ccBtn.click();
    await expect(ccBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('spinbutton', { name: /圧縮指数/ })).toBeVisible();

    // Toggle back to mv
    const mvBtn = page.getByRole('button', { name: /m.*v/ });
    await mvBtn.click();
    await expect(mvBtn).toHaveAttribute('aria-pressed', 'true');

    // Toggle U-curve mode log -> sqrt
    const sqrtBtn = page.getByRole('button', { name: /√|sqrt/i }).first();
    if (await sqrtBtn.isVisible().catch(() => false)) {
      await sqrtBtn.click();
      await waitForLayout(page);
    }

    // Auto-grade Ch 2 Q1 (Tv = 0.20)
    await openUnitTab(page, 'exercise');
    const ch2Q1 = page.locator('#ans-consol-ch2-q1');
    await ch2Q1.fill('0.20');
    await ch2Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-consol-ch2-q1')).toContainText('正解です！');

    // 3. EN route: zero Japanese leaks and working controls
    await page.goto('/en/unit/soil-consolidation', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/soil-consolidation');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1#main-content')).toContainText('1D Consolidation');
    await expandAllHintsAndSteps(page);
    const ch1Leaks = await scanPageForJapaneseLeaks(page, '/en/unit/soil-consolidation [ch1]');

    await page.getByRole('tab', { name: /2\. Time Factor & Settlement/ }).click();
    await expect(page).toHaveURL(/ch=2/);
    await waitForLayout(page);
    await expandAllHintsAndSteps(page);
    const ch2Leaks = await scanPageForJapaneseLeaks(page, '/en/unit/soil-consolidation [ch2]');

    expect([...ch1Leaks, ...ch2Leaks], 'Japanese text leaked on /en/unit/soil-consolidation').toEqual([]);
    expect(errors, `Unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
  });

  test('responsive overflow, SVG bounds/collisions, notation, and light/dark screenshots across 375x812 and 1280x800', async ({
    page,
  }) => {
    const viewports = [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'desktop', width: 1280, height: 800 },
    ] as const;
    const routes = [
      { path: '/unit/soil-consolidation', tag: 'ja-ch1' },
      { path: '/unit/soil-consolidation?ch=2', tag: 'ja-ch2' },
      { path: '/en/unit/soil-consolidation', tag: 'en-ch1' },
      { path: '/en/unit/soil-consolidation?ch=2', tag: 'en-ch2' },
    ] as const;

    const overflowErrors: string[] = [];
    const svgOutOfBounds: string[] = [];
    const svgCollisions: { context: string; state: string; pair: string; ratio: number }[] = [];
    const notationViolations: string[] = [];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of routes) {
        await page.goto(route.path, { waitUntil: 'load' });
        await waitForPageReady(page, route.path);

        // Light mode check
        await page.evaluate(() => {
          const meta = document.querySelector('meta[name="color-scheme"]');
          if (meta) meta.setAttribute('content', 'light');
        });
        await waitForLayout(page);

        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        if (overflow.scrollWidth > overflow.innerWidth) {
          overflowErrors.push(`${route.path} @ ${vp.name}: ${overflow.scrollWidth} > ${overflow.innerWidth}`);
        }

        const svgReport = await inspectSvgs(page, `${route.tag}@${vp.name}`, 'initial');
        svgOutOfBounds.push(...svgReport.outOfBounds);
        svgCollisions.push(...svgReport.collisions);

        if (vp.name === 'desktop') {
          notationViolations.push(...(await scanNotationViolations(page, route.tag)));
        }

        // Capture scratch screenshots only when requested via env var
        if (process.env.CAPTURE_CONSOLIDATION_SHOTS === '1') {
          const shotDir = process.env.CONSOLIDATION_SHOT_DIR || '/tmp/consolidation-shots';
          await page.screenshot({
            path: `${shotDir}/${route.tag}-${vp.name}-light.png`,
            fullPage: true,
          });
          await page.evaluate(() => {
            const meta = document.querySelector('meta[name="color-scheme"]');
            if (meta) meta.setAttribute('content', 'dark');
          });
          await waitForLayout(page);
          await page.screenshot({
            path: `${shotDir}/${route.tag}-${vp.name}-dark.png`,
            fullPage: true,
          });
        }
      }
    }

    expect(overflowErrors, `Overflow errors:\n${overflowErrors.join('\n')}`).toEqual([]);
    expect(svgOutOfBounds, `SVG out of bounds:\n${svgOutOfBounds.join('\n')}`).toEqual([]);
    expect(
      svgCollisions,
      `SVG collisions:\n${JSON.stringify(svgCollisions, null, 2)}`
    ).toEqual([]);
    expect(
      notationViolations,
      `Notation violations:\n${notationViolations.join('\n')}`
    ).toEqual([]);
  });
});
