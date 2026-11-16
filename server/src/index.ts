// 오늘도 물렸다 서버 (Cloudflare Workers + D1). 계정·이어 하기·패스키, 친구와 지금 상태 한 장, 초대 복권, 친구 시작 선물.
// 길은 모두 /api/... 아래. 게임 화면은 따로(Cloudflare Pages)라 CORS로 부른다.

import { STOCKS } from '../../src/data/stocks.ts';
import { TIME } from '../../src/data/time.ts';
import type { ErrorCode, Friend, Me, Message, Profile, Reward, Snapshot, SnapshotHolding, StoredSnapshot, Ticket } from '../../src/net/types.ts';
import { b64url, checkPassword as verifyPassword, checkSecret, drawPrize, fromB64url, hashPassword, hashSecret, newToken, randomBytes, randomCode, randomInt, tokenHash } from './crypto.ts';
import { bearer, CORS, errorResponse, fail, HttpError, json, nowOf, readJson, type Env } from './http.ts';
import { cleanItems, dueFor, pushEndpointOk, runPushes, stateOf, vapidOf } from './push.ts';
import {
  CHALLENGE_MS,
  COLORS,
  FAIL_LOCK_MS,
  FRIEND_CODE_LENGTH,
  FRIENDS,
  JOIN_GIFT_QTY,
  JOIN_WINDOW_DAYS,
  MAX_FAILS,
  PACE_HOURS,
  PUSH,
  RATE,
  RECOVERY_CODE_LENGTH,
  SAVE_MAX_BYTES,
  SESSION_DAYS,
  SNAPSHOT_LIMITS,
  TICKETS_PER_DAY,
} from './rules.ts';
import { isDate, kst, maxReachableIndex, tradingIndex } from './time.ts';
import { checkLoginId, checkNickname, checkPassword, cleanMessage, FIELD_TEXT, normalizeLoginId, normalizeNickname } from '../../src/net/validate.ts';
import { originMatches, parseClientData, verifyAssertion, verifyRegistration, type StoredKey } from './webauthn.ts';

interface UserRow {
  id: number;
  login_id: string | null;
  nickname: string | null;
  pass: string | null;
  recovery: string | null;
  code: string;
  color: number;
  created_at: number;
  pace_day: number | null;
  pace_at: number | null;
  fails: number;
  fail_at: number | null;
  /** 마지막 접속 신호 */
  seen_at: number | null;
  /** 친구에게 내 기록 보이기 (1 켬, 0 끔) */
  pub: number;
}

interface Ctx {
  req: Request;
  env: Env;
  db: D1Database;
  now: number;
  url: URL;
}

type Handler = (c: Ctx, params: string[]) => Promise<Response>;

// ───────────── 계정 도구 ─────────────

/** 친구에게 보이는 나 (아이디는 넣지 않는다) */
const profile = (u: Pick<UserRow, 'id' | 'nickname' | 'code' | 'color'>): Profile => ({ id: u.id, nickname: u.nickname, code: u.code, color: u.color });

async function meOf(db: D1Database, u: UserRow): Promise<Me> {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?').bind(u.id).first<{ n: number }>();
  return { ...profile(u), loginId: u.login_id, member: u.login_id != null, passkeys: n?.n ?? 0, pub: u.pub !== 0 };
}

// 검사 규칙은 게임과 같은 src/net/validate.ts
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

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

async function userOf(c: Ctx): Promise<UserRow | null> {
  const token = bearer(c.req);
  if (!token) return null;
  const hash = await tokenHash(token);
  const row = await c.db
    .prepare('SELECT u.*, s.last_at AS s_last, s.expires_at AS s_exp FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?')
    .bind(hash)
    .first<UserRow & { s_last: number; s_exp: number }>();
  if (!row || row.s_exp < c.now) return null;
  // 하루에 한 번만 쓴다 (D1 쓰기 아끼기)
  if (c.now - row.s_last > 86_400_000) await c.db.prepare('UPDATE sessions SET last_at = ? WHERE token = ?').bind(c.now, hash).run();
  return row;
}

async function requireUser(c: Ctx): Promise<UserRow> {
  return (await userOf(c)) ?? fail(401, 'need-login');
}

