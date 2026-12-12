import { describe, expect, it, vi } from 'vitest';
import { TIME } from '../data/time.ts';

const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
});
const G = await import('./game.ts');
const B = await import('./breaking.ts');
const C = await import('./calls.ts');
const { firstDayRumor } = await import('./firstDay.ts');
const { EVENTS } = await import('../data/events.ts');
const { recentNews } = await import('./news.ts');
const { buy } = await import('../engine/player.ts');
const { quote } = await import('./market.ts');
import type { NewsEntry } from './news.ts';

const { world } = G;
const D = 40; // 세계 첫날부터 40거래일 뒤 (시작 날짜가 바뀌어도 그대로)
const all: NewsEntry[] = [];
for (let d = D - 25; d <= D; d++) all.push(...recentNews({ day: d, minute: 26 * 60 - 1 }, 1).flatMap((g) => g.items).filter((e) => e.day === d));

describe('속보: 호재·악재', () => {
  it('소식의 방향으로 정한다 (영향표 부호 × 단계 방향)', () => {
    expect(all.length).toBeGreaterThan(50);
    for (const e of all) {
      const tpl = EVENTS.find((x) => x.id === e.item.template)!;
      const v = B.verdictOf(e.item);
      if (e.item.direction === 0) expect(v).toBe('none');
      if (e.item.layer === 'company' && tpl.impact.target) {
        expect(v).toBe(Math.sign(tpl.impact.target) * e.item.direction > 0 ? 'good' : Math.sign(tpl.impact.target) * e.item.direction < 0 ? 'bad' : 'none');
      }
      const text = B.verdictText(e.item);
      if (v === 'none') expect(text).toBe('');
      else expect(text.endsWith('?')).toBe(e.item.tag === '소문');
    }
    // 호재도 악재도 나온다
    expect(all.some((e) => B.verdictOf(e.item) === 'good')).toBe(true);
    expect(all.some((e) => B.verdictOf(e.item) === 'bad')).toBe(true);
  });

  it('직접 영향이 엇갈리면 중립으로 표시하고 시장 전체 영향이 있으면 대표 방향을 쓴다', () => {
    const impact = { market: false, direction: 1, sectors: [], stocks: { 'jebi-air': -1, 'gureum-storage': 1 } };
    const item = { ...all[0]!.item, tag: '공식 발표' as const, impact };
    expect(B.verdictOf(item)).toBe('none');
    expect(B.verdictText(item)).toBe('');
    expect(B.verdictText({ ...item, impact: { ...impact, market: true } })).toBe('▲ 호재');
    expect(B.verdictText({ ...item, impact: { ...impact, market: true, direction: -1 } })).toBe('▼ 악재');
    expect(B.verdictText({ ...item, impact: { ...impact, stocks: { 'gureum-storage': 1 } } })).toBe('▲ 호재');
  });
});

describe('속보: 표시 우선순위', () => {
  const t = { day: D, minute: 26 * 60 - 1 };
  it('시장 영향이 큰 공식 발표는 우선해서 연다', () => {
    const { account } = G.start('물개');
    const macro = { ...all[0]!.item, layer: 'macro' as const, stock: undefined, sectors: [] };
    const tariff = { ...macro, template: 'tariff', stage: 'announce' };
    const neutral = { ...macro, template: 'rate-cut', stage: 'hold' };
    const at = (item: NewsEntry['item']) => B.newsPriority({ day: D, item }, account, t);
    expect(at({ ...tariff, tag: '공식 발표' })).toBe(3);
    expect(at({ ...neutral, tag: '공식 발표' })).toBe(1);
    expect(at({ ...tariff, tag: '소문' })).toBe(1);
    const cue = (item: NewsEntry['item']) => B.newsCue({ day: D, item }, account, t);
    expect(cue({ ...tariff, tag: '공식 발표' })).toBe('breaking');
    expect(cue({ ...neutral, tag: '공식 발표' })).toBe('official');
    expect(cue({ ...tariff, tag: '소문', headline: true })).toBe('rumor');
  });

  it('당일 보유 종목의 상·하한가 소식을 우선해서 연다', () => {
    const { account } = G.start('물개');
    const stock = 'manbyeong-bio';
    const today = { day: 14, minute: TIME.regularClose };
    const tomorrow = { day: today.day + 1, minute: TIME.preOpen - 1 };
    const item = { ...all.find((e) => e.item.layer === 'company')!.item, stock };
    const event = { day: today.day, item };
    expect(quote(stock, today).limit).toBe('upper');
    expect(B.newsPriority(event, account, today)).toBe(1);
    account.holdings[stock] = { qty: 1, avg: 1000 };
    expect(B.newsPriority(event, account, today)).toBe(3);
    expect(B.newsPriority(event, account, { ...today, day: today.day + 1 })).toBe(2);
    expect(quote(stock, tomorrow).limit).toBe('upper');
    expect(B.newsPriority({ day: tomorrow.day, item }, account, tomorrow)).toBe(2);
  });

  it('보유 종목 소식을 일반 소식보다 먼저 연다', () => {
    const { account } = G.start('물개');
    const e = all.find((x) => x.item.stock && x.day === D && !quote(x.item.stock, t).limit)!;
    expect(B.newsPriority(e, account, t)).toBe(1);
    expect(buy(account, world, { day: D, minute: 10 * 60 }, e.item.stock!, 1).ok).toBe(true);
    expect(B.newsPriority(e, account, t)).toBe(2);
    expect(B.ownText(e.item, account)).toBe('보유 1주');
  });

  it('같은 때 여럿이면 우선순위가 가장 높은 것', () => {
    const { account } = G.start('물개');
    const list = all.filter((x) => x.day === D);
    const i = B.strongest(list, account, t);
    const best = B.newsPriority(list[i]!, account, t);
    for (const e of list) expect(B.newsPriority(e, account, t)).toBeLessThanOrEqual(best);
  });
});

