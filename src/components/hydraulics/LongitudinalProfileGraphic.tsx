import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Pause, Play } from 'lucide-react';
import type { SpecificEnergyInputs, SpecificEnergyResult } from '../../utils/civilPhysics';
import { useI18n } from '../../utils/i18n';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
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
  computeSurfaceY,
  type ProfileGeometry,
} from './jumpFlowModel';

interface StreamParticle {
  x: number;
  relY: number;
  lenBias: number;
  alphaBias: number;
  wobblePhase: number;
}

interface BubbleParticle {
  x: number;
  relY: number;
  r: number;
  riseSpeed: number;
  life: number;
  maxLife: number;
  swirlPhase: number;
  driftBias: number;
}

interface ThemePalette {
  blue: string;
  blueFill: string;
  teal: string;
  isDark: boolean;
}

const STREAM_PARTICLE_COUNT = 46;
const MAX_BUBBLE_POOL = 72;
const SAMPLE_STEP_X = 4;

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function distributeStreamsUniformly(streams: StreamParticle[], rng: () => number): void {
  const span = PROFILE_X_RIGHT - PROFILE_X_LEFT;
  const count = streams.length;
  for (let i = 0; i < count; i++) {
    const bucket = (i + 0.15 + rng() * 0.7) / count;
    streams[i].x = PROFILE_X_LEFT + bucket * span;
    const lane = (i % 6) / 5;
    streams[i].relY = clamp(0.12 + lane * 0.74 + (rng() - 0.5) * 0.08, 0.1, 0.9);
  }
}

function initStreamParticles(): StreamParticle[] {
  const rng = createSeededRng(20261221);
  const particles: StreamParticle[] = [];
  for (let i = 0; i < STREAM_PARTICLE_COUNT; i++) {
    particles.push({
      x: PROFILE_X_LEFT,
      relY: 0.5,
      lenBias: 0.78 + rng() * 0.55,
      alphaBias: 0.8 + rng() * 0.25,
      wobblePhase: rng() * Math.PI * 2,
    });
  }
  distributeStreamsUniformly(particles, rng);
  return particles;
}

function spawnBubble(
  b: BubbleParticle,
  geom: ProfileGeometry,
  rng: () => number,
  preSeed = false
): void {
  const activeSpan = geom.jumpLen + 70;
  if (preSeed && geom.canJump) {
    b.x = geom.jumpStartX + 4 + rng() * Math.min(activeSpan, PROFILE_X_RIGHT - geom.jumpStartX - 6);
    b.relY = 0.12 + rng() * 0.68;
    b.maxLife = 0.9 + rng() * 1.6;
    b.life = rng() * b.maxLife;
  } else {
    b.x = geom.jumpStartX + 3 + rng() * Math.max(12, geom.jumpLen * 0.56);
    b.relY = 0.22 + rng() * 0.58;
    b.maxLife = 0.8 + rng() * (1.2 + geom.jumpIntensity * 0.9);
    b.life = 0;
  }
  b.r = 1.1 + rng() * (1.4 + geom.jumpIntensity * 1.5);
  b.riseSpeed = 0.14 + rng() * 0.28;
  b.swirlPhase = rng() * Math.PI * 2;
  b.driftBias = 0.5 + rng() * 1.1;
}

function initBubbles(geom: ProfileGeometry): BubbleParticle[] {
  const rng = createSeededRng(987654321);
  const pool: BubbleParticle[] = [];
  for (let i = 0; i < MAX_BUBBLE_POOL; i++) {
    const b: BubbleParticle = {
      x: 0,
      relY: 0.5,
      r: 1.5,
      riseSpeed: 0.2,
      life: 0,
      maxLife: 1.5,
      swirlPhase: 0,
      driftBias: 1,
    };
    spawnBubble(b, geom, rng, true);
    pool.push(b);
  }
  return pool;
}

