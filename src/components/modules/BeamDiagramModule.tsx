import React, { useCallback, useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import { calculateSimplySupportedBeam, type BeamInputs } from '../../utils/civilPhysics';
import { buildRoutePath } from '../../utils/router';
import { readLocationClampedParam, useUnitQuerySync } from '../../utils/unitQueryParams';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { DraftingDefs } from '../svg/DraftingDefs';
import { getDraftingIds } from '../svg/draftingIds';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { UnitAssumptionsCard } from '../UnitAssumptionsCard';
import { ResultSummaryStrip, UnitTabsProvider } from '../UnitTabs';
import { StandaloneIntroCard } from '../StandaloneIntroCard';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';
import { scrollToTopSafe } from '../../utils/mediaQuery';
import { buildBeamExercises, buildBeamParametricTemplates } from './beamDiagramExercises';

const DEFAULT_BEAM: BeamInputs = {
  span: 6,
  pointLoad: 20,
  loadPos: 3,
  udl: 4,
};

const BEAM_PRESETS: { label: string; labelEn: string; inputs: BeamInputs }[] = [
  {
    label: '中央集中荷重のみ',
    labelEn: 'Center Point Load Only',
    inputs: { span: 6, pointLoad: 20, loadPos: 3, udl: 0 },
  },
  {
    label: '等分布荷重のみ',
    labelEn: 'UDL Only',
    inputs: { span: 6, pointLoad: 0, loadPos: 3, udl: 10 },
  },
  {
    label: '偏心載荷＋等分布',
    labelEn: 'Eccentric Point + UDL',
    inputs: { span: 8, pointLoad: 30, loadPos: 2, udl: 5 },
  },
];

function parseInitialBeamInputs(): BeamInputs {
  try {
    const span = readLocationClampedParam('L', DEFAULT_BEAM.span, 2, 12);
    return {
      span,
      pointLoad: readLocationClampedParam('P', DEFAULT_BEAM.pointLoad, 0, 100),
      loadPos: readLocationClampedParam('a', DEFAULT_BEAM.loadPos, 0, span),
      udl: readLocationClampedParam('w', DEFAULT_BEAM.udl, 0, 30),
    };
  } catch {
    return DEFAULT_BEAM;
  }
}

export const BeamDiagramModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitPath = buildRoutePath('beam-sfd-bmd', 'all', '', locale);
  const [inputs, setInputs] = useState<BeamInputs>(() => parseInitialBeamInputs());
  const res = useMemo(() => calculateSimplySupportedBeam(inputs), [inputs]);
  const svgUid = useId();
  const draftIds = getDraftingIds(svgUid);
  const arrowRedId = `${svgUid}-arrow-red`;
  const arrowAmberId = `${svgUid}-arrow-amber`;
  const arrowEmeraldId = `${svgUid}-arrow-emerald`;

  const isDefault =
    inputs.span === DEFAULT_BEAM.span &&
    inputs.pointLoad === DEFAULT_BEAM.pointLoad &&
    inputs.loadPos === DEFAULT_BEAM.loadPos &&
    inputs.udl === DEFAULT_BEAM.udl;
  useUnitQuerySync(
    unitPath,
    isDefault
      ? null
      : {
          L: String(inputs.span),
          P: String(inputs.pointLoad),
          a: String(inputs.loadPos),
          w: String(inputs.udl),
        }
  );

  const applyPresetAndScroll = useCallback((preset: BeamInputs) => {
    setInputs(preset);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(
    () => buildBeamExercises(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );
  const parametricTemplates = useMemo(
    () => buildBeamParametricTemplates(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );

  const svgW = 600;
  const svgH = 324;
  const xStart = 60;
  const xEnd = 540;
  const plotW = xEnd - xStart;

  const toX = (x: number) => xStart + (x / inputs.span) * plotW;

  const beamY = 62;
  const maxV = Math.max(res.maxShear, 1);
  const sfdZeroY = 168;
  const sfdScale = 32 / maxV;

  const maxM = Math.max(res.maxMoment, 1);
  const bmdZeroY = 242;
  const bmdScale = 48 / maxM;

  const sfdPoints = [
    `${xStart},${sfdZeroY}`,
    ...res.samples.map((s) => `${toX(s.x)},${sfdZeroY - s.v * sfdScale}`),
    `${xEnd},${sfdZeroY}`,
  ].join(' ');

  const bmdPoints = [
    `${xStart},${bmdZeroY}`,
    ...res.samples.map((s) => `${toX(s.x)},${bmdZeroY + s.m * bmdScale}`),
    `${xEnd},${bmdZeroY}`,
  ].join(' ');

  const udlArrowCount = 9;
  const udlArrows = Array.from({ length: udlArrowCount }, (_, i) =>
    xStart + (plotW * i) / (udlArrowCount - 1)
  );
  const loadX = toX(inputs.loadPos);
  const maxMomentX = toX(res.maxMomentPos);
  const maxMomentY = bmdZeroY + res.maxMoment * bmdScale;

  return (
    <div className="space-y-3 sm:space-y-3.5">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="structural"
        subjectName={getSubjectName(getSubjectMeta('structural'), locale)}
        title={t('構造力学｜単純梁の SFD・BMD 解析', 'Structural Mechanics | Simply Supported Beam SFD & BMD')}
        description={
          <MathText
            text={t(
              '集中荷重 $P$ と等分布荷重 $w$ が同時に作用する単純梁の支点反力、せん断力図 (SFD)、曲げモーメント図 (BMD) を描画します。',
              'Analyze support reactions, shear force diagram (SFD), and bending moment diagram (BMD, tension-side positive) for combined point load $P$ and UDL $w$.'
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setInputs(DEFAULT_BEAM)}
        onOpenFeedback={onOpenFeedback}
      />

      <UnitTabsProvider
        exerciseCount={exercises.length}
        solvedCount={completedExerciseIds.length}
      >
        {({ activeTab, panelId, activeTabId }) => (
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            data-active-tab={activeTab}
            className="unit-tab-content"
          >
            <div data-unit-tab-section="notes" className="space-y-3">
              <StandaloneIntroCard
                defaultOpen
                quickTakeaway={t(
                  'せん断力 $V=0$ の位置で曲げモーメント $M$ が最大になり、引張側（下側）に正の BMD を描く。',
                  'Bending moment $M$ peaks where shear $V=0$; positive BMD is plotted on the tension (bottom) side.'
                )}
                conventionLabel={t('BMD：下側引張正', 'BMD: Tension-Side +')}
                points={[
                  t(
                    '支点反力 $R_A, R_B$ は鉛直つり合い $\\sum V=0$ とモーメントつり合い $\\sum M=0$ の2式だけで決まる（静定梁）。',
                    'Support reactions $R_A, R_B$ follow solely from equilibrium: $\\sum V=0$ and $\\sum M=0$ (statically determinate).'
                  ),
                  t(
                    '梁を任意の位置で仮想切断（切断）して断面力のつり合いを考えることで、その断面のせん断力 $V$ と曲げモーメント $M$ が求まる。',
                    'Taking an imaginary cut (method of sections) at any position and balancing the free-body forces yields the internal shear $V$ and bending moment $M$.'
                  ),
                  t(
                    '微分関係 $dM/dx = V$ より、SFD が正から負へ横切る点で BMD は極大値をとる。',
                    'Since $dM/dx = V$, the bending moment attains a local maximum wherever the SFD crosses zero.'
                  ),
                  t(
                    '集中荷重 $P$ の位置では SFD が段差状にジャンプし、BMD に鋭い折れ点（角）が現れる。',
                    'Under a point load $P$, the SFD jumps discontinuously and the BMD shows a sharp kink.'
                  ),
                ]}
                fieldTitle={t('橋桁・建築スラブの主鉄筋配置', 'Bridge Girders & Main Rebar Placement')}
                fieldConnection={t(
                  '日本の土木設計では「引張側に図を描く」ため、下側に膨らむ BMD はそのまま「桁の下側が引っ張られる」ことを意味する。鉄筋コンクリート (RC) 橋桁では、この下側引張域に主鉄筋（PC 鋼材）を集中配置し、ひび割れと曲げ破壊に抵抗させる。',
                  'Because Japanese convention plots BMD on the tension side, a downward positive curve directly shows where the girder bottom experiences tension. In RC bridge girders, primary reinforcing steel (or prestressing tendons) is concentrated in this bottom tension zone to resist cracking and flexural failure.'
                )}
              />
              <UnitAssumptionsCard unitId={unitId} subjectTheme="structural" defaultOpen />
            </div>

            <div data-unit-tab-section="sim" className="simulator-grid simulator-workspace">
        <SimulatorStageCard
          title={
            <h2 className="text-xs sm:text-sm font-semibold">
              {t('構造モデル・SFD・BMD（下側引張正）', 'Structural Model, SFD & BMD (Tension Side Positive)')}
            </h2>
          }
          statusBadge={
            <span className="text-[11px] sm:text-xs font-num font-bold text-blue-700 dark:text-blue-300">
              <MathText text={`$M_{\\max} = ${res.maxMoment}$ kN·m ($x = ${res.maxMomentPos}$ m)`} />
            </span>
          }
        >
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto lg:max-h-[345px] mx-auto block select-none"
            role="img"
            aria-label={t(
              `スパン ${inputs.span} m の単純梁における構造モデル・SFD・BMD。左支点反力 ${res.ra} kN、右支点反力 ${res.rb} kN、最大曲げモーメント ${res.maxMoment} kN·m（位置 x=${res.maxMomentPos} m）。`,
              `Simply supported beam (${inputs.span} m span) model, SFD, and BMD. Reactions RA = ${res.ra} kN, RB = ${res.rb} kN, max moment M_max = ${res.maxMoment} kN·m at x = ${res.maxMomentPos} m.`
            )}
          >
              <defs>
                <DraftingDefs idPrefix={svgUid} />
                <marker
                  id={arrowRedId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-red)" />
                </marker>
                <marker
                  id={arrowAmberId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-amber)" />
                </marker>
                <marker
                  id={arrowEmeraldId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-emerald)" />
                </marker>
              </defs>

              {/* 鉛直補助線（集中荷重位置・最大モーメント位置） */}
              {inputs.pointLoad > 0 && (
                <line
                  x1={loadX}
                  y1={beamY + 4}
                  x2={loadX}
                  y2={bmdZeroY + 50}
                  stroke="var(--diagram-red)"
                  strokeOpacity="0.28"
                  strokeDasharray="4 3"
                  strokeWidth="1"
                />
              )}
              {res.maxMoment > 0 && Math.abs(maxMomentX - loadX) > 2 && (
                <line
                  x1={maxMomentX}
                  y1={sfdZeroY - 30}
                  x2={maxMomentX}
                  y2={bmdZeroY + 50}
                  stroke="var(--diagram-blue)"
                  strokeOpacity="0.35"
                  strokeDasharray="4 3"
                  strokeWidth="1"
                />
              )}

              {/* 等分布荷重 w */}
              {inputs.udl > 0 && (
                <g>
                  <rect
                    x={xStart}
                    y={beamY - 22}
                    width={plotW}
                    height="20"
                    fill="var(--diagram-amber)"
                    fillOpacity="0.1"
                  />
                  <line
                    x1={xStart}
                    y1={beamY - 22}
                    x2={xEnd}
                    y2={beamY - 22}
                    stroke="var(--diagram-amber)"
                    strokeWidth="1.5"
                  />
                  {udlArrows.map((ax) => (
                    <line
                      key={ax}
                      x1={ax}
                      y1={beamY - 22}
                      x2={ax}
                      y2={beamY - 5}
                      stroke="var(--diagram-amber)"
                      strokeWidth="1.4"
                      markerEnd={`url(#${arrowAmberId})`}
                    />
                  ))}
                  <text
                    x={xEnd - 4}
                    y={beamY - 26}
                    textAnchor="end"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    className="text-[11px] font-bold fill-[var(--diagram-amber)] font-num"
                  >
                    w = {inputs.udl} kN/m
                  </text>
                </g>
              )}

              {/* 集中荷重 P */}
              {inputs.pointLoad > 0 && (
                <g>
                  <line
                    x1={loadX}
                    y1="19"
                    x2={loadX}
                    y2={beamY - 5}
                    stroke="var(--diagram-red)"
                    strokeWidth="2.5"
                    markerEnd={`url(#${arrowRedId})`}
                  />
                  <text
                    x={Math.max(xStart + 36, Math.min(xEnd - 36, loadX))}
                    y="14"
                    textAnchor="middle"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    className="text-xs font-bold fill-[var(--diagram-red)] font-num"
                  >
                    P = {inputs.pointLoad} kN (a = {inputs.loadPos} m)
                  </text>
                </g>
              )}

              {/* 梁本体 */}
              <line x1={xStart} y1={beamY} x2={xEnd} y2={beamY} stroke="currentColor" strokeWidth="4" />

              {/* 左：ピン支点 A + 地盤ハッチング */}
              <polygon
                points={`${xStart},${beamY + 2} ${xStart - 10},${beamY + 18} ${xStart + 10},${beamY + 18}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <rect
                x={xStart - 15}
                y={beamY + 18}
                width="30"
                height="7"
                fill={`url(#${draftIds.hatchGround})`}
              />
              <line
                x1={xStart - 15}
                y1={beamY + 18}
                x2={xStart + 15}
                y2={beamY + 18}
                stroke="currentColor"
                strokeWidth="2"
              />

              {/* 右：ローラー支点 B + 地盤ハッチング */}
              <polygon
                points={`${xEnd},${beamY + 2} ${xEnd - 10},${beamY + 15} ${xEnd + 10},${beamY + 15}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx={xEnd - 5} cy={beamY + 18.5} r="2.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx={xEnd + 5} cy={beamY + 18.5} r="2.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <rect
                x={xEnd - 15}
                y={beamY + 22}
                width="30"
                height="7"
                fill={`url(#${draftIds.hatchGround})`}
              />
              <line
                x1={xEnd - 15}
                y1={beamY + 22}
                x2={xEnd + 15}
                y2={beamY + 22}
                stroke="currentColor"
                strokeWidth="2"
              />

              {/* 支点反力ベクトル RA, RB */}
              <line
                x1={xStart}
                y1={beamY + 41}
                x2={xStart}
                y2={beamY + 26}
                stroke="var(--diagram-emerald)"
                strokeWidth="2"
                markerEnd={`url(#${arrowEmeraldId})`}
              />
              <SvgMathText
                x={xStart}
                y={beamY + 53}
                textAnchor="middle"
                paintOrder="stroke"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                className="text-[11px] font-bold fill-[var(--diagram-emerald)] font-num"
                text={`R_A = ${res.ra} kN`}
              />

              <line
                x1={xEnd}
                y1={beamY + 41}
                x2={xEnd}
                y2={beamY + 30}
                stroke="var(--diagram-emerald)"
                strokeWidth="2"
                markerEnd={`url(#${arrowEmeraldId})`}
              />
              <SvgMathText
                x={xEnd}
                y={beamY + 53}
                textAnchor="middle"
                paintOrder="stroke"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                className="text-[11px] font-bold fill-[var(--diagram-emerald)] font-num"
                text={`R_B = ${res.rb} kN`}
              />

              {/* 寸法線（スパン L・載荷位置 a） */}
              <g stroke="var(--diagram-muted)" strokeWidth="1">
                <line x1={xStart + 24} y1={beamY + 22} x2={xEnd - 24} y2={beamY + 22} />
                <line x1={xStart + 24} y1={beamY + 18} x2={xStart + 24} y2={beamY + 26} />
                <line x1={xEnd - 24} y1={beamY + 18} x2={xEnd - 24} y2={beamY + 26} />
              </g>
              <text
                x={(xStart + xEnd) / 2}
                y={beamY + 19}
                textAnchor="middle"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
                className="text-[11px] font-semibold fill-[var(--diagram-muted)] font-num"
              >
                L = {inputs.span} m
              </text>
              {inputs.pointLoad > 0 && loadX - xStart > 48 && xEnd - loadX > 24 && (
                <>
                  <g stroke="var(--diagram-red)" strokeOpacity="0.65" strokeWidth="1">
                    <line x1={xStart} y1={beamY + 38} x2={loadX} y2={beamY + 38} />
                    <line x1={loadX} y1={beamY + 34} x2={loadX} y2={beamY + 42} />
                  </g>
                  <text
                    x={(xStart + loadX) / 2}
                    y={beamY + 35}
                    textAnchor="middle"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    className="text-[11px] font-semibold fill-[var(--diagram-red)] font-num"
                  >
                    a = {inputs.loadPos} m
                  </text>
                </>
              )}

              {/* SFD */}
              <line
                x1={xStart}
                y1={sfdZeroY}
                x2={xEnd}
                y2={sfdZeroY}
                stroke="currentColor"
                strokeOpacity="0.72"
                strokeWidth="1.2"
              />
              <polygon
                points={sfdPoints}
                fill="var(--diagram-teal-fill)"
                stroke="var(--diagram-teal)"
                strokeWidth="2.4"
              />
              <text x="12" y={sfdZeroY - 2} className="text-xs font-bold fill-[var(--diagram-teal)]">
                SFD
              </text>
              <text x="12" y={sfdZeroY + 12} className="text-[11px] fill-[var(--text-muted)] font-num">
                V / kN
              </text>
              {res.ra > 0 && (
                <text
                  x={xStart + 4}
                  y={sfdZeroY - res.ra * sfdScale - 5}
                  className="text-[11px] font-bold fill-[var(--diagram-teal)] font-num"
                >
                  +{res.ra}
                </text>
              )}
              {res.rb > 0 && (
                <text
                  x={xEnd - 4}
                  y={sfdZeroY + res.rb * sfdScale + 13}
                  textAnchor="end"
                  className="text-[11px] font-bold fill-[var(--diagram-teal)] font-num"
                >
                  −{res.rb}
                </text>
              )}

              {/* BMD */}
              <line
                x1={xStart}
                y1={bmdZeroY}
                x2={xEnd}
                y2={bmdZeroY}
                stroke="currentColor"
                strokeOpacity="0.72"
                strokeWidth="1.2"
              />
              <polygon
                points={bmdPoints}
                fill="var(--diagram-blue-fill)"
                stroke="var(--diagram-blue)"
                strokeWidth="2.4"
              />
              <text x="12" y={bmdZeroY - 2} className="text-xs font-bold fill-[var(--diagram-blue)]">
                BMD
              </text>
              <text x="12" y={bmdZeroY + 12} className="text-[11px] fill-[var(--text-muted)] font-num">
                M / kN·m
              </text>
              {res.maxMoment > 0 && (
                <g>
                  <circle cx={maxMomentX} cy={maxMomentY} r="3.5" fill="var(--diagram-blue)" />
                  <SvgMathText
                    x={Math.max(xStart + 72, Math.min(xEnd - 72, maxMomentX))}
                    y={maxMomentY + 17}
                    textAnchor="middle"
                    className="text-[11px] font-bold fill-[var(--diagram-blue)] font-num"
                    text={`M_{max} = ${res.maxMoment} kN·m (x = ${res.maxMomentPos} m)`}
                  />
                </g>
              )}
            </svg>
        </SimulatorStageCard>

        <aside className="simulator-controls app-surface rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-1.5 sm:pb-2">
            {t('スパン・荷重条件', 'Span & Load Parameters')}
          </h2>
          <div className="space-y-1">
            <p className="text-xs font-semibold app-text-muted">
              {t('典型ケース（ワンクリック読込）', 'Typical Presets (1-Click Load)')}
            </p>
            <div className="chip-scroller no-scrollbar">
              {BEAM_PRESETS.map((preset) => {
                const isActive =
                  inputs.span === preset.inputs.span &&
                  inputs.pointLoad === preset.inputs.pointLoad &&
                  inputs.loadPos === preset.inputs.loadPos &&
                  inputs.udl === preset.inputs.udl;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setInputs(preset.inputs)}
                    className={`interactive-btn shrink-0 snap-start rounded-md px-2.5 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium cursor-pointer whitespace-nowrap border ${
                      isActive
                        ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                        : 'app-surface-subtle border-transparent'
                    }`}
                  >
                    {isEn ? preset.labelEn : preset.label}
                  </button>
                );
              })}
            </div>
          </div>
          <SliderInput
            label={t('スパン長', 'Span Length')}
            symbol="L"
            symbolTex="L"
            unit="m"
            value={inputs.span}
            min={2}
            max={12}
            step={0.5}
            onChange={(v) =>
              setInputs((p) => ({
                ...p,
                span: v,
                loadPos: Math.min(p.loadPos, v),
              }))
            }
          />
          <SliderInput
            label={t('集中荷重', 'Point Load')}
            symbol="P"
            symbolTex="P"
            unit="kN"
            value={inputs.pointLoad}
            min={0}
            max={100}
            step={5}
            onChange={(v) => setInputs((p) => ({ ...p, pointLoad: v }))}
          />
          <SliderInput
            label={t('集中荷重位置', 'Load Position')}
            symbol="a"
            symbolTex="a"
            unit="m"
            value={inputs.loadPos}
            min={0}
            max={inputs.span}
            step={0.5}
            onChange={(v) => setInputs((p) => ({ ...p, loadPos: v }))}
          />
          <SliderInput
            label={t('等分布荷重', 'Uniformly Distributed Load')}
            symbol="w"
            symbolTex="w"
            unit="kN/m"
            value={inputs.udl}
            min={0}
            max={30}
            step={1}
            onChange={(v) => setInputs((p) => ({ ...p, udl: v }))}
          />
        </aside>

        <div className="simulator-details space-y-4 sm:space-y-6">
          <details className="app-surface rounded-xl px-4 py-2 text-xs group">
            <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted min-h-[40px] sm:min-h-0 py-1 list-none">
              <span>
                {t('数値一覧', 'Numerical summary')}
              </span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-num">
              <div><dt className="app-text-muted"><MathText text={t('左支点反力 $R_A$', 'Left Reaction $R_A$')} /></dt><dd className="font-bold">{res.ra} kN</dd></div>
              <div><dt className="app-text-muted"><MathText text={t('右支点反力 $R_B$', 'Right Reaction $R_B$')} /></dt><dd className="font-bold">{res.rb} kN</dd></div>
              <div><dt className="app-text-muted"><MathText text={t('最大せん断力 $|V|_{\\max}$', 'Max Shear $|V|_{\\max}$')} /></dt><dd className="font-bold">{res.maxShear} kN</dd></div>
              <div><dt className="app-text-muted"><MathText text={t('載荷点直前 $V(a^-)$', 'Just Left $V(a^-)$')} /></dt><dd className="font-bold">{res.shearAtLoadLeft} kN</dd></div>
              <div><dt className="app-text-muted"><MathText text={t('載荷点直後 $V(a^+)$', 'Just Right $V(a^+)$')} /></dt><dd className="font-bold">{res.shearAtLoadRight} kN</dd></div>
              <div><dt className="app-text-muted"><MathText text={t('最大モーメント $M_{\\max}$', 'Max Moment $M_{\\max}$')} /></dt><dd className="font-bold"><MathText text={`${res.maxMoment} kN·m ($x = ${res.maxMomentPos}$ m)`} /></dd></div>
            </dl>
          </details>

          <section className="@container app-surface rounded-sm overflow-hidden">
            <div className="app-surface-subtle px-3 sm:px-4 py-2">
              <h2 className="text-sm font-semibold">
                {t('途中計算', 'Step-by-step calculation')}
              </h2>
            </div>
            <ResultSummaryStrip
              items={[
                { label: '$R_A$', value: `${res.ra} kN` },
                { label: '$R_B$', value: `${res.rb} kN` },
                { label: '$|V|_{\\max}$', value: `${res.maxShear} kN` },
                { label: '$M_{\\max}$', value: `${res.maxMoment} kN·m ($x = ${res.maxMomentPos}$ m)`, tone: 'accent' },
              ]}
            />
            <div className="p-3 sm:p-4 grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
              <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('1. モーメントのつり合いと支点反力', '1. Moment Equilibrium & Support Reactions')}
                </h3>
                <MathFormula
                  wrap
                  math={`\\begin{aligned} R_A &= \\frac{P(L-a)}{L} + \\frac{wL}{2} \\\\ &= \\frac{${inputs.pointLoad}(${inputs.span}-${inputs.loadPos})}{${inputs.span}} + \\frac{${inputs.udl}\\times${inputs.span}}{2} = ${res.ra}\\text{ kN} \\end{aligned}`}
                />
                <MathFormula
                  wrap
                  math={`\\begin{aligned} R_B &= \\frac{Pa}{L} + \\frac{wL}{2} \\\\ &= \\frac{${inputs.pointLoad}\\times${inputs.loadPos}}{${inputs.span}} + \\frac{${inputs.udl}\\times${inputs.span}}{2} = ${res.rb}\\text{ kN} \\end{aligned}`}
                />
              </div>
              <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('2. せん断力段差と最大曲げモーメント', '2. Shear Jump & Maximum Bending Moment')}
                </h3>
                <MathFormula
                  wrap
                  math={`\\begin{aligned} V(a^-) &= ${res.shearAtLoadLeft}\\text{ kN} \\\\ V(a^+) &= ${res.shearAtLoadRight}\\text{ kN} \\\\ M_{\\max} &= ${res.maxMoment}\\text{ kN}\\cdot\\text{m}\\quad (x = ${res.maxMomentPos}\\text{ m}) \\\\ |V|_{\\max} &= ${res.maxShear}\\text{ kN} \\end{aligned}`}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

            <ChapterExercisePanel
              chapterTitle={t('単純梁の SFD・BMD 解析', 'Simply Supported Beam SFD & BMD')}
              heading={t(
                `演習問題（全${exercises.length}問）`,
                `Practice problems (${exercises.length} questions)`
              )}
              progressLabel={t('演習達成', 'Exercises')}
              exercises={exercises}
              parametricTemplates={parametricTemplates}
              completedIds={completedExerciseIds}
              onToggleDone={onToggleExerciseDone}
              onMarkDone={onMarkExerciseDone}
            />
          </div>
        )}
      </UnitTabsProvider>
    </div>
  );
};

export default BeamDiagramModule;
