import { describe, expect, it, vi } from 'vitest';
import { Calendar } from './calendar.ts';
import { chooseChapterLife, confirmChapter, createChapterProgress, isChapterProgress, previewChapter,
  startArrivedChapter, updatePlayingAccount, type ChapterProgress } from './chapterProgress.ts';
import { createEventSource } from './events.ts';
import { newAccount, sell, sync } from './player.ts';
import { World } from './world.ts';

function setup(entryDate = '2026-01-12', seed = 'test', cash = 5_000_000) {
  const world = new World({ calendar: new Calendar(entryDate, []), seed, events: createEventSource() });
  const account = newAccount(world, entryDate);
  account.cash = account.base = cash;
  return { world, dataVersion: 'fixture', market: { startDate: entryDate, entryDate, seed, dataVersion: 'fixture' },
    account, age: 28, target: 5_800_000 };
}

const incoming = (cash: number) => ({ ...setup('2029-01-12', 'new', cash), age: 31 });

function previewFixture() {
  const m = setup();
  const at = { day: 0, minute: 600 };
  sync(m.account, m.world, at);
  m.account.cash = 5_000_000;
  m.account.credit = { debt: 300_000, interest: 0, paidThrough: m.account.livingPaidThrough };
  m.account.holdings['hanbit-semi'] = { qty: 10, avg: 100_000 };
  const price = vi.spyOn(m.world, 'price').mockReturnValue(120_000);
  const p = createChapterProgress('run', m, m.account);
  const result = previewChapter(p, m, at, sell);
  if (!result.ok) throw new Error(result.reason);
  return { m, at, p, preview: result.preview, price };
}

function choiceFixture(): ChapterProgress {
  const { p, m, at, preview } = previewFixture();
  const result = confirmChapter(p, m, at, sell, preview);
  if (!result.ok) throw new Error(result.reason);
  return result.next;
}

