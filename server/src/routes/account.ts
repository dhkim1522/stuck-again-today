import type { Me } from '../../../src/net/types.ts';
import { checkLoginId, checkNickname, checkPassword, FIELD_TEXT, normalizeLoginId, normalizeNickname } from '../../../src/net/validate.ts';
import { profile, requireMember, requireUser, userOf, type UserRow } from '../auth.ts';
import {
  b64url, checkPassword as verifyPassword, checkSecret, hashPassword, hashSecret, newToken, randomBytes, randomCode, randomInt, tokenHash,
} from '../crypto.ts';
import { bearer, fail, HttpError, json, readJson, str, type Ctx, type RegisterRoute } from '../http.ts';
import { CHALLENGE_MS, COLORS, FAIL_LOCK_MS, FRIEND_CODE_LENGTH, MAX_FAILS, RECOVERY_CODE_LENGTH, SESSION_DAYS } from '../rules.ts';
import { isDate, tradingIndex } from '../time.ts';
import { originMatches, parseClientData, verifyAssertion, verifyRegistration, type StoredKey } from '../webauthn.ts';

async function meOf(db: D1Database, u: UserRow): Promise<Me> {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?').bind(u.id).first<{ n: number }>();
  return { ...profile(u), loginId: u.login_id, member: u.login_id != null, passkeys: n?.n ?? 0, pub: u.pub !== 0 };
}

// 검사 규칙은 게임과 같은 src/net/validate.ts
function cleanLoginId(v: unknown): string {
  if (checkLoginId(str(v))) fail(400, 'bad-login-id');
  return normalizeLoginId(str(v));
}

function cleanNickname(v: unknown): string {
  if (checkNickname(str(v))) fail(400, 'bad-nickname');
  return normalizeNickname(str(v));
}

function cleanPassword(v: unknown, loginId: string): string {
  const msg = checkPassword(str(v), loginId);
  if (msg === FIELD_TEXT.passwordSameAsId) fail(400, 'password-same-as-id');
  if (msg) fail(400, 'bad-password');
  return str(v);
}

/** 복구 코드: 띄어쓰기·하이픈을 빼고 대문자로 */
const cleanRecovery = (v: unknown): string => str(v).toUpperCase().replace(/[\s-]/g, '');

