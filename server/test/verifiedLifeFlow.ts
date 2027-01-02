/** Local-only API/D1 integration. Set DEV_CLOCK=1 on a disposable Wrangler dev server. */
import assert from 'node:assert/strict';
import { previousRetirementLifeMarkets, recoveryLifeMarkets, seededLifeMarkets } from '../../src/data/lifeMarkets.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import { TIME } from '../../src/data/time.ts';
import { chapterDeadline } from '../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import { settleWeekendRace } from '../../src/engine/weekendRace.ts';
import { completeHourlyJob } from '../../src/engine/hourlySideJob.ts';
import { completeDesignatedDrive } from '../../src/engine/designatedDriver.ts';
import { prepareChapterSettlement } from '../../src/engine/chapterSettlement.ts';
import { completeRecoveryEvening, initializeRecovery } from '../../src/engine/recovery.ts';
import { nextDailyStop } from '../../src/engine/dailyStop.ts';
import { LIFE_RULESET, type LifeInput } from '../../src/engine/lifeVerification.ts';
import { buy, CHAPTER_TRADE_RULES, chooseCard, newAccount, sellForChapterTransition, sync } from '../../src/engine/player.ts';

const base = new URL(process.argv[2] || 'http://127.0.0.1:8787');
assert(['127.0.0.1', 'localhost'].includes(base.hostname));
const edition = process.argv[3] ?? 'recovery';
assert(edition === 'legacy' || edition === 'recovery' || edition === 'seeded');
const recordedMarkets = edition === 'legacy' ? previousRetirementLifeMarkets : recoveryLifeMarkets;
let now = Date.now();
let token = '';
let seq = 0;
let chapter = 1;
const post = (path: string, body: unknown, authorization = token) => fetch(new URL(path, base), { method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Dev-Now': String(now), ...(authorization && { Authorization: 'Bearer ' + authorization }) },
  body: JSON.stringify(body) });
assert.equal((await post('/api/life-runs', { ruleset: LIFE_RULESET, marketVersions: ['old-market'] })).status, 400);
const created = await post('/api/life-runs', edition === 'seeded' ? { ruleset: LIFE_RULESET, marketGenerator: 'seeded-v1' } :
  { ruleset: LIFE_RULESET, marketVersions: recordedMarkets.map(m => m.dataVersion) });
