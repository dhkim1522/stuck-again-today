import { tickSize } from '../engine/ticks.ts';
import { MINUTE_CHART_SLOTS, type ChartBar, type ChartInterval } from './stockChartData.ts';

export function candlePrices(bar: ChartBar, interval: ChartInterval) {
  if (interval !== 1) return { open: bar.open, close: bar.close, high: bar.high, low: bar.low, singlePrice: false };
  const open = bar.previousClose ?? bar.close;
  return {
    open,
    close: bar.close,
    high: Math.max(open, bar.close),
    low: Math.min(open, bar.close),
    singlePrice: bar.previousClose === undefined,
  };
}

export function chartPriceScale(candles: readonly { low: number; high: number }[], currentPrice: number, plotHeight: number) {
  const min = Math.min(...candles.map(bar => bar.low));
  const max = Math.max(...candles.map(bar => bar.high));
  const span = max - min;
  const quoteTick = tickSize(max);
  const padding = span === 0 ? quoteTick * 1.25 : Math.max(span * 0.1, quoteTick * 0.25);
  const low = Math.max(0, min - padding);
  const high = max + padding;
  const labelGap = (high - low) * 18 / plotHeight;
  const rawStep = Math.max((high - low) / 5, labelGap);
  const unit = 10 ** Math.floor(Math.log10(rawStep));
  const niceStep = ([1, 2, 2.5, 5, 10].find(value => value * unit >= rawStep) ?? 10) * unit;
  const step = Math.ceil(niceStep / quoteTick) * quoteTick;
  const ticks: number[] = [];
  for (let price = Math.max(step, Math.ceil(low / step) * step); price <= high; price += step) {
    if (price % tickSize(price) === 0 && Math.abs(price - currentPrice) >= labelGap) ticks.push(price);
  }
  // 정규 눈금이 한쪽에 없으면, 현재가 딱지와 간격을 둘 수 있는 가장 바깥쪽 호가를 표시한다.
  const firstTick = Math.max(1, Math.ceil(low / tickSize(low)) * tickSize(low));
  const lastTick = Math.floor(high / tickSize(high)) * tickSize(high);
  if (firstTick <= currentPrice - labelGap && !ticks.some(price => price < currentPrice)) ticks.unshift(firstTick);
  if (lastTick >= currentPrice + labelGap && !ticks.some(price => price > currentPrice)) ticks.push(lastTick);
  return { low, high, ticks };
}

export function chartColumns(left: number, right: number, count: number, interval: ChartInterval) {
  const spacing = (right - left) / (interval === 'm' ? 12 : MINUTE_CHART_SLOTS);
  const first = right - count * spacing;
  return {
    spacing,
    center: (index: number) => first + (index + 0.5) * spacing,
    indexAt: (x: number) => x < first || x > right ? -1 : Math.min(count - 1, Math.floor((x - first) / spacing)),
  };
}
