// 서버 구현(socialServer.ts)과 이어 하기(cloud.ts)를 가짜 fetch로 본다. 진짜 서버와 끝까지는 tests/server-play.mjs.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '', origin: 'https://example.test', pathname: '/', search: '', hostname: 'example.test', reload: vi.fn() });
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });

const net = await import('../net/index.ts');
net.setServerUrl('http://test.local');
const G = await import('./game.ts');
const S = await import('./socialServer.ts');
const C = await import('./cloud.ts');
const { serverSocial: social } = S;

type Reply = { status: number; body: unknown };
/** 길마다 대답 ("GET /api/me" → 대답). 없는 길은 404 */
let routes: Record<string, (body: unknown) => Reply> = {};
const calls: string[] = [];
vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
  const key = `${init.method} ${url.replace('http://test.local', '')}`;
  calls.push(key);
  const h = routes[key];
  if (h === undefined) return new Response(JSON.stringify({ error: 'not-found' }), { status: 404 });
  const r = h(init.body ? JSON.parse(String(init.body)) : undefined);
  if (r.status === 0) throw new TypeError('끊김');
  return new Response(JSON.stringify(r.body), { status: r.status });
});
const ok = (body: unknown): Reply => ({ status: 200, body });

const me = { id: 7, nickname: '동현', code: '7Q2K9M', color: 2, loginId: 'donghyun', member: true, passkeys: 0 };
const eunbin = { id: 8, nickname: '은빈', code: 'E8BN4K', color: 0 };
const baseRoutes = (): typeof routes => ({
  'GET /api/time': () => ok({ now: Date.now(), kstDate: '2026-11-16', kstMinute: 600 }),
  'GET /api/me': () => ok(me),
  'GET /api/rewards': () => ok({ rewards: [] }),
  'GET /api/friends': () => ok({ friends: [] }),
  'GET /api/lottery': () => ok({ used: 0, left: 5, perDay: 5, unclaimed: [] }),
});

beforeEach(() => {
  routes = baseRoutes();
  calls.length = 0;
});

describe('socialServer: 가입·로그인', () => {
  it('서버에 닿지 않으면 offline, 아이디가 겹치면 taken (서버가 판단)', async () => {
    routes['POST /api/signup'] = () => ({ status: 0, body: null });
    expect(await social.signup('donghyun', '동현', 'abcd1234')).toEqual({ ok: false, reason: 'offline' });
    routes['POST /api/signup'] = () => ({ status: 409, body: { error: 'login-id-taken' } });
    expect(await social.signup('donghyun', '동현', 'abcd1234')).toEqual({ ok: false, reason: 'taken' });
    routes['GET /api/login-id/donghyun'] = () => ok({ available: false });
    expect(await social.idAvailable('donghyun')).toBe(false);
    expect(await social.idAvailable('nobody')).toBeNull(); // 서버가 답을 못 하면 모름(가입 때 서버가 다시 본다)
    routes['GET /api/login-id/cut'] = () => ({ status: 0, body: null });
    expect(await social.idAvailable('cut')).toBeNull();
  });

  it('로그인: 틀림·잠김·끊김을 나눠 알린다', async () => {
    routes['POST /api/login'] = () => ({ status: 401, body: { error: 'wrong-login' } });
    expect(await social.login('donghyun', 'x')).toBe('wrong');
    routes['POST /api/login'] = () => ({ status: 429, body: { error: 'too-many-tries' } });
    expect(await social.login('donghyun', 'x')).toBe('locked');
    routes['POST /api/login'] = () => ({ status: 0, body: null });
    expect(await social.login('donghyun', 'x')).toBe('offline');
  });

  it('가입하면 나(닉네임, 색 번호 → 색), 복구 코드. 계정이 바뀌면 알린다', async () => {
    const seen = vi.fn();
    const off = S.onSession(seen);
    routes['POST /api/signup'] = () => ok({ token: 'T'.repeat(43), me, recoveryCode: 'K7QM2X9PW4TB' });
    expect(await social.signup('donghyun', '동현', 'abcd1234')).toEqual({ ok: true, recovery: 'K7QM2X9PW4TB' });
    expect(social.me()).toEqual({ name: '동현', code: '7Q2K9M', color: '#9ccbec' });
    expect(S.memberId()).toBe(7);
    expect(seen).toHaveBeenCalledTimes(1);
    off();
    await S.refresh();
  });
});

