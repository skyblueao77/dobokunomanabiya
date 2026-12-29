import type { UnitId } from './unitRegistry';

export interface LocalizedUnitAssumptions {
  /** Short sign or modeling convention badge (e.g., 圧縮正・引張負). */
  readonly convention: string;
  /** 3 concise core modeling assumptions. */
  readonly assumptions: readonly string[];
  /** 2–3 concise applicability boundaries / out-of-scope effects. */
  readonly limitations: readonly string[];
  /** Optional 1–2 sentence hands-on pitfall note for key units. */
  readonly pitfallTip?: string;
}

export interface UnitAssumptionSpec {
  readonly ja: LocalizedUnitAssumptions;
  readonly en: LocalizedUnitAssumptions;
}

/**
 * Bilingual basic assumptions & limitations for all 18 units.
 * Loaded dynamically by UnitAssumptionsCard so this catalog stays out of
 * initial entry JS, SW precache, and CourseModuleShell chunks.
 *
 * Conventions:
 * - Soil mechanics: compression positive (+), tension negative (−)
 * - Structural mechanics: BMD tension-side positive, downward deflection positive
 * - Hydraulics: standard gravity g = 9.80665 m/s², downward bed slope I > 0
 * - Use Unicode prime (′) rather than ASCII apostrophe for effective-stress symbols
 */
