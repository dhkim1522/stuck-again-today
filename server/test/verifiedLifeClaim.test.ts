import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy, unstable_splitSqlQuery, type PlatformProxy } from 'wrangler';
import { CAREER_ACHIEVEMENT } from '../../src/data/achievements.ts';
import { HOLIDAYS } from '../../src/data/holidays.ts';
import {
  lifeMarkets, recoveryLifeMarkets, seededLifeMarkets, seededLifeMarketsV2, seededLifeMarketsV3, previousAiLifeMarkets, previousBalancedLifeMarkets, previousFundingLifeMarkets,
  previousHeatwaveLifeMarkets, previousLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets,
} from '../../src/data/lifeMarkets.ts';
import { COWORKER_DINNER_ID } from '../../src/data/lifeCards.ts';
import { COWORKER_DINNER_ATTENDED } from '../../src/data/lifeStoryBundle.ts';
import { TIME } from '../../src/data/time.ts';
import { openChapterMarket } from '../../src/engine/chapterMarket.ts';
import type { ChapterMarket } from '../../src/engine/chapterProgress.ts';
import type { GameTime } from '../../src/engine/clock.ts';
import { delistedAt } from '../../src/engine/delisting.ts';
import { employmentView } from '../../src/engine/employment.ts';
import { prepareChapterSettlement } from '../../src/engine/chapterSettlement.ts';
import { buy, CHAPTER_TRADE_RULES, maxBuy, sellForChapterTransition, sync } from '../../src/engine/player.ts';
import { CURRENT_LIFE_MARKET_GENERATOR, LIFE_RULESET, type LifeInput } from '../../src/engine/lifeVerification.ts';
import type { Me } from '../../src/net/types.ts';
import { newToken, tokenHash } from '../src/crypto.ts';
import type { Env } from '../src/http.ts';
import { marketPath } from '../src/lifeMarket.ts';
import { freshLife, verifiedLifeDeadline, type VerifiedLife } from '../src/verifiedLife.ts';
import worker from '../src/index.ts';

type Run = { runId: string; token: string };
type Session = { token: string; me: Me };
const now = 1_800_000_000_000;
const replay = { seq: 1, chapter: 5, input: { kind: 'start', speed: 2 } };
const historical = { runId: randomUUID(), token: newToken() };
const privateBeforeRanking = { runId: randomUUID(), token: newToken() };
const currentMarketSet = JSON.stringify(recoveryLifeMarkets);
const retirementMarketSet = JSON.stringify(lifeMarkets);
const aiMarketSet = JSON.stringify(previousAiLifeMarkets);
const previousMarketSet = JSON.stringify(previousBalancedLifeMarkets);
const previousSeriesMarketSet = JSON.stringify(previousSeriesLifeMarkets);
const previousHeatwaveMarketSet = JSON.stringify(previousHeatwaveLifeMarkets);
const migrations = new URL('../migrations/', import.meta.url);
let dir: string | undefined;
let platform: PlatformProxy<Pick<Env, 'DB'>> | undefined;
let env: Env;
let owner: Session;
let other: Session;
let guest: Session;

function post(path: string, body: unknown, session?: string, headers?: Record<string, string>, bindings = env) {
  return worker.fetch(new Request('https://api.example.test' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Dev-Now': String(now),
      ...(session && { Authorization: 'Bearer ' + session }),
      ...headers,
    },
    body: JSON.stringify(body),
  }), bindings);
}

const claim = (run: Run, session?: Session, headers?: Record<string, string>) =>
  post(`/api/life-runs/${run.runId}/claim`, { token: run.token }, session?.token, headers);

const rank = (run: Run, session?: Session, headers?: Record<string, string>) =>
  post(`/api/life-runs/${run.runId}/rank`, { token: run.token }, session?.token, headers);

const status = (run: Run) => post(`/api/life-runs/${run.runId}/rank-status`, { token: run.token });

function rankings(session?: Session, headers?: Record<string, string>, bindings = env) {
  return worker.fetch(new Request('https://api.example.test/api/life-rankings', {
    headers: {
      'X-Dev-Now': String(now),
      ...(session && { Authorization: 'Bearer ' + session.token }),
      ...headers,
    },
  }), bindings);
}

async function getRankings(session?: Session) {
  const response = await rankings(session);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  return response.json();
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: code, message: code });
}

async function seedResult(run: Run, completed: number | null, amount: number | null, ruleset = 'old', markets = '[]') {
  await env.DB.prepare(`INSERT INTO verified_lives
    (id,token_hash,ruleset,markets,state,created_at,seq,completed_at,final_net_worth) VALUES (?,?,?,?,'{}',?,1,?,?)`)
    .bind(run.runId, await tokenHash(run.token), ruleset, markets, now - 100, completed, amount).run();
}

const saved = (run: Run) => env.DB.prepare(`SELECT completed_at,final_net_worth,seq,claimed_user_id,claimed_at
  FROM verified_lives WHERE id=?`).bind(run.runId).first();

const login = { loginId: 'claim_owner', password: 'begin-with-a-budget1' };

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'life-claim-'));
  const configPath = join(dir, 'wrangler.jsonc');
  await writeFile(configPath, JSON.stringify({
    name: 'local-test-life-claim',
    compatibility_date: '2026-10-20',
    d1_databases: [{ binding: 'DB', database_name: 'local-test-life-claim', database_id: randomUUID() }],
  }));
  platform = await getPlatformProxy({ configPath, persist: false, remoteBindings: false, envFiles: [] });
  env = {
    DB: platform.env.DB,
    RP_ID: 'game.example.test',
    DEV_CLOCK: '1',
    VERIFY_LIVES: '1',
    LIFE_MARKETS: {
      async fetch() { throw new Error('Claim must not read the market'); },
      connect() { throw new Error('Claim must not open a socket'); },
    },
  };
  for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
    const statements = unstable_splitSqlQuery(await readFile(new URL(file, migrations), 'utf8'));
    await env.DB.batch(statements.map(statement => env.DB.prepare(statement)));
    if (file === '0005_verified_lives.sql') {
      // Use a retired ruleset to exercise completion claims without replaying legacy markets.
      await seedResult(historical, now - 50, 1_234_567);
      await env.DB.prepare('INSERT INTO verified_life_inputs VALUES(?,?,?)')
        .bind(historical.runId, replay.seq, JSON.stringify({ chapter: replay.chapter, input: replay.input })).run();
    }
    if (file === '0006_verified_life_claim.sql') {
      const responses = [
        await post('/api/signup', { ...login, nickname: '완주자' }),
        await post('/api/signup', { loginId: 'claim_other', password: 'one-ledger-at-a-time2', nickname: '다른회원' }),
        await post('/api/guest', { nickname: '손님' }),
      ];
      for (const response of responses) {
        if (!response.ok) throw new Error(`Test account creation failed: ${await response.text()}`);
      }
      [owner, other, guest] = await Promise.all(responses.map(response => response.json()));
      await seedResult(privateBeforeRanking, now - 50, 2_000_000, LIFE_RULESET, currentMarketSet);
      await env.DB.prepare('UPDATE verified_lives SET claimed_user_id=?,claimed_at=? WHERE id=?')
        .bind(owner.me.id, now - 25, privateBeforeRanking.runId).run();
    }
  }
}, 15_000);

