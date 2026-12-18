import {
  calculateTransform2D,
  type SignConvention,
} from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface Ch2CauchyPreset {
  convention: SignConvention;
  sxx: number;
  syy: number;
  txy: number;
  theta: number;
  tiltZ: number;
}

export function buildCh2CauchyTransformExercises(
  applyPreset: (preset: Ch2CauchyPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch2-q1',
      title: t(
        '問1：コーシーの公式による斜面の垂直応力 $\\sigma_n$',
        'Q1: Normal Stress $\\sigma_n$ on an Inclined Plane via Cauchy Formula'
      ),
      category: t('コーシーの公式', "Cauchy's Formula"),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        "2次元応力場（圧縮正）において $\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa であるとき、法線ベクトルが $x$ 軸から反時計回りに $\\theta = 30^\\circ$ をなす断面（$\\mathbf{n} = (\\cos 30^\\circ, \\sin 30^\\circ)$）に作用する垂直応力 $\\sigma_n$ ($= \\sigma_{x'}$) を求めよ。",
        "In a 2D compression-positive stress field ($\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa), compute the normal stress $\\sigma_n = \\sigma_{x'}$ (kPa) acting on a plane whose unit normal $\\mathbf{n} = (\\cos 30^\\circ, \\sin 30^\\circ)$ makes angle $\\theta = 30^\\circ$ CCW from the $x$-axis."
      ),
      kind: 'numeric',
      expectedValue: 165.98,
      tolerance: 0.6,
      unit: 'kPa',
      inputHint: t(
        '小数第1位または第2位まで入力（例: 142.5）',
        'Enter to 1 or 2 decimal places (e.g. 142.5)'
      ),
      hint: t(
        "$\\sigma_{x'} = \\frac{\\sigma_x+\\sigma_y}{2} + \\frac{\\sigma_x-\\sigma_y}{2}\\cos(2\\theta) + \\tau_{xy}\\sin(2\\theta)$ または $\\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$ を計算します。$2\\theta = 60^\\circ$ です。",
        "Compute $\\sigma_{x'} = \\frac{\\sigma_x+\\sigma_y}{2} + \\frac{\\sigma_x-\\sigma_y}{2}\\cos(2\\theta) + \\tau_{xy}\\sin(2\\theta)$ or $\\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$ with $2\\theta = 60^\\circ$."
      ),
      steps: [
        {
          label: t(
            '法線ベクトル $\\mathbf{n}$ とコーシーの公式 $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ を計算する',
            "Compute unit normal $\\mathbf{n}$ and traction vector $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$"
          ),
          math: '\\mathbf{n} = \\begin{pmatrix} \\cos 30^\\circ \\\\ \\sin 30^\\circ \\end{pmatrix} = \\begin{pmatrix} 0.8660 \\\\ 0.5000 \\end{pmatrix},\\quad \\mathbf{t} = \\begin{pmatrix} 160 & 30 \\\\ 30 & 80 \\end{pmatrix}\\begin{pmatrix} 0.8660 \\\\ 0.5000 \\end{pmatrix} = \\begin{pmatrix} 153.56 \\\\ 65.98 \\end{pmatrix}',
        },
        {
          label: t(
            '垂直応力 $\\sigma_n = \\mathbf{n} \\cdot \\mathbf{t}$（または座標変換公式）を求める',
            'Compute normal stress $\\sigma_n = \\mathbf{n} \\cdot \\mathbf{t}$'
          ),
          math: '\\sigma_n = \\frac{160+80}{2} + \\frac{160-80}{2}\\cos 60^\\circ + 30\\sin 60^\\circ = 120 + 20 + 25.98 \\approx 165.98\\text{ kPa}',
        },
      ],
      answerSummary: '165.98 kPa',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 160,
          syy: 80,
          txy: 30,
          theta: 30,
          tiltZ: 0,
        }),
    },
    {
      id: 'ch2-q2',
      title: t(
        "問2：座標変換後のせん断応力 $\\tau_{x'y'}$",
        "Q2: Transformed Shear Stress $\\tau_{x'y'}$ After Coordinate Rotation"
      ),
      category: t('座標変換公式', 'Stress Transformation'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        "問1と同じ応力状態（$\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa）において、座標軸を反時計回りに $\\theta = 30^\\circ$ 回転した後のせん断応力 $\\tau_{x'y'}$ を求めよ（符号も含めて回答）。",
        "Using the same stress state as Q1 ($\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa), compute the transformed shear stress $\\tau_{x'y'}$ (including sign) after rotating axes CCW by $\\theta = 30^\\circ$."
      ),
      kind: 'numeric',
      expectedValue: -19.64,
      tolerance: 0.6,
      unit: 'kPa',
      inputHint: t(
        '負号が必要な場合は - を付けて入力してください（例: -24.5）。',
        'Include the minus sign if negative (e.g. -24.5).'
      ),
      hint: t(
        "$\\tau_{x'y'} = -\\frac{\\sigma_x - \\sigma_y}{2}\\sin(2\\theta) + \\tau_{xy}\\cos(2\\theta)$ を用います。",
        "Apply $\\tau_{x'y'} = -\\frac{\\sigma_x - \\sigma_y}{2}\\sin(2\\theta) + \\tau_{xy}\\cos(2\\theta)$."
      ),
      steps: [
        {
          label: t(
            '座標変換公式に $2\\theta = 60^\\circ$ を代入する',
            'Substitute $2\\theta = 60^\\circ$ into the shear transformation equation'
          ),
          math: "\\tau_{x'y'} = -\\frac{160-80}{2}\\sin(60^\\circ) + 30\\cos(60^\\circ)",
        },
        {
          label: t('数値を計算する', 'Evaluate numerically'),
          math: "\\tau_{x'y'} = -40 \\times \\frac{\\sqrt{3}}{2} + 30 \\times 0.5 = -34.64 + 15.00 \\approx -19.64\\text{ kPa}",
        },
      ],
      answerSummary: '-19.64 kPa',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 160,
          syy: 80,
          txy: 30,
          theta: 30,
          tiltZ: 0,
        }),
    },
    {
      id: 'ch2-q3',
      title: t(
        '問3：純粋せん断状態（$\\sigma_x = \\sigma_y = 0, \\tau_{xy} = 50$ kPa）の $45^\\circ$ 回転後の $\\sigma_{x\'}$',
        'Q3: Transformed Normal Stress $\\sigma_{x\'}$ at $45^\\circ$ Under Pure Shear'
      ),
      category: t('純粋せん断と主方向', 'Pure Shear Transformation'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '2次元応力状態が $\\sigma_x = 0$ kPa, $\\sigma_y = 0$ kPa, $\\tau_{xy} = 50$ kPa（純粋せん断）であるとき、座標軸を反時計回りに $\\theta = 45^\\circ$ 回転させた $x\'$ 軸方向の垂直応力 $\\sigma_{x\'}$（kPa）を求めよ。',
        'A 2D stress element is under pure shear with $\\sigma_x = 0$, $\\sigma_y = 0$, and $\\tau_{xy} = 50$ kPa. Rotate axes CCW by $\\theta = 45^\\circ$ and calculate the transformed normal stress $\\sigma_{x\'}$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 50,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('例: 50', 'e.g. 50'),
      hint: t(
        '変換式 $\\sigma_{x\'} = \\frac{\\sigma_x + \\sigma_y}{2} + \\frac{\\sigma_x - \\sigma_y}{2}\\cos 2\\theta + \\tau_{xy}\\sin 2\\theta$ に $\\sigma_x = \\sigma_y = 0, 2\\theta = 90^\\circ$ を代入します。',
        'Substitute $\\sigma_x = \\sigma_y = 0$ and $2\\theta = 90^\\circ$ into $\\sigma_{x\'} = \\frac{\\sigma_x + \\sigma_y}{2} + \\frac{\\sigma_x - \\sigma_y}{2}\\cos 2\\theta + \\tau_{xy}\\sin 2\\theta$.'
      ),
      steps: [
        {
          label: t('$2\\theta = 90^\\circ$ を2次元応力変換式へ代入する', 'Substitute $2\\theta = 90^\\circ$ into the 2D transformation equation'),
          math: '\\sigma_{x\'} = 0 + 0\\cdot\\cos(90^\\circ) + 50\\sin(90^\\circ) = 50.0\\text{ kPa}\\quad (\\sigma_{y\'} = -50.0\\text{ kPa})',
        },
      ],
      answerSummary: '$\\sigma_{x\'} = +50.0$ kPa ($\\sigma_{y\'} = -50.0$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 0,
          syy: 0,
          txy: 50,
          theta: 45,
          tiltZ: 0,
        }),
    },
    {
      id: 'ch2-q4',
      title: t(
        '問4：せん断応力 $\\tau_{x\'y\'} = 0$ となる主軸回転角 $\\theta$ の逆算',
        'Q4: Inverse Calculation of Principal Axis Angle $\\theta$ Where $\\tau_{x\'y\'} = 0$'
      ),
      category: t('主軸方向の逆算', 'Principal Orientation'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      statement: t(
        '$\\sigma_x = 180$ kPa, $\\sigma_y = 100$ kPa, $\\tau_{xy} = 40$ kPa の応力場において、変換後のせん断応力が $\\tau_{x\'y\'} = 0$ となる最小の正の回転角 $\\theta$（度、$0 < \\theta < 45^\\circ$）を求めよ。',
        'For $\\sigma_x = 180$ kPa, $\\sigma_y = 100$ kPa, and $\\tau_{xy} = 40$ kPa, compute the smallest positive rotation angle $\\theta$ (degrees, $0 < \\theta < 45^\\circ$) such that $\\tau_{x\'y\'} = 0$.'
      ),
      kind: 'numeric',
      expectedValue: 22.5,
      tolerance: 0.3,
      unit: 'deg',
      inputHint: t('例: 22.5', 'e.g. 22.5'),
      hint: t(
        '$\\tau_{x\'y\'} = -\\frac{\\sigma_x - \\sigma_y}{2}\\sin 2\\theta + \\tau_{xy}\\cos 2\\theta = 0$ より $\\tan 2\\theta = \\frac{2\\tau_{xy}}{\\sigma_x - \\sigma_y}$ となります。',
        'Setting $\\tau_{x\'y\'} = 0$ yields $\\tan 2\\theta = \\frac{2\\tau_{xy}}{\\sigma_x - \\sigma_y}$.'
      ),
      steps: [
        {
          label: t('$\\tan 2\\theta$ を計算して $\\theta$ を解く', 'Evaluate $\\tan 2\\theta$ and divide by 2'),
          math: '\\tan 2\\theta = \\frac{2 \\times 40}{180 - 100} = \\frac{80}{80} = 1 \\implies 2\\theta = 45^\\circ \\implies \\theta = 22.5^\\circ',
        },
      ],
      answerSummary: '$\\theta = 22.5^\\circ$ ($\\tau_{x\'y\'} = 0$)',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 180,
          syy: 100,
          txy: 40,
          theta: 22.5,
          tiltZ: 0,
        }),
    },
    {
      id: 'ch2-q5',
      title: t(
        '問5：座標回転における直交応力和（トレース）の不変性',
        'Q5: Trace Invariance $\\sigma_{x\'} + \\sigma_{y\'} = \\sigma_x + \\sigma_y$ Under Rotation'
      ),
      category: t('座標変換の不変量', 'Transformation Invariance'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '任意の角度 $\\theta$ による 2 次元応力テンソルの座標回転 $\\boldsymbol{\\sigma}\' = \\mathbf{Q}\\boldsymbol{\\sigma}\\mathbf{Q}^T$ において常に成り立つ不変関係はどれか。',
        'Which invariant relationship always holds during a 2D orthogonal coordinate transformation $\\boldsymbol{\\sigma}\' = \\mathbf{Q}\\boldsymbol{\\sigma}\\mathbf{Q}^T$ for any angle $\\theta$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'trace-unchanged',
          label: t(
            '垂直応力の和 $\\sigma_{x\'} + \\sigma_{y\'} = \\sigma_x + \\sigma_y$ は回転角 $\\theta$ によらず一定であり、$|\\sigma_x - \\sigma_y|$ だけが異なる回転角で増減しても合計は不変である',
            'The sum $\\sigma_{x\'} + \\sigma_{y\'} = \\sigma_x + \\sigma_y$ remains invariant across all $\\theta$, even as individual components redistribute into shear'
          ),
        },
        {
          id: 'sigma-x-constant',
          label: t(
            '$\\sigma_{x\'}$ と $\\tau_{x\'y\'}$ はいずれも角度 $\\theta$ に関係なく一定値のまま変わらない',
            'Both $\\sigma_{x\'}$ and $\\tau_{x\'y\'}$ remain strictly constant regardless of rotation angle $\\theta$'
          ),
        },
        {
          id: 'sum-doubles',
          label: t(
            '$\\theta = 45^\\circ$ で回転すると垂直応力の和 $\\sigma_{x\'} + \\sigma_{y\'}$ は $\\sqrt{2}$ 倍に増加する',
            'Rotating by $\\theta = 45^\\circ$ increases the normal stress trace $\\sigma_{x\'} + \\sigma_{y\'}$ by $\\sqrt{2}$'
          ),
        },
      ],
      correctChoiceId: 'trace-unchanged',
      hint: t(
        '$\\sigma_{x\'}$ と $\\sigma_{y\'}$ の変換式の $\\cos 2\\theta, \\sin 2\\theta$ 項が互いに逆符号になっている点を確認します。',
        'Check how the $\\cos 2\\theta$ and $\\sin 2\\theta$ terms cancel identically when $\\sigma_{x\'}$ and $\\sigma_{y\'}$ are added.'
      ),
      steps: [
        {
          label: t('変換式を加えてトレース不変を示す', 'Add transformation equations to verify trace invariance'),
          math: '\\sigma_{x\'} + \\sigma_{y\'} = \\frac{\\sigma_x + \\sigma_y}{2} + \\frac{\\sigma_x + \\sigma_y}{2} = \\sigma_x + \\sigma_y = 2C',
        },
      ],
      answerSummary: t(
        '直交応力和 $\\sigma_{x\'} + \\sigma_{y\'} = \\sigma_x + \\sigma_y$ は任意の回転角 $\\theta$ で不変である',
        'Normal stress sum $\\sigma_{x\'} + \\sigma_{y\'} = \\sigma_x + \\sigma_y$ is invariant under any rotation $\\theta$'
      ),
    },
  ];
}

