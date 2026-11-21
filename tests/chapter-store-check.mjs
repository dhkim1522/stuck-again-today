// node tests/chapter-store-check.mjs
// 임시 Chrome 프로필과 빈 페이지 두 탭에서 실제 IndexedDB를 검증한다.
import { createServer } from 'vite';
import { launch } from './lib/chrome.mjs';

const server = await createServer({
  mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 },
  plugins: [{ name: 'blank-test-page', configureServer(vite) {
    vite.middlewares.use('/blank', (_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Chapter store check</title>');
    });
  } }],
});
let chrome;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0] + 'blank';
  chrome = await launch({ port: 9376 });
  await chrome.goto(url, 100);
  const result = await chrome.send('Runtime.evaluate', {
    expression: '(' + exercise.toString() + ')()', awaitPromise: true, returnByValue: true, userGesture: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  console.log(result.result.value.join('\n'));
} finally {
  chrome?.close();
  await server.close();
}

async function exercise() {
  const checks = [];
  const check = (ok, what) => {
    if (!ok) throw new Error(what);
    checks.push(what);
  };
  const [engine, store, { World }, { newAccount }, { Calendar }] = await Promise.all([
    import('/src/engine/chapterProgress.ts'), import('/src/ui/chapterStore.ts'), import('/src/engine/world.ts'),
    import('/src/engine/player.ts'), import('/src/engine/calendar.ts'),
  ]);
  const tab = window.open('/blank', '_blank');
  if (!tab) throw new Error('두 번째 탭을 열 수 없습니다');
  await new Promise(resolve => { tab.onload = resolve; });
  const other = await tab.eval("import('/src/ui/chapterStore.ts')");
  localStorage.setItem('stuck-again-today', '기존 저장 원문');
  const setup = (entryDate, age, cash) => {
    const seed = 'test-' + age;
    const world = new World({ seed, calendar: new Calendar(entryDate, []) });
    const account = newAccount(world, entryDate);
    account.cash = account.base = cash;
    return { age, target: 1, market: { seed, startDate: entryDate, entryDate, dataVersion: 'test' },
      account, world, dataVersion: 'test' };
  };
  const first = setup('2026-01-12', 28, 5_900_000);
  first.account.at.minute = 600;
  const initial = engine.createChapterProgress('test-run', first, first.account);
  check((await store.loadChapter()).progress === null, '빈 슬롯 읽기');
  const creations = await Promise.all([store.saveChapter(null, initial), other.saveChapter(null, initial)]);
  check(creations.filter(x => x.ok).length === 1 && creations.filter(x => x.reason === 'conflict').length === 1, '두 탭에서 최초 생성 1회');
  const at = initial.account.at;
  const choice = engine.advanceChapter(initial, first, at).next;
  check((await store.saveChapter(engine.chapterCursor(initial), choice)).ok, '인생 선택 단계 저장');
  const loaded = (await other.loadChapter()).progress;
  check(loaded.phase === 'choice' && loaded.settlement.quote.cashAfter === 5_900_000, '다른 탭에서 정산 직후 복귀');
  const makeNext = cost => engine.chooseChapterLife(choice, { id: String(cost), cost }, cash => setup('2029-01-12', 31, cash)).next;
  const a = makeNext(1_500_000);
  const b = makeNext(0);
  const cursor = engine.chapterCursor(choice);
  for (const wrong of [{ runId: 'other' }, { revision: 0 }, { chapter: 2 }, { phase: 'playing' }]) {
    check((await store.saveChapter({ ...cursor, ...wrong }, a)).reason === 'conflict', '오래된 커서 거절 ' + Object.keys(wrong)[0]);
  }
  // put 요청 자체가 성공한 뒤 발생하는 중단도 성공으로 응답하면 안 된다.
  const put = IDBObjectStore.prototype.put;
  try {
    IDBObjectStore.prototype.put = function(...args) {
      const req = put.apply(this, args);
      req.onsuccess = () => this.transaction.abort();
      return req;
    };
    check((await store.saveChapter(cursor, a)).reason === 'storageFailure', 'put 뒤 트랜잭션 중단을 보고');
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  check((await store.loadChapter()).progress.phase === 'choice', '저장 실패 뒤 선택 대기 복귀');
  const rivals = await Promise.all([store.saveChapter(cursor, a), other.saveChapter(cursor, b)]);
  check(rivals.filter(x => x.ok).length === 1 && rivals.filter(x => x.reason === 'conflict').length === 1, '두 선택의 동시 확정 중 한 건만 반영');
  const winner = rivals[0].ok ? a : b;
  for (const db of [store, other]) {
    const saved = (await db.loadChapter()).progress;
    check(JSON.stringify(saved) === JSON.stringify(winner), '승자의 현금·선택 이력·도착 단계 재로드');
  }
  const started = engine.startArrivedChapter(winner).next;
  check((await store.saveChapter(engine.chapterCursor(winner), started)).ok, '도착 확인 저장');
  const playing = engine.updatePlayingAccount(started, started.account).next;
  check((await store.saveChapter(engine.chapterCursor(started), playing)).ok, '일반 플레이 저장');
  const replacement = { ...initial, runId: 'replacement' };
  const restarts = await Promise.all([
    store.saveChapter(engine.chapterCursor(playing), replacement, true),
    other.saveChapter(engine.chapterCursor(playing), { ...initial, runId: 'other-replacement' }, true),
  ]);
  check(restarts.filter(x => x.ok).length === 1 && restarts.filter(x => x.reason === 'conflict').length === 1,
    '기존 판을 본 두 탭에서 새로하기 한 번만 반영');
  const stale = engine.updatePlayingAccount(playing, playing.account).next;
  check((await store.saveChapter(engine.chapterCursor(playing), stale)).reason === 'conflict', '예전 판의 늦은 주문 저장 거절');
  check((await store.loadChapter()).progress.revision === 0, '새 판의 첫 순번 보존');
  check(localStorage.getItem('stuck-again-today') === '기존 저장 원문', '기존 저장 원문 보존');
  const { exerciseChapterPlay } = await import('/tests/lib/chapter-play.mjs');
  await exerciseChapterPlay(tab, check);

  const introApi = await import('/src/ui/chapterPlay.ts');
  const otherIntroApi = await tab.eval("import('/src/ui/chapterPlay.ts')");
  const beforeIntro = (await store.loadChapter()).progress;
  const fail = () => { throw new Error('검수용 판을 저장할 수 없어요.'); };
  await introApi.beginChapterIntro('새 직장인', engine.chapterCursor(beforeIntro), fail);
  const prologue = (await introApi.resumeChapterStage(fail)).stage;
  const otherPrologue = (await otherIntroApi.resumeChapterStage(fail)).stage;
  check(prologue.progress.phase === 'prologue' && prologue.name === '새 직장인', '시작 직후 프롤로그 복귀');
  const appearance = { hair: 'short', face: 'rounded' };
  check((await prologue.start(appearance)).reason === 'invalidProgress', '프롤로그에서 첫날로 직접 들어가기 거절');
  const finishes = await Promise.all([prologue.finishPrologue(), otherPrologue.finishPrologue()]);
  check(finishes.filter(x => x.ok).length === 1 && finishes.filter(x => x.reason === 'conflict').length === 1,
    '두 탭의 프롤로그 완료 중 한 건만 반영');
  const setupStage = (await introApi.resumeChapterStage(fail)).stage;
  const otherSetup = (await otherIntroApi.resumeChapterStage(fail)).stage;
  check(setupStage.progress.phase === 'appearance' && setupStage.progress.account.ledger.length === 0 &&
    setupStage.progress.account.cash === setupStage.progress.startCash, '외형 단계 복귀와 첫날 전 생활비 미차감');
  try {
    IDBObjectStore.prototype.put = function(...args) {
      const req = put.apply(this, args);
      req.onsuccess = () => this.transaction.abort();
      return req;
    };
    check((await setupStage.start(appearance)).reason === 'storageFailure', '외형 저장 트랜잭션 실패를 보고');
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  check((await store.loadChapter()).progress.phase === 'appearance', '외형 저장 실패에도 외형 단계 보존');
  const submissions = await Promise.all([setupStage.start(appearance), otherSetup.start({ hair: 'natural', face: 'basic' })]);
  const winningSession = submissions.find(x => x.ok)?.session;
  check(!!winningSession && submissions.filter(x => x.reason === 'conflict').length === 1, '외형 재시도와 두 탭 선택 중 한 건만 반영');
  const firstMorning = (await introApi.resumeChapterStage(fail)).stage;
  check(firstMorning.phase === 'playing' && firstMorning.game.clock.game.minute === 420 && firstMorning.game.account.ledger.length === 0 &&
    JSON.stringify(firstMorning.game.appearance) === JSON.stringify(winningSession.game.appearance), '저장된 외형과 07:00 첫날 복귀');

  const rawPut = value => new Promise((resolve, reject) => {
    const r = indexedDB.open('stuck-again-today-chapters', 1);
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('progress', 'readwrite');
      tx.objectStore('progress').put(value, 'current');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
  const previousAppearance = { hair: 'wavy', face: 'glasses' };
  const saved = (await store.loadChapter()).progress;
  await rawPut({ ...saved, appearance: previousAppearance });
  const migrated = await introApi.resumeChapterStage(fail);
  check(migrated.ok && migrated.stage?.phase === 'playing' &&
    migrated.stage.game.appearance?.hair === 'wavy' && migrated.stage.game.appearance.face === 'rounded',
    '이전 안경 얼굴로 저장한 판에서 머리 모양을 보존하고 둥근 얼굴 표시');
  check((await store.loadChapter()).progress.appearance.face === 'glasses', '읽기만 할 때 기존 저장 보존');
  check(await migrated.stage.game.persist(), '둥근 얼굴로 다음 플레이 저장');
  check((await store.loadChapter()).progress.appearance.face === 'rounded', '새 저장에는 둥근 얼굴 ID 기록');

  for (const [value, reason] of [[{ version: 99 }, 'unsupportedVersion'], [undefined, 'corrupt']]) {
    await rawPut(value);
    check((await store.loadChapter()).reason === reason && (await store.saveChapter(null, initial)).reason === reason,
      '기존 슬롯 보존 ' + reason);
  }
  await new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 2);
    open.onsuccess = () => { open.result.close(); resolve(); };
    open.onerror = () => reject(open.error);
  });
  check((await store.loadChapter()).reason === 'unsupportedVersion', '상위 DB 버전 보존');
  Object.defineProperty(tab, 'indexedDB', { configurable: true, value: undefined });
  check((await other.loadChapter()).reason === 'unavailable', '브라우저 저장 미지원 표시');
  tab.close();
  return checks;
}
