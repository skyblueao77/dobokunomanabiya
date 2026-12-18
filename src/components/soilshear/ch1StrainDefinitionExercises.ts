import {
  calculateStrainDefinitions,
  type StrainSignConvention,
} from '../../utils/soilShearPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface SoilShearCh1Preset {
  convention: StrainSignConvention;
  h0Mm: number;
  deltaHMm: number;
}

export function buildSoilShearCh1Exercises(
  applyPreset: (preset: SoilShearCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch1-q1',
      title: t(
        '問1：圧縮正規約に基づく軸ひずみ $\\varepsilon_a$ の符号と値',
        'Q1: Sign & Magnitude of Axial Strain $\\varepsilon_a$ (Compression Positive)'
      ),
      category: t('ひずみの定義・符号規約', 'Strain Definitions & Sign Convention'),
      difficulty: 'basic',
      intentTag: 'sign-boundary',
      statement: t(
        '初期高さ $H_0 = 100$ mm の円柱土供試体を軸方向に圧縮したところ、変形後の高さが $H = 97.5$ mm（$\\Delta H = -2.5$ mm）となった。日本の土質力学標準（圧縮正）における軸ひずみ $\\varepsilon_a$ (%) はいくらか。',
        'A cylindrical soil specimen with initial height $H_0 = 100$ mm is compressed axially to $H = 97.5$ mm ($\\Delta H = -2.5$ mm). Under the Japanese soil mechanics convention (compression positive), what is the axial strain $\\varepsilon_a$ (%)?'
      ),
      kind: 'numeric',
      expectedValue: 2.5,
      tolerance: 0.05,
      unit: '%',
      inputHint: t(
        '縮みを正とする定義式 $\\varepsilon_a = -(H - H_0)/H_0$ に代入して % で答えてください。',
        'Substitute into the compression-positive definition $\\varepsilon_a = -(H - H_0)/H_0$ and enter in %.'
      ),
      hint: t(
        '$H - H_0 = 97.5 - 100 = -2.5$ mm であり、土質力学では先頭にマイナス符号を付けて正の値にします。',
        '$H - H_0 = 97.5 - 100 = -2.5$ mm; soil mechanics adds a leading minus sign so shortening is positive.'
      ),
      steps: [
        {
          label: t('高さ変化量 $\\Delta H = H - H_0$ を求める', 'Compute height change $\\Delta H = H - H_0$'),
          math: '\\Delta H = 97.5 - 100 = -2.5\\text{ mm}',
        },
        {
          label: t('圧縮正の軸ひずみ定義式に代入する', 'Substitute into the compression-positive strain formula'),
          math: '\\varepsilon_a = -\\frac{\\Delta H}{H_0} = -\\frac{-2.5}{100} = +0.025 = +2.5\\%',
        },
      ],
      answerSummary: t(
        '$+2.5$ %（圧縮を正とするため正値）',
        '$+2.5$ % (positive because compression is positive)'
      ),
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          h0Mm: 100,
          deltaHMm: -2.5,
        }),
    },
    {
      id: 'shear-ch1-q2',
      title: t(
        '問2：工学せん断ひずみ $\\gamma$ とテンソルせん断ひずみ $\\varepsilon_{xy}$ の使い分け',
        "Q2: Engineering Shear Strain $\\gamma$ vs. Tensor Shear Strain $\\varepsilon_{xy}$"
      ),
      category: t('せん断ひずみの定義', 'Shear Strain Definitions'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        'せん断弾性係数 $G$ を用いたフックの法則 $\\tau = G\\gamma$、およびモールのひずみ円の縦軸として用いるひずみ量の組み合わせとして正しいものはどれか。',
        "Which pair correctly matches Hooke's law $\\tau = G\\gamma$ and the vertical axis of Mohr's strain circle?"
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            'フックの法則には工学せん断ひずみ $\\gamma$、モールのひずみ円縦軸には $\\gamma/2$（$= \\varepsilon_{xy}$）を用いる',
            "Use engineering shear strain $\\gamma$ in Hooke's law and $\\gamma/2$ ($= \\varepsilon_{xy}$) on Mohr's circle vertical axis"
          ),
        },
        {
          id: 'b',
          label: t(
            'フックの法則にはテンソルせん断ひずみ $\\gamma/2$、モールのひずみ円縦軸には $\\gamma$ を用いる',
            "Use tensor shear strain $\\gamma/2$ in Hooke's law and $\\gamma$ on Mohr's circle vertical axis"
          ),
        },
        {
          id: 'c',
          label: t(
            'フックの法則・モールのひずみ円ともに必ず $2\\gamma$ を用いる',
            "Use $2\\gamma$ in both Hooke's law and Mohr's strain circle"
          ),
        },
        {
          id: 'd',
          label: t(
            '工学せん断ひずみ $\\gamma$ とテンソルせん断ひずみ $\\varepsilon_{xy}$ は常に同じ値である',
            'Engineering shear strain $\\gamma$ and tensor shear strain $\\varepsilon_{xy}$ are always equal'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '2階対称テンソルとしての座標変換規則を応力テンソルと一致させるため、モール円の縦軸はテンソル成分 $\\varepsilon_{xy} = \\gamma/2$ をとります。',
        "To match the second-order tensor transformation rules of stress, Mohr's strain circle uses $\\varepsilon_{xy} = \\gamma/2$ on the vertical axis."
      ),
      steps: [
        {
          label: t(
            '工学せん断ひずみとテンソルせん断ひずみの関係を確認する',
            'Relate engineering shear strain and tensor shear strain'
          ),
          math: '\\gamma_{xy} = \\frac{\\partial u}{\\partial y} + \\frac{\\partial v}{\\partial x},\\qquad \\varepsilon_{xy} = \\frac{1}{2}\\gamma_{xy}',
        },
        {
          label: t(
            '構成式とモールのひずみ円の対応を整理する',
            "Match the constitutive law and Mohr's strain circle"
          ),
          math: t(
            '\\tau_{xy} = G\\gamma_{xy}\\text{（工学ひずみ）},\\qquad \\text{モールひずみ円縦軸} = \\frac{\\gamma}{2} = \\varepsilon_{xy}',
            '\\tau_{xy} = G\\gamma_{xy}\\text{ (eng. strain)},\\qquad \\text{Mohr strain vertical axis} = \\frac{\\gamma}{2} = \\varepsilon_{xy}'
          ),
        },
      ],
      answerSummary: t(
        'フックの法則は工学せん断ひずみ $\\gamma$、モールひずみ円縦軸は $\\gamma/2$（$= \\varepsilon_{xy}$）',
        "Hooke's law uses $\\gamma$; Mohr's strain circle vertical axis uses $\\gamma/2$ ($= \\varepsilon_{xy}$)"
      ),
    },
  ];
}

