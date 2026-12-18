import type { DeformationMode } from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface Ch6DeformationPreset {
  eMpa: number;
  nu: number;
  mode: DeformationMode;
  dSigmaZ: number;
}

export function buildCh6ElasticDeformationExercises(
  applyPreset: (preset: Ch6DeformationPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch6-q1',
      title: t(
        '問1：一次元圧密（$K_0$ 拘束条件）における水平応力増分 $\\Delta\\sigma_x$',
        'Q1: Horizontal Stress Increment $\\Delta\\sigma_x$ Under 1D Constrained ($K_0$) Loading'
      ),
      category: t('一般化フックの法則・$K_0$', "Generalized Hooke's Law & $K_0$"),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'ポアソン比 $\\nu = 0.25$、ヤング率 $E = 20$ MPa の等方弾性地盤が側方変位拘束状態（$\\varepsilon_x = \\varepsilon_y = 0$）にある。鉛直応力増分 $\\Delta\\sigma_z = 120$ kPa が作用したときに生じる水平応力増分 $\\Delta\\sigma_x$ ($= \\Delta\\sigma_y$) を求めよ。',
        'An isotropic elastic soil with Poisson’s ratio $\\nu = 0.25$ and Young’s modulus $E = 20$ MPa is under lateral confinement ($\\varepsilon_x = \\varepsilon_y = 0$). Find the horizontal stress increment $\\Delta\\sigma_x$ ($= \\Delta\\sigma_y$) induced by a vertical stress increment $\\Delta\\sigma_z = 120$ kPa.'
      ),
      kind: 'numeric',
      expectedValue: 40,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '$\\varepsilon_x = 0$ の条件から $K_0 = \\frac{\\nu}{1 - \\nu}$ を導いて計算します。',
        'Derive $K_0 = \\frac{\\nu}{1 - \\nu}$ from $\\varepsilon_x = 0$.'
      ),
      hint: t(
        '$\\varepsilon_x = [\\Delta\\sigma_x - \\nu(\\Delta\\sigma_y + \\Delta\\sigma_z)] / E = 0$ と $\\Delta\\sigma_x = \\Delta\\sigma_y$ より $(1 - \\nu)\\Delta\\sigma_x = \\nu \\Delta\\sigma_z$ となります。',
        'From $\\varepsilon_x = [\\Delta\\sigma_x - \\nu(\\Delta\\sigma_y + \\Delta\\sigma_z)] / E = 0$ and $\\Delta\\sigma_x = \\Delta\\sigma_y$, we get $(1 - \\nu)\\Delta\\sigma_x = \\nu \\Delta\\sigma_z$.'
      ),
      steps: [
        {
          label: t(
            '側方ひずみゼロ ($\\varepsilon_x = \\varepsilon_y = 0$) から弾性静止土圧係数 $K_0$ を求める',
            'Find the elastic $K_0$ from zero lateral strain ($\\varepsilon_x = \\varepsilon_y = 0$)'
          ),
          math: 'K_0 = \\frac{\\Delta\\sigma_x}{\\Delta\\sigma_z} = \\frac{\\nu}{1 - \\nu} = \\frac{0.25}{1 - 0.25} = \\frac{1}{3}',
        },
        {
          label: t(
            '$\\Delta\\sigma_z = 120$ kPa を掛けて $\\Delta\\sigma_x$ を計算する',
            'Multiply by $\\Delta\\sigma_z = 120$ kPa to compute $\\Delta\\sigma_x$'
          ),
          math: '\\Delta\\sigma_x = \\frac{1}{3} \\times 120 = 40\\text{ kPa}',
        },
      ],
      answerSummary: '40 kPa',
      onApplyPreset: () =>
        applyPreset({
          eMpa: 20,
          nu: 0.25,
          mode: 'k0-1d',
          dSigmaZ: 120,
        }),
    },
    {
      id: 'ch6-q2',
      title: t(
        '問2：一次元拘束弾性係数（圧密弾性係数）$E_{\\mathrm{oed}}$ の算出',
        'Q2: Computing 1D Constrained (Oedometer) Modulus $E_{\\mathrm{oed}}$'
      ),
      category: t('弾性定数と拘束変形', 'Elastic Constants & Constrained Deformation'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '問1と同じ地盤（$E = 20$ MPa, $\\nu = 0.25$）において、側方ひずみゼロの条件のもとで $\\Delta\\sigma_z = E_{\\mathrm{oed}} \\cdot \\varepsilon_z$ を満たす拘束弾性係数 $E_{\\mathrm{oed}}$ (MPa) を求めよ。',
        'For the same soil ($E = 20$ MPa, $\\nu = 0.25$) under zero lateral strain, find the constrained modulus $E_{\\mathrm{oed}}$ (MPa) satisfying $\\Delta\\sigma_z = E_{\\mathrm{oed}} \\cdot \\varepsilon_z$.'
      ),
      kind: 'numeric',
      expectedValue: 24,
      tolerance: 0.5,
      unit: 'MPa',
      inputHint: t(
        '$E_{\\mathrm{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)}$ に数値を代入します。',
        'Substitute into $E_{\\mathrm{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)}$.'
      ),
      hint: t(
        '$E_{\\mathrm{oed}}$ は側方が拘束されているため、一軸状態のヤング率 $E=20$ MPa より大きくなります。',
        'Because lateral expansion is prevented, $E_{\\mathrm{oed}}$ is stiffer than uniaxial $E = 20$ MPa.'
      ),
      steps: [
        {
          label: t(
            '一次元拘束弾性係数 $E_{\\mathrm{oed}}$ の公式に $E = 20$ MPa, $\\nu = 0.25$ を代入する',
            'Substitute $E = 20$ MPa and $\\nu = 0.25$ into the $E_{\\mathrm{oed}}$ formula'
          ),
          math: 'E_{\\text{oed}} = \\frac{E(1 - \\nu)}{(1 + \\nu)(1 - 2\\nu)} = \\frac{20 \\times (1 - 0.25)}{(1 + 0.25)(1 - 0.5)}',
        },
        {
          label: t('分子・分母を計算する', 'Evaluate numerator and denominator'),
          math: 'E_{\\text{oed}} = \\frac{20 \\times 0.75}{1.25 \\times 0.5} = \\frac{15}{0.625} = 24\\text{ MPa}',
        },
      ],
      answerSummary: '24 MPa',
      onApplyPreset: () =>
        applyPreset({
          eMpa: 20,
          nu: 0.25,
          mode: 'k0-1d',
          dSigmaZ: 120,
        }),
    },
  ];
}