describe('socialServer: 친구·모습', () => {
  it('친구 목록과 모습: 서버가 받은 때를 이 기기 시계로, 보유 금액·누적·종목', async () => {
    const snap = { held: 1_200_000, totalRate: 0.12, holdings: [{ stock: 'dundeun-bank', rate: -0.03 }], date: '2026-11-16', minute: 610, savedAt: Date.now() - 180_000 };
    const seenAt = Date.now() - 60_000;
    routes['GET /api/friends'] = () =>
      ok({
        friends: [
          { ...eunbin, since: 1, pub: true, online: true, seenAt, snapshot: snap, unread: 2, lastUnread: { id: 41, text: '점심 사 줘', at: seenAt } },
          { id: 9, nickname: null, code: 'G4WQ7N', color: 13, since: 2, pub: false, online: false, seenAt: null, snapshot: null, unread: 0, lastUnread: null },
        ],
      });
    await S.refresh();
    const got = await social.friendSnapshots({ day: 0, minute: 600 });
    expect(social.friends().map((f) => [f.name, f.added])).toEqual([
      ['은빈', 1],
      ['친구', 2],
    ]);
    expect(got['E8BN4K']).toMatchObject({ stocks: 1_200_000, invest: 0.12, holdings: [{ stock: 'dundeun-bank', rate: -0.03 }] });
    expect(Math.abs(got['E8BN4K']!.at - snap.savedAt)).toBeLessThan(5_000);
    expect(got['G4WQ7N']).toBeNull();
    const [eb, gw] = social.friends();
    expect(eb).toMatchObject({ pub: true, online: true, unread: 2, last: { id: '41', text: '점심 사 줘' } });
    expect(Math.abs(eb!.seen! - seenAt)).toBeLessThan(5_000);
    expect(gw).toMatchObject({ pub: false, online: false, seen: null, unread: 0, last: null });
  });

  it('내 모습 올리기: 기준 게임 날짜·분, 값이 그대로면 다시 올리지 않는다', async () => {
    const sent: unknown[] = [];
    routes['PUT /api/snapshot'] = (b) => (sent.push(b), ok({ kept: true, savedAt: Date.now() }));
    const t = { day: 3, minute: 14 * 60 + 5.7 };
    const s = { at: 0, stocks: 1234.4, invest: 0.5, holdings: [{ stock: 'a', rate: 2000 }] };
    await social.postSnapshot(s, t);
    expect(sent[0]).toEqual({ held: 1234, totalRate: 0.5, holdings: [{ stock: 'a', rate: 1000 }], date: G.world.calendar.dateOf(3), minute: 845, world: G.WORLD });
    await social.postSnapshot(s, { day: 3, minute: 14 * 60 + 9 });
    expect(sent.length).toBe(1);
    await social.postSnapshot({ ...s, stocks: 2000 }, t);
    expect(sent.length).toBe(2);
  });
});

