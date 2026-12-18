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
  ];
}
