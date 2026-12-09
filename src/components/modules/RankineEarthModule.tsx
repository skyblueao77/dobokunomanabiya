import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import {
  calculateRankineEarthPressure,
  type RankineInputs,
} from '../../utils/civilPhysics';
import {
  buildRoutePath,
  getSearchParamFromLocation,
  normalizePathname,
} from '../../utils/router';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { UnitHeaderShell } from '../UnitHeaderShell';
import {
  ChapterExercisePanel,
  type ContinuumExercise,
} from '../continuum/ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';

const DEFAULT_RANKINE: RankineInputs = {
  height: 5,
  gamma: 18,
  phi: 30,
  c: 0,
  q: 10,
};

const RANKINE_PRESETS: {
  label: string;
  labelEn: string;
  inputs: RankineInputs;
  mode?: 'active' | 'passive';
}[] = [
  {
    label: '砂質土（$c=0$・標準）',
    labelEn: 'Sandy Soil ($c=0$, Std)',
    inputs: { height: 5, gamma: 18, phi: 30, c: 0, q: 0 },
    mode: 'active',
  },
  {
    label: '粘性土・引張亀裂あり',
    labelEn: 'Cohesive (Tension Crack)',
    inputs: { height: 6, gamma: 17, phi: 15, c: 15, q: 0 },
    mode: 'active',
  },
  {
    label: '上載荷重あり擁壁',
    labelEn: 'With Surface Surcharge',
    inputs: { height: 5, gamma: 19, phi: 35, c: 0, q: 20 },
    mode: 'active',
  },
];