async function newSession(c: Ctx, userId: number): Promise<string> {
  const token = newToken();
  await c.db
    .prepare('INSERT INTO sessions (token, user_id, created_at, last_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await tokenHash(token), userId, c.now, c.now, c.now + SESSION_DAYS * 86_400_000)
    .run();
  return token;
}

const byLoginId = (c: Ctx, loginId: string) => c.db.prepare('SELECT * FROM users WHERE login_id = ?').bind(normalizeLoginId(loginId)).first<UserRow>();

/** 새 계정 (친구 코드가 겹치면 다시 뽑는다) */
async function insertUser(
  c: Ctx,
  fields: { loginId: string | null; nickname: string | null; pass: string | null; recovery: string | null; paceDay: number | null },
): Promise<UserRow> {
  for (let i = 0; i < 8; i++) {
    try {
      const row = await c.db
        .prepare('INSERT INTO users (login_id, nickname, pass, recovery, code, color, created_at, pace_day, pace_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *')
        .bind(fields.loginId, fields.nickname, fields.pass, fields.recovery, randomCode(FRIEND_CODE_LENGTH), randomInt(COLORS), c.now, fields.paceDay, fields.paceDay == null ? null : c.now)
        .first<UserRow>();
      if (row) return row;
    } catch (e) {
      const msg = String((e as Error).message);
      if (msg.includes('users.login_id')) fail(409, 'login-id-taken');
      if (!msg.includes('users.code')) throw e;
    }
  }
  return fail(500, 'server', '친구 코드를 만들지 못했다');
}

/** 틀린 횟수로 잠깐 막기 */
function checkLock(c: Ctx, u: UserRow): void {
  if (u.fails >= MAX_FAILS && u.fail_at != null && c.now - u.fail_at < FAIL_LOCK_MS) fail(429, 'too-many-tries');
}

async function noteFail(c: Ctx, u: UserRow): Promise<void> {
  const fresh = u.fail_at == null || c.now - u.fail_at > FAIL_LOCK_MS;
  await c.db.prepare('UPDATE users SET fails = ?, fail_at = ? WHERE id = ?').bind(fresh ? 1 : u.fails + 1, c.now, u.id).run();
}

export function registerAccountRoutes(on: RegisterRoute): void {
  // 손님: 초대 링크로 들어와 가입 없이 시작한 사람 (선물을 받으려면 누구인지 알아야 해서). 닉네임은 규칙에 맞을 때만
  on('POST', '/api/guest', async (c) => {
    const body = await readJson(c.req);
    const nickname = checkNickname(str(body.nickname)) ? null : normalizeNickname(str(body.nickname));
    const u = await insertUser(c, { loginId: null, nickname, pass: null, recovery: null, paceDay: null });
    return json({ token: await newSession(c, u.id), me: await meOf(c.db, u) });
  });

  // 가입 창이 입력하는 동안 묻는다: 그 아이디를 쓸 수 있나 (규칙에 맞고 겹치지 않나, 대소문자 구분 없이)
  on('GET', '/api/login-id/:id', async (c, [id]) => {
    const v = str(id);
    return json({ available: !checkLoginId(v) && !(await byLoginId(c, v)) });
  });

  // 간단 가입: 아이디(로그인용)·닉네임(친구에게 보임)·비밀번호
  on('POST', '/api/signup', async (c) => {
    const body = await readJson(c.req);
    const loginId = cleanLoginId(body.loginId);
    const nickname = cleanNickname(body.nickname);
    const password = cleanPassword(body.password, loginId);
    const paceDay = isDate(body.gameDate) && tradingIndex(body.gameDate) >= 0 ? tradingIndex(body.gameDate) : null;
    if (await byLoginId(c, loginId)) fail(409, 'login-id-taken');
    const recoveryCode = randomCode(RECOVERY_CODE_LENGTH);
    const pass = await hashPassword(password);
    const recovery = await hashSecret(recoveryCode);
    const guest = await userOf(c);
    let u: UserRow;
    if (guest) {
      // 손님이 가입하면 같은 계정에 아이디를 붙인다 (받은 선물·친구가 그대로)
      if (guest.login_id != null) fail(400, 'bad-request', '이미 가입했다');
      try {
        u = (await c.db
          .prepare('UPDATE users SET login_id = ?, nickname = ?, pass = ?, recovery = ?, pace_day = COALESCE(pace_day, ?), pace_at = COALESCE(pace_at, ?) WHERE id = ? RETURNING *')
          .bind(loginId, nickname, pass, recovery, paceDay, paceDay == null ? null : c.now, guest.id)
          .first<UserRow>())!;
      } catch (e) {
        if (String((e as Error).message).includes('users.login_id')) fail(409, 'login-id-taken');
        throw e;
      }
    } else {
      u = await insertUser(c, { loginId, nickname, pass, recovery, paceDay });
    }
    return json({ token: await newSession(c, u.id), me: await meOf(c.db, u), recoveryCode });
  });

  on('POST', '/api/login', async (c) => {
    const body = await readJson(c.req);
    const password = str(body.password);
    const u = str(body.loginId).trim() ? await byLoginId(c, str(body.loginId)) : null;
    if (!u || !u.pass) {
      // 없는 아이디도 같은 만큼 걸리게
      await hashPassword(password || 'x');
      return fail(401, 'wrong-login');
    }
    checkLock(c, u);
    const { ok, rehash } = await verifyPassword(password, u.pass);
    if (!ok) {
      await noteFail(c, u);
      return fail(401, 'wrong-login');
    }
    await c.db.prepare('UPDATE users SET fails = 0, fail_at = NULL, pass = COALESCE(?, pass) WHERE id = ?').bind(rehash ? await hashPassword(password) : null, u.id).run();
    return json({ token: await newSession(c, u.id), me: await meOf(c.db, u) });
  });

  on('POST', '/api/logout', async (c) => {
    const token = bearer(c.req);
    if (token) await c.db.prepare('DELETE FROM sessions WHERE token = ?').bind(await tokenHash(token)).run();
    return json({ ok: true });
  });

  // 복구 코드로 비밀번호 다시 정하기. 다른 기기의 로그인은 모두 끊는다. 복구 코드는 그대로 쓸 수 있다
  on('POST', '/api/recover', async (c) => {
    const body = await readJson(c.req);
    const code = cleanRecovery(body.recoveryCode);
    const u = str(body.loginId).trim() ? await byLoginId(c, str(body.loginId)) : null;
    if (!u || !u.recovery || !u.login_id) return fail(401, 'wrong-code');
    checkLock(c, u);
    if (!(await checkSecret(code, u.recovery))) {
      await noteFail(c, u);
      return fail(401, 'wrong-code');
    }
    const password = cleanPassword(body.newPassword, u.login_id);
    await c.db.batch([
      c.db.prepare('UPDATE users SET pass = ?, fails = 0, fail_at = NULL WHERE id = ?').bind(await hashPassword(password), u.id),
      c.db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
    ]);
    return json({ token: await newSession(c, u.id), me: await meOf(c.db, u) });
  });

  on('GET', '/api/me', async (c) => json(await meOf(c.db, await requireUser(c))));

  // 닉네임·아바타 색·"친구에게 내 기록 보이기" 바꾸기
  on('PUT', '/api/me', async (c) => {
    const u = await requireUser(c);
    const body = await readJson(c.req);
    if (body.color !== undefined) {
      if (!Number.isInteger(body.color) || (body.color as number) < 0 || (body.color as number) >= COLORS) fail(400, 'bad-request');
      u.color = body.color as number;
    }
    if (body.nickname !== undefined) u.nickname = cleanNickname(body.nickname);
    if (body.pub !== undefined) {
      if (typeof body.pub !== 'boolean') fail(400, 'bad-request');
      u.pub = body.pub ? 1 : 0;
    }
    await c.db.prepare('UPDATE users SET color = ?, nickname = ?, pub = ? WHERE id = ?').bind(u.color, u.nickname, u.pub, u.id).run();
    return json(await meOf(c.db, u));
  });
}

async function newChallenge(c: Ctx, kind: 'reg' | 'auth', userId: number | null): Promise<string> {
  const challenge = b64url(randomBytes(32));
  await c.db.batch([
    c.db.prepare('DELETE FROM challenges WHERE expires_at < ?').bind(c.now),
    c.db.prepare('INSERT INTO challenges (challenge, kind, user_id, expires_at) VALUES (?, ?, ?, ?)').bind(challenge, kind, userId, c.now + CHALLENGE_MS),
  ]);
  return challenge;
}

/** 문제를 한 번 쓰고 지운다. 맞는 문제가 없으면 실패 */
async function takeChallenge(c: Ctx, challenge: string, kind: 'reg' | 'auth'): Promise<{ user_id: number | null }> {
  const row = await c.db.prepare('DELETE FROM challenges WHERE challenge = ? AND kind = ? AND expires_at >= ? RETURNING user_id').bind(challenge, kind, c.now).first<{ user_id: number | null }>();
  return row ?? fail(400, 'passkey-failed', '문제가 맞지 않다');
}

function checkOrigin(c: Ctx, origin: string): void {
  if (!originMatches(origin, c.env.RP_ID)) fail(400, 'passkey-failed', '출처가 맞지 않다');
}

export function registerPasskeyRoutes(on: RegisterRoute): void {
  on('POST', '/api/passkey/register/options', async (c) => {
    const u = await requireMember(c);
    const keys = await c.db.prepare('SELECT id FROM passkeys WHERE user_id = ?').bind(u.id).all<{ id: string }>();
    return json({
      challenge: await newChallenge(c, 'reg', u.id),
      rp: { id: c.env.RP_ID, name: c.env.RP_NAME ?? '오늘도 물렸다' },
      user: { id: b64url(new TextEncoder().encode(`u${u.id}`)), name: u.login_id, displayName: u.nickname ?? u.login_id },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
      attestation: 'none',
      timeout: CHALLENGE_MS,
      excludeCredentials: keys.results.map((k) => ({ type: 'public-key', id: k.id })),
    });
  });

  on('POST', '/api/passkey/register', async (c) => {
    const u = await requireMember(c);
    const body = await readJson<{ rawId?: unknown; response?: { clientDataJSON?: unknown; attestationObject?: unknown } }>(c.req);
    const { rawId, response } = body;
    if (typeof rawId !== 'string' || typeof response?.clientDataJSON !== 'string' || typeof response.attestationObject !== 'string') return fail(400, 'bad-request');
    try {
      const { data } = parseClientData(response.clientDataJSON);
      if (data.type !== 'webauthn.create') fail(400, 'passkey-failed');
      checkOrigin(c, data.origin);
      const ch = await takeChallenge(c, data.challenge, 'reg');
      if (ch.user_id !== u.id) fail(400, 'passkey-failed');
      const reg = await verifyRegistration({ clientDataJSON: response.clientDataJSON, attestationObject: response.attestationObject, rawId, rpId: c.env.RP_ID });
      await c.db
        .prepare('INSERT INTO passkeys (id, user_id, alg, jwk, sign_count, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(reg.credentialId, u.id, reg.key.alg, JSON.stringify(reg.key.jwk), reg.signCount, c.now)
        .run();
    } catch (e) {
      if (e instanceof HttpError) throw e;
      return fail(400, 'passkey-failed', (e as Error).message);
    }
    return json(await meOf(c.db, u));
  });

  // 아이디(loginId)를 주면 그 사람의 키만, 안 주면 기기에 있는 키 아무거나(아이디 없이 지문만으로)
  on('POST', '/api/passkey/login/options', async (c) => {
    const body = await readJson(c.req);
    let allow: { type: string; id: string }[] = [];
    let userId: number | null = null;
    if (str(body.loginId).trim()) {
      const u = await byLoginId(c, str(body.loginId));
      if (u) {
        userId = u.id;
        const keys = await c.db.prepare('SELECT id FROM passkeys WHERE user_id = ?').bind(u.id).all<{ id: string }>();
        allow = keys.results.map((k) => ({ type: 'public-key', id: k.id }));
      }
    }
    return json({ challenge: await newChallenge(c, 'auth', userId), rpId: c.env.RP_ID, allowCredentials: allow, userVerification: 'preferred', timeout: CHALLENGE_MS });
  });

  on('POST', '/api/passkey/login', async (c) => {
    const body = await readJson<{ id?: unknown; response?: { clientDataJSON?: unknown; authenticatorData?: unknown; signature?: unknown } }>(c.req);
    const { id, response } = body;
    if (typeof id !== 'string' || typeof response?.clientDataJSON !== 'string' || typeof response.authenticatorData !== 'string' || typeof response.signature !== 'string') {
      return fail(400, 'bad-request');
    }
    let userId: number;
    try {
      const { raw, data } = parseClientData(response.clientDataJSON);
      if (data.type !== 'webauthn.get') fail(400, 'passkey-failed');
      checkOrigin(c, data.origin);
      const ch = await takeChallenge(c, data.challenge, 'auth');
      const key = await c.db.prepare('SELECT * FROM passkeys WHERE id = ?').bind(id).first<{ id: string; user_id: number; alg: number; jwk: string; sign_count: number }>();
      if (!key) return fail(401, 'passkey-failed', '모르는 키');
      if (ch.user_id != null && ch.user_id !== key.user_id) fail(401, 'passkey-failed');
      const stored: StoredKey = { alg: key.alg, jwk: JSON.parse(key.jwk) as JsonWebKey };
      const r = await verifyAssertion({ clientDataRaw: raw, authenticatorData: response.authenticatorData, signature: response.signature, rpId: c.env.RP_ID, key: stored, storedCount: key.sign_count });
      await c.db.prepare('UPDATE passkeys SET sign_count = ?, last_at = ? WHERE id = ?').bind(r.signCount, c.now, key.id).run();
      userId = key.user_id;
    } catch (e) {
      if (e instanceof HttpError) throw e;
      return fail(401, 'passkey-failed', (e as Error).message);
    }
    const u = (await c.db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<UserRow>())!;
    return json({ token: await newSession(c, u.id), me: await meOf(c.db, u) });
  });
}