function readThemePalette(el: HTMLElement | null): ThemePalette {
  const fallbackLight: ThemePalette = {
    blue: '#1d4ed8',
    blueFill: 'rgb(37 99 235 / 0.14)',
    teal: '#0f766e',
    isDark: false,
  };
  if (typeof window === 'undefined' || !el) return fallbackLight;
  const styles = window.getComputedStyle(el);
  const meta = document.head.querySelector('meta[name="color-scheme"]');
  const content = meta?.getAttribute('content') ?? '';
  const isDark =
    content === 'dark' ||
    (content !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const pickColor = (baseVar: string, fallback: string): string => {
    const suffix = isDark ? '-dark' : '-light';
    const concrete = styles.getPropertyValue(`${baseVar}${suffix}`).trim();
    if (concrete && !concrete.includes('light-dark(')) return concrete;
    const raw = styles.getPropertyValue(baseVar).trim();
    if (raw && !raw.includes('light-dark(')) return raw;
    return fallback;
  };

  return {
    blue: pickColor('--diagram-blue', isDark ? '#60a5fa' : '#1d4ed8'),
    blueFill: pickColor(
      '--diagram-blue-fill',
      isDark ? 'rgb(96 165 250 / 0.22)' : 'rgb(37 99 235 / 0.14)'
    ),
    teal: pickColor('--diagram-teal', isDark ? '#5eead4' : '#0f766e'),
    isDark,
  };
}

function buildWaterPolygon(
  ctx: CanvasRenderingContext2D,
  geom: ProfileGeometry,
  timeSec: number
): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = PROFILE_X_LEFT; x < PROFILE_X_RIGHT; x += SAMPLE_STEP_X) {
    xs.push(x);
    ys.push(computeSurfaceY(x, timeSec, geom));
  }
  xs.push(PROFILE_X_RIGHT);
  ys.push(computeSurfaceY(PROFILE_X_RIGHT, timeSec, geom));

  ctx.beginPath();
  ctx.moveTo(PROFILE_X_LEFT, PROFILE_BED_Y);
  for (let i = 0; i < xs.length; i++) {
    ctx.lineTo(xs[i], ys[i]);
  }
  ctx.lineTo(PROFILE_X_RIGHT, PROFILE_BED_Y);
  ctx.closePath();
  return { xs, ys };
}