export function buildSoilShearCh1ParametricTemplates(
  applyPreset: (preset: SoilShearCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'shear-ch1-var-axial',
      label: t('軸ひずみ定義類題', 'Axial Strain Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const h0Mm = pickOne(rng, [80, 100, 120, 150]);
        const deltaMag = randStep(rng, 1.2, 6.0, 0.4);
        const deltaHMm = roundTo(-deltaMag, 2);
        const finalH = roundTo(h0Mm + deltaHMm, 2);
        const res = calculateStrainDefinitions({
          convention: 'compression',
          h0Mm,
          deltaHMm,
          d0Mm: 50,
          deltaDMm: 0.5,
          gammaXYPct: 2.0,
          e0: 0.8,
        });
        const ans = roundTo(res.epsAxialPct, 2);

        return {
          id: 'shear-ch1-var-axial',
          isGenerated: true,
          category: t('類題（圧縮正の軸ひずみ）', 'Variant (Compression-Positive Strain)'),
          difficulty: 'basic',
          intentTag: 'sign-boundary',
          title: t(
            `類題：供試体高さ $H_0 = ${h0Mm}$ mm 圧縮時の軸ひずみ $\\varepsilon_a$`,
            `Variant: Axial Strain $\\varepsilon_a$ for $H_0 = ${h0Mm}$ mm Specimen`
          ),
          statement: t(
            `初期高さ $H_0 = ${h0Mm}$ mm の円柱土供試体を軸方向に圧縮し、変形後の高さが $H = ${finalH}$ mm（$\\Delta H = ${deltaHMm}$ mm）となった。日本の土質力学標準規約（圧縮正）に基づく軸ひずみ $\\varepsilon_a$ (%) を求めよ。`,
            `A cylindrical soil specimen of initial height $H_0 = ${h0Mm}$ mm compresses to $H = ${finalH}$ mm ($\\Delta H = ${deltaHMm}$ mm). Under the Japanese soil mechanics convention (compression positive), compute the axial strain $\\varepsilon_a$ (%).`
          ),
          mathContext: `\\varepsilon_a = -\\frac{H - H_0}{H_0} \\times 100\\;(\\%)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.05,
          unit: '%',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            '土質力学では縮みを正とするため、高さ変化 $\\Delta H = H - H_0 < 0$ にマイナスを掛けて正値（%）にします。',
            'Soil mechanics takes shortening as positive, so negate $\\Delta H = H - H_0 < 0$ and convert to percent.'
          ),
          steps: [
            {
              label: t('圧縮正の定義式に代入して百分率で求める', 'Substitute into compression-positive axial strain definition'),
              math: `\\varepsilon_a = -\\frac{${finalH} - ${h0Mm}}{${h0Mm}} \\times 100 = ${ans}\\text{ \\%}`,
            },
          ],
          answerSummary: `$\\varepsilon_a = ${ans}$ %`,
          onApplyPreset: () =>
            applyPreset({
              convention: 'compression',
              h0Mm,
              deltaHMm,
            }),
        };
      },
    },
  ];
}

