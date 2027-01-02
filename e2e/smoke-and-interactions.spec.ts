import { expect, test } from './fixtures';
import { openUnitTab, scanPageForJapaneseLeaks, waitForPageReady } from './auditHelpers';

test.describe('Core routes & interactive simulators E2E', () => {
  test('JA and EN roots reload cleanly with zero console/page/CSP errors and valid Cloudflare beacon', async ({
    page,
  }) => {
    const errors: string[] = [];
    await page.addInitScript(() => {
      window.addEventListener('securitypolicyviolation', (e) => {
        console.error(`[csp] ${e.effectiveDirective} blocked ${e.blockedURI}`);
      });
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      errors.push(`[pageerror] ${err.message}`);
    });

    for (const root of ['/', '/en']) {
      await page.goto(root, { waitUntil: 'load' });
      await waitForPageReady(page);
      await page.reload({ waitUntil: 'load' });
      await waitForPageReady(page);
      const beacon = page.locator('script[data-cf-beacon]');
      await expect(beacon).toHaveAttribute('type', 'module');
      await expect(beacon).toHaveAttribute(
        'src',
        'https://static.cloudflareinsights.com/beacon.min.js'
      );
      await expect(beacon).toHaveAttribute(
        'data-cf-beacon',
        '{"token": "c448bcdcaad34f1aabdfe29f53fe7b85"}'
      );
    }

    expect(errors).toEqual([]);
  });

  test('PortalHome keyboard tab navigation, search filter, and dual progress display work', async ({
    page,
  }) => {
    await page.goto('/');
    const allTab = page.getByRole('tab', { name: /すべて/ });
    await allTab.focus();
    await page.keyboard.press('ArrowRight');
    const structuralTab = page.getByRole('tab', { name: /構造力学/ });
    await expect(structuralTab).toBeFocused();
    // Selection by activation: ArrowRight moves focus without switching selection until Enter
    await expect(allTab).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');
    await expect(structuralTab).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/\/subject\/structural$/);

    // Search filters visible published units and slim progress readout stays visible
    await page.getByRole('tab', { name: /すべて/ }).click();
    await expect(page.getByText(/完了.*0\/20.*演習.*0\/270/)).toBeVisible();
    const search = page.getByLabel('単元・キーワード検索');
    await search.fill('ランキン');
    await expect(page.getByText('表示中: 1 件')).toBeVisible();
  });

  test('language switcher preserves route and query params while sharing study progress', async ({
    page,
  }) => {
    await page.goto('/unit/mohr-circle?s1=220', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');

    // Switch to English preserving unit + s1=220 (along with synchronized default params)
    await page.getByRole('link', { name: 'EN (Switch to English)' }).click();
    await expect(page).toHaveURL(/\/en\/unit\/mohr-circle\?.*s1=220/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1#main-content')).toContainText('Mohr');

    // Complete Q1 in English and confirm progress persists when switching back to Japanese
    await openUnitTab(page, 'exercise');
    const q1Input = page.locator('#ans-mohr-q1');
    await q1Input.fill('190');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "Check")]').click();
    await expect(page.locator('#err-mohr-q1')).toContainText('Correct!');

    await page.getByRole('link', { name: '日本語版へ切り替える' }).click();
    await expect(page).toHaveURL(/\/unit\/mohr-circle\?.*s1=220/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByText('演習達成: 1 / 8')).toBeVisible();
  });

  test('BeamDiagramModule supports free numeric typing, presets, URL sync, and auto-graded exercise', async ({
    page,
  }) => {
    await page.goto('/unit/beam-sfd-bmd');
    await expect(page.locator('h1#main-content')).toContainText('単純梁');

    // Verify SliderInput allows typing multi-digit value without mid-keystroke clamping
    const spanInput = page.getByRole('spinbutton', { name: /スパン長/ });
    await spanInput.click();
    await spanInput.fill('10');
    await spanInput.press('Enter');
    await expect(spanInput).toHaveValue('10');
    await expect(page).toHaveURL(/L=10/);

    // Solve Exercise 1 (M_max = 60 kN·m)
    await openUnitTab(page, 'exercise');
    const q1Input = page.locator('#ans-beam-q1');
    await q1Input.fill('60');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-beam-q1')).toContainText('正解です！');
    await expect(page.locator('#err-beam-q1')).toContainText('60');
  });

  test('CantileverBeamModule computes deflection and auto-grades exercises', async ({ page }) => {
    await page.goto('/unit/cantilever-beam');
    await expect(page.locator('h1#main-content')).toContainText('片持ち梁');
    await expect(page.getByText('5.46 mm').first()).toBeVisible();

    await openUnitTab(page, 'exercise');
    const q1Input = page.locator('#ans-cantilever-q1');
    await q1Input.fill('80');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-cantilever-q1')).toContainText('正解です！');
    await expect(page.locator('#err-cantilever-q1')).toContainText('20');
  });

  test('OpenChannelModule SVG stays within viewBox even at extreme maximum dimensions', async ({
    page,
  }) => {
    await page.goto('/unit/open-channel-flow?B=6&h=3&m=2.5&I=0.02&n=0.01');
    await expect(page.locator('h1#main-content')).toContainText('開水路等流');

    const bounds = await page.evaluate(() => {
      const svg = document.querySelector('main svg[role="img"]') as SVGSVGElement | null;
      if (!svg) return null;
      const vb = svg.viewBox.baseVal;
      const poly = svg.querySelector('polyline') as SVGPolylineElement | null;
      if (!poly) return null;
      const bbox = poly.getBBox();
      return {
        vbWidth: vb.width,
        vbHeight: vb.height,
        xMin: bbox.x,
        xMax: bbox.x + bbox.width,
        yMin: bbox.y,
        yMax: bbox.y + bbox.height,
      };
    });

    expect(bounds).not.toBeNull();
    expect(bounds!.xMin).toBeGreaterThanOrEqual(0);
    expect(bounds!.xMax).toBeLessThanOrEqual(bounds!.vbWidth);
    expect(bounds!.yMin).toBeGreaterThanOrEqual(0);
    expect(bounds!.yMax).toBeLessThanOrEqual(bounds!.vbHeight);
  });

  test('SpecificEnergyModule computes Belanger hydraulic jump and auto-grades exercises', async ({
    page,
  }) => {
    await page.goto('/unit/specific-energy-jump');
    await expect(page.locator('h1#main-content')).toContainText('比エネルギー');
    await expect(page.getByText('振動跳水 (Oscillating Jump)')).toBeVisible();

    await openUnitTab(page, 'exercise');
    const q2Input = page.locator('#ans-energy-q2');
    await q2Input.fill('1.24');
    await q2Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-energy-q2')).toContainText('正解です！');
    await expect(page.locator('#err-energy-q2')).toContainText('0.20');

    // Verify flow animation canvas and play/pause toggle (label switches, no aria-pressed)
    await openUnitTab(page, 'sim');
    const profileCanvas = page.locator('canvas.profile-flow-canvas');
    await expect(profileCanvas).toBeVisible();
    const toggleBtn = page.getByRole('button', { name: /水流アニメーションを(一時停止|再生)/ });
    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).not.toHaveAttribute('aria-pressed', /.*/);
    const initialLabel = await toggleBtn.getAttribute('aria-label');
    await toggleBtn.click();
    await expect(toggleBtn).not.toHaveAttribute('aria-label', initialLabel ?? '');
  });

  test('SpecificEnergyModule defaults flow animation to paused under prefers-reduced-motion', async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    try {
      await page.goto('/unit/specific-energy-jump');
      await expect(page.getByRole('button', { name: '水流アニメーションを再生' })).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('FluidEquationsCourseModule switches chapters, auto-grades, and renders EN cleanly', async ({
    page,
  }) => {
    await page.goto('/unit/fluid-equations-laminar');
    await expect(page.locator('h1#main-content')).toContainText('流体の運動方程式と層流');

    await openUnitTab(page, 'exercise');
    const ch1Input = page.locator('#ans-fluid-ch1-q1');
    await ch1Input.fill('4');
    await ch1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-fluid-ch1-q1')).toContainText('正解です！');

    await page.getByRole('tab', { name: /3\. 円管内の層流/ }).click();
    await expect(page).toHaveURL(/ch=3/);
    await expect(page.getByText('ハーゲン・ポアズイユ放物線速度分布')).toBeVisible();

    await page.goto('/en/unit/fluid-equations-laminar?ch=2');
    await expect(page.locator('h1#main-content')).toContainText('Fluid Equations of Motion');
    await expect(page.getByText('Velocity Profile u(y)')).toBeVisible();
  });

  test('ReferencePage converts civil engineering units accurately (JA & EN)', async ({ page }) => {
    await page.goto('/reference');
    await expect(page.locator('h1#main-content')).toContainText('公式チートシート');
    const valInput = page.getByLabel('換算元の数値');
    await valInput.fill('250');
    await expect(page.getByText('0.25', { exact: true })).toBeVisible();

    await page.goto('/en/reference');
    await expect(page.locator('h1#main-content')).toContainText('Formula Cheat Sheet');
    const enValInput = page.getByLabel('Source value');
    await enValInput.fill('250');
    await expect(page.getByText('0.25', { exact: true })).toBeVisible();
  });

  test('RankineEarthModule switches active/passive modes and auto-grades exercises', async ({
    page,
  }) => {
    await page.goto('/unit/rankine-earth-pressure');
    await page.getByRole('button', { name: /受働土圧/ }).click();
    await expect(page.getByRole('heading', { name: /受働土圧分布図/ })).toBeVisible();
    await expect(page).toHaveURL(/mode=passive/);

    await openUnitTab(page, 'exercise');
    const q1Input = page.locator('#ans-rankine-q1');
    await q1Input.fill('48');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-rankine-q1')).toContainText('正解です！');
    await expect(page.locator('#err-rankine-q1')).toContainText('48');
  });

  test('PortalHeader dark mode toggle and native modal <dialog> reset flow work', async ({
    page,
  }) => {
    await page.goto('/unit/mohr-circle');
    // Solve Q1 so progress is non-empty
    await openUnitTab(page, 'exercise');
    const q1Input = page.locator('#ans-mohr-q1');
    await q1Input.fill('190');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('span.font-medium', { hasText: /正解です！/ })).toBeVisible();

    // Open display settings popover
    await page.getByRole('button', { name: '表示設定を開く' }).click();
    await page.getByText('ダークモード').click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');

    // Open reset confirmation native <dialog> and cancel first, then confirm
    await page.getByRole('button', { name: '学習進捗をリセット' }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'キャンセル' })).toBeFocused();
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();

    // Confirm reset
    await page.getByRole('button', { name: '表示設定を開く' }).click();
    await page.getByRole('button', { name: '学習進捗をリセット' }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '進捗をリセットする' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('演習達成: 0 / 8')).toBeVisible();
  });

  test('defaults to light drafting-note theme even under OS dark preference, persists dark toggle on reload, removes header badge, and slims notice bar', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      colorScheme: 'dark',
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    try {
      await page.goto('/', { waitUntil: 'load' });
      await waitForPageReady(page);

      // First visit (empty localStorage) must default to light even if OS prefers dark
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
      expect(await page.evaluate(() => window.localStorage.getItem('color-scheme'))).toBeNull();

      // Header must not display the removed 学習補助 badge
      await expect(page.locator('header .app-notice-badge')).toHaveCount(0);

      // Notice bar must stay on a single slim line (~32px) on desktop with working links
      const noticeBox = await page.locator('aside.app-notice-banner').boundingBox();
      expect(noticeBox).not.toBeNull();
      expect(noticeBox!.height).toBeLessThanOrEqual(40);
      await expect(page.locator('aside.app-notice-banner').getByRole('button', { name: '誤り報告' })).toBeVisible();

      // Switch to dark theme and confirm reload restores it
      await page.getByRole('button', { name: '表示設定を開く' }).click();
      await page.getByText('ダークモード').click();
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
      await page.reload({ waitUntil: 'load' });
      await waitForPageReady(page);
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
      expect(await page.evaluate(() => window.localStorage.getItem('color-scheme'))).toBe('dark');
    } finally {
      await context.close();
    }
  });

  test('polish fixes: light-OS first visit stays light on home & unit pages, settings popover is opaque immediately, Mohr ticks have halo, FEM headings have no skipped numbering, and home descriptions avoid duplicate chapter counts', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      colorScheme: 'light',
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    try {
      // 1. Fresh light-OS visit on home page
      await page.goto('/', { waitUntil: 'load' });
      await waitForPageReady(page);
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
      expect(await page.evaluate(() => window.localStorage.getItem('color-scheme'))).toBeNull();
      const homeTheme = await page.evaluate(() => ({
        colorScheme: getComputedStyle(document.documentElement).colorScheme,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      }));
      expect(homeTheme).toEqual({
        colorScheme: 'light',
        bodyBg: 'rgb(245, 244, 240)',
      });

      // 4. Home course descriptions must not duplicate （全N章）
      const dupJa = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.unit-card-course p')).filter((el) =>
          /全\s*\d+\s*章/.test(el.textContent ?? '')
        ).length
      );
      expect(dupJa).toBe(0);

      // 5. Settings popover must be opaque immediately on open (no opacity fade bleed-through)
      await page.getByRole('button', { name: '表示設定を開く' }).click();
      const popImmediate = await page.evaluate(() => {
        const el = document.querySelector('.settings-popover');
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { opacity: cs.opacity, bg: cs.backgroundColor };
      });
      expect(popImmediate).toEqual({ opacity: '1', bg: 'rgb(253, 253, 252)' });
      await expect(page.locator('input[name="color-scheme-pref"][value="light"]')).toBeChecked();
      await expect(page.locator('input[name="color-scheme-pref"][value="dark"]')).not.toBeChecked();

      // 4b. Check English home descriptions too
      await page.goto('/en', { waitUntil: 'load' });
      await waitForPageReady(page);
      const dupEn = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.unit-card-course p')).filter((el) =>
          /\(\s*\d+\s*chapters?\s*\)/i.test(el.textContent ?? '')
        ).length
      );
      expect(dupEn).toBe(0);

      // 1b & 2. Unit page stays light and Mohr circle tick labels carry halo paint-order
      await page.goto('/unit/mohr-circle', { waitUntil: 'load' });
      await waitForPageReady(page);
      await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
      const tickHaloCheck = await page.evaluate(() => {
        const svg = document.querySelector('svg[role="img"]');
        if (!svg) return { total: 0, withHalo: 0 };
        const texts = Array.from(svg.querySelectorAll('text')).filter((el) =>
          /^-?\d+$/.test((el.textContent ?? '').trim())
        );
        const withHalo = texts.filter(
          (el) =>
            el.getAttribute('paint-order') === 'stroke' &&
            el.getAttribute('stroke') === 'var(--diagram-halo)'
        );
        return { total: texts.length, withHalo: withHalo.length };
      });
      expect(tickHaloCheck.total).toBeGreaterThan(0);
      expect(tickHaloCheck.withHalo).toBe(tickHaloCheck.total);

      // 3. FEM simulator heading must not start with skipped "2. " numbering
      await page.goto('/unit/finite-element-method', { waitUntil: 'load' });
      await waitForPageReady(page);
      await expect(page.locator('h2', { hasText: '線形1D要素の変位補間' })).not.toContainText(/^2\./);
      await openUnitTab(page, 'notes');
      await expect(page.locator('h2', { hasText: '有限要素法 定式化' })).toBeVisible();
      await openUnitTab(page, 'exercise');
      await expect(page.locator('h2', { hasText: '演習問題' })).not.toContainText(/^3\./);
    } finally {
      await context.close();
    }
  });

  test('SoilStrainShearCourseModule supports chapter navigation, interactive toggles, and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/subject/soil');
    await expect(
      page.getByRole('heading', { name: 'ひずみの定義と土のせん断特性（一面・三軸・破壊条件・応力経路）' })
    ).toBeVisible();

    await page.goto('/unit/soil-strain-shear');
    await expect(page.locator('h1#main-content')).toContainText('ひずみの定義と土のせん断特性');

    // Ch1: toggle sign convention and auto-grade Q1 (ε_a = 2.5 %)
    await page.getByRole('button', { name: '構造力学（引張正）' }).click();
    await expect(page.getByText('現在：構造力学規約')).toBeVisible();
    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-shear-ch1-q1');
    await ch1Q1.fill('2.5');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-shear-ch1-q1')).toContainText('正解です！');
    await expect(page.locator('#err-shear-ch1-q1')).toContainText('2.5');

    // Navigate to Ch3 (一面せん断) and Ch4 (三軸せん断)
    await page.getByRole('tab', { name: /3\. 一面せん断/ }).click();
    await expect(page).toHaveURL(/ch=3/);
    await page.getByRole('button', { name: /等体積条件/ }).click();
    await expect(page.getByText(/垂直応力－せん断変位曲線/)).toBeVisible();

    await page.getByRole('tab', { name: /4\. 三軸せん断/ }).click();
    await expect(page).toHaveURL(/ch=4/);
    await openUnitTab(page, 'exercise');
    const ch4Q1 = page.locator('#ans-shear-ch4-q1');
    await ch4Q1.fill('0.75');
    await ch4Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-shear-ch4-q1')).toContainText('正解です！');
    await expect(page.locator('#err-shear-ch4-q1')).toContainText('0.75');

    // Navigate to Ch5 (土の破壊条件) and auto-grade Q1 (M_e = 0.857)
    await page.getByRole('tab', { name: /5\. 土の破壊条件/ }).click();
    await expect(page).toHaveURL(/ch=5/);
    await page.getByRole('button', { name: '伸張頂点一致' }).click();
    await openUnitTab(page, 'exercise');
    const ch5Q1 = page.locator('#ans-shear-ch5-q1');
    await ch5Q1.fill('0.857');
    await ch5Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-shear-ch5-q1')).toContainText('正解です！');

    // Navigate to Ch6 (応力経路とダイレイタンシー) and auto-grade Q1 (q_cv = 200)
    await page.getByRole('tab', { name: /6\. 応力経路とダイレイタンシー/ }).click();
    await expect(page).toHaveURL(/ch=6/);
    await page.getByRole('button', { name: '過圧密・密砂' }).click();
    await openUnitTab(page, 'exercise');
    const ch6Q1 = page.locator('#ans-shear-ch6-q1');
    await ch6Q1.fill('200');
    await ch6Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-shear-ch6-q1')).toContainText('正解です！');
  });

  test('SoilStrainShearCourseModule Ch5/Ch6 render cleanly in EN and at 375px width without overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const url of [
      '/unit/soil-strain-shear?ch=5',
      '/unit/soil-strain-shear?ch=6',
      '/en/unit/soil-strain-shear?ch=5',
      '/en/unit/soil-strain-shear?ch=6',
    ]) {
      await page.goto(url);
      await expect(page.locator('h1#main-content')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow on ${url}`).toBeLessThanOrEqual(1);
      const bodyText = await page.locator('main').innerText();
      // Ensure no raw LaTeX delimiters leaked into visible text
      expect(bodyText, `Raw LaTeX leak on ${url}`).not.toMatch(/\\[a-zA-Z]{2,}/);
      if (url.startsWith('/en/')) {
        expect(bodyText, `Japanese leak on ${url}`).not.toMatch(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/);
      }
    }
  });

  test('GeomechanicsCourseModule supports chapter navigation and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/unit/geomechanics-continuum');
    await expect(page.locator('h1#main-content')).toContainText('地盤の応力と変形');

    await openUnitTab(page, 'exercise');
    const ch1Q2 = page.locator('#ans-ch1-q2');
    await ch1Q2.fill('180');
    await ch1Q2.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-ch1-q2')).toContainText('正解です！');

    await page.getByRole('tab', { name: /2\. コーシーの公式・変換/ }).click();
    await expect(page).toHaveURL(/ch=2/);
  });

  test('LinearProgrammingCourseModule supports chapter navigation and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/unit/lp-optimization');
    await expect(page.locator('h1#main-content')).toContainText('線形計画法');

    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-lp-ch1-q1');
    await ch1Q1.fill('54');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-lp-ch1-q1')).toContainText('正解です！');

    await page.getByRole('tab', { name: /2\. シンプレックス法/ }).click();
    await expect(page).toHaveURL(/ch=2/);
  });

  test('NonlinearProgrammingCourseModule supports chapter navigation and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/unit/nlp-optimization');
    await expect(page.locator('h1#main-content')).toContainText('非線形計画法');

    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-nlp-ch1-q1');
    await ch1Q1.fill('5');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-nlp-ch1-q1')).toContainText('正解です！');

    await page.getByRole('tab', { name: /2\. 狭義凸性と感度分析/ }).click();
    await expect(page).toHaveURL(/ch=2/);
  });

  test('StructuralEnergyCourseModule supports chapter navigation, modes, and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/unit/structural-energy-influence');
    await expect(page.locator('h1#main-content')).toContainText('エネルギー法と影響線');

    // Ch1 Q1: RA = 30 kN
    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-energy-ch1-q1');
    await ch1Q1.fill('30');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-energy-ch1-q1')).toContainText('正解です！');

    // Ch2 tab + Q1: 80 mm
    await page.getByRole('tab', { name: /2\. 弾性体の仮想仕事/ }).click();
    await expect(page).toHaveURL(/ch=2/);
    await openUnitTab(page, 'exercise');
    const ch2Q1 = page.locator('#ans-energy-ch2-q1');
    await ch2Q1.fill('80');
    await ch2Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-energy-ch2-q1')).toContainText('正解です！');

    // Ch3 tab + Q2: 120 kN·m
    await page.getByRole('tab', { name: /3\. 相反定理と影響線/ }).click();
    await expect(page).toHaveURL(/ch=3/);
    await openUnitTab(page, 'exercise');
    const ch3Q2 = page.locator('#ans-energy-ch3-q2');
    await ch3Q2.fill('120');
    await ch3Q2.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-energy-ch3-q2')).toContainText('正解です！');

    // Ch4 tab + Q1: 36 kN
    await page.getByRole('tab', { name: /4\. カステリアーノの定理・最小仕事/ }).click();
    await expect(page).toHaveURL(/ch=4/);
    await openUnitTab(page, 'exercise');
    const ch4Q1 = page.locator('#ans-energy-ch4-q1');
    await ch4Q1.fill('36');
    await ch4Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-energy-ch4-q1')).toContainText('正解です！');
  });

  test('Matrix Structural Analysis standalone unit solves stiffness exercise and toggles models', async ({
    page,
  }) => {
    await page.goto('/unit/matrix-structural-analysis', { waitUntil: 'networkidle' });
    await expect(page.locator('h1#main-content')).toContainText('マトリックス構造力学');

    await openUnitTab(page, 'exercise');
    const mq1 = page.locator('#ans-matrix-q1');
    await mq1.fill('0.6');
    await mq1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-matrix-q1')).toContainText('正解です！');

    await openUnitTab(page, 'sim');
    await page.getByRole('button', { name: '2次元2部材トラス (6×6)' }).click();
    await expect(page.locator('svg[role="img"]')).toBeVisible();
    await page.getByRole('button', { name: '2要素 梁 (Hermite 6×6)' }).click();
    await expect(page.locator('svg[role="img"]')).toBeVisible();
  });

  test('Finite Element Method course handles all 4 chapters, Excel formula toggle, and exercises', async ({
    page,
  }) => {
    await page.goto('/unit/finite-element-method', { waitUntil: 'networkidle' });
    await expect(page.locator('h1#main-content')).toContainText('有限要素法');

    await openUnitTab(page, 'exercise');
    const ch1Q1 = page.locator('#ans-fem-ch1-q1');
    await ch1Q1.fill('0.75');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-fem-ch1-q1')).toContainText('正解です！');

    await page.getByRole('tab', { name: /2\. Excel 有限要素法/ }).click();
    await expect(page).toHaveURL(/ch=2/);
    await page.getByRole('button', { name: '数式表示 (=fx)' }).click();
    await expect(page.locator('table code').first()).toContainText('=');
    await openUnitTab(page, 'exercise');
    const ch2Q1 = page.locator('#ans-fem-ch2-q1');
    await ch2Q1.fill('0.35');
    await ch2Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-fem-ch2-q1')).toContainText('正解です！');

    await page.getByRole('tab', { name: /3\. FEM計算のポイント/ }).click();
    await expect(page).toHaveURL(/ch=3/);
    await expect(page.locator('table.responsive-data-table')).toBeVisible();

    await page.getByRole('tab', { name: /4\. 平面弾性問題/ }).click();
    await expect(page).toHaveURL(/ch=4/);
    await openUnitTab(page, 'exercise');
    const ch4Q1 = page.locator('#ans-fem-ch4-q1');
    await ch4Q1.fill('25');
    await ch4Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-fem-ch4-q1')).toContainText('正解です！');
  });

  test('Feedback dialog submits unit requests from home and parameter-aware error reports from simulator pages', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: '単元をリクエスト' }).click();

    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /使いやすさ改善・単元リクエスト/ })).toBeChecked();
    await dialog.getByLabel(/詳細内容/).fill('コンクリート工学の曲げ強度計算シミュレーターを追加してほしいです。');
    await dialog.getByRole('button', { name: '匿名で送信する' }).click();
    await expect(dialog.getByText('送っていただきありがとうございます')).toBeVisible();
    await dialog.getByRole('button', { name: '元の画面に戻る' }).click();
    await expect(dialog).toBeHidden();

    // Verify simulator page captures URL parameters into feedback context
    await page.goto('/unit/rankine-earth-pressure?H=7&mode=passive', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'その他の操作' }).click();
    await page.getByRole('button', { name: '誤り・改善を報告' }).first().click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('code')).toContainText('/unit/rankine-earth-pressure?');
    await expect(dialog.locator('code')).toContainText('H=7');
    await expect(dialog.locator('code')).toContainText('mode=passive');
    await dialog.getByLabel(/該当箇所/).fill('受働土圧係数 Kp');
    await dialog.getByLabel(/詳細内容/).fill('表示されている途中式の符号を確認したいです。');
    await dialog.getByRole('button', { name: '匿名で送信する' }).click();
    await expect(dialog.getByText('送っていただきありがとうございます')).toBeVisible();
  });

  test('English PortalHome search, tabs, and FeedbackDialog submission work', async ({ page }) => {
    await page.goto('/en', { waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: /All \(20\)/ }).click();
    const search = page.getByLabel('Search units and keywords');
    await search.fill('Rankine');
    await expect(page.getByText(/Showing\s+1\s+unit/)).toBeVisible();

    await page.getByRole('button', { name: 'Request unit' }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel(/Details/)
      .fill('Please consider adding a structural dynamics modal analysis simulator.');
    await dialog.getByRole('button', { name: 'Submit Anonymously' }).click();
    await expect(dialog.getByText('Thanks for the report')).toBeVisible();
    await dialog.getByRole('button', { name: 'Return to page' }).click();
    await expect(dialog).toBeHidden();
  });

  test('zero Japanese text leaks in English Display Settings popover and FeedbackDialog', async ({
    page,
  }) => {
    const leaks: string[] = [];

    await page.goto('/en', { waitUntil: 'load' });
    await waitForPageReady(page);
    await page.getByRole('button', { name: 'Open display settings' }).click();
    await expect(page.getByText('Display & Data')).toBeVisible();
    leaks.push(...(await scanPageForJapaneseLeaks(page, '/en [settings popover]')));
    await page.getByRole('button', { name: 'Open display settings' }).click();

    await page.getByRole('button', { name: 'Report error', exact: true }).first().click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    leaks.push(...(await scanPageForJapaneseLeaks(page, '/en [feedback dialog]')));

    expect(leaks, `Japanese text leaked onto /en:\n${leaks.slice(0, 50).join('\n')}`).toEqual([]);
  });

  test('legacy hash redirect preserves query parameters in PortalHeader locale link', async ({
    page,
  }) => {
    await page.goto('/#/unit/beam-sfd-bmd?L=8&P=30&a=2&w=5');
    await expect(page).toHaveURL(/\/unit\/beam-sfd-bmd\?L=8&P=30&a=2&w=5$/);
    await expect(page.locator('header a[lang="en"]')).toHaveAttribute(
      'href',
      '/en/unit/beam-sfd-bmd?L=8&P=30&a=2&w=5'
    );
  });

  test('PortalHeader settings error boundary contains chunk load failure without unmounting the unit', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('dobokunomanabiya-chunk-reload-ts', String(Date.now()));
    });

    const settingsChunkPattern = '**/assets/PortalSettingsPanel-*.js';
    await page.route(settingsChunkPattern, (route) => route.abort('failed'));

    await page.goto('/unit/beam-sfd-bmd');
    const unitHeading = page.locator('h1#main-content');
    await expect(unitHeading).toBeVisible();

    await page.getByRole('button', { name: '表示設定を開く' }).click();
    await expect(page.getByRole('alert')).toContainText('設定パネルの読み込みに失敗しました');
    await expect(unitHeading).toBeVisible();

    await page.unroute(settingsChunkPattern);
    await page.getByRole('button', { name: '再試行' }).click();
    await expect(page.getByText('表示テーマ設定')).toBeVisible();
  });

  test('supports full-width numeric/minus normalization, filter toolbar, and seeded parametric drill without storage pollution', async ({
    page,
  }) => {
    // 1. Full-width digits normalization and toolbar filtering on beam unit
    await page.goto('/unit/beam-sfd-bmd');
    await expect(page.locator('h1#main-content')).toContainText('単純梁');

    await openUnitTab(page, 'exercise');
    const beamQ1 = page.locator('#ans-beam-q1');
    await beamQ1.fill('６０');
    await beamQ1.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-beam-q1')).toContainText('正解です！');
    await expect(page).toHaveURL(/tab=exercise/);

    const toolbar = page.getByRole('toolbar', { name: '演習問題の絞り込み' });
    await expect(toolbar).toBeVisible();
    await toolbar.getByRole('button', { name: '基礎' }).click();
    await expect(toolbar.getByRole('button', { name: '基礎' })).toHaveAttribute('aria-pressed', 'true');
    await toolbar.getByRole('button', { name: 'すべて' }).click();

    await page.reload();
    const toolbarAfterReload = page.getByRole('toolbar', { name: '演習問題の絞り込み' });
    await toolbarAfterReload.getByRole('button', { name: '未解答のみ' }).click();
    await expect(page.locator('#ans-beam-q1')).toHaveCount(0);
    await toolbarAfterReload.getByRole('button', { name: '未解答のみ' }).click();
    await expect(page.locator('#ans-beam-q1')).toBeVisible();

    // 2. Full-width minus + period normalization on signed stress transform exercise
    await page.goto('/unit/geomechanics-continuum?ch=2');
    await openUnitTab(page, 'exercise');
    const ch2Q2 = page.locator('#ans-ch2-q2');
    await ch2Q2.fill('−１９．６４');
    await ch2Q2.locator('xpath=ancestor::div[1]//button[contains(., "解答する")]').click();
    await expect(page.locator('#err-ch2-q2')).toContainText('正解です！');

    // 3. Seeded parametric drill flow & non-pollution of dobokunomanabiya-progress-v2
    await page.evaluate(() => localStorage.removeItem('dobokunomanabiya-progress-v2'));
    await page.goto('/unit/beam-sfd-bmd?gen=beam-var-mmax&seed=101');
    const card = page.locator('#parametric-drill-section');
    await expect(card).toContainText('Seed #101');

    const initialStorage = await page.evaluate(() =>
      localStorage.getItem('dobokunomanabiya-progress-v2')
    );

    const stmtText = await card.innerText();
    const matchL = stmtText.match(/L\s*=\s*([0-9.]+)/);
    const matchA = stmtText.match(/a\s*=\s*([0-9.]+)/);
    const matchP = stmtText.match(/P\s*=\s*([0-9.]+)/);
    const matchW = stmtText.match(/w\s*=\s*([0-9.]+)/);
    expect(matchL && matchA && matchP && matchW).toBeTruthy();

    const L = Number(matchL![1]);
    const a = Number(matchA![1]);
    const P = Number(matchP![1]);
    const w = Number(matchW![1]);
    const ra = (P * (L - a)) / L + (w * L) / 2;
    let mMax = 0;
    for (let i = 0; i <= 2000; i++) {
      const x = (L * i) / 2000;
      const m = ra * x - 0.5 * w * x * x - (x > a ? P * (x - a) : 0);
      if (m > mMax) mMax = m;
    }

    const drillInput = card.getByRole('textbox');
    await drillInput.fill(mMax.toFixed(2));
    await card.getByRole('button', { name: '解答する' }).click();
    await expect(card).toContainText('正解です！');
    await expect(page.getByTestId('parametric-session-score')).toContainText('1 / 1');

    const afterSolveStorage = await page.evaluate(() =>
      localStorage.getItem('dobokunomanabiya-progress-v2')
    );
    expect(afterSolveStorage).toBe(initialStorage);
    if (afterSolveStorage) {
      expect(afterSolveStorage).not.toContain('beam-var-mmax');
    }

    await card.getByRole('button', { name: '別の数値で類題を生成' }).click();
    await expect(card).not.toContainText('Seed #101');
  });

  test('HelpDialog consolidates FAQ accordion and /reference link while keeping home feedback card', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('#formula-reference-heading')).toHaveCount(0);
    await expect(page.locator('#portal-faq-heading')).toHaveCount(0);
    await expect(page.locator('#portal-feedback-heading')).toBeVisible();

    // Open HelpDialog from header button (JA)
    await page.getByRole('button', { name: 'ヘルプ・よくある質問を開く' }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2, name: /ヘルプ・よくある質問/ })).toBeVisible();

    // FAQ items start collapsed; toggle individual and expand/collapse all
    const items = dialog.locator('details');
    await expect(items).toHaveCount(8);
    await expect(items.first()).not.toHaveAttribute('open', '');
    await items.first().locator('summary').click();
    await expect(items.first()).toHaveAttribute('open', '');

    const toggleAllBtn = dialog.getByRole('button', { name: 'すべて展開' });
    await toggleAllBtn.click();
    await expect(dialog.getByRole('button', { name: 'すべて折りたたむ' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await expect(items.nth(7)).toHaveAttribute('open', '');

    await dialog.getByRole('button', { name: 'すべて折りたたむ' }).click();
    await expect(items.first()).not.toHaveAttribute('open', '');

    // Navigate to /reference via the single consolidated link
    await dialog.getByRole('link', { name: /公式チートシート・単位換算/ }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/reference$/);
    await expect(page.locator('h1#main-content')).toContainText('公式チートシート');

    // EN route also exposes HelpDialog and omits home FAQPage JSON-LD
    await page.goto('/en');
    await expect(page.locator('#formula-reference-heading')).toHaveCount(0);
    await expect(page.locator('#portal-faq-heading')).toHaveCount(0);
    await expect(page.locator('#portal-feedback-heading')).toBeVisible();
    await page.getByRole('button', { name: 'Open help and FAQ' }).click();
    await expect(dialog.getByRole('heading', { level: 2, name: /Help & FAQ/ })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close help' }).click();
    await expect(dialog).toBeHidden();

    // Header feedback button beside Help opens FeedbackDialog (EN & JA)
    await page.getByRole('button', { name: 'Open feedback and error report' }).click();
    await expect(dialog.getByRole('heading', { level: 2, name: /Report Error/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // JSON-LD on / omits FAQPage
    await page.goto('/');
    await page.getByRole('button', { name: '誤り報告・ご意見を開く' }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    const ldJson = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(ldJson).not.toContain('"@type":"FAQPage"');
    expect(ldJson).not.toContain('"@type": "FAQPage"');
  });

  test('Phase 2: 3-tab unit layout, keyboard navigation, URL deep links, overflow menu, mobile 375px, and Simulator <-> Exercise roundtrip', async ({
    page,
  }) => {
    // 1. Default opens Simulator tab with visible diagram & inputs
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/unit/beam-sfd-bmd', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/beam-sfd-bmd');
    const simTab = page.getByRole('tab', { name: 'シミュレーター' });
    const notesTab = page.getByRole('tab', { name: '要点・仮定' });
    const exTab = page.getByRole('tab', { name: /^演習 \(/ });
    await expect(simTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.simulator-stage svg[role="img"]').first()).toBeVisible();

    // 2. WAI-ARIA keyboard tab switching (ArrowRight, ArrowRight, Home, End)
    await simTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(notesTab).toHaveAttribute('aria-selected', 'true');
    await expect(notesTab).toBeFocused();
    await expect(page.getByText('基本仮定と適用限界')).toBeVisible();
    await expect(page).toHaveURL(/tab=notes/);

    await page.keyboard.press('End');
    await expect(exTab).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/tab=exercise/);

    await page.keyboard.press('Home');
    await expect(simTab).toHaveAttribute('aria-selected', 'true');

    // 3. Consolidated header overflow menu (⋯) contains copy link, reset, and report error
    await page.getByRole('button', { name: 'その他の操作' }).click();
    await expect(page.getByRole('button', { name: '条件リンクをコピー' })).toBeVisible();
    await expect(page.getByRole('button', { name: '初期値に戻す' })).toBeVisible();
    await expect(page.getByRole('button', { name: '誤り・改善を報告' })).toBeVisible();
    await page.keyboard.press('Escape');

    // 4. Exercise -> "シミュレーターで試す" -> preset applied -> "← 演習の問Xに戻る"
    await exTab.click();
    const q1Card = page.locator('#exercise-beam-q1');
    await expect(q1Card).toBeVisible();
    await q1Card.getByRole('button', { name: 'シミュレーターで試す' }).click();
    await expect(simTab).toHaveAttribute('aria-selected', 'true');
    const returnBtn = page.getByRole('button', { name: /演習の問1に戻る/ });
    await expect(returnBtn).toBeVisible();
    await returnBtn.click();
    await expect(exTab).toHaveAttribute('aria-selected', 'true');
    await expect(q1Card).toBeVisible();
    await expect(returnBtn).toBeHidden();

    // 5. Direct URL parameters: ?ex= opens exercise tab, ?tab=notes opens notes, ?L=8&P=30 opens sim
    await page.goto('/unit/beam-sfd-bmd?ex=beam-q3', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/beam-sfd-bmd');
    await expect(page.getByRole('tab', { name: /^演習 \(/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#exercise-beam-q3')).toBeVisible();

    await page.goto('/unit/beam-sfd-bmd?tab=notes', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/beam-sfd-bmd');
    await expect(page.getByRole('tab', { name: '要点・仮定' })).toHaveAttribute('aria-selected', 'true');

    await page.goto('/unit/beam-sfd-bmd?L=8&P=30&a=2&w=5', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/beam-sfd-bmd');
    await expect(page.getByRole('tab', { name: 'シミュレーター' })).toHaveAttribute('aria-selected', 'true');

    // 6. 375px mobile width: zero horizontal overflow on standalone and course units
    await page.setViewportSize({ width: 375, height: 812 });
    for (const route of ['/unit/beam-sfd-bmd', '/unit/soil-consolidation', '/en/unit/mohr-circle']) {
      await page.goto(route, { waitUntil: 'load' });
      await waitForPageReady(page, route);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth, `overflow on ${route} at 375px`).toBeLessThanOrEqual(
        overflow.innerWidth
      );
    }
  });

  test('Phase 3: textbook syllabus TOC, 3 hero shortcuts, collapsed filters, priority request prefill, sub-TOC links, and pitfall tips', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);

    // 1. 3 purpose-based hero shortcuts + slim progress readout
    await expect(page.getByRole('link', { name: '図を動かして検算する' })).toBeVisible();
    await expect(page.getByRole('link', { name: '演習・間違えた問題を解く' })).toBeVisible();
    await expect(page.getByRole('link', { name: '公式・単位をすぐ引く' })).toBeVisible();
    await expect(page.getByText(/完了.*0\/20.*演習.*0\/270/)).toBeVisible();

    // 2. Advanced filters collapsed by default, open in 1 click
    const filterToggle = page.getByRole('button', { name: '絞り込み・並び順' });
    await expect(filterToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('button', { name: '未完了のみ' })).toBeHidden();
    await filterToggle.click();
    await expect(filterToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: '未完了のみ' })).toBeVisible();
    await page.getByRole('button', { name: '未完了のみ' }).click();
    await expect(page.locator('[data-syllabus-status="planned"]')).toHaveCount(0);
    await expect(page.locator('[data-syllabus-status="published"]')).toHaveCount(20);
    await page.getByRole('button', { name: 'リセット' }).click();

    // 3. Published vs planned counts match 4-subject syllabus (20 + 13 = 33)
    await expect(page.locator('[data-syllabus-status="published"]')).toHaveCount(20);
    await expect(page.locator('[data-syllabus-status="planned"]')).toHaveCount(13);

    // 4. Direct search prioritizes published over planned
    const search = page.getByLabel('単元・キーワード検索');
    await search.fill('座屈');
    await expect(page.getByText('表示中: 0 件')).toBeVisible();
    await expect(page.locator('[data-syllabus-status="planned"]').first()).toContainText('柱の座屈と安定解析');
    await search.fill('');

    // 5. Planned row "優先リクエスト" opens FeedbackDialog prefilled with topic
    await page.getByRole('link', { name: /優先リクエスト：断面諸量と梁の応力/ }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /使いやすさ改善・単元リクエスト/ })).toBeChecked();
    await expect(dialog.getByLabel(/該当箇所/)).toHaveValue('断面諸量と梁の応力');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // 6. Direct URL query prefill opens FeedbackDialog prefilled
    await page.goto('/?feedback=request&topic=%E9%9D%99%E6%B0%B4%E5%8A%9B%E5%AD%A6', { waitUntil: 'load' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel(/該当箇所/)).toHaveValue('静水力学');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // 7. Published row "演習" goes straight to Exercise tab; "図で試す" goes to Simulator tab
    await page.getByRole('link', { name: /演習 0\/8（単純梁の SFD・BMD 解析）/ }).click();
    await expect(page).toHaveURL(/\/unit\/beam-sfd-bmd\?tab=exercise$/);
    await expect(page.getByRole('tab', { name: /^演習 \(/ })).toHaveAttribute('aria-selected', 'true');

    // 8. Pitfall tip visible in Notes & assumptions tab (JA & EN)
    await openUnitTab(page, 'notes');
    await expect(page.locator('[data-pitfall-tip="beam-sfd-bmd"]')).toBeVisible();
    await page.goto('/en/unit/mohr-circle?tab=notes', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/mohr-circle');
    await expect(page.locator('[data-pitfall-tip="mohr-circle"]')).toContainText('compression-positive');

    // 9. Sub-TOC chapter link jumps straight to ?ch=N
    await page.goto('/', { waitUntil: 'load' });
    await waitForPageReady(page);
    await page.getByRole('link', { name: /Excel 有限要素法/ }).click();
    await expect(page).toHaveURL(/\/unit\/finite-element-method\?ch=2$/);
    await expect(page.getByRole('tab', { name: /2\. Excel 有限要素法/ })).toHaveAttribute('aria-selected', 'true');
  });

  test('new courses (indeterminate-structures & bernoulli-momentum), parametric return bar, and FeedbackDialog public disclosure', async ({
    page,
  }) => {
    // 1. Indeterminate structures Ch.1 -> Ch.2 -> Ch.3 (Hardy Cross table) & EN leak scan
    await page.goto('/unit/indeterminate-structures', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/indeterminate-structures');
    await expect(page.locator('h1#main-content')).toContainText('不静定構造物');
    await page.getByRole('tab', { name: /2\. たわみ角法/ }).click();
    await expect(page.getByRole('heading', { name: /2スパン連続梁と BMD/ })).toBeVisible();
    await page.getByRole('tab', { name: /3\. 固定モーメント法/ }).click();
    await expect(page.getByRole('heading', { name: /固定モーメント分配表/ })).toBeVisible();
    await page.goto('/en/unit/indeterminate-structures', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/indeterminate-structures');
    expect(await scanPageForJapaneseLeaks(page, '/en/unit/indeterminate-structures')).toEqual([]);

    // 2. Bernoulli & momentum Ch.1 cavitation alert -> Ch.2 -> Ch.3 & EN leak scan
    await page.goto('/unit/bernoulli-momentum', { waitUntil: 'load' });
    await waitForPageReady(page, '/unit/bernoulli-momentum');
    await page.getByRole('button', { name: /キャビテーション/ }).click();
    await expect(page.getByRole('alert')).toContainText('キャビテーション');
    await page.getByRole('tab', { name: /2\. オリフィス/ }).click();
    await expect(page.getByRole('button', { name: '急拡大' })).toBeVisible();
    await page.getByRole('tab', { name: /3\. 運動量方程式/ }).click();
    await expect(page.getByRole('button', { name: '自由噴流' })).toBeVisible();
    await page.goto('/en/unit/bernoulli-momentum', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/bernoulli-momentum');
    expect(await scanPageForJapaneseLeaks(page, '/en/unit/bernoulli-momentum')).toEqual([]);

    // 3. ParametricExerciseSection "Simulate with these values" switches tab and displays UnitReturnBar
    await page.goto('/en/unit/beam-sfd-bmd?tab=exercise', { waitUntil: 'load' });
    await waitForPageReady(page, '/en/unit/beam-sfd-bmd');
    const drillSection = page.locator('#parametric-drill-section');
    await expect(drillSection).toBeVisible();
    await drillSection.getByRole('button', { name: /Load into Simulator/i }).first().click();
    await expect(page.getByRole('tab', { name: /^Simulator$/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: /Back to drill/i })).toBeVisible();

    // 4. FeedbackDialog discloses public GitHub Issues publication
    await page.getByRole('button', { name: 'Open feedback and error report' }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/github\.com\/skyblueao77\/dobokunomanabiya\/issues/i);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});
