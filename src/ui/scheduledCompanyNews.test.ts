import { describe, expect, it, vi } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, previousAiLifeMarkets, previousBalancedLifeMarkets, previousLifeMarkets } from '../data/lifeMarkets.ts';
import { SHAREHOLDER_STOCK, shareholderDates } from '../data/shareholderStory.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { buy, CHAPTER_TRADE_RULES, dailyRecord, loadAccount, newAccount, sell, sync } from '../engine/player.ts';
import { gameCalendarDate } from './format.ts';
import { publishedDayNews } from './marketNews.ts';
import {
  announcementSource, intradayAnnouncementResult, intradayCompanyNewsBody, minutesToAnnouncement, missedAnnouncements, nextPublicAnnouncement, publicationLabel, publicationTime,
  scheduledAnnouncements, scheduledNotice, scheduledResult,
} from './scheduledCompanyNews.ts';

const { world, entryDay } = openChapterMarket(lifeMarkets[0]!, HOLIDAYS);
const stock = 'mirae-chips';
const rumorAt = { day: entryDay, minute: 502 };
const close = { day: entryDay + 2, minute: 1200 };
const publish = { day: close.day, minute: 1466 };
const openAt = { day: entryDay + 3, minute: 540 };
const morning = { day: openAt.day, minute: 420 };
const beforePublish = { ...publish, minute: 1465 };
const rumor = { day: rumorAt.day, item: world.day(rumorAt.day).news.find(item => item.id === '2026-01-12-c3:rumor')! };
const result = { day: publish.day, item: world.day(publish.day).news.find(item => item.id === '2026-01-12-c3:signed')! };
const seen = [rumor.item.id];
const firstAccount = () => newAccount(world, lifeMarkets[0]!.entryDate);

