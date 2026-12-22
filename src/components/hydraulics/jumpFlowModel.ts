import type { FlowRegimeCode, JumpTypeCode } from '../../utils/civilPhysics';

export const PROFILE_VIEW_W = 420;
export const PROFILE_VIEW_H = 250;
export const PROFILE_BED_Y = 205;
export const PROFILE_TOP_PAD = 36;
export const PROFILE_X_LEFT = 24;
export const PROFILE_X_RIGHT = PROFILE_VIEW_W - 24;

export interface ProfileGeometry {
  maxProfileY: number;
  h1Y: number;
  h2Y: number;
  jumpStartX: number;
  jumpEndX: number;
  jumpLen: number;
  jumpIntensity: number; // 0..1 scaled from Fr1
  speed1: number; // visual px/s
  speed2: number; // visual px/s
  targetBubbleCount: number;
  rollerArcCount: number;
  rollerAngularSpeed: number; // rad/s
  canJump: boolean;
  regimeCode: FlowRegimeCode;
  jumpTypeCode: JumpTypeCode;
  h1LabelX: number;
  h2LabelX: number;
  h1LabelY: number;
  h2LabelY: number;
  e1Y: number;
  e2Y: number;
  eglBreakStartX: number;
  eglBreakEndX: number;
  toProfY: (val: number) => number;
}

