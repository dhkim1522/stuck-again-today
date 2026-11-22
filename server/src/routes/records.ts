import { TIME } from '../../../src/data/time.ts';
import type { Snapshot, SnapshotHolding, StoredSnapshot } from '../../../src/net/types.ts';
import { requireMember, requireUser } from '../auth.ts';
import { fail, json, readJson, type Env, type RegisterRoute } from '../http.ts';
import { PACE_HOURS, SAVE_MAX_BYTES, SNAPSHOT_LIMITS } from '../rules.ts';
import { isDate, maxReachableIndex, tradingIndex } from '../time.ts';

/**
 * 세상이 새로 열리기 전(2026-11-17, 시작 날짜를 2026년 1월로)의 게임이 보낸 저장·스냅샷은 받지 않는다.
 * 그 판의 게임은 world를 보내지 않는다. 열린 채로 남은 옛 창이 새 세상의 기록을 덮지 않게 (migrations/0004_new_world.sql)
 */
function oldWorld(world: unknown): void {
  if (world !== TIME.startDate) fail(409, 'old-world', '예전 세상의 기록');
}

export function registerSaveRoutes(on: RegisterRoute): void {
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
}

export interface SnapshotRow {
  held: number;
  total_rate: number;
  holdings: string;
  date: string;
  minute: number;
  saved_at: number;
}

export const snapshotOf = (r: SnapshotRow): StoredSnapshot => ({
  held: r.held,
  totalRate: r.total_rate,
  holdings: JSON.parse(r.holdings) as SnapshotHolding[],
  date: r.date,
  minute: r.minute,
  savedAt: r.saved_at,
});

const paceHours = (env: Env) => (env.PACE_HOURS != null && env.PACE_HOURS !== '' ? Number(env.PACE_HOURS) : PACE_HOURS);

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

export function registerSnapshotRoutes(on: RegisterRoute): void {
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
}
