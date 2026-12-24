import { describe, expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';
import { Calendar } from '../engine/calendar.ts';
import { createEventSource } from '../engine/events.ts';
import { World } from '../engine/world.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
const G = await import('./game.ts');
const B = await import('./back.ts');
const { buy, sync } = await import('../engine/player.ts');
const { DAILY_LINES } = await import('../data/dailyLines.ts');
const { recentNews } = await import('./news.ts');

describe('돌아왔을 때', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 14, 10, 0));
  const g = G.start('물개');
  // 세상의 첫 거래일(1월 2일 금) 다음 월요일 1월 5일부터 센다
  const d0 = G.world.calendar.indexOf('2026-01-05');

  it('한 시간 넘게 비웠거나 날이 바뀌었으면 요약', () => {
    expect(B.isAway({ day: d0, minute: 600 }, { day: d0, minute: 650 })).toBe(false);
    expect(B.isAway({ day: d0, minute: 600 }, { day: d0, minute: 700 })).toBe(true);
    expect(B.isAway({ day: d0, minute: 1500 }, { day: d0 + 1, minute: 430 })).toBe(true);
  });

  it('그사이 소식만, 시간 순으로', () => {
    const from = { day: d0, minute: 12 * 60 };
    const to = { day: d0 + 2, minute: 9 * 60 };
    const news = B.newsSince(from, to);
    expect(news.length).toBeGreaterThan(0);
    const real = (e: { item: { date: string; minute: number } }) => Date.parse(e.item.date) / 60_000 + e.item.minute;
    for (let i = 1; i < news.length; i++) expect(real(news[i]!)).toBeGreaterThanOrEqual(real(news[i - 1]!));
    // 경계에 걸친 두 구간을 이으면 한 구간과 같다
    const mid = { day: d0 + 1, minute: 15 * 60 };
    expect([...B.newsSince(from, mid), ...B.newsSince(mid, to)].map((e) => e.item.id)).toEqual(news.map((e) => e.item.id));
  });

  it('요약: 비운 기간, 자산 변화, 그림 카드는 다섯 장까지', () => {
    const from = { day: d0, minute: 10 * 60 + 30 };
    sync(g.account, G.world, from);
    const fromTotal = B.totalNow(g, from);
    const to = { day: d0 + 4, minute: 9 * 60 + 30 };
    sync(g.account, G.world, to);
    const s = B.backSummary(g, { from, fromTotal }, to);
    expect(s.gap).toBe('나흘 만에');
    expect(s.before).toBe(fromTotal);
    expect(s.after).toBe(B.totalNow(g, to));
    expect(s.cards.length).toBeLessThanOrEqual(5);
    for (const c of s.cards) expect(c.item.tag).toBe('공식 발표');
    expect(s.happened.length).toBeLessThanOrEqual(4);
    expect(s.ongoing).toBeNull();
    expect(s.weekend).toBe(false);
    expect(s.when.endsWith(' · 나흘 만에')).toBe(true);
    expect(s.ok).toBe('하루 시작하기');
    // 돌아옴 묶음(on: 'back')에서 한 줄
    expect(DAILY_LINES.filter((r) => r.on === 'back').some((r) => r.lines.includes(s.line!))).toBe(true);
  });

  it('공개된 보유 종목의 소식을 관심 종목보다 먼저 보여 주고 종결된 이야기는 뺀다', () => {
    const player = G.start('물개');
    const from = { day: d0 + 3, minute: 10 * 60 };
    const to = { day: from.day, minute: 14 * 60 + 10 };
    const before = { from, fromTotal: B.totalNow(player, from) };
    const rumor = G.world.day(d0 - 1).news.find((n) => n.stock === 'black-gold' && n.tag === '소문')!;
    const finale = G.world.day(to.day).news.find((n) => n.story === rumor.story)!;
    expect(finale.minute).toBeGreaterThan(to.minute);
    player.account.watch = ['movie-factory'];
    expect(B.backSummary(player, before, to).ongoing?.text).toContain('영화공장');

    expect(buy(player.account, G.world, from, 'black-gold', 1).ok).toBe(true);
    expect(B.backSummary(player, before, to).ongoing).toEqual({ text: rumor.title, entry: { item: rumor, day: d0 - 1 } });

    const after = { day: to.day, minute: finale.minute };
    expect(B.backSummary(player, before, after).ongoing?.text).toContain('영화공장');
    player.account.watch = [];
    expect(B.backSummary(player, before, after).ongoing).toBeNull();
  });

  it.each([true, undefined] as const)('휴장일 후속 보도의 중요 표시(%s)를 복귀 요약에 반영한다', headline => {
    const noticeDate = '2064-07-07';
    const closedDate = '2064-07-08';
    const world = new World({
      seed: 'closure-summary',
      calendar: new Calendar(noticeDate, [{ date: closedDate, name: '침수로 임시 휴장' }]),
      events: createEventSource([{
        id: 'strait-tension', layer: 'macro', weight: 0, impact: { market: 0.05 }, days: 1, start: 'notice',
        stages: {
          notice: { tag: '공식 발표', title: '임시 휴장 공지', body: '', next: [{ to: 'report', p: 1 }] },
          report: {
            tag: '후속 보도', headline, title: '휴장 중 복구 작업 이어져', body: '',
            closedDay: { date: closedDate, minute: 12 * 60 }, impactOverride: {},
            next: [{ to: 'reopen', p: 1 }],
          },
          reopen: { tag: '공식 발표', title: '거래 재개', body: '', tradingMinute: TIME.preOpen, shock: 1 },
        },
      }], 'barClose', false, [{ date: noticeDate, minute: 14 * 60 + 20, template: 'strait-tension' }]),
    });
    const game = G.newGame('물개', noticeDate, world);
    const from = { day: 0, minute: TIME.afterClose };
    const to = { day: 1, minute: TIME.wakeMinute };
    sync(game.account, world, from);
    const fromTotal = B.totalNow(game, from);
    sync(game.account, world, to);
    const report = { day: 1, item: { date: closedDate, minute: 12 * 60, stage: 'report', tag: '후속 보도' } };
    const weekend = B.backSummary(game, { from, fromTotal, weekend: true }, to);
    expect(weekend).toMatchObject({ weekdayClosure: true, when: '7월 8일(화) · 침수로 임시 휴장', ok: '수요일 시작하기' });
    const expectedCards = headline ? [report] : [];
    const expectedNews = headline ? [{ kind: 'news', entry: report }] : [];
    const resumed = B.backSummary(game, { from, fromTotal }, to);
    for (const summary of [weekend, resumed]) {
      expect(summary.cards).toMatchObject(expectedCards);
      expect(summary.happened.filter(e => e.kind === 'news')).toMatchObject(expectedNews);
    }
    expect(recentNews(to, 2, world).find(g => g.date === closedDate)?.items).toMatchObject([report]);
    expect(B.newsSince(from, { day: 1, minute: TIME.preOpen }, world).map(e => e.item.stage)).toEqual(['report']);
    expect(B.newsSince(from, { day: 1, minute: TIME.preOpen + 1 }, world).map(e => e.item.stage)).toEqual(['report', 'reopen']);
  });

  it.each([
    ['{stock}가 투자한 AI 회사, 큰나라 증시 상장 추진', '모험투자가 투자한 AI 회사, 큰나라 증시 상장 추진'],
    ['{stock} 투자 기업, 큰나라 증시 상장 추진', '모험투자 투자 기업, 큰나라 증시 상장 추진'],
    ['{stock},  투자 기업 상장 추진', '투자 기업 상장 추진'],
  ])('주말 관련 기사 제목에서 쉼표로 구분된 종목명만 뺀다: %s', (title, why) => {
    const stock = 'moheom-invest';
    const friday = '2026-01-09';
    const saturday = '2026-01-10';
    const world = new World({
      seed: 'weekend-company-summary',
      calendar: new Calendar(friday, []),
      events: createEventSource([{
        id: 'company-weekend', layer: 'company', weight: 0, impact: { target: 0.02 }, days: 1, start: 'notice',
        stages: {
          notice: { tag: '소문', title: '{stock}, 투자 기업 관련 소문', body: '', next: [{ to: 'report', p: 1 }] },
          report: { tag: '공식 발표', title, body: '', closedDay: { date: saturday, minute: 12 * 60 } },
        },
      }], 'barClose', false, [{ date: friday, minute: 14 * 60, template: 'company-weekend', stock }]),
    });
    const game = G.newGame('물개', friday, world);
    const from = { day: 0, minute: TIME.afterClose };
    const to = { day: 1, minute: TIME.wakeMinute };
    expect(buy(game.account, world, { day: 0, minute: 10 * 60 }, stock, 1).ok).toBe(true);
    const summary = B.backSummary(game, { from, fromTotal: B.totalNow(game, from), weekend: true }, to);
    expect(summary.watch).toMatchObject([{ stock, why, entry: { item: { date: saturday } } }]);
  });

  it('주말: 쉰 날들, 쉰 날 몫의 생활비, 내 종목 관련 소식', () => {
    // d0 = 1월 5일 월. 금요일(d0+4) 10시에 사 두고 23:40에 잠들어 월요일(d0+5) 07:00에 깬다
    const fri = { day: d0 + 4, minute: 10 * 60 };
    sync(g.account, G.world, fri);
    const stock = Object.keys(G.world.day(fri.day).stocks)[0]!;
    expect(buy(g.account, G.world, fri, stock, 1).ok).toBe(true);
    const from = { day: d0 + 4, minute: 23 * 60 + 40 };
    sync(g.account, G.world, from);
    const to = { day: d0 + 5, minute: 7 * 60 };
    sync(g.account, G.world, to);
    const s = B.backSummary(g, { from, fromTotal: B.totalNow(g, from), weekend: true }, to);
    expect(s.weekend).toBe(true);
    expect(s.weekdayClosure).toBe(false);
    expect(s.when).toBe('1월 10일(토) ~ 11일(일)');
    expect(s.nextDay).toBe('월');
    expect(s.ok).toBe('월요일 시작하기');
    // 월요일 아침에 사흘치 생활비가 나가지만 주말 몫은 이틀
    expect(s.spent).toBeLessThanOrEqual(-2 * 20_000);
    expect(s.spentDetail.startsWith('생활비 이틀')).toBe(true);
    expect(s.watch.length).toBeLessThanOrEqual(3);
    for (const w of s.watch) expect(Object.keys(g.account.holdings)).toContain(w.stock);
    // 주말 묶음(on: 'weekend')에서 한 줄
    expect(DAILY_LINES.filter((r) => r.on === 'weekend').some((r) => r.lines.includes(s.line!))).toBe(true);
  });
});