export function buildCh2CauchyParametricTemplates(
  applyPreset: (preset: Ch2CauchyPreset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'ch2-var-transform',
      label: t('斜面の垂直応力類題', 'Inclined Normal Stress Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const sxx = randInt(rng, 10, 24) * 10;
        const syy = randInt(rng, 4, 14) * 10;
        const txy = pickOne(rng, [-40, -30, -20, 20, 30, 40]);
        const theta = pickOne(rng, [15, 30, 45, 60]);
        const rot = calculateTransform2D(sxx, syy, txy, theta);
        const ans = roundTo(rot.sigmaXp, 2);

        return {
          id: 'ch2-var-transform',
          isGenerated: true,
          category: t('類題（座標変換公式）', 'Variant (Stress Transformation)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：斜面（θ = ${theta}°）に作用する垂直応力 $\\sigma_{x'}$`,
            `Variant: Inclined Plane Normal Stress $\\sigma_{x'}$ (theta = ${theta} deg)`
          ),
          statement: t(
            `2次元応力場（圧縮正）において $\\sigma_x = ${sxx}$ kPa, $\\sigma_y = ${syy}$ kPa, $\\tau_{xy} = ${txy}$ kPa が作用している。$x$ 軸から反時計回りに $\\theta = ${theta}^\\circ$ 回転した断面の垂直応力 $\\sigma_{x'}$ (kPa) を求めよ。`,
            `In a 2D compression-positive stress field ($\\sigma_x = ${sxx}$ kPa, $\\sigma_y = ${syy}$ kPa, $\\tau_{xy} = ${txy}$ kPa), compute the transformed normal stress $\\sigma_{x'}$ (kPa) after rotating axes CCW by $\\theta = ${theta}^\\circ$.`
          ),
          mathContext: `\\sigma_{x'} = \\frac{\\sigma_x + \\sigma_y}{2} + \\frac{\\sigma_x - \\sigma_y}{2}\\cos(2\\theta) + \\tau_{xy}\\sin(2\\theta)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.3,
          unit: 'kPa',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            `平均応力 $p = ${(sxx + syy) / 2}$ kPa と半差 ${(sxx - syy) / 2} kPa に角度 $2\\theta = ${2 * theta}^\\circ$ を代入します。`,
            `Use mean stress $p = ${(sxx + syy) / 2}$ kPa, half-difference ${(sxx - syy) / 2} kPa, and $2\\theta = ${2 * theta}^\\circ$.`
          ),
          steps: [
            {
              label: t('座標変換公式へ各応力と $2\\theta$ を代入する', 'Substitute stress components and $2\\theta$ into transformation formula'),
              math: `\\sigma_{x'} = \\frac{${sxx} + ${syy}}{2} + \\frac{${sxx} - ${syy}}{2}\\cos(${2 * theta}^\\circ) + (${txy})\\sin(${2 * theta}^\\circ) = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$\\sigma_{x'} = ${ans}$ kPa`,
          onApplyPreset: () =>
            applyPreset({
              convention: 'compression',
              sxx,
              syy,
              txy,
              theta,
              tiltZ: 0,
            }),
        };
      },
    },
  ];
}