function drawRollerVortex(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  arcCount: number,
  intensity: number,
  color: string,
  baseAlpha: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';

  for (let ring = 0; ring < arcCount; ring++) {
    const scale = 1 - ring * 0.27;
    const rxi = Math.max(4, rx * scale);
    const ryi = Math.max(3, ry * scale);
    const startAngle = angle * (1 + ring * 0.28) + ring * 2.1;
    const sweep = Math.PI * (1.2 + intensity * 0.22 - ring * 0.12);
    const endAngle = startAngle + sweep;

    ctx.globalAlpha = clamp(baseAlpha - ring * 0.08, 0.4, 0.7);
    ctx.lineWidth = Math.max(1.25, 2.0 - ring * 0.28);

    ctx.beginPath();
    ctx.ellipse(0, 0, rxi, ryi, 0, startAngle, endAngle);
    ctx.stroke();

    // Small directional arrowhead at leading tip of outer/middle arcs
    if (ring <= 1) {
      const tipX = Math.cos(endAngle) * rxi;
      const tipY = Math.sin(endAngle) * ryi;
      const tx = -Math.sin(endAngle) * rxi;
      const ty = Math.cos(endAngle) * ryi;
      const tLen = Math.hypot(tx, ty) || 1;
      const ux = tx / tLen;
      const uy = ty / tLen;
      const headSize = 4.2 + intensity * 1.4 - ring * 0.8;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - ux * headSize - uy * headSize * 0.55, tipY - uy * headSize + ux * headSize * 0.55);
      ctx.lineTo(tipX - ux * headSize + uy * headSize * 0.55, tipY - uy * headSize - ux * headSize * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  geom: ProfileGeometry,
  palette: ThemePalette,
  timeSec: number,
  rollerAngle: number,
  streams: StreamParticle[],
  bubbles: BubbleParticle[]
): void {
  ctx.clearRect(0, 0, PROFILE_VIEW_W, PROFILE_VIEW_H);

  // 1. Clipped water interior
  ctx.save();
  const { xs, ys } = buildWaterPolygon(ctx, geom, timeSec);
  ctx.fillStyle = palette.blueFill;
  ctx.fill();
  ctx.clip();

  // Subtle vertical depth tint inside water column
  const topY = Math.min(...ys);
  const depthGrad = ctx.createLinearGradient(0, topY, 0, PROFILE_BED_Y);
  depthGrad.addColorStop(0, palette.isDark ? 'rgba(96, 165, 250, 0.08)' : 'rgba(59, 130, 246, 0.04)');
  depthGrad.addColorStop(1, palette.isDark ? 'rgba(30, 58, 138, 0.22)' : 'rgba(29, 78, 216, 0.14)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(PROFILE_X_LEFT, topY, PROFILE_X_RIGHT - PROFILE_X_LEFT, PROFILE_BED_Y - topY);

  // 2. Streamline particles / velocity streaks (opacity 0.4–0.7)
  ctx.lineCap = 'round';
  for (let i = 0; i < streams.length; i++) {
    const p = streams[i];
    const vx = computeLocalSpeed(p.x, geom);
    const localSurfaceY = computeSurfaceY(p.x, timeSec, geom);
    const localDepth = Math.max(8, PROFILE_BED_Y - localSurfaceY);

    let y = localSurfaceY + p.relY * localDepth;
    if (!geom.canJump) {
      if (geom.regimeCode === 'critical') {
        y += Math.sin(p.wobblePhase + timeSec * 3.8) * 1.9 * (1 - p.relY * 0.4);
      } else {
        y += Math.sin((p.x - PROFILE_X_LEFT) * 0.048 - timeSec * 1.4 + p.wobblePhase * 0.3) * 1.1;
      }
    } else if (p.x > geom.jumpStartX && p.x < geom.jumpEndX) {
      const u = (p.x - geom.jumpStartX) / Math.max(1, geom.jumpLen);
      const env = Math.sin(Math.PI * u);
      y += Math.sin(p.wobblePhase + timeSec * (6 + geom.jumpIntensity * 4)) * env * (2.5 + geom.jumpIntensity * 4.5);
    } else if (p.x >= geom.jumpEndX) {
      const decay = Math.exp(-(p.x - geom.jumpEndX) / 70);
      y += Math.sin(p.wobblePhase + timeSec * 2.5) * (0.9 + decay * 1.8);
    }

    y = clamp(y, localSurfaceY + 2.5, PROFILE_BED_Y - 2.5);

    const speedRatio = clamp((vx - 14) / 220, 0, 1);
    const segLen =
      vx > 90
        ? clamp(vx * 0.11 * p.lenBias, 12, 30)
        : vx > 45
          ? clamp(vx * 0.14 * p.lenBias, 8, 15)
          : clamp(vx * 0.16 * p.lenBias, 4.5, 9);

    const alpha = clamp((0.40 + speedRatio * 0.28) * p.alphaBias, 0.4, 0.7);
    const isSuperUpstream = geom.canJump && p.x < geom.jumpStartX + 4;
    const strokeColor =
      isSuperUpstream && palette.isDark
        ? '#93c5fd'
        : isSuperUpstream
          ? palette.blue
          : geom.canJump && p.x >= geom.jumpEndX
            ? palette.teal
            : palette.blue;

    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = vx > 90 ? 1.75 : vx > 45 ? 1.45 : 1.25;

    ctx.beginPath();
    ctx.moveTo(p.x - segLen, y);
    ctx.lineTo(p.x, y);
    ctx.stroke();

    // Subtle soft droplet head for slower subcritical / post-jump particles
    if (vx <= 90) {
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = clamp(alpha + 0.06, 0.42, 0.7);
      ctx.beginPath();
      ctx.arc(p.x, y, vx > 45 ? 1.4 : 1.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Hydraulic jump rotating vortices (rollers) & white entrained air bubbles
  if (geom.canJump) {
    // Surface aeration sheen along the jump crest
    ctx.save();
    ctx.strokeStyle = palette.isDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.92)';
    ctx.globalAlpha = 0.42 + geom.jumpIntensity * 0.28;
    ctx.lineWidth = 2.6 + geom.jumpIntensity * 2.6;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < xs.length; i++) {
      if (xs[i] >= geom.jumpStartX + 2 && xs[i] <= geom.jumpEndX + 18) {
        if (!started) {
          ctx.moveTo(xs[i], ys[i] + 2);
          started = true;
        } else {
          ctx.lineTo(xs[i], ys[i] + 2);
        }
      }
    }
    ctx.stroke();
    ctx.restore();

    // Primary surface roller vortex
    const rollerCx = geom.jumpStartX + geom.jumpLen * 0.46;
    const rollerSurfY = computeSurfaceY(rollerCx, timeSec, geom);
    const availableDepth = Math.max(14, PROFILE_BED_Y - rollerSurfY);
    const heightDiff = Math.max(10, geom.h1Y - geom.h2Y);
    const rollerRx = clamp(geom.jumpLen * (0.27 + geom.jumpIntensity * 0.09), 14, 33);
    const rollerRy = clamp(heightDiff * 0.36 + 4, 6.5, Math.min(22, availableDepth * 0.36));
    const rollerCy = clamp(
      rollerSurfY + rollerRy + 4,
      rollerSurfY + 7,
      PROFILE_BED_Y - rollerRy - 3
    );

    drawRollerVortex(
      ctx,
      rollerCx,
      rollerCy,
      rollerRx,
      rollerRy,
      rollerAngle,
      geom.rollerArcCount,
      geom.jumpIntensity,
      palette.teal,
      0.56 + geom.jumpIntensity * 0.12
    );

    // Secondary trailing eddy for stronger jumps
    if (geom.jumpIntensity > 0.35) {
      const eddyCx = geom.jumpStartX + geom.jumpLen * 0.8;
      const eddySurfY = computeSurfaceY(eddyCx, timeSec, geom);
      const eddyRx = clamp(rollerRx * 0.56, 8, 18);
      const eddyRy = clamp(rollerRy * 0.58, 5, 13);
      const eddyCy = clamp(eddySurfY + eddyRy + 6, eddySurfY + 7, PROFILE_BED_Y - eddyRy - 4);
      drawRollerVortex(
        ctx,
        eddyCx,
        eddyCy,
        eddyRx,
        eddyRy,
        rollerAngle * 0.72 + 1.4,
        2,
        geom.jumpIntensity * 0.65,
        palette.teal,
        0.48
      );
    }

    // Air bubbles (white translucent circles swept downstream)
    const activeBubbles = Math.min(geom.targetBubbleCount, bubbles.length);
    for (let i = 0; i < activeBubbles; i++) {
      const b = bubbles[i];
      if (b.x < geom.jumpStartX || b.x > PROFILE_X_RIGHT - 2) continue;
      const surfY = computeSurfaceY(b.x, timeSec, geom);
      const depth = Math.max(8, PROFILE_BED_Y - surfY);
      const lifeRatio = clamp(b.life / Math.max(0.1, b.maxLife), 0, 1);
      const fadeIn = clamp(lifeRatio * 5, 0, 1);
      const fadeOut = clamp((1 - lifeRatio) * 3.2, 0, 1);
      const alpha = clamp(0.48 + geom.jumpIntensity * 0.22, 0.48, 0.7) * fadeIn * fadeOut;
      if (alpha < 0.04) continue;

      const swirl =
        b.x < geom.jumpEndX
          ? Math.sin(b.swirlPhase + timeSec * (5 + geom.jumpIntensity * 5)) * 2.5
          : Math.sin(b.swirlPhase + timeSec * 2.8) * 1.1;
      const by = clamp(surfY + b.relY * depth + swirl, surfY + 2.2, PROFILE_BED_Y - 2.5);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, by, b.r, 0, Math.PI * 2);
      ctx.fill();

      if (!palette.isDark) {
        ctx.strokeStyle = palette.blue;
        ctx.globalAlpha = alpha * 0.5;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }
  }

  ctx.restore();

  // 4. Water surface outline stroke + side containment strokes (outside clip for crisp edge)
  ctx.save();
  ctx.strokeStyle = palette.blue;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(PROFILE_X_LEFT, PROFILE_BED_Y);
  for (let i = 0; i < xs.length; i++) {
    ctx.lineTo(xs[i], ys[i]);
  }
  ctx.lineTo(PROFILE_X_RIGHT, PROFILE_BED_Y);
  ctx.stroke();
  ctx.restore();
}

export interface LongitudinalProfileGraphicProps {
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
    dprWidth: number;
    dprHeight: number;
    dpr: number;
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
      dprWidth: 0,
      dprHeight: 0,
      dpr: 1,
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
        drawFrame(ctx, geom, paletteRef.current, state.timeSec, state.rollerAngle, state.streams, state.bubbles);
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
    const handleChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) setIsPlaying(false);
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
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
      state.dprWidth = rect.width;
      state.dprHeight = rect.height;
      state.dpr = dpr;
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
    drawFrame(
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
            drawFrame(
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
        drawFrame(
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
    if (darkMq) {
      if (typeof darkMq.addEventListener === 'function') {
        darkMq.addEventListener('change', refreshTheme);
      } else {
        darkMq.addListener(refreshTheme);
      }
    }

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
          p.x = PROFILE_X_LEFT - (p.lenBias * 10);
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

      drawFrame(ctx, g, paletteRef.current, state.timeSec, state.rollerAngle, state.streams, state.bubbles);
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

    // Listen to local toggle event via polling ref change effect below
    (container as unknown as { __ensureFlowLoop?: () => void }).__ensureFlowLoop = ensureLoop;
    ensureLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      metaObserver.disconnect();
      if (darkMq) {
        if (typeof darkMq.removeEventListener === 'function') {
          darkMq.removeEventListener('change', refreshTheme);
        } else {
          darkMq.removeListener(refreshTheme);
        }
      }
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
      delete (container as unknown as { __ensureFlowLoop?: () => void }).__ensureFlowLoop;
    };
  }, []);

  // Wake or halt rAF loop immediately when user clicks Play / Pause
  useEffect(() => {
    const container = containerRef.current as (HTMLDivElement & { __ensureFlowLoop?: () => void }) | null;
    container?.__ensureFlowLoop?.();
  }, [isPlaying]);

  const staticWaterPath = useMemo(() => buildStaticWaterPath(geom), [geom]);

  return (
    <section className="app-surface rounded-xl shadow-sm overflow-hidden flex flex-col">
      <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between gap-2">
        <h2 className="text-xs sm:text-sm font-semibold">
          {t('縦断プロファイル・エネルギー線 (EGL)', 'Longitudinal Profile & EGL')}
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs app-text-muted font-mono-num">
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
            {/* 水路底面 */}
            <rect
              x="20"
              y={PROFILE_BED_Y}
              width={PROFILE_VIEW_W - 40}
              height="16"
              fill="currentColor"
              fillOpacity="0.12"
            />
            <line
              x1="20"
              y1={PROFILE_BED_Y}
              x2={PROFILE_VIEW_W - 20}
              y2={PROFILE_BED_Y}
              stroke="currentColor"
              strokeWidth="2.5"
            />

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
                  className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
                  text={`E_1 = ${result.specificEnergy1} m`}
                />
                <SvgMathText
                  x={PROFILE_VIEW_W - 28}
                  y={Math.max(16, geom.e2Y - 6)}
                  textAnchor="end"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-bold fill-[var(--diagram-red)] font-mono-num"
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
                  className="text-xs font-bold fill-[var(--diagram-blue)] font-mono-num"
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
                  className="text-xs font-bold fill-[var(--diagram-teal)] font-mono-num"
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
                  className="text-xs font-bold fill-[var(--diagram-red)] font-mono-num"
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
              {t(
                '水理計算値一覧（支援技術・検算用）',
                'Hydraulic Summary (Screen Reader & Verification)'
              )}
            </span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </summary>
          <div className="mt-2 font-mono-num space-y-1">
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
