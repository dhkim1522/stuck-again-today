// node tests/chapter-store-check.mjs
// 임시 Chrome 프로필과 빈 페이지 두 탭에서 실제 IndexedDB를 검증한다.
import { createServer } from 'vite';
import { launch } from './lib/chrome.mjs';

const serve = define => createServer({
  mode: 'chapters', logLevel: 'error', server: { host: '127.0.0.1', port: 0 }, define,
  plugins: [{ name: 'blank-test-page', configureServer(vite) {
    vite.middlewares.use('/blank', (_req, res) => {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><title>Chapter store check</title>');
    });
  } }],
});
// 제품은 서버를 껐다. 이전에 서버에 등록한 판의 저장 규칙은 단위 검사처럼 서버를 켠 판에서 확인하고,
// 서버를 끈 판은 따로 띄워 보낼 곳 없는 입력이 쌓이지 않는지 본다.
const passes = [[{ 'import.meta.env.VITEST': '"true"' }, exercise], [undefined, offline]];
let chrome;
try {
  chrome = await launch({ port: 9376 });
  for (const [define, run] of passes) {
    const server = await serve(define);
    try {
      await server.listen();
      await chrome.goto(server.resolvedUrls.local[0] + 'blank', 100);
      const result = await chrome.send('Runtime.evaluate', {
        expression: '(' + run.toString() + ')()', awaitPromise: true, returnByValue: true, userGesture: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      console.log(result.result.value.join('\n'));
    } finally {
      await server.close();
    }
  }
} finally {
  chrome?.close();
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

  const rawTransaction = (readwrite, action) => new Promise((resolve, reject) => {
    const r = indexedDB.open('stuck-again-today-chapters', 1);
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('progress', readwrite ? 'readwrite' : 'readonly');
      const request = action(tx.objectStore('progress'));
      tx.oncomplete = () => { db.close(); resolve(request?.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
  const rawPut = (value, key = 'current') => rawTransaction(true, object => object.put(value, key));
  const rawGet = key => rawTransaction(false, object => object.get(key));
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

  const { DEFAULT_WARDROBE } = await import('/src/data/characterAppearance.ts');
  const wardrobe = { hair: 'brown', outfit: 'suit', bottom: 'chinos', accessory: 'scarf' };
  const game = migrated.stage.game;
  const beforeWardrobe = (await store.loadChapter()).progress;
  const sameStyle = (value, style = wardrobe) =>
    value?.hair === style.hair && value.outfit === style.outfit && value.bottom === style.bottom && value.accessory === style.accessory;
  check(sameStyle(game.wardrobe, DEFAULT_WARDROBE), '이전 외형 저장에서 네 부위의 기본 차림 표시');

  for (const [outfit, bottom] of [['puffer', 'jeans'], ['suit', 'slacks'], ['cardigan', 'jeans']]) {
    const legacyWardrobe = { outfit, accessory: 'scarf' };
    await rawPut({ ...beforeWardrobe, wardrobe: legacyWardrobe });
    const restored = (await other.loadChapter()).progress;
    check(sameStyle(restored.wardrobe, { ...legacyWardrobe, hair: 'black', bottom }) &&
      restored.revision === beforeWardrobe.revision &&
      !Object.hasOwn((await rawGet('current')).wardrobe, 'hair'),
      '옛 옷의 바지 색과 액세서리를 원본 쓰기 없이 복원 · ' + outfit);
  }
  const legacyResume = await introApi.resumeChapterStage(fail);
  check(await legacyResume.stage.game.persist() && sameStyle((await rawGet('current')).wardrobe,
    { hair: 'black', outfit: 'cardigan', bottom: 'jeans', accessory: 'scarf' }), '다음 쓰기에 네 부위의 옷차림을 함께 저장');
  await rawPut({ ...beforeWardrobe, wardrobe: { ...wardrobe, bottom: 'invalid' } });
  check((await store.loadChapter()).reason === 'corrupt', '새 저장에 들어간 잘못된 옷 품목 거절');
  await rawPut(beforeWardrobe);
  try {
    IDBObjectStore.prototype.put = function(...args) {
      const req = put.apply(this, args);
      req.onsuccess = () => this.transaction.abort();
      return req;
    };
    check(!await game.commands.wear(wardrobe) && !sameStyle(game.wardrobe) &&
      !(await store.loadChapter()).progress.wardrobe, '착용 저장 실패 뒤 기존 옷 유지');
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  check(await game.commands.wear(wardrobe) && sameStyle(game.wardrobe), '옷장 그대로 다시 입기 성공');
  const afterWardrobe = (await store.loadChapter()).progress;
  check(afterWardrobe.revision === beforeWardrobe.revision + 1 &&
    JSON.stringify(afterWardrobe.account) === JSON.stringify(beforeWardrobe.account) &&
    JSON.stringify(afterWardrobe.play) === JSON.stringify(beforeWardrobe.play) &&
    JSON.stringify(afterWardrobe.verification) === JSON.stringify(beforeWardrobe.verification),
    '착용만 저장하고 계좌·시계·랭킹 검증 입력을 보존');
  const resumedWardrobe = await otherIntroApi.resumeChapterStage(fail);
  check(sameStyle(resumedWardrobe.stage.game.wardrobe), '다른 탭에서 선택한 옷으로 이어하기');
  const conflicts = [];
  const concurrent = await introApi.resumeChapterStage(reason => conflicts.push(reason));
  const competing = await otherIntroApi.resumeChapterStage(reason => conflicts.push(reason));
  const changes = await Promise.all([
    concurrent.stage.game.commands.wear({ ...wardrobe, hair: 'black' }),
    competing.stage.game.commands.wear({ ...wardrobe, bottom: 'jeans' }),
  ]);
  check(changes.filter(Boolean).length === 1 && conflicts.join() === 'conflict', '두 탭에서 갈아입기 중 한 건만 저장');
  const latest = (await store.loadChapter()).progress;
  const restart = await introApi.beginChapterIntro('다시 시작', engine.chapterCursor(latest), fail);
  const setupAgain = (await restart.stage.finishPrologue()).stage;
  check(!setupAgain.progress.wardrobe && !setupAgain.progress.appearance, '새 게임에 이전 판의 옷과 외형을 물려주지 않음');
  const dressedStart = await setupAgain.start(wardrobe);
  check(dressedStart.ok && sameStyle(dressedStart.session.game.wardrobe) &&
    sameStyle((await store.loadChapter()).progress.wardrobe), '새 게임의 첫 옷차림을 시작과 함께 저장');

  const { LIFE_AGES, completedLife } = await import('/src/engine/chapterLife.ts');
  const dates = ['2026-01-12', '2027-01-12', '2028-01-12', '2029-01-12', '2030-01-14'];
  const testMarket = (index, cash) => setup(dates[index], LIFE_AGES[index], cash);
  let market = testMarket(0, 5_000_000);
  let current = engine.createChapterProgress('claim-test', market, market.account);
  let finish;
  for (const index of LIFE_AGES.keys()) {
    finish = engine.advanceChapter(current, market, { day: market.account.startDay, minute: 420 }).next;
    if (index === LIFE_AGES.length - 1) break;
    const arrival = engine.chooseChapterLife(finish, { id: 'next', cost: 0 }, cash => {
      market = testMarket(index + 1, cash);
      return market;
    }).next;
    current = engine.startArrivedChapter(arrival).next;
  }
  const testProof = 'test-proof-for-separate-claim-record';
  const finishToken = 'test-member-session-at-finish';
  const { lifeRankSession } = await import('/src/net/lifeVerification.ts');
  const finishSession = await lifeRankSession(finishToken);
  const otherSession = await lifeRankSession('different-member-session');
  const play = { name: '완주 검수' };
  const playingLife = { ...current, facts: [], play, verification: { token: testProof, seq: 0 } };
  const completed = { ...finish, facts: [], play, verification: { token: testProof, seq: 0 } };
  await rawPut(playingLife);
  try {
    IDBObjectStore.prototype.put = function(value, key) {
      const req = put.call(this, value, key);
      if (Array.isArray(key) && key[0] === 'claim-proof') req.onsuccess = () => this.transaction.abort();
      return req;
    };
    check((await store.saveChapter(engine.chapterCursor(playingLife), completed, false, undefined, finishToken)).reason === 'storageFailure' &&
      (await store.loadChapter()).progress.phase === 'playing' && !(await rawGet(['completed', completed.runId])) &&
      !(await store.loadPendingLifeRanks(finishSession)).length,
      '완주 확인 자료 저장 중단 시 결산과 완주 기록, 랭킹 요청을 함께 되돌림');
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  check((await store.saveChapter(engine.chapterCursor(playingLife), completed, false, undefined, finishToken)).ok &&
    (await rawGet(['claim-proof', completed.runId])) === testProof &&
    !JSON.stringify(await store.loadCompletedLives()).includes(testProof), '완주 기록과 확인 자료를 별도 키에 함께 저장');
  check((await store.saveChapter(engine.chapterCursor(completed), { ...initial, runId: 'later-run' }, true)).ok &&
    (await other.loadLifeClaimProof(completed.runId)).token === testProof, '새 판 시작 뒤 다른 탭에서 지난 완주 확인 자료 읽기');
  const intents = await other.loadPendingLifeRanks(finishSession);
  check(intents.length === 1 && intents[0].runId === completed.runId && intents[0].source === 'finish' &&
    !(await other.loadPendingLifeRanks(otherSession)).length && !(await other.bindGuestLifeRank(completed.runId, otherSession)) &&
    !JSON.stringify(await rawGet(['rank-intent', completed.runId])).includes(finishToken),
    '새 판과 다른 탭에서도 완주 당시 세션만 랭킹 요청 재개');
  await other.closeLifeRank(intents[0]);
  check(!(await store.loadPendingLifeRanks(finishSession)).length && (await store.loadLifeClaimProof(completed.runId)).rankBound,
    '등록 종료 후 대기열에서 빠지고 다른 계정에 다시 연결되지 않음');
  await store.rememberLifeClaim(completed.runId, 42);
  check((await other.loadLifeClaimProof(completed.runId)).claimedBy === 42, '다른 탭에서 서버 보관 확인 계정 복원');

  const oldComplete = { ...completed, runId: 'saved-by-old-version' };
  await rawPut(oldComplete);
  await rawPut(completedLife(oldComplete, play.name), ['completed', oldComplete.runId]);
  check((await store.loadLifeClaimProof(oldComplete.runId)).token === testProof &&
    (await rawGet(['claim-proof', oldComplete.runId])) === testProof, '이전 버전의 현재 완주 기록을 읽을 때 확인 자료 보존');
  const bound = await Promise.all([
    store.bindGuestLifeRank(oldComplete.runId, finishSession), other.bindGuestLifeRank(oldComplete.runId, otherSession),
  ]);
  check(bound.filter(Boolean).length === 1 &&
    (await store.loadPendingLifeRanks(finishSession)).length + (await store.loadPendingLifeRanks(otherSession)).length === 1,
    '두 탭에서 같은 게스트 기록을 동시에 선택해도 세션 하나만 연결');

  const previousComplete = { ...oldComplete, runId: 'replaced-old-record' };
  await rawPut(previousComplete);
  await rawPut(completedLife(previousComplete, play.name), ['completed', previousComplete.runId]);
  check((await store.saveChapter(engine.chapterCursor(previousComplete), { ...initial, runId: 'newest-run' }, true)).ok &&
    (await store.loadLifeClaimProof(previousComplete.runId)).token === testProof, '읽기 전에 이전 버전 완주를 교체해도 확인 자료 보존');

  const historical = { ...oldComplete, runId: 'displaced-verification-queue' };
  await rawPut(completedLife(historical, play.name), ['completed', historical.runId]);
  check(!await store.loadLifeClaimProof(historical.runId), '확인 자료가 없는 지난 완주 기록은 기기에 보관');
  await rawPut({ runId: historical.runId, token: testProof, seq: 1 }, ['input', historical.runId, 1]);
  check((await store.loadLifeClaimProof(historical.runId)).token === testProof, '지난 완주 기록의 대기 입력에서 확인 자료 복원');
  const fetchReal = window.fetch;
  try {
    window.fetch = async () => new Response(JSON.stringify({ error: 'conflict' }), { status: 409 });
    store.flushLifeInputs();
    for (let i = 0; i < 100 && !await rawGet(['unverified', historical.runId]); i++) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    check(await rawGet(['unverified', historical.runId]) && !await store.loadLifeClaimProof(historical.runId) &&
      (await store.loadCompletedLives()).some(row => row.runId === historical.runId),
      '확인 거절된 기록은 보관할 수 없으며 결산은 기기에서 열림');
  } finally {
    window.fetch = fetchReal;
  }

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

async function offline() {
  const checks = [];
  const check = (ok, what) => {
    if (!ok) throw new Error(what);
    checks.push(what);
  };
  const requests = [];
  const fetchReal = window.fetch;
  window.fetch = (input, init) => {
    requests.push(String(input?.url ?? input));
    return fetchReal(input, init);
  };
  const [engine, store, { World }, { newAccount }, { Calendar }, { LIFE_AGES }, { lifeServerUrl }] = await Promise.all([
    import('/src/engine/chapterProgress.ts'), import('/src/ui/chapterStore.ts'), import('/src/engine/world.ts'),
    import('/src/engine/player.ts'), import('/src/engine/calendar.ts'), import('/src/engine/chapterLife.ts'),
    import('/src/net/lifeVerification.ts'),
  ]);
  check(lifeServerUrl() === '', '제품 빌드는 로컬 주소에서도 서버를 끔');
  const keys = () => new Promise((resolve, reject) => {
    const r = indexedDB.open('stuck-again-today-chapters', 1);
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const tx = r.result.transaction('progress');
      const request = tx.objectStore('progress').getAllKeys();
      tx.oncomplete = () => { r.result.close(); resolve(request.result); };
    };
  });
  const setup = (entryDate, age, cash) => {
    const seed = 'off-' + age;
    const world = new World({ seed, calendar: new Calendar(entryDate, []) });
    const account = newAccount(world, entryDate);
    account.cash = account.base = cash;
    return { age, target: 1, market: { seed, startDate: entryDate, entryDate, dataVersion: 'test' },
      account, world, dataVersion: 'test' };
  };
  const dates = ['2026-01-12', '2027-01-12', '2028-01-12', '2029-01-12', '2030-01-14'];
  let market = setup(dates[0], LIFE_AGES[0], 5_000_000);
  // 서버에 등록했던 판: 확인 자료와 순번을 가진 채 이어 간다.
  const play = { name: '기기 완주' };
  const verification = { token: 'enrolled-before-single-player', seq: 3 };
  let current = { ...engine.createChapterProgress('offline-run', market, market.account), play, verification };
  check((await store.saveChapter(null, current)).ok, '서버에 등록했던 판을 기기에 저장');
  let saved = 0;
  for (const index of LIFE_AGES.keys()) {
    const p = (await store.loadChapter()).progress;
    const upgraded = engine.updatePlayingAccount(p, p.account).next;
    check((await store.saveChapter(engine.chapterCursor(p), upgraded, false, { kind: 'speed', at: p.account.at, speed: 2 })).ok,
      LIFE_AGES[index] + '세 입력을 남긴 저장 성공');
    saved++;
    const before = (await store.loadChapter()).progress;
    const advanced = engine.advanceChapter(before, market, { day: market.account.startDay, minute: 420 });
    check(advanced.ok, LIFE_AGES[index] + '세 결산 준비 ' + (advanced.reason ?? ''));
    const finish = { ...advanced.next, play };
    if (index === LIFE_AGES.length - 1) {
      // 완주 기록은 생활 기록이 있는 판에서만 만든다. 1년 시장을 돌리지 않으려고 마지막 결산에만 붙인다.
      const settled = await store.saveChapter(engine.chapterCursor(before), { ...finish, facts: [] });
      check(settled.ok, '67세 결산 저장 ' + (settled.reason ?? ''));
      break;
    }
    const settled = await store.saveChapter(engine.chapterCursor(before), finish);
    check(settled.ok, LIFE_AGES[index] + '세 결산 저장 ' + (settled.reason ?? ''));
    const arrival = engine.chooseChapterLife(finish, { id: 'next', cost: 0 }, cash => {
      market = setup(dates[index + 1], LIFE_AGES[index + 1], cash);
      return market;
    }).next;
    check((await store.saveChapter(engine.chapterCursor(finish), arrival)).ok, LIFE_AGES[index + 1] + '세 도착 저장');
    const next = engine.startArrivedChapter(arrival).next;
    check((await store.saveChapter(engine.chapterCursor(arrival), next)).ok, LIFE_AGES[index + 1] + '세 시작 저장');
  }
  const last = (await store.loadChapter()).progress;
  const completed = await store.loadCompletedLives();
  const stored = await keys();
  check(last.phase === 'choice' && last.chapter === LIFE_AGES.length && last.verification.token === verification.token &&
    last.verification.seq === verification.seq + saved, '서버에 등록했던 판이 같은 확인 자료로 67세 결산까지 이어짐 ' +
    JSON.stringify([last.phase, last.chapter, last.verification, saved]));
  check(completed.length === 1 && completed[0].runId === 'offline-run' && completed[0].name === play.name,
    '서버 없이 완주 기록을 저장 ');
  check(!stored.some(key => Array.isArray(key) && key[0] === 'input'), '보낼 곳 없는 입력을 IndexedDB에 쌓지 않음');
  store.flushLifeInputs();
  await new Promise(resolve => setTimeout(resolve, 50));
  window.fetch = fetchReal;
  check(requests.length === 0, '서버 요청 0건');
  return checks;
}
