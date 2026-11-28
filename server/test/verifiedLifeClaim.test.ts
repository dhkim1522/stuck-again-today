import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy, unstable_splitSqlQuery, type PlatformProxy } from 'wrangler';
import { lifeMarkets } from '../../src/data/lifeMarkets.ts';
import { LIFE_RULESET } from '../../src/engine/lifeVerification.ts';
import type { Me } from '../../src/net/types.ts';
import { newToken, tokenHash } from '../src/crypto.ts';
import type { Env } from '../src/http.ts';
import worker from '../src/index.ts';

type Run = { runId: string; token: string };
type Session = { token: string; me: Me };
const now = 1_800_000_000_000;
const replay = { seq: 1, chapter: 5, input: { kind: 'start', speed: 2 } };
const historical = { runId: randomUUID(), token: newToken() };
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

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: code, message: code });
}

async function seedResult(run: Run, completed: number | null, amount: number | null) {
  // Use a retired ruleset to exercise completion claims without replaying legacy markets.
  await env.DB.prepare(`INSERT INTO verified_lives
    (id,token_hash,ruleset,markets,state,created_at,seq,completed_at,final_net_worth) VALUES (?,?,'old','[]','{}',?,1,?,?)`)
    .bind(run.runId, await tokenHash(run.token), now - 100, completed, amount).run();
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
      await seedResult(historical, now - 50, 1_234_567);
      await env.DB.prepare('INSERT INTO verified_life_inputs VALUES(?,?,?)')
        .bind(historical.runId, replay.seq, JSON.stringify({ chapter: replay.chapter, input: replay.input })).run();
    }
  }
  const responses = [
    await post('/api/signup', { ...login, nickname: '완주자' }),
    await post('/api/signup', { loginId: 'claim_other', password: 'one-ledger-at-a-time2', nickname: '다른회원' }),
    await post('/api/guest', { nickname: '손님' }),
  ];
  for (const response of responses) {
    if (!response.ok) throw new Error(`Test account creation failed: ${await response.text()}`);
  }
  [owner, other, guest] = await Promise.all(responses.map(response => response.json()));
}, 15_000);

afterAll(async () => {
  await platform?.dispose();
  if (dir) await rm(dir, { force: true, recursive: true });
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