describe('socialServer: 선물·복권은 두 번 넣지 않는다', () => {
  it('선물: 받았다고 알리다 끊기면 화면에는 다시 안 나오고, 다음에 다시 알린다', async () => {
    const reward = { id: 31, kind: 'join', role: 'inviter', stock: 'dundeun-bank', qty: 1, other: { id: 9, nickname: null, code: 'G4WQ7N', color: 1 }, at: 1 };
    routes['GET /api/rewards'] = () => ok({ rewards: [reward] });
    await S.refresh();
    expect(social.joins()).toEqual([{ id: '31', side: 'inviter', friend: { name: '친구', code: 'G4WQ7N', color: '#a8dcae' }, stock: 'dundeun-bank' }]);
    routes['POST /api/rewards/31/claim'] = () => ({ status: 0, body: null });
    await social.claimJoin('31');
    await S.refresh();
    expect(social.joins()).toEqual([]);
    routes['POST /api/rewards/31/claim'] = () => ok({ ok: true });
    await S.refresh();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls.filter((c) => c === 'POST /api/rewards/31/claim').length).toBe(3);
  });

  it('복권: 서버가 뽑은 것 그대로, 긁기 전에 닫혔으면 이어서, 받으면 끝', async () => {
    const ticket = { id: 1207, prize: 50_000, date: '2026-11-16', nth: 1 };
    routes['POST /api/invite/share'] = () => ok({ ticket, left: 4 });
    const t = await social.takeTicket('x');
    expect(t).toEqual({ id: '1207', prize: 50_000, line: 1207, nth: 1, serial: '1116-1207' });
    expect(social.ticketsLeft('x')).toBe(4);
    expect(social.unclaimedTicket()?.id).toBe('1207');
    routes['POST /api/lottery/1207/claim'] = () => ok({ ok: true, prize: 50_000 });
    await social.claimTicket('1207');
    expect(social.unclaimedTicket()).toBeNull();
    routes['POST /api/invite/share'] = () => ok({ ticket: null, left: 0 });
    expect(await social.takeTicket('x')).toBeNull();
    expect(social.ticketsLeft('x')).toBe(0);
  });
});

describe('이어 하기 (cloud.ts)', () => {
  const KEY = 'stuck-again-today';
  const reload = location.reload as unknown as ReturnType<typeof vi.fn>;
  let server: { data: string; rev: number; savedAt: number } | null = null;
  beforeEach(() => {
    store.delete('stuck-again-today:cloud');
    server = null;
    reload.mockClear();
    routes['GET /api/save'] = () => (server ? ok(server) : { status: 404, body: { error: 'not-found' } });
    routes['PUT /api/save'] = (b) => {
      const { data, baseRev } = b as { data: string; baseRev: number };
      if ((server?.rev ?? 0) !== baseRev) return { status: 409, body: { error: 'conflict', rev: server?.rev } };
      server = { data, rev: (server?.rev ?? 0) + 1, savedAt: Date.now() };
      return ok({ rev: server.rev, savedAt: server.savedAt });
    };
  });

  it('고른 것의 꼬리표: 생활비처럼 저절로 생기는 것은 넣지 않는다', () => {
    const g = G.start('물개');
    const a = C.markOf(store.get(KEY)!);
    g.account.ledger.push({ day: 1, minute: 420, kind: 'living', amount: -20_000 });
    G.save(g);
    expect(C.markOf(store.get(KEY)!)).toBe(a);
    g.account.holdings['dundeun-bank'] = { qty: 1, avg: 1000 };
    G.save(g);
    expect(C.markOf(store.get(KEY)!)).not.toBe(a);
  });

  it('새 게임의 분기 선택만 이어 하기에서 플레이어가 고른 것으로 구분한다', () => {
    const g = G.startFirstDay('첫 출근');
    const originalSave = G.saveData(g);
    const firstMark = C.markOf(originalSave);
    const day = g.account.startDay;
    const card = { key: g.world.calendar.dateOf(day) + ':coworker-dinner', card: 'coworker-dinner', day, minute: 1110, pending: true };
    g.account.cards = [card];
    G.setFirstDayPhase(g, 'dinner', card.minute);
    expect(C.markOf(G.saveData(g))).toBe(firstMark);
    g.account.cards = [{ ...card, pending: false, choice: 1, missed: true }];
    expect(C.markOf(G.saveData(g))).toBe(firstMark);
    g.account.cards = [{ ...card, pending: false, choice: 1 }];
    const declined = C.markOf(G.saveData(g));
    expect(declined).not.toBe(firstMark);
    g.account.cards = [{ ...card, pending: false, choice: 0 }];
    expect(C.markOf(G.saveData(g))).not.toBe(declined);
    delete g.account.firstWeekStories;
    expect(C.markOf(G.saveData(g))).toBe(firstMark);
  });

  it('서버에 기록이 없으면 이 기기 것을 올린다. 바뀐 게 없으면 다시 올리지 않는다', async () => {
    G.start('물개');
    expect(C.cloudOn()).toBe(true);
    expect(await C.cloudCheck()).toBeNull();
    expect(server?.rev).toBe(1);
    expect(server?.data).toBe(store.get(KEY));
    expect(await C.cloudPush()).toBeNull();
    expect(server?.rev).toBe(1);
  });

  it('둘 다 고른 것이 있으면 고르는 창. "이 기기 것 올리기"는 그 판 위에 덮는다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    server = { data: JSON.stringify({ ...JSON.parse(store.get(KEY)!), name: '다른' }), rev: 2, savedAt: Date.now() };
    g.account.holdings['dundeun-bank'] = { qty: 1, avg: 1000 };
    G.save(g);
    // 올리려다 부딪혀도 같은 창
    const c = await C.cloudPush();
    expect(c?.newer).toBe(true);
    expect(c?.theirs.rev).toBe(2);
    expect(C.summaryOf(c!.theirs.data)?.total).toBeGreaterThan(0);
    expect(C.laterSide(c!.theirs.data, store.get(KEY)!)).toBe('theirs');
    expect(await C.pickMine(c!)).toBeNull();
    expect(server?.rev).toBe(3);
    expect(server?.data).toBe(store.get(KEY));
    expect(reload).not.toHaveBeenCalled();
  });

  // (아래 둘은 다시 열기(reload)로 끝나 그 뒤 이 판의 저장이 멈춘다. 맨 뒤에 둔다)
  it('다른 기기가 더 했고 이 기기는 그사이 고른 것이 없으면: 조용히 그 판으로 다시 연다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    const other = JSON.parse(store.get(KEY)!) as { account: { cash: number } };
    other.account.cash = 1;
    server = { data: JSON.stringify(other), rev: 2, savedAt: Date.now() };
    g.account.ledger.push({ day: 1, minute: 420, kind: 'living', amount: -20_000 });
    G.save(g);
    expect(await C.cloudCheck()).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(store.get(KEY)).toBe(server.data);
  });

  it('이 기기에서 처음 로그인했는데 다른 기기의 기록이 있으면: "다른 기기의 기록이 있어요"', async () => {
    G.start('물개');
    server = { data: JSON.stringify({ ...JSON.parse(store.get(KEY)!), name: '폰' }), rev: 5, savedAt: Date.now() };
    const c = await C.cloudCheck();
    expect(c?.newer).toBe(false);
    C.pickTheirs(c!);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(JSON.parse(store.get(KEY)!).name).toBe('폰');
  });
});