afterAll(async () => {
  await platform?.dispose();
  if (dir) await rm(dir, { force: true, recursive: true });
});

const newRun = (markets: typeof lifeMarkets) =>
  post('/api/life-runs', { ruleset: LIFE_RULESET, marketVersions: markets.map(market => market.dataVersion) });

function marketFixture(market: ChapterMarket, world: ReturnType<typeof openChapterMarket>['world'], at: GameTime, stock: string) {
  const day = world.day(at.day);
  const stocks = Object.fromEntries(Object.entries(day.stocks).map(([id, { prices: _prices, ...quote }]) => [id, quote]));
  const header = Buffer.from(JSON.stringify({ day: { ...day, stocks, marketMood: undefined }, story: world.storyAt(day.day) }));
  const prefix = Buffer.alloc(Math.ceil((header.length + 4) / 8) * 8);
  prefix.writeUInt32LE(header.length);
  header.copy(prefix, 4);
  const columns = [day.marketMood, ...Object.values(day.stocks).map(quote => quote.prices)];
  const bytes = Buffer.concat([prefix, ...columns.map(values => Buffer.from(values.buffer, values.byteOffset, values.byteLength))]);
  return { path: marketPath(market, day.day), body: new Uint8Array(gzipSync(bytes)), price: world.price(stock, at), seed: market.seed };
}

function recordedMarketBindings(fixtures: ReturnType<typeof marketFixture>[]) {
  const fetched: string[] = [];
  const bindings: Env = { ...env, LIFE_MARKETS: {
    async fetch(url) {
      const path = new URL(String(url)).pathname;
      fetched.push(path);
      const fixture = fixtures.find(file => file.path === path);
      return fixture ? new Response(fixture.body) : new Response(null, { status: 404 });
    },
    connect() { throw new Error('Unexpected socket'); },
  } };
  return { fetched, bindings };
}

it('replays each stored market manifest with its own quotes and rejects unknown manifests', { timeout: 15_000 }, async () => {
  const created = await newRun(lifeMarkets);
  expect(created.status).toBe(201);
  const current: Run = await created.json();
  const recoveryCreated = await newRun(recoveryLifeMarkets);
  expect(recoveryCreated.status).toBe(201);
  const recoveryClient: Run = await recoveryCreated.json();
  await expectError(await newRun([recoveryLifeMarkets[0]!, ...lifeMarkets.slice(1)]), 400, 'bad-request');
  const aiCreated = await newRun(previousAiLifeMarkets);
  expect(aiCreated.status).toBe(201);
  const aiClient: Run = await aiCreated.json();
  const balancedCreated = await newRun(previousBalancedLifeMarkets);
  expect(balancedCreated.status).toBe(201);
  const balancedClient: Run = await balancedCreated.json();
  const seriesCreated = await newRun(previousSeriesLifeMarkets);
  expect(seriesCreated.status).toBe(201);
  const seriesClient: Run = await seriesCreated.json();
  const heatwaveCreated = await newRun(previousHeatwaveLifeMarkets);
  expect(heatwaveCreated.status).toBe(201);
  const heatwaveClient: Run = await heatwaveCreated.json();
  const fundingCreated = await newRun(previousFundingLifeMarkets);
  expect(fundingCreated.status).toBe(201);
  const fundingClient: Run = await fundingCreated.json();
  const pacedCreated = await newRun(previousPacedLifeMarkets);
  expect(pacedCreated.status).toBe(201);
  const pacedClient: Run = await pacedCreated.json();
  await expectError(await newRun([lifeMarkets[0]!, ...previousFundingLifeMarkets.slice(1)]), 400, 'bad-request');
  await expectError(await newRun([previousFundingLifeMarkets[0]!, ...lifeMarkets.slice(1)]), 400, 'bad-request');
  await expectError(await newRun([...lifeMarkets.slice(0, 2), ...previousHeatwaveLifeMarkets.slice(2)]), 400, 'bad-request');
  await expectError(await newRun([...previousHeatwaveLifeMarkets.slice(0, 2), ...lifeMarkets.slice(2)]), 400, 'bad-request');
  await expectError(await newRun([lifeMarkets[0]!, ...previousAiLifeMarkets.slice(1)]), 400, 'bad-request');
  await expectError(await newRun([lifeMarkets[0]!, ...previousSeriesLifeMarkets.slice(1)]), 400, 'bad-request');
  await expectError(await newRun(previousLifeMarkets), 400, 'bad-request');

  const previous = { runId: randomUUID(), token: newToken() };
  const unknown = { runId: randomUUID(), token: newToken() };
  const altered = [{ ...previousBalancedLifeMarkets[0]!, entryDate: '2026-01-13' }, ...previousBalancedLifeMarkets.slice(1)];
  const fresh = freshLife();
  const savedPrevious = freshLife(1, undefined, previousHeatwaveLifeMarkets[0]!);
  for (const [run, manifest] of [[previous, previousHeatwaveMarketSet], [unknown, JSON.stringify(altered)]] as const) {
    await env.DB.prepare('INSERT INTO verified_lives(id,token_hash,ruleset,markets,state,created_at) VALUES(?,?,?,?,?,?)')
      .bind(run.runId, await tokenHash(run.token), LIFE_RULESET, manifest, JSON.stringify(savedPrevious), now).run();
  }

  const stock = 'mirae-chips';
  const at = { day: fresh.clock.day, minute: TIME.preOpen + 1 };
  const editions = [lifeMarkets, previousHeatwaveLifeMarkets, previousFundingLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets,
    previousBalancedLifeMarkets, previousAiLifeMarkets, recoveryLifeMarkets];
  const fixtures = editions.map(([market]) => {
    if (!market) throw new Error('Market fixture is empty');
    return marketFixture(market, openChapterMarket(market, HOLIDAYS).world, at, stock);
  });
  expect(fixtures[0]!.price).toBe(fixtures[1]!.price);
  expect(fixtures[0]!.path).not.toBe(fixtures[1]!.path);
  const { fetched, bindings } = recordedMarketBindings(fixtures);
  const start = { kind: 'start', speed: 1 };
  const submit = (run: Run, seq: number, input: object, received = now) =>
    post(`/api/life-runs/${run.runId}/inputs`, { seq, chapter: 1, input }, run.token, { 'X-Dev-Now': String(received) }, bindings);
  await expectError(await submit(unknown, 1, start), 409, 'conflict');
  expect((await saved(unknown))?.seq).toBe(0);
  expect(fetched).toEqual([]);

  const buy = { kind: 'buy', at, stock, qty: 1 };
  // The previously persisted run and a stale client enrolling during rollout use the same asset.
  for (const [run, index] of [
    [current, 0], [previous, 1], [heatwaveClient, 1], [fundingClient, 2], [pacedClient, 3],
    [seriesClient, 4], [balancedClient, 5], [aiClient, 6], [recoveryClient, 7],
  ] as const) {
    const fixture = fixtures[index]!;
    expect((await submit(run, 1, start)).status).toBe(200);
    expect((await submit(run, 2, { kind: 'work', at: fresh.clock })).status).toBe(200);
    const response = await submit(run, 3, buy, now + TIME.realMsPerGameMinuteAt1x);
    expect(response.status, await response.clone().text()).toBe(200);
    expect(await (await submit(run, 3, buy)).json()).toEqual({ seq: 3, finalNetWorth: null });
    const stored = await env.DB.prepare('SELECT state,markets FROM verified_lives WHERE id=?')
      .bind(run.runId).first<{ state: string; markets: string }>();
    expect(stored?.markets).toBe(JSON.stringify(editions[index]));
    const updated: VerifiedLife = JSON.parse(stored!.state);
    expect(updated.account.seed).toBe(fixture.seed);
    expect(updated.account.ledger.at(-1)).toMatchObject({ kind: 'buy', stock, price: fixture.price, qty: 1 });
  }
  expect(fetched).toEqual(fixtures.map(fixture => fixture.path));
});

