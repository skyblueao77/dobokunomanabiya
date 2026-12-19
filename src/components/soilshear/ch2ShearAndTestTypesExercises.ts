import type { LoadingProcess, SoilDensityState } from '../../utils/soilShearPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface SoilShearCh2Preset {
  process: LoadingProcess;
  density?: SoilDensityState;
  progressPct: number;
}

export function buildSoilShearCh2Exercises(
  applyPreset: (preset: SoilShearCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch2-q1',
      title: t(
        '問1：圧密とせん断の本質的違い（応力比による区別）',
        'Q1: Fundamental Distinction Between Consolidation & Shearing (Stress Ratio)'
      ),
      category: t('せん断の定義', 'Definition of Shear'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        '一次元圧密（$K_0$ 圧密）とせん断載荷では、いずれも主応力差 $q$ が増大し得る。両者を応力比に着目して区別する現象論的定義として正しいものはどれか。',
        'Deviator stress $q$ can increase during both 1D ($K_0$) consolidation and shearing. Which phenomenological definition correctly distinguishes them via stress ratio?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '圧密は応力比（$\\tau/\\sigma\'$ や $q/p\'$）が一定のまま応力が増大する過程、せん断は応力比が増大して破壊に向かう過程',
            'Consolidation increases stresses at a constant stress ratio ($\\tau/\\sigma\'$ or $q/p\'$), whereas shearing increases the stress ratio toward failure'
          ),
        },
        {
          id: 'b',
          label: t(
            '圧密は体積が膨張する過程、せん断は体積が常に一定に保たれる過程',
            'Consolidation causes volume expansion, whereas shearing always keeps volume constant'
          ),
        },
        {
          id: 'c',
          label: t(
            '圧密はせん断応力 $\\tau$ が常にゼロの過程、せん断は垂直応力 $\\sigma$ がゼロの過程',
            'Consolidation has $\\tau = 0$ everywhere, whereas shearing has $\\sigma = 0$ everywhere'
          ),
        },
        {
          id: 'd',
          label: t(
            '圧密は砂のみに起きる現象、せん断は粘土のみに起きる現象',
            'Consolidation occurs only in sand, and shearing occurs only in clay'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '$K_0$ 圧密では水平有効応力と鉛直有効応力の比 $\\sigma\'_r / \\sigma\'_a = K_0$ が一定のまま圧密（密実化）が進むため、破壊線には到達しません。',
        'During $K_0$ consolidation, $\\sigma\'_r / \\sigma\'_a = K_0$ stays constant as the soil densifies, so the stress path never reaches the failure line.'
      ),
      steps: [
        {
          label: t('圧密過程の応力比を確認する', 'Check the stress ratio in consolidation'),
          math: '\\frac{\\sigma\'_r}{\\sigma\'_a} = K_0 = \\text{const.} \\implies \\frac{q}{p\'} = \\frac{3(1-K_0)}{1+2K_0} = \\text{const.}',
        },
        {
          label: t('せん断過程の応力比変化を確認する', 'Check the stress ratio in shearing'),
          math: t(
            '\\frac{\\tau}{\\sigma\'} \\text{ または } \\frac{q}{p\'} \\text{ が増大し、破壊線 } q = Mp\' \\text{ へ接近する}',
            '\\frac{\\tau}{\\sigma\'} \\text{ or } \\frac{q}{p\'} \\text{ increases toward failure line } q = Mp\''
          ),
        },
      ],
      answerSummary: t(
        '圧密は応力比一定（密実化）、せん断は応力比増大（破壊・すべりへ向かう過程）',
        'Consolidation: constant stress ratio (densification); Shearing: increasing stress ratio toward failure'
      ),
      onApplyPreset: () =>
        applyPreset({
          process: 'consolidation',
          progressPct: 90,
        }),
    },
    {
      id: 'shear-ch2-q2',
      title: t(
        '問2：ダイレイタンシーと排水・吸水挙動',
        'Q2: Dilatancy & Drainage vs. Water Intake'
      ),
      category: t('ダイレイタンシー特性', 'Dilatancy Behavior'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '排水条件のもとでせん断応力を作用させたとき、「密な砂・過圧密粘土」と「緩い砂・正規圧密粘土」が示すダイレイタンシー挙動の組み合わせとして正しいものはどれか。',
        'During drained shearing, which pair correctly describes the dilatancy of dense sand / overconsolidated clay vs. loose sand / normally consolidated clay?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '密な砂は正のダイレイタンシー（体積膨張・吸水）、緩い砂は負のダイレイタンシー（体積収縮・排水）を示す',
            'Dense sand shows positive dilatancy (dilation & water intake); loose sand shows negative dilatancy (contraction & drainage)'
          ),
        },
        {
          id: 'b',
          label: t(
            '密な砂は負のダイレイタンシー（体積収縮・排水）、緩い砂は正のダイレイタンシー（体積膨張・吸水）を示す',
            'Dense sand shows negative dilatancy (contraction & drainage); loose sand shows positive dilatancy (dilation & water intake)'
          ),
        },
        {
          id: 'c',
          label: t(
            '密な砂・緩い砂ともにせん断中は体積変化が一切生じない',
            'Neither dense nor loose sand changes volume during shearing'
          ),
        },
        {
          id: 'd',
          label: t(
            '正のダイレイタンシーでは間隙水が外部へ排水される',
            'Positive dilatancy expels pore water out of the specimen'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '密に詰まった粒子は乗り越え合うために隙間が広がって（膨張して）周囲から水を吸い込みます。',
        'Tightly packed grains climb over one another during shear, expanding the voids and drawing water inward.'
      ),
      steps: [
        {
          label: t(
            '正のダイレイタンシー（密な砂・過圧密粘土）',
            'Positive dilatancy (dense sand / OC clay)'
          ),
          math: t(
            '\\text{粒子同士が乗り越え合う} \\implies \\text{体積膨張 } (\\Delta V > 0,\\; \\varepsilon_v < 0) \\implies \\text{周囲から吸水}',
            '\\text{Grains climb over neighbors} \\implies \\text{Dilation } (\\Delta V > 0,\\; \\varepsilon_v < 0) \\implies \\text{Water intake}'
          ),
        },
        {
          label: t(
            '負のダイレイタンシー（緩い砂・正規圧密粘土）',
            'Negative dilatancy (loose sand / NC clay)'
          ),
          math: t(
            '\\text{粒子が隙間に落ち込む} \\implies \\text{体積収縮 } (\\Delta V < 0,\\; \\varepsilon_v > 0) \\implies \\text{間隙水を排水}',
            '\\text{Grains fall into voids} \\implies \\text{Contraction } (\\Delta V < 0,\\; \\varepsilon_v > 0) \\implies \\text{Water drainage}'
          ),
        },
      ],
      answerSummary: t(
        '密な砂は正のダイレイタンシー（膨張・吸水）、緩い砂は負のダイレイタンシー（収縮・排水）',
        'Dense sand: positive dilatancy (dilation & intake); Loose sand: negative dilatancy (contraction & drainage)'
      ),
      onApplyPreset: () =>
        applyPreset({
          process: 'shear',
          density: 'dense',
          progressPct: 85,
        }),
    },
    {
      id: 'shear-ch2-q3',
      title: t(
        '問3：三軸圧縮における限界状態応力比 $M = \\frac{6\\sin\\phi\'}{3 - \\sin\\phi\'}$',
        "Q3: Critical-State Stress Ratio $M = \\frac{6\\sin\\phi'}{3 - \\sin\\phi'}$ in Triaxial Compression"
      ),
      category: t('限界状態線・破壊応力比', 'Critical-State Line'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '有効内部摩擦角 $\\phi\' = 30^\\circ$ の砂質土において、$p\'$-$q$ 応力空間における三軸圧縮側の限界状態線の勾配 $M = q_f / p\'_f = \\frac{6\\sin\\phi\'}{3 - \\sin\\phi\'}$ を求めよ。',
        'For sand with effective friction angle $\\phi\' = 30^\\circ$, compute the critical-state slope $M = q_f / p\'_f = \\frac{6\\sin\\phi\'}{3 - \\sin\\phi\'}$ in triaxial compression.'
      ),
      kind: 'numeric',
      expectedValue: 1.2,
      tolerance: 0.02,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\sin(30^\\circ) = 0.5$ を $M = \\frac{6\\sin\\phi\'}{3 - \\sin\\phi\'}$ に代入します。',
        'Substitute $\\sin(30^\\circ) = 0.5$ into $M = \\frac{6\\sin\\phi\'}{3 - \\sin\\phi\'}$.'
      ),
      steps: [
        {
          label: t('$\\sin 30^\\circ = 0.5$ を代入して $M$ を求める', 'Evaluate $M$ with $\\sin 30^\\circ = 0.5$'),
          math: 'M = \\frac{6 \\times 0.5}{3 - 0.5} = \\frac{3.0}{2.5} = 1.20',
        },
      ],
      answerSummary: '$M = 1.20$ ($\\phi\' = 30^\\circ$)',
      onApplyPreset: () =>
        applyPreset({
          process: 'shear',
          density: 'dense',
          progressPct: 100,
        }),
    },
    {
      id: 'shear-ch2-q4',
      title: t(
        '問4：$K_0$ 圧密中に一定に保たれる応力比 $\\eta_0 = q / p\'$ の逆算',
        'Q4: Constant Stress Ratio $\\eta_0 = q/p\'$ During $K_0$ Consolidation'
      ),
      category: t('$K_0$ 圧密の応力経路', '$K_0$ Consolidation Path'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        '静止土圧係数 $K_0 = \\sigma\'_r / \\sigma\'_a = 0.5$ を保ちながら一次元圧密（$K_0$ 圧密）を行うとき、$p\'$-$q$ 平面上の応力経路が描く一定の応力比 $\\eta_0 = q / p\' = \\frac{3(1 - K_0)}{1 + 2K_0}$ を求めよ。',
        'During 1D consolidation maintaining $K_0 = \\sigma\'_r / \\sigma\'_a = 0.5$, find the constant stress ratio $\\eta_0 = q/p\' = \\frac{3(1 - K_0)}{1 + 2K_0}$ traced in the $p\'$–$q$ plane.'
      ),
      kind: 'numeric',
      expectedValue: 0.75,
      tolerance: 0.02,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\sigma\'_r = K_0 \\sigma\'_a$ を $q = \\sigma\'_a - \\sigma\'_r$、$p\' = (\\sigma\'_a + 2\\sigma\'_r)/3$ に代入して $K_0 = 0.5$ を評価します。',
        'Substitute $\\sigma\'_r = K_0\\sigma\'_a$ into $q = \\sigma\'_a - \\sigma\'_r$ and $p\' = (\\sigma\'_a + 2\\sigma\'_r)/3$ at $K_0 = 0.5$.'
      ),
      steps: [
        {
          label: t('$K_0 = 0.5$ を応力比公式に代入する', 'Substitute $K_0 = 0.5$ into the $\\eta_0$ expression'),
          math: '\\eta_0 = \\frac{3(1 - 0.5)}{1 + 2(0.5)} = \\frac{1.5}{2.0} = 0.75',
        },
      ],
      answerSummary: '$\\eta_0 = 0.75$ ($K_0 = 0.5$)',
      onApplyPreset: () =>
        applyPreset({
          process: 'consolidation',
          density: 'dense',
          progressPct: 80,
        }),
    },
    {
      id: 'shear-ch2-q5',
      title: t(
        '問5：$p\'$-$q$ 空間における圧密経路と排水せん断経路の勾配比較',
        'Q5: Stress-Path Slopes in $p\'$–$q$ Space: Consolidation vs. Triaxial Compression'
      ),
      category: t('応力経路の識別', 'Stress-Path Behavior'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '有効応力空間 $(p\', q)$ における典型的な載荷経路の勾配・特徴として正しいものはどれか。',
        'Which statement correctly describes typical stress paths in effective $(p\', q)$ space?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'slope-3-vs-k0',
          label: t(
            '等方圧密は $q = 0$ の横軸上を右進し、$K_0$ 圧密は $\\eta_0 < M$ の直線に沿って破壊線と交わらずに密実化し、側圧一定の排水三軸圧縮は勾配 $\\Delta q / \\Delta p\' = 3$ の直線で破壊線 $q = Mp\'$ に向かう',
            'Isotropic consolidation moves right along $q = 0$; $K_0$ consolidation follows $\\eta_0 < M$ without hitting failure; constant-$\\sigma\'_3$ drained compression climbs at slope $\\Delta q / \\Delta p\' = 3$ toward $q = Mp\'$'
          ),
        },
        {
          id: 'k0-slope-3',
          label: t(
            '$K_0$ 圧密は常に $\\Delta q / \\Delta p\' = 3$ で破壊線に突き当たってせん断破壊を起こす',
            '$K_0$ consolidation always climbs at slope $\\Delta q / \\Delta p\' = 3$ and reaches shear failure'
          ),
        },
        {
          id: 'drained-slope-half',
          label: t(
            '側圧一定の排水三軸圧縮では $\\Delta q / \\Delta p\' = 1/3$ となる',
            'Constant-cell-pressure drained triaxial compression follows slope $\\Delta q / \\Delta p\' = 1/3$'
          ),
        },
      ],
      correctChoiceId: 'slope-3-vs-k0',
      hint: t(
        '$\\Delta\\sigma\'_3 = 0$ の軸圧縮では $\\Delta q = \\Delta\\sigma\'_1$・$\\Delta p\' = \\Delta\\sigma\'_1 / 3$ となるため $\\Delta q / \\Delta p\' = 3$ となります。',
        'Because $\\Delta\\sigma\'_3 = 0$, $\\Delta q = \\Delta\\sigma\'_1$ and $\\Delta p\' = \\Delta\\sigma\'_1 / 3$, yielding slope $3$.'
      ),
      steps: [
        {
          label: t('各載荷モードの有効応力増分比を比較する', 'Compare stress-path slopes across loading modes'),
          math: t(
            '\\text{等方}: q=0,\\quad K_0: \\frac{q}{p\'}=\\eta_0 < M,\\quad \\text{側圧一定CD}: \\frac{\\Delta q}{\\Delta p\'} = \\frac{\\Delta\\sigma\'_1}{\\Delta\\sigma\'_1 / 3} = 3',
            '\\text{Isotropic}: q=0,\\quad K_0: \\frac{q}{p\'}=\\eta_0 < M,\\quad \\text{Constant-}\\sigma\'_3\\text{ CD}: \\frac{\\Delta q}{\\Delta p\'} = \\frac{\\Delta\\sigma\'_1}{\\Delta\\sigma\'_1 / 3} = 3'
          ),
        },
      ],
      answerSummary: t(
        '$K_0$ 圧密は $\\eta_0 < M$ の直線で破壊に至らず、側圧一定三軸圧縮は勾配 3 で破壊線に向かう',
        '$K_0$ follows $\\eta_0 < M$ safely below failure while constant-$\\sigma\'_3$ drained compression climbs at slope 3'
      ),
    },
  ];
}
