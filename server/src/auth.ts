import type { Profile } from '../../src/net/types.ts';
import { tokenHash } from './crypto.ts';
import { bearer, fail, type Ctx } from './http.ts';

export interface UserRow {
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

/** 친구에게 보이는 나 (아이디는 넣지 않는다) */
export const profile = (u: Pick<UserRow, 'id' | 'nickname' | 'code' | 'color'>): Profile => ({ id: u.id, nickname: u.nickname, code: u.code, color: u.color });

export async function userOf(c: Ctx): Promise<UserRow | null> {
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

export async function requireUser(c: Ctx): Promise<UserRow> {
  return (await userOf(c)) ?? fail(401, 'need-login');
}

/** 친구·지금 상태·복권은 간단 가입을 한 사람만 */
export async function requireMember(c: Ctx): Promise<UserRow> {
  const u = await requireUser(c);
  if (u.login_id == null) fail(403, 'need-signup');
  return u;
}
