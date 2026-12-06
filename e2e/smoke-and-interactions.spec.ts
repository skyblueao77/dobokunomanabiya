import { expect, test } from '@playwright/test';
import { CORE_ROUTES } from './routes';

test.describe('Core routes & interactive simulators E2E', () => {
  test(`all ${CORE_ROUTES.length} routes render cleanly with zero console, page, or CSP errors`, async ({ page }) => {
    test.setTimeout(90_000);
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

    for (const route of CORE_ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('h1#main-content')).toBeVisible();
    }
    // Verify reload also runs cleanly with zero CSP/runtime errors
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('h1#main-content')).toBeVisible();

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

    // Search filters visible cards
    await page.getByRole('tab', { name: /すべて/ }).click();
    const search = page.getByLabel('単元・キーワード検索');
    await search.fill('ランキン');
    await expect(page.getByText('表示中の単元：1 件')).toBeVisible();
    await expect(page.getByText(/演習問題達成/)).toBeVisible();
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
    const q1Input = page.locator('#ans-beam-q1');
    await q1Input.fill('60');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
    await expect(page.locator('#err-beam-q1')).toContainText('正解です！');
    await expect(page.locator('#err-beam-q1')).toContainText('60');
  });

  test('CantileverBeamModule computes deflection and auto-grades exercises', async ({ page }) => {
    await page.goto('/unit/cantilever-beam');
    await expect(page.locator('h1#main-content')).toContainText('片持ち梁');
    await expect(page.getByText('5.46 mm').first()).toBeVisible();

    const q1Input = page.locator('#ans-cantilever-q1');
    await q1Input.fill('80');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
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

    const q2Input = page.locator('#ans-energy-q2');
    await q2Input.fill('1.24');
    await q2Input.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
    await expect(page.locator('#err-energy-q2')).toContainText('正解です！');
    await expect(page.locator('#err-energy-q2')).toContainText('0.20');
  });

  test('ReferencePage converts civil engineering units accurately', async ({ page }) => {
    await page.goto('/reference');
    await expect(page.locator('h1#main-content')).toContainText('公式チートシート');
    const valInput = page.getByLabel('換算元の数値');
    await valInput.fill('250');
    await expect(page.getByText('0.25', { exact: true })).toBeVisible();
  });

  test('RankineEarthModule switches active/passive modes and auto-grades exercises', async ({
    page,
  }) => {
    await page.goto('/unit/rankine-earth-pressure');
    await page.getByRole('button', { name: /受働土圧/ }).click();
    await expect(page.getByRole('heading', { name: /受働土圧分布図/ })).toBeVisible();
    await expect(page).toHaveURL(/mode=passive/);

    const q1Input = page.locator('#ans-rankine-q1');
    await q1Input.fill('48');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
    await expect(page.locator('#err-rankine-q1')).toContainText('正解です！');
    await expect(page.locator('#err-rankine-q1')).toContainText('48');
  });

  test('PortalHeader dark mode toggle and native modal <dialog> reset flow work', async ({
    page,
  }) => {
    await page.goto('/unit/mohr-circle');
    // Solve Q1 so progress is non-empty
    const q1Input = page.locator('#ans-mohr-q1');
    await q1Input.fill('190');
    await q1Input.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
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
    await expect(page.getByText('演習達成: 0 / 3')).toBeVisible();
  });

  test('SoilStrainShearCourseModule supports chapter navigation, interactive toggles, and auto-graded exercises', async ({
    page,
  }) => {
    await page.goto('/subject/soil');
    await expect(
      page.getByRole('heading', { name: 'ひずみの定義と土のせん断特性（一面せん断・三軸試験）' })
    ).toBeVisible();

    await page.goto('/unit/soil-strain-shear');
    await expect(page.locator('h1#main-content')).toContainText('ひずみの定義と土のせん断特性');

    // Ch1: toggle sign convention and auto-grade Q1 (ε_a = 2.5 %)
    await page.getByRole('button', { name: '構造力学（引張正）' }).click();
    await expect(page.getByText('現在：構造力学規約')).toBeVisible();
    const ch1Q1 = page.locator('#ans-shear-ch1-q1');
    await ch1Q1.fill('2.5');
    await ch1Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
    await expect(page.locator('#err-shear-ch1-q1')).toContainText('正解です！');
    await expect(page.locator('#err-shear-ch1-q1')).toContainText('2.5');

    // Navigate to Ch3 (一面せん断) and Ch4 (三軸せん断)
    await page.getByRole('tab', { name: /3\. 一面せん断/ }).click();
    await expect(page).toHaveURL(/ch=3/);
    await page.getByRole('button', { name: /等体積条件/ }).click();
    await expect(page.getByText(/垂直応力－せん断変位曲線/)).toBeVisible();

    await page.getByRole('tab', { name: /4\. 三軸せん断/ }).click();
    await expect(page).toHaveURL(/ch=4/);
    const ch4Q1 = page.locator('#ans-shear-ch4-q1');
    await ch4Q1.fill('0.75');
    await ch4Q1.locator('xpath=ancestor::div[1]//button[contains(., "解答を判定")]').click();
    await expect(page.locator('#err-shear-ch4-q1')).toContainText('正解です！');
    await expect(page.locator('#err-shear-ch4-q1')).toContainText('0.75');
  });

  test('Feedback dialog submits unit requests from home and parameter-aware error reports from simulator pages', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: '新しい単元をリクエスト' }).click();

    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /使いやすさ改善・単元リクエスト/ })).toBeChecked();
    await dialog.getByLabel(/詳細内容/).fill('コンクリート工学の曲げ強度計算シミュレーターを追加してほしいです。');
    await dialog.getByRole('button', { name: '匿名で送信する' }).click();
    await expect(dialog.getByText('ご報告ありがとうございました！')).toBeVisible();
    await dialog.getByRole('button', { name: '学習画面に戻る' }).click();
    await expect(dialog).toBeHidden();

    // Verify simulator page captures URL parameters into feedback context
    await page.goto('/unit/rankine-earth-pressure?H=7&mode=passive', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: '誤り・改善を報告' }).first().click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('code')).toContainText('/unit/rankine-earth-pressure?');
    await expect(dialog.locator('code')).toContainText('H=7');
    await expect(dialog.locator('code')).toContainText('mode=passive');
    await dialog.getByLabel(/該当箇所/).fill('受働土圧係数 Kp');
    await dialog.getByLabel(/詳細内容/).fill('表示されている途中式の符号を確認したいです。');
    await dialog.getByRole('button', { name: '匿名で送信する' }).click();
    await expect(dialog.getByText('ご報告ありがとうございました！')).toBeVisible();
  });
});
