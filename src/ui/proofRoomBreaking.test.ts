import { afterEach, expect, it, vi } from 'vitest';
import { proofRoomEvent, seededLifeMarketsV3 } from '../data/lifeMarkets.ts';
import { PROOF_ROOM_ID, PROOF_ROOM_RULES } from '../data/lifeV3/proofRoom.ts';
import { TIME } from '../data/time.ts';
import { chapterDeadline } from '../engine/chapterLife.ts';
import { openChapterMarket } from '../engine/chapterMarket.ts';
import { realMsToGameMinutes } from '../engine/clock.ts';
import { fingerprintRunSeed } from '../tools/market-fingerprint.ts';
import type { NewsEntry } from './news.ts';

vi.stubGlobal('location', { hash: '' });
const { goToWork, newGame, now } = await import('./game.ts');
const { newsBetween } = await import('./news.ts');
const { canOpenChapterBreaking, inChapterBreakingQueue, recordChapterBreaking } = await import('./chapterBreaking.ts');

afterEach(() => { vi.useRealTimers(); });

const ARREST = PROOF_ROOM_RULES.news.scam.find(item => item.stage === 'arrest')!;
const P8_CARD = 8 * 60 + 30;

/**
 * 06-15 07:00에 눈떠 바로 「출근하기」를 누르고, 08:00부터 시계를 1분씩 흘린다.
 * App.tsx의 소식 흐름(건너뛴 출근길은 뉴스 탭에만, 그 뒤 1분마다 newsBetween → 대기열 → 자리가 나면 연다)을 실제 함수로 따른다.
 */
function commuteThenWatch(run: number) {
  const seed = fingerprintRunSeed(run);
  const event = proofRoomEvent(seed)!;
  const market = seededLifeMarketsV3(seed)[0]!;
  const { world, entryDay } = openChapterMarket(market);
  const game = newGame('검수', market.entryDate, world);
  game.life = { age: 29, chapter: 1, startCash: 5_000_000,
    deadline: chapterDeadline(world.calendar, entryDay), facts: [], commit: async () => false };
  const day = world.calendar.indexOf(ARREST.date);
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 5, 15, 7));
  game.clock = { ...game.clock, game: { day, minute: TIME.wakeMinute }, real: Date.now() };
  goToWork(game);
  let watched = now(game);
  expect(watched).toEqual({ day, minute: TIME.preOpen });
  const msPerMinute = 1 / realMsToGameMinutes(1, game.clock.speed, game.clock.msPerMinute);
  const queue = new Map<string, NewsEntry>();
  const opened: { id: string; minute: number }[] = [];
  let queuedAt: number | undefined;
  let arrestId: string | undefined;
  while (watched.minute < P8_CARD) {
    vi.advanceTimersByTime(msPerMinute);
    const t = now(game);
    expect(t.minute - watched.minute).toBeLessThanOrEqual(10); // 건너뛴 것으로 보지 않는다
    for (const entry of newsBetween(watched, t, world)) if (!game.seen.includes(entry.item.id)) queue.set(entry.item.id, entry);
    watched = t;
    const arrest = [...queue.values()].find(entry => entry.item.template === PROOF_ROOM_ID && entry.item.stage === 'arrest');
    if (queuedAt === undefined && arrest && inChapterBreakingQueue(game, arrest, t)) { queuedAt = t.minute; arrestId = arrest.item.id; }
    if (!canOpenChapterBreaking(game, t)) continue;
    const due = [...queue.values()].filter(entry => inChapterBreakingQueue(game, entry, t));
    if (!due.length) continue;
    expect(recordChapterBreaking(game, due[0]!, t)).toBe(true);
    game.seen.push(due[0]!.item.id);
    queue.delete(due[0]!.item.id);
    opened.push({ id: due[0]!.item.id, minute: t.minute });
  }
  return { event, opened, queuedAt, arrestId };
}

it('06-15 검거 기사는 출근 뒤 08:10에 속보 대기열에 들어가 그 분에 열린다', () => {
  expect(ARREST.minute).toBe(8 * 60 + 10);
  // 판 0~15의 사기 판. 판 1은 08:09 다른 기사가 먼저 자리를 써서 아래에서 따로 본다
  const runs = Array.from({ length: 16 }, (_, run) => run).filter(run => run !== 1 && proofRoomEvent(fingerprintRunSeed(run))!.kind === 'scam');
  expect(runs.length).toBeGreaterThan(5);
  for (const run of runs) {
    const { opened, queuedAt, arrestId } = commuteThenWatch(run);
    expect(queuedAt, `판 ${run}`).toBe(ARREST.minute);
    expect(opened[0], `판 ${run}`).toEqual({ id: arrestId, minute: ARREST.minute });
  }
});

it('08:01~08:10에 다른 기사가 먼저 속보 자리를 쓰면, 검거 기사는 남은 자리로 08:30 카드 전에 열린다', () => {
  // 판 1: 08:09 다른 회사 공시가 첫 자리를 쓴다. 남은 자리는 그날 첫 머리기사(검거)에 남겨 15분 뒤에 연다
  const { event, opened, queuedAt, arrestId } = commuteThenWatch(1);
  expect(event.kind).toBe('scam');
  expect(opened.map(item => item.minute)).toEqual([8 * 60 + 9, 8 * 60 + 24]);
  expect(opened[1]!.id).toBe(arrestId);
  expect(queuedAt).toBe(ARREST.minute);
});
