import { describe, expect, it, vi } from 'vitest';
import { AI_INVESTMENT_SHOCK } from '../data/aiInvestmentShock.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarkets, previousBalancedLifeMarkets } from '../data/lifeMarkets.ts';
import { TIME } from '../data/time.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { buy, sell, sync } from '../engine/player.ts';
import { stockChartData } from './stockChartData.ts';

vi.stubGlobal('location', { hash: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });

const { newGame, playState } = await import('./game.ts');
const { backSummary, totalNow } = await import('./back.ts');
const { affectsOrder, ownText, verdictOf } = await import('./breaking.ts');
const { nextChapterBreakingAt, recordChapterBreaking } = await import('./chapterBreaking.ts');
const { loadChapterMarketFiles } = await import('./chapterMarketFiles.ts');
const { latestNews } = await import('./market.ts');
const { newsBetween, newsMove, recentNews } = await import('./news.ts');
const { nextStop } = await import('./fastForward.ts');

describe('새 29세 판의 AI 기사와 주문', () => {
  const market = lifeMarkets[0]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const tradeDay = (date: string) => world.calendar.indexOf(date);
  const day = tradeDay('2026-01-23');
  const before = { day, minute: 800 };
  const at = { day, minute: 801 };
  const kkaebi = 'kkaebi-ai';
  const circuit = 'saenggak-circuit';
  const mirae = 'mirae-chips';
  const isEpisode = (entry: { item: { template: string } }) => entry.item.template === AI_INVESTMENT_SHOCK.id;
  const article = world.day(day).news.find(item => item.template === AI_INVESTMENT_SHOCK.id)!;

  it('기사·1분봉·주문가가 동시에 열리고 영향받은 종목에만 최근 소식과 주문 알림이 걸린다', () => {
    const game = newGame('검수', market.entryDate, world);
    expect(recentNews(before, 1, world).flatMap(group => group.items).some(isEpisode)).toBe(false);
    const [entry] = newsBetween(before, at, world).filter(isEpisode);
    expect(entry?.item).toEqual(article);
    expect(recentNews(at, 1, world).flatMap(group => group.items)).toContainEqual(entry);
    expect(verdictOf(article)).toBe('bad');
    expect(newsMove(entry!, at, world).label).toBe('깨비AI');
    expect(affectsOrder(article, circuit)).toBe(true);
    expect(affectsOrder(article, mirae)).toBe(false);
    expect(latestNews(mirae, at, world)?.item.id).not.toBe(article.id);
    expect(latestNews(circuit, at, world)?.item.id).toBe(article.id);

    const prior = world.price(kkaebi, before);
    const after = world.price(kkaebi, at);
    expect(stockChartData(kkaebi, 1, before, world).at(-1)).toMatchObject({ minute: 800, close: prior });
    expect(stockChartData(kkaebi, 1, at, world).at(-1)).toMatchObject({ minute: 801, previousClose: prior, close: after });
    expect(buy(game.account, world, before, mirae, 1).ok).toBe(true);
    expect(ownText(article, game.account)).toBe('');
    expect(buy(game.account, world, before, kkaebi, 3)).toMatchObject({ ok: true, price: prior });
    expect(ownText(article, game.account)).toBe('보유 종목 1개');
    expect(sell(game.account, world, at, kkaebi, 1)).toMatchObject({ ok: true, price: after });
    sync(game.account, world, { day, minute: TIME.afterClose });
    expect(game.account.ledger.filter(row => row.stock === kkaebi).map(row => [row.kind, row.minute, row.price])).toEqual([
      ['buy', 800, prior], ['sell', 801, after],
    ]);
    expect(game.account.days.at(-1)).toMatchObject({ day, holdings: expect.arrayContaining([expect.objectContaining({ stock: kkaebi, qty: 2 })]) });
  });

  it('현금 보유 판도 일반 속보 한도와 시간 간격 안에서 취소를 보고, 비운 판은 복귀 카드에서 읽는다', () => {
    const game = newGame('검수', market.entryDate, world);
    game.life = { age: 29, chapter: 1, startCash: 5_000_000,
      deadline: { day: day + 15, minute: TIME.afterClose }, facts: [], commit: async () => false };
    const from = { day, minute: 650 };
    const prior = newsBetween(from, before, world);
    expect(prior).toHaveLength(3);
    expect(recordChapterBreaking(game, prior[0]!, { day, minute: prior[0]!.item.minute })).toBe(true);
    expect(recordChapterBreaking(game, prior[1]!, { day, minute: prior[1]!.item.minute })).toBe(false);
    const resumed = { ...game, ...structuredClone(playState(game)) };
    expect(nextChapterBreakingAt(resumed, day)).toBe(801);
    expect(nextStop(resumed, before)).toEqual({ at, why: 'news' });
    expect(recordChapterBreaking(resumed, { day, item: article }, before)).toBe(false);
    expect(recordChapterBreaking(resumed, { day, item: article }, at)).toBe(true);
    expect(nextChapterBreakingAt(resumed, day)).toBeUndefined();

    const away = { from, fromTotal: totalNow(game, from) };
    expect(backSummary(game, away, before).cards.some(isEpisode)).toBe(false);
    expect(backSummary(game, away, at).cards).toContainEqual({ day, item: article });
  });

  it('1월 22일 09:45·10:53보다 늦은 실적 기사도 현금 보유 판의 두 번째 속보로 표시한다', () => {
    const game = newGame('검수', market.entryDate, world);
    const day = tradeDay('2026-01-22');
    const before = { day, minute: 670 };
    const at = { day, minute: 671 };
    game.life = { age: 29, chapter: 1, startCash: 5_000_000,
      deadline: { day: day + 15, minute: TIME.afterClose }, facts: [], commit: async () => false };
    const [first, second] = newsBetween({ day, minute: TIME.regularOpen }, before, world);
    expect(first?.item.minute).toBe(585);
    expect(second?.item.minute).toBe(653);
    expect(recordChapterBreaking(game, first!, { day, minute: 585 })).toBe(true);
    expect(recordChapterBreaking(game, second!, { day, minute: 653 })).toBe(false);
    expect(nextChapterBreakingAt(game, day)).toBe(at.minute);
    const [earnings] = newsBetween(before, at, world).filter(isEpisode);
    expect(earnings?.item).toMatchObject({ stage: 'earnings', headline: true, minute: at.minute });
    expect(recordChapterBreaking(game, earnings!, before)).toBe(false);
    expect(recordChapterBreaking(game, earnings!, at)).toBe(true);
    expect(game.breaking?.ids).toEqual([first!.item.id, earnings!.item.id]);
  });

  it('복귀 때 진행 중인 실적은 실제 관련 관심 종목으로 표시하고 최종 발표 뒤에는 이야기를 닫는다', () => {
    const game = newGame('검수', market.entryDate, world);
    const earningsDay = tradeDay('2026-01-22');
    const from = { day: earningsDay, minute: 610 };
    const to = { day: earningsDay, minute: 671 };
    const away = { from, fromTotal: totalNow(game, from) };
    game.account.watch = [kkaebi];
    expect(backSummary(game, away, to).ongoing?.entry?.item).toMatchObject({ stage: 'earnings', template: article.template });
    expect(backSummary(game, away, at).ongoing?.entry?.item.template).not.toBe(article.template);
    game.account.watch = [mirae];
    expect(backSummary(game, away, to).ongoing?.entry?.item.template).not.toBe(article.template);
  });

  it('기존 균형판도 클라이언트에서 같은 시장 자료로 이어 연다', async () => {
    expect(await loadChapterMarketFiles(previousBalancedLifeMarkets[0]!)).toEqual({ holidays: HOLIDAYS });
    expect(await loadChapterMarketFiles(market)).toEqual({ holidays: HOLIDAYS });
  });
});
