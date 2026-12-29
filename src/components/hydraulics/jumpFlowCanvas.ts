import {
  PROFILE_BED_Y,
  PROFILE_VIEW_H,
  PROFILE_VIEW_W,
  PROFILE_X_LEFT,
  PROFILE_X_RIGHT,
  clamp,
  computeLocalSpeed,
  computeSurfaceY,
  type ProfileGeometry,
} from './jumpFlowModel';

export interface StreamParticle {
  x: number;
  relY: number;
  lenBias: number;
  alphaBias: number;
  wobblePhase: number;
}

export interface BubbleParticle {
  x: number;
  relY: number;
  r: number;
  riseSpeed: number;
  life: number;
  maxLife: number;
  swirlPhase: number;
  driftBias: number;
}

export interface ThemePalette {
  blue: string;
  blueFill: string;
  teal: string;
  isDark: boolean;
}

const STREAM_PARTICLE_COUNT = 46;
const MAX_BUBBLE_POOL = 72;
const SAMPLE_STEP_X = 4;

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export function distributeStreamsUniformly(streams: StreamParticle[], rng: () => number): void {
  const span = PROFILE_X_RIGHT - PROFILE_X_LEFT;
  const count = streams.length;
  for (let i = 0; i < count; i++) {
    const bucket = (i + 0.15 + rng() * 0.7) / count;
    streams[i].x = PROFILE_X_LEFT + bucket * span;
    const lane = (i % 6) / 5;
    streams[i].relY = clamp(0.12 + lane * 0.74 + (rng() - 0.5) * 0.08, 0.1, 0.9);
  }
}

export function initStreamParticles(): StreamParticle[] {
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

export function spawnBubble(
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

export function initBubbles(geom: ProfileGeometry): BubbleParticle[] {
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

export function readThemePalette(el: HTMLElement | null): ThemePalette {
  const fallbackLight: ThemePalette = {
    blue: '#1e4b75',
    blueFill: 'rgb(30 75 117 / 0.12)',
    teal: '#175c5b',
    isDark: false,
  };
  if (typeof window === 'undefined' || !el) return fallbackLight;
  const styles = window.getComputedStyle(el);
  const meta = document.head.querySelector('meta[name="color-scheme"]');
  const content = meta?.getAttribute('content') ?? '';
  const isDark =
    content === 'dark' ||
    (content === 'light dark' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const pickColor = (baseVar: string, fallback: string): string => {
    const suffix = isDark ? '-dark' : '-light';
    const concrete = styles.getPropertyValue(`${baseVar}${suffix}`).trim();
    if (concrete && !concrete.includes('light-dark(')) return concrete;
    const raw = styles.getPropertyValue(baseVar).trim();
    if (raw && !raw.includes('light-dark(')) return raw;
    return fallback;
  };

  return {
    blue: pickColor('--diagram-blue', isDark ? '#85add1' : '#1e4b75'),
    blueFill: pickColor(
      '--diagram-blue-fill',
      isDark ? 'rgb(133 173 209 / 0.18)' : 'rgb(30 75 117 / 0.12)'
    ),
    teal: pickColor('--diagram-teal', isDark ? '#6fb8b0' : '#175c5b'),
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

export function drawJumpFlowFrame(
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

    const alpha = clamp((0.4 + speedRatio * 0.28) * p.alphaBias, 0.4, 0.7);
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
