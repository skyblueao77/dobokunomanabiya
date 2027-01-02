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
  deltaDMm?: number;
  gammaXYPct?: number;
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
            'フックの法則・モールのひずみ円ともに必ず $2\\gamma$ を用いる',
            "Use $2\\gamma$ in both Hooke's law and Mohr's strain circle"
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
            'フックの法則には工学せん断ひずみ $\\gamma$、モールのひずみ円縦軸には $\\gamma/2$（$= \\varepsilon_{xy}$）を用いる',
            "Use engineering shear strain $\\gamma$ in Hooke's law and $\\gamma/2$ ($= \\varepsilon_{xy}$) on Mohr's circle vertical axis"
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
      correctChoiceId: 'c',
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
    {
      id: 'shear-ch1-q3',
      title: t(
        '問3：圧縮正規約に基づく円柱供試体の体積ひずみ $\\varepsilon_v$ の算出',
        'Q3: Volumetric Strain $\\varepsilon_v$ (%) of a Cylindrical Specimen (Compression Positive)'
      ),
      category: t('体積ひずみと間隙比変化', 'Volumetric Strain & Void Ratio'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '初期高さ $H_0 = 100$ mm、初期直径 $D_0 = 50$ mm の円柱土供試体（圧縮正）を排水三軸圧縮したところ、高さ変化 $\\Delta H = -4.0$ mm（圧縮）、直径変化 $\\Delta D = +0.5$ mm（側方膨張）が生じた。体積ひずみ $\\varepsilon_v = \\varepsilon_a + 2\\varepsilon_r$（%、圧縮正）を求めよ。',
        'A cylindrical specimen ($H_0 = 100$ mm, $D_0 = 50$ mm, compression positive) undergoes drained compression with $\\Delta H = -4.0$ mm (shortening) and $\\Delta D = +0.5$ mm (radial expansion). Compute volumetric strain $\\varepsilon_v = \\varepsilon_a + 2\\varepsilon_r$ (%, compression positive).'
      ),
      kind: 'numeric',
      expectedValue: 2.0,
      tolerance: 0.05,
      unit: '%',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '圧縮正より軸ひずみ $\\varepsilon_a = -\\Delta H / H_0 = +4.0\\%$、側方ひずみ $\\varepsilon_r = -\\Delta D / D_0 = -1.0\\%$ となります。体積ひずみは $\\varepsilon_v = \\varepsilon_a + 2\\varepsilon_r$ です。',
        'Compression-positive axial strain is $\\varepsilon_a = -\\Delta H / H_0 = +4.0\\%$ and radial strain is $\\varepsilon_r = -\\Delta D / D_0 = -1.0\\%$; add $\\varepsilon_a + 2\\varepsilon_r$.'
      ),
      steps: [
        {
          label: t('軸ひずみと側方ひずみを圧縮正で計算する', 'Compute compression-positive axial and radial strains'),
          math: '\\varepsilon_a = -\\frac{-4.0}{100} = +4.0\\%,\\qquad \\varepsilon_r = -\\frac{+0.5}{50} = -1.0\\%',
        },
        {
          label: t('体積ひずみ $\\varepsilon_v = \\varepsilon_a + 2\\varepsilon_r$ を求める', 'Compute volumetric strain $\\varepsilon_v = \\varepsilon_a + 2\\varepsilon_r$'),
          math: '\\varepsilon_v = 4.0 + 2(-1.0) = +2.0\\%',
        },
      ],
      answerSummary: t('$\\varepsilon_v = +2.0\\%$（体積収縮）', '$\\varepsilon_v = +2.0\\%$ (volumetric contraction)'),
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          h0Mm: 100,
          deltaHMm: -4.0,
          deltaDMm: 0.5,
        }),
    },
    {
      id: 'shear-ch1-q4',
      title: t(
        '問4：非排水条件（$\\varepsilon_v = 0$）における最大せん断ひずみ $\\gamma_{\\max}$',
        'Q4: Maximum Shear Strain $\\gamma_{\\max}$ Under Undrained Incompressibility'
      ),
      category: t('最大せん断ひずみ・非排水関係', 'Max Shear Strain'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        '飽和粘土の非排水三軸圧縮試験（体積ひずみ $\\varepsilon_v = 0$）で初期高さ $H_0 = 100$ mm の供試体が $\\Delta H = -6.0$ mm 圧縮され（$D_0 = 50$ mm, $\\Delta D = +1.5$ mm）、軸ひずみ $\\varepsilon_a = +6.0\\%$・側方ひずみ $\\varepsilon_r = -3.0\\%$ となった。このときの最大せん断ひずみ $\\gamma_{\\max} = \\varepsilon_1 - \\varepsilon_3$（%）を求めよ。',
        'In an undrained triaxial test ($\\varepsilon_v = 0$) with $H_0 = 100$ mm, $\\Delta H = -6.0$ mm, $D_0 = 50$ mm, and $\\Delta D = +1.5$ mm, axial and radial strains are $\\varepsilon_a = +6.0\\%$ and $\\varepsilon_r = -3.0\\%$. Find the maximum shear strain $\\gamma_{\\max} = \\varepsilon_1 - \\varepsilon_3$ (%).'
      ),
      kind: 'numeric',
      expectedValue: 9.0,
      tolerance: 0.1,
      unit: '%',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '非排水（$\\nu = 0.5$）では $\\varepsilon_r = -\\varepsilon_a/2$ より $\\gamma_{\\max} = \\varepsilon_a - \\varepsilon_r = 1.5\\varepsilon_a$ となります。',
        'Under undrained $\\varepsilon_v = 0$, $\\varepsilon_r = -\\varepsilon_a/2$, so $\\gamma_{\\max} = \\varepsilon_a - \\varepsilon_r = 1.5\\varepsilon_a$.'
      ),
      steps: [
        {
          label: t('最大・最小主ひずみ差として $\\gamma_{\\max}$ を算出する', 'Compute $\\gamma_{\\max}$ from principal strain difference'),
          math: '\\gamma_{\\max} = \\varepsilon_1 - \\varepsilon_3 = 6.0 - (-3.0) = 9.0\\%\\quad (= 1.5\\varepsilon_a)',
        },
      ],
      answerSummary: '$\\gamma_{\\max} = 9.0\\%$ ($1.5\\varepsilon_a$)',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          h0Mm: 100,
          deltaHMm: -6.0,
          deltaDMm: 1.5,
          gammaXYPct: 0,
        }),
    },
    {
      id: 'shear-ch1-q5',
      title: t(
        '問5：土質力学（圧縮正）と一般固体力学（引張正）のひずみ・間隙比関係',
        'Q5: Strain Sign Conventions & Void Ratio Relation $\\Delta e$'
      ),
      category: t('符号規約の整理', 'Strain Sign Conventions'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      statement: t(
        '初期高さ $H_0$・初期体積 $V_0$・初期間隙比 $e_0$ の土供試体が圧縮して高さと体積が減少（$\\Delta H < 0, \\Delta V < 0$）したとき、土質力学（圧縮正）と構造・FEM（引張正）の符号の組み合わせとして正しいものはどれか。',
        'When a soil specimen compacts ($\\Delta H < 0$ and $\\Delta V < 0$), which pair correctly captures geotechnical compression-positive vs. continuum tension-positive strains and $\\Delta e$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'tension-positive-geotech',
          label: t(
            '土質力学の圧密試験でも常に伸びを正（$\\varepsilon_v = +\\Delta V/V_0$）と定義するため、沈下時の体積ひずみは負値にする決まりである',
            'Soil consolidation tests always define elongation positive ($\\varepsilon_v = +\\Delta V/V_0$), so settlement gives negative strain'
          ),
        },
        {
          id: 'comp-positive-delta-e',
          label: t(
            '土質力学では $\\varepsilon_a = -\\Delta H/H_0 > 0,\\; \\varepsilon_v = -\\Delta V/V_0 > 0$（$\\Delta e = -(1+e_0)\\varepsilon_v < 0$）、一方引張正 FEM では同じ縮みが負値として出力される',
            'Geotechnical mechanics gives $\\varepsilon_a = -\\Delta H/H_0 > 0$ and $\\varepsilon_v = -\\Delta V/V_0 > 0$ ($\\Delta e = -(1+e_0)\\varepsilon_v < 0$), whereas tension-positive FEM outputs negative values for shortening'
          ),
        },
        {
          id: 'void-ratio-increases',
          label: t(
            '体積圧縮が進むほど間隙比変化は正（$\\Delta e > 0$）となり、間隙が大きくなる',
            'Volumetric compression always increases void ratio ($\\Delta e > 0$)'
          ),
        },
      ],
      correctChoiceId: 'comp-positive-delta-e',
      hint: t(
        '圧縮して背が低くなる（$\\Delta H < 0$）状態をプラスのひずみ・体積収縮と読むのが土質力学の基本であり、同時に間隙は減るので $\\Delta e < 0$ です。',
        'In soil mechanics, shortening ($\\Delta H < 0$) corresponds to positive compressive strain and decreasing voids ($\\Delta e < 0$).'
      ),
      steps: [
        {
          label: t('圧縮正ひずみと間隙比変化式を対比する', 'Verify compression-positive strain and void-ratio equation'),
          math: '\\varepsilon_a^{(\\text{geo})} = -\\frac{\\Delta H}{H_0} > 0,\\quad \\varepsilon_v^{(\\text{geo})} = -\\frac{\\Delta V}{V_0} = -\\frac{\\Delta e}{1 + e_0} > 0',
        },
      ],
      answerSummary: t(
        '土質力学は縮み（$\\Delta H < 0, \\Delta e < 0$）を $\\varepsilon > 0$ と表し、引張正 FEM の出力とは符号が反転する',
        'Geotechnics reports shortening as $\\varepsilon > 0$ with $\\Delta e < 0$, opposite in sign to tension-positive FEM'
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
          inputHint: t('数値を入力', 'Enter a number'),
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

