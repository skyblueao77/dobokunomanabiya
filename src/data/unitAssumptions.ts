import type { UnitId } from './unitRegistry';

export interface LocalizedUnitAssumptions {
  /** Short sign or modeling convention badge (e.g., 圧縮正・引張負). */
  readonly convention: string;
  /** Concise core modeling assumptions (naturally sized by topic complexity, 2–5 items). */
  readonly assumptions: readonly string[];
  /** Concise applicability boundaries / out-of-scope effects (1–5 items). */
  readonly limitations: readonly string[];
  /** 1–2 sentence hands-on TA/editor pitfall note. */
  readonly pitfallTip: string;
}

export interface UnitAssumptionSpec {
  readonly ja: LocalizedUnitAssumptions;
  readonly en: LocalizedUnitAssumptions;
}

/**
 * Bilingual basic assumptions, limitations & pitfall notes for all 20 units.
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
        '直応力 σ は機械工学（引張正）と逆の圧縮正です。一方、せん断応力 τ の正の向き（時計回り／反時計回り）は土質力学の教科書同士でも流儀が分かれるため、モール円の上下に点をプロットする前に本単元の符号定義を確認しておくと取り違えを防げます。',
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
        'Normal stress σ is compression-positive here, opposite to mechanical engineering texts. Shear stress τ sign (clockwise vs. counterclockwise positive) varies even among soil mechanics textbooks, so confirm the diagram convention before plotting points.',
    },
  },
  'rankine-earth-pressure': {
    ja: {
      convention: '圧縮正（＋）・水平面基準',
      assumptions: [
        '背面は水平、壁背面は鉛直かつ平滑（壁面摩擦角 δ = 0°）で、均質・等方な半無限地盤を仮定する。',
        '主働・受働とも地盤全体がモール・クーロン規準による塑性平衡に達した極限状態を対象とする。',
      ],
      limitations: [
        '壁面摩擦 δ ≠ 0°、背面や壁背面の傾斜（クーロン土圧・試行くさび法）は表現しない。',
        '地震時土圧（物部・岡部式）や浸透流力は対象外。',
        '主働／受働の極限値が出るまでに必要な壁変位量の違い（受働は主働より桁違いに大きい変位が必要）は計算に反映しない。',
      ],
      pitfallTip:
        '粘着力 c があると地表面付近で主働土圧が負（引張）になり、合力式では負の三角形を引いてしまうミスが頻出します。実務・標準解答では引張亀裂深さ z0 より浅い部分を 0 とみなし、圧縮側だけ積分するのが基本です。',
    },
    en: {
      convention: 'Compression (+) / Level Backfill',
      assumptions: [
        'Horizontal backfill, vertical frictionless wall back (δ = 0°), and homogeneous isotropic semi-infinite soil.',
        'Assumes full active or passive plastic equilibrium governed by the Mohr–Coulomb criterion.',
      ],
      limitations: [
        'Wall friction (δ ≠ 0°), sloped backfill, and battered walls (Coulomb theory) are excluded.',
        'Seismic earth pressure and seepage forces are omitted.',
        'The far larger wall displacement required to mobilize passive resistance compared with active pressure is not modeled.',
      ],
      pitfallTip:
        'With cohesion c > 0, active pressure turns negative (tensile) near the surface. A common slip is subtracting that negative triangle from the resultant force; standard solutions ignore tension above z0 and integrate only the compressive zone.',
    },
  },
  'soil-strain-shear': {
    ja: {
      convention: '圧縮正（＋）・有効応力基準',
      assumptions: [
        '圧縮正規約により、縮みひずみ・体積減少（εv > 0）を正と定義する。',
        '工学せん断ひずみ γ とテンソルせん断ひずみ εxy = γ/2 を明確に区別して扱う。',
        '一面せん断・三軸試験（CD/CU）では供試体内の応力・ひずみ分布を一様とみなす。',
        '3次元破壊条件と限界状態線（CSL）は等方・均質な飽和要素を基本とする。',
      ],
      limitations: [
        '一面せん断での主応力軸回転や、三軸試験の端面摩擦・せん断帯局所化は無視する。',
        '不飽和土のサクション効果や異方圧密履歴は対象外。',
        '繰返し載荷における過剰間隙水圧蓄積は概念モデルの範囲に留め、詳細構成式までは扱わない。',
      ],
      pitfallTip:
        'ひずみのモール円では縦軸が γ/2 になるのに対し、フックの法則 τ = Gγ では 2 倍の工学せん断ひずみ γ を使います。密な砂の膨張（正のダイレイタンシー）が圧縮正規約では Δεv < 0 と負で出る点も符号ミスが起きやすい箇所です。',
    },
    en: {
      convention: 'Compression (+) / Effective Stress',
      assumptions: [
        'Under compression-positive conventions, axial shortening and volume contraction (εv > 0) are positive.',
        'Engineering shear strain γ and tensor shear strain εxy = γ/2 are kept strictly distinct.',
        'Direct shear and triaxial tests (CD/CU) assume uniform stress and strain throughout the specimen.',
        '3D failure surfaces and the critical state line (CSL) assume homogeneous, isotropic saturated elements.',
      ],
      limitations: [
        'Principal-stress rotation in direct shear, platen friction, and shear-band localization are neglected.',
        'Unsaturated suction and anisotropic consolidation history are excluded.',
        'Cyclic pore-pressure buildup is shown conceptually rather than through an advanced constitutive model.',
      ],
      pitfallTip:
        'Mohr strain circles plot γ/2 vertically, whereas Hooke law uses engineering shear strain τ = Gγ. Also watch dilation in dense sand: expansion registers as negative volumetric strain (Δεv < 0) under compression-positive sign rules.',
    },
  },
  'geomechanics-continuum': {
    ja: {
      convention: '圧縮正（＋）・等方線形弾性',
      assumptions: [
        '微小ひずみ・小変位を仮定し、応力テンソルは角運動量つり合いから対称（σij = σji）とする。',
        'Boussinesq 等の地盤内応力増分は均質・等方な半無限線形弾性体（E, ν 一定）として解く。',
        '複合荷重や即時沈下には線形弾性範囲での重ね合わせの原理を適用する。',
      ],
      limitations: [
        '深度による剛性変化、成層地盤、塑性化に伴う応力再配分は反映しない。',
        '圧密による時間依存沈下や間隙水圧の消散過程、大ひずみ効果は対象外。',
      ],
      pitfallTip:
        '用極法（ポール法）で極 P を取るとき、「既知の応力点が表す面と平行な直線を引く」手順を法線ベクトル向きと取り違えると方向が 90° ずれます。主応力面はせん断応力ゼロなので、極 P と円の上下ではなく左右の交点を結ぶのが検算ポイントです。',
    },
    en: {
      convention: 'Compression (+) / Linear Elastic',
      assumptions: [
        'Small strains and displacements with symmetric stress tensors (σij = σji) from moment equilibrium.',
        'Boussinesq ground-stress solutions treat soil as a homogeneous, isotropic linear elastic half-space.',
        'Combined loads and immediate settlement rely on linear elastic superposition (constant E and ν).',
      ],
      limitations: [
        'Depth-varying stiffness, layered profiles, and plastic stress redistribution are not captured.',
        'Time-dependent consolidation settlement, dissipation, and finite-strain effects are excluded.',
      ],
      pitfallTip:
        'In Mohr pole construction, lines from the pole run parallel to the physical plane itself, not its normal vector. Mixing those up rotates the answered plane by 90°; checking principal planes against the horizontal axis catches it quickly.',
    },
  },
  'soil-consolidation': {
    ja: {
      convention: '圧縮正（＋）・一次元排水',
      assumptions: [
        '粘土層は均質かつ完全飽和（Sr = 100%）で、土粒子と間隙水は非圧縮とする。',
        '圧縮と水の排水は鉛直一次元のみに生じる。',
        '排水はダルシー則に従い、透水係数 k は圧密過程を通じて一定とみなす。',
        '体積圧縮係数 mv・圧密係数 cv は対象応力範囲で一定とする。',
        '上載荷重は瞬時・一様に載荷され、Δσ′ = u0 − u で有効応力へ移行する。',
      ],
      limitations: [
        '二次圧密（クリープ）および過圧密・正規圧密をまたぐ e–log p′ 折れ線の厳密履歴は対象外。',
        '水平排水を伴う2次元・3次元圧密やバーチカルドレーンは計算しない。',
        '大ひずみに伴う層厚変化や土の自重圧密は無視する。',
      ],
      pitfallTip:
        '時間係数 Tv = cv t / (Hd · Hd) で最も多い取り違えは、両面排水で層厚 H をそのまま 2 乗してしまうことです（正しくは Hd = H/2 で所要時間が 1/4 になる）。圧密係数 cv の単位（m²/day と cm²/day の 10000 倍差）も要確認です。',
    },
    en: {
      convention: 'Compression (+) / 1D Drainage',
      assumptions: [
        'Clay layer is homogeneous and fully saturated (Sr = 100%) with incompressible grains and water.',
        'Both compression and pore-water drainage occur strictly vertically (1D).',
        'Flow obeys Darcy law with constant hydraulic conductivity k during consolidation.',
        'Volume compressibility mv and consolidation coefficient cv remain constant over the stress increment.',
        'Load is applied instantaneously and uniformly, transferring as Δσ′ = u0 − u.',
      ],
      limitations: [
        'Secondary compression (creep) and piecewise e–log p′ transitions across preconsolidation stress are excluded.',
        '2D/3D lateral drainage and vertical drains are omitted.',
        'Finite-strain thickness reduction and self-weight consolidation are neglected.',
      ],
      pitfallTip:
        'The classic slip in Tv = cv t / (Hd · Hd) is squaring full thickness H under double drainage instead of Hd = H/2, making predicted times 4× too long. Also watch the 10000× unit jump between m²/day and cm²/day for cv.',
    },
  },
  'beam-sfd-bmd': {
    ja: {
      convention: 'BMD 下側引張正・たわみ下向き正',
      assumptions: [
        '静定単純梁（ピン＋ローラー）の微小変形・オイラー・ベルヌーイ仮定（平面保持、軸力ゼロ）に基づく。',
        '曲げモーメントは下側引張を正、鉛直荷重は下向きを正、せん断力は左上がりを正と定義する。',
      ],
      limitations: [
        '不静定梁、せん断変形（ティモシェンコ梁）、ねじり、幾何非線形は対象外。',
        '支点沈下・温度変化・塑性ヒンジ・動的荷重は考慮しない。',
      ],
      pitfallTip:
        'BMD は下側引張を正として下に描くため、等分布荷重を受ける単純梁の図は下向きに凸になります。集中荷重の下では SFD がジャンプし、等分布荷重の区間では SFD のゼロ交差点と BMD の極大位置が一致します。',
    },
    en: {
      convention: 'BMD Tension-Side (+) / Downward (+)',
      assumptions: [
        'Statically determinate simply supported Euler–Bernoulli beam under small displacements and zero axial force.',
        'Bending moment is positive for bottom-fiber tension; downward loads are positive.',
      ],
      limitations: [
        'Indeterminate beams, shear deformation (Timoshenko), torsion, and geometric nonlinearity are excluded.',
        'Support settlement, thermal loads, plastic hinges, and dynamics are omitted.',
      ],
      pitfallTip:
        'Plotting tension-side positive BMD places positive moments below the beam axis, making a uniformly loaded beam curve downward. Point loads create jumps in SFD, while the zero-shear crossing lines up with the BMD peak.',
    },
  },
  'cantilever-beam': {
    ja: {
      convention: 'BMD 下側引張正・たわみ下向き正',
      assumptions: [
        '固定端で鉛直変位とたわみ角を完全拘束した一様断面の線形弾性片持ち梁とする。',
        '微小たわみ角のオイラー・ベルヌーイ梁理論（v″ = −M / EI）に従う。',
      ],
      limitations: [
        'せん断変形（太短い梁で顕著）や固定端の回転柔軟性は無視する。',
        '大変形による軸力連成・曲率非線形は扱わない（δ/L が大きい領域は理論前提外）。',
        '変断面・ひび割れ・降伏・横座屈および動的応答は対象外。',
      ],
      pitfallTip:
        '下向き荷重を受ける片持ち梁は上側が引張になるため、下側引張正規約の BMD では値が負になり上側へ描画されます。長方形断面の断面二次モーメント I は高さ h の 3 乗で効くため、b と h を入れ替えるとたわみが桁違いにずれます。',
    },
    en: {
      convention: 'BMD Tension-Side (+) / Downward (+)',
      assumptions: [
        'Uniform linear elastic cantilever with deflection and slope fully fixed at the support.',
        'Small-slope Euler–Bernoulli curvature relation v″ = −M / EI.',
      ],
      limitations: [
        'Shear deformation (important in deep/short beams) and support rotational flexibility are neglected.',
        'Large-deflection geometric nonlinearity is excluded (large δ/L exceeds linear theory).',
        'Non-prismatic sections, cracking, yielding, lateral buckling, and dynamics are omitted.',
      ],
      pitfallTip:
        'Under downward loads a cantilever bends with top fibers in tension, so BMD is negative and plotted above the axis. Because rectangular I scales with the cube of depth h, swapping width b and depth h dramatically skews tip deflection.',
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
        'The most frequent slip in the unit load method is mismatching signs between real and virtual moments. Reversing your assumed unit load keeps the magnitude identical and flips only the sign, giving a quick directional sanity check.',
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
      pitfallTip:
        '2D トラスの座標変換で始点と終点を逆にすると方向余弦 (c, s) の符号が反転し、部材力が引張と圧縮で逆になります。要素番号と節点順序 i→j を先に固定し、反力和 ΣR + ΣF = 0 がゼロになるか毎回検算すると見落としません。',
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
      pitfallTip:
        'Swapping start and end nodes on a 2D truss flips the direction cosines (c, s) and reverses axial tension/compression signs. Lock node ordering i→j first, then verify global equilibrium ΣR + ΣF = 0 after recovering reactions.',
    },
  },
  'finite-element-method': {
    ja: {
      convention: '弱形式・線形弾性連続体',
      assumptions: [
        '支配方程式を弱形式（ガラーキン法）に離散化し、要素間の変位連続性（適合要素）を満たす。',
        '2次元平面弾性は定ひずみ三角形（CST）要素による平面応力または平面ひずみ状態を仮定する。',
        '剛性行列を正則化するため、剛体並進・回転をすべて止める境界条件を課す。',
      ],
      limitations: [
        'CST 要素は要素内ひずみ一定のため、曲げ卓越場では過剛性（せん断ロッキング傾向）を生じる。',
        '低次要素では応力が要素境界で不連続になり、節点平均や細分化なしには応力集中を過小評価しやすい。',
        '平面応力と平面ひずみの D 行列を取り違えるとポアソン比 ν が大きいほど誤差が増える。',
        '大変形・材料非線形・接触・破壊進展・3次元問題は対象外。',
      ],
      pitfallTip:
        '適合変位型の FEM は常に実際より硬く（変位が小さく）評価されるため、1×1 の粗い CST メッシュでは梁理論より大幅に小さいたわみが出ます。これを「計算ミス」と判断する前に、まずは高さ方向の要素分割と最小 3 自由度拘束を確認するのが鉄則です。',
    },
    en: {
      convention: 'Weak Form / Linear Elastic Continuum',
      assumptions: [
        'Governing PDEs are discretized via Galerkin weak form using conforming inter-element displacement fields.',
        '2D plane elasticity uses constant-strain triangle (CST) elements under plane stress or plane strain.',
        'Essential boundary conditions fully eliminate all rigid-body modes before solving Kff.',
      ],
      limitations: [
        'CST elements carry constant strain per element and become overly stiff in bending (shear locking).',
        'Stresses jump across element edges, so coarse meshes underestimate peak stress concentrations.',
        'Mixing up plane stress and plane strain D matrices causes growing error as Poisson ratio ν rises.',
        'Large deformation, plasticity, contact, crack propagation, and 3D solids are excluded.',
      ],
      pitfallTip:
        'Conforming displacement FEM is always overly stiff, so a coarse 1×1 CST mesh underpredicts bending deflection dramatically. Before suspecting a coding bug, check depth-wise mesh refinement and confirm all 3 rigid-body DOFs are restrained.',
    },
  },
  'fluid-equations-laminar': {
    ja: {
      convention: 'g = 9.80665 m/s²・非圧縮ニュートン流体',
      assumptions: [
        '密度 ρ と粘性係数 μ が一定の非圧縮性ニュートン流体を仮定する。',
        '平板間・円管層流の解析解は定常かつ十分に発達した1方向流れとする。',
        '壁面では相対速度ゼロのすべりなし条件を課す。',
        '重力加速度は g = 9.80665 m/s²、円管層流の摩擦係数は f = 64 / Re を用いる。',
      ],
      limitations: [
        '非ニュートン流体、圧縮性・キャビテーション、助走区間（未発達流れ）は表現しない。',
        '円管ではおおよそ Re = 2100〜2300 以上で遷移・乱流域に入り（本ソルバは安全側の Re = 2100 を境界に採用）、ハーゲン・ポアズイユ解が成立しない。',
      ],
      pitfallTip:
        'ダルシーの摩擦損失係数 f = 64 / Re とファニングの摩擦係数 Cf = 16 / Re は 4 倍違います。式を引用するときは損失水頭の係数に 4 が入っていないか（hL = f (L/D) vv/(2g) なら f = 64/Re）を最初に確認します。',
    },
    en: {
      convention: 'g = 9.80665 m/s² / Incompressible Laminar',
      assumptions: [
        'Incompressible Newtonian fluid with constant density ρ and dynamic viscosity μ.',
        'Parallel-plate and pipe solutions assume steady, fully developed 1D flow.',
        'No-slip boundary condition enforces zero relative fluid velocity at solid walls.',
        'Uses standard gravity g = 9.80665 m/s² and Darcy friction factor f = 64 / Re.',
      ],
      limitations: [
        'Non-Newtonian fluids, compressibility, cavitation, and entrance regions are not modeled.',
        'Above roughly Re = 2100–2300 in pipes (the solver uses Re = 2100 as the conservative cutoff), transition and turbulence invalidate Hagen–Poiseuille flow.',
      ],
      pitfallTip:
        'Darcy friction factor f = 64 / Re is 4× larger than the Fanning factor Cf = 16 / Re. Always check whether the head-loss equation has a factor of 4 before plugging in a friction coefficient from a textbook table.',
    },
  },
  'turbulence-pipe-loss': {
    ja: {
      convention: 'g = 9.80665 m/s²・定常満管流れ',
      assumptions: [
        '定常・非圧縮性で断面が完全に満たされた円管流れ（満管）を仮定し、平均流速 v で評価する。',
        '摩擦損失はダルシー・ワイズバッハ式とコールブルック・ホワイト式（ムーディ線図）に従う。',
        '重力加速度は g = 9.80665 m/s² とし、レイノルズ応力は時間平均操作（RANS）で扱う。',
      ],
      limitations: [
        '分岐・弁・曲管などの局所損失（個別明示時以外）は含めない。',
        '水撃作用（非定常圧力波）や気液二相流は対象外。',
        '壁面粗さ ε は等価砂粒粗さであり、経年劣化やスライム付着に伴うばらつきは自動反映しない。',
      ],
      pitfallTip:
        '相対粗さ ε/D の単位揃え（ε が mm、D が m のまま割る 1000 倍ミス）は管路計算で定番の失敗です。動粘性係数 ν も水温 20℃ で約 1.0 mm²/s と単位換算で桁を間違えやすいため、Re が 1万〜100万程度に収まるかオーダー確認が役立ちます。',
    },
    en: {
      convention: 'g = 9.80665 m/s² / Full Steady Pipe',
      assumptions: [
        'Steady, incompressible flow completely filling a circular pipe evaluated with mean velocity v.',
        'Friction loss follows the Darcy–Weisbach equation and Colebrook–White relation (Moody chart).',
        'Uses g = 9.80665 m/s²; turbulent momentum flux is framed using Reynolds-averaged equations (RANS).',
      ],
      limitations: [
        'Minor losses (bends/valves unless added separately) are excluded.',
        'Water hammer transients and two-phase flows are out of scope.',
        'Equivalent sand roughness ε does not capture aging corrosion or biofouling scatter.',
      ],
      pitfallTip:
        'Dividing roughness ε in mm by diameter D in m introduces a 1000× error in relative roughness ε/D. Also check that Re lands in a physically plausible range (typically 10,000–1,000,000 for water pipes) when entering kinematic viscosity ν.',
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
        '急勾配水路（cosθ ≈ 1 が崩れる条件）や極端に浅い水深では静水圧・n 一定仮定が破綻する。',
      ],
      pitfallTip:
        '水深 h が増えると断面積 A だけでなく潤辺 P も増えるため、径深 R はそのまま比例しては増えません。台形断面では側壁の斜面長 √(1 + m²) h を P に足し忘れやすく、R が大きめに出るので手計算時に要注意です。',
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
        'Raising depth h grows both area A and wetted perimeter P, so hydraulic radius R does not scale linearly. In trapezoidal channels, forgetting the side-slope factor √(1 + m²) h in P inflates R and overpredicts velocity.',
    },
  },
  'compound-channel-roughness': {
    ja: {
      convention: 'g = 9.80665 m/s²・下り勾配 I > 0',
      assumptions: [
        '低水路と高水敷を鉛直の仮想境界面で分割し、各領域の潤辺 Pi に仮想境界面を含めない。',
        '全領域で同一の水面・エネルギー勾配 I（下り勾配 I > 0）を仮定し、Horton–Einstein 型で合成する。',
      ],
      limitations: [
        '低水路と高水敷の界面に生じる水平渦・運動量交換（せん断混合）は無視する。',
        '植生抵抗・護岸段差・蛇行による二次流や移動床現象は対象外。',
      ],
      pitfallTip:
        '分割法で鉛直の仮想境界面を潤辺 Pi に足してしまうと、実際の底・壁の摩擦より過大に評価されて流量 Q が小さく出ます。水と水が接する境界面は固体壁ではないため Pi から除外するのが定石です。',
    },
    en: {
      convention: 'g = 9.80665 m/s² / Downward Slope I > 0',
      assumptions: [
        'Vertical imaginary planes divide main channel and floodplains and are excluded from wetted perimeter Pi.',
        'All sub-sections share slope I > 0 under steady uniform flow using Horton–Einstein composite roughness.',
      ],
      limitations: [
        'Horizontal shear vortices and momentum exchange across main-channel/floodplain interfaces are neglected.',
        'Vegetation drag, bank steps, meandering secondary currents, and mobile beds are out of scope.',
      ],
      pitfallTip:
        'Adding the imaginary vertical interface to wetted perimeter Pi double-counts solid-wall friction and underpredicts discharge Q. Water-to-water interfaces carry no wall boundary and stay excluded from Pi.',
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
      pitfallTip:
        '交代水深（比エネルギー E 一定）と共役水深（比力 M 一定）を取り違えるミスが非常に多いです。跳水は乱流でエネルギー ΔE > 0 を失うため、跳水前後の水深は E 曲線ではなく M 曲線（ベランジェ式）で結びます。',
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
      pitfallTip:
        'Mixing up alternate depths (constant E) and sequent depths (constant M) is a classic exam slip. A hydraulic jump dissipates energy (ΔE > 0) through turbulence, so link h1 and h2 with the momentum equation (Belanger), not constant E.',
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
        '合流・分流・横越流による流量変化 Q ≠ const および非定常洪水追跡は対象外。',
        '水深刻み Δh が大きい場合や限界水深 hc 近傍（Fr ≈ 1）では数値誤差が急増する。',
      ],
      pitfallTip:
        '直接ステップ法で Δx の符号が逆に感じられやすいのは、常流（Fr < 1）を下流の支配断面から上流へ遡って計算するからです。x を下流正ととるなら上流側へ進む Δx は負になるため、絶対値だけでなく流れの向きと照合します。',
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
        'Spatially varied discharge (Q ≠ const) and unsteady flood routing are out of scope.',
        'Large Δh steps or depths near critical depth hc (where Fr ≈ 1) amplify numerical error rapidly.',
      ],
      pitfallTip:
        'In the direct step method, negative Δx can look wrong at first glance—it simply means marching upstream from the downstream control in subcritical flow (Fr < 1). Check both the sign and the physical flow direction.',
    },
  },
  'lp-optimization': {
    ja: {
      convention: '連続線形計画・確定パラメータ',
      assumptions: [
        '目的関数とすべての制約条件が線形であり、比例性・加法性が成り立つ。',
        '決定変数は連続値（分割可能性）をとり、整数制約は課さない。',
        '技術係数・右辺資源量・目的係数はすべて既知の確定値として扱う。',
        '標準形シンプレックス法では非負制約および初期実行可能基底の存在を前提とする。',
      ],
      limitations: [
        '整数・0-1 制約や、規模の経済・混雑効果などの非線形性は標準 LP では表せない。',
        '退化問題での巡回防止（Bland 規則等）や確率計画・ロバスト最適化は簡易範囲に留まる。',
      ],
      pitfallTip:
        'シンプレックス法の最小比テスト b/a で係数 a ≤ 0 の行まで割ってしまうと非負制約を破る誤った退出行を選んでしまいます。またシャドー・プライスは最適基底が変わらない許容範囲内でのみ有効で、大きく増強すると値自体が切り替わります。',
    },
    en: {
      convention: 'Continuous LP / Deterministic',
      assumptions: [
        'Objective and constraints are linear, satisfying proportionality and additivity.',
        'Decision variables are continuous (divisibility) without integer restrictions.',
        'All coefficients, resource capacities, and costs are known deterministic constants.',
        'Standard simplex assumes non-negative variables and a valid initial basic feasible solution.',
      ],
      limitations: [
        'Integer/binary choices and nonlinear effects (economies of scale, congestion) cannot be modeled directly.',
        'Anti-cycling rules for degeneracy and stochastic or robust uncertainty are beyond basic scope.',
      ],
      pitfallTip:
        'Including rows with a ≤ 0 in the simplex minimum-ratio test b/a picks an invalid leaving row that breaks non-negativity. Remember too that shadow prices hold only within the current basis allowable range.',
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
        '制約付き KKT の活性制約切替えや微分不可能点は対象外。',
        '大規模問題でのヘッセ計算コスト・直線探索・信頼領域法などの大域化戦略は扱わない。',
      ],
      pitfallTip:
        '勾配 ∇f = 0 だけでは最小点と断定できず、最大点や鞍点が混ざります。2 変数では「det(H) > 0 かつ fxx > 0」の 2 条件セットで確認し、非凸領域では直線探索なしのニュートン法が鞍点や発散側へ飛ぶ点にも注意が必要です。',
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
        'Active-set KKT switching and non-smooth objectives are excluded.',
        'Large-scale Hessian cost, line-search damping, and trust-region globalization are omitted.',
      ],
      pitfallTip:
        '∇f = 0 alone catches maxima and saddle points as well as minima. In 2D verify both det(H) > 0 and fxx > 0, and note that pure Newton steps without line search can jump toward saddle points or diverge in non-convex regions.',
    },
  },
  'indeterminate-structures': {
    ja: {
      convention: 'BMD 下側引張正・材端時計回り正',
      assumptions: [
        '微小変形・線形弾性のオイラー・ベルヌーイ梁を前提とし、曲げ剛性 EI は各スパン内で一定とする。',
        '軸方向変形・せん断変形は無視し、重ね合わせの原理が成立する範囲を扱う。',
        'たわみ角法・固定モーメント法では材端モーメントと節点角・部材角を時計回り正、BMD では下側引張正で整理する。',
      ],
      limitations: [
        '塑性ヒンジ形成後の再配分、大変形（P-Δ効果）、せん断変形、温度応力・収縮ひずみ、支点ばねの柔軟性は対象外。',
        '固定モーメント法は節点移動のない連続梁（2〜3スパン）を対象とし、横移動を伴う骨組は扱わない。両端固定梁の「2次曲げ不静定」は軸力を除いた曲げ自由度のみを数えた次数。',
      ],
      pitfallTip:
        'たわみ角法・固定モーメント法で求めた右端の材端モーメント Mji は時計回り正のため、BMD（下側引張正）へ描くときは符号が反転して −Mji になります。また外端ピン側の剛比修正（3/4 倍）を適用した後は、ピン端への再伝達を行わない点に注意が必要です。',
    },
    en: {
      convention: 'BMD Tension-Side (+) / End Moment CW (+)',
      assumptions: [
        'Small-deformation linear elastic Euler–Bernoulli beams with constant EI within each span.',
        'Axial and shear deformations are neglected so linear superposition applies.',
        'Slope-deflection and moment distribution take member-end moments and rotations clockwise positive, while BMDs plot tension-bottom positive.',
      ],
      limitations: [
        'Plastic-hinge redistribution, P-Delta geometric nonlinearity, shear deformation, thermal/shrinkage effects, and spring supports are excluded.',
        'Moment distribution covers non-sway continuous beams (2 to 3 spans) without sidesway frames. Fixed-fixed beam indeterminacy n = 2 counts flexural DOFs only (excluding axial force).',
      ],
      pitfallTip:
        'Because member-end moment Mji is clockwise positive, mapping the right end of a span to a tension-bottom-positive BMD flips the sign to −Mji. After applying the 3/4 modified stiffness for an exterior pin, no further moments are carried back to that pin.',
    },
  },
  'bernoulli-momentum': {
    ja: {
      convention: 'g = 9.80665 m/s²・ゲージ圧基準',
      assumptions: [
        '重力加速度は g = 9.80665 m/s²、水の密度は 1000 kg/m³ の非圧縮・定常流れを仮定する。',
        'エネルギー線（EGL）と動水勾配線（HGL）は1次元断面平均流速（運動量・エネルギー補正係数 1.0）に基づく。',
        '運動量方程式は検査体積の流入・流出境界で一様圧力・一様流速分布が成り立つとみなし、第3章のベンド管は水平面内配置（z1 = z2・流体自重無視）とする。',
      ],
      limitations: [
        'キャビテーション気泡発生後の二相流（ゲージ圧 −101.3 kPa 未満は絶対真空以下で非物理的）・水撃作用・粘性による境界層発達はモデル外。',
        '急縮小損失係数 ζc は面積比 A2/A1 の3乗を用いる縮流係数経験式による近似評価で、管入口形状差は扱わない。',
        'せき・オリフィスの流量係数は代表値を用いるため、実測校正が必要な精密流量計には適用できない。',
      ],
      pitfallTip:
        '圧力水頭とゲージ圧の符号取り違えに注意し、ベンチュリ絞り部で p2 が −75 kPa（ゲージ）を下回るとキャビテーション警告領域になります。ベンド管スラスト力は「流体が管を押す向き」であり、管が流体を押す反力 R と向きが逆になります。',
    },
    en: {
      convention: 'g = 9.80665 m/s² / Gauge Pressure',
      assumptions: [
        'Steady incompressible water flow using standard gravity g = 9.80665 m/s² and density 1000 kg/m³.',
        'EGL and HGL profiles use 1D cross-section mean velocity with unit energy/momentum correction factors.',
        'Control-volume momentum balance assumes uniform pressure and velocity across inlet and outlet faces; Ch.3 pipe bends lie in a horizontal plane (z1 = z2, fluid self-weight neglected).',
      ],
      limitations: [
        'Two-phase cavitation flow (below −101.3 kPa gauge is below absolute vacuum and unphysical), water-hammer transients, and boundary-layer growth are excluded.',
        'Sudden contraction uses an empirical vena-contracta relation in the cube of area ratio A2/A1 rather than inlet rounding geometry.',
        'Representative weir and orifice discharge coefficients cannot replace calibrated flow-metering curves.',
      ],
      pitfallTip:
        'Keep gauge pressure signs consistent; throat pressures below −75 kPa gauge enter the cavitation warning zone. Remember that thrust force on a pipe bend or anchor block acts opposite to the reaction force R exerted by the wall on the fluid.',
    },
  },
};