describe('장 전환', () => {
  it('같은 견적에서 매도·상환과 선택 대기로 넘어가며 다시 확정할 수 없다', () => {
    const { p, m, at, preview } = previewFixture();
    const original = structuredClone(p);
    const result = confirmChapter(p, m, at, sell, preview);
    expect(p).toEqual(original);
    expect(result).toMatchObject({ ok: true, next: { revision: 1, phase: 'choice', account: { cash: 5_900_000, holdings: {} },
      settlement: { date: m.market.entryDate, quote: { repaid: 300_000, cashAfter: 5_900_000 } } } });
    if (!result.ok) throw new Error(result.reason);
    expect(confirmChapter(result.next, m, at, sell, preview)).toMatchObject({ reason: 'wrongPhase' });
  });

  it('금액 변동, 목표 미달, 다른 시장·커서·시각에서 원본을 지킨다', () => {
    const { p, m, at, preview, price } = previewFixture();
    const original = structuredClone(p);
    price.mockReturnValue(115_000);
    const changed = confirmChapter(p, m, at, sell, preview);
    expect(changed).toMatchObject({ reason: 'quoteChanged', preview: { quote: { cashAfter: 5_850_000 } } });
    price.mockReturnValue(105_000);
    expect(confirmChapter(p, m, at, sell, preview)).toMatchObject({ reason: 'belowTarget' });
    expect(confirmChapter(p, { ...m, dataVersion: 'old' }, at, sell, preview)).toMatchObject({ reason: 'wrongMarket' });
    for (const delta of [{ revision: 1 }, { runId: 'other' }, { chapter: 2 }]) {
      expect(confirmChapter({ ...p, ...delta }, m, at, sell, preview)).toMatchObject({ reason: 'stalePreview' });
    }
    expect(confirmChapter(p, m, { ...at, minute: at.minute - 1 }, sell, preview)).toMatchObject({ reason: 'stalePreview' });
    expect(p).toEqual(original);
  });

  it.each([0, 1_500_000])('비용 %i원을 한 번 반영하고 새 시장에서 도착 소개를 이어간다', (cost) => {
    const p = choiceFixture();
    const original = structuredClone(p);
    const choice = { id: 'room', cost };
    const result = chooseChapterLife(p, choice, incoming);
    expect(p).toEqual(original);
    if (!result.ok) throw new Error(result.reason);
    const cash = 5_900_000 - cost;
    expect(result.next).toMatchObject({ phase: 'arrival', revision: 2, chapter: 2, age: 31, startCash: cash,
      account: { cash, base: cash, flow: 0, days: [], ledger: [] }, market: { seed: 'new', entryDate: '2029-01-12' },
      history: [{ chapter: 1, choice, quote: { cashAfter: 5_900_000 } }] });
    expect(chooseChapterLife(result.next, choice, incoming)).toMatchObject({ reason: 'wrongPhase' });
    const started = startArrivedChapter(result.next);
    expect(started).toMatchObject({ ok: true, next: { phase: 'playing', revision: 3, history: result.next.history, startCash: cash } });
    if (!started.ok) throw new Error(started.reason);
    expect(startArrivedChapter(started.next)).toMatchObject({ reason: 'wrongPhase' });
    const market = incoming(cash);
    const account = structuredClone(started.next.account);
    sync(account, market.world, { day: 0, minute: 420 });
    expect(updatePlayingAccount(started.next, account)).toMatchObject({ ok: true, next: { revision: 4,
      account: { cash: cash - 25_000, ledger: [expect.objectContaining({ kind: 'living' })] } } });
  });

  it('마지막 종가 매도만의 손익과 장 전체 누적 손익을 각각 보존한다', () => {
    const { p, m, at, preview } = previewFixture();
    p.account.realized = -50_000;
    const settled = confirmChapter(p, m, at, sell, preview);
    if (!settled.ok) throw new Error(settled.reason);
    const chosen = chooseChapterLife(settled.next, { id: 'stay', cost: 0 }, incoming);
    if (!chosen.ok) throw new Error(chosen.reason);
    expect(chosen.next.history[0]).toMatchObject({ realized: 150_000, quote: { realized: 200_000 } });
  });

  it('비용·시장·시작 계좌·날짜·나이 오류는 정산 계좌에 반영하지 않는다', () => {
    const p = choiceFixture();
    const original = structuredClone(p);
    const build = vi.fn(incoming);
    for (const cost of [-1, 0.2, NaN, 6_000_000]) {
      expect(chooseChapterLife(p, { id: 'move', cost }, build).ok).toBe(false);
    }
    expect(build).not.toHaveBeenCalled();
    const broken = [
      () => { throw new Error('missing market'); },
      (cash: number) => ({ ...incoming(cash), age: p.age }),
      (cash: number) => ({ ...incoming(cash), target: NaN }),
      (cash: number) => incoming(cash + 1),
      (cash: number) => ({ ...incoming(cash), account: { ...incoming(cash).account, base: 0 } }),
      (cash: number) => ({ ...incoming(cash), account: { ...incoming(cash).account, livingPaidThrough: 0 } }),
      (cash: number) => ({ ...incoming(cash), account: { ...incoming(cash).account, at: { day: 0, minute: 1559 } } }),
      (cash: number) => {
        const next = incoming(cash);
        next.account.livingPaidThrough++;
        return next;
      },
      (cash: number) => ({ ...incoming(cash), dataVersion: 'changed' }),
      (cash: number) => ({ ...incoming(cash), market: { ...incoming(cash).market, entryDate: '2029-02-31' } }),
    ];
    for (const make of broken) {
      expect(chooseChapterLife(p, { id: 'move', cost: 1 }, make)).toMatchObject({ reason: 'invalidNextChapter' });
    }
    expect(p).toEqual(original);
  });

  it('손상된 계좌, 미정산 보유 및 완료 이력을 거부한다', () => {
    const p = choiceFixture();
    expect(isChapterProgress(p)).toBe(true);
    for (const delta of [{ at: { day: Number.MAX_SAFE_INTEGER, minute: 420 } }, { days: [null] }, { credit: {} },
      { cash: -1 }, { holdings: { 'hanbit-semi': { qty: 1, avg: 100 } } }]) {
      expect(isChapterProgress({ ...p, account: { ...p.account, ...delta } })).toBe(false);
    }
    expect(isChapterProgress({ ...p, revision: 0 })).toBe(false);
    const result = chooseChapterLife(p, { id: 'move', cost: 1 }, incoming);
    if (!result.ok) throw new Error(result.reason);
    expect(isChapterProgress({ ...result.next, history: [] })).toBe(false);
    expect(isChapterProgress({ ...result.next, startCash: 0 })).toBe(false);
  });
});