function parseInitialRankineState(): { inputs: RankineInputs; mode: 'active' | 'passive' } {
  try {
    const num = (key: string, fallback: number) => {
      const val = getSearchParamFromLocation(key);
      if (val === null) return fallback;
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    const rawMode = getSearchParamFromLocation('mode');
    return {
      inputs: {
        height: Math.max(1, Math.min(12, num('H', DEFAULT_RANKINE.height))),
        gamma: Math.max(14, Math.min(22, num('g', DEFAULT_RANKINE.gamma))),
        phi: Math.max(0, Math.min(45, num('phi', DEFAULT_RANKINE.phi))),
        c: Math.max(0, Math.min(40, num('c', DEFAULT_RANKINE.c))),
        q: Math.max(0, Math.min(50, num('q', DEFAULT_RANKINE.q))),
      },
      mode: rawMode === 'passive' ? 'passive' : 'active',
    };
  } catch {
    return { inputs: DEFAULT_RANKINE, mode: 'active' };
  }
}

export const RankineEarthModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const unitPath = buildRoutePath('rankine-earth-pressure', 'all', '', locale);
  const [initialState] = useState(() => parseInitialRankineState());
  const [inputs, setInputs] = useState<RankineInputs>(initialState.inputs);
  const [mode, setMode] = useState<'active' | 'passive'>(initialState.mode);
  const res = useMemo(() => calculateRankineEarthPressure(inputs), [inputs]);
  const svgUid = useId();
  const arrowAmberId = `${svgUid}-rankine-amber`;
  const arrowResultId = `${svgUid}-rankine-result`;

  useEffect(() => {
    if (normalizePathname(window.location.pathname) !== unitPath) {
      return;
    }
    const isDefault =
      mode === 'active' &&
      inputs.height === DEFAULT_RANKINE.height &&
      inputs.gamma === DEFAULT_RANKINE.gamma &&
      inputs.phi === DEFAULT_RANKINE.phi &&
      inputs.c === DEFAULT_RANKINE.c &&
      inputs.q === DEFAULT_RANKINE.q;
    if (isDefault) {
      if (window.location.pathname + window.location.search !== unitPath) {
        window.history.replaceState(null, '', unitPath);
      }
      return;
    }
    const params = new URLSearchParams({
      H: String(inputs.height),
      g: String(inputs.gamma),
      phi: String(inputs.phi),
      c: String(inputs.c),
      q: String(inputs.q),
      mode,
    });
    const nextUrl = `${unitPath}?${params.toString()}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [inputs, mode, unitPath]);

  const applyPresetAndScroll = (preset: RankineInputs, nextMode: 'active' | 'passive' = 'active') => {
    setInputs(preset);
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'rankine-q1',
        category: t('砂質土の主働土圧合力', 'Sandy Soil Active Thrust'),
        title: t(
          '問1：砂質土（$c = 0,\\ q = 0$）における主働土圧合力 $P_a$',
          'Q1: Active Earth Pressure Resultant $P_a$ in Cohesionless Soil'
        ),
        statement: t(
          '擁壁高さ $H = 4$ m、背面土の単位体積重量 $\\gamma = 18$ kN/m³、内部摩擦角 $\\phi = 30^\\circ$、粘着力 $c = 0$、上載荷重 $q = 0$ のとき、ランキン主働土圧合力 $P_a$（kN/m）を求めよ。',
          'For a vertical retaining wall of height $H = 4$ m retaining dry sand with unit weight $\\gamma = 18$ kN/m³, friction angle $\\phi = 30^\\circ$, cohesion $c = 0$, and surcharge $q = 0$, compute the Rankine active resultant force $P_a$ (kN/m).'
        ),
        kind: 'numeric',
        expectedValue: 48,
        tolerance: 0.5,
        unit: 'kN/m',
        inputHint: t('例: 35', 'e.g. 35'),
        hint: t(
          '$\\phi = 30^\\circ$ のとき $K_a = \\tan^2(45^\\circ - 15^\\circ) = \\tan^2(30^\\circ) = 1/3$、合力 $P_a = \\frac{1}{2}\\gamma H^2 K_a$ です。',
          'With $\\phi = 30^\\circ$, $K_a = \\tan^2(45^\\circ - 15^\\circ) = \\tan^2(30^\\circ) = 1/3$ and $P_a = \\frac{1}{2}\\gamma H^2 K_a$.'
        ),
        steps: [
          {
            label: t('主働土圧係数 $K_a$ を求める', 'Compute active coefficient $K_a$'),
            math: 'K_a = \\tan^2\\left(45^\\circ - \\frac{30^\\circ}{2}\\right) = \\tan^2(30^\\circ) = \\frac{1}{3} \\approx 0.333',
          },
          {
            label: t(
              '三角形土圧分布の面積から合力 $P_a$ を求める',
              'Compute resultant force $P_a$ from the triangular pressure diagram area'
            ),
            math: 'P_a = \\frac{1}{2}\\gamma H^2 K_a = \\frac{1}{2} \\times 18 \\times 4^2 \\times \\frac{1}{3} = 48\\text{ kN/m}',
          },
        ],
        answerSummary: t(
          '$P_a = 48$ kN/m（作用高さ $y_a = H/3 \\approx 1.33$ m）',
          '$P_a = 48$ kN/m (line of action $y_a = H/3 \\approx 1.33$ m above base)'
        ),
        onApplyPreset: () =>
          applyPresetAndScroll({ height: 4, gamma: 18, phi: 30, c: 0, q: 0 }, 'active'),
      },
      {
        id: 'rankine-q2',
        category: t('上載荷重と合力作用位置', 'Surcharge & Line of Action'),
        title: t(
          '問2：上載荷重があるときの主働土圧合力の作用高さ $y_a$',
          'Q2: Height of Active Resultant $y_a$ Under Uniform Surcharge'
        ),
        statement: t(
          '擁壁高さ $H = 6$ m、$\\gamma = 20$ kN/m³、$\\phi = 30^\\circ$、$c = 0$ の砂質土地盤に地表面上載荷重 $q = 40$ kPa が作用している（台形土圧分布）。主働土圧合力の壁底からの作用高さ $y_a$（m）を求めよ。',
          'A uniform surface surcharge $q = 40$ kPa acts on sandy backfill ($H = 6$ m, $\\gamma = 20$ kN/m³, $\\phi = 30^\\circ$, $c = 0$), forming a trapezoidal distribution. Find the height $y_a$ (m) of $P_a$ measured from the wall base.'
        ),
        kind: 'numeric',
        expectedValue: 2.4,
        tolerance: 0.05,
        unit: 'm',
        inputHint: t('例: 1.8', 'e.g. 1.8'),
        hint: t(
          '台形分布の図心高さは $y_a = \\frac{H}{3}\\cdot\\frac{2p_{\\text{top}} + p_{\\text{bot}}}{p_{\\text{top}} + p_{\\text{bot}}}$ です。$q=40,\\ \\gamma H=120$ より $p_{\\text{top}} : p_{\\text{bot}} = 1 : 4$ となります。',
          'For a trapezoid, centroid height from the base is $y_a = \\frac{H}{3}\\cdot\\frac{2p_{\\text{top}} + p_{\\text{bot}}}{p_{\\text{top}} + p_{\\text{bot}}}$. Since $q=40$ and $\\gamma H=120$, $p_{\\text{top}} : p_{\\text{bot}} = 1 : 4$.'
        ),
        steps: [
          {
            label: t(
              '壁頂と壁底の主働土圧強度の比を求める',
              'Find the ratio of top to bottom active pressure'
            ),
            math: 'p_a(0) = 40 K_a,\\quad p_a(6) = (40 + 20 \\times 6)K_a = 160 K_a \\implies p_a(0):p_a(6) = 1:4',
          },
          {
            label: t(
              '台形の図心公式から壁底からの高さ $y_a$ を算出する',
              'Compute height $y_a$ above the base using the trapezoid centroid formula'
            ),
            math: 'y_a = \\frac{H}{3}\\cdot\\frac{2p_a(0) + p_a(6)}{p_a(0) + p_a(6)} = \\frac{6}{3}\\cdot\\frac{2(1) + 4}{1 + 4} = 2 \\times \\frac{6}{5} = 2.40\\text{ m}',
          },
        ],
        answerSummary: '$y_a = 2.40$ m',
        onApplyPreset: () =>
          applyPresetAndScroll({ height: 6, gamma: 20, phi: 30, c: 0, q: 40 }, 'active'),
      },
      {
        id: 'rankine-q3',
        category: t('粘性土の引張亀裂深さ', 'Tension Crack Depth in Clay'),
        title: t(
          '問3：非排水粘土（$\\phi = 0^\\circ$）の引張亀裂深さ $z_0$',
          'Q3: Tension Crack Depth $z_0$ in Undrained Clay ($\\phi = 0^\\circ$)'
        ),
        statement: t(
          '擁壁高さ $H = 5$ m、$\\gamma = 18$ kN/m³、$\\phi = 0^\\circ$、粘着力 $c = 18$ kPa、上載荷重 $q = 0$ の粘性土地盤における引張亀裂深さ $z_0$（m）を求めよ。',
          'For cohesive backfill with $H = 5$ m, $\\gamma = 18$ kN/m³, $\\phi = 0^\\circ$, cohesion $c = 18$ kPa, and $q = 0$, compute the theoretical tension crack depth $z_0$ (m).'
        ),
        kind: 'numeric',
        expectedValue: 2.0,
        tolerance: 0.05,
        unit: 'm',
        inputHint: t('例: 1.5', 'e.g. 1.5'),
        hint: t(
          '$\\phi = 0^\\circ$ のとき $K_a = \\tan^2(45^\\circ) = 1$ なので、$p_a(z) = \\gamma z - 2c = 0$ を解くと $z_0 = 2c/\\gamma$ です。',
          'For $\\phi = 0^\\circ$, $K_a = \\tan^2(45^\\circ) = 1$, so $p_a(z) = \\gamma z - 2c = 0$ gives $z_0 = 2c/\\gamma$.'
        ),
        steps: [
          {
            label: t(
              '$\\phi = 0^\\circ$ より主働土圧係数 $K_a = 1$ を得る',
              'Since $\\phi = 0^\\circ$, active earth pressure coefficient $K_a = 1$'
            ),
            math: 'K_a = \\tan^2(45^\\circ) = 1',
          },
          {
            label: t(
              '$p_a(z_0) = 0$ より引張亀裂深さ $z_0$ を求める',
              'Solve $p_a(z_0) = 0$ for tension crack depth $z_0$'
            ),
            math: 'z_0 = \\frac{2c}{\\gamma\\sqrt{K_a}} = \\frac{2 \\times 18}{18 \\times 1} = 2.0\\text{ m}',
          },
        ],
        answerSummary: '$z_0 = 2.0$ m',
        onApplyPreset: () =>
          applyPresetAndScroll({ height: 5, gamma: 18, phi: 0, c: 18, q: 0 }, 'active'),
      },
    ],
    [t]
  );

  const isActive = mode === 'active';
  const wallTopY = 56;
  const wallBotY = 236;
  const wallHpx = wallBotY - wallTopY;

  const currentTop = isActive ? Math.max(0, res.paTop) : res.ppTop;
  const currentBot = isActive ? Math.max(0, res.paBottom) : res.ppBottom;
  const maxP = Math.max(currentBot, currentTop, 20);
  const scaleW = 155 / maxP;

  const z0Px = isActive ? (res.tensionCrackDepth / inputs.height) * wallHpx : 0;
  const topWidth = currentTop * scaleW;
  const botWidth = currentBot * scaleW;

  const resultantForce = isActive ? res.totalActiveForce : res.totalPassiveForce;
  const resultantHeight = isActive ? res.activeForceHeight : res.passiveForceHeight;
  const resultantY =
    resultantHeight !== null ? wallBotY - (resultantHeight / inputs.height) * wallHpx : null;

  const diagramStroke = isActive ? 'var(--diagram-blue)' : 'var(--diagram-teal)';
  const diagramFill = isActive ? 'var(--diagram-blue-fill)' : 'var(--diagram-teal-fill)';

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="soil"
        subjectName={t('土質力学', 'Soil Mechanics')}
        title={t('土質力学｜ランキン土圧（主働・受働土圧）', 'Soil Mechanics | Rankine Earth Pressure (Active & Passive)')}
        description={
          <MathText
            text={t(
              '擁壁背面に作用する主働土圧係数 $K_a$・受働土圧係数 $K_p$・引張亀裂深さ・合力および作用位置をリアルタイム計算します。',
              'Compute Rankine active/passive coefficients $K_a$ and $K_p$, tension crack depth $z_0$, resultant thrust, and line of action in real time.'
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => {
          setInputs(DEFAULT_RANKINE);
          setMode('active');
        }}
        onOpenFeedback={onOpenFeedback}
      />

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('擁壁・背面土パラメータ', 'Wall & Backfill Parameters')}
          </h2>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold app-text-muted">
              {t('典型ケース（ワンクリック読込）', 'Typical Presets (1-Click Load)')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {RANKINE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setInputs(preset.inputs);
                      if (preset.mode) setMode(preset.mode);
                    }}
                    className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
                  >
                    <MathText text={isEn ? preset.labelEn : preset.label} />
                  </button>
                ))}
              </div>
            </div>
            <SliderInput
              label={t('擁壁高さ', 'Wall Height')}
              symbol="H"
              symbolTex="H"
              unit="m"
              value={inputs.height}
              min={1}
              max={12}
              step={0.5}
              onChange={(v) => setInputs((p) => ({ ...p, height: v }))}
            />
            <SliderInput
              label={t('単位体積重量', 'Soil Unit Weight')}
              symbol="γ"
              symbolTex="\gamma"
              unit="kN/m³"
              value={inputs.gamma}
              min={14}
              max={22}
              step={0.5}
              onChange={(v) => setInputs((p) => ({ ...p, gamma: v }))}
            />
            <SliderInput
              label={t('内部摩擦角', 'Friction Angle')}
              symbol="φ"
              symbolTex="\phi"
              unit="°"
              value={inputs.phi}
              min={0}
              max={45}
              step={1}
              onChange={(v) => setInputs((p) => ({ ...p, phi: v }))}
            />
            <SliderInput
              label={t('粘着力', 'Cohesion')}
              symbol="c"
              symbolTex="c"
              unit="kPa"
              value={inputs.c}
              min={0}
              max={40}
              step={1}
              onChange={(v) => setInputs((p) => ({ ...p, c: v }))}
            />
            <SliderInput
              label={t('地表面上載荷重', 'Surface Surcharge')}
              symbol="q"
              symbolTex="q"
              unit="kPa"
              value={inputs.q}
              min={0}
              max={50}
              step={2}
              onChange={(v) => setInputs((p) => ({ ...p, q: v }))}
            />
        </aside>

        <div className="lg:col-span-8 space-y-6">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">
                  {t(
                    `${isActive ? '主働土圧分布図' : '受働土圧分布図'}（鉛直背面壁）`,
                    `${isActive ? 'Active' : 'Passive'} Earth Pressure Distribution (Vertical Wall)`
                  )}
                </h2>
                <div
                  role="group"
                  aria-label={t('表示する土圧モード', 'Earth pressure mode')}
                  className="inline-flex rounded-lg border border-[var(--border-control)] overflow-hidden text-xs"
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMode('active')}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      isActive ? 'bg-blue-700 text-white' : 'app-surface border-0'
                    }`}
                  >
                    <MathText text={t('主働土圧 $P_a$', 'Active $P_a$')} />
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isActive}
                    onClick={() => setMode('passive')}
                    className={`px-2.5 py-1 font-semibold cursor-pointer border-l border-[var(--border-control)] ${
                      !isActive ? 'bg-teal-700 text-white' : 'app-surface border-y-0 border-r-0'
                    }`}
                  >
                    <MathText text={t('受働土圧 $P_p$', 'Passive $P_p$')} />
                  </button>
                </div>
              </div>
              <span className="text-xs font-mono-num font-bold text-blue-700 dark:text-blue-300">
                <MathText
                  text={t(
                    `合力 $${isActive ? 'P_a' : 'P_p'} = ${resultantForce}$ kN/m${
                      resultantHeight !== null ? ` (壁底より $y = ${resultantHeight}$ m)` : ''
                    }`,
                    `Resultant $${isActive ? 'P_a' : 'P_p'} = ${resultantForce}$ kN/m${
                      resultantHeight !== null ? ` ($y = ${resultantHeight}$ m above base)` : ''
                    }`
                  )}
                />
              </span>
            </div>

            <svg
              viewBox="0 0 560 288"
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `高さ ${inputs.height} m の擁壁背面のランキン${isActive ? '主働' : '受働'}土圧分布図。合力 ${resultantForce} kN/m${resultantHeight !== null ? `、壁底からの作用高さ ${resultantHeight} m` : '（全高引張域）'}。`,
                `Rankine ${isActive ? 'active' : 'passive'} earth pressure diagram behind a ${inputs.height} m wall. Resultant ${resultantForce} kN/m${resultantHeight !== null ? ` at height ${resultantHeight} m above base` : ' (full-height tension zone)'}.`
              )}
            >
              <defs>
                <marker
                  id={arrowAmberId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-amber)" />
                </marker>
                <marker
                  id={arrowResultId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-red)" />
                </marker>
              </defs>

              {/* 地盤面 */}
              <line
                x1="150"
                y1={wallTopY}
                x2="520"
                y2={wallTopY}
                stroke="currentColor"
                strokeOpacity="0.6"
                strokeWidth="2"
              />
              {/* 上載荷重矢印 */}
              {inputs.q > 0 &&
                [200, 250, 300, 350, 400].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1="26"
                    x2={x}
                    y2={wallTopY - 5}
                    stroke="var(--diagram-amber)"
                    strokeWidth="1.8"
                    markerEnd={`url(#${arrowAmberId})`}
                  />
                ))}
              {inputs.q > 0 && (
                <text
                  x="300"
                  y="19"
                  textAnchor="middle"
                  className="text-xs font-semibold fill-[var(--diagram-amber)] font-mono-num"
                >
                  {t(`上載荷重 q = ${inputs.q} kPa`, `Surcharge q = ${inputs.q} kPa`)}
                </text>
              )}

              {/* 擁壁本体 */}
              <polygon
                points={`120,${wallTopY} 150,${wallTopY} 150,${wallBotY} 95,${wallBotY}`}
                fill="currentColor"
                fillOpacity="0.16"
                stroke="currentColor"
                strokeOpacity="0.7"
                strokeWidth="2"
              />

              {/* 引張亀裂深さ z0（主働モードのみ） */}
              {isActive && res.tensionCrackDepth > 0 && (
                <>
                  <line
                    x1="150"
                    y1={wallTopY + z0Px}
                    x2="350"
                    y2={wallTopY + z0Px}
                    stroke="var(--diagram-red)"
                    strokeDasharray="4 3"
                    strokeWidth="1.5"
                  />
                  <SvgMathText
                    x={res.isFullHeightTension || z0Px >= 18 ? 158 : 356}
                    y={
                      res.isFullHeightTension
                        ? wallBotY + 18
                        : z0Px >= 18
                          ? wallTopY + z0Px - 6
                          : wallTopY + z0Px + 12
                    }
                    textAnchor="start"
                    className="text-xs font-semibold fill-[var(--diagram-red)] font-mono-num"
                    text={
                      res.isFullHeightTension
                        ? t(
                            `全高引張域 (理論 z_0 = ${res.theoreticalTensionCrackDepth} m ≥ H)`,
                            `Full tension zone (z_0 = ${res.theoreticalTensionCrackDepth} m ≥ H)`
                          )
                        : t(
                            `引張亀裂 z_0 = ${res.tensionCrackDepth} m`,
                            `Tension crack z_0 = ${res.tensionCrackDepth} m`
                          )
                    }
                  />
                </>
              )}

              {/* 土圧分布（正圧領域） */}
              {!(isActive && res.isFullHeightTension) ? (
                <g>
                  <polygon
                    points={`150,${wallTopY + z0Px} ${150 + topWidth},${wallTopY + z0Px} ${
                      150 + botWidth
                    },${wallBotY} 150,${wallBotY}`}
                    fill={diagramFill}
                    stroke={diagramStroke}
                    strokeWidth="2"
                  />
                  {topWidth > 0 && (
                    <SvgMathText
                      x={158 + topWidth}
                      y={wallTopY + z0Px + 14}
                      className="text-xs font-semibold font-mono-num"
                      style={{ fill: diagramStroke }}
                      text={`${isActive ? 'p_a(0)' : 'p_p(0)'} = ${isActive ? res.paTop : res.ppTop} kPa`}
                    />
                  )}
                  <SvgMathText
                    x={154 + botWidth}
                    y={wallBotY + 18}
                    className="text-xs font-bold font-mono-num"
                    style={{ fill: diagramStroke }}
                    text={`${isActive ? 'p_a(H)' : 'p_p(H)'} = ${isActive ? res.paBottom : res.ppBottom} kPa`}
                  />
                </g>
              ) : (
                <SvgMathText
                  x="275"
                  y={(wallTopY + wallBotY) / 2}
                  textAnchor="middle"
                  className="text-xs font-bold fill-[var(--diagram-red)]"
                  text={t(
                    '粘着力により全高で p_a(z) ≤ 0（自立可能域・P_a = 0 kN/m）',
                    'p_a(z) ≤ 0 over full height (Self-standing, P_a = 0 kN/m)'
                  )}
                />
              )}

              {/* 合力ベクトルと作用位置高さ y_a / y_p */}
              {resultantY !== null && resultantHeight !== null && (
                <g>
                  <line
                    x1={Math.max(245, 150 + botWidth + 40)}
                    y1={resultantY}
                    x2="155"
                    y2={resultantY}
                    stroke="var(--diagram-red)"
                    strokeWidth="2.5"
                    markerEnd={`url(#${arrowResultId})`}
                  />
                  <SvgMathText
                    x={Math.max(250, 150 + botWidth + 46)}
                    y={resultantY + 4}
                    className="text-xs font-bold fill-[var(--diagram-red)] font-mono-num"
                    text={`${isActive ? 'P_a' : 'P_p'} = ${resultantForce} kN/m`}
                  />
                  <line
                    x1="150"
                    y1={wallBotY}
                    x2="72"
                    y2={wallBotY}
                    stroke="var(--diagram-muted)"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                  />
                  <line
                    x1="150"
                    y1={resultantY}
                    x2="72"
                    y2={resultantY}
                    stroke="var(--diagram-red)"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                  />
                  <line
                    x1="80"
                    y1={resultantY}
                    x2="80"
                    y2={wallBotY}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.5"
                  />
                  <SvgMathText
                    x="74"
                    y={(resultantY + wallBotY) / 2 + 4}
                    textAnchor="end"
                    className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
                    text={`${isActive ? 'y_a' : 'y_p'} = ${resultantHeight} m`}
                  />
                </g>
              )}

              {/* 擁壁高さラベル */}
              <text
                x="56"
                y={wallTopY + 26}
                textAnchor="middle"
                className="text-xs font-semibold fill-current font-mono-num"
              >
                H = {inputs.height} m
              </text>
            </svg>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t(
                    '図解の数値サマリー（スクリーンリーダー・検算用）',
                    'Numerical Summary (Screen Reader & Verification)'
                  )}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-mono-num">
                <div><dt className="app-text-muted"><MathText text={t('土圧係数 $K_a / K_p$', 'Coeff. $K_a / K_p$')} /></dt><dd className="font-bold">{res.ka} / {res.kp}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('主働土圧強度 $p_a(0) / p_a(H)$', 'Active $p_a(0) / p_a(H)$')} /></dt><dd className="font-bold">{res.paTop} / {res.paBottom} kPa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('引張亀裂深さ $z_0$', 'Tension Crack $z_0$')} /></dt><dd className="font-bold">{res.tensionCrackDepth} m ({t('理論', 'theor.')} {res.theoreticalTensionCrackDepth} m)</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('主働合力 $P_a / y_a$', 'Active $P_a / y_a$')} /></dt><dd className="font-bold">{res.totalActiveForce} kN/m / {res.activeForceHeight !== null ? `${res.activeForceHeight} m` : '—'}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('受働土圧強度 $p_p(0) / p_p(H)$', 'Passive $p_p(0) / p_p(H)$')} /></dt><dd className="font-bold">{res.ppTop} / {res.ppBottom} kPa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('受働合力 $P_p / y_p$', 'Passive $P_p / y_p$')} /></dt><dd className="font-bold">{res.totalPassiveForce} kN/m / {res.passiveForceHeight} m</dd></div>
              </dl>
            </details>
          </div>

          <section className="@container app-surface rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">
              {t('途中計算ステップ（ランキン土圧の算定）', 'Step-by-Step Calculation (Rankine Earth Pressure)')}
            </h2>
            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
              <div className="app-surface-subtle rounded-lg p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('1. 主働・受働土圧係数', '1. Active & Passive Coefficients')}
                </h3>
                <MathFormula
                  wrap
                  math={`K_a = \\tan^2\\left(45^\\circ - \\frac{${inputs.phi}^\\circ}{2}\\right) = ${res.ka}`}
                />
                <MathFormula
                  wrap
                  math={`K_p = \\tan^2\\left(45^\\circ + \\frac{${inputs.phi}^\\circ}{2}\\right) = ${res.kp}`}
                />
              </div>
              <div className="app-surface-subtle rounded-lg p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('2. 土圧強度・合力・作用高さ', '2. Pressures, Resultants & Line of Action')}
                </h3>
                <MathFormula
                  wrap
                  math={`p_a(H) = (${inputs.q} + ${inputs.gamma}\\times${inputs.height})K_a - 2(${inputs.c})\\sqrt{K_a} = ${res.paBottom}\\text{ kPa}`}
                />
                <MathFormula
                  wrap
                  math={
                    res.activeForceHeight !== null
                      ? `P_a = ${res.totalActiveForce}\\text{ kN/m}\\ (y_a = ${res.activeForceHeight}\\text{ m})`
                      : `P_a = 0\\text{ kN/m}\\ (z_{0,\\text{th}} = ${res.theoreticalTensionCrackDepth}\\text{ m} \\ge H)`
                  }
                />
                <MathFormula
                  wrap
                  math={`P_p = ${res.totalPassiveForce}\\text{ kN/m}\\ (y_p = ${res.passiveForceHeight}\\text{ m})`}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('ランキン土圧（主働・受働土圧）', 'Rankine Earth Pressure (Active & Passive)')}
        heading={t('テスト対策・オリジナル演習問題（全3問）', 'Practice Problems (3 Questions)')}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
    </div>
  );
};

export default RankineEarthModule;
