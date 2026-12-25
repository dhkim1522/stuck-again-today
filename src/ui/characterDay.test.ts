import { expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import { addFlow } from '../engine/account/state.ts';
import { CHAPTER_TRADE_RULES, buy, newAccount, sell, sync } from '../engine/player.ts';

vi.stubGlobal('location', { hash: '' });
const { characterDay } = await import('./characterDay.ts');
const { world } = await import('./game.ts');

const STOCK = 'mirae-chips';
const BUY_PRICE = 100_000;

function accountToday() {
  const account = newAccount(world, '2026-01-12');
  return { account, at: { day: account.startDay, minute: 600 } };
}

it('실제 보유 주식의 오늘 손익이 0원과 5만 원 경계에서 다섯 가지 감정을 고른다', () => {
  const { account, at } = accountToday();
  const price = vi.spyOn(world, 'price').mockReturnValue(BUY_PRICE);
  try {
    expect(buy(account, world, at, STOCK, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const cases = [
      [-50_001, 'very-sad'], [-50_000, 'very-sad'], [-49_999, 'sad'], [-1, 'sad'],
      [0, 'calm'],
      [1, 'happy'], [49_999, 'happy'], [50_000, 'very-happy'], [50_001, 'very-happy'],
    ] as const;
    for (const [won, mood] of cases) {
      price.mockReturnValue(BUY_PRICE + won);
      expect(characterDay(account, world, at).mood, String(won)).toBe(mood);
    }
  } finally {
    price.mockRestore();
  }
});

it('생활비와 월급으로는 표정이 바뀌지 않고 매도 이익은 결산 후에도 당일 표정에 남는다', () => {
  const { account, at } = accountToday();
  sync(account, world, at);
  expect(account.ledger.some(entry => entry.kind === 'living')).toBe(true);
  expect(characterDay(account, world, at).mood).toBe('calm');
  addFlow(account, { ...at, kind: 'salary', amount: 1_000_000 });
  expect(characterDay(account, world, at)).toEqual({ mood: 'calm', line: '월급이 들어왔다. 오늘은 잔액을 보는 게 반가웠다.' });

  const price = vi.spyOn(world, 'price').mockReturnValue(BUY_PRICE);
  try {
    expect(buy(account, world, at, STOCK, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const nextMinute = { ...at, minute: at.minute + 1 };
    price.mockReturnValue(BUY_PRICE + 50_000);
    expect(sell(account, world, nextMinute, STOCK, 1, CHAPTER_TRADE_RULES).ok).toBe(true);
    expect(characterDay(account, world, nextMinute).mood).toBe('very-happy');
    const evening = { ...at, minute: TIME.afterClose + 1 };
    sync(account, world, evening);
    expect(characterDay(account, world, evening).mood).toBe('very-happy');
    const morning = { day: at.day + 1, minute: TIME.wakeMinute };
    sync(account, world, morning);
    expect(characterDay(account, world, morning).mood).toBe('calm');
  } finally {
    price.mockRestore();
  }
});

it('희망퇴직 위로금·상여가 들어온 날은 출근한 날의 문장 대신 그 일을 말하고, 결산 뒤에는 결산의 한 줄과 같다', () => {
  const { account, at } = accountToday();
  sync(account, world, at);
  addFlow(account, { ...at, kind: 'severance', amount: 20_000_000 });
  expect(characterDay(account, world, at).line).toBe('출입증을 반납했다. 여덟 달 치가 들어왔다.');
  const evening = { ...at, minute: TIME.afterClose + 1 };
  sync(account, world, evening);
  const record = account.days.at(-1)!;
  expect(record.lineRule).toBe('retire-offer-severance');
  expect(characterDay(account, world, evening).line).toBe(record.line);
  expect(characterDay(account, world, evening).line).not.toContain('출근하고');

  const next = { day: at.day + 1, minute: 600 };
  sync(account, world, next);
  addFlow(account, { ...next, kind: 'salary', amount: 2_500_000 });
  addFlow(account, { ...next, kind: 'bonus', amount: 10_000_000 });
  expect(characterDay(account, world, next).line).toBe('넉 달 치 상여가 왔다. 명세서를 두 번 봤다.');
});
