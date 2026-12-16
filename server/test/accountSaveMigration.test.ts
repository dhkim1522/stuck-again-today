import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { getPlatformProxy, unstable_splitSqlQuery } from 'wrangler';
import { TIME } from '../../src/data/time.ts';
import type { Session, SignupResult } from '../../src/net/types.ts';
import worker from '../src/index.ts';
import type { Env } from '../src/http.ts';

const migrations = new URL('../migrations/', import.meta.url);
const resetWorld = '0004_new_world.sql';
const devTime = 1_800_000_000_000;

test('D1 upgrades preserve accounts and new-world saves across recovery and isolate two accounts', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'account-save-migration-'));
  let dispose: (() => Promise<void>) | undefined;
  try {
    const configPath = join(dir, 'wrangler.jsonc');
    await writeFile(configPath, JSON.stringify({
      name: 'local-account-save-migration',
      compatibility_date: '2026-10-20',
      d1_databases: [{ binding: 'DB', database_name: 'account-save-migration', database_id: randomUUID() }],
    }));
    const platform = await getPlatformProxy<Pick<Env, 'DB'>>({
      configPath, persist: false, remoteBindings: false, envFiles: [],
    });
    dispose = () => platform.dispose();
    const db = platform.env.DB;
    const env: Env = { DB: db, RP_ID: 'game.example.test', DEV_CLOCK: '1' };
    const files = (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort();
    expect(files).toContain(resetWorld);

    async function apply(file: string) {
      const sql = await readFile(new URL(file, migrations), 'utf8');
      await db.batch(unstable_splitSqlQuery(sql).map(statement => db.prepare(statement)));
    }

    const request = (method: string, route: string, token?: string, body?: unknown) =>
      worker.fetch(new Request(`https://api.example.test/api/${route}`, {
        method,
        headers: {
          'X-Dev-Now': String(devTime),
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      }), env);

    async function signUp(loginId: string, nickname: string): Promise<SignupResult> {
      const response = await request('POST', 'signup', undefined, { loginId, nickname, password: 'valid-pass1' });
      expect(response.status, response.ok ? undefined : await response.clone().text()).toBe(200);
      return response.json();
    }

    for (const file of files.filter(file => file < resetWorld)) await apply(file);
    const owner = await signUp('save_owner', '저장주인');
    const other = await signUp('save_other', '다른회원');
    await db.prepare('INSERT INTO saves (user_id,data,rev,saved_at) VALUES (?,?,?,?)')
      .bind(owner.me.id, 'previous-world-save', 4, devTime - 1).run();
    expect(await (await request('GET', 'save', owner.token)).json()).toMatchObject({ data: 'previous-world-save', rev: 4 });

    // This historical migration intentionally clears the old world, while keeping the account and session.
    await apply(resetWorld);
    const me = await request('GET', 'me', owner.token);
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ id: owner.me.id, code: owner.me.code });
    expect((await request('GET', 'save', owner.token)).status).toBe(404);
    const stale = await request('PUT', 'save', owner.token, { data: 'previous-world-save' });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ error: 'old-world' });

    const original = { world: TIME.startDate, data: '{"market":"owner"}', baseRev: 0 };
    const saved = await request('PUT', 'save', owner.token, original);
    expect(saved.status).toBe(200);
    expect(await saved.json()).toEqual({ rev: 1, savedAt: devTime });
    for (const file of files.filter(file => file > resetWorld)) await apply(file);

    expect((await request('GET', 'save')).status).toBe(401);
    expect((await request('GET', `save?userId=${owner.me.id}`, other.token)).status).toBe(404);
    const overwrite = await request('PUT', 'save', other.token, {
      world: TIME.startDate, data: 'foreign-update', baseRev: 1, userId: owner.me.id,
    });
    expect(overwrite.status).toBe(409);
    expect(await overwrite.json()).toMatchObject({ error: 'conflict', rev: 0 });
    const otherData = '{"market":"other"}';
    expect((await request('PUT', 'save', other.token, { ...original, data: otherData })).status).toBe(200);

    const recovery = await request('POST', 'recover', undefined, {
      loginId: owner.me.loginId,
      recoveryCode: owner.recoveryCode,
      newPassword: 'recovered-pass2',
    });
    expect(recovery.status).toBe(200);
    const recovered: Session = await recovery.json();
    expect(recovered.me).toMatchObject({ id: owner.me.id, code: owner.me.code });
    expect((await request('GET', 'save', owner.token)).status).toBe(401);
    const reopened = await request('GET', 'save', recovered.token);
    expect(reopened.status).toBe(200);
    expect(await reopened.json()).toEqual({ data: original.data, rev: 1, savedAt: devTime });
    const otherSave = await request('GET', `save?userId=${owner.me.id}`, other.token);
    expect(otherSave.status).toBe(200);
    expect(await otherSave.json()).toEqual({ data: otherData, rev: 1, savedAt: devTime });
  } finally {
    try {
      await dispose?.();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}, 20_000);