describe('주문 중 속보', () => {
  it('직접 소식과 관련 업종 및 시장 소식만 주문 화면 위에 연다', () => {
    const stock = 'black-gold';
    const sector = quote(stock, { day: 0, minute: TIME.preOpen }).stock.sector;
    const item = all.find((e) => e.item.layer === 'company')!.item;
    expect(B.affectsOrder({ ...item, stock }, stock)).toBe(true);
    expect(B.affectsOrder({ ...item, stock: 'hanbit-semi', sectors: [sector] }, stock)).toBe(false);
    expect(B.affectsOrder({ ...item, layer: 'industry', stock: undefined, sectors: [sector] }, stock)).toBe(true);
    expect(B.affectsOrder({ ...item, layer: 'industry', stock: undefined, sectors: [] }, stock)).toBe(false);
    expect(B.affectsOrder({ ...item, layer: 'macro', stock: undefined, sectors: [] }, stock)).toBe(true);
  });
});

describe('오늘의 판단', () => {
  it('첫날에 본 소문의 등락률을 남기고 실제로 매수하면 체결가로 바꾼다', () => {
    const g = G.startFirstDay('물개');
    const rumor = firstDayRumor(g)!;
    const { day, item } = rumor;
    const stock = item.stock!;
    expect(C.dayCalls(g, day)).toEqual([]);
    G.markSeen(g, item.id);
    const close = world.price(stock, { day, minute: TIME.afterClose });
    const rumorPrice = world.price(stock, { day, minute: item.minute });
    expect(C.dayCalls(g, day)).toMatchObject([{ stock, label: '소문 후', rate: close / rumorPrice - 1 }]);

    const afterRumor = { day, minute: item.minute + 17 };
    const bought = buy(g.account, world, afterRumor, stock, 1);
    if (!bought.ok) throw new Error(bought.reason);
    C.traded(g, stock, 'buy', bought.price, afterRumor, rumor);
    expect(C.dayCalls(g, day)).toMatchObject([{ stock, label: '매수 후', rate: close / bought.price - 1 }]);
    expect(C.dayCalls(g, day + 1)).toEqual([]);
  });

  it('기업 속보에서 연 종목의 당일 체결과 이전 저장의 판단을 결산에 표시한다', () => {
    const g = G.start('물개');
    const stockNews = all.filter((x) => x.day === D && x.item.stock);
    const ids = [...new Set(stockNews.map((x) => x.item.stock!))];
    expect(ids.length).toBeGreaterThanOrEqual(4);
    const pick = ids.slice(0, 4).map((id) => stockNews.find((x) => x.item.stock === id)!);
    const t = { day: D, minute: 10 * 60 };
    g.calls = pick.slice(1).map(({ item }, i) => ({
      day: D, news: item.id, stock: item.stock!, kind: i === 0 ? 'buy' : 'watch',
      price: world.price(item.stock!, t),
    }));
    const r = buy(g.account, world, t, pick[0]!.item.stock!, 1);
    expect(r.ok).toBe(true);
    if (r.ok) C.traded(g, pick[0]!.item.stock!, 'buy', r.price, t, pick[0]!);
    const lines = C.dayCalls(g, D);
    expect(lines.length).toBe(3);
    expect(lines[0]).toMatchObject({ stock: pick[0]!.item.stock, label: '매수', after: false });
    const end = world.price(pick[0]!.item.stock!, { day: D, minute: 20 * 60 });
    expect(lines[0]!.rate).toBeCloseTo(end / (r.ok ? r.price : 1) - 1);
    for (const l of lines.slice(1)) expect(l).toMatchObject({ label: '지켜봄', after: true });
    // 지난 소식(뉴스 탭에서 다시 연 것)에서 고른 것은 남기지 않는다
    const old = all.find((x) => x.day === D - 1 && x.item.stock)!;
    C.traded(g, old.item.stock!, 'sell', world.price(old.item.stock!, t), t, old);
    expect(g.calls!.some((c) => c.news === old.item.id)).toBe(false);
    // 같은 소식으로 다시 체결하면 기존 기록만 바꾼다.
    C.traded(g, pick[2]!.item.stock!, 'buy', world.price(pick[2]!.item.stock!, t), t, pick[2]!);
    expect(g.calls!.filter((c) => c.news === pick[2]!.item.id)).toMatchObject([{ kind: 'buy', done: true }]);
  });
});