it('restores a retired account through D1 retries, five direct closes, work and the first cash order', async () => {
  const chapter = 5;
  const market = recoveryLifeMarkets[chapter - 1]!;
  const { world, entryDay } = openChapterMarket(market);
  const stock = 'geumgo-savings';
  const created = await newRun(recoveryLifeMarkets);
  expect(created.status).toBe(201);
  const run: Run = await created.json();
  // An already insolvent retirement save keeps this route test independent of a trading strategy.
  const state = freshLife(chapter, undefined, market);
  state.phase = 'playing';
  state.real = now;
  state.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  state.account.retired = true;
  sync(state.account, world, state.clock);
  state.account.cash = state.account.base = -35_000;
  state.account.holdings[stock] = { qty: 1, avg: 1_000 };
  await env.DB.prepare('UPDATE verified_lives SET state=? WHERE id=?').bind(JSON.stringify(state), run.runId).run();
  const fixtures = Array.from({ length: 45 }, (_, index) =>
    marketFixture(market, world, { day: entryDay - 1 + index, minute: TIME.regularOpen }, stock));
  const { bindings } = recordedMarketBindings(fixtures);
  const readState = async (): Promise<VerifiedLife> => JSON.parse((await env.DB.prepare(
    'SELECT state FROM verified_lives WHERE id=?').bind(run.runId).first<string>('state'))!);
  let seq = 0;
  const submit = async (input: LifeInput & { at: GameTime }, number = seq + 1) => {
    const saved = await readState();
    const elapsed = (input.at.day - saved.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
      input.at.minute - saved.clock.minute;
    const received = saved.real + elapsed * TIME.chapterMsPerGameMinuteAt1x;
    for (let retry = 0; retry < 25; retry++) {
      const result = await post(`/api/life-runs/${run.runId}/inputs`, { seq: number, chapter, input }, run.token,
        { 'X-Dev-Now': String(received) }, bindings);
      if (result.status !== 202) return result;
    }
    throw new Error('Catch-up did not finish');
  };
  const accept = async (input: LifeInput & { at: GameTime }) => {
    const response = await submit(input);
    expect(response.status, await response.clone().text()).toBe(200);
    seq++;
    expect((await submit(input, seq)).status).toBe(200);
  };
  const close = (offset: number) => ({ day: entryDay + offset, minute: TIME.afterClose });
  await accept({ kind: 'recoveryClose', at: close(0) });
  await expectError(await submit({ kind: 'recoveryClose', at: close(0) }), 422, 'bad-request');
  await accept({ kind: 'budgetWeek', at: close(0) });
  await accept({ kind: 'speed', speed: 1, at: close(5) });
  const afterAbsence = (await readState()).account.recovery!;
  expect(afterAbsence.remaining).toBe(5);
  expect(afterAbsence.saved).toBe(70_000);
  for (let offset = 5; offset <= 9; offset++) {
    await accept({ kind: 'recoveryClose', at: close(offset) });
    if (offset >= 8) await accept({ kind: 'shopShift', at: close(offset) });
  }
  const bankrupt = (await readState()).account;
  expect(bankrupt.holdings).toEqual({});
  expect(bankrupt.recovery!.phase).toBe('repaying');
  expect(bankrupt.recovery!.adjusted).toBeGreaterThan(0);
  expect(bankrupt.ledger.filter(entry => entry.kind === 'recoveryAdjustment')).toHaveLength(1);
  const morningOrder = (offset: number) => ({ kind: 'buy' as const,
    at: { day: entryDay + offset, minute: TIME.regularOpen }, stock, qty: 1 });
  await expectError(await submit(morningOrder(10)), 422, 'bad-request');
  let offset = 10;
  let canRebuy = false;
  do {
    await accept({ kind: 'shopShift', at: close(offset++) });
    expect(offset).toBeLessThan(43);
    const forecast = (await readState()).account;
    canRebuy = maxBuy(forecast, world, morningOrder(offset).at, stock, 'cash', CHAPTER_TRADE_RULES) > 0;
  } while (!canRebuy);
  await accept(morningOrder(offset));
  const account = (await readState()).account;
  expect(account.holdings[stock]?.qty).toBe(1);
  expect(account.recovery!.events.filter(event => event.kind === 'rebuy')).toHaveLength(1);
}, 30_000);

it('commits career actions once in D1 across duplicate requests and a rejected catch-up', { timeout: 15_000 }, async () => {
  const chapter = 1;
  const market = lifeMarkets[0]!;
  const { world, entryDay } = openChapterMarket(market);
  const created = await newRun(lifeMarkets);
  expect(created.status).toBe(201);
  const run: Run = await created.json();
  const at = (offset: number, minute: number): GameTime => ({ day: entryDay + offset, minute });
  const { bindings } = recordedMarketBindings(Array.from({ length: 4 }, (_, offset) =>
    marketFixture(market, world, at(offset, TIME.regularOpen), 'mirae-chips')));
  const read = async () => {
    const row = (await env.DB.prepare('SELECT state,seq,pending,pending_at FROM verified_lives WHERE id=?')
      .bind(run.runId).first<{ state: string; seq: number; pending: string | null; pending_at: number | null }>())!;
    return { ...row, state: JSON.parse(row.state) as VerifiedLife };
  };
  const submit = async (seq: number, input: object & { at?: GameTime }) => {
    const { state } = await read();
    const elapsed = input.at ? (input.at.day - state.clock.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) +
      input.at.minute - state.clock.minute : 0;
    const received = input.at ? state.real + elapsed * TIME.chapterMsPerGameMinuteAt1x : now;
    return post(`/api/life-runs/${run.runId}/inputs`, { seq, chapter, input }, run.token,
      { 'X-Dev-Now': String(received) }, bindings);
  };
  const accepted: LifeInput[] = [];
  const nextSeq = () => accepted.length + 1;
  const assertAccepted = async (response: Response, seq: number) => {
    expect(response.status, await response.clone().text()).toBe(200);
    expect(await response.json()).toEqual({ seq, finalNetWorth: null });
  };
  const accept = async (input: LifeInput) => {
    const seq = nextSeq();
    await assertAccepted(await submit(seq, input), seq);
    accepted.push(input);
    return seq;
  };
  const career = (when: GameTime, action: Extract<LifeInput, { kind: 'employment' }>['action']) =>
    ({ kind: 'employment' as const, at: when, action });

  await accept({ kind: 'start', speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x });
  await accept({ kind: 'work', at: at(0, TIME.wakeMinute) });
  await expectError(await submit(nextSeq(), career(at(0, TIME.preOpen), { kind: 'resign' })), 422, 'bad-request');
  await accept({ kind: 'sleep', at: at(0, TIME.afterClose) });

  const savedStart = (await read()).state;
  const applicationAt = at(1, TIME.wakeMinute);
  const [opening, otherOpening] = employmentView(savedStart.account, world, applicationAt,
    verifiedLifeDeadline(savedStart)).openings;
  const apply = career(applicationAt, { kind: 'apply', id: opening!.id });
  const applySeq = nextSeq();
  const tabs = await Promise.all([submit(applySeq, apply), submit(applySeq, apply)]);
  for (const response of tabs) {
    await assertAccepted(response.status === 202 ? await submit(applySeq, apply) : response, applySeq);
  }
  accepted.push(apply);
  await expectError(await submit(applySeq, career(applicationAt, { kind: 'apply', id: otherOpening!.id })), 409, 'conflict');
  expect((await read()).state.account.employment?.applications).toEqual([
    expect.objectContaining({ id: opening!.id, status: 'applied' }),
  ]);

  const interviewAt = at(2, TIME.regularOpen);
  const duplicateApplication = { ...apply, at: interviewAt };
  const catchUpSeq = nextSeq();
  const catchUp = await submit(catchUpSeq, duplicateApplication);
  expect(catchUp.status).toBe(202);
  expect(await catchUp.json()).toEqual({ retry: true });
  expect(await read()).toMatchObject({ seq: applySeq, pending: expect.any(String) });
  const interview = career(interviewAt, { kind: 'interview', id: opening!.id });
  await expectError(await submit(catchUpSeq, interview), 409, 'conflict');
  await expectError(await submit(catchUpSeq, duplicateApplication), 422, 'bad-request');
  const afterRejection = await read();
  expect(afterRejection).toMatchObject({ seq: applySeq, pending: null, pending_at: null });
  expect(afterRejection.state.account.employment?.applications).toEqual([
    expect.objectContaining({ id: opening!.id, status: 'interview' }),
  ]);
  await expectError(await submit(catchUpSeq, { ...interview, action: { ...interview.action, offerSalary: 1 } }),
    400, 'bad-request');
  expect(await read()).toEqual(afterRejection);

  await accept(interview);
  const interviewFinishedAt = at(2, TIME.regularOpen + 60);
  const afterInterview = (await read()).state;
  expect(afterInterview.clock).toEqual(interviewFinishedAt);
  expect(afterInterview.account.at).toEqual(interviewFinishedAt);
  expect(afterInterview.account.employment?.applications).toEqual([
    expect.objectContaining({ id: opening!.id, status: 'waiting', interviewAt: interviewFinishedAt }),
  ]);

  const overtime = career(at(2, TIME.afterClose), { kind: 'overtime' });
  await expectError(await submit(nextSeq(), { ...overtime, action: { ...overtime.action, points: 600 } }),
    400, 'bad-request');
  const overtimeSeq = await accept(overtime);
  const afterOvertime = await read();
  const overtimeFinishedAt = at(2, TIME.afterClose + 60);
  expect(afterOvertime.state.clock).toEqual(overtimeFinishedAt);
  const achievement = CAREER_ACHIEVEMENT;
  const progress = afterOvertime.state.account.achievements?.[`${achievement.id}:${achievement.version}`];
  expect(progress?.points).toBe(achievement.contributions.overtime);
  expect(Object.values(progress?.contributions ?? {})).toEqual(['overtime']);
  expect(progress?.issuedStages).toEqual([]);
  await assertAccepted(await submit(overtimeSeq, overtime), overtimeSeq);
  await expectError(await submit(nextSeq(), { ...overtime, at: overtimeFinishedAt }), 422, 'bad-request');
  expect(await read()).toEqual(afterOvertime);

  await accept(career(overtimeFinishedAt, { kind: 'resign' }));
  const firstMorningAtHome = at(3, TIME.wakeMinute);
  expect((await read()).state.account.employment?.pending).toMatchObject({ at: firstMorningAtHome, mode: 'unemployed' });
  await accept({ kind: 'sleep', at: overtimeFinishedAt });
  await accept({ kind: 'work', at: firstMorningAtHome });
  const final = await read();
  expect(final).toMatchObject({ seq: accepted.length, pending: null, pending_at: null });
  expect(final.state.clock).toEqual(at(3, TIME.preOpen));
  expect(final.state.account.at).toEqual(final.state.clock);
  expect(final.state.account.employment?.pending).toBeUndefined();
  expect(final.state.account.employment?.history.at(-1)).toMatchObject({ at: firstMorningAtHome, mode: 'unemployed' });

  const log = await env.DB.prepare('SELECT seq,input FROM verified_life_inputs WHERE run_id=? ORDER BY seq')
    .bind(run.runId).all<{ seq: number; input: string }>();
  expect(log.results.map(row => ({ seq: row.seq, ...JSON.parse(row.input) }))).toEqual(
    accepted.map((input, index) => ({ seq: index + 1, chapter, input })));
});

it.each([
  {
    age: 35, chapter: 2, date: '2032-06-02', minute: 10 * 60 + 31, stock: 'saebyeok-delivery',
    edition: 'current', markets: lifeMarkets, price: 20_300,
  },
  {
    age: 35, chapter: 2, date: '2032-06-02', minute: 10 * 60 + 31, stock: 'saebyeok-delivery',
    edition: 'before heatwave', markets: previousFundingLifeMarkets, price: 19_140,
  },
  {
    age: 45, chapter: 3, date: '2042-06-09', minute: 11 * 60 + 21, stock: 'jjal-sns',
    edition: 'current', markets: lifeMarkets, price: 7_260,
  },
  {
    age: 45, chapter: 3, date: '2042-06-09', minute: 11 * 60 + 21, stock: 'jjal-sns',
    edition: 'heatwave', markets: previousHeatwaveLifeMarkets, price: 7_630,
  },
])('replays an age $age order using the $edition enrolled market', { timeout: 30_000 }, async ({ chapter, date, minute, stock, markets, price }) => {
  const created = await newRun(markets);
  expect(created.status).toBe(201);
  const run: Run = await created.json();
  const market = markets[chapter - 1]!;
  const { world } = openChapterMarket(market);
  const at = { day: world.calendar.indexOf(date), minute };
  const state = freshLife(chapter, undefined, market);
  state.phase = 'playing';
  state.clock = state.account.at = at;
  state.real = now;
  await env.DB.prepare('UPDATE verified_lives SET state=? WHERE id=?').bind(JSON.stringify(state), run.runId).run();

  const fixture = marketFixture(market, world, at, stock);
  const { fetched, bindings } = recordedMarketBindings([fixture]);
  const response = await post(`/api/life-runs/${run.runId}/inputs`, {
    seq: 1, chapter, input: { kind: 'buy', at, stock, qty: 1 },
  }, run.token, undefined, bindings);
  expect(response.status, await response.clone().text()).toBe(200);
  expect(fetched).toEqual([fixture.path]);
  const stored = await env.DB.prepare('SELECT state FROM verified_lives WHERE id=?')
    .bind(run.runId).first<string>('state');
  const updated: VerifiedLife = JSON.parse(stored!);
  expect(updated.account.ledger.at(-1)).toMatchObject({ kind: 'buy', stock, price, qty: 1 });
});

it('replays one cash-funded wardrobe purchase on a previously enrolled life and verifies the finishing balance', { timeout: 30_000 }, async () => {
  const chapter = 5;
  const market = previousHeatwaveLifeMarkets[chapter - 1]!;
  const { world } = openChapterMarket(market, HOLIDAYS);
  const state = freshLife(chapter, undefined, market);
  const deadline = verifiedLifeDeadline(state);
  const at = { ...deadline, minute: deadline.minute - 1 };
  state.phase = 'playing';
  state.clock = state.account.at = at;
  state.real = now;
  state.msPerMinute = TIME.chapterMsPerGameMinuteAt1x;
  state.account.cash = state.account.base = 24_999;
  delete state.ownedWardrobe;

  const run = { runId: randomUUID(), token: newToken() };
  await env.DB.prepare(`INSERT INTO verified_lives
    (id,token_hash,ruleset,markets,state,created_at) VALUES (?,?,?,?,?,?)`)
    .bind(run.runId, await tokenHash(run.token), LIFE_RULESET, previousHeatwaveMarketSet, JSON.stringify(state), now).run();
  const { fetched, bindings } = recordedMarketBindings([marketFixture(market, world, at, 'mirae-chips')]);
  const submit = (seq: number, input: object, received = now, token = run.token) =>
    post(`/api/life-runs/${run.runId}/inputs`, { seq, chapter, input }, token, { 'X-Dev-Now': String(received) }, bindings);
  const actualState = async (): Promise<VerifiedLife> => JSON.parse((await env.DB.prepare(
    'SELECT state FROM verified_lives WHERE id=?').bind(run.runId).first<string>('state'))!);
  const purchase = { kind: 'wardrobePurchase', at, item: 'sage-sweatshirt' };
  await expectError(await submit(1, { ...purchase, price: 1 }), 400, 'bad-request');
  await expectError(await submit(1, purchase, now, other.token), 404, 'not-found');
  await expectError(await submit(1, purchase), 422, 'bad-request');
  expect(await actualState()).toMatchObject({ account: { cash: 24_999, ledger: [] } });
  expect((await actualState()).ownedWardrobe).toBeUndefined();

  state.account.cash = state.account.base = 50_000;
  await env.DB.prepare('UPDATE verified_lives SET state=? WHERE id=?').bind(JSON.stringify(state), run.runId).run();
  expect(await (await submit(1, purchase)).json()).toEqual({ seq: 1, finalNetWorth: null });
  expect(await (await submit(1, purchase)).json()).toEqual({ seq: 1, finalNetWorth: null });
  await expectError(await submit(2, purchase), 422, 'bad-request');
  const purchased = await actualState();
  expect(purchased.clock).toEqual(at);
  expect(purchased.real).toBe(now);
  expect(purchased.ownedWardrobe).toEqual(['sage-sweatshirt']);
  expect(purchased.account.cash).toBe(25_000);
  expect(purchased.account.ledger).toEqual([
    { ...at, kind: 'wardrobePurchase', amount: -25_000, wardrobeItem: 'sage-sweatshirt', note: '세이지 맨투맨' },
  ]);
  expect(fetched).toEqual([marketPath(market, at.day)]);

  const settle = { kind: 'settle', at: deadline, expectedCash: 25_000 };
  const finish = now + TIME.chapterMsPerGameMinuteAt1x;
  await expectError(await submit(2, { ...settle, expectedCash: 50_000 }, finish), 422, 'bad-request');
  expect(await (await submit(2, settle, finish)).json()).toEqual({ seq: 2, finalNetWorth: 25_000 });
  expect(await saved(run)).toMatchObject({ final_net_worth: 25_000, seq: 2 });
});

it.each([0, 1] as const)('recovers old first-dinner evidence only when the replay accepted attendance (%s)', async pick => {
  const run = { runId: randomUUID(), token: newToken() };
  const state = freshLife(2);
  delete state.dinnerEvidenceChecked;
  state.phase = 'playing';
  state.real = now;
  await env.DB.prepare(`INSERT INTO verified_lives
    (id,token_hash,ruleset,markets,state,created_at,seq) VALUES (?,?,?,?,?,?,1)`)
    .bind(run.runId, await tokenHash(run.token), LIFE_RULESET, retirementMarketSet, JSON.stringify(state), now - 100).run();
  await env.DB.prepare('INSERT INTO verified_life_inputs VALUES(?,?,?)').bind(run.runId, 1, JSON.stringify({
    chapter: 1, input: { kind: 'card', at: { day: 0, minute: 1110 }, key: `${lifeMarkets[0]!.entryDate}:${COWORKER_DINNER_ID}`, pick },
  })).run();
  const response = await post(`/api/life-runs/${run.runId}/inputs`, {
    seq: 2, chapter: 2, input: { kind: 'clockUpgrade', at: state.clock },
  }, run.token);
  expect(response.status).toBe(200);
  const stored = await env.DB.prepare('SELECT state FROM verified_lives WHERE id=?').bind(run.runId).first<string>('state');
  expect(stored).toBeTruthy();
  const updated: VerifiedLife = JSON.parse(stored!);
  expect(updated.dinnerEvidenceChecked).toBe(true);
  expect(updated.stories.includes(COWORKER_DINNER_ATTENDED)).toBe(pick === 0);
});

describe('claiming a verified life using D1', () => {
  it('keeps a historical completion private and preserves same-account retries and input replay', async () => {
    const before = await saved(historical);
    expect(before).toEqual({
      completed_at: now - 50, final_net_worth: 1_234_567, seq: 1, claimed_user_id: null, claimed_at: null,
    });
    const expected = { runId: historical.runId, finalNetWorth: 1_234_567 };
    const first = await claim(historical, owner, { Origin: 'https://game.example.test' });
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toBe('no-store');
    expect(await first.json()).toEqual(expected);
    const signedIn = await post('/api/login', login);
    expect(signedIn.status).toBe(200);
    const retry = await claim(historical, await signedIn.json(), { 'X-Dev-Now': String(now + 1) });
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(expected);
    await expectError(await claim(historical, other), 409, 'conflict');
    expect(await saved(historical)).toEqual({ ...before, claimed_at: now, claimed_user_id: owner.me.id });

    const input = await post(`/api/life-runs/${historical.runId}/inputs`, replay, historical.token);
    expect(input.status).toBe(200);
    expect(await input.json()).toEqual({ seq: replay.seq, finalNetWorth: 1_234_567 });
    await expectError(await post(`/api/life-runs/${historical.runId}/inputs`,
      { ...replay, input: { ...replay.input, speed: 3 } }, historical.token), 409, 'conflict');
  });

  it('requires both credentials, validates the payload, and applies the verification and origin gates', async () => {
    const path = `/api/life-runs/${historical.runId}/claim`;
    const proof = { token: historical.token };
    await expectError(await claim(historical), 401, 'need-login');
    await expectError(await post(path, proof, historical.token), 401, 'need-login');
    await expectError(await claim(historical, guest), 403, 'need-signup');
    for (const body of [{}, { token: 1 }, { token: 'short' }, { ...proof, finalNetWorth: 9 }, { ...proof, userId: 1 }]) {
      await expectError(await post(path, body, owner.token), 400, 'bad-request');
    }
    await expectError(await claim({ ...historical, runId: 'bad-id' }, owner), 400, 'bad-request');
    await expectError(await claim({ ...historical, runId: randomUUID() }, owner), 404, 'not-found');
    await expectError(await claim({ ...historical, token: newToken() }, owner), 404, 'not-found');
    await expectError(await claim(historical, owner, { Origin: 'https://other.example.test' }), 403, 'bad-request');
    await expectError(await post(path, proof, owner.token, {}, { ...env, VERIFY_LIVES: '0' }), 404, 'not-found');
  });

  it('requires both completion fields and leaves unfinished runs available for completion', async () => {
    const started = await post('/api/life-runs', {
      ruleset: LIFE_RULESET, marketVersions: lifeMarkets.map(m => m.dataVersion),
    });
    expect(started.status).toBe(201);
    const pending: Run = await started.json();
    await env.DB.prepare('UPDATE verified_lives SET pending=?,pending_at=? WHERE id=?')
      .bind(JSON.stringify(replay), now, pending.runId).run();
    await expectError(await claim(pending, owner), 409, 'not-completed');
    expect(await env.DB.prepare('SELECT pending,pending_at,claimed_at FROM verified_lives WHERE id=?').bind(pending.runId).first())
      .toEqual({ pending: JSON.stringify(replay), pending_at: now, claimed_at: null });

    for (const [completed, amount] of [[now, null], [null, 0]] as const) {
      const partial = { runId: randomUUID(), token: newToken() };
      await seedResult(partial, completed, amount);
      await expectError(await claim(partial, owner), 409, 'not-completed');
      expect(await saved(partial)).toMatchObject({ claimed_user_id: null, claimed_at: null });
    }
  });

  it('assigns one account under contention and allows multiple records including zero and negative values', async () => {
    const zero = { runId: randomUUID(), token: newToken() };
    await seedResult(zero, now - 1, 0);
    const [a, b] = await Promise.all([claim(zero, owner), claim(zero, other)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const winner = a.status === 200 ? owner : other;
    const loser = a.status === 200 ? other : owner;
    expect(await (a.status === 200 ? a : b).json()).toEqual({ runId: zero.runId, finalNetWorth: 0 });
    await expectError(a.status === 409 ? a : b, 409, 'conflict');
    expect(await saved(zero)).toMatchObject({ claimed_user_id: winner.me.id, claimed_at: now, final_net_worth: 0 });
    await expectError(await claim(zero, loser, { 'X-Dev-Now': String(now + 1) }), 409, 'conflict');

    const negative = { runId: randomUUID(), token: newToken() };
    await seedResult(negative, now - 1, -80_000);
    const same = await Promise.all([claim(negative, winner), claim(negative, winner)]);
    for (const response of same) {
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ runId: negative.runId, finalNetWorth: -80_000 });
    }
    expect(await saved(negative)).toMatchObject({ claimed_user_id: winner.me.id, claimed_at: now, final_net_worth: -80_000 });
  });

  it('removes the account link on deletion while keeping the completion ineligible for reassignment', async () => {
    const run = { runId: randomUUID(), token: newToken() };
    await seedResult(run, now - 1, 20_000);
    const added = await post('/api/signup', { loginId: 'claim_remove', password: 'end-with-a-budget3', nickname: '탈퇴회원' });
    expect(added.status).toBe(200);
    const account: Session = await added.json();
    expect((await claim(run, account)).status).toBe(200);
    await env.DB.prepare('DELETE FROM users WHERE id=?').bind(account.me.id).run();
    await expectError(await claim(run, account), 401, 'need-login');
    await expectError(await claim(run, other), 409, 'conflict');
    expect(await saved(run)).toMatchObject({
      claimed_at: now, claimed_user_id: null, completed_at: now - 1, final_net_worth: 20_000,
    });
  });
});

describe('ranking a verified life using D1', () => {
  it('requires member and proof for ranking and accepts anonymous proof for completion status', async () => {
    const path = `/api/life-runs/${privateBeforeRanking.runId}/rank`;
    const proof = { token: privateBeforeRanking.token };
    await expectError(await rank(privateBeforeRanking), 401, 'need-login');
    await expectError(await rank(privateBeforeRanking, guest), 403, 'need-signup');
    await expectError(await rank(privateBeforeRanking, other), 409, 'conflict');
    await expectError(await rank({ ...privateBeforeRanking, runId: 'invalid' }, owner), 400, 'bad-request');
    await expectError(await rank({ ...privateBeforeRanking, runId: randomUUID() }, owner), 404, 'not-found');
    await expectError(await rank({ ...privateBeforeRanking, token: newToken() }, owner), 404, 'not-found');
    await expectError(await post(path, { ...proof, score: 200_000 }, owner.token), 400, 'bad-request');
    await expectError(await rank(privateBeforeRanking, owner, { Origin: 'https://other.example.test' }), 403, 'bad-request');
    await expectError(await post(path, proof, owner.token, {}, { ...env, VERIFY_LIVES: '0' }), 404, 'not-found');

    const statusPath = path + '-status';
    const response = await status(privateBeforeRanking);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ completed: true, claimed: true, ranked: false });
    await expectError(await status({ ...privateBeforeRanking, token: newToken() }), 404, 'not-found');
    await expectError(await post(statusPath, {}, undefined), 400, 'bad-request');
    await expectError(await post(statusPath, proof, undefined, { Origin: 'https://other.example.test' }), 403, 'bad-request');

    for (const [completedAt, amount] of [[now, null], [null, 0]] as const) {
      const pending = { runId: randomUUID(), token: newToken() };
      await seedResult(pending, completedAt, amount, LIFE_RULESET, currentMarketSet);
      await expectError(await rank(pending, owner), 409, 'not-completed');
      expect(await (await status(pending)).json()).toEqual({ completed: false, claimed: false, ranked: false });
    }
  });

  it('makes ownership and first ranking atomic across accounts and retries', async () => {
    const run = { runId: randomUUID(), token: newToken() };
    await seedResult(run, now - 50, -200);
    const [a, b] = await Promise.all([rank(run, owner), rank(run, other)]);
    const winner = a.ok ? owner : other;
    const expected = { runId: run.runId, finalNetWorth: -200 };
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(await (a.ok ? a : b).json()).toEqual(expected);
    await expectError(a.ok ? b : a, 409, 'conflict');
    const retry = await rank(run, winner, { 'X-Dev-Now': String(now + 20) });
    expect(retry.status).toBe(200);
    expect(await retry.json()).toEqual(expected);
    expect(await env.DB.prepare('SELECT claimed_user_id,claimed_at,ranked_at FROM verified_lives WHERE id=?')
      .bind(run.runId).first()).toEqual({ claimed_user_id: winner.me.id, claimed_at: now, ranked_at: now });
    expect(await (await status(run)).json()).toEqual({ completed: true, claimed: true, ranked: true });
    expect(await env.DB.prepare(`SELECT user_id,run_id,ranked_at FROM verified_life_rankings WHERE run_id=?`)
      .bind(run.runId).first()).toEqual({ user_id: winner.me.id, run_id: run.runId, ranked_at: now });
  });

  it('lists only explicitly ranked current results, one best per member, with stable ties and own placement beyond the cap', async () => {
    const empty = { total: 0, entries: [], me: null };
    expect(await getRankings()).toEqual(empty);
    expect(await getRankings(owner)).toEqual(empty);
    expect(await getRankings(guest)).toEqual(empty);
    expect(await getRankings({ ...owner, token: newToken() })).toEqual(empty);
    expect((await rankings(undefined, { Origin: 'https://game.example.test' })).status).toBe(200);
    await expectError(await rankings(undefined, { Origin: 'https://other.example.test' }), 403, 'bad-request');
    await expectError(await rankings(undefined, {}, { ...env, VERIFY_LIVES: '0' }), 404, 'not-found');

    const zeroSignup = await post('/api/signup', { loginId: 'rank_zero', nickname: '제로점수', password: 'settle-with-zero1' });
    const negativeSignup = await post('/api/signup', { loginId: 'rank_negative', nickname: '손실기록', password: 'settle-with-loss1' });
    expect(zeroSignup.status).toBe(200);
    expect(negativeSignup.status).toBe(200);
    const zero: Session = await zeroSignup.json();
    const negative: Session = await negativeSignup.json();
    const record = async (amount: number, id = randomUUID(), ruleset = LIFE_RULESET, markets = currentMarketSet) => {
      const run = { runId: id, token: newToken() };
      await seedResult(run, now - 50, amount, ruleset, markets);
      return run;
    };
    const privateAfterRanking = await record(1_000_000);
    expect((await claim(privateAfterRanking, owner)).status).toBe(200);
    expect(await getRankings(owner)).toEqual(empty);
    const otherTie = await record(40, '00000000-0000-0000-0000-000000000002');
    const ownerTie = await record(40, '00000000-0000-0000-0000-000000000001');
    const ownerLaterId = await record(40, '00000000-0000-0000-0000-000000000003');
    const otherMarket = await record(900_000, randomUUID(), LIFE_RULESET, previousMarketSet);
    const retirementMarket = await record(2_000_000, randomUUID(), LIFE_RULESET, retirementMarketSet);
    const aiMarket = await record(800_000, randomUUID(), LIFE_RULESET, aiMarketSet);
    const seriesMarket = await record(1_100_000, randomUUID(), LIFE_RULESET, previousSeriesMarketSet);
    const otherRules = await record(800_000, randomUUID(), 'other-rules');
    const negativeRun = await record(-10);
    const posted = [
      [otherTie, other], [ownerTie, owner], [ownerLaterId, owner],
      [await record(30), owner], [await record(0), zero], [negativeRun, negative],
      [retirementMarket, owner], [aiMarket, owner], [otherMarket, zero], [seriesMarket, owner], [otherRules, negative],
    ] as const;
    for (const [run, member] of posted) expect((await rank(run, member)).status).toBe(200);
    expect(await env.DB.prepare('SELECT markets FROM verified_life_rankings WHERE run_id=?')
      .bind(otherMarket.runId).first('markets')).toBe(previousMarketSet);
    expect(await env.DB.prepare('SELECT markets FROM verified_life_rankings WHERE run_id=?')
      .bind(aiMarket.runId).first('markets')).toBe(aiMarketSet);
    expect(await env.DB.prepare('SELECT markets FROM verified_life_rankings WHERE run_id=?')
      .bind(seriesMarket.runId).first('markets')).toBe(previousSeriesMarketSet);
    expect(await env.DB.prepare('SELECT run_id FROM verified_life_rankings WHERE user_id=? AND ruleset=? AND markets=?')
      .bind(owner.me.id, LIFE_RULESET, currentMarketSet).first()).toEqual({ run_id: ownerTie.runId });
    const entries = [
      { rank: 1, nickname: '완주자', finalNetWorth: 40 },
      { rank: 1, nickname: '다른회원', finalNetWorth: 40 },
      { rank: 3, nickname: '제로점수', finalNetWorth: 0 },
      { rank: 4, nickname: '손실기록', finalNetWorth: -10 },
    ];
    expect(await getRankings()).toEqual({ total: 4, entries, me: null });
    expect(await getRankings(other)).toEqual({ total: 4, entries, me: entries[1] });

    const earlierTie = await record(40);
    expect((await rank(earlierTie, other, { 'X-Dev-Now': String(now - 1) })).status).toBe(200);
    expect((await getRankings()).entries).toEqual([entries[1], entries[0], ...entries.slice(2)]);

    const published = await rank(privateBeforeRanking, owner);
    expect(published.status).toBe(200);
    expect(await published.json()).toEqual({ runId: privateBeforeRanking.runId, finalNetWorth: 2_000_000 });
    expect(await env.DB.prepare('SELECT claimed_at,ranked_at FROM verified_lives WHERE id=?')
      .bind(privateBeforeRanking.runId).first()).toEqual({ claimed_at: now - 25, ranked_at: now });
    expect((await getRankings(other)).me).toEqual({ ...entries[1], rank: 2 });

    // Fill a tie across the cutoff through the same D1 ranking trigger.
    await env.DB.batch([
      env.DB.prepare(`WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n<51)
        INSERT INTO users(login_id,nickname,code,created_at)
        SELECT 'rankfixture' || n, '순위' || n, 'rank-fixture-' || n, ? FROM seq`).bind(now),
      env.DB.prepare(`INSERT INTO verified_lives
        (id,token_hash,ruleset,markets,state,created_at,completed_at,claimed_at,claimed_user_id,final_net_worth)
        SELECT code,'hash',?,?,'{}',?,?,?,id,80 FROM users WHERE code LIKE 'rank-fixture-%'`)
        .bind(LIFE_RULESET, currentMarketSet, now, now, now),
      env.DB.prepare("UPDATE verified_lives SET ranked_at=? WHERE id LIKE 'rank-fixture-%'").bind(now),
    ]);
    const capped = await getRankings(negative);
    expect(capped.total).toBe(55);
    expect(capped.entries).toHaveLength(50);
    expect(capped.entries[0]).toEqual({ rank: 1, nickname: '완주자', finalNetWorth: 2_000_000 });
    expect(capped.entries.slice(1).every((entry: { rank: number }) => entry.rank === 2)).toBe(true);
    expect(capped.me).toEqual({ ...entries[3], rank: 55 });

    await env.DB.prepare('DELETE FROM users WHERE id=?').bind(negative.me.id).run();
    const afterDeletion = await getRankings(negative);
    expect(afterDeletion.total).toBe(54);
    expect(afterDeletion.me).toBeNull();
    await expectError(await rank(negativeRun, other), 409, 'conflict');
  });
});

