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
    {
      id: 'ch6-q3',
      title: t(
        '問3：一次元拘束条件（$K_0$ 状態）における鉛直圧縮ひずみ $\\varepsilon_z$',
        'Q3: 1D Constrained Vertical Strain $\\varepsilon_z$ (%) Under $K_0$ Loading'
      ),
      category: t('一次元拘束ひずみ', 'Constrained Axial Strain'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'ヤング率 $E = 30$ MPa、ポアソン比 $\\nu = 0.20$ の等方弾性地盤が側方変位ゼロ（$\\varepsilon_x = \\varepsilon_y = 0$）で拘束されている。鉛直応力増分 $\\Delta\\sigma_z = 90$ kPa を載荷したとき、生じる鉛直圧縮ひずみ $\\varepsilon_z$（%）を求めよ。',
        'An isotropic soil ($E = 30$ MPa, $\\nu = 0.20$) under zero lateral strain ($\\varepsilon_x = \\varepsilon_y = 0$) receives $\\Delta\\sigma_z = 90$ kPa. Calculate the resulting vertical strain $\\varepsilon_z$ (in %).'
      ),
      kind: 'numeric',
      expectedValue: 0.27,
      tolerance: 0.01,
      unit: '%',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '拘束弾性係数 $E_{\\text{oed}} = \\frac{E(1-\\nu)}{(1+\\nu)(1-2\\nu)} = 33.33$ MPa（$= 33{,}333.3$ kPa）を求め、$\\varepsilon_z = \\Delta\\sigma_z / E_{\\text{oed}}$ を % 表示（$\\times 100$）します。',
        'Compute $E_{\\text{oed}} = \\frac{30(0.8)}{1.2(0.6)} = 33.33$ MPa and convert $\\varepsilon_z = \\Delta\\sigma_z / E_{\\text{oed}}$ to %.'
      ),
      steps: [
        {
          label: t('一次元拘束弾性係数 $E_{\\text{oed}}$ を算出する', 'Calculate constrained modulus $E_{\\text{oed}}$'),
          math: 'E_{\\text{oed}} = \\frac{30 \\times 0.8}{1.2 \\times 0.6} = \\frac{24}{0.72} = \\frac{100}{3}\\text{ MPa}',
        },
        {
          label: t('鉛直ひずみ $\\varepsilon_z$ (%) を求める', 'Compute vertical strain $\\varepsilon_z$ (%)'),
          math: '\\varepsilon_z = \\frac{90\\text{ kPa}}{33{,}333.3\\text{ kPa}} \\times 100 = 0.27\\%',
        },
      ],
      answerSummary: '$\\varepsilon_z = 0.27\\%$ ($E_{\\text{oed}} = 33.33$ MPa)',
      onApplyPreset: () =>
        applyPreset({
          eMpa: 30,
          nu: 0.2,
          mode: 'k0-1d',
          dSigmaZ: 90,
        }),
    },
    {
      id: 'ch6-q4',
      title: t(
        '問4：集中荷重を受ける弾性半無限地盤表面の即時沈下量 $w(r)$',
        'Q4: Elastic Surface Settlement $w(r)$ Under a Surface Point Load'
      ),
      category: t('Boussinesq 表面沈下解', 'Elastic Surface Settlement'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        'ヤング率 $E = 25$ MPa、ポアソン比 $\\nu = 0.25$ の半無限弾性地盤の表面に集中荷重 $P = 600$ kN が作用している。荷重点から水平距離 $r = 2.0$ m の地表面即時沈下量 $w(r) = \\frac{P(1 - \\nu^2)}{\\pi E r}$（mm）を求めよ。',
        'A concentrated surface load $P = 600$ kN acts on an elastic half-space ($E = 25$ MPa, $\\nu = 0.25$). Compute the immediate vertical surface settlement $w(r) = \\frac{P(1 - \\nu^2)}{\\pi E r}$ (mm) at distance $r = 2.0$ m.'
      ),
      kind: 'numeric',
      expectedValue: 3.58,
      tolerance: 0.1,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$E = 25\\text{ MPa} = 25{,}000$ kPa に単位換算し、最後に $1000$ を掛けて mm へ変換します。',
        'Convert $E = 25\\text{ MPa} = 25{,}000$ kPa and multiply the result in meters by $1000$ for mm.'
      ),
      steps: [
        {
          label: t('Boussinesq 地表面沈下公式へ値を代入する', 'Substitute values into Boussinesq settlement formula'),
          math: 'w(2.0) = \\frac{600 \\times (1 - 0.25^2)}{\\pi \\times 25{,}000 \\times 2.0} \\times 1000 = \\frac{562.5}{50\\pi} \\approx 3.58\\text{ mm}',
        },
      ],
      answerSummary: '$w(2.0) \\approx 3.58$ mm',
      onApplyPreset: () =>
        applyPreset({
          eMpa: 25,
          nu: 0.25,
          mode: 'general-3d',
          dSigmaZ: 100,
        }),
    },
    {
      id: 'ch6-q5',
      title: t(
        '問5：ポアソン比 $\\nu \\to 0.5$（非排水・非圧縮）における体積弾性率 $K$ と $E_{\\text{oed}}$ の挙動',
        'Q5: Bulk & Constrained Moduli as Poisson’s Ratio $\\nu \\to 0.5$ (Undrained Limit)'
      ),
      category: t('等方弾性定数と非排水極限', 'Elastic Moduli & Undrained Limit'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      statement: t(
        '飽和粘土の非排水即時変形のように体積変化が拘束される（$\\nu \\to 0.5$ に近づく）とき、等方線形弾性定数（せん断剛性率 $G$、体積弾性率 $K$、拘束弾性係数 $E_{\\text{oed}}$）について成り立つ正しい性質はどれか。',
        'When saturated clay behaves nearly incompressibly under undrained loading ($\\nu \\to 0.5$), which behavior holds for isotropic elastic constants $G$, $K$, and $E_{\\text{oed}}$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'nu-half-incompressible',
          label: t(
            '分母に $(1 - 2\\nu)$ を含む体積弾性率 $K = \\frac{E}{3(1 - 2\\nu)}$ および $E_{\\text{oed}}$ は発散し（非圧縮：$\\varepsilon_v \\to 0$）、せん断剛性率 $G = \\frac{E}{2(1+\\nu)}$ は有限値 $E/3$ に留まる',
            'Bulk modulus $K = \\frac{E}{3(1-2\\nu)}$ and $E_{\\text{oed}}$ diverge toward infinity ($\\varepsilon_v \\to 0$, incompressible), while shear modulus $G = \\frac{E}{2(1+\\nu)}$ stays finite at $E/3$'
          ),
        },
        {
          id: 'nu-can-exceed-half',
          label: t(
            '安定な等方弾性体ではポアソン比を $\\nu = 0.75$ にしても体積弾性率 $K$ は正値のまま保たれる',
            'Even at $\\nu = 0.75$, a stable isotropic elastic solid preserves positive bulk modulus $K$'
          ),
        },
        {
          id: 'e-oed-equals-e',
          label: t(
            '側方変位が完全に拘束された 1 次元圧密では、拘束弾性係数 $E_{\\text{oed}}$ は常にヤング率 $E$ より小さくなる',
            'With lateral expansion restrained in 1D loading, $E_{\\text{oed}}$ is always strictly smaller than $E$'
          ),
        },
      ],
      correctChoiceId: 'nu-half-incompressible',
      hint: t(
        '体積ひずみ $\\varepsilon_v = \\frac{p}{K}$ と、エネルギー正定値性から要求される $G > 0, K > 0 \\iff -1 < \\nu < 0.5$（土質材料では通常 $0 \\le \\nu < 0.5$）を確認します。',
        'Check $\\varepsilon_v = p / K$ and positive strain energy requiring $G > 0$ and $K > 0$ ($0 \\le \\nu < 0.5$ for soils).'
      ),
      steps: [
        {
          label: t('弾性定数の $(1-2\\nu)$ 因子を比較する', 'Inspect $(1 - 2\\nu)$ denominators in elastic constants'),
          math: 'G = \\frac{E}{2(1+\\nu)}\\xrightarrow{\\nu\\to 0.5}\\frac{E}{3},\\quad K = \\frac{E}{3(1-2\\nu)}\\to +\\infty,\\quad K_0 = \\frac{\\nu}{1-\\nu}\\xrightarrow{\\nu\\to 0.5} 1',
        },
      ],
      answerSummary: t(
        '$\\nu \\to 0.5$ で $K, E_{\\text{oed}} \\to \\infty$（非圧縮）となる一方、$G \\to E/3$ の有限値となる',
        'As $\\nu \\to 0.5$, $K$ and $E_{\\text{oed}}$ diverge (incompressibility) while $G \\to E/3$ remains finite'
      ),
    },
  ];
}
