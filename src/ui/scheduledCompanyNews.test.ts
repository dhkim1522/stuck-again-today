import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, previousLifeMarkets } from '../data/lifeMarkets.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { buy, CHAPTER_TRADE_RULES, loadAccount, newAccount, sell, sync } from '../engine/player.ts';
import { publicationLabel, publicationTime, scheduledAnnouncements, scheduledNotice, scheduledResult } from './scheduledCompanyNews.ts';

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