describe('공개된 기업 발표 일정과 개장 결과', () => {
  it('소문이 열린 뒤만 일정을 보여 주고 자정 이후 실제 공개 시각에 공시로 바꾼다', () => {
    expect(scheduledAnnouncements(world, seen, { ...rumorAt, minute: rumorAt.minute - 1 })).toEqual([]);
    expect(scheduledAnnouncements(world, [], rumorAt)).toEqual([]);
    const [waiting] = scheduledAnnouncements(world, seen, close);
    expect(waiting?.result).toBeUndefined();
    expect(publicationLabel(waiting!.schedule.scheduled)).toBe('1월 15일(목) 00:30');
    expect(scheduledNotice(world, rumor, rumorAt)).toEqual(waiting!.schedule);
    expect(scheduledNotice(world, rumor, beforePublish)).toEqual(waiting!.schedule);
    expect(scheduledAnnouncements(world, seen, beforePublish)).toEqual([waiting]);
    expect(scheduledResult(world, firstAccount(), result, beforePublish)).toBeUndefined();
    expect(scheduledAnnouncements(world, seen, publish)).toEqual([{ schedule: waiting!.schedule, result }]);
    expect(scheduledAnnouncements(world, [], morning)).toEqual([{ schedule: waiting!.schedule, result }]);
    expect(scheduledAnnouncements(world, seen, { day: openAt.day + 1, minute: 420 })).toEqual([]);
    expect(scheduledNotice(world, rumor, publish)).toBeUndefined();
    expect(publicationLabel(publicationTime(result))).toBe('1월 15일(목) 00:26');
    expect(scheduledNotice(world, { ...rumor, item: { ...rumor.item, id: '다른 소문' } }, rumorAt)).toBeUndefined();
  });

  it('자정 이후 당일 일정만 보여 주고 예정보다 이른 실제 공시에 표식을 내린다', () => {
    expect(nextPublicAnnouncement(world, close)?.stock).not.toBe(stock);
    expect(nextPublicAnnouncement(world, beforePublish)).toMatchObject({
      stock, scheduled: { date: '2026-01-15', minute: 30 },
    });
    expect(nextPublicAnnouncement(world, publish)?.stock).not.toBe(stock);
    expect(nextPublicAnnouncement(world, morning)?.stock).not.toBe(stock);
  });

  it('개장 전에는 시세를 읽지 않고, 관망한 계좌에는 개장 때 0주와 소문 당시 가격을 읽는다', () => {
    const account = firstAccount();
    const opening = { date: '2026-01-15', minute: 540 };
    for (const time of [publish, morning, { ...openAt, minute: 539 }]) {
      expect(scheduledResult(world, account, result, time)).toEqual({ open: opening });
    }
    expect(scheduledResult(world, account, result, openAt)).toEqual({
      open: opening,
      market: { price: 41_450, base: 40_200, holding: { qty: 0, avg: 0 }, noticePrice: 40_300 },
    });
  });

  it('5주 매수 내역을 다시 불러와도 개장가 기준 +5,750원이고 개장 이후 주문은 제외한다', () => {
    const account = firstAccount();
    expect(buy(account, world, rumorAt, stock, 5, 'cash', CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price: 40_300 });
    const reread = { ...openAt, minute: 575 };
    expect(sell(account, world, openAt, stock, 5, CHAPTER_TRADE_RULES).ok).toBe(true);
    expect(buy(account, world, reread, stock, 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const restored = loadAccount(JSON.stringify(account));
    const market = scheduledResult(world, restored, result, reread)?.market;
    expect(market?.holding).toEqual({ qty: 5, avg: 40_300 });
    expect((market!.price - market!.holding!.avg) * market!.holding!.qty).toBe(5750);
    expect(restored.holdings[stock]?.qty).toBe(2);
  });

  it('발표 전에 모두 매도하면 개장 보유는 0주이고 이전 시세 저장은 해당 시장에서 조회한다', () => {
    const old = openChapterMarket(previousLifeMarkets[0]!, HOLIDAYS).world;
    const account = newAccount(old, previousLifeMarkets[0]!.entryDate);
    expect(buy(account, old, rumorAt, stock, 5, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    expect(sell(account, old, close, stock, 5, CHAPTER_TRADE_RULES).ok).toBe(false);
    expect(sell(account, old, { ...close, minute: close.minute - 1 }, stock, 5, CHAPTER_TRADE_RULES).ok).toBe(true);
    sync(account, old, openAt);
    expect(scheduledResult(old, account, result, openAt)?.market).toEqual({
      price: 41_950, base: 41_250, holding: { qty: 0, avg: 41_000 }, noticePrice: 41_000,
    });
  });
});

function articleOn(market: typeof world, date: string, test: (item: ReturnType<typeof publishedDayNews>[number]) => boolean) {
  const day = market.calendar.indexOf(date);
  const item = publishedDayNews(market, day).find(test);
  if (!item) throw new Error(`Missing article on ${date}`);
  return { day, item };
}

const delivery = 'baedal-iyo';
const deliveryNoticeId = '2026-01-14-c0:rumor';
const deliveryResultId = '2026-01-14-c0:miss';

describe('일정에서 놓친 공식 발표', () => {
  const includesResult = (
    market: typeof world, date: string, minute: number, id = deliveryResultId, seen: string[] = [], readInSchedule: string[] = [],
  ) => missedAnnouncements(market, seen, { day: market.calendar.indexOf(date), minute }, readInSchedule)
    .some(entry => entry.item.id === id);

  it('금요일 23:59에는 오늘, 토요일 00:00부터 월요일까지는 놓친 발표에 나온다', () => {
    const friday = world.calendar.indexOf('2026-01-16');
    expect(gameCalendarDate(world.calendar, { day: friday, minute: 1439.99 })).toBe('2026-01-16');
    expect(gameCalendarDate(world.calendar, { day: friday, minute: 1440 })).toBe('2026-01-17');
    expect(gameCalendarDate(world.calendar, { day: friday, minute: 1445 })).toBe('2026-01-17');
    expect(gameCalendarDate(world.calendar, { day: friday + 1, minute: 420 })).toBe('2026-01-19');
    for (const [date, minute, expected] of [
      ['2026-01-16', 861, false],
      ['2026-01-16', 1439, false],
      ['2026-01-16', 1440, true],
      ['2026-01-16', 1445, true],
      ['2026-01-19', 420, true],
      ['2026-01-19', 1439, true],
      ['2026-01-19', 1440, false],
      ['2026-01-20', 420, false],
    ] as const) {
      expect(includesResult(world, date, minute), `${date} ${minute}`).toBe(expected);
    }
    expect(includesResult(world, '2026-01-19', 420, deliveryNoticeId)).toBe(false);
  });

  it('예고 기사만 읽었다면 결과를 남기고, 이번 메뉴에서 읽은 결과는 메뉴를 닫을 때 정리한다', () => {
    expect(includesResult(world, '2026-01-19', 420, deliveryResultId, [deliveryNoticeId])).toBe(true);
    expect(includesResult(world, '2026-01-19', 420, deliveryResultId, [deliveryResultId])).toBe(false);
    expect(includesResult(world, '2026-01-19', 420, deliveryResultId, [deliveryResultId], [deliveryResultId])).toBe(true);
    expect(includesResult(world, '2026-01-20', 420, deliveryResultId, [deliveryResultId], [deliveryResultId])).toBe(false);
  });

  it('00:26 공시의 달력 날짜를 기준으로 오늘과 놓친 발표를 나눈다', () => {
    const id = result.item.id;
    expect(publicationTime(result)).toEqual({ date: '2026-01-15', minute: 26 });
    expect(includesResult(world, '2026-01-14', 1465, id)).toBe(false);
    expect(includesResult(world, '2026-01-14', 1466, id)).toBe(false);
    expect(includesResult(world, '2026-01-15', 420, id)).toBe(false);
    expect(includesResult(world, '2026-01-15', 1440, id)).toBe(true);
    expect(includesResult(world, '2026-01-16', 420, id)).toBe(true);
    expect(includesResult(world, '2026-01-19', 420, id)).toBe(false);
  });

  it('평일 휴장까지 이어지면 직전 거래일 날짜의 결과를 다음 플레이 아침까지 보관한다', () => {
    const id = '2026-05-30-c1:beat';
    const last = world.calendar.indexOf('2026-06-02');
    expect(world.calendar.indexOf('2026-06-03')).toBe(-1);
    expect(world.calendar.indexOf('2026-06-04')).toBe(last + 1);
    expect(gameCalendarDate(world.calendar, { day: last, minute: 1440 })).toBe('2026-06-03');
    expect(includesResult(world, '2026-06-02', 1440, id)).toBe(true);
    expect(includesResult(world, '2026-06-04', 420, id)).toBe(true);
    expect(includesResult(world, '2026-06-05', 420, id)).toBe(false);
  });
});

describe('개별 기업의 장중 발표', () => {
  it('읽음과 관심 없이 오늘의 이미 공개된 발표 하나를 고르고 실제 결과를 일정에서 이어 본다', () => {
    const notice = articleOn(world, '2026-01-14', item => item.id === deliveryNoticeId);
    const result = articleOn(world, '2026-01-16', item => item.id === deliveryResultId);
    const beforeNotice = { day: notice.day, minute: notice.item.minute - 1 };
    const before = { day: result.day, minute: result.item.minute - 1 };
    const released = { ...before, minute: result.item.minute };
    const publicScope = { publicOnDate: true };
    expect(scheduledAnnouncements(world, [], beforeNotice, publicScope).some(({ schedule }) => schedule.stock === delivery)).toBe(false);
    expect(scheduledAnnouncements(world, [], { day: notice.day, minute: notice.item.minute }, publicScope)
      .some(({ schedule }) => schedule.stock === delivery)).toBe(false);
    const pending = nextPublicAnnouncement(world, before)!;
    expect(pending).toMatchObject({ stock: delivery, scheduled: { date: '2026-01-16', minute: 862 } });
    expect(announcementSource(world, pending, beforeNotice)).toBeUndefined();
    expect(announcementSource(world, pending, before)).toEqual(notice);
    expect(scheduledAnnouncements(world, [], before)).not.toContainEqual({ schedule: pending });
    expect(scheduledAnnouncements(world, [], released, publicScope)).toContainEqual({ schedule: pending, result });
    expect(nextPublicAnnouncement(world, released)?.stock).not.toBe(delivery);
  });

  it('공개된 예고와 관심 범위를 확인하고 14:22에 결과 링크로 전환한다', () => {
    const notice = articleOn(world, '2026-01-14', item => item.id === deliveryNoticeId);
    const result = articleOn(world, '2026-01-16', item => item.id === deliveryResultId);
    const atNotice = { day: notice.day, minute: notice.item.minute };
    const atBeforeRelease = { day: result.day, minute: 861 };
    const atRelease = { day: result.day, minute: 862 };
    const scope = { stock: delivery };
    expect(scheduledNotice(world, notice, { ...atNotice, minute: atNotice.minute - 1 })).toBeUndefined();
    expect(scheduledAnnouncements(world, [], { ...atNotice, minute: atNotice.minute - 1 }, scope)).toEqual([]);
    const announcement = scheduledAnnouncements(world, [], atNotice, scope)[0]!;
    expect(announcement.schedule).toMatchObject({ title: '실적 발표', scheduled: { date: '2026-01-16', minute: 862 } });
    expect(announcement.result).toBeUndefined();
    expect(scheduledAnnouncements(world, [], atNotice)).not.toContainEqual(announcement);
    expect(scheduledAnnouncements(world, [], atNotice, { following: [delivery] })).toContainEqual(announcement);
    expect(scheduledAnnouncements(world, [notice.item.id], atNotice)).toContainEqual(announcement);
    expect(minutesToAnnouncement(world, atNotice, announcement.schedule.scheduled)).toBeUndefined();
    expect(minutesToAnnouncement(world, atBeforeRelease, announcement.schedule.scheduled)).toBe(1);
    expect(scheduledNotice(world, notice, atBeforeRelease)).toEqual(announcement.schedule);
    expect(intradayAnnouncementResult(world, firstAccount(), result, atBeforeRelease)).toBeUndefined();
    expect(scheduledNotice(world, notice, atRelease)).toBeUndefined();
    expect(scheduledAnnouncements(world, [], atRelease, scope)).toEqual([{ schedule: announcement.schedule, result }]);
    expect(scheduledAnnouncements(world, [notice.item.id], atRelease)).toContainEqual({ schedule: announcement.schedule, result });
    expect(scheduledAnnouncements(world, [result.item.id], atRelease)).toContainEqual({ schedule: announcement.schedule, result });
  });

  it('매수와 관망을 실제 1분 체결가로 비교하며 발표 분에 체결된 주문은 소급하지 않는다', () => {
    const result = articleOn(world, '2026-01-16', item => item.id === deliveryResultId);
    const at = { day: result.day, minute: 862 };
    const before = { ...at, minute: at.minute - 1 };
    const expected = { price: 33_100, previousPrice: 35_450, previous: { date: '2026-01-16', minute: 861 } };
    expect(intradayAnnouncementResult(world, firstAccount(), result, at)).toEqual({
      ...expected, holding: { qty: 0, avg: 0 },
    });
    const account = firstAccount();
    expect(buy(account, world, before, delivery, 5, 'cash', CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price: 35_450 });
    expect(sell(account, world, at, delivery, 5, CHAPTER_TRADE_RULES)).toMatchObject({ ok: true, price: 33_100 });
    expect(buy(account, world, { ...at, minute: 863 }, delivery, 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const restored = loadAccount(JSON.stringify(account));
    const actual = intradayAnnouncementResult(world, restored, result, { ...at, minute: 864 })!;
    expect(actual).toEqual({ ...expected, holding: { qty: 5, avg: 35_450 } });
    expect((actual.price - actual.holding!.avg) * actual.holding!.qty).toBe(-11_750);
  });

  it.each([
    [lifeMarkets[0]!, '2026-01-21', '2026-01-26', 'gangcheol-precision', 655, 43_300, 44_200],
    [lifeMarkets[1]!, '2032-01-23', '2032-01-28', 'metaverse-land', 814, 3_785, 3_885],
    [lifeMarkets[4]!, '2064-01-08', '2064-01-15', 'quantum-leap', 898, 6_870, 7_000],
    [previousAiLifeMarkets[0]!, '2026-01-14', '2026-01-16', delivery, 862, 35_450, 33_100],
    [previousLifeMarkets[0]!, '2026-01-14', '2026-01-16', delivery, 862, 34_600, 33_500],
    [previousBalancedLifeMarkets[0]!, '2026-01-14', '2026-01-16', delivery, 862, 35_450, 33_100],
  ] as const)('종목, 나이, 시작 시장에 맞는 기존 실제 발표를 사용한다 (%s, %s, %s, %s)', (
    profile, noticeDate, releaseDate, stockId, minute, previousPrice, price,
  ) => {
    const market = openChapterMarket(profile, HOLIDAYS).world;
    const result = articleOn(market, releaseDate, item => item.stock === stockId && item.template === 'earnings' && item.tag === '공식 발표');
    const notice = articleOn(market, noticeDate, item => item.story === result.item.story && item.stage === 'rumor');
    const at = { day: result.day, minute };
    expect(scheduledNotice(market, notice, { day: notice.day, minute: notice.item.minute })?.scheduled).toEqual({ date: releaseDate, minute });
    expect(intradayAnnouncementResult(market, newAccount(market, profile.entryDate), result, at)).toMatchObject({ price, previousPrice });
  });

  it('영화공장 주총 공시에서 공개한 실적 날짜는 해당 기사에 연결한다', () => {
    const profile = lifeMarkets[1]!;
    const market = openChapterMarket(profile, HOLIDAYS).world;
    const notice = articleOn(market, shareholderDates.announcement.date, item => item.id === 'shareholder-disclosure:announcement');
    const result = articleOn(market, shareholderDates.earnings.date, item => item.id === 'shareholder-disclosure:earnings');
    const at = { day: result.day, minute: shareholderDates.earnings.minute };
    expect(scheduledNotice(market, notice, { day: notice.day, minute: notice.item.minute })?.scheduled).toEqual(shareholderDates.earnings);
    expect(scheduledAnnouncements(market, [], { ...at, minute: at.minute - 1 }, { stock: SHAREHOLDER_STOCK })[0]?.result).toBeUndefined();
    expect(scheduledAnnouncements(market, [], at, { stock: SHAREHOLDER_STOCK })[0]?.result).toEqual(result);
    expect(intradayAnnouncementResult(market, newAccount(market, profile.entryDate), result, at)?.holding).toEqual({ qty: 0, avg: 0 });
  });

  it('실제 분봉과 함께 읽는 호실적 기사에서는 단정 대신 기존 사실을 쓰고 원본은 보존한다', () => {
    const steel = articleOn(world, '2026-01-26', item => item.id === '2026-01-21-c0:beat').item;
    expect(steel.body).toContain('주가는 내린다');
    expect(intradayCompanyNewsBody(steel)).toBe('보고서가 맞았다. 소문이 먼저 돌고 실적이 뒤따랐다.');
    const delivery = articleOn(world, '2026-01-16', item => item.id === deliveryResultId).item;
    expect(intradayCompanyNewsBody(delivery)).toBe(delivery.body);
  });

  it('장중의 돌발 공식 발표에는 사후 요약만 붙이며 합성 마감과 복수 종목 기사에는 붙이지 않는다', () => {
    let shock: ReturnType<typeof articleOn> | undefined;
    for (let day = entryDay; !shock && day <= entryDay + 35; day++) {
      const item = world.day(day).news.find(item => item.template === 'earnings-shock' && item.minute >= 541 && item.minute <= 930);
      if (item) shock = { day, item };
    }
    expect(shock).toBeDefined();
    const at = { day: shock!.day, minute: shock!.item.minute };
    expect(scheduledNotice(world, shock!, at)).toBeUndefined();
    expect(scheduledResult(world, firstAccount(), shock!, at)).toBeUndefined();
    expect(intradayAnnouncementResult(world, firstAccount(), shock!, at)).toBeDefined();
    const marketClose = articleOn(world, '2026-01-29', item => item.id.endsWith(':market-close'));
    const broad = articleOn(world, '2026-01-23', item => item.stage === 'cancelled' && item.headline === true);
    for (const article of [marketClose, broad]) {
      const when = { day: article.day, minute: article.item.minute };
      expect(scheduledNotice(world, article, when)).toBeUndefined();
      expect(intradayAnnouncementResult(world, firstAccount(), article, when)).toBeUndefined();
    }
  });

  it('마감 뒤 예고형 발표는 실제 기사 시각만 먼저 공개하고 다음 개장을 기다린다', () => {
    const notice = articleOn(world, '2026-01-14', item => item.id === '2026-01-14-c3:rumor');
    const result = articleOn(world, '2026-01-20', item => item.id === '2026-01-14-c3:beat');
    const at = { day: result.day, minute: result.item.minute };
    expect(scheduledNotice(world, notice, { day: notice.day, minute: notice.item.minute })?.scheduled).toEqual({ date: '2026-01-20', minute: 1206 });
    expect(intradayAnnouncementResult(world, firstAccount(), result, at)).toBeUndefined();
    expect(scheduledResult(world, firstAccount(), result, at)).toEqual({ open: { date: '2026-01-21', minute: 540 } });
  });

  it('이전 장부가 정리된 뒤에도 이후 매수·전량 매도를 역산하고 기준 구간이 사라지면 생략한다', () => {
    const account = firstAccount();
    const result = articleOn(world, '2026-01-16', item => item.id === deliveryResultId);
    const at = { day: result.day, minute: result.item.minute };
    const buyAt = { day: at.day - 2, minute: 600 };
    expect(buy(account, world, buyAt, delivery, 5, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const avg = account.holdings[delivery]!.avg;
    sync(account, world, at);
    account.days = [dailyRecord(account, at.day - 1)!];
    account.ledger = account.ledger.filter(line => line.day >= at.day - 1);
    expect(intradayAnnouncementResult(world, account, result, at)?.holding).toEqual({ qty: 5, avg });
    expect(buy(account, world, at, delivery, 2, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const later = { ...at, minute: 863 };
    expect(sell(account, world, later, delivery, 7, CHAPTER_TRADE_RULES).ok).toBe(true);
    const recovered = intradayAnnouncementResult(world, account, result, later)?.holding;
    expect(recovered?.qty).toBe(5);
    expect(recovered?.avg).toBeCloseTo(avg, 5);
    delete account.ledger.filter(line => line.kind === 'sell').at(-1)!.pnl;
    expect(intradayAnnouncementResult(world, account, result, later)).toMatchObject({ price: 33_100, holding: undefined });
    sync(account, world, { day: at.day + 2, minute: 420 });
    account.days = [dailyRecord(account, at.day + 1)!];
    expect(intradayAnnouncementResult(world, account, result, { day: at.day + 2, minute: 420 })?.holding).toBeUndefined();
  });

  it('상장폐지 정산 전후에 당시 발표의 보유 수량을 장부에서 복원한다', () => {
    const account = firstAccount();
    const result = articleOn(world, '2026-01-16', item => item.id === deliveryResultId);
    const at = { day: result.day, minute: result.item.minute };
    const buyAt = { day: at.day - 2, minute: 600 };
    expect(buy(account, world, buyAt, delivery, 5, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
    const { avg, qty } = account.holdings[delivery]!;
    const exit = { day: at.day, minute: 1200 };
    sync(account, world, exit);
    account.ledger.push({ ...exit, stock: delivery, kind: 'delisting', qty, pnl: -qty * avg, price: 0, amount: 0 });
    delete account.holdings[delivery];

    expect(intradayAnnouncementResult(world, account, result, exit)?.holding).toEqual({ qty, avg });
    const alreadyClosed = structuredClone(account);
    alreadyClosed.ledger.at(-1)!.day = at.day - 1;
    alreadyClosed.ledger.sort((a, b) => a.day - b.day || a.minute - b.minute);
    expect(intradayAnnouncementResult(world, alreadyClosed, result, at)?.holding).toMatchObject({ qty: 0 });

    account.days = [dailyRecord(account, at.day - 1)!];
    account.ledger = account.ledger.filter(line => line.day >= at.day - 1);
    expect(intradayAnnouncementResult(world, account, result, exit)?.holding).toEqual({ qty, avg });
  });

  it('같은 장중 화면을 다시 읽을 때 발표 예고 때문에 시장을 다시 생성하지 않는다', () => {
    const market = openChapterMarket(lifeMarkets[0]!, HOLIDAYS).world;
    const at = { day: market.calendar.indexOf('2026-01-16'), minute: 860 };
    const scope = { stock: delivery };
    scheduledAnnouncements(market, [], at, scope);
    const day = vi.spyOn(market, 'day');
    const storyAt = vi.spyOn(market, 'storyAt');
    expect(scheduledAnnouncements(market, [], { ...at, minute: 861 }, scope)[0]?.schedule.scheduled.minute).toBe(862);
    expect(day).not.toHaveBeenCalled();
    expect(storyAt).not.toHaveBeenCalled();
  });
});
