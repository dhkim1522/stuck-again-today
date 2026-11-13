// 호가 단위와 상·하한가 (한국 증시 규칙을 단순화)

/** 가격대별 호가 단위 (원) */
export function tickSize(price: number): number {
  if (price < 2_000) return 1;
  if (price < 5_000) return 5;
  if (price < 20_000) return 10;
  if (price < 50_000) return 50;
  if (price < 200_000) return 100;
  if (price < 500_000) return 500;
  return 1_000;
}

/** 가장 가까운 호가로 맞춘다 */
export function roundToTick(price: number): number {
  const t = tickSize(price);
  return Math.max(t, Math.round(price / t) * t);
}

/** 기준가에서 상한가·하한가. 상한가는 내림, 하한가는 올림으로 호가에 맞춘다 */
export function priceLimits(base: number, limit: number): { upper: number; lower: number } {
  const rawUp = base * (1 + limit);
  const rawDown = base * (1 - limit);
  const up = Math.floor(rawUp / tickSize(rawUp)) * tickSize(rawUp);
  const down = Math.ceil(rawDown / tickSize(rawDown)) * tickSize(rawDown);
  return { upper: up, lower: Math.max(1, down) };
}
