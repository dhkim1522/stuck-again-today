import { beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_WARDROBE } from '../data/characterAppearance.ts';
import { firstMarket, lifeMarkets, recoveryLifeMarkets, seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { COMPARISON_STOCK, SHAREHOLDER_STOCK, SHAREHOLDER_TEMPLATE, shareholderDates } from '../data/shareholderStory.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { createChapterProgress, restoreChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { delistedAt } from '../engine/delisting.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { enrollLife } from '../net/lifeVerification.ts';
import { loadChapterMarketFiles } from './chapterMarketFiles.ts';
import { scheduledAnnouncements, scheduledNotice } from './scheduledCompanyNews.ts';

const store = vi.hoisted(() => ({
  current: null as ChapterProgress | null,
  save: vi.fn(),
}));

vi.mock('./chapterStore.ts', () => ({
  flushLifeInputs() {},
  loadChapter: async () => ({ ok: true, progress: restoreChapterProgress(structuredClone(store.current)) ?? null }),
  saveChapter: store.save,
}));
vi.mock('../net/lifeVerification.ts', async importOriginal => ({
  ...await importOriginal<typeof import('../net/lifeVerification.ts')>(),
  enrollLife: vi.fn(),
}));

vi.stubGlobal('location', { hash: '' });
const { beginChapter, beginChapterIntro, enterNextAge, resumeChapterStage } = await import('./chapterPlay.ts');
const { firstDayRumor } = await import('./firstDay.ts');
const { newGame, playState } = await import('./game.ts');

const runSeed = '0123456789abcdef0123456789abcdef';
const enrollment = { runId: '72cc2df0-2e2a-4c8c-b3ef-75cb243262a3', token: 'a'.repeat(43), runSeed };
const markets = seededLifeMarketsV3(runSeed);
const onProblem = vi.fn();

beforeEach(() => {
  store.current = null;
  store.save.mockReset().mockImplementation(async (_cursor, progress: ChapterProgress) => {
    expect(restoreChapterProgress(progress)).toEqual(progress);
    store.current = structuredClone(progress);
    return { ok: true, progress };
  });
  vi.mocked(enrollLife).mockReset();
});

it('서버 시드로 저장하고 첫 기사와 매수 단가를 복원한 뒤 같은 판의 35세 시장으로 전환한다', async () => {
  vi.mocked(enrollLife).mockResolvedValue(enrollment);
  const intro = await beginChapterIntro('생성 시장', null, onProblem);
  if (!intro.ok) throw new Error(intro.reason);
  expect(intro.stage.progress).toMatchObject({
    market: markets[0], runId: enrollment.runId, verification: { token: enrollment.token, seq: 0 },
  });
  const prologue = await resumeChapterStage(onProblem, undefined, true);
  if (!prologue.ok || prologue.stage?.phase !== 'intro') throw new Error('오프닝 불러오기 실패');
  const appearance = await prologue.stage.finishPrologue();
  if (!appearance.ok) throw new Error(appearance.reason);
  const started = await appearance.stage.start(DEFAULT_WARDROBE);
  if (!started.ok) throw new Error(started.reason);
  const game = started.session.game;
  const rumor = firstDayRumor(game);
  expect(rumor?.item).toMatchObject({ id: `${markets[0]!.entryDate}-fixed-${rumor!.item.template}:rumor`, headline: true });
  const at = { day: rumor!.day, minute: rumor!.item.minute };
  const stock = rumor!.item.stock!;
  const price = game.world.price(stock, at);
  game.clock.game = at;
  game.clock.real = Date.now();
  expect(await game.commands!.trade({ side: 'buy', stock, qty: 1, pay: 'cash', at, news: rumor })).toMatchObject({ ok: true, price });
  const resumed = await resumeChapterStage(onProblem, undefined, true);
  if (!resumed.ok || resumed.stage?.phase !== 'playing') throw new Error('장중 불러오기 실패');
  expect(firstDayRumor(resumed.stage.game)).toEqual(rumor);
  expect(resumed.stage.game.world.price(stock, at)).toBe(price);
  expect(resumed.stage.game.account.holdings[stock]).toEqual({ qty: 1, avg: price });

  resumed.stage.game.clock.game = { ...resumed.stage.game.life!.deadline };
  resumed.stage.game.clock.real = Date.now();
  const settled = await resumed.stage.advance();
  if (!settled.ok) throw new Error(settled.reason);
  const next = await enterNextAge(settled.stage);
  if (!next.ok) throw new Error(next.reason);
  expect(next.stage.progress).toMatchObject({ market: markets[1], history: [{ market: markets[0] }], runId: enrollment.runId });
  const arrival = await resumeChapterStage(onProblem, undefined, true);
  if (!arrival.ok || arrival.stage?.phase !== 'arrival') throw new Error('35세 불러오기 실패');
  expect(arrival.stage.world.seed).toBe(markets[1]!.seed);
});

it('서버 등록에 실패한 새 게임은 로컬 v3, 명시적으로 고른 바로 시작은 그 버전의 로컬 시장을 사용한다', async () => {
  vi.mocked(enrollLife).mockResolvedValue(undefined);
  const first = await beginChapterIntro('로컬 판', null, onProblem);
  if (!first.ok) throw new Error(first.reason);
  expect(first.stage.progress.market.seed).toMatch(/^life-v3:[0-9a-f]{32}:1$/);
  expect(first.stage.progress.verification).toBeUndefined();
  const appearance = await first.stage.finishPrologue();
  if (!appearance.ok) throw new Error(appearance.reason);
  const started = await appearance.stage.start(DEFAULT_WARDROBE);
  if (!started.ok) throw new Error(started.reason);
  expect(started.session.game.world.seed).toBe(first.stage.progress.market.seed);
  expect(store.current?.market).toEqual(first.stage.progress.market);

  const other = await beginChapter('다른 로컬 판', started.session.cursor(), onProblem, 'seeded-v2');
  if (!other.ok) throw new Error(other.reason);
  expect(other.session.game.world.seed).toMatch(/^life-v2:[0-9a-f]{32}:1$/);
  expect(other.session.game.world.seed).not.toBe(first.stage.progress.market.seed);
  expect(store.current?.market).toEqual(seededLifeMarketsV2(other.session.game.world.seed.split(':')[1]!)[0]);
  expect(store.current?.verification).toBeUndefined();

  const v3 = await beginChapter('v3 바로 시작', other.session.cursor(), onProblem, 'seeded-v3');
  if (!v3.ok) throw new Error(v3.reason);
  expect(store.current?.market).toEqual(seededLifeMarketsV3(v3.session.game.world.seed.split(':')[1]!)[0]);
});

it('바로 시작의 true는 구판과 같은 v1 시장을 저장하고 생략하면 고정 시장을 사용한다', async () => {
  const fixture = await beginChapter('비교 저장', null, onProblem, true);
  if (!fixture.ok) throw new Error(fixture.reason);
  const { seed } = fixture.session.game.world;
  expect(seed).toMatch(/^life-v1:[0-9a-f]{32}:1$/);
  expect(store.current?.market).toEqual(seededLifeMarkets(seed.split(':')[1]!)[0]);

  const old = await beginChapter('장 체험', fixture.session.cursor(), onProblem);
  if (!old.ok) throw new Error(old.reason);
  expect(old.session.game.world.seed).toBe(firstMarket.seed);
  expect(store.current?.market).toEqual(firstMarket);
});

it.each([lifeMarkets, recoveryLifeMarkets, seededLifeMarkets(runSeed)].map(sequence => ({ sequence })))(
  '이전 고정·생성 시세 저장과 다음 장을 처음 시장 계열로 계속 연다', async ({ sequence }) => {
    const market = sequence[0]!;
    const { world, entryDay } = openChapterMarket(market);
    const game = newGame('이전 판', market.entryDate, world);
    game.account.lifeEventAge = 29;
    const saved = createChapterProgress('old-save', { age: 29, target: 0, market }, game.account);
    store.current = Object.assign(saved, { facts: [], play: playState(game) });
    const resumed = await resumeChapterStage(onProblem, undefined, true);
    if (!resumed.ok || resumed.stage?.phase !== 'playing') throw new Error('이전 판 불러오기 실패');
    const expectedRumor = firstDayRumor(game);
    expect(expectedRumor).toBeDefined();
    expect(firstDayRumor(resumed.stage.game)).toEqual(expectedRumor);
    expect(resumed.stage.game.world.price('mirae-chips', { day: entryDay, minute: 570 }))
      .toBe(world.price('mirae-chips', { day: entryDay, minute: 570 }));
    resumed.stage.game.clock.game = { ...resumed.stage.game.life!.deadline };
    resumed.stage.game.clock.real = Date.now();
    const settled = await resumed.stage.advance();
    if (!settled.ok) throw new Error(settled.reason);
    const arrival = await enterNextAge(settled.stage);
    if (!arrival.ok) throw new Error(arrival.reason);
    expect(arrival.stage.progress.market).toEqual(sequence[1]);
  });

it('버전이 손상된 생성 시장은 이어하기에서 거부한다', () => {
  expect(() => loadChapterMarketFiles({ ...markets[0]!, dataVersion: 'unknown' })).toThrow('Unsupported market');
});

it('생성 35·45세 시장에서도 공개 시간과 주주 공시 일정이 이어진다', () => {
  const { world } = openChapterMarket(markets[1]!);
  const day = world.calendar.indexOf(shareholderDates.announcement.date);
  const at = { day, minute: shareholderDates.announcement.minute };
  const notice = chapterDayNews(world, day).find(item => item.id === `${SHAREHOLDER_TEMPLATE}:announcement`)!;
  expect(notice).toMatchObject({ stock: SHAREHOLDER_STOCK });
  expect(scheduledNotice(world, { day, item: notice }, { day, minute: at.minute - 1 })).toBeUndefined();
  const schedule = scheduledNotice(world, { day, item: notice }, at);
  expect(schedule).toMatchObject({ stock: SHAREHOLDER_STOCK, scheduled: shareholderDates.earnings });
  expect(scheduledAnnouncements(world, [notice.id], at)).toContainEqual({ schedule });
  const resultDay = world.calendar.indexOf(shareholderDates.earnings.date);
  expect(scheduledAnnouncements(world, [notice.id], { day: resultDay, minute: shareholderDates.earnings.minute }))
    .toContainEqual({ schedule, result: { day: resultDay, item: expect.objectContaining({ id: `${SHAREHOLDER_TEMPLATE}:earnings` }) } });
  expect(scheduledAnnouncements(world, [notice.id], { day: resultDay + 1, minute: 420 }, { stock: SHAREHOLDER_STOCK }))
    .not.toContainEqual({ schedule, result: { day: resultDay, item: expect.objectContaining({ id: `${SHAREHOLDER_TEMPLATE}:earnings` }) } });

  const next = openChapterMarket(markets[2]!).world;
  const comparison = chapterDayNews(next, next.calendar.indexOf(shareholderDates.comparison.date));
  expect(comparison).toContainEqual(expect.objectContaining({ id: `${SHAREHOLDER_TEMPLATE}:comparison`, stock: COMPARISON_STOCK }));
});

it('거래 종료 전 저장을 이어 열고 시간 점프 후 장부와 다음 장에 정산 결과를 남긴다', async () => {
  // life-v3에서 첫 장에 상장폐지가 있는 판 (19일째 장 마감 뒤)
  vi.mocked(enrollLife).mockResolvedValue({ ...enrollment, runSeed: '0000000000000000000000000000001e' });
  const intro = await beginChapterIntro('상장폐지 이어 하기', null, onProblem);
  if (!intro.ok) throw new Error(intro.reason);
  const appearance = await intro.stage.finishPrologue();
  if (!appearance.ok) throw new Error(appearance.reason);
  const started = await appearance.stage.start(DEFAULT_WARDROBE);
  if (!started.ok) throw new Error(started.reason);
  const game = started.session.game;
  const stock = 'geongangjeup-nara';
  const exit = delistedAt(game.world.seed, stock)!;
  expect(exit.day).toBe(19);
  const last = { ...exit, minute: exit.minute - 1 };
  game.clock.game = last;
  game.clock.real = Date.now();
  const trade = await game.commands!.trade({ side: 'buy', stock, qty: 2, pay: 'cash', at: last });
  if (!trade?.ok) throw new Error('마지막 매수 실패');

  const loaded = await resumeChapterStage(onProblem, undefined, true);
  if (!loaded.ok || loaded.stage?.phase !== 'playing') throw new Error('거래 직후 이어 하기 실패');
  expect(loaded.stage.game.account.holdings[stock]).toEqual({ qty: 2, avg: trade.price });
  loaded.stage.game.clock.game = { day: exit.day + 1, minute: 421 };
  loaded.stage.game.clock.real = Date.now();
  expect(await loaded.stage.flush()).toBe(true);

  const after = await resumeChapterStage(onProblem, undefined, true);
  if (!after.ok || after.stage?.phase !== 'playing') throw new Error('거래 종료 후 이어 하기 실패');
  expect(after.stage.game.account.holdings[stock]).toBeUndefined();
  expect(after.stage.game.account.ledger.filter(e => e.kind === 'delisting')).toEqual([
    { ...exit, kind: 'delisting', stock, qty: 2, amount: 0, price: 0, pnl: -trade.amount },
  ]);
  after.stage.game.clock.game = after.stage.game.life!.deadline;
  after.stage.game.clock.real = Date.now();
  const settled = await after.stage.advance();
  if (!settled.ok) throw new Error(settled.reason);
  const finished = settled.stage.progress;
  if (finished.phase !== 'choice') throw new Error('장 마감 저장 실패');
  expect(finished.settlement.quote.sales).toEqual([]);
  expect(settled.stage.progress.account.ledger.filter(e => e.kind === 'delisting')).toHaveLength(1);
  const arrival = await enterNextAge(settled.stage);
  if (!arrival.ok) throw new Error(arrival.reason);
  expect(arrival.stage.progress.history[0]?.realized).toBe(-trade.amount);
  expect(delistedAt(arrival.stage.world.seed, stock)).toEqual({ day: 0, minute: 420 });
});