// Issued generators keep replaying with their own market. Each stored generator also replays a first-chapter delisting.
const SEEDED_GENERATORS = {
  'seeded-v1': { markets: seededLifeMarkets },
  'seeded-v2': { markets: seededLifeMarketsV2, delisting: { runSeed: '00000000000000000000000000000009', stock: 'audition-king', day: 23 } },
  'seeded-v3': { markets: seededLifeMarketsV3, delisting: { runSeed: '0000000000000000000000000000001e', stock: 'geongangjeup-nara', day: 19 } },
} as const;

it('the current generator is covered by the seeded replay test', () => {
  expect(Object.keys(SEEDED_GENERATORS)).toContain(CURRENT_LIFE_MARKET_GENERATOR);
});

it.each(Object.keys(SEEDED_GENERATORS) as (keyof typeof SEEDED_GENERATORS)[])(
  '%s verifies versioned markets, offline settlements, retries and the shared personal best', { timeout: 45_000 }, async marketGenerator => {
    const generator: { markets: typeof seededLifeMarkets; delisting?: { runSeed: string; stock: string; day: number } } = SEEDED_GENERATORS[marketGenerator];
    const stored = generator.delisting !== undefined;
    const failedStock = generator.delisting?.stock ?? 'audition-king';
    const enroll = (extra = {}) => post('/api/life-runs', { ruleset: LIFE_RULESET, marketGenerator, ...extra });
    expect((await enroll({ runSeed: '0'.repeat(32) })).status).toBe(400);
    const first = await enroll();
    expect(first.status).toBe(201);
    const run: Run & { runSeed: string; marketGenerator?: string } = await first.json();
    expect(run.runSeed).toMatch(/^[0-9a-f]{32}$/);
    expect(run.marketGenerator).toBe(stored ? marketGenerator : undefined);
    const another = await (await enroll()).json() as Run & { runSeed: string };
    expect(another.runSeed).not.toBe(run.runSeed);
    const issuedMarkets = generator.markets(run.runSeed);
    const read = async () => JSON.parse((await env.DB.prepare('SELECT state FROM verified_lives WHERE id=?')
      .bind(run.runId).first<string>('state'))!) as VerifiedLife;
    const issued = await read();
    expect(issued.account.seed).toBe(issuedMarkets[0]!.seed);
    const runSeed = generator.delisting?.runSeed ?? run.runSeed;
    const markets = generator.markets(runSeed);
    if (stored) {
      const prepared = freshLife(1, undefined, markets[0]!);
      await env.DB.prepare('UPDATE verified_lives SET state=? WHERE id=?')
        .bind(JSON.stringify({ ...prepared, runSeed, marketGenerator }), run.runId).run();
    }
    let seq = 0;
    let receipt = now;
    let previous: VerifiedLife | undefined;
    for (let chapter = 1; chapter <= markets.length; chapter++) {
      const market = markets[chapter - 1]!;
      const { world } = openChapterMarket(market);
      const local = freshLife(chapter, previous, market);
      const exit = stored && chapter === 1 ? delistedAt(world.seed, failedStock) : undefined;
      if (stored && chapter === 1) expect(exit).toEqual({ day: generator.delisting!.day, minute: TIME.afterClose });
      // Keep the market history through the first delisting, then cover all five transitions.
      local.account.lifeEventDays = exit ? exit.day - local.account.startDay + 4 : 5;
      const shortened = await read();
      shortened.account.lifeEventDays = local.account.lifeEventDays;
      await env.DB.prepare('UPDATE verified_lives SET state=? WHERE id=?')
        .bind(JSON.stringify(shortened), run.runId).run();
      const { account, clock } = local;
      const submit = (number: number, input: object) => post('/api/life-runs/' + run.runId + '/inputs',
        { chapter, seq: number, input }, run.token, { 'X-Dev-Now': String(receipt) });
      async function send(input: object, number = seq + 1) {
        for (let attempt = 0; attempt < 300; attempt++) {
          const response = await submit(number, input);
          if (response.status !== 202) return response;
        }
        throw new Error('Seeded market replay failed to finish');
      }
      async function accept(input: object) {
        const res = await send(input);
        expect(res.status, await res.clone().text()).toBe(200);
        seq++;
      }
      await accept({ kind: 'start', speed: 1 });
      sync(account, world, clock);
      await accept({ kind: 'work', at: clock });
      const at = { day: clock.day, minute: TIME.preOpen + 1 };
      receipt += TIME.realMsPerGameMinuteAt1x;
      const stock = chapter === 1 && stored ? failedStock : 'mirae-chips';
      const order = { kind: 'buy', at, stock, qty: 1 };
      expect((await send({ ...order, price: 1 })).status).toBe(400);
      expect(buy(account, world, at, order.stock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
      await accept(order);
      expect((await send(order, seq)).status).toBe(200);
      expect((await send({ ...order, qty: 2 }, seq)).status).toBe(409);
      expect((await read()).account.ledger.at(-1)).toEqual(account.ledger.at(-1));
      if (exit) {
        // Leave the first share unattended, then buy one more in the last tradable minute.
        const last = { ...exit, minute: exit.minute - 1 };
        receipt += ((last.day - at.day) * (TIME.forcedSleepMinute - TIME.wakeMinute) + last.minute - at.minute) *
          TIME.realMsPerGameMinuteAt1x;
        expect(buy(account, world, last, failedStock, 1, 'cash', CHAPTER_TRADE_RULES).ok).toBe(true);
        const cost = account.holdings[failedStock]!.avg * 2;
        await accept({ ...order, at: last });
        receipt += TIME.realMsPerGameMinuteAt1x;
        expect((await send({ ...order, at: exit })).status).toBe(422);
        const observe = { kind: 'speed', at: exit, speed: 1 };
        await accept(observe);
        expect((await send(observe, seq)).status).toBe(200);
        sync(account, world, exit);
        const verifiedAccount = (await read()).account;
        expect(verifiedAccount).toEqual(JSON.parse(JSON.stringify(account)));
        expect(verifiedAccount.ledger.filter(e => e.kind === 'delisting')).toEqual([
          { ...exit, kind: 'delisting', stock: failedStock, qty: 2, amount: 0, price: 0, pnl: -cost },
        ]);
        expect((await send({ ...order, at: last })).status).toBe(422);
      }
      const deadline = verifiedLifeDeadline(local);
      const result = prepareChapterSettlement(account, world, deadline, 0, sellForChapterTransition, true);
      if (!result.ok) throw new Error('Chapter settlement failed');
      previous = { ...local, account: result.account };
      receipt += 370 * 86_400_000;
      const settle = { kind: 'settle', at: deadline, expectedCash: result.account.cash };
      expect((await send({ ...settle, expectedCash: result.account.cash + 1 })).status).toBe(422);
      await accept(settle);
      const persisted = await read();
      expect(persisted.runSeed).toBe(runSeed);
      expect(persisted.marketGenerator).toBe(stored ? marketGenerator : undefined);
      expect(persisted.account.cash).toBe(result.account.cash);
      if (chapter < markets.length) {
        expect(persisted.marketCheckpoints).toBeUndefined();
        expect(persisted.account.seed).toBe(markets[chapter]!.seed);
      }
    }
    const user: Session = await (await post('/api/signup', {
      loginId: 'seeded_best_' + marketGenerator.slice(-2), nickname: '최고기록', password: 'verified-life-score1',
    })).json();
    const cash = previous!.account.cash;
    const legacy = { runId: randomUUID(), token: newToken() };
    await seedResult(legacy, now, cash - 1, LIFE_RULESET, currentMarketSet);
    expect((await rank(legacy, user)).status).toBe(200);
    expect((await rank(run, user)).status).toBe(200);
    // The second seed exercises the existing ranking trigger with a lower completed amount.
    await env.DB.prepare('UPDATE verified_lives SET completed_at=?,final_net_worth=? WHERE id=?')
      .bind(now, cash - 2, another.runId).run();
    expect((await rank(another, user)).status).toBe(200);
    expect((await getRankings(user)).me.finalNetWorth).toBe(cash);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM verified_life_rankings WHERE user_id=?')
      .bind(user.me.id).first('n')).toBe(1);
  });
