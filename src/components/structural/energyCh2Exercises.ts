import {
  calculateElasticVirtualWork,
  type ElasticVirtualWorkModel,
} from '../../utils/structuralEnergyPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface EnergyCh2Preset {
  model: ElasticVirtualWorkModel;
  span: number;
  pointLoad: number;
  udl: number;
  ei: number;
  trussHeight?: number;
  trussEA?: number;
}

export function buildEnergyCh2Exercises(
  applyPreset: (preset: EnergyCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch2-q1',
      title: t(
        '問1：単位荷重法による片持ち梁の自由端たわみ $\\delta_B$',
        'Q1: Cantilever Tip Deflection $\\delta_B$ via Unit Load Method'
      ),
      category: t('単位荷重法（片持ち梁）', 'Unit Load Method (Cantilever)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 4$ m、曲げ剛性 $EI = 4000$ kN·m² の片持ち梁の自由端 B に集中荷重 $P = 15$ kN が作用する（$w = 0$）。単位荷重法 $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$ より、自由端たわみ $\\delta_B$ (mm) を求めよ。',
        'A cantilever beam of span $L = 4$ m and flexural rigidity $EI = 4000$ kN·m² carries a downward tip load $P = 15$ kN ($w = 0$). Using the unit load integral $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$, find the tip deflection $\\delta_B$ (mm).'
      ),
      mathContext: 'M(x) = -P(L - x),\\quad \\bar{M}(x) = -(L - x),\\quad \\delta_B = \\frac{P L^3}{3 E I}',
      kind: 'numeric',
      expectedValue: 80,
      tolerance: 0.5,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$M(x) = -15(4 - x)$、先端に仮想単位荷重 $\\bar{P} = 1$ を載せたときのモーメントは $\\bar{M}(x) = -(4 - x)$ です。積 $\\bar{M}M$ は正になります。',
        'Real moment $M(x) = -15(4 - x)$ and virtual moment under $\\bar{P} = 1$ is $\\bar{M}(x) = -(4 - x)$, so $\\bar{M}M$ is positive.'
      ),
      steps: [
        {
          label: t('実モーメント $M(x)$ と仮想モーメント $\\bar{M}(x)$ の掛け算を積分', 'Integrate $\\bar{M}(x) M(x) / EI$ from $0$ to $L$'),
          math: '\\delta_B = \\int_0^L \\frac{(-(L-x))(-P(L-x))}{EI}\\,dx = \\frac{P L^3}{3 E I}',
        },
        {
          label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
          math: '\\delta_B = \\frac{15 \\times 4^3}{3 \\times 4000} = \\frac{960}{12000} = 0.080\\text{ m} = 80.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_B = 80.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          model: 'cantilever-tip-v',
          span: 4,
          pointLoad: 15,
          udl: 0,
          ei: 4000,
        }),
    },
    {
      id: 'energy-ch2-q2',
      title: t(
        '問2：弾性体の仮想仕事による単純梁の中央たわみ $\\delta_{\\text{mid}}$',
        'Q2: Simply Supported Midspan Deflection $\\delta_{\\text{mid}}$'
      ),
      category: t('単位荷重法（単純梁）', 'Unit Load Method (Simple Beam)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m、曲げ剛性 $EI = 9000$ kN·m² の単純梁の中央に集中荷重 $P = 40$ kN が作用する（$w = 0$）。弾性体の仮想仕事の原理より、スパン中央たわみ $\\delta_{\\text{mid}}$ (mm) を求めよ。',
        'A simply supported beam ($L = 6$ m, $EI = 9000$ kN·m²) carries a midspan point load $P = 40$ kN ($w = 0$). Using elastic virtual work, find the midspan deflection $\\delta_{\\text{mid}}$ (mm).'
      ),
      mathContext: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{(x/2)(Px/2)}{EI}\\,dx = \\frac{P L^3}{48 E I}',
      kind: 'numeric',
      expectedValue: 20,
      tolerance: 0.2,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '対称性を利用して $0$ から $L/2$ までの積分を2倍すると $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$ が導けます。',
        'Using symmetry, twice the integral over $[0, L/2]$ gives $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$.'
      ),
      steps: [
        {
          label: t('半スパン $[0, L/2]$ で $M(x) = Px/2$, $\\bar{M}(x) = x/2$', 'On $[0, L/2]$, $M(x) = Px/2$ and $\\bar{M}(x) = x/2$'),
          math: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{P x^2}{4 EI}\\,dx = \\frac{P L^3}{48 E I}',
        },
        {
          label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
          math: '\\delta_{\\text{mid}} = \\frac{40 \\times 6^3}{48 \\times 9000} = \\frac{8640}{432000} = 0.020\\text{ m} = 20.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_{\\text{mid}} = 20.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          model: 'simple-mid-v',
          span: 6,
          pointLoad: 40,
          udl: 0,
          ei: 9000,
        }),
    },
    {
      id: 'energy-ch2-q3',
      title: t(
        '問3：単位荷重法による片持ち梁の自由端たわみ角 $\\theta_B$',
        'Q3: Cantilever Tip Rotation Angle $\\theta_B$ via Unit Load Method'
      ),
      category: t('単位荷重法（たわみ角）', 'Unit Load Method (Rotation)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 4$ m、曲げ剛性 $EI = 5000$ kN·m² の片持ち梁の自由端 B に下向き集中荷重 $P = 20$ kN が作用している（$w = 0$）。先端に単位モーメント偶力 $\\bar{M}_0 = 1$ を作用させる単位荷重法により、自由端たわみ角 $\\theta_B$ (mrad) を求めよ。',
        'A cantilever ($L = 4$ m, $EI = 5000$ kN·m²) carries a downward tip load $P = 20$ kN ($w = 0$). Applying a unit virtual tip couple $\\bar{M}_0 = 1$ in the unit load method, compute tip rotation $\\theta_B$ (mrad).'
      ),
      mathContext: 'M(x) = -P(L - x),\\quad \\bar{M}(x) = -1,\\quad \\theta_B = \\int_0^L \\frac{\\bar{M}M}{EI}\\,dx = \\frac{P L^2}{2 E I}',
      kind: 'numeric',
      expectedValue: 32,
      tolerance: 0.2,
      unit: 'mrad',
      inputHint: t('1 rad = 1000 mrad', '1 rad = 1000 mrad'),
      hint: t(
        '先端に時計回り単位偶力 $\\bar{M}_0 = 1$ を載せると全スパンで $\\bar{M}(x) = -1$ となります。$\\theta_B = \\frac{20 \\times 16}{2 \\times 5000}$ rad を 1000 倍して mrad に換算します。',
        'A unit tip couple sets $\\bar{M}(x) = -1$ along the span. Compute $\\frac{20 \\times 16}{2 \\times 5000}$ rad and multiply by 1000 for mrad.'
      ),
      steps: [
        {
          label: t('単位偶力モーメントとの積を積分し mrad 換算する', 'Integrate virtual-couple work and convert rad to mrad'),
          math: '\\theta_B = \\frac{20 \\times 4^2}{2 \\times 5000} \\times 1000 = 0.032\\text{ rad} \\times 1000 = 32.0\\text{ mrad}',
        },
      ],
      answerSummary: '$\\theta_B = 32.0$ mrad',
      onApplyPreset: () =>
        applyPreset({
          model: 'cantilever-tip-theta',
          span: 4,
          pointLoad: 20,
          udl: 0,
          ei: 5000,
        }),
    },
    {
      id: 'energy-ch2-q4',
      title: t(
        '問4：2部材対称トラスの頂点鉛直たわみ（単位荷重法 $\\sum nNL/EA$）',
        'Q4: Symmetrical 2-Bar Truss Vertical Deflection via $\\sum nNL/(EA)$'
      ),
      category: t('トラスの単位荷重法', 'Truss Unit Load Method'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 8$ m（半スパン $4$ m）、トラス高さ $H = 3$ m の左右対称2部材トラス（各部材長 $\\ell = \\sqrt{4^2+3^2} = 5$ m、軸剛性 $EA = 50{,}000$ kN）の頂点に下向き荷重 $P = 36$ kN が作用している。単位荷重法 $\\delta_v = \\sum_{i=1}^2 \\frac{n_i N_i \\ell_i}{EA}$ により頂点の鉛直たわみ $\\delta_v$ (mm) を求めよ。',
        'A symmetric 2-bar truss of span $L = 8$ m (half-span $4$ m) and height $H = 3$ m (member length $\\ell = 5$ m, $EA = 50{,}000$ kN) carries a downward apex load $P = 36$ kN. Compute apex vertical deflection $\\delta_v$ (mm) via $\\sum \\frac{n_i N_i \\ell_i}{EA}$.'
      ),
      mathContext: 'N_i = -\\frac{P \\ell}{2 H},\\quad n_i = -\\frac{\\ell}{2 H},\\quad \\delta_v = 2\\frac{n_i N_i \\ell}{EA}',
      kind: 'numeric',
      expectedValue: 5,
      tolerance: 0.05,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '実荷重 $P=36$ kN による部材軸力は $N = -36\\times 5/6 = -30$ kN、単位荷重 $\\bar{P}=1$ による仮想軸力は $n = -5/6$ です。2部材分（$\\times 2$）を合計して 1000 倍（mm 換算）します。',
        'Real force is $N = -36(5/6) = -30$ kN, virtual force is $n = -5/6$. Sum over 2 members and multiply by 1000 for mm.'
      ),
      steps: [
        {
          label: t('実軸力 $N$ と仮想軸力 $n$ を求める', 'Compute real member force $N$ and virtual force $n$'),
          math: 'N = -\\frac{36 \\times 5}{2 \\times 3} = -30\\text{ kN},\\quad n = -\\frac{5}{6}',
        },
        {
          label: t('2部材分の仮想仕事を合計して mm 換算する', 'Sum over both members in mm'),
          math: '\\delta_v = \\frac{2 \\times (-5/6) \\times (-30) \\times 5}{50{,}000}\\times 1000 = \\frac{250}{50{,}000}\\times 1000 = 5.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_v = 5.0$ mm',
      onApplyPreset: () =>
        applyPreset({
          model: 'truss-2bar',
          span: 8,
          pointLoad: 36,
          udl: 0,
          ei: 5000,
          trussHeight: 3,
          trussEA: 50000,
        }),
    },
    {
      id: 'energy-ch2-q5',
      title: t(
        '問5：求めたい変位成分に応じた仮想単位荷重システムの選び方',
        'Q5: Selecting the Proper Virtual Unit System $\\bar{Q} = 1$ for Desired Displacement'
      ),
      category: t('単位荷重法の原理', 'Unit Load Theory'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '弾性体の単位荷重法 $\\Delta = \\int \\frac{\\bar{M}M}{EI}\\,dx + \\sum \\frac{nN\\ell}{EA}$ において、「たわみ角 $\\theta$」や「2節点間の相対接近量」を求めたいときに載荷すべき仮想単位荷重の正しい組み合わせはどれか。',
        'In the elastic unit load method, which virtual loading system correctly extracts (1) slope rotation $\\theta$ at a point and (2) relative approach distance between two nodes?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'divide-by-p-real',
          label: t(
            '実荷重による曲げモーメントをそのまま EI で割り、仮想モーメント Mbar は常に 1 としてよい',
            'Simply integrate M / EI directly with Mbar = 1 for all deflection and truss problems'
          ),
        },
        {
          id: 'always-vertical-p1',
          label: t(
            '求める成分が回転角であっても相対水平変位であっても、常に鉛直下向きの集中荷重 Pbar = 1 を載荷すればよい',
            'Always apply a single downward unit vertical point load regardless of whether rotation or relative extension is sought'
          ),
        },
        {
          id: 'couple-and-pair',
          label: t(
            'たわみ角には単位集中モーメント（偶力）Mbar = 1 を載荷し、2点間の相対変位には両点を結ぶ線上に互いに向き合う一対の単位集中力 Pbar = 1 を載荷する',
            'Apply a unit couple moment for slope rotation, and a self-equilibrating pair of opposite unit forces along the joining line for relative displacement'
          ),
        },
      ],
      correctChoiceId: 'couple-and-pair',
      hint: t(
        '外力の仮想仕事 $\\bar{Q}\\cdot\\Delta$ がそのまま求める変位 $\\Delta$ と仕事共役（work-conjugate）になるよう選びます。',
        'Choose the virtual load $\\bar{Q} = 1$ that is work-conjugate to the desired generalized displacement $\\Delta$.'
      ),
      steps: [
        {
          label: t('仕事共役な仮想単位荷重の対応を確認する', 'Confirm work-conjugate virtual unit loads'),
          math: t(
            '1\\cdot\\delta\\text{ (集中力)},\\quad 1\\cdot\\theta\\text{ (偶力)},\\quad 1\\cdot(\\delta_A + \\delta_B)\\text{ (対向単位力)}',
            '1\\cdot\\delta\\text{ (point force)},\\quad 1\\cdot\\theta\\text{ (couple)},\\quad 1\\cdot(\\delta_A + \\delta_B)\\text{ (opposite pair)}'
          ),
        },
      ],
      answerSummary: t(
        'たわみ角には単位偶力、2点間相対変位には対向する単位集中力ペアを載荷する',
        'Apply a unit couple for rotation and opposite unit forces along the line joining the two nodes for relative movement'
      ),
    },
  ];
}

