import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_WARDROBE } from '../data/characterAppearance.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { TIME } from '../data/time.ts';
import { Calendar } from './calendar.ts';
import { chapterDeadline } from './chapterLife.ts';
import { chooseChapterLife, advanceChapter, chapterStatus, createChapterProgress, isChapterProgress,
  restoreChapterProgress, startArrivedChapter, updatePlayingAccount, type ChapterProgress } from './chapterProgress.ts';
import { createEventSource } from './events.ts';
import { newAccount, sync } from './player.ts';
import { THREE_DAYS_OUTFIT_CARD } from './threeDays.ts';
import { purchaseWardrobeItem } from './wardrobePurchase.ts';
import { World } from './world.ts';

function setup(entryDate = '2026-01-12', seed = 'test', cash = 5_000_000) {
  const world = new World({ calendar: new Calendar(entryDate, []), seed, events: createEventSource() });
  const account = newAccount(world, entryDate);
  account.cash = account.base = cash;
  return { world, dataVersion: 'fixture', market: { startDate: entryDate, entryDate, seed, dataVersion: 'fixture' },
    account, age: 28, target: 5_800_000 };
}

const incoming = (cash: number) => ({ ...setup('2029-01-12', 'new', cash), age: 31 });

function playingFixture() {
  const m = setup();
  const at = { day: 0, minute: 600 };
  sync(m.account, m.world, at);
  m.account.cash = 5_000_000;
  m.account.credit = { debt: 300_000, interest: 0, paidThrough: m.account.livingPaidThrough };
  m.account.holdings['hanbit-semi'] = { qty: 10, avg: 100_000 };
  const price = vi.spyOn(m.world, 'price').mockReturnValue(120_000);
  const p = createChapterProgress('run', m, m.account);
  return { m, at, p, price };
}

function choiceFixture(): ChapterProgress {
  const { p, m, at } = playingFixture();
  const result = advanceChapter(p, m, at);
  if (!result.ok) throw new Error(result.reason);
  return result.next;
}

describe('직업 지원 저장 읽기', () => {
  it.each(['declined', 'expired', 'withdrawn', 'unknown'])('지원 상태 %s를 저장에서 읽는다(withdrawn은 새 판에서 다른 제안을 수락해 거둔 지원)', status => {
    const { p } = playingFixture();
    const time = { day: 1, minute: TIME.wakeMinute };
    const application = { id: 'application:28:0:hanbit', employer: { id: 'hanbit', name: '한빛 유통' }, minSalary: 3_000_000,
      maxSalary: 3_200_000, age: 28, experience: 0, source: 'direct', status, appliedAt: { day: 0, minute: 600 },
      appliedDate: '2026-01-12', readyAt: time, deadline: time, deadlineDate: '2026-01-13', decidedDate: '2026-01-12' };
    const account = { ...p.account, employment: { version: 1, completedTradingDays: 0, history: [], applications: [application] } };
    expect(isChapterProgress({ ...p, account })).toBe(status !== 'unknown');
  });
});

