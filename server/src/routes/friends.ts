import type { Friend, Message } from '../../../src/net/types.ts';
import { cleanMessage } from '../../../src/net/validate.ts';
import { profile, requireMember, type UserRow } from '../auth.ts';
import { fail, json, readJson, str, type Ctx, type RegisterRoute } from '../http.ts';
import { FRIEND_CODE_LENGTH, FRIENDS, RATE } from '../rules.ts';
import { snapshotOf, type SnapshotRow } from './records.ts';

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

export const cleanCode = (v: unknown): string => (typeof v === 'string' ? v.toUpperCase().replace(/\s/g, '') : '');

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
export async function blockedBetween(c: Ctx, a: number, b: number): Promise<boolean> {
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

export function registerFriendRoutes(on: RegisterRoute): void {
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
}