export interface ProfileModelParams {
  depth1: number;
  velocity1: number;
  froude1: number;
  specificEnergy1: number;
  sequentDepth: number | null;
  velocity2: number | null;
  specificEnergy2: number | null;
  canJump: boolean;
  regimeCode: FlowRegimeCode;
  jumpTypeCode: JumpTypeCode;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

/**
 * Convert physical velocity (m/s) into comfortable, monotonic visual flow speed (px/s)
 * in the 420-px longitudinal profile viewBox.
 */
export function computeVisualSpeed(velocityMs: number): number {
  const v = Math.max(0.1, velocityMs);
  return clamp(Math.pow(v, 1.32) * 20, 14, 280);
}

/**
 * Normalized jump intensity in [0, 1] based on upstream Froude number Fr1.
 */
export function computeJumpIntensity(froude1: number): number {
  if (froude1 <= 1.02) return 0;
  return clamp((froude1 - 1.02) / 8.0, 0, 1);
}

/**
 * Compute target entrained air-bubble count based on Froude number and jump type.
 */
export function computeTargetBubbleCount(
  canJump: boolean,
  froude1: number,
  jumpTypeCode: JumpTypeCode
): number {
  if (!canJump) return 0;
  const intensity = computeJumpIntensity(froude1);
  switch (jumpTypeCode) {
    case 'undular':
      return Math.round(8 + intensity * 12);
    case 'weak':
      return Math.round(18 + intensity * 14);
    case 'oscillating':
      return Math.round(30 + intensity * 18);
    case 'steady':
      return Math.round(46 + intensity * 16);
    case 'strong':
      return 68;
    default:
      return 0;
  }
}

export function computeProfileGeometry(params: ProfileModelParams): ProfileGeometry {
  const maxProfileY = Math.max(
    params.specificEnergy1 * 1.15,
    (params.sequentDepth ?? params.depth1) * 1.4,
    1.5
  );
  const toProfY = (val: number) =>
    PROFILE_BED_Y - (val / maxProfileY) * (PROFILE_BED_Y - PROFILE_TOP_PAD);

  const h1Y = toProfY(params.depth1);
  const hasJump = params.canJump && params.sequentDepth !== null && params.specificEnergy2 !== null;
  const h2Y = hasJump && params.sequentDepth !== null ? toProfY(params.sequentDepth) : PROFILE_BED_Y;
  const jumpIntensity = hasJump ? computeJumpIntensity(params.froude1) : 0;

  const jumpStartX = hasJump ? 152 - jumpIntensity * 12 : PROFILE_X_RIGHT;
  const jumpLen = hasJump ? 58 + jumpIntensity * 44 : 0;
  const jumpEndX = jumpStartX + jumpLen;

  const speed1 = computeVisualSpeed(params.velocity1);
  const speed2 =
    hasJump && params.velocity2 !== null ? computeVisualSpeed(params.velocity2) : speed1;

  const targetBubbleCount = computeTargetBubbleCount(
    hasJump,
    params.froude1,
    params.jumpTypeCode
  );
  const rollerArcCount = !hasJump ? 0 : params.froude1 <= 2.5 ? 2 : 3;
  const rollerAngularSpeed = hasJump ? 2.2 + jumpIntensity * 7.2 : 0;

  const h1LabelX = hasJump ? (PROFILE_X_LEFT + jumpStartX) / 2 : PROFILE_VIEW_W / 2;
  const h2LabelX = hasJump ? (jumpEndX + PROFILE_X_RIGHT) / 2 : PROFILE_VIEW_W / 2;
  const h1LabelY =
    PROFILE_BED_Y - h1Y >= 24 ? PROFILE_BED_Y - 8 : Math.max(PROFILE_TOP_PAD + 14, h1Y - 6);
  const h2LabelY =
    PROFILE_BED_Y - h2Y >= 24 ? PROFILE_BED_Y - 8 : Math.max(PROFILE_TOP_PAD + 14, h2Y - 6);

  const e1Y = toProfY(params.specificEnergy1);
  const e2Y =
    hasJump && params.specificEnergy2 !== null ? toProfY(params.specificEnergy2) : e1Y;

  return {
    maxProfileY,
    h1Y,
    h2Y,
    jumpStartX,
    jumpEndX,
    jumpLen,
    jumpIntensity,
    speed1,
    speed2,
    targetBubbleCount,
    rollerArcCount,
    rollerAngularSpeed,
    canJump: hasJump,
    regimeCode: params.regimeCode,
    jumpTypeCode: params.jumpTypeCode,
    h1LabelX,
    h2LabelX,
    h1LabelY,
    h2LabelY,
    e1Y,
    e2Y,
    eglBreakStartX: jumpStartX + 6,
    eglBreakEndX: jumpEndX - 4,
    toProfY,
  };
}

/**
 * Water surface y-coordinate (in viewBox coordinates, smaller y = higher elevation)
 * at horizontal position x and elapsed animation time t (seconds).
 */
export function computeSurfaceY(x: number, timeSec: number, geom: ProfileGeometry): number {
  const minSurfaceY = 8;
  const maxSurfaceY = PROFILE_BED_Y - 3;

  if (!geom.canJump) {
    if (geom.regimeCode === 'critical') {
      // Unstable standing waves (mildly modulating wave envelope)
      const k = 0.088;
      const standing = Math.sin((x - PROFILE_X_LEFT) * k) * Math.cos(timeSec * 3.1);
      const traveling = Math.sin((x - PROFILE_X_LEFT) * 0.062 - timeSec * 4.2);
      const y = geom.h1Y + standing * 3.4 + traveling * 1.4;
      return clamp(y, minSurfaceY, maxSurfaceY);
    }

    // Subcritical: gentle smooth sine wave moving slowly left -> right
    const phaseSpeed = clamp(geom.speed1 * 0.055, 0.85, 2.4);
    const wave =
      Math.sin((x - PROFILE_X_LEFT) * 0.048 - timeSec * phaseSpeed) * 2.1 +
      Math.sin((x - PROFILE_X_LEFT) * 0.025 - timeSec * phaseSpeed * 0.65) * 0.7;
    return clamp(geom.h1Y + wave, minSurfaceY, maxSurfaceY);
  }

  // Hydraulic jump case
  if (x <= geom.jumpStartX) {
    // Supercritical upstream: flat, sharp, tiny fast surface ripples
    const micro = Math.sin((x - PROFILE_X_LEFT) * 0.14 - timeSec * 12.0) * 0.45;
    return clamp(geom.h1Y + micro, minSurfaceY, maxSurfaceY);
  }

  if (x < geom.jumpEndX) {
    const u = clamp((x - geom.jumpStartX) / Math.max(1, geom.jumpLen), 0, 1);
    const rise = Math.pow(u, 0.74);
    const base = geom.h1Y + (geom.h2Y - geom.h1Y) * rise;
    const envelope = Math.sin(Math.PI * u);
    const crestBulge = -envelope * (1.8 + geom.jumpIntensity * 4.8);

    if (geom.jumpTypeCode === 'undular') {
      // Smooth undulating jump waves
      const undular =
        Math.sin(u * Math.PI * 3.2 - timeSec * 5.0) * (2.6 + geom.jumpIntensity * 2.5) * envelope;
      return clamp(base + crestBulge * 0.5 + undular, minSurfaceY, maxSurfaceY);
    }

    const boil =
      (Math.sin(u * 13.5 - timeSec * (6.0 + geom.jumpIntensity * 5.5)) * 0.65 +
        Math.cos(u * 21.0 + timeSec * (4.2 + geom.jumpIntensity * 4.0)) * 0.35) *
      (1.6 + geom.jumpIntensity * 3.6) *
      envelope;
    return clamp(base + crestBulge + boil, minSurfaceY, maxSurfaceY);
  }

  // Downstream subcritical: residual decaying surface disturbance
  const dx = x - geom.jumpEndX;
  const decay = Math.exp(-dx / 72);
  const amp = (1.1 + geom.jumpIntensity * 3.0) * decay + 0.85;
  const phaseSpeed = clamp(geom.speed2 * 0.06, 1.2, 3.2);
  const ripple =
    Math.sin(dx * 0.095 - timeSec * phaseSpeed) * amp +
    Math.sin(dx * 0.16 - timeSec * (phaseSpeed * 1.4)) * amp * 0.32 * decay;
  return clamp(geom.h2Y + ripple, minSurfaceY, maxSurfaceY);
}

/**
 * Local horizontal flow speed (px/s) across the channel.
 * Drops sharply across the hydraulic jump transition.
 */
export function computeLocalSpeed(x: number, geom: ProfileGeometry): number {
  if (!geom.canJump) return geom.speed1;
  if (x <= geom.jumpStartX) return geom.speed1;
  if (x >= geom.jumpEndX) return geom.speed2;
  const s = smoothstep(geom.jumpStartX, geom.jumpEndX, x);
  return geom.speed1 + (geom.speed2 - geom.speed1) * s;
}

/**
 * Build the SVG path string for the static/fallback water body.
 */
export function buildStaticWaterPath(geom: ProfileGeometry): string {
  if (!geom.canJump) {
    return `M ${PROFILE_X_LEFT} ${PROFILE_BED_Y} L ${PROFILE_X_LEFT} ${geom.h1Y} L ${PROFILE_X_RIGHT} ${geom.h1Y} L ${PROFILE_X_RIGHT} ${PROFILE_BED_Y} Z`;
  }
  const c1x = geom.jumpStartX + geom.jumpLen * 0.38;
  const c2x = geom.jumpStartX + geom.jumpLen * 0.62;
  return [
    `M ${PROFILE_X_LEFT} ${PROFILE_BED_Y}`,
    `L ${PROFILE_X_LEFT} ${geom.h1Y}`,
    `L ${geom.jumpStartX} ${geom.h1Y}`,
    `C ${c1x} ${geom.h1Y}, ${c2x} ${geom.h2Y - 6}, ${geom.jumpEndX} ${geom.h2Y}`,
    `L ${PROFILE_X_RIGHT} ${geom.h2Y}`,
    `L ${PROFILE_X_RIGHT} ${PROFILE_BED_Y}`,
    'Z',
  ].join(' ');
}