describe('옷차림 저장 읽기', () => {
  it.each([
    ['puffer', 'headset', 'jeans'],
    ['suit', 'none', 'slacks'],
    ['cardigan', 'scarf', 'jeans'],
  ])('이전 저장의 %s 차림을 복원한다', (outfit, accessory, bottom) => {
    const { p } = playingFixture();
    expect(restoreChapterProgress({ ...p, wardrobe: { outfit, accessory } })?.wardrobe)
      .toEqual({ hair: 'black', outfit, bottom, accessory });
  });

  it('새 옷을 네 부위로 저장한 차림을 복원한다', () => {
    const { p } = playingFixture();
    const wardrobe = { hair: 'brown', outfit: 'hoodie', bottom: 'light-jeans', accessory: 'beanie' };
    expect(restoreChapterProgress({ ...p, wardrobe })?.wardrobe).toEqual(wardrobe);
  });

  it('보유 기록과 일치하는 상점 옷만 착용 상태와 지출로 복원한다', () => {
    const { p, m, at } = playingFixture();
    const item = 'sage-sweatshirt';
    const wardrobe = { ...DEFAULT_WARDROBE, outfit: item };
    const progress = { ...p, age: 35, ownedWardrobe: [item], wardrobe };
    expect(purchaseWardrobeItem(p.account, m.world, at, progress.age, [], item)).toMatchObject({ ok: true });
    expect(restoreChapterProgress(progress)).toEqual(progress);
    expect(restoreChapterProgress({ ...progress, wardrobe: { ...wardrobe, bottom: item } })).toBeUndefined();
    expect(restoreChapterProgress({ ...progress, ownedWardrobe: undefined })).toBeUndefined();
    expect(restoreChapterProgress({ ...progress, ownedWardrobe: [item, item] })).toBeUndefined();
    expect(restoreChapterProgress({ ...progress, ownedWardrobe: ['missing'] })).toBeUndefined();
    expect(restoreChapterProgress({ ...progress, age: 29 })).toBeUndefined();
    const [entry] = p.account.ledger.filter(entry => entry.kind === 'wardrobePurchase');
    entry!.amount = -1;
    expect(restoreChapterProgress(progress)).toBeUndefined();
  });

  it('사흘의 옷 길에서 판 옷과 되산 옷을 장부의 순서로 옷장과 맞춘다', () => {
    const { p, m } = playingFixture();
    const item = 'sage-sweatshirt';
    const card = THREE_DAYS_OUTFIT_CARD;
    const sell = { day: 0, minute: 19 * 60, kind: 'card' as const, card, wardrobeItem: item, note: '세이지 맨투맨 판매', amount: 12_000 };
    const rebuy = { ...sell, day: 3, minute: 21 * 60, note: '세이지 맨투맨 되사기', amount: -12_000 };
    const base = { ...p, age: 35, account: { ...p.account, at: { day: 3, minute: 22 * 60 },
      outfitSale: { item, value: 12_000, day: 0 } } } as ChapterProgress;
    const progress = (ledger: unknown[], owned: string[], extra: object = {}) =>
      ({ ...base, ownedWardrobe: owned, account: { ...base.account, ledger: [...base.account.ledger, ...ledger], ...extra } });
    // 장을 시작할 때 갖고 있던 옷을 팔면 옷장에서 빠지고, 되사면 돌아온다
    expect(isChapterProgress(progress([sell], []))).toBe(true);
    expect(isChapterProgress(progress([sell, rebuy], [item]))).toBe(true);
    expect(isChapterProgress(progress([sell], [item]))).toBe(false);
    expect(isChapterProgress(progress([sell, rebuy], []))).toBe(false);
    // 판 뒤 상점에서 다시 산 옷은 되살 수 없다
    const [purchase] = (() => {
      const copy = structuredClone(p.account);
      purchaseWardrobeItem(copy, m.world, { day: 1, minute: 20 * 60 }, 35, [], item);
      return copy.ledger.filter(entry => entry.kind === 'wardrobePurchase');
    })();
    expect(isChapterProgress(progress([sell, purchase], [item]))).toBe(true);
    expect(isChapterProgress(progress([sell, purchase, rebuy], [item]))).toBe(false);
    // 같은 옷을 두 번 팔거나, 판 적 없이 되사거나, 올린 옷이 아닌 옷을 팔 수 없다
    expect(isChapterProgress(progress([sell, rebuy, { ...sell, day: 3 }], []))).toBe(false);
    expect(isChapterProgress(progress([rebuy], [item]))).toBe(false);
    expect(isChapterProgress(progress([sell], [], { outfitSale: undefined }))).toBe(false);
    // 판 값은 산 값의 절반(천 원 단위)이고 장부 문구가 맞아야 한다
    expect(isChapterProgress(progress([{ ...sell, amount: 12_500 }], []))).toBe(false);
    expect(isChapterProgress(progress([{ ...sell, note: '세이지 맨투맨' }], []))).toBe(false);
    expect(isChapterProgress(progress([sell], [], { outfitSale: { item, value: 13_000, day: 0 } }))).toBe(false);
    expect(isChapterProgress(progress([sell], [], { outfitSale: { item: 'beige-cap', value: 9_000, day: 0 } }))).toBe(false);
    expect(isChapterProgress(progress([{ ...sell, wardrobeItem: undefined }], []))).toBe(false);
  });

  it.each([
    { outfit: 'hoodie', accessory: 'scarf' },
    { outfit: 'puffer', accessory: 'beanie' },
    { hair: 'brown', outfit: 'puffer', accessory: 'scarf' },
    { outfit: 'suit', bottom: 'light-jeans', accessory: 'headset' },
  ])('일부 부위만 저장된 새 형식 차림을 복원하지 않는다 (%j)', wardrobe => {
    const { p } = playingFixture();
    expect(restoreChapterProgress({ ...p, wardrobe })).toBeUndefined();
  });
});

