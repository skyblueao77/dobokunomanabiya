import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Pause, Play } from 'lucide-react';
import type { SpecificEnergyInputs, SpecificEnergyResult } from '../../utils/civilPhysics';
import { useI18n } from '../../utils/i18n';
import { subscribeMediaQuery } from '../../utils/mediaQuery';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { DraftingDefs, WaterLevelSymbol } from '../svg/DraftingDefs';
import { getDraftingIds } from '../svg/draftingIds';
import {
  PROFILE_BED_Y,
  PROFILE_VIEW_H,
  PROFILE_VIEW_W,
  PROFILE_X_LEFT,
  PROFILE_X_RIGHT,
  buildStaticWaterPath,
  clamp,
  computeLocalSpeed,
  computeProfileGeometry,
  type ProfileGeometry,
} from './jumpFlowModel';
import {
  createSeededRng,
  distributeStreamsUniformly,
  drawJumpFlowFrame,
  initBubbles,
  initStreamParticles,
  readThemePalette,
  spawnBubble,
  type BubbleParticle,
  type StreamParticle,
  type ThemePalette,
} from './jumpFlowCanvas';

interface LongitudinalProfileGraphicProps {
  inputs: SpecificEnergyInputs;
  result: SpecificEnergyResult;
  regimeLabel: string;
}

