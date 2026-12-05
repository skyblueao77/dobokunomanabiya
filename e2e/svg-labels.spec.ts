import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const UNIT_ROUTES = [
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
];

interface SvgAuditReport {
  outOfBounds: string[];
  collisions: { context: string; state: string; pair: string; ratio: number }[];
}

async function setAllSliders(page: Page, mode: 'min' | 'max'): Promise<number> {
  const sliders = page.locator('.simulator-controls input[type="range"]');
  const count = await sliders.count();
  for (let i = 0; i < count; i++) {
    const slider = sliders.nth(i);
    const target = await slider.getAttribute(mode);
    if (target !== null) {
      await slider.fill(target);
    }
  }
  if (count > 0) {
    await page.waitForTimeout(100);
  }
  return count;
}

async function inspectSvgs(
  page: Page,
  context: string,
  state: 'initial' | 'min' | 'max'
): Promise<SvgAuditReport> {
  return page.evaluate(
    ({ ctx, st }) => {
      const outOfBounds: string[] = [];
      const collisions: { context: string; state: string; pair: string; ratio: number }[] = [];

      const svgs = Array.from(document.querySelectorAll('main svg')).filter((svg) => {
        if (svg.closest('[hidden]')) return false;
        const style = getComputedStyle(svg);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        return svg.querySelectorAll('text').length > 0;
      });

      for (let sIdx = 0; sIdx < svgs.length; sIdx++) {
        const svg = svgs[sIdx];
        const svgRect = svg.getBoundingClientRect();
        if (svgRect.width <= 0 || svgRect.height <= 0) continue;

        const texts = Array.from(svg.querySelectorAll('text'))
          .map((el) => {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
              return null;
            }
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return null;
            return {
              label: (el.textContent ?? '').trim(),
              rect: {
                left: rect.left,
                right: rect.right,
                top: rect.top,
                bottom: rect.bottom,
                width: rect.width,
                height: rect.height,
              },
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null && item.label.length > 0);

        for (const t of texts) {
          const margin = 1;
          if (
            t.rect.left < svgRect.left + margin ||
            t.rect.right > svgRect.right - margin ||
            t.rect.top < svgRect.top + margin ||
            t.rect.bottom > svgRect.bottom - margin
          ) {
            outOfBounds.push(
              `[${ctx}][${st}][svg#${sIdx}] "${t.label}" clipped: text(${t.rect.left.toFixed(1)},${t.rect.top.toFixed(1)},${t.rect.right.toFixed(1)},${t.rect.bottom.toFixed(1)}) vs svg(${svgRect.left.toFixed(1)},${svgRect.top.toFixed(1)},${svgRect.right.toFixed(1)},${svgRect.bottom.toFixed(1)})`
            );
          }
        }

        for (let i = 0; i < texts.length; i++) {
          for (let j = i + 1; j < texts.length; j++) {
            const a = texts[i];
            const b = texts[j];
            const ix = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left));
            const iy = Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top));
            if (ix <= 0 || iy <= 0) continue;
            const overlapArea = ix * iy;
            const minArea = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
            const ratio = minArea > 0 ? overlapArea / minArea : 0;
            if (ratio > 0.3) {
              collisions.push({
                context: `${ctx} (svg#${sIdx})`,
                state: st,
                pair: `"${a.label}" <-> "${b.label}"`,
                ratio: Number(ratio.toFixed(3)),
              });
            }
          }
        }
      }

      return { outOfBounds, collisions };
    },
    { ctx: context, st: state }
  );
}

test.describe('SVG label bounds and collision verification', () => {
  test('all unit SVGs keep labels inside bounds and collision-free on initial state', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    const allOutOfBounds: string[] = [];
    const initialCollisions: SvgAuditReport['collisions'] = [];
    const extremeCollisions: SvgAuditReport['collisions'] = [];

    const checkCurrentView = async (ctx: string) => {
      const initRes = await inspectSvgs(page, ctx, 'initial');
      allOutOfBounds.push(...initRes.outOfBounds);
      initialCollisions.push(...initRes.collisions);

      const minCount = await setAllSliders(page, 'min');
      if (minCount > 0) {
        const minRes = await inspectSvgs(page, ctx, 'min');
        allOutOfBounds.push(...minRes.outOfBounds);
        extremeCollisions.push(...minRes.collisions);
      }

      const maxCount = await setAllSliders(page, 'max');
      if (maxCount > 0) {
        const maxRes = await inspectSvgs(page, ctx, 'max');
        allOutOfBounds.push(...maxRes.outOfBounds);
        extremeCollisions.push(...maxRes.collisions);
      }
    };

    for (const route of UNIT_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('h1#main-content')).toBeVisible();

      const chapterTabs = page.locator('[role="tablist"] [role="tab"]');
      const tabCount = await chapterTabs.count();
      if (tabCount > 0) {
        for (let i = 0; i < tabCount; i++) {
          const tab = chapterTabs.nth(i);
          const tabName = (await tab.innerText()).trim();
          await tab.click();
          await page.waitForTimeout(150);
          await checkCurrentView(`${route} [${tabName}]`);
        }
      } else {
        await checkCurrentView(route);
      }
    }

    const reportPath = path.resolve(process.cwd(), 'test-results', 'svg-collisions.json');
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(
      reportPath,
      JSON.stringify({ initialCollisions, extremeCollisions }, null, 2),
      'utf8'
    );

    expect(allOutOfBounds, `SVG labels out of bounds:\n${allOutOfBounds.join('\n')}`).toEqual([]);
    expect(
      initialCollisions,
      `Initial SVG label collisions:\n${JSON.stringify(initialCollisions, null, 2)}`
    ).toEqual([]);
  });
});
