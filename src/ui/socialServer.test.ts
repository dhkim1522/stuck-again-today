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
let routes: Record<string, (body: unknown) => Reply | Promise<Reply>> = {};
const calls: string[] = [];
vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
  const key = `${init.method} ${url.replace('http://test.local', '')}`;
  calls.push(key);
  const h = routes[key];
  if (h === undefined) return new Response(JSON.stringify({ error: 'not-found' }), { status: 404 });
  const r = await h(init.body ? JSON.parse(String(init.body)) : undefined);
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

describe('브라우저 저장과 계정 백업 (cloud.ts)', () => {
  const KEY = 'stuck-again-today';
  const reload = location.reload as unknown as ReturnType<typeof vi.fn>;
  let server: { data: string; rev: number; savedAt: number } | null = null;
  beforeEach(async () => {
    store.delete('stuck-again-today:cloud');
    store.delete(KEY);
    server = null;
    reload.mockClear();
    routes['POST /api/login'] = () => ok({ token: 'T'.repeat(43), me });
    await social.login('donghyun', 'abcd1234');
    routes['GET /api/save'] = () => (server ? ok(server) : { status: 404, body: { error: 'not-found' } });
    routes['PUT /api/save'] = (b) => {
      const { data, baseRev } = b as { data: string; baseRev: number };
      if ((server?.rev ?? 0) !== baseRev) return { status: 409, body: { error: 'conflict', rev: server?.rev } };
      server = { data, rev: (server?.rev ?? 0) + 1, savedAt: Date.now() };
      return ok({ rev: server.rev, savedAt: server.savedAt });
    };
  });

  function changeRemote(rev: number, change: (s: Record<string, unknown>) => Record<string, unknown>) {
    server = { data: JSON.stringify(change(JSON.parse(store.get(KEY)!))), rev, savedAt: Date.now() };
  }

  it('계정에 첫 백업을 보관하고 같은 판 위에 변경을 올린다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    expect(server?.rev).toBe(1);
    expect(server?.data).toBe(store.get(KEY));
    await C.cloudPush();
    expect(server?.rev).toBe(1);
    g.account.cash -= 123;
    G.save(g);
    await C.cloudPush();
    expect(server?.rev).toBe(2);
    expect(server?.data).toBe(store.get(KEY));
    expect(C.cloudRecords()).toBeNull();
  });

  it('새로 시작할 때 늦게 끝난 이전 백업의 판 번호는 새 게임에 연결되지 않는다', async () => {
    const g = G.start('이전');
    await C.cloudCheck();
    g.account.cash -= 123;
    G.save(g);
    const original = store.get(KEY);
    const upload = routes['PUT /api/save']!;
    let finish!: () => void;
    routes['PUT /api/save'] = (body) => new Promise((resolve) => {
      finish = () => resolve(upload(body));
    });
    const previous = C.cloudPush();
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));

    C.resetCloudBase();
    G.startFirstDay('새 게임');
    const newest = store.get(KEY);
    const current = C.cloudCheck();
    finish();
    await Promise.all([previous, current]);
    expect(server?.rev).toBe(2);
    expect(server?.data).toBe(original);
    expect(store.get(KEY)).toBe(newest);
    expect(store.has('stuck-again-today:cloud')).toBe(false);
    expect(C.cloudRecords()).toEqual(server);

    routes['PUT /api/save'] = upload;
    calls.length = 0;
    await C.cloudPush();
    expect(calls).not.toContain('PUT /api/save');
    expect(server?.data).toBe(original);
  });

  it('자정 이후에도 오늘의 저장 시각으로 읽고 백업한다', async () => {
    const g = G.start('물개');
    g.clock.game.minute = 25 * 60;
    G.save(g);
    await C.cloudCheck();
    expect(server?.data).toBe(store.get(KEY));
    expect(C.summaryOf(server!.data)?.minute).toBe(25 * 60);
  });

  it('서버만 더 진행했어도 브라우저와 계정의 각 기록을 남긴다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    const original = store.get(KEY);
    changeRemote(2, (s) => ({ ...s, account: { ...g.account, cash: g.account.cash + 1 } }));
    await C.cloudCheck();
    expect(C.cloudRecords()).toEqual(server);
    expect(store.get(KEY)).toBe(original);
    expect(C.summaryOf(server!.data)?.total).toBe(g.account.cash + 1);
    g.account.cash -= 123;
    G.save(g);
    calls.length = 0;
    await C.cloudPush();
    expect(calls).not.toContain('PUT /api/save');
    expect(C.cloudRecords()?.rev).toBe(2);
    expect(reload).not.toHaveBeenCalled();
  });

  it('같은 내용이면 계정의 판 번호를 맞추고 다음 변경부터 백업한다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    server = { data: store.get(KEY)!, rev: 7, savedAt: Date.now() };
    await C.cloudCheck();
    expect(C.cloudRecords()).toBeNull();
    g.account.cash += 42;
    G.save(g);
    await C.cloudPush();
    expect(server?.rev).toBe(8);
    expect(server?.data).toBe(store.get(KEY));
  });

  it('업로드 도중 계정의 판이 바뀌면 새 판을 확인만 한다', async () => {
    const g = G.start('물개');
    await C.cloudCheck();
    g.account.cash -= 123;
    G.save(g);
    const local = store.get(KEY);
    routes['PUT /api/save'] = () => {
      changeRemote(2, (s) => ({ ...s, name: '계정' }));
      return { status: 409, body: { error: 'conflict' } };
    };
    calls.length = 0;
    await C.cloudPush();
    expect(calls.filter((c) => c === 'PUT /api/save')).toHaveLength(1);
    expect(C.cloudRecords()).toEqual(server);
    expect(store.get(KEY)).toBe(local);
  });

  it('예전 세상의 기록은 기존 판 번호가 같아도 남긴다', async () => {
    G.start('물개');
    await C.cloudCheck();
    changeRemote(1, (s) => ({ ...s, world: undefined }));
    const old = server;
    await C.cloudPush();
    expect(server).toEqual(old);
    expect(C.cloudRecords()).toEqual(old);
    expect(C.summaryOf(old!.data)?.date).toBe('2026-11-13');
  });

  it('같은 판 번호가 다른 내용으로 재사용되었으면 덮어쓰지 않는다', async () => {
    G.start('물개');
    await C.cloudCheck();
    changeRemote(1, (s) => ({ ...s, name: '계정' }));
    const current = server;
    await C.cloudPush();
    expect(server).toBe(current);
    expect(C.cloudRecords()).toEqual(current);
  });

  it('계정이 바뀌면 이전 계정의 기록과 늦게 온 응답을 보이지 않는다', async () => {
    G.start('물개');
    changeRemote(1, (s) => ({ ...s, name: '계정' }));
    await C.cloudCheck();
    expect(C.cloudRecords()).toEqual(server);
    let finish!: (reply: Reply) => void;
    routes['GET /api/save'] = () => new Promise((resolve) => { finish = resolve; });
    const pending = C.cloudCheck();
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    const second = { ...me, id: me.id + 1, code: 'E8BN4K' };
    routes['POST /api/login'] = () => ok({ token: 'U'.repeat(43), me: second });
    routes['GET /api/me'] = () => ok(second);
    await social.login('eunbin', 'abcd1234');
    expect(C.cloudRecords()).toBeNull();
    finish(ok(server));
    await pending;
    expect(C.cloudRecords()).toBeNull();
    expect(JSON.parse(store.get(KEY)!).name).toBe('물개');
  });

  it('로비 복구는 플레이 가능한 브라우저 기록이 없을 때만 계정 기록을 저장한다', async () => {
    G.start('물개');
    changeRemote(5, (s) => ({ ...s, name: '계정' }));
    expect(await C.cloudRestore()).toBeNull();
    C.resetCloudBase();
    store.delete(KEY);
    expect(await C.cloudRestore()).toMatchObject({ name: '계정' });
    expect(store.get(KEY)).toBe(server!.data);
    expect(reload).not.toHaveBeenCalled();
  });

  it('계정 기록을 복구하는 동안 시작한 새 게임을 보존한다', async () => {
    G.start('물개');
    await C.cloudCheck();
    store.delete(KEY);
    let finish!: (reply: Reply) => void;
    routes['GET /api/save'] = () => new Promise((resolve) => { finish = resolve; });
    const pending = C.cloudRestore();
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    C.resetCloudBase();
    G.start('새 게임');
    const newest = store.get(KEY);
    finish(ok(server));
    expect(await pending).toBeNull();
    expect(store.get(KEY)).toBe(newest);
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