export function buildEnergyCh2ParametricTemplates(
  applyPreset: (preset: EnergyCh2Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'energy-ch2-var-simple',
      label: t('単位荷重法たわみ類題', 'Unit Load Deflection Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const span = pickOne(rng, [4, 6, 8, 10]);
        const pointLoad = randInt(rng, 2, 9) * 10;
        const udl = pickOne(rng, [0, 4, 6, 8, 12]);
        const ei = pickOne(rng, [4000, 6000, 9000, 12000]);
        const res = calculateElasticVirtualWork({
          model: 'simple-mid-v',
          span,
          pointLoad,
          udl,
          ei,
          trussHeight: 3,
          trussEA: 30000,
        });
        const ans = roundTo(res.displacementMilli, 2);

        return {
          id: 'energy-ch2-var-simple',
          isGenerated: true,
          category: t('類題（単位荷重法）', 'Variant (Unit Load Method)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：単位荷重法による単純梁の中央たわみ（L=${span} m）`,
            `Variant: Simple Beam Midspan Deflection via Unit Load Method (L=${span} m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m、曲げ剛性 $EI = ${ei}$ kN·m² の単純梁の中央に下向き集中荷重 $P = ${pointLoad}$ kN、全スパンに等分布荷重 $w = ${udl}$ kN/m が作用している。単位荷重法より中央たわみ $\\delta_{\\text{mid}}$ (mm) を求めよ。`,
            `A simply supported beam ($L = ${span}$ m, flexural rigidity $EI = ${ei}$ kN·m²) carries a midspan point load $P = ${pointLoad}$ kN and a full-span UDL $w = ${udl}$ kN/m. Compute the downward midspan deflection $\\delta_{\\text{mid}}$ (mm) via the unit load method.`
          ),
          mathContext: `\\delta_{\\text{mid}} = \\left(\\frac{P L^3}{48 E I} + \\frac{5 w L^4}{384 E I}\\right)\\times 1000\\;(\\text{mm})`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: Math.max(0.15, roundTo(ans * 0.015, 2)),
          unit: 'mm',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            '中央に仮想単位荷重 $\\bar{P} = 1$ を載せたときの $\\bar{M}(x)$ との積を積分し、集中荷重項と等分布荷重項を重ね合わせて mm 換算します。',
            'Integrate real moment against $\\bar{M}(x)$ from a unit midspan load, sum the point-load and UDL contributions, and convert to mm.'
          ),
          steps: [
            {
              label: t('単位荷重法の積分公式へ代入して mm 換算する', 'Evaluate unit load deflection formula in mm'),
              math: `\\delta_{\\text{mid}} = \\left(\\frac{${pointLoad} \\times ${span}^3}{48 \\times ${ei}} + \\frac{5 \\times ${udl} \\times ${span}^4}{384 \\times ${ei}}\\right)\\times 1000 = ${ans}\\text{ mm}`,
            },
          ],
          answerSummary: `$\\delta_{\\text{mid}} = ${ans}$ mm`,
          onApplyPreset: () =>
            applyPreset({
              model: 'simple-mid-v',
              span,
              pointLoad,
              udl,
              ei,
            }),
        };
      },
    },
  ];
}

