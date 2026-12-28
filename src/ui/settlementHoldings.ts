import type { DayRecord } from '../engine/player.ts';

type Holding = Pick<DayRecord['holdings'][number], 'qty' | 'close' | 'change'>;

/** 결산 시점의 수량을 고정하고 각 등락률에서 역산한 기준 금액으로 가중한다. */
export function holdingsDayChange(holdings: readonly Holding[]): number | undefined {
  let current = 0;
  let previous = 0;
  for (const { qty, close, change } of holdings) {
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(close) || close <= 0 ||
        !Number.isFinite(change) || change <= -1) continue;
    const value = qty * close;
    const base = value / (1 + change);
    if (!Number.isFinite(value) || !Number.isFinite(base) || base <= 0) continue;
    current += value;
    previous += base;
  }
  if (!previous || !Number.isFinite(previous)) return undefined;
  const rate = current / previous - 1;
  return Number.isFinite(rate) ? rate : undefined;
}
