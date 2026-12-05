import { expect, test, type Page } from '@playwright/test';

const CORE_ROUTES = [
  '/',
  '/subject/structural',
  '/subject/hydraulics',
  '/subject/soil',
  '/subject/math-programming',
  '/unit/geomechanics-continuum',
  '/unit/soil-strain-shear',
  '/unit/mohr-circle',
  '/unit/rankine-earth-pressure',
  '/unit/beam-sfd-bmd',
  '/unit/cantilever-beam',
  '/unit/open-channel-flow',
  '/unit/specific-energy-jump',
  '/unit/lp-optimization',
  '/unit/nlp-optimization',
  '/reference',
  '/legal',
];

async function expandAllHintsAndSteps(page: Page) {
  const hintButtons = page.locator('button:has-text("ヒントを見る")');
  const hintCount = await hintButtons.count();
  for (let i = 0; i < hintCount; i++) {
    await hintButtons.first().click();
  }
  const stepButtons = page.locator('button:has-text("ステップ解説を見る")');
  const stepCount = await stepButtons.count();
  for (let i = 0; i < stepCount; i++) {
    await stepButtons.first().click();
  }
}

async function scanNotationViolations(page: Page, contextLabel: string): Promise<string[]> {
  return page.evaluate((ctx) => {
    const violations: string[] = [];
    const unitRe = /(?:m|mm|cm|km|s|N|kN|tf|kgf|Pa|kPa|MPa)[²³⁴]/g;
    const unicodeScriptRe = /[\u2080-\u209C\u1D62-\u1D6A\u2C7C\u2070-\u207F\u00B9\u00B2\u00B3\u1D40]/;
    const asciiScriptRe = /[_^]/;

    const isHidden = (el: Element | null): boolean => {
      let cur: Element | null = el;
      while (cur && cur !== document.body) {
        if (cur.hasAttribute('hidden')) return true;
        const style = getComputedStyle(cur);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
        cur = cur.parentElement;
      }
      return false;
    };

    // 1. DOM text nodes outside .katex, code, pre, textarea, script, style, svg
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue ?? '';
      if (!text.trim()) continue;
      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('.katex, script, style, noscript, code, kbd, pre, textarea, svg')) {
        continue;
      }
      if (isHidden(parent)) continue;

      const stripped = text.replace(unitRe, '');
      if (asciiScriptRe.test(stripped) || unicodeScriptRe.test(stripped)) {
        violations.push(`[${ctx}] DOM text: "${text.trim()}"`);
      }
    }

    // 2. SVG <text> nodes
    const svgTexts = document.querySelectorAll('svg text');
    for (const el of svgTexts) {
      if (isHidden(el)) continue;
      const text = el.textContent ?? '';
      if (!text.trim()) continue;
      const stripped = text.replace(unitRe, '');
      if (asciiScriptRe.test(stripped) || unicodeScriptRe.test(stripped)) {
        violations.push(`[${ctx}] SVG text: "${text.trim()}"`);
      }
    }

    return violations;
  }, contextLabel);
}

test.describe('KaTeX / SVG math notation consistency across all routes', () => {
  test('zero raw _, ^, or non-unit Unicode subscripts/superscripts in visible text and SVG', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const allViolations: string[] = [];

    for (const route of CORE_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('h1#main-content')).toBeVisible();

      if (route === '/' || route.startsWith('/subject/')) {
        const refHeading = page.locator('#formula-reference-heading');
        await refHeading.scrollIntoViewIfNeeded();
        await expect(page.locator('.katex').first()).toBeVisible({ timeout: 10_000 });
      }

      if (route.startsWith('/unit/')) {
        const chapterTabs = page.locator('[role="tablist"] [role="tab"]');
        const tabCount = await chapterTabs.count();
        if (tabCount > 0) {
          for (let i = 0; i < tabCount; i++) {
            const tab = chapterTabs.nth(i);
            const tabName = (await tab.innerText()).trim();
            await tab.click();
            await page.waitForTimeout(150);
            await expandAllHintsAndSteps(page);
            const v = await scanNotationViolations(page, `${route} [${tabName}]`);
            allViolations.push(...v);
          }
          continue;
        }
      }

      await expandAllHintsAndSteps(page);
      const v = await scanNotationViolations(page, route);
      allViolations.push(...v);
    }

    expect(
      allViolations,
      `Found math notation violations:\n${allViolations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });
});
