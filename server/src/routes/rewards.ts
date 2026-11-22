import { STOCKS } from '../../../src/data/stocks.ts';
import type { Reward, Ticket } from '../../../src/net/types.ts';
import { profile, requireMember, requireUser, type UserRow } from '../auth.ts';
import { drawPrize, randomInt } from '../crypto.ts';
import { fail, json, readJson, type Ctx, type RegisterRoute } from '../http.ts';
import { JOIN_GIFT_QTY, JOIN_WINDOW_DAYS, TICKETS_PER_DAY } from '../rules.ts';
import { kst } from '../time.ts';
import { blockedBetween, cleanCode } from './friends.ts';

const ticketOf = (r: { id: number; prize: number; kst_date: string }, nth: number): Ticket => ({ id: r.id, prize: r.prize, date: r.kst_date, nth });

async function ticketsToday(c: Ctx, userId: number, date: string): Promise<number> {
  const r = await c.db.prepare('SELECT COUNT(*) AS n FROM tickets WHERE user_id = ? AND kst_date = ?').bind(userId, date).first<{ n: number }>();
  return r?.n ?? 0;
}

/** 선물 종목: 오늘(한국 날짜) 상장되어 있는 종목 중 아무거나 */
function giftStock(date: string): string {
  const pool = STOCKS.filter((s) => !s.since || s.since <= date);
  return pool[randomInt(pool.length)]!.id;
}

export function registerRewardRoutes(on: RegisterRoute): void {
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
}
