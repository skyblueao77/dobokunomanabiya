function roundToFactor(value: number, factor: number): number {
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/**
 * 小数点第2位で丸める（浮動小数点誤差・-0対策）
 */
export function round2(value: number): number {
  return roundToFactor(value, 100);
}

/**
 * 小数点第3位で丸める（浮動小数点誤差・-0対策）
 */
export function round3(value: number): number {
  return roundToFactor(value, 1000);
}

/**
 * 小数点第4位で丸める（浮動小数点誤差・-0対策）
 */
export function round4(value: number): number {
  return roundToFactor(value, 10000);
}

/**
 * 角度（度）をラジアンに変換
 */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * ラジアンを角度（度）に変換
 */
export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}