describe('장 전환', () => {
  it('2.0은 1주년 직전 거래일에 금액 조건 없이 연간 결산한다', () => {
    const entryDate = '2026-01-12';
    const world = new World({ calendar: new Calendar(entryDate, HOLIDAYS), seed: 'live', events: createEventSource() });
    const account = newAccount(world, entryDate);
    const market = { world, dataVersion: 'fixture' };
    const p = { ...createChapterProgress('test', { age: 29, target: 30_000_000,
      market: { startDate: entryDate, entryDate, seed: world.seed, dataVersion: market.dataVersion } }, account), facts: [] };
    const deadline = chapterDeadline(world.calendar, account.startDay);
    expect(deadline).toEqual({ day: 244, minute: TIME.afterClose });
    expect(world.calendar.dateOf(deadline.day)).toBe('2027-01-11');
    expect(chapterStatus(p, market, { day: account.startDay + 9, minute: TIME.afterClose }))
      .toMatchObject({ reason: 'beforeDeadline' });
    expect(advanceChapter(p, market, { ...deadline, minute: TIME.afterClose - 1 }))
      .toMatchObject({ reason: 'beforeDeadline' });
    p.account.lifeEventDays = deadline.day - account.startDay + 1;
    p.account.lifeEventAge = p.age;
    let previous = account.startDay - 1;
    let dailyRecords = 0;
    let salary = 0;
    let rent = 0;
    // 장부와 일일 결산은 오래된 기록을 덜어 내므로 분기마다 새 기록을 확인한다.
    for (const day of [59, 119, 179, deadline.day]) {
      sync(p.account, world, { day, minute: TIME.afterClose });
      dailyRecords += p.account.days.filter(d => d.day > previous).length;
      salary += p.account.ledger.filter(e => e.day > previous && e.kind === 'salary').length;
      rent += p.account.ledger.filter(e => e.day > previous && e.kind === 'rent').length;
      previous = day;
    }
    expect(dailyRecords).toBe(245);
    expect(salary).toBe(12);
    expect(rent).toBe(12);
    expect(p.account.cards.some(c => c.day > 100)).toBe(true);
    const result = advanceChapter(p, market, deadline);
    expect(result).toMatchObject({ ok: true, next: { phase: 'choice',
      settlement: { annual: true, reason: 'deadline', date: '2027-01-11' } } });
    if (!result.ok) throw new Error(result.reason);
    expect(result.next.account.cash).toBeLessThan(p.target);
  });

  it.each([
    ['2024-02-29', [], '2025-02-27'],
    ['2025-01-16', [{ date: '2026-01-15', name: '휴장' }], '2026-01-14'],
    ['2024-01-05', [], '2025-01-03'],
  ] as const)('진입일 %s의 1주년 직전 실제 거래일까지 진행한다', (entryDate, holidays, lastDate) => {
    const calendar = new Calendar(entryDate, [...holidays]);
    const deadline = chapterDeadline(calendar, 0);
    expect(calendar.dateOf(deadline.day)).toBe(lastDate);
    expect(deadline.minute).toBe(TIME.afterClose);
  });
  it('누른 시점에 매도·상환과 선택 대기로 넘어가며 다시 확정할 수 없다', () => {
    const { p, m, at } = playingFixture();
    const original = structuredClone(p);
    const result = advanceChapter(p, m, at);
    expect(p).toEqual(original);
    expect(result).toMatchObject({ ok: true, next: { revision: 1, phase: 'choice', account: { cash: 5_900_000, holdings: {} },
      settlement: { date: m.market.entryDate, quote: { repaid: 300_000, cashAfter: 5_900_000 } } } });
    if (!result.ok) throw new Error(result.reason);
    expect(advanceChapter(result.next, m, at)).toMatchObject({ reason: 'wrongPhase' });
  });

  it('변동된 가격으로 확정하고 목표 미달이나 잘못된 시장·시각은 거절한다', () => {
    const { p, m, at, price } = playingFixture();
    const original = structuredClone(p);
    price.mockReturnValue(115_000);
    const changed = advanceChapter(p, m, at);
    expect(changed).toMatchObject({ ok: true, next: { account: { cash: 5_850_000 } } });
    price.mockReturnValue(105_000);
    expect(advanceChapter(p, m, at)).toMatchObject({ reason: 'belowTarget' });
    expect(advanceChapter(p, { ...m, dataVersion: 'old' }, at)).toMatchObject({ reason: 'wrongMarket' });
    expect(advanceChapter(p, m, { ...at, minute: at.minute - 1 })).toMatchObject({ reason: 'staleTime' });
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

  it('마지막 전량 매도만의 손익과 장 전체 누적 손익을 각각 보존한다', () => {
    const { p, m, at } = playingFixture();
    p.account.realized = -50_000;
    const settled = advanceChapter(p, m, at);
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
