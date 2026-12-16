import { beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_WARDROBE } from '../data/characterAppearance.ts';
import { firstMarket, lifeMarkets, recoveryLifeMarkets, seededLifeMarkets } from '../data/lifeMarkets.ts';
import { COMPARISON_STOCK, SHAREHOLDER_STOCK, SHAREHOLDER_TEMPLATE, shareholderDates } from '../data/shareholderStory.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { chapterCursor, createChapterProgress, restoreChapterProgress, type ChapterProgress } from '../engine/chapterProgress.ts';
import { chapterDayNews } from '../engine/shareholderStory.ts';
import { enrollLife } from '../net/lifeVerification.ts';
import { loadChapterMarketFiles } from './chapterMarketFiles.ts';
import { missedAnnouncements, scheduledAnnouncements, scheduledNotice } from './scheduledCompanyNews.ts';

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
const markets = seededLifeMarkets(runSeed);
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

it('서버 연결이 없으면 매번 독립된 로컬 생성 시장을 사용하고 구판은 고정 시장을 사용한다', async () => {
  const first = await beginChapterIntro('로컬 판', null, onProblem);
  if (!first.ok) throw new Error(first.reason);
  expect(first.stage.progress.market.seed).toMatch(/^life-v1:[0-9a-f]{32}:1$/);
  expect(first.stage.progress.verification).toBeUndefined();
  const other = await beginChapter('다른 로컬 판', chapterCursor(first.stage.progress), onProblem, true);
  if (!other.ok) throw new Error(other.reason);
  expect(other.session.game.world.seed).toMatch(/^life-v1:[0-9a-f]{32}:1$/);
  expect(other.session.game.world.seed).not.toBe(first.stage.progress.market.seed);
  expect(store.current?.verification).toBeUndefined();

  const old = await beginChapter('장 체험', other.session.cursor(), onProblem);
  if (!old.ok) throw new Error(old.reason);
  expect(old.session.game.world.seed).toBe(firstMarket.seed);
  expect(store.current?.market).toEqual(firstMarket);
});

it.each([{ sequence: lifeMarkets }, { sequence: recoveryLifeMarkets }])('이전 고정 시세 저장과 다음 장을 처음 시장 계열로 계속 연다', async ({ sequence }) => {
  const market = sequence[0]!;
  const { world, entryDay } = openChapterMarket(market);
  const game = newGame('이전 판', market.entryDate, world);
  game.account.lifeEventAge = 29;
  const saved = createChapterProgress('old-save', { age: 29, target: 0, market }, game.account);
  store.current = Object.assign(saved, { facts: [], play: playState(game) });
  const resumed = await resumeChapterStage(onProblem, undefined, true);
  if (!resumed.ok || resumed.stage?.phase !== 'playing') throw new Error('이전 판 불러오기 실패');
  expect(firstDayRumor(resumed.stage.game)?.item).toMatchObject({ stock: 'mirae-chips', template: 'memory-supply' });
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
  expect(missedAnnouncements(world, [], { day: resultDay + 1, minute: 420 }))
    .toContainEqual({ day: resultDay, item: expect.objectContaining({ id: `${SHAREHOLDER_TEMPLATE}:earnings` }) });

  const next = openChapterMarket(markets[2]!).world;
  const comparison = chapterDayNews(next, next.calendar.indexOf(shareholderDates.comparison.date));
  expect(comparison).toContainEqual(expect.objectContaining({ id: `${SHAREHOLDER_TEMPLATE}:comparison`, stock: COMPARISON_STOCK }));
});
