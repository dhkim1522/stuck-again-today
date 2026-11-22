import { requireMember, requireUser } from '../auth.ts';
import { fromB64url, tokenHash } from '../crypto.ts';
import { bearer, fail, json, readJson, str, type Ctx, type RegisterRoute } from '../http.ts';
import { cleanItems, dueFor, pushEndpointOk, runPushes, stateOf, vapidOf } from '../push.ts';
import { PUSH } from '../rules.ts';

/** 계획을 1분마다 볼지 다시 정한다 (기기가 붙거나 떨어졌을 때) */
async function refreshDue(c: Ctx, userId: number): Promise<void> {
  const row = await c.db.prepare('SELECT * FROM push_plans WHERE user_id = ?').bind(userId).first<Parameters<typeof stateOf>[0]>();
  if (!row) return;
  await c.db.prepare('UPDATE push_plans SET next_due = ? WHERE user_id = ?').bind(await dueFor(c.db, userId, stateOf(row), c.now), userId).run();
}

export function registerPushRoutes(on: RegisterRoute): void {
  /** 서버에 VAPID 열쇠가 있으면 공개 열쇠 (없으면 '' → 게임은 켜 둔 동안의 알림만) */
  on('GET', '/api/push/key', async (c) => json({ key: vapidOf(c.env) ? c.env.VAPID_PUBLIC : '' }));

  // 이 기기의 푸시 구독을 이 로그인에 붙인다. 로그아웃(세션이 지워지면) 함께 지워진다. 한 기기가 다른 계정으로 로그인하면 그 계정으로 옮긴다
  on('PUT', '/api/push/sub', async (c) => {
    const u = await requireMember(c);
    const body = await readJson(c.req);
    const endpoint = str(body.endpoint);
    const keys = (body.keys && typeof body.keys === 'object' ? body.keys : {}) as Record<string, unknown>;
    const p256dh = str(keys.p256dh);
    const auth = str(keys.auth);
    if (!pushEndpointOk(endpoint, c.env.DEV_CLOCK === '1')) fail(400, 'bad-request', '받지 않는 푸시 주소');
    let ok = false;
    try {
      ok = fromB64url(p256dh).length === 65 && fromB64url(auth).length >= 16;
    } catch {
      ok = false;
    }
    if (!ok) fail(400, 'bad-request', '구독 열쇠가 이상하다');
    await c.db.batch([
      c.db
        .prepare(
          `INSERT INTO push_subs (endpoint, user_id, session, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, session = excluded.session, p256dh = excluded.p256dh, auth = excluded.auth, created_at = excluded.created_at`,
        )
        .bind(endpoint, u.id, await tokenHash(bearer(c.req)!), p256dh, auth, c.now),
      // 한 사람의 기기는 최근 것 몇 개만
      c.db
        .prepare('DELETE FROM push_subs WHERE user_id = ? AND endpoint NOT IN (SELECT endpoint FROM push_subs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)')
        .bind(u.id, u.id, PUSH.subsPerUser),
    ]);
    await refreshDue(c, u.id);
    return json({ ok: true });
  });

  on('DELETE', '/api/push/sub', async (c) => {
    const u = await requireUser(c);
    const body = await readJson(c.req);
    await c.db.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_id = ?').bind(str(body.endpoint), u.id).run();
    await refreshDue(c, u.id);
    return json({ ok: true });
  });

  // 앞으로 보낼 알림 계획 (게임이 미리 계산한 것, src/ui/pushPlan.ts). 통째로 바꾸고, 보낸 이름표와 오늘 보낸 수는 그대로 둔다
  on('PUT', '/api/push/plan', async (c) => {
    const u = await requireMember(c);
    const body = await readJson(c.req);
    const items = cleanItems(body.items, c.now) ?? fail(400, 'bad-request', '알림 계획 모양이 다르다');
    const row = await c.db.prepare('SELECT * FROM push_plans WHERE user_id = ?').bind(u.id).first<Parameters<typeof stateOf>[0]>();
    const s = row ? { ...stateOf(row), items } : { items, done: [], date: '', sent: 0, news: 0, quiet: 0 };
    await c.db
      .prepare(
        `INSERT INTO push_plans (user_id, items, done, kst_date, sent, news, quiet, next_due, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET items = excluded.items, next_due = excluded.next_due, updated_at = excluded.updated_at`,
      )
      .bind(u.id, JSON.stringify(items), JSON.stringify(s.done), s.date, s.sent, s.news, s.quiet, await dueFor(c.db, u.id, s, c.now), c.now)
      .run();
    return json({ ok: true, items: items.length });
  });

  // 로컬 시험 전용: 1분마다 도는 일을 지금(X-Dev-Now) 한 번
  on('POST', '/api/push/run', async (c) => {
    if (c.env.DEV_CLOCK !== '1') return fail(404, 'not-found');
    return json(await runPushes(c.env, c.now));
  });
}