assert.equal(created.status, 201);
const enrolled = await created.json();
const lifeMarkets = edition === 'seeded' ? seededLifeMarkets(enrolled.runSeed) : recordedMarkets;
token = enrolled.token;
const path = '/api/life-runs/' + enrolled.runId + '/inputs';
const send = async (input: LifeInput, number = seq + 1) => {
  let response: Response;
  let failures = 0;
  for (;;) {
    try { response = await post(path, { seq: number, chapter, input }); }
    catch (err) { if (++failures > 3) throw err; continue; }
    if (response.status !== 202) break;
    await response.arrayBuffer();
  }
  return response;
};
async function accept(input: LifeInput) {
  const res = await send(input);
  assert.equal(res.status, 200, await res.clone().text());
  seq++;
  return res.json();
}
let cash: number | undefined;
let previous: ReturnType<typeof newAccount> | undefined;
for (const market of lifeMarkets) {
  const { world, entryDay } = openChapterMarket(market, HOLIDAYS);
  const deadline = chapterDeadline(world.calendar, entryDay);
  const a = newAccount(world, market.entryDate);
  initializeRecovery(a, market, previous);
  a.lifeEventAge = [29, 35, 45, 55, 67][chapter - 1];
  a.lifeEventDays = deadline.day - entryDay + 1;
  if (cash !== undefined) a.cash = a.base = cash;
  else {
    // 화면의 새 판(chapterPlay.ts firstChapter)과 서버의 새 판(freshLife)이 두는 표식을 그대로 둔다
    a.firstDayDinner = a.firstWeekStories = a.lifeCards35 = true;
    a.soldStockMates = [];
  }
  a.retired = chapter === 5;
  const start = { day: entryDay, minute: TIME.wakeMinute };
  const before = performance.now();
  await accept({ kind: 'start', speed: 2 });
  console.log('Chapter', chapter, 'first input ms', Math.round(performance.now() - before));
  sync(a, world, start);
  if (chapter === 1) {
    assert.equal((await send({ kind: 'settle', at: start, expectedCash: a.cash })).status, 422);
    assert.equal((await send({ kind: 'settle', at: deadline, expectedCash: a.cash })).status, 422);
    const work = { kind: 'work', at: start } as const;
    await accept(work);
    assert.equal((await send(work, seq)).status, 200);
    assert.equal((await send({ kind: 'skip', at: start }, seq)).status, 409);
    const open = { day: entryDay, minute: TIME.preOpen };
    const stock = world.stocks[0]!.id;
    assert(buy(a, world, open, stock, 1, 'cash', CHAPTER_TRADE_RULES).ok);
    await accept({ kind: 'buy', at: open, stock, qty: 1 });
  }
  if (chapter === 1 && edition !== 'seeded') {
    const dinner = { day: entryDay, minute: 18 * 60 + 30 };
    a.watch = ['mirae-chips'];
    let departure = { day: entryDay, minute: Number(TIME.preOpen) };
    while (departure.minute < dinner.minute) {
      const input: LifeInput = { kind: 'dailyStop', at: departure, watch: [...a.watch] };
      const stop = nextDailyStop(a, world, departure, deadline, [])!;
      assert(stop.at.minute > departure.minute && stop.at.minute <= dinner.minute);
      await accept(input);
      assert.equal((await send(input, seq)).status, 200);
      sync(a, world, stop.at);
      departure = stop.at;
    }
    const card = a.cards.find(card => card.pending)!;
    assert(chooseCard(a, card.key, 1, dinner));
    await accept({ kind: 'card', at: dinner, key: card.key, pick: 1 });
    const friday = { day: entryDay + 4, minute: TIME.afterClose };
    const elapsed = (friday.day - dinner.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + friday.minute - dinner.minute;
    now += elapsed * TIME.realMsPerGameMinuteAt1x / 2;
    sync(a, world, friday);
    const drive = { kind: 'designatedDrive', at: friday } as const;
    const ride = completeDesignatedDrive(a, friday, deadline);
    assert(ride);
    await accept(drive);
    assert.equal((await send(drive, seq)).status, 200);
    assert.equal((await send({ ...drive, at: ride.to })).status, 422);
    sync(a, world, ride.to);
    const race = { kind: 'race', at: ride.to, choice: { horse: 3, stake: 5000 } } as const;
    assert.equal(settleWeekendRace(a, world, ride.to, race.choice)?.net, 15500);
    await accept(race);
    assert.equal((await send(race, seq)).status, 200);
    assert.equal((await send({ ...race, choice: { horse: null, stake: 0 } }, seq)).status, 409);
    assert.equal((await send(race)).status, 422);
  }
  if (a.recovery && (chapter === 2 || chapter === 5)) {
    const at = { day: entryDay, minute: TIME.afterClose };
    now += (at.minute - start.minute) * TIME.realMsPerGameMinuteAt1x / 2;
    sync(a, world, at);
    const kind = chapter === 5 ? 'shopShift' : 'budgetWeek';
    const receipt = completeRecoveryEvening(a, world, at, deadline, kind);
    assert(receipt);
    await accept({ kind, at });
    assert.equal((await send({ kind, at }, seq)).status, 200);
    assert.equal((await send({ kind, at: receipt.to })).status, 422);
    sync(a, world, receipt.to);
  }
  if (a.recovery && chapter === 5) {
    const at = { day: entryDay + 1, minute: TIME.afterClose + 1 };
    const prior = a.at;
    now += ((at.day - prior.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
      at.minute - prior.minute) * TIME.realMsPerGameMinuteAt1x / 2;
    sync(a, world, at);
    const begin = { kind: 'beginSideJob', job: 'shopShift', at } as const;
    const finish = { kind: 'finishSideJob', elapsedMs: 239 * 125, at } as const;
    await accept(begin);
    assert.equal((await send(begin, seq)).status, 200);
    assert.equal((await send({ ...finish, elapsedMs: finish.elapsedMs + 125 })).status, 400);
    now += finish.elapsedMs - 100;
    assert.equal((await send(finish)).status, 429);
    now += 100;
    await accept(finish);
    assert.equal((await send(finish, seq)).status, 200);
    assert.equal((await send(finish)).status, 422);
    const receipt = completeHourlyJob(a, world, at, deadline, 'shopShift', finish.elapsedMs);
    assert.equal(receipt?.cash, 60_000);
    assert.equal(receipt.to.minute, 1440);
    sync(a, world, receipt.to);
  }
  // Simulate real absence only via the local Worker clock. All market days, life
  // events, holding sales and chapter deadline still use the production engine.
  now += 370 * 86_400_000;
  const settled = prepareChapterSettlement(a, world, deadline, 0, sellForChapterTransition, true);
  assert(settled.ok);
  previous = settled.account;
  cash = settled.account.cash;
  const settle = { kind: 'settle', at: deadline, expectedCash: cash } as const;
  if (chapter < 5) await accept(settle);
  else {
    assert.equal((await send({ ...settle, expectedCash: cash + 1 })).status, 422);
    const pair = await Promise.all([send(settle), send(settle)]);
    for (const response of pair) {
      assert.equal(response.status, 200, await response.clone().text());
      assert.equal((await response.json()).finalNetWorth, cash);
    }
    seq++;
    assert.equal((await send({ ...settle, expectedCash: cash + 1 }, seq)).status, 409);
    assert.equal((await send({ kind: 'start', speed: 2 })).status, 409);

    const claimPath = '/api/life-runs/' + enrolled.runId + '/claim';
    assert.equal((await post(claimPath, { token }, '')).status, 401);
    const signup = await post('/api/signup', {
      loginId: 'life_' + crypto.randomUUID().slice(0, 8), nickname: '완주검수', password: 'verified-life-flow1',
    }, '');
    assert.equal(signup.status, 200, await signup.clone().text());
    const member = await signup.json();
    for (const response of await Promise.all([
      post(claimPath, { token }, member.token), post(claimPath, { token }, member.token),
    ])) {
      assert.equal(response.status, 200, await response.clone().text());
      assert.deepEqual(await response.json(), { runId: enrolled.runId, finalNetWorth: cash });
    }
    const replayed = await send(settle, seq);
    assert.equal(replayed.status, 200);
    assert.deepEqual(await replayed.json(), { seq, finalNetWorth: cash });
  }
  console.log('Settled chapter', chapter++, cash);
}
console.log('Verified and claimed ending', enrolled.runId, 'seq', seq, 'net worth', cash);