/** 친구·지금 상태·복권은 간단 가입을 한 사람만 */
async function requireMember(c: Ctx): Promise<UserRow> {
  const u = await requireUser(c);
  if (u.login_id == null) fail(403, 'need-signup');
  return u;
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

const paceHours = (env: Env) => (env.PACE_HOURS != null && env.PACE_HOURS !== '' ? Number(env.PACE_HOURS) : PACE_HOURS);

// ───────────── 길 ─────────────

const routes: [string, RegExp, Handler][] = [];
const on = (method: string, path: string, h: Handler) => routes.push([method, new RegExp(`^${path.replace(/:(\w+)/g, '([^/]+)')}$`), h]);

on('GET', '/api/time', async (c) => json(kst(c.now)));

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

// ───────────── 이어 하기 (저장 올리기·받기) ─────────────

/**
 * 세상이 새로 열리기 전(2026-11-17, 시작 날짜를 2026년 1월로)의 게임이 보낸 저장·스냅샷은 받지 않는다.
 * 그 판의 게임은 world를 보내지 않는다. 열린 채로 남은 옛 창이 새 세상의 기록을 덮지 않게 (migrations/0004_new_world.sql)
 */
function oldWorld(world: unknown): void {
  if (world !== TIME.startDate) fail(409, 'old-world', '예전 세상의 기록');
}

on('GET', '/api/save', async (c) => {
  const u = await requireUser(c);
  const row = await c.db.prepare('SELECT data, rev, saved_at FROM saves WHERE user_id = ?').bind(u.id).first<{ data: string; rev: number; saved_at: number }>();
  if (!row) return fail(404, 'not-found');
  return json({ data: row.data, rev: row.rev, savedAt: row.saved_at });
});

// baseRev를 주면 서버의 rev가 그것일 때만 덮는다(다른 기기에서 먼저 올렸으면 conflict). 안 주면 그냥 덮는다
on('PUT', '/api/save', async (c) => {
  const u = await requireUser(c);
  const body = await readJson<{ data?: unknown; baseRev?: unknown; world?: unknown }>(c.req, SAVE_MAX_BYTES + 1_000);
  if (typeof body.data !== 'string' || !body.data) fail(400, 'bad-request');
  oldWorld(body.world);
  const data = body.data as string;
  if (new TextEncoder().encode(data).length > SAVE_MAX_BYTES) fail(413, 'too-big');
  let row: { rev: number } | null;
  if (body.baseRev === undefined || body.baseRev === null) {
    row = await c.db
      .prepare('INSERT INTO saves (user_id, data, rev, saved_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, rev = saves.rev + 1, saved_at = excluded.saved_at RETURNING rev')
      .bind(u.id, data, c.now)
      .first();
  } else if (body.baseRev === 0) {
    row = await c.db.prepare('INSERT INTO saves (user_id, data, rev, saved_at) VALUES (?, ?, 1, ?) ON CONFLICT(user_id) DO NOTHING RETURNING rev').bind(u.id, data, c.now).first();
  } else if (Number.isInteger(body.baseRev)) {
    row = await c.db.prepare('UPDATE saves SET data = ?, rev = rev + 1, saved_at = ? WHERE user_id = ? AND rev = ? RETURNING rev').bind(data, c.now, u.id, body.baseRev).first();
  } else {
    return fail(400, 'bad-request');
  }
  if (!row) {
    const cur = await c.db.prepare('SELECT rev, saved_at FROM saves WHERE user_id = ?').bind(u.id).first<{ rev: number; saved_at: number }>();
    return json({ error: 'conflict', rev: cur?.rev ?? 0, savedAt: cur?.saved_at ?? 0 }, 409);
  }
  return json({ rev: row.rev, savedAt: c.now });
});

// ───────────── 패스키 ─────────────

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

// ───────────── 친구 ─────────────

interface SnapshotRow {
  held: number;
  total_rate: number;
  holdings: string;
  date: string;
  minute: number;
  saved_at: number;
}

const snapshotOf = (r: SnapshotRow): StoredSnapshot => ({
  held: r.held,
  totalRate: r.total_rate,
  holdings: JSON.parse(r.holdings) as SnapshotHolding[],
  date: r.date,
  minute: r.minute,
  savedAt: r.saved_at,
});

// 친구마다: 기록 공개·접속 신호·최신 한 장, 그 친구가 보낸 메시지 중 내가 안 읽은 수와 가장 늦은 것
const FRIEND_SELECT = `SELECT u.id, u.nickname, u.code, u.color, u.pub, u.seen_at, f.created_at AS since,
    s.held, s.total_rate, s.holdings, s.date, s.minute, s.saved_at,
    (SELECT COUNT(*) FROM messages m WHERE m.to_id = f.user_id AND m.from_id = u.id AND m.read_at IS NULL) AS unread,
    (SELECT MAX(m.id) FROM messages m WHERE m.to_id = f.user_id AND m.from_id = u.id AND m.read_at IS NULL) AS last_id
  FROM friends f JOIN users u ON u.id = f.friend_id LEFT JOIN snapshots s ON s.user_id = u.id`;

type FriendRow = UserRow & { since: number; unread: number; last_id: number | null } & { [K in keyof SnapshotRow]: SnapshotRow[K] | null };

/**
 * 서버의 친구 한 줄 → 게임에 보내는 모양. 친구가 기록을 끄면(pub 0) 이름·색·코드만:
 * 접속 중·마지막 접속·보유 금액·종목은 아예 보내지 않는다(기획서 7장 "친구 화면")
 */
function friendOf(c: Ctx, r: FriendRow, last: Map<number, { text: string; at: number }>): Friend {
  const pub = r.pub !== 0;
  const l = r.last_id != null ? last.get(r.last_id) : undefined;
  return {
    ...profile(r),
    since: r.since,
    pub,
    online: pub && r.seen_at != null && c.now - r.seen_at < FRIENDS.onlineMs,
    seenAt: pub ? r.seen_at : null,
    snapshot: pub && r.saved_at != null ? snapshotOf(r as unknown as SnapshotRow) : null,
    unread: r.unread,
    lastUnread: l && r.last_id != null ? { id: r.last_id, text: l.text, at: l.at } : null,
  };
}

/** 친구 줄들의 "안 읽은 것 중 가장 늦은 메시지" 글 */
async function lastTexts(c: Ctx, rows: FriendRow[]): Promise<Map<number, { text: string; at: number }>> {
  const ids = rows.map((r) => r.last_id).filter((x): x is number => x != null);
  const out = new Map<number, { text: string; at: number }>();
  if (!ids.length) return out;
  const got = await c.db
    .prepare(`SELECT id, text, created_at FROM messages WHERE id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all<{ id: number; text: string; created_at: number }>();
  for (const m of got.results) out.set(m.id, { text: m.text, at: m.created_at });
  return out;
}

async function friendRows(c: Ctx, where: string, ...args: unknown[]): Promise<Friend[]> {
  const rows = (await c.db.prepare(`${FRIEND_SELECT} WHERE ${where} ORDER BY f.created_at, f.rowid`).bind(...args).all<FriendRow>()).results;
  const last = await lastTexts(c, rows);
  return rows.map((r) => friendOf(c, r, last));
}

const cleanCode = (v: unknown): string => (typeof v === 'string' ? v.toUpperCase().replace(/\s/g, '') : '');

/**
 * 도배 막기: 그 사람의 그 일이 창(RATE) 안에서 몇 번째인지 세고, 넘으면 429 'too-many'.
 * 창이 지났으면 1부터 다시 센다 (사람마다 일마다 한 줄)
 */
async function limit(c: Ctx, userId: number, kind: keyof typeof RATE): Promise<void> {
  const [max, win] = RATE[kind];
  const row = await c.db
    .prepare(
      `INSERT INTO rates (user_id, kind, since, n) VALUES (?, ?, ?, 1)
       ON CONFLICT(user_id, kind) DO UPDATE SET
         n = CASE WHEN rates.since <= ? THEN 1 ELSE rates.n + 1 END,
         since = CASE WHEN rates.since <= ? THEN excluded.since ELSE rates.since END
       RETURNING n`,
    )
    .bind(userId, kind, c.now, c.now - win, c.now - win)
    .first<{ n: number }>();
  if ((row?.n ?? 0) > max) fail(429, 'too-many');
}

/** 두 사람 사이에 차단이 있나 (어느 쪽이든) */
async function blockedBetween(c: Ctx, a: number, b: number): Promise<boolean> {
  return !!(await c.db.prepare('SELECT 1 AS x FROM blocks WHERE (user_id = ? AND blocked_id = ?) OR (user_id = ? AND blocked_id = ?)').bind(a, b, b, a).first());
}

/** 코드로 가입한 사람 찾기 */
const memberByCode = (c: Ctx, code: string) => c.db.prepare('SELECT * FROM users WHERE code = ? AND login_id IS NOT NULL').bind(cleanCode(code)).first<UserRow>();

const pairOf = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** 둘을 서로의 친구에서 빼고 둘 사이 메시지를 지운다 (친구 끊기·차단) */
function unfriendStmts(c: Ctx, a: number, b: number): D1PreparedStatement[] {
  const [lo, hi] = pairOf(a, b);
  return [
    c.db.prepare('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)').bind(a, b, b, a),
    c.db.prepare('DELETE FROM messages WHERE lo = ? AND hi = ?').bind(lo, hi),
  ];
}

// 접속 신호: 게임 화면이 보이는 동안 1분마다. 3분 안에 신호가 있으면 친구에게 "접속 중"
on('POST', '/api/presence', async (c) => {
  const u = await requireMember(c);
  if (u.seen_at == null || c.now - u.seen_at >= FRIENDS.seenWriteMs) await c.db.prepare('UPDATE users SET seen_at = ? WHERE id = ?').bind(c.now, u.id).run();
  return json({ ok: true });
});

// 친구 목록 (추가한 순서): 사람마다 기록 공개·접속·최신 한 장·안 읽은 메시지
on('GET', '/api/friends', async (c) => {
  const u = await requireMember(c);
  return json({ friends: await friendRows(c, 'f.user_id = ?', u.id) });
});

// 코드로 찾기. 둘 사이에 차단이 있으면(어느 쪽이든) 없는 코드처럼
on('GET', '/api/friends/lookup/:code', async (c, [code]) => {
  const me = await requireMember(c);
  await limit(c, me.id, 'lookup');
  const u = await memberByCode(c, str(code));
  if (!u || (u.id !== me.id && (await blockedBetween(c, me.id, u.id)))) return fail(404, 'not-found');
  return json(profile(u));
});

on('POST', '/api/friends', async (c) => {
  const me = await requireMember(c);
  const body = await readJson(c.req);
  const code = cleanCode(body.code);
  if (code.length !== FRIEND_CODE_LENGTH) fail(400, 'bad-request');
  await limit(c, me.id, 'friend');
  const u = await memberByCode(c, code);
  if (!u) return fail(404, 'not-found');
  if (u.id === me.id) fail(400, 'self');
  // 차단한 사람·차단당한 사람은 코드로 다시 추가할 수 없다 (차단을 풀면 다시 된다)
  if (await blockedBetween(c, me.id, u.id)) return fail(404, 'not-found');
  const res = await c.db.batch([
    c.db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').bind(me.id, u.id, c.now),
    c.db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').bind(u.id, me.id, c.now),
  ]);
  if (!res[0]!.meta.changes) fail(409, 'already-friends');
  const [f] = await friendRows(c, 'f.user_id = ? AND f.friend_id = ?', me.id, u.id);
  return json(f);
});

// 친구 끊기: 서로의 목록에서 빠지고 둘 사이 메시지도 지운다. 친구가 아니어도 됐다고 한다
on('DELETE', '/api/friends/:code', async (c, [code]) => {
  const me = await requireMember(c);
  await limit(c, me.id, 'friend');
  const u = await memberByCode(c, str(code));
  if (u && u.id !== me.id) await c.db.batch(unfriendStmts(c, me.id, u.id));
  return json({ ok: true });
});

// ───────────── 차단 ─────────────

// 차단: 친구에서 빠지고(서로) 메시지를 지운다. 그 뒤로 서로 메시지·코드로 추가가 안 된다
on('POST', '/api/blocks', async (c) => {
  const me = await requireMember(c);
  const body = await readJson(c.req);
  await limit(c, me.id, 'friend');
  const u = await memberByCode(c, str(body.code));
  if (!u) return fail(404, 'not-found');
  if (u.id === me.id) fail(400, 'self');
  await c.db.batch([c.db.prepare('INSERT OR IGNORE INTO blocks (user_id, blocked_id, created_at) VALUES (?, ?, ?)').bind(me.id, u.id, c.now), ...unfriendStmts(c, me.id, u.id)]);
  return json({ ok: true });
});

// 내가 차단한 사람 (차단한 순서)
on('GET', '/api/blocks', async (c) => {
  const me = await requireMember(c);
  const rows = await c.db
    .prepare('SELECT u.id, u.nickname, u.code, u.color FROM blocks b JOIN users u ON u.id = b.blocked_id WHERE b.user_id = ? ORDER BY b.created_at, b.rowid')
    .bind(me.id)
    .all<Pick<UserRow, 'id' | 'nickname' | 'code' | 'color'>>();
  return json({ blocked: rows.results.map(profile) });
});

// 차단 풀기: 다시 코드로 추가할 수 있다 (저절로 친구가 되지는 않는다)
on('DELETE', '/api/blocks/:code', async (c, [code]) => {
  const me = await requireMember(c);
  await limit(c, me.id, 'friend');
  const u = await memberByCode(c, str(code));
  if (u) await c.db.prepare('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?').bind(me.id, u.id).run();
  return json({ ok: true });
});

// ───────────── 1:1 메시지 ─────────────

/** 서로 친구인 그 사람 (아니면 403 'not-friends'. 차단하면 친구에서 빠지므로 차단한 사이도 여기서 걸린다) */
async function friendByCode(c: Ctx, me: UserRow, code: string): Promise<UserRow> {
  const u = await memberByCode(c, code);
  if (!u || u.id === me.id) return fail(404, 'not-found');
  const both = await c.db.prepare('SELECT COUNT(*) AS n FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)').bind(me.id, u.id, u.id, me.id).first<{ n: number }>();
  if ((both?.n ?? 0) < 2) fail(403, 'not-friends');
  return u;
}

interface MessageRow {
  id: number;
  from_id: number;
  text: string;
  created_at: number;
  read_at: number | null;
}

const messageOf = (me: number, r: MessageRow): Message => ({ id: r.id, mine: r.from_id === me, text: r.text, at: r.created_at, read: r.read_at != null });

// 그 친구와의 메시지 (오래된 것부터, 최근 FRIENDS.keepPerPair개, keepDays 안). after=<번호>면 그보다 새것만.
// read=1이면 그 친구가 보낸 것을 읽은 것으로 (대화를 열어 둔 동안)
on('GET', '/api/messages/:code', async (c, [code]) => {
  const me = await requireMember(c);
  const u = await friendByCode(c, me, str(code));
  const [lo, hi] = pairOf(me.id, u.id);
  if (c.url.searchParams.get('read') === '1') {
    await c.db.prepare('UPDATE messages SET read_at = ? WHERE to_id = ? AND from_id = ? AND read_at IS NULL').bind(c.now, me.id, u.id).run();
  }
  const after = Math.max(0, Math.floor(Number(c.url.searchParams.get('after')) || 0));
  const rows = await c.db
    .prepare('SELECT id, from_id, text, created_at, read_at FROM messages WHERE lo = ? AND hi = ? AND id > ? AND created_at >= ? ORDER BY id DESC LIMIT ?')
    .bind(lo, hi, after, c.now - FRIENDS.keepDays * 86_400_000, FRIENDS.keepPerPair)
    .all<MessageRow>();
  return json({ messages: rows.results.reverse().map((r) => messageOf(me.id, r)) });
});

// 보내기: 1~40자, 줄바꿈 없음, 서로 친구일 때만, 1분에 10개·한 시간에 120개까지. 두 사람 사이에는 최근 100개·90일만 남긴다
on('POST', '/api/messages/:code', async (c, [code]) => {
  const me = await requireMember(c);
  const body = await readJson(c.req);
  const text = cleanMessage(body.text) ?? fail(400, 'bad-message');
  const u = await friendByCode(c, me, str(code));
  await limit(c, me.id, 'message');
  await limit(c, me.id, 'messageHour');
  const [lo, hi] = pairOf(me.id, u.id);
  const res = await c.db.batch([
    c.db.prepare('INSERT INTO messages (from_id, to_id, lo, hi, text, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, from_id, text, created_at, read_at').bind(me.id, u.id, lo, hi, text, c.now),
    c.db
      .prepare(
        `DELETE FROM messages WHERE lo = ? AND hi = ? AND (created_at < ? OR id <= (SELECT id FROM messages WHERE lo = ? AND hi = ? ORDER BY id DESC LIMIT 1 OFFSET ?))`,
      )
      .bind(lo, hi, c.now - FRIENDS.keepDays * 86_400_000, lo, hi, FRIENDS.keepPerPair),
  ]);
  return json(messageOf(me.id, res[0]!.results[0] as MessageRow));
});

// ───────────── 내 지금 상태 한 장 ─────────────

function cleanSnapshot(body: Record<string, unknown>): Snapshot {
  const L = SNAPSHOT_LIMITS;
  const num = (v: unknown, lo: number, hi: number, what: string) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : fail(400, 'bad-request', what));
  const held = Math.round(num(body.held, 0, L.held, '보유 금액'));
  const totalRate = num(body.totalRate, -1, 1000, '누적 수익률');
  if (!isDate(body.date)) fail(400, 'bad-request', '날짜');
  const minute = num(body.minute, 0, 1560, '시각');
  if (!Array.isArray(body.holdings) || body.holdings.length > L.holdings) fail(400, 'bad-request', '보유 종목');
  const holdings: SnapshotHolding[] = [];
  const seen = new Set<string>();
  for (const h of body.holdings as unknown[]) {
    const x = h as Partial<SnapshotHolding> | null;
    if (!x || typeof x.stock !== 'string' || x.stock.length > L.stock || !/^[A-Za-z0-9._-]+$/.test(x.stock) || seen.has(x.stock)) fail(400, 'bad-request', '보유 종목');
    seen.add(x!.stock!);
    const one: SnapshotHolding = { stock: x!.stock!, rate: num(x!.rate, -1, 1000, '종목 수익률') };
    // 평균 매수가 (2026-11-16부터. 예전 게임은 보내지 않는다)
    if (x!.avg !== undefined) one.avg = Math.round(num(x!.avg, 0, L.held, '평균 매수가'));
    holdings.push(one);
  }
  return { held, totalRate, holdings, date: body.date as string, minute: Math.floor(minute) };
}

// 게임이 열려 있을 때 올린다. 서버에는 사람마다 최신 한 장만. 게임 시각이 앞의 것보다 이르면 두지 않는다(kept: false).
// 시계 조작 막기: 게임 날짜가 서버 시각으로 갈 수 있는 것보다 빠르면 'too-fast'
on('PUT', '/api/snapshot', async (c) => {
  const u = await requireMember(c);
  const body = await readJson(c.req);
  oldWorld(body.world);
  const snap = cleanSnapshot(body);
  const day = tradingIndex(snap.date);
  if (day < 0) fail(400, 'not-trading-day');
  if (u.pace_day == null || u.pace_at == null) {
    await c.db.prepare('UPDATE users SET pace_day = ?, pace_at = ? WHERE id = ?').bind(day, c.now, u.id).run();
  } else if (day > maxReachableIndex(u.pace_day, u.pace_at, c.now, paceHours(c.env))) {
    fail(409, 'too-fast', '게임 날짜가 현실 시간보다 너무 빠르다');
  }
  const row = await c.db
    .prepare(
      `INSERT INTO snapshots (user_id, held, total_rate, holdings, date, minute, saved_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET held = excluded.held, total_rate = excluded.total_rate, holdings = excluded.holdings,
         date = excluded.date, minute = excluded.minute, saved_at = excluded.saved_at
       WHERE excluded.date > snapshots.date OR (excluded.date = snapshots.date AND excluded.minute >= snapshots.minute)
       RETURNING saved_at`,
    )
    .bind(u.id, snap.held, snap.totalRate, JSON.stringify(snap.holdings), snap.date, snap.minute, c.now)
    .first<{ saved_at: number }>();
  return json({ kept: !!row, savedAt: row?.saved_at ?? null });
});

// 내 최신 한 장 (다른 기기에서 올린 것 확인용)
on('GET', '/api/snapshot', async (c) => {
  const u = await requireMember(c);
  const r = await c.db.prepare('SELECT * FROM snapshots WHERE user_id = ?').bind(u.id).first<SnapshotRow>();
  return r ? json(snapshotOf(r)) : fail(404, 'not-found');
});

// ───────────── 초대 복권 ─────────────

const ticketOf = (r: { id: number; prize: number; kst_date: string }, nth: number): Ticket => ({ id: r.id, prize: r.prize, date: r.kst_date, nth });

async function ticketsToday(c: Ctx, userId: number, date: string): Promise<number> {
  const r = await c.db.prepare('SELECT COUNT(*) AS n FROM tickets WHERE user_id = ? AND kst_date = ?').bind(userId, date).first<{ n: number }>();
  return r?.n ?? 0;
}

// 초대장을 보냈다(공유 시트가 닫혔다. 실제로 보냈는지는 보지 않는다). 오늘 남은 장이 있으면 복권 한 장, 결과는 여기서 뽑는다
on('POST', '/api/invite/share', async (c) => {
  const u = await requireMember(c);
  const date = kst(c.now).kstDate;
  const row = await c.db
    .prepare('INSERT INTO tickets (user_id, kst_date, prize, created_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM tickets WHERE user_id = ? AND kst_date = ?) < ? RETURNING id, prize, kst_date')
    .bind(u.id, date, drawPrize(), c.now, u.id, date, TICKETS_PER_DAY)
    .first<{ id: number; prize: number; kst_date: string }>();
  const used = await ticketsToday(c, u.id, date);
  return json({ ticket: row ? ticketOf(row, used) : null, left: Math.max(0, TICKETS_PER_DAY - used) });
});

on('GET', '/api/lottery', async (c) => {
  const u = await requireMember(c);
  const date = kst(c.now).kstDate;
  const used = await ticketsToday(c, u.id, date);
  const rows = await c.db.prepare('SELECT id, prize, kst_date FROM tickets WHERE user_id = ? AND claimed_at IS NULL ORDER BY id LIMIT 20').bind(u.id).all<{ id: number; prize: number; kst_date: string }>();
  // 그날 몇 장째였는지
  const unclaimed: Ticket[] = [];
  for (const r of rows.results) {
    const n = await c.db.prepare('SELECT COUNT(*) AS n FROM tickets WHERE user_id = ? AND kst_date = ? AND id <= ?').bind(u.id, r.kst_date, r.id).first<{ n: number }>();
    unclaimed.push(ticketOf(r, n?.n ?? 1));
  }
  return json({ used, left: Math.max(0, TICKETS_PER_DAY - used), perDay: TICKETS_PER_DAY, unclaimed });
});

// 긁고 받았다(당첨금을 가계부에 넣었다). 두 기기에서 두 번 받지 않게 한 번만 된다
on('POST', '/api/lottery/:id/claim', async (c, [id]) => {
  const u = await requireMember(c);
  const row = await c.db.prepare('UPDATE tickets SET claimed_at = ? WHERE id = ? AND user_id = ? AND claimed_at IS NULL RETURNING id, prize').bind(c.now, Number(id), u.id).first<{ id: number; prize: number }>();
  return row ? json({ ok: true, prize: row.prize }) : fail(409, 'conflict', '이미 받았거나 없는 복권');
});

// ───────────── 초대 링크로 시작 → 둘 다 주식 1주 ─────────────

/** 선물 종목: 오늘(한국 날짜) 상장되어 있는 종목 중 아무거나 */
function giftStock(date: string): string {
  const pool = STOCKS.filter((s) => !s.since || s.since <= date);
  return pool[randomInt(pool.length)]!.id;
}

on('POST', '/api/invite/join', async (c) => {
  const me = await requireUser(c);
  const body = await readJson(c.req);
  const code = cleanCode(body.code);
  const inviter = await c.db.prepare('SELECT * FROM users WHERE code = ? AND login_id IS NOT NULL').bind(code).first<UserRow>();
  if (!inviter) return fail(404, 'not-found');
  if (inviter.id === me.id) fail(400, 'self');
  if (c.now - me.created_at > JOIN_WINDOW_DAYS * 86_400_000) fail(409, 'too-late', '시작한 지 오래됐다');
  const stock = giftStock(kst(c.now).kstDate);
  // 둘 사이에 차단이 있으면 선물만 주고 친구로 잇지 않는다
  const friendly = !(await blockedBetween(c, me.id, inviter.id));
  let res: D1Result[];
  try {
    res = await c.db.batch([
      c.db.prepare('INSERT INTO joins (invitee_id, inviter_id, stock, created_at) VALUES (?, ?, ?, ?)').bind(me.id, inviter.id, stock, c.now),
      c.db
        .prepare("INSERT INTO rewards (user_id, kind, role, stock, qty, other_id, created_at) VALUES (?, 'join', 'invitee', ?, ?, ?, ?) RETURNING id")
        .bind(me.id, stock, JOIN_GIFT_QTY, inviter.id, c.now),
      c.db.prepare("INSERT INTO rewards (user_id, kind, role, stock, qty, other_id, created_at) VALUES (?, 'join', 'inviter', ?, ?, ?, ?)").bind(inviter.id, stock, JOIN_GIFT_QTY, me.id, c.now),
      ...(friendly
        ? [
            c.db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').bind(me.id, inviter.id, c.now),
            c.db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)').bind(inviter.id, me.id, c.now),
          ]
        : []),
    ]);
  } catch (e) {
    if (String((e as Error).message).includes('joins.invitee_id')) fail(409, 'already-joined');
    throw e;
  }
  const rewardId = (res[1]!.results[0] as { id: number }).id;
  const reward: Reward = { id: rewardId, kind: 'join', role: 'invitee', stock, qty: JOIN_GIFT_QTY, other: profile(inviter), at: c.now };
  return json({ inviter: profile(inviter), reward });
});

on('GET', '/api/rewards', async (c) => {
  const u = await requireUser(c);
  const rows = await c.db
    .prepare(
      `SELECT r.id, r.role, r.stock, r.qty, r.created_at, u.id AS o_id, u.nickname, u.code, u.color
       FROM rewards r JOIN users u ON u.id = r.other_id WHERE r.user_id = ? AND r.claimed_at IS NULL ORDER BY r.id`,
    )
    .bind(u.id)
    .all<{ id: number; role: 'inviter' | 'invitee'; stock: string; qty: number; created_at: number; o_id: number; nickname: string | null; code: string; color: number }>();
  const rewards: Reward[] = rows.results.map((r) => ({
    id: r.id,
    kind: 'join',
    role: r.role,
    stock: r.stock,
    qty: r.qty,
    other: profile({ id: r.o_id, nickname: r.nickname, code: r.code, color: r.color }),
    at: r.created_at,
  }));
  return json({ rewards });
});

// 받은 주식을 계좌에 넣었다. 한 번만 된다
on('POST', '/api/rewards/:id/claim', async (c, [id]) => {
  const u = await requireUser(c);
  const row = await c.db.prepare('UPDATE rewards SET claimed_at = ? WHERE id = ? AND user_id = ? AND claimed_at IS NULL RETURNING id').bind(c.now, Number(id), u.id).first();
  return row ? json({ ok: true }) : fail(409, 'conflict', '이미 받았거나 없는 선물');
});

// ───────────── 닫아 둔 동안의 알림 (V3-5, push.ts) ─────────────

/** 서버에 VAPID 열쇠가 있으면 공개 열쇠 (없으면 '' → 게임은 켜 둔 동안의 알림만) */
on('GET', '/api/push/key', async (c) => json({ key: vapidOf(c.env) ? c.env.VAPID_PUBLIC : '' }));

/** 계획을 1분마다 볼지 다시 정한다 (기기가 붙거나 떨어졌을 때) */
async function refreshDue(c: Ctx, userId: number): Promise<void> {
  const row = await c.db.prepare('SELECT * FROM push_plans WHERE user_id = ?').bind(userId).first<Parameters<typeof stateOf>[0]>();
  if (!row) return;
  await c.db.prepare('UPDATE push_plans SET next_due = ? WHERE user_id = ?').bind(await dueFor(c.db, userId, stateOf(row), c.now), userId).run();
}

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

// ───────────── 들머리 ─────────────

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const c: Ctx = { req, env, db: env.DB, now: nowOf(req, env), url };
    try {
      for (const [method, re, h] of routes) {
        if (method !== req.method) continue;
        const m = url.pathname.match(re);
        if (m) return await h(c, m.slice(1).map(decodeURIComponent));
      }
      if (url.pathname === '/' || url.pathname === '/api') return json({ ok: true, name: 'stuck-again-today' });
      return fail(404, 'not-found');
    } catch (e) {
      if (e instanceof HttpError) return errorResponse(e);
      console.error(e);
      return errorResponse(new HttpError(500, 'server' as ErrorCode));
    }
  },
  // 닫아 둔 동안의 알림: 1분마다 때가 된 것을 보낸다 (wrangler.toml [triggers])
  async scheduled(_ctl: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runPushes(env, Date.now()).then(
        (r) => void (r.users && console.log('push', JSON.stringify(r))),
        (e) => console.error('push', e),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
