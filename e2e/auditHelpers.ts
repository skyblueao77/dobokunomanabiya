import type { Page } from '@playwright/test';
import { expect } from './fixtures';

export interface SvgAuditReport {
  outOfBounds: string[];
  collisions: { context: string; state: string; pair: string; ratio: number }[];
}

export async function waitForPageReady(page: Page, route?: string) {
  await expect(page.locator('h1#main-content')).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  if (route === '/reference' || route === '/en/reference') {
    await expect(page.locator('.katex').first()).toBeVisible({ timeout: 10_000 });
  }
  await waitForLayout(page);
}

export async function openUnitTab(page: Page, kind: 'sim' | 'notes' | 'exercise') {
  const re =
    kind === 'sim'
      ? /^(シミュレーター|Simulator)$/
      : kind === 'notes'
        ? /^(要点・仮定|Notes)/
        : /^(演習|Exercises)\s*\(/;
  const tab = page.getByRole('tab', { name: re }).first();
  await expect(tab).toBeVisible();
  if ((await tab.getAttribute('aria-selected')) !== 'true') {
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
  await waitForLayout(page);
}

export async function waitForLayout(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        document.fonts.ready.then(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => resolve());
          });
        });
      })
  );
}

export async function expandAllHintsAndSteps(page: Page) {
  const labels = ['ヒントを見る', 'Show hint', 'ステップ解説を見る', 'Show step-by-step'];
  const countVisibleUnexpanded = () =>
    page.evaluate((targets) => {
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
      let count = 0;
      for (const btn of document.querySelectorAll('button')) {
        if (btn.disabled || isHidden(btn)) continue;
        const text = btn.textContent ?? '';
        if (targets.some((t) => text.includes(t))) count += 1;
      }
      return count;
    }, labels);

  for (let pass = 0; pass < 4; pass++) {
    const clicked = await page.evaluate((targets) => {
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
      const buttons = Array.from(document.querySelectorAll('button')).filter((btn) => {
        if (btn.disabled || isHidden(btn)) return false;
        const text = btn.textContent ?? '';
        return targets.some((t) => text.includes(t));
      });
      for (const btn of buttons) {
        btn.click();
      }
      return buttons.length;
    }, labels);

    if (clicked === 0) break;
    await waitForLayout(page);
  }

  expect(
    await countVisibleUnexpanded(),
    'Visible unexpanded hint/step buttons remain after expandAllHintsAndSteps'
  ).toBe(0);
}

export async function scanNotationViolations(page: Page, contextLabel: string): Promise<string[]> {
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

export async function scanPageForJapaneseLeaks(page: Page, contextLabel: string): Promise<string[]> {
  return page.evaluate((label) => {
    const out: string[] = [];
    const jpRe = /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/;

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

    if (jpRe.test(document.title)) {
      out.push(`[${label}] <title>: ${document.title}`);
    }
    const metaChecks: Array<[string, string]> = [
      ['meta[name="description"]', 'meta[name=description]'],
      ['meta[property="og:title"]', 'meta[property=og:title]'],
      ['meta[property="og:description"]', 'meta[property=og:description]'],
      ['meta[property="og:site_name"]', 'meta[property=og:site_name]'],
      ['meta[property="og:image:alt"]', 'meta[property=og:image:alt]'],
      ['meta[name="twitter:title"]', 'meta[name=twitter:title]'],
      ['meta[name="twitter:description"]', 'meta[name=twitter:description]'],
      ['meta[name="twitter:image:alt"]', 'meta[name=twitter:image:alt]'],
    ];
    for (const [selector, descLabel] of metaChecks) {
      const content = document.querySelector(selector)?.getAttribute('content');
      if (content && jpRe.test(content)) {
        out.push(`[${label}] ${descLabel}: ${content}`);
      }
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = (node.nodeValue ?? '').trim();
      if (!text) continue;
      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('[lang="ja"], script, style, noscript')) continue;
      if (isHidden(parent)) continue;
      if (jpRe.test(text)) {
        out.push(`[${label}] text: "${text.slice(0, 120)}"`);
      }
    }

    for (const svgText of document.querySelectorAll('svg text')) {
      if (svgText.closest('[lang="ja"]')) continue;
      if (isHidden(svgText)) continue;
      const raw = (svgText.textContent ?? '').trim();
      if (raw && jpRe.test(raw)) {
        out.push(`[${label}] svg text: "${raw.slice(0, 120)}"`);
      }
    }

    for (const el of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
      if (el.closest('[lang="ja"]')) continue;
      if (isHidden(el)) continue;
      for (const attr of ['aria-label', 'placeholder', 'title'] as const) {
        const val = el.getAttribute(attr);
        if (val && jpRe.test(val)) {
          out.push(`[${label}] ${attr}: "${val.slice(0, 120)}"`);
        }
      }
    }

    return out;
  }, contextLabel);
}

export async function setAllSliders(page: Page, mode: 'min' | 'max'): Promise<number> {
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
    await waitForLayout(page);
  }
  return count;
}

export async function inspectSvgs(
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
