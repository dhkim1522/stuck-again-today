import { expect, it } from 'vitest';
import { holdingsDayChange } from './settlementHoldings.ts';

const gain = { qty: 2, close: 110, change: 0.1 };
const loss = { qty: 4, close: 180, change: -0.1 };

it('전일 금액 200원과 800원으로 가중해 당일 940원의 등락률을 구한다', () => {
  expect(holdingsDayChange([gain, loss])).toBeCloseTo(-0.06, 12);
});

it('한 종목의 등락률과 보합을 그대로 반영한다', () => {
  expect(holdingsDayChange([gain])).toBeCloseTo(gain.change, 12);
  expect(holdingsDayChange([{ ...gain, change: 0 }])).toBe(0);
});

const invalid = [
  { change: -1 }, { change: -1.1 }, { change: NaN }, { change: Infinity },
  { qty: 0 }, { qty: -1 }, { qty: NaN }, { qty: Infinity },
  { close: 0 }, { close: -10 }, { close: NaN }, { close: Infinity },
  { close: Number.MAX_VALUE },
].map(fields => ({ ...gain, ...fields }));

it.each(invalid)('계산할 수 없는 값은 해당 종목만 제외한다 ($qty, $close, $change)', row => {
  expect(holdingsDayChange([row, loss])).toBeCloseTo(loss.change, 12);
});

it('빈 목록과 전부 제외한 목록은 합계가 없다', () => {
  expect(holdingsDayChange([])).toBeUndefined();
  expect(holdingsDayChange(invalid)).toBeUndefined();
});