describe('socialServer: 로그아웃·초대 링크로 친구', () => {
  it('하던 사람이 초대 링크를 열면 그 코드로 친구 추가(선물 없음). 이미 친구여도 그 사람', async () => {
    const I = await import('./invite.ts');
    routes['POST /api/login'] = () => ok({ token: 'T'.repeat(43), me });
    expect(await social.login('donghyun', 'abcd1234')).toBe('ok');
    routes['POST /api/friends'] = () => ({ status: 409, body: { error: 'already-friends' } });
    routes['GET /api/friends'] = () => ok({ friends: [{ ...eunbin, since: 1, snapshot: null }] });
    I.rememberInvite('E8BN4K');
    expect(await I.followInvite(social)).toMatchObject({ name: '은빈', code: 'E8BN4K' });
    expect(I.pendingInvite()).toBeNull();
    expect(calls).toContain('POST /api/friends');
    expect(calls.some((c) => c.includes('/api/invite/join'))).toBe(false);
  });

  it('로그아웃: 서버에 알리고 토큰·사본을 지운다(지문 로그인 아이디는 남김). 서버에 닿지 않아도 이 기기에서는 나간다', async () => {
    routes['POST /api/login'] = () => ok({ token: 'T'.repeat(43), me });
    expect(await social.login('donghyun', 'abcd1234')).toBe('ok');
    await S.refresh();
    const seen = vi.fn();
    const off = S.onSession(seen);
    routes['POST /api/logout'] = () => ({ status: 0, body: null });
    expect(social.me()).not.toBeNull();
    await social.logout();
    expect(social.me()).toBeNull();
    expect(net.loggedIn()).toBe(false);
    expect(S.memberId()).toBeNull();
    expect(social.friends()).toEqual([]);
    expect(calls).toContain('POST /api/logout');
    expect(seen).toHaveBeenCalledTimes(1);
    off();
  });
});
