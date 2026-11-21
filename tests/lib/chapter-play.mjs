import { beginChapter, resumeChapterStage } from '/src/ui/chapterPlay.ts';
import { loadChapter } from '/src/ui/chapterStore.ts';
import { chapterCursor } from '/src/engine/chapterProgress.ts';
import { openChapterMarket, prepareChapterCheckpoints } from '/src/engine/chapterMarket.ts';
import { chapterMarketVersion } from '/src/engine/checkpoints.ts';
import { buy, CHAPTER_TRADE_RULES, livingCosts, newAccount, sceneVariants } from '/src/engine/player.ts';
import { HOLIDAYS } from '/src/data/holidays.ts';
import { now, save, tick } from '/src/ui/game.ts';

function clock(game, day, minute) {
  game.clock.game = { day, minute };
  game.clock.real = Date.now();
}

async function abortWrite(action) {
  const put = IDBObjectStore.prototype.put;
  try {
    IDBObjectStore.prototype.put = function(...args) {
      const request = put.apply(this, args);
      request.onsuccess = () => this.transaction.abort();
      return request;
    };
    return await action();
  } finally {
    IDBObjectStore.prototype.put = put;
  }
}

export async function exerciseChapterPlay(tab, check) {
  const seed = 'live';
  const startDate = '2026-01-02';
  const market = { seed, startDate, entryDate: '2029-01-12', dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS) };
  const checkpoints = prepareChapterCheckpoints(market, HOLIDAYS);
  const files = () => ({ holidays: HOLIDAYS, checkpoints });
  const fail = reason => { throw new Error(reason); };
  for (const cost of [0, 1_500_000]) {
    const choice = { id: cost ? 'two' : 'one', cost };
    const previous = (await loadChapter()).progress;
    const { session } = await beginChapter('챕터 검수', chapterCursor(previous), fail);
    const { game } = session;
    const first = game.account.startDay;
    clock(game, first, 570);
    const order = buy(game.account, game.world, now(game), 'mirae-chips', 30, 'cash', CHAPTER_TRADE_RULES);
    check(order.ok && order.price === 40_350, '1월 12일 09:30 미래칩스 30주 주문');
    check((await session.advance()).reason === 'belowTarget', '장중 현재가 기준 목표 미달');
    clock(game, first, 1200);
    check((await session.advance()).reason === 'belowTarget', '첫날 목표 미달 후 30주 유지');
    clock(game, first + 1, 1200);
    const original = JSON.stringify(game.account);
    const stored = await loadChapter();
    const status = await session.status();
    check(status.ok && status.date === '2026-01-13' && status.at.day === first + 1 && Math.floor(status.at.minute) === 1200 &&
      status.target === 5_020_000 && status.netWorth === 5_052_000 && status.settlement.ok && status.settlement.cashAfter === 5_052_000,
      '시간 정산 전 계좌로 1월 13일 20시 순자산 5,052,000원과 현재가 정리 후 5,052,000원 조회');
    check(JSON.stringify(game.account) === original && JSON.stringify(await loadChapter()) === JSON.stringify(stored),
      '조회 후 플레이 중인 계좌와 IndexedDB 원문 유지');
    tick(game);
    game.note = { tab: 'dex', diary: first };
    game.guide.seen.push('example');
    game.seen.push('old-news');
    const writing = save(game);
    check(await writing, '전환 전에 진행 중인 저장 완료');
    check((await abortWrite(() => session.advance())).reason === 'storageFailure' &&
      (await loadChapter()).progress.account.holdings['mirae-chips'].qty === 30, '정산 저장 실패 뒤 보유 주식과 재시도 유지');
    const rival = await tab.eval("(async () => { const api = await import('/src/ui/chapterPlay.ts'); const session = (await api.resumeChapterStage(() => {})).stage; return () => session.advance(); })()");
    const confirmed = session.advance();
    const afterConfirm = session.status();
    const late = save(game);
    check((await confirmed).ok && !await late && (await rival()).reason === 'conflict', '정산 성공 뒤 구 탭의 저장과 다른 탭의 정산 거절');
    check((await afterConfirm).reason === 'wrongPhase', '확정 뒤 대기 중인 조회는 전환 상태 반영');
    const selection = (await resumeChapterStage(fail)).stage;
    check(selection.phase === 'choice' && selection.progress.settlement.quote.cashAfter === 5_052_000, '재접속 시 주거 선택에서 복귀');
    const initialize = cash => {
      const opened = openChapterMarket(market, HOLIDAYS, checkpoints);
      const account = newAccount(opened.world, market.entryDate);
      account.cash = account.base = cash;
      account.forks = [{ id: 'move-tworoom', day: account.startDay, pending: false, choice: cost ? 'yes' : 'no' }];
      return { ...opened, market, account, age: 31, target: 10_000_000 };
    };
    const choose = () => selection.choose(choice, initialize);
    check((await abortWrite(choose)).reason === 'storageFailure' && (await loadChapter()).progress.phase === 'choice', '이사 비용 저장 실패 후 재선택');
    check((await choose()).ok && (await choose()).reason === 'conflict', '한 선택 비용만 적용');
    const arrival = (await resumeChapterStage(fail, files)).stage;
    const p = arrival.progress;
    check(arrival.phase === 'arrival' && p.history.length === 1 && p.history[0].realized === 102_000 &&
      p.account.cash === 5_052_000 - cost && p.account.ledger.length === 0 &&
      livingCosts(p.account).rent === (cost ? 850_000 : 650_000) && sceneVariants(p.account).home === (cost ? 'tworoom' : undefined),
      choice.id + ' 도착 단계에서 집·월세·정산 이력 보존');
    check((await abortWrite(() => arrival.start())).reason === 'storageFailure' && (await loadChapter()).progress.phase === 'arrival',
      '첫 아침 저장 실패 뒤 도착에서 다시 시작');
    const realNow = Date.now;
    let started;
    try {
      Date.now = () => realNow() + 86_400_000;
      started = await arrival.start();
      const next = started.session.game;
      check(next.clock.game.minute === 420 && Math.floor(now(next).minute) === 420 &&
        now(next).day === next.account.startDay && next.account.cash === 5_027_000 - cost &&
        next.account.ledger.filter(e => e.kind === 'living').length === 1, choice.id + ' 소개 체류 후 첫날 07:00 생활비 1회');
    } finally { Date.now = realNow; }
    const next = started.session.game;
    check(next.name === game.name && next.guide.seen.includes('example') && !next.seen.includes('old-news') &&
      next.note.tab === 'dex' && next.note.diary === -1 && !next.lastSeen, '공통 기록 유지 및 지난 장의 날짜별 상태 초기화');
    clock(next, next.account.startDay, 570);
    const nextOrder = buy(next.account, next.world, now(next), 'hanbit-semi', 1, 'cash', CHAPTER_TRADE_RULES);
    check(nextOrder.ok && await save(next) && !await save(game), '새 시장의 첫 일반 매수 저장');
    const resumed = (await resumeChapterStage(fail, files)).stage;
    check(resumed.phase === 'playing' && resumed.game.account.holdings['hanbit-semi'].qty === 1 &&
      resumed.game.account.cash === 5_027_000 - cost - nextOrder.price &&
      resumed.game.world.calendar.dateOf(now(resumed.game).day) === market.entryDate, '2029년 주문 재접속과 계좌 확인');
  }
  check(localStorage.getItem('stuck-again-today') === '기존 저장 원문', '장 전환 양쪽 경로 이후 기존 게임 저장 보존');
}