export const UNIT_ASSUMPTIONS: Record<UnitId, UnitAssumptionSpec> = {
  'mohr-circle': {
    ja: {
      convention: '圧縮正（＋）・引張負（−）',
      assumptions: [
        '2次元平面応力状態かつ微小変形を仮定し、局所的な力のつり合いから応力変換を導く。',
        '有効応力はテルツァーギの原理（σ′ = σ − u）に従い、間隙水圧 u は等方的に作用するとみなす。',
        '破壊規準は線形のモール・クーロン包絡線（τf = c′ + σ′ tanφ′）で表す。',
      ],
      limitations: [
        '中間主応力 σ2 の影響や3次元破壊曲面（Matsuoka–Nakai 等）は反映しない。',
        '引張領域（σ′ < 0）でのひび割れ発生や非線形の破壊包絡線、異方性・ひずみ軟化は対象外。',
      ],
      pitfallTip:
        '土質力学は圧縮が正（＋）なので、機械工学のテキストとは σ と τ の向きが逆になります。間隙水圧 u を上げていくと、円の半径は変わらないまま左へ平行移動して破壊線に近づく様子を試してみてください。',
    },
    en: {
      convention: 'Compression (+) / Tension (−)',
      assumptions: [
        'Assumes a 2D plane stress state with small deformations derived from local equilibrium.',
        'Effective stress follows Terzaghi principle (σ′ = σ − u) with isotropic pore water pressure u.',
        'Failure follows the linear Mohr–Coulomb envelope (τf = c′ + σ′ tanφ′).',
      ],
      limitations: [
        'Intermediate principal stress σ2 and 3D failure surfaces are not included.',
        'Tension cracking (σ′ < 0), curved failure envelopes, anisotropy, and strain softening are excluded.',
      ],
      pitfallTip:
        'Soil mechanics treats compression as positive (+), opposite to most mechanical engineering texts. Increase pore water pressure u and watch the circle slide left at constant radius until it touches the failure envelope.',
    },
  },
  'rankine-earth-pressure': {
    ja: {
      convention: '圧縮正（＋）・水平面基準',
      assumptions: [
        '背面は水平で、壁背面は鉛直かつ平滑（壁面摩擦角 δ = 0°）と仮定する。',
        '均質・等方な半無限地盤が全体に塑性平衡（主働または受働状態）に達した状態を対象とする。',
        '土圧係数 Ka・Kp および引張亀裂深さ z0 はモール・クーロン規準から算定する。',
      ],
      limitations: [
        '壁面摩擦 δ ≠ 0°、背面傾斜、擁壁の傾斜・曲面（クーロン土圧等）は表現しない。',
        '地震時土圧（物部・岡部式）、地下水浸透流、上載荷重分布、壁変位量の違いは対象外。',
      ],
    },
    en: {
      convention: 'Compression (+) / Level Backfill',
      assumptions: [
        'Horizontal backfill with a vertical, frictionless wall back (wall friction angle δ = 0°).',
        'Homogeneous, isotropic semi-infinite soil fully mobilized in active or passive plastic equilibrium.',
        'Coefficients Ka, Kp and tension-crack depth z0 are derived from the Mohr–Coulomb criterion.',
      ],
      limitations: [
        'Wall friction (δ ≠ 0°), sloped backfill, and battered walls (Coulomb earth pressure) are excluded.',
        'Seismic earth pressure, seepage forces, surcharge loads, and displacement-dependent mobilization are omitted.',
      ],
    },
  },
  'soil-strain-shear': {
    ja: {
      convention: '圧縮正（＋）・有効応力基準',
      assumptions: [
        '土質力学の圧縮正規約により、収縮ひずみ・体積減少（εv > 0）を正と定義する。',
        '要素試験（一面せん断・三軸 CD/CU）では供試体内の応力・ひずみ分布を一様とみなす。',
        '破壊条件と限界状態線（CSL）は等方・均質な連続体要素および飽和条件を基本とする。',
      ],
      limitations: [
        '一面せん断での主応力軸回転や、三軸試験の端面摩擦・供試体内部のせん断帯局所化は無視する。',
        '不飽和土のサクション効果、異方圧密履歴、高サイクル繰返し載荷の詳細構成式は対象外。',
      ],
    },
    en: {
      convention: 'Compression (+) / Effective Stress',
      assumptions: [
        'Following soil mechanics convention, contractive axial and volumetric strains (εv > 0) are positive.',
        'Element tests (direct shear and triaxial CD/CU) assume uniform stress and strain inside the specimen.',
        'Failure criteria and the critical state line (CSL) assume homogeneous, isotropic, saturated elements.',
      ],
      limitations: [
        'Principal-stress rotation in direct shear, end-platen friction, and shear-band localization are neglected.',
        'Unsaturated suction, anisotropic consolidation history, and detailed cyclic constitutive laws are excluded.',
      ],
    },
  },
  'geomechanics-continuum': {
    ja: {
      convention: '圧縮正（＋）・等方線形弾性',
      assumptions: [
        '微小ひずみ・小変位を仮定し、応力テンソルは角運動量つり合いから対称（σij = σji）とする。',
        '地盤の応力増分（Boussinesq・帯荷重）は均質・等方な半無限線形弾性体（E, ν 一定）として解く。',
        '複合荷重や即時沈下は線形弾性範囲における重ね合わせの原理を適用する。',
      ],
      limitations: [
        '深度による剛性変化、成層地盤、塑性に達した領域の応力再配分は反映しない。',
        '圧密による時間依存沈下や間隙水圧の消散過程、大ひずみ効果は対象外。',
      ],
    },
    en: {
      convention: 'Compression (+) / Linear Elastic',
      assumptions: [
        'Small strains and displacements with symmetric stress tensors (σij = σji) from moment equilibrium.',
        'Boussinesq point and strip load solutions treat soil as a homogeneous, isotropic linear elastic half-space.',
        'Combined loads and immediate settlement rely on linear elastic superposition (constant E and ν).',
      ],
      limitations: [
        'Depth-varying stiffness, layered profiles, and plastic stress redistribution are not captured.',
        'Time-dependent consolidation settlement, dissipation, and finite-strain effects are excluded.',
      ],
    },
  },
  'soil-consolidation': {
    ja: {
      convention: '圧縮正（＋）・一次元排水',
      assumptions: [
        '均質な完全飽和粘土層が鉛直方向のみに圧縮・排水し、土粒子と間隙水は非圧縮とみなす。',
        '排水はダルシー則に従い、透水係数 k・体積圧縮係数 mv・圧密係数 cv は圧密中一定とする。',
        '上載荷重は瞬時かつ一様に載荷され、有効応力増分 Δσ′ = u0 − u に従って沈下が進行する。',
      ],
      limitations: [
        '二次圧密（クリープ）および過圧密・正規圧密をまたぐ段階的履歴（e–log p′ 折れ線）の厳密評価は対象外。',
        '水平排水を伴う2次元・3次元圧密やバーチカルドレーン、大変形に伴う層厚変化・自重変化は無視する。',
      ],
    },
    en: {
      convention: 'Compression (+) / 1D Drainage',
      assumptions: [
        'Homogeneous, fully saturated clay compresses and drains solely vertically with incompressible solids and pore water.',
        'Flow obeys Darcy law with constant hydraulic conductivity k, volume compressibility mv, and consolidation coefficient cv.',
        'Load is applied instantaneously and uniformly, transferring excess pore pressure into effective stress (Δσ′ = u0 − u).',
      ],
      limitations: [
        'Secondary compression (creep) and detailed transitions across preconsolidation stress are excluded.',
        '2D/3D lateral drainage, vertical drains, finite-strain thickness reduction, and self-weight variations are omitted.',
      ],
    },
  },
  'beam-sfd-bmd': {
    ja: {
      convention: 'BMD 下側引張正・たわみ下向き正',
      assumptions: [
        '静定単純梁（ピン支点・ローラー支点）の微小変形・力のつり合いのみを扱う。',
        '断面は一様かつ平面保持（オイラー・ベルヌーイ仮定）が成り立ち、軸力は生じない。',
        '曲げモーメントは梁の下側が引張となる向きを正、せん断力は左上がりを正と定義する。',
      ],
      limitations: [
        '不静定梁、せん断変形（ティモシェンコ梁）、ねじり、幾何非線形は対象外。',
        '支点沈下・温度変化・材料降伏（塑性ヒンジ）および動的荷重効果は考慮しない。',
      ],
      pitfallTip:
        'BMD は下側が引張のときを正として下に描く規約です。集中荷重 P を左右の支点付近へ寄せると、SFD がゼロを横切る位置と曲げモーメントのピークがどう連動するか動かして確かめてみてください。',
    },
    en: {
      convention: 'BMD Tension-Side (+) / Downward (+)',
      assumptions: [
        'Statically determinate simply supported beam (pin and roller) under small displacements.',
        'Uniform Euler–Bernoulli cross section with plane sections remaining plane and zero axial force.',
        'Bending moment is positive when bottom fibers are in tension; shear follows standard equilibrium.',
      ],
      limitations: [
        'Indeterminate beams, shear deformation (Timoshenko), torsion, and geometric nonlinearity are excluded.',
        'Support settlement, thermal loads, yielding (plastic hinges), and dynamic effects are omitted.',
      ],
      pitfallTip:
        'In Japanese textbooks, BMD is plotted downward when bottom fibers are in tension (+). Drag the point load P near either support to see how the SFD zero-crossing locks directly onto the bending-moment peak.',
    },
  },
  'cantilever-beam': {
    ja: {
      convention: 'BMD 下側引張正・たわみ下向き正',
      assumptions: [
        '固定端で鉛直変位とたわみ角が完全に拘束された一様断面の線形弾性片持ち梁とする。',
        'オイラー・ベルヌーイ梁理論に従い、微小たわみ角から曲率を v″ = −M / EI で近似する。',
        'BMD は下側引張正（下向き荷重で上側描画の負値）、鉛直たわみ v は下向きを正とする。',
      ],
      limitations: [
        'せん断変形、固定端の回転ばね（基礎の柔らかさ）、大変形による軸力連成は無視する。',
        '変断面・材料非線形（ひび割れ・降伏）・横座屈や動的応答は対象外。',
      ],
    },
    en: {
      convention: 'BMD Tension-Side (+) / Downward (+)',
      assumptions: [
        'Uniform linear elastic cantilever fully fixed (zero deflection and slope) at the support.',
        'Euler–Bernoulli beam theory with small slopes, approximating curvature by v″ = −M / EI.',
        'BMD is tension-side positive (hogging plotted on top as negative); deflection v is downward positive.',
      ],
      limitations: [
        'Shear deformation, flexible support rotation, and large-deflection axial coupling are neglected.',
        'Non-prismatic sections, material nonlinearity (cracking/yielding), buckling, and dynamics are excluded.',
      ],
    },
  },
  'structural-energy-influence': {
    ja: {
      convention: 'BMD 下側引張正・線形弾性体',
      assumptions: [
        '線形弾性・微小変位を仮定し、弾性体では重ね合わせの原理が成立するものとする。',
        '相反定理（Maxwell–Betti）およびカステリアーノの定理は荷重経路に依存しない保存系に適用する。',
        '影響線は単位荷重（P = 1）を準静的に移動させたときの線形応答を表す。',
      ],
      limitations: [
        '材料非線形・摩擦・支点の片側接触などエネルギー損失や非対称性がある系には適用不可。',
        '移動荷重の動的衝撃効果、大変形、せん断・ねじり変形（明示項目以外）は無視する。',
      ],
      pitfallTip:
        '単位荷重法の積分でいちばん多いミスは、実モーメント M と仮想モーメント M̄ の符号合わせです。求めたい変位と逆向きに単位荷重を置くと答えが負で出るので、まずは符号だけで向きを確認する癖をつけるのがコツです。',
    },
    en: {
      convention: 'BMD Tension-Side (+) / Linear Elastic',
      assumptions: [
        'Linear elastic behavior with small displacements so superposition holds for elastic bodies.',
        'Maxwell–Betti reciprocity and Castigliano theorems require path-independent conservative systems.',
        'Influence lines represent quasi-static linear responses to a moving unit load (P = 1).',
      ],
      limitations: [
        'Inapplicable to material nonlinearity, friction, unilateral contacts, or non-conservative systems.',
        'Dynamic impact, large deflections, and unmodeled shear or torsional deformations are excluded.',
      ],
      pitfallTip:
        'The most frequent slip in the unit load method is mismatching signs between real and virtual moments. Try reversing your assumed unit load: the magnitude stays identical and only the sign flips, giving a quick directional sanity check.',
    },
  },
  'matrix-structural-analysis': {
    ja: {
      convention: '直接剛性法・微小変位線形弾性',
      assumptions: [
        '全要素はフックの法則に従う線形弾性体で、微小変位・小回転のもとで剛性行列を組み立てる。',
        '2D トラス要素はピン接合で軸力のみ、梁要素は 3 次 Hermite 補間によるオイラー・ベルヌーイ梁とする。',
        '拘束条件の適用により正定値対称行列 Kff を解き、変位 uf から反力と部材力を回収する。',
      ],
      limitations: [
        '座屈（幾何剛性行列）、P–Δ 効果、せん断変形、接合部の半剛結や塑性化は考慮しない。',
        '本単元の数値モデルは小規模な教育用要素数に限定され、動的解析や減衰は対象外。',
      ],
    },
    en: {
      convention: 'Direct Stiffness / Linear Elastic',
      assumptions: [
        'All members are linear elastic (Hookean) with stiffness assembled under small displacements and rotations.',
        '2D truss elements carry axial force only (pinned joints); beam elements use cubic Hermite Euler–Bernoulli theory.',
        'Boundary conditions yield a symmetric positive-definite reduced matrix Kff for solving uf and member forces.',
      ],
      limitations: [
        'Buckling (geometric stiffness), P–Δ effects, shear deformation, semi-rigid joints, and yielding are omitted.',
        'Examples use small educational meshes; dynamic analysis and damping are out of scope.',
      ],
    },
  },
  'finite-element-method': {
    ja: {
      convention: '弱形式・線形弾性連続体',
      assumptions: [
        '支配方程式を弱形式（ガラーキン法）に離散化し、要素間の変位連続性（適合要素）を満たす。',
        '2次元平面弾性は定ひずみ三角形（CST）要素による平面応力または平面ひずみ状態を仮定する。',
        '剛性行列の組立には十分な境界条件を与えて剛体変位を完全に拘束する。',
      ],
      limitations: [
        'CST 要素は要素内ひずみ一定のため、曲げ卓越場では過剛性（せん断ロッキング傾向）を生じる。',
        '大変形・材料非線形・接触・破壊進展・3次元問題・メッシュ自動生成の検証は対象外。',
      ],
    },
    en: {
      convention: 'Weak Form / Linear Elastic Continuum',
      assumptions: [
        'Governing PDEs are discretized via Galerkin weak form using conforming inter-element displacement fields.',
        '2D plane elasticity uses constant-strain triangle (CST) elements under plane stress or plane strain.',
        'Essential boundary conditions fully eliminate rigid-body modes before solving the global system.',
      ],
      limitations: [
        'CST elements represent constant strain per element and exhibit overly stiff response in bending.',
        'Large deformation, plasticity, contact, crack propagation, 3D solids, and adaptive remeshing are excluded.',
      ],
    },
  },
  'fluid-equations-laminar': {
    ja: {
      convention: 'g = 9.80665 m/s²・非圧縮ニュートン流体',
      assumptions: [
        '密度 ρ と粘性係数 μ が一定の非圧縮性ニュートン流体を仮定する。',
        '平板間・円管層流の解析解は定常・十分発達した1方向層流で、壁面はすべりなし条件を満たす。',
        '重力加速度は g = 9.80665 m/s²、円管の摩擦損失係数は f = 64 / Re（層流域）を用いる。',
      ],
      limitations: [
        '非ニュートン流体、圧縮性・キャビテーション、助走区間（未発達流れ）は表現しない。',
        '円管でおおよそ Re > 2300 の遷移・乱流域ではハーゲン・ポアズイユ解が成立しない。',
      ],
    },
    en: {
      convention: 'g = 9.80665 m/s² / Incompressible Laminar',
      assumptions: [
        'Incompressible Newtonian fluid with constant density ρ and dynamic viscosity μ.',
        'Parallel-plate and pipe solutions assume steady, fully developed 1D laminar flow with no-slip walls.',
        'Uses standard gravity g = 9.80665 m/s² and Darcy friction factor f = 64 / Re in laminar pipe flow.',
      ],
      limitations: [
        'Non-Newtonian fluids, compressibility, cavitation, and entrance-region development are not modeled.',
        'Above roughly Re = 2300 in pipes, transitional or turbulent eddies invalidate the Hagen–Poiseuille profile.',
      ],
    },
  },
  'turbulence-pipe-loss': {
    ja: {
      convention: 'g = 9.80665 m/s²・定常満管流れ',
      assumptions: [
        '定常・非圧縮性で断面が完全に満たされた円管流れ（満管）を仮定し、平均流速 v で評価する。',
        '摩擦損失はダルシー・ワイズバッハ式とコールブルック・ホワイト式（ムーディ線図）に従う。',
        '重力加速度は g = 9.80665 m/s² とし、レイノルズ応力は時間平均操作（RANS）の枠組みで扱う。',
      ],
      limitations: [
        '分岐・弁・曲管などの局所損失（個別明示時以外）、水撃作用（非定常）、気液二相流は対象外。',
        '壁面粗さ ε は等価砂粒粗さであり、経年劣化やスライム付着に伴う実測ばらつきは含まない。',
      ],
    },
    en: {
      convention: 'g = 9.80665 m/s² / Full Steady Pipe',
      assumptions: [
        'Steady, incompressible flow completely filling a circular pipe evaluated with mean velocity v.',
        'Friction loss follows the Darcy–Weisbach equation and Colebrook–White relation (Moody chart).',
        'Uses g = 9.80665 m/s²; turbulent momentum flux is framed using Reynolds-averaged equations (RANS).',
      ],
      limitations: [
        'Minor losses (bends/valves unless added), water hammer transients, and two-phase flows are excluded.',
        'Equivalent sand roughness ε does not automatically account for aging corrosion or biofouling.',
      ],
    },
  },
  'open-channel-flow': {
    ja: {
      convention: 'g = 9.80665 m/s²・下り勾配 I > 0',
      assumptions: [
        '断面形状・粗度係数 n・水路床勾配 I（下り勾配 I > 0）が一様なプリズム水路の定常等流を仮定する。',
        '静水圧分布・ゆるやかな河床勾配のもとでエネルギー勾配 Ie = 水面勾配 Iw = 床勾配 I とみなす。',
        '重力加速度は g = 9.80665 m/s²、速度・運動量補正係数は α = β = 1 とおく。',
      ],
      limitations: [
        '堰・合流部・断面急変部などの不等流・跳水・空気連行や河床変動（掃流砂）は対象外。',
        '非常に急勾配の水路（cosθ ≈ 1 が崩れる条件）や極端に浅い水深では静水圧・n 一定仮定が破綻する。',
      ],
      pitfallTip:
        '水深 h が増えると断面積 A だけでなく潤辺 P も増えるため、径深 R はそのまま比例しては増えません。勾配 I や粗度係数 n を極端に振って、同じ水深でも常流と射流が入れ替わる境目を確かめてみてください。',
    },
    en: {
      convention: 'g = 9.80665 m/s² / Downward Slope I > 0',
      assumptions: [
        'Steady uniform flow in a prismatic channel with constant cross section, Manning n, and slope I > 0.',
        'Hydrostatic pressure on mild slopes so energy, water-surface, and bed slopes coincide (Ie = Iw = I).',
        'Uses standard gravity g = 9.80665 m/s² and uniform velocity coefficients (α = β = 1).',
      ],
      limitations: [
        'Varied flow near weirs/junctions, hydraulic jumps, air entrainment, and sediment transport are excluded.',
        'Steep slopes (where cosθ ≈ 1 breaks down) and very shallow flow invalidate constant n assumptions.',
      ],
      pitfallTip:
        'Raising depth h increases both area A and wetted perimeter P, so hydraulic radius R does not grow linearly. Push slope I or roughness n to extremes to spot where the same depth crosses between subcritical and supercritical flow.',
    },
  },
  'compound-channel-roughness': {
    ja: {
      convention: 'g = 9.80665 m/s²・下り勾配 I > 0',
      assumptions: [
        '低水路と高水敷に鉛直の仮想境界面で分割し、各領域の潤辺 Pi には仮想境界面を含めない。',
        '全領域で同一の水面・エネルギー勾配 I（下り勾配 I > 0）および静水圧分布を仮定する。',
        '等価粗度は Horton–Einstein 型の分割等流仮定に基づき、エネルギー補正係数 α は領域合成で求める。',
      ],
      limitations: [
        '低水路と高水敷の界面に生じる強い水平渦・運動量交換（せん断混合）は考慮していない。',
        '植生繁茂・護岸段差・非対称平面蛇行による二次流や土砂堆積を伴う実河川現象は対象外。',
      ],
    },
    en: {
      convention: 'g = 9.80665 m/s² / Downward Slope I > 0',
      assumptions: [
        'Vertical imaginary planes divide main channel and floodplains; they are excluded from wetted perimeter Pi.',
        'All sub-sections share the same downward slope I > 0 under steady uniform flow and hydrostatic pressure.',
        'Composite roughness follows Horton–Einstein sub-section equality; Coriolis α is synthesized across zones.',
      ],
      limitations: [
        'Horizontal shear vortices and momentum exchange across the main-channel/floodplain interface are neglected.',
        'Submerged vegetation drag, meandering secondary currents, and mobile-bed changes are out of scope.',
      ],
    },
  },
  'specific-energy-jump': {
    ja: {
      convention: 'g = 9.80665 m/s²・静水圧分布',
      assumptions: [
        '短区間の水路で摩擦損失が無視でき、比エネルギー E（交代水深）または比力 M（跳水）が保存されるとする。',
        '矩形断面・平行流・静水圧分布・補正係数 α = β = 1 および g = 9.80665 m/s² を仮定する。',
        'ベランジェ式は水平矩形水路で外部摩擦力・河床勾配重力が無視できる定常跳水に適用する。',
      ],
      limitations: [
        '長距離の床面摩擦や急勾配水路での底面圧力低下、波状跳水（低フルード数）は厳密には表現しない。',
        '空気連行、局所洗掘、跳水長・乱れ減勢の詳細な3次元流動構造は対象外。',
      ],
    },
    en: {
      convention: 'g = 9.80665 m/s² / Hydrostatic Flow',
      assumptions: [
        'Short reach where bed friction is negligible, conserving specific energy E or momentum flux M across the jump.',
        'Rectangular section, parallel hydrostatic streamlines, α = β = 1, and g = 9.80665 m/s².',
        'The Belanger equation assumes a steady hydraulic jump on a horizontal rectangular bed without external drag.',
      ],
      limitations: [
        'Long-reach friction, steep-bed weight components, and undular jumps at low Froude numbers deviate from theory.',
        'Air entrainment, local scour, jump length, and 3D turbulent dissipation structures are excluded.',
      ],
    },
  },
  'gradually-varied-flow': {
    ja: {
      convention: 'g = 9.80665 m/s²・下り勾配 I > 0',
      assumptions: [
        '定常流で水深変化が緩やかな漸変流とし、静水圧分布・平行流・g = 9.80665 m/s² を仮定する。',
        '各断面の摩擦勾配 Ie は同じ水深におけるマニング等流式（下り勾配 I > 0 基準）で近似する。',
        '直接ステップ法は一様なプリズム水路で断面間距離 Δx を区間平均エネルギー勾配から追跡する。',
      ],
      limitations: [
        '跳水・落ち口近傍・堰頂などの流線曲率が大きい急変流区間では静水圧仮定が成り立たない。',
        '合流・分流・横越流による流量変化 Q ≠ const、非定常洪水追跡、大きな Δh 刻み誤差に注意が必要。',
      ],
    },
    en: {
      convention: 'g = 9.80665 m/s² / Downward Slope I > 0',
      assumptions: [
        'Steady flow with gently varying depth, hydrostatic pressure, parallel flow, and g = 9.80665 m/s².',
        'Local friction slope Ie is approximated using Manning uniform-flow formula (bed slope I > 0).',
        'Direct step tracks Δx along a prismatic channel using segment-averaged energy slope.',
      ],
      limitations: [
        'Rapidly varied regions (jumps, free overfalls, weir crests) violate hydrostatic and mild-curvature assumptions.',
        'Spatially varied discharge (Q ≠ const), unsteady flood routing, and coarse Δh steps are out of scope.',
      ],
    },
  },
  'lp-optimization': {
    ja: {
      convention: '連続線形計画・確定パラメータ',
      assumptions: [
        '目的関数とすべての制約条件が線形であり、決定変数は連続値（比例性・加法性・分割性）をとる。',
        '技術係数・右辺資源量・目的係数はすべて既知の確定値として扱う。',
        '標準形シンプレックス法では非負制約および初期実行可能基底の存在を前提とする。',
      ],
      limitations: [
        '整数・0-1 制約（離散選択）、規模の経済・混雑効果などの非線形性は標準 LP では表せない。',
        '退化問題での巡回防止（Bland 規則等）や不確実性（確率計画・ロバスト最適化）は簡易範囲に留まる。',
      ],
      pitfallTip:
        '図解法で制約を動かすと、最適解はいつも実行可能領域の角（端点）をジャンプします。目的関数の傾きをギリギリまで変えて、最適点が別の頂点へ切り替わる瞬間やシャドー・プライスが 0 になる条件を見てみてください。',
    },
    en: {
      convention: 'Continuous LP / Deterministic',
      assumptions: [
        'Objective and all constraints are linear with continuous variables (proportionality, additivity, divisibility).',
        'All coefficients, resource capacities, and costs are treated as known deterministic constants.',
        'Standard simplex assumes non-negative variables and a valid initial basic feasible solution.',
      ],
      limitations: [
        'Integer or binary decisions and nonlinear effects (economies of scale, congestion) cannot be modeled directly.',
        'Anti-cycling rules for degeneracy and stochastic or robust uncertainty are beyond basic scope.',
      ],
      pitfallTip:
        'As you tighten or relax constraints graphically, the optimum always jumps between corner points of the feasible region. Tilt the objective slope slightly past a constraint edge to catch the exact vertex switch and when shadow prices drop to zero.',
    },
  },
  'nlp-optimization': {
    ja: {
      convention: '連続微分可能・無制約／凸中心',
      assumptions: [
        '目的関数は十分に滑らか（2回連続微分可能 C2）で、勾配とヘッセ行列が局所的に評価できるとする。',
        '大域最適解の保証と包絡線定理による感度解釈は、狭義凸性または正則な局所最小点近傍を前提とする。',
        'ニュートン法は初期点が最適解に十分近く、ヘッセ行列が正則であることを前提に2次収束する。',
      ],
      limitations: [
        '非凸問題では停留点が局所最適解・鞍点となる可能性があり、大域最適性は保証されない。',
        '制約付き KKT の活性制約切替え、微分不可能点、大規模ヘッセ行列の計算負荷・直線探索戦略は対象外。',
      ],
    },
    en: {
      convention: 'Smooth C2 / Convexity-Focused',
      assumptions: [
        'Objective functions are twice continuously differentiable (C2) so gradient and Hessian exist locally.',
        'Global optimality guarantees and Envelope Theorem sensitivity rely on strict convexity or regular local minima.',
        'Newton method achieves quadratic convergence when started near the solution with a nonsingular Hessian.',
      ],
      limitations: [
        'In non-convex problems, stationary points may be local optima or saddle points rather than global optima.',
        'Active-set KKT switching, non-smooth functions, large-scale Hessian cost, and line-search globalization are excluded.',
      ],
    },
  },
};