export const LongitudinalProfileGraphic: React.FC<LongitudinalProfileGraphicProps> = ({
  inputs,
  result,
  regimeLabel,
}) => {
  const { t } = useI18n();
  const svgUid = useId();
  const draftIds = getDraftingIds(svgUid);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ensureLoopRef = useRef<(() => void) | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const geom = useMemo(
    () =>
      computeProfileGeometry({
        depth1: inputs.depth1,
        velocity1: result.velocity1,
        froude1: result.froude1,
        specificEnergy1: result.specificEnergy1,
        sequentDepth: result.sequentDepth,
        velocity2: result.velocity2,
        specificEnergy2: result.specificEnergy2,
        canJump: result.canJump,
        regimeCode: result.regimeCode,
        jumpTypeCode: result.jumpTypeCode,
      }),
    [
      inputs.depth1,
      result.velocity1,
      result.froude1,
      result.specificEnergy1,
      result.sequentDepth,
      result.velocity2,
      result.specificEnergy2,
      result.canJump,
      result.regimeCode,
      result.jumpTypeCode,
    ]
  );

  // Live refs so slider updates reflect instantaneously without restarting rAF
  const geomRef = useRef<ProfileGeometry>(geom);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const paletteRef = useRef<ThemePalette>({
    blue: '#1d4ed8',
    blueFill: 'rgb(37 99 235 / 0.14)',
    teal: '#0f766e',
    isDark: false,
  });
  const animStateRef = useRef<{
    timeSec: number;
    rollerAngle: number;
    streams: StreamParticle[];
    bubbles: BubbleParticle[];
    bubbleRng: () => number;
    lastFrameMs: number;
    inView: boolean;
    tabVisible: boolean;
  } | null>(null);

  if (animStateRef.current === null) {
    animStateRef.current = {
      timeSec: 0,
      rollerAngle: 0,
      streams: initStreamParticles(),
      bubbles: initBubbles(geom),
      bubbleRng: createSeededRng(424242),
      lastFrameMs: 0,
      inView: true,
      tabVisible: true,
    };
  }

  // Sync refs whenever geometry or play state updates
  const prevCanJumpRef = useRef<boolean>(geom.canJump);
  useEffect(() => {
    const enteringJump = geom.canJump && !prevCanJumpRef.current;
    const leavingJump = !geom.canJump && prevCanJumpRef.current;
    prevCanJumpRef.current = geom.canJump;
    geomRef.current = geom;
    const canvas = canvasRef.current;
    const state = animStateRef.current;
    if (!canvas || !state) return;
    if (enteringJump) {
      for (let i = 0; i < state.bubbles.length; i++) {
        spawnBubble(state.bubbles[i], geom, state.bubbleRng, true);
      }
    } else if (leavingJump) {
      distributeStreamsUniformly(state.streams, state.bubbleRng);
    }
    // Draw updated geometry immediately even while paused
    if (!isPlayingRef.current) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawJumpFlowFrame(ctx, geom, paletteRef.current, state.timeSec, state.rollerAngle, state.streams, state.bubbles);
      }
    }
  }, [geom]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Respect dynamic OS prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    return subscribeMediaQuery(mq, () => {
      if (mq.matches) setIsPlaying(false);
    });
  }, []);

  // Main Canvas sizing, theme sync, visibility throttling, and rAF loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const state = animStateRef.current;
    if (!container || !canvas || !state) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const applyCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(
        (rect.width / PROFILE_VIEW_W) * dpr,
        0,
        0,
        (rect.height / PROFILE_VIEW_H) * dpr,
        0,
        0
      );
    };

    paletteRef.current = readThemePalette(container);
    applyCanvasSize();
    drawJumpFlowFrame(
      ctx,
      geomRef.current,
      paletteRef.current,
      state.timeSec,
      state.rollerAngle,
      state.streams,
      state.bubbles
    );
    setCanvasReady(true);

    // ResizeObserver for crisp scaling across responsive layouts
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            applyCanvasSize();
            drawJumpFlowFrame(
              ctx,
              geomRef.current,
              paletteRef.current,
              state.timeSec,
              state.rollerAngle,
              state.streams,
              state.bubbles
            );
          })
        : null;
    resizeObserver?.observe(container);

    // Theme observer (manual meta[name="color-scheme"] override + OS dark mode)
    const refreshTheme = () => {
      paletteRef.current = readThemePalette(container);
      if (!isPlayingRef.current) {
        drawJumpFlowFrame(
          ctx,
          geomRef.current,
          paletteRef.current,
          state.timeSec,
          state.rollerAngle,
          state.streams,
          state.bubbles
        );
      }
    };
    const metaObserver = new MutationObserver(refreshTheme);
    metaObserver.observe(document.head, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['content'],
    });
    const darkMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const unsubscribeDarkMq = darkMq ? subscribeMediaQuery(darkMq, refreshTheme) : null;

    let rafId: number | null = null;

    const step = (nowMs: number) => {
      rafId = null;
      if (!isPlayingRef.current || !state.inView || !state.tabVisible) {
        state.lastFrameMs = 0;
        return;
      }
      const dt =
        state.lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - state.lastFrameMs) / 1000)) : 1 / 60;
      state.lastFrameMs = nowMs;

      const g = geomRef.current;
      state.timeSec += dt;
      if (g.canJump) {
        state.rollerAngle += g.rollerAngularSpeed * dt;
      }

      // Advance streamline particles smoothly with local velocity
      const streams = state.streams;
      for (let i = 0; i < streams.length; i++) {
        const p = streams[i];
        const vx = computeLocalSpeed(p.x, g);
        p.x += vx * dt;
        if (p.x > PROFILE_X_RIGHT + 18) {
          p.x = PROFILE_X_LEFT - p.lenBias * 10;
          p.relY = clamp(0.11 + ((i % 6) / 5) * 0.76 + (state.bubbleRng() - 0.5) * 0.08, 0.1, 0.9);
        }
      }

      // Advance air bubbles inside hydraulic jump
      if (g.canJump) {
        const bubbles = state.bubbles;
        const activeCount = Math.min(g.targetBubbleCount, bubbles.length);
        for (let i = 0; i < activeCount; i++) {
          const b = bubbles[i];
          const vx = computeLocalSpeed(b.x, g);
          const inRoller = b.x < g.jumpEndX;
          b.x += (vx * (inRoller ? 0.58 : 0.88) + b.driftBias * (inRoller ? 10 : 6)) * dt;
          b.relY -= b.riseSpeed * dt;
          b.life += dt;
          if (
            b.life >= b.maxLife ||
            b.relY <= 0.03 ||
            b.x > Math.min(PROFILE_X_RIGHT - 2, g.jumpEndX + 105)
          ) {
            spawnBubble(b, g, state.bubbleRng, false);
          }
        }
      }

      drawJumpFlowFrame(ctx, g, paletteRef.current, state.timeSec, state.rollerAngle, state.streams, state.bubbles);
      rafId = window.requestAnimationFrame(step);
    };

    const ensureLoop = () => {
      if (isPlayingRef.current && state.inView && state.tabVisible && rafId === null) {
        state.lastFrameMs = 0;
        rafId = window.requestAnimationFrame(step);
      } else if ((!isPlayingRef.current || !state.inView || !state.tabVisible) && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        state.lastFrameMs = 0;
      }
    };

    // Pause animation loop when tab is hidden
    state.tabVisible = !document.hidden;
    const onVisibility = () => {
      state.tabVisible = !document.hidden;
      ensureLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Pause animation loop when scrolled far off-screen
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                state.inView = entry.isIntersecting;
              }
              ensureLoop();
            },
            { rootMargin: '120px' }
          )
        : null;
    io?.observe(container);

    ensureLoopRef.current = ensureLoop;
    ensureLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      metaObserver.disconnect();
      unsubscribeDarkMq?.();
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
      ensureLoopRef.current = null;
    };
  }, []);

  // Wake or halt rAF loop immediately when user clicks Play / Pause
  useEffect(() => {
    ensureLoopRef.current?.();
  }, [isPlaying]);

  const staticWaterPath = useMemo(() => buildStaticWaterPath(geom), [geom]);

  return (
    <section className="app-surface rounded-xl overflow-hidden flex flex-col">
      <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between gap-2">
        <h2 className="text-xs sm:text-sm font-semibold">
          {t('縦断プロファイル・エネルギー線 (EGL)', 'Longitudinal Profile & EGL')}
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs app-text-muted font-num">
            <MathText text={result.canJump ? `$\\Delta E = ${result.energyLoss}$ m` : t('跳水なし', 'No Jump')} />
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={
              isPlaying
                ? t('水流アニメーションを一時停止', 'Pause flow animation')
                : t('水流アニメーションを再生', 'Play flow animation')
            }
            title={isPlaying ? t('一時停止', 'Pause') : t('再生', 'Play')}
            className="interactive-btn app-surface inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] cursor-pointer no-print"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between">
        <div
          ref={containerRef}
          className="relative w-full"
          style={{ aspectRatio: `${PROFILE_VIEW_W} / ${PROFILE_VIEW_H}` }}
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="profile-flow-canvas absolute inset-0 w-full h-full pointer-events-none no-print"
          />
          <svg
            viewBox={`0 0 ${PROFILE_VIEW_W} ${PROFILE_VIEW_H}`}
            className="relative z-10 w-full h-full block select-none"
            role="img"
            aria-label={
              result.canJump && result.sequentDepth !== null
                ? t(
                    `上流射流水深${inputs.depth1}mから共役水深${result.sequentDepth}mへ跳水し、比エネルギー損失${result.energyLoss}mが発生する縦断図`,
                    `Hydraulic jump longitudinal profile from upstream supercritical depth ${inputs.depth1} m to sequent depth ${result.sequentDepth} m with energy loss ${result.energyLoss} m`
                  )
                : t(
                    `水深${inputs.depth1}mの常流・限界流の縦断図（跳水は発生しない）`,
                    `Longitudinal profile at depth ${inputs.depth1} m (subcritical/critical flow, no jump)`
                  )
            }
          >
            <defs>
              <DraftingDefs idPrefix={svgUid} />
            </defs>
            {/* 水路底面（ハッチング） */}
            <rect
              x="20"
              y={PROFILE_BED_Y}
              width={PROFILE_VIEW_W - 40}
              height="16"
              fill={`url(#${draftIds.hatchConcrete})`}
            />
            <line
              x1="20"
              y1={PROFILE_BED_Y}
              x2={PROFILE_VIEW_W - 20}
              y2={PROFILE_BED_Y}
              stroke="currentColor"
              strokeWidth="2.5"
            />
            {/* 水面記号 ∇ */}
            <WaterLevelSymbol x={PROFILE_X_LEFT + 34} y={geom.h1Y} />
            {result.canJump && result.sequentDepth !== null && (
              <WaterLevelSymbol x={PROFILE_X_RIGHT - 34} y={geom.h2Y} />
            )}

            {/* 静的フォールバック（SSR・印刷・強制カラーモード用） */}
            <path
              d={staticWaterPath}
              fill="var(--diagram-blue-fill)"
              stroke="var(--diagram-blue)"
              strokeWidth="2.2"
              className={canvasReady ? 'profile-static-fallback hidden print:block' : undefined}
            />

            {result.canJump && result.sequentDepth !== null && result.specificEnergy2 !== null ? (
              <>
                {/* 印刷・静的表示時の跳水渦ロール線 */}
                <path
                  d={`M ${geom.jumpStartX + 12} ${geom.toProfY((inputs.depth1 + result.sequentDepth) * 0.48)} Q ${(geom.jumpStartX + geom.jumpEndX) / 2} ${geom.h2Y - 10} ${geom.jumpEndX - 14} ${geom.h2Y + 4}`}
                  fill="none"
                  stroke="var(--diagram-teal)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  className={canvasReady ? 'profile-static-fallback hidden print:block' : undefined}
                />

                {/* EGL (エネルギー線 E1 -> E2) */}
                <polyline
                  points={`${PROFILE_X_LEFT},${geom.e1Y} ${geom.eglBreakStartX},${geom.e1Y} ${geom.eglBreakEndX},${geom.e2Y} ${PROFILE_X_RIGHT},${geom.e2Y}`}
                  fill="none"
                  stroke="var(--diagram-red)"
                  strokeWidth="2"
                  strokeDasharray="6 3"
                />
                <SvgMathText
                  x="30"
                  y={Math.max(16, geom.e1Y - 6)}
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-bold fill-[var(--diagram-red)] font-num"
                  text={`E_1 = ${result.specificEnergy1} m`}
                />
                <SvgMathText
                  x={PROFILE_VIEW_W - 28}
                  y={Math.max(16, geom.e2Y - 6)}
                  textAnchor="end"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-bold fill-[var(--diagram-red)] font-num"
                  text={`E_2 = ${result.specificEnergy2} m (ΔE = ${result.energyLoss} m)`}
                />

                {/* 水深ラベル */}
                <SvgMathText
                  x={geom.h1LabelX}
                  y={geom.h1LabelY}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-xs font-bold fill-[var(--diagram-blue)] font-num"
                  text={t(
                    `h_1 = ${inputs.depth1} m (射流)`,
                    `h_1 = ${inputs.depth1} m (Super)`
                  )}
                />
                <SvgMathText
                  x={geom.h2LabelX}
                  y={geom.h2LabelY}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-xs font-bold fill-[var(--diagram-teal)] font-num"
                  text={t(
                    `h_2 = ${result.sequentDepth} m (常流)`,
                    `h_2 = ${result.sequentDepth} m (Sub)`
                  )}
                />
              </>
            ) : (
              <>
                <line
                  x1={PROFILE_X_LEFT}
                  y1={geom.e1Y}
                  x2={PROFILE_X_RIGHT}
                  y2={geom.e1Y}
                  stroke="var(--diagram-red)"
                  strokeWidth="2"
                  strokeDasharray="6 3"
                />
                <SvgMathText
                  x={PROFILE_VIEW_W / 2}
                  y={Math.max(16, geom.e1Y - 6)}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-xs font-bold fill-[var(--diagram-red)] font-num"
                  text={`EGL: E_1 = ${result.specificEnergy1} m`}
                />
                <SvgMathText
                  x={PROFILE_VIEW_W / 2}
                  y={geom.h1LabelY}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-bold fill-[var(--diagram-blue)]"
                  text={t(
                    `h_1 = ${inputs.depth1} m（${result.regime1}：跳水は射流 Fr_1 > 1 のみ発生）`,
                    `h_1 = ${inputs.depth1} m (${regimeLabel}: jump requires Fr_1 > 1)`
                  )}
                />
              </>
            )}
          </svg>
        </div>

        <details className="mt-2 app-surface-subtle rounded-lg px-3 py-2 text-xs">
          <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold select-none">
            <span>
              {t('水理数値一覧', 'Hydraulic summary')}
            </span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </summary>
          <div className="mt-2 font-num space-y-1">
            <div>
              <MathText
                text={`$q = ${result.unitDischarge}$ m²/s, $h_c = ${result.criticalDepth}$ m, $E_{\\min} = ${result.minSpecificEnergy}$ m`}
              />
            </div>
            <div>
              <MathText
                text={`$h_1 = ${inputs.depth1}$ m, $v_1 = ${result.velocity1}$ m/s, $Fr_1 = ${result.froude1}$, $E_1 = ${result.specificEnergy1}$ m, $h_{\\text{alt}} = ${result.alternateDepth}$ m`}
              />
            </div>
            {result.canJump && result.sequentDepth !== null && (
              <div>
                <MathText
                  text={`$h_2 = ${result.sequentDepth}$ m, $v_2 = ${result.velocity2}$ m/s, $Fr_2 = ${result.froude2}$, $\\Delta E = ${result.energyLoss}$ m (${result.energyLossRatioPercent}%)`}
                />
              </div>
            )}
          </div>
        </details>
      </div>
    </section>
  );
};
