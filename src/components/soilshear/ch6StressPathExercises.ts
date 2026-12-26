import type {
  StressPathDrainage,
  StressPathSoilState,
} from '../../utils/soilStressPathPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface SoilShearCh6Preset {
  drainage: StressPathDrainage;
  soilState: StressPathSoilState;
  p0PrimeKpa: number;
  backPressureKpa: number;
  criticalRatioM: number;
  progress: number;
}

export function buildSoilShearCh6Exercises(
  applyPreset: (preset: SoilShearCh6Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch6-q1',
      title: t(
        '問1：側圧一定 CD 三軸圧縮試験の有効応力経路勾配と限界状態到達',
        'Q1: Effective Stress Path Slope & Critical-State $q_{cv}$ in Drained Compression'
      ),
      category: t('排水応力経路（CD）', 'Drained Stress Path (CD)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        "限界状態応力比 $M = 1.2$ の正規圧密土を等方圧密圧力 $p'_0 = 100$ kPa（$u_0 = 0$ kPa）に圧密したのち、側圧一定のまま排水三軸圧縮せん断（CD、経路勾配 $\\Delta q / \\Delta p' = 3$）を行った。有効応力経路が限界状態線 $q = M p'$ に到達するときの主応力差 $q_{cv}$（kPa）を求めよ。",
        "A normally consolidated soil with critical-state ratio $M = 1.2$ is isotropically consolidated to $p'_0 = 100$ kPa ($u_0 = 0$) and sheared in constant-cell-pressure drained triaxial compression (CD, slope $\\Delta q / \\Delta p' = 3$). Find the deviator stress $q_{cv}$ (kPa) where the path meets the CSL ($q = M p'$)."
      ),
      kind: 'numeric',
      expectedValue: 200,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t(
        "$p' = p'_0 + q / 3$ を $q = M p'$ に代入して $q_{cv} = 3 M p'_0 / (3 - M)$ で解きます。",
        "Substitute $p' = p'_0 + q/3$ into $q = M p'$ to obtain $q_{cv} = 3 M p'_0 / (3 - M)$."
      ),
      hint: t(
        '$3 \\times 1.2 \\times 100 / (3 - 1.2) = 360 / 1.8 = 200$ kPa です。',
        '$3 \\times 1.2 \\times 100 / (3 - 1.2) = 360 / 1.8 = 200$ kPa.'
      ),
      steps: [
        {
          label: t(
            '排水経路と限界状態線（CSL）の連立式を立てる',
            'Intersect the CD stress path with the Critical State Line (CSL)'
          ),
          math: "p' = p'_0 + \\frac{q}{3},\\qquad q = M p' \\implies q_{cv} = \\frac{3 M p'_0}{3 - M}",
        },
        {
          label: t('数値を代入する', 'Substitute the given values'),
          math: 'q_{cv} = \\frac{3 \\times 1.2 \\times 100}{3 - 1.2} = \\frac{360}{1.8} = 200.0\\text{ kPa}',
        },
      ],
      answerSummary: t(
        "$q_{cv} = 200.0$ kPa（$p'_{cv} = 166.7$ kPa）",
        "$q_{cv} = 200.0$ kPa ($p'_{cv} = 166.7$ kPa)"
      ),
      onApplyPreset: () =>
        applyPreset({
          drainage: 'CD',
          soilState: 'nc-clay',
          p0PrimeKpa: 100,
          backPressureKpa: 0,
          criticalRatioM: 1.2,
          progress: 1.0,
        }),
    },
    {
      id: 'shear-ch6-q2',
      title: t(
        '問2：TSP と ESP の水平距離からの間隙水圧 $u$ 読み取り',
        'Q2: Reading Pore Water Pressure $u$ from the Horizontal Gap Between TSP and ESP'
      ),
      category: t('全応力経路と有効応力経路', 'TSP vs. ESP Geometry'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        "ある非排水三軸圧縮試験（CŪ）のある時点で、同じ軸差応力 $q = 90$ kPa における全応力経路（TSP）上の座標が $p = 190$ kPa、有効応力経路（ESP）上の座標が $p' = 115$ kPa であった。このときの間隙水圧 $u$（kPa）を求めよ。",
        "At a stage of an undrained triaxial compression test (CŪ) with deviator stress $q = 90$ kPa, the total stress path (TSP) lies at $p = 190$ kPa and the effective stress path (ESP) lies at $p' = 115$ kPa. Find the pore water pressure $u$ (kPa)."
      ),
      kind: 'numeric',
      expectedValue: 75,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '同じ $q$ 上での TSP と ESP の水平距離 $p - p\'$ が間隙水圧 $u$ に一致します。',
        'The horizontal separation $p - p\'$ at constant $q$ equals pore water pressure $u$.'
      ),
      hint: t(
        '$u = p - p\' = 190 - 115$ を計算します。',
        'Compute $u = p - p\' = 190 - 115$.'
      ),
      steps: [
        {
          label: t(
            'テルツァーギの有効応力式を $p$–$q$ パラメータで書く',
            'Express Terzaghi effective stress using $p$ and $p\'$'
          ),
          math: "p' = p - u \\implies u = p - p'",
        },
        {
          label: t('水平距離から $u$ を算出する', 'Calculate $u$ from the horizontal gap'),
          math: 'u = 190 - 115 = 75.0\\text{ kPa}',
        },
      ],
      answerSummary: t(
        '$u = 75.0$ kPa（ESP は TSP の左側へ 75 kPa シフト）',
        '$u = 75.0$ kPa (ESP shifted 75 kPa left of TSP)'
      ),
      onApplyPreset: () =>
        applyPreset({
          drainage: 'CU-bar',
          soilState: 'nc-clay',
          p0PrimeKpa: 120,
          backPressureKpa: 40,
          criticalRatioM: 1.2,
          progress: 0.7,
        }),
    },
    {
      id: 'shear-ch6-q3',
      title: t(
        '問3：過圧密粘土・密な砂の CŪ せん断における変相線（PTL）と ESP の曲がり方向',
        'Q3: Phase Transformation Line (PTL) & ESP Turnaround in OC Clay / Dense Sand'
      ),
      category: t('ダイレイタンシーと応力経路', 'Dilatancy & Stress Paths'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '過圧密粘土または密な飽和砂を非排水三軸圧縮試験（CŪ）でせん断した場合、変相線（PTL）を通過した直後に生じる挙動として正しいものはどれか。',
        'In an undrained triaxial compression test (CŪ) on overconsolidated clay or dense saturated sand, what happens immediately after the effective stress path crosses the phase transformation line (PTL)?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            'ダイレイタンシー傾向が収縮から膨張へ反転し、過剰間隙水圧の増分 $d(\\Delta u)$ が負となって ESP が右上方（$p\'$ 増大側）へ曲がる',
            'Tendency reverses from contraction to dilation, $d(\\Delta u)$ turns negative, and the ESP bends up and to the right (increasing $p\'$)'
          ),
        },
        {
          id: 'b',
          label: t(
            '正の過剰間隙水圧が急増し続け、ESP は原点 $(p\' = 0, q = 0)$ へ向かって左へ倒れ込む',
            'Positive excess pore pressure keeps surging and the ESP collapses leftward toward the origin ($p\' = 0, q = 0$)'
          ),
        },
        {
          id: 'c',
          label: t(
            '体積膨張が完全に許容され、ESP は傾き $1:1$ の直線に変わる',
            'Full volumetric expansion is allowed and the ESP turns into a straight line of slope $1:1$'
          ),
        },
        {
          id: 'd',
          label: t(
            '軸差応力 $q$ はただちにゼロへ低下し、再び上昇することはない',
            'Deviator stress $q$ drops immediately to zero and cannot increase again'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '変相線（PTL）は $dp\' = 0$（水圧上昇から低下への転換点）であり、そこを越えると負の水圧増分により有効拘束圧が回復して強度が増加します。',
        'PTL marks $dp\' = 0$ where pore pressure switches from rising to falling; beyond it, negative increments restore $p\'$ and raise shear resistance.'
      ),
      steps: [
        {
          label: t('変相線（PTL）到達前', 'Before crossing PTL'),
          math: t(
            "\\text{初期収縮傾向 } \\implies \\Delta u > 0,\\quad p' \\text{ 減少 (ESP 左曲がり)}",
            "\\text{Initial contraction } \\implies \\Delta u > 0,\\quad p' \\text{ falls (ESP left)}"
          ),
        },
        {
          label: t('変相線（PTL）通過後', 'After crossing PTL'),
          math: t(
            "\\text{正のダイレイタンシー（膨張傾向） } \\implies d(\\Delta u) < 0,\\quad p' \\text{ 増大 (ESP 右曲がり)}",
            "\\text{Positive dilatancy (dilation) } \\implies d(\\Delta u) < 0,\\quad p' \\text{ rises (ESP right)}"
          ),
        },
      ],
      answerSummary: t(
        'PTL を越えると膨張傾向へ反転して $d(\\Delta u) < 0$ となり、ESP が右上方へ曲がって CSL へ向かう',
        'Beyond PTL, dilation produces $d(\\Delta u) < 0$ and bends the ESP rightward toward the CSL'
      ),
      onApplyPreset: () =>
        applyPreset({
          drainage: 'CU-bar',
          soilState: 'oc-dense',
          p0PrimeKpa: 100,
          backPressureKpa: 20,
          criticalRatioM: 1.2,
          progress: 1.0,
        }),
    },
    {
      id: 'shear-ch6-q4',
      title: t(
        '問4：限界状態線（CSL）上での破壊応力比判定',
        'Q4: Checking Critical-State Failure Using $q_f = M p\'_f$'
      ),
      category: t('限界状態理論', 'Critical State Mechanics'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        "限界状態応力比 $M = 1.25$ の土が、ある非排水せん断中に有効平均応力 $p' = 80$ kPa まで低下した状態で限界状態線（CSL: $q = M p'$）に到達した。この瞬間の軸差応力 $q_f$（kPa）を求めよ。",
        "During undrained shear of a soil with critical-state ratio $M = 1.25$, mean effective stress drops to $p' = 80$ kPa as the effective stress path reaches the CSL ($q = M p'$). Compute the deviator stress $q_f$ (kPa) at that point."
      ),
      kind: 'numeric',
      expectedValue: 100,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        'CSL 上では $q_f = M p\'_f$ が成り立ちます。',
        'On the CSL, $q_f = M p\'_f$ holds directly.'
      ),
      hint: t(
        '$1.25 \\times 80 = 100$ kPa です。排水試験よりも $p\'$ が低下しているため $q_f$ は小さくなります。',
        '$1.25 \\times 80 = 100$ kPa. Reduced $p\'$ lowers the undrained failure deviator stress compared with CD shear.'
      ),
      steps: [
        {
          label: t('限界状態線（CSL）の定義式を用いる', 'Apply the Critical State Line (CSL) equation'),
          math: "q_f = M p'_f = 1.25 \\times 80 = 100.0\\text{ kPa}",
        },
        {
          label: t('応力比 $\\eta$ が $M$ に一致することを確認', 'Confirm mobilized ratio $\\eta = M$'),
          math: "\\eta = \\frac{q_f}{p'_f} = \\frac{100}{80} = 1.25 = M",
        },
      ],
      answerSummary: t(
        "$q_f = 100.0$ kPa（応力比 $\\eta = q/p' = 1.25 = M$）",
        "$q_f = 100.0$ kPa (stress ratio $\\eta = q/p' = 1.25 = M$)"
      ),
      onApplyPreset: () =>
        applyPreset({
          drainage: 'CU-bar',
          soilState: 'nc-clay',
          p0PrimeKpa: 140,
          backPressureKpa: 0,
          criticalRatioM: 1.25,
          progress: 1.0,
        }),
    },
    {
      id: 'shear-ch6-q5',
      title: t(
        '問5：緩い飽和砂の負のダイレイタンシーと液状化の因果関係',
        'Q5: Causal Link Between Negative Dilatancy and Soil Liquefaction'
      ),
      category: t('液状化メカニズム', 'Liquefaction Mechanism'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '地震時の繰り返しせん断を受けた緩い飽和砂地盤が液状化に至る物理的因果関係として、最も適切な説明はどれか。',
        'Which sequence correctly explains how loose saturated sand liquefies during rapid cyclic earthquake shearing?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '負のダイレイタンシー（収縮傾向）が非排水条件で拘束される → 正の過剰間隙水圧 $\\Delta u$ が蓄積 → 有効応力 $p\' = p - u$ がゼロに近づきせん断抵抗を失う',
            'Contractive (negative dilatancy) tendency is blocked undrained → positive excess pore pressure $\\Delta u$ builds up → effective stress $p\' = p - u$ approaches zero and shear resistance collapses'
          ),
        },
        {
          id: 'b',
          label: t(
            '正のダイレイタンシー（膨張傾向）により負の水圧が蓄積 → 有効応力 $p\'$ が急増して地盤が流体化する',
            'Dilative (positive dilatancy) tendency creates negative pore pressure → effective stress $p\'$ surges and turns sand into liquid'
          ),
        },
        {
          id: 'c',
          label: t(
            '透水係数が極端に大きいため間隙水が一瞬で抜け、骨格粒子が浮遊する',
            'Extremely high permeability drains all water instantly, suspending the soil grains'
          ),
        },
        {
          id: 'd',
          label: t(
            '有効粘着力 $c\'$ が時間とともに負の値に変化することで液状化が生じる',
            'Effective cohesion $c\'$ becomes negative over time, triggering liquefaction'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '砂のせん断強さは有効応力 $p\'$ に比例します（$q_f = M p\'$）。$u$ が上載圧 $p$ に近づくと $p\' \\to 0$ となり液状化します。',
        'Frictional sand resistance scales with $p\'$ ($q_f = M p\'$); when $u$ approaches total mean stress $p$, $p\' \\to 0$ and liquefaction occurs.'
      ),
      steps: [
        {
          label: t('非排水条件での水圧発生', 'Pore-pressure buildup under undrained shear'),
          math: t(
            '\\text{緩い砂の収縮傾向 } (\\varepsilon_v = 0) \\implies \\Delta u > 0 \\text{ が累積}',
            '\\text{Contractive loose sand } (\\varepsilon_v = 0) \\implies \\Delta u > 0 \\text{ accumulates}'
          ),
        },
        {
          label: t('有効応力とせん断強度の喪失', 'Loss of effective stress and shear strength'),
          math: "p' = p - u \\to 0 \\implies q_f = M p' \\to 0",
        },
      ],
      answerSummary: t(
        '負のダイレイタンシー（非排水）→ $\\Delta u > 0$ 蓄積 → $p\' \\to 0$ → せん断抵抗喪失（液状化）',
        'Negative dilatancy (undrained) → $\\Delta u > 0$ accumulation → $p\' \\to 0$ → loss of shear resistance (liquefaction)'
      ),
      onApplyPreset: () =>
        applyPreset({
          drainage: 'CU-bar',
          soilState: 'loose-sand',
          p0PrimeKpa: 120,
          backPressureKpa: 20,
          criticalRatioM: 1.2,
          progress: 1.0,
        }),
    },
  ];
}
