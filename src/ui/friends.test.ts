import { describe, expect, it, vi } from 'vitest';

// 브라우저 대신: 주소와 저장소만 흉내 낸다
const store = new Map<string, string>();
vi.stubGlobal('location', { hash: '', origin: 'https://example.test', pathname: '/', search: '' });
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
const G = await import('./game.ts');
const { social } = await import('./social.ts');
const { FAKE } = await import('./socialLocal.ts');
const { agoLabel, dayLabel, friendOrder, iGa, josa, mySnapshot, threadOf } = await import('./friends.ts');
const { openingTab, seeNoteTab } = await import('./note.ts');
const { monthBudget } = await import('./budget.ts');
const { LOTTERY, drawPrize, prizeLine } = await import('../data/lottery.ts');
const P = await import('../engine/player.ts');

describe('초대 복권 자료', () => {
  it('확률의 합은 1, 평균 약 1만 4천 원 (기획서 7장)', () => {
    expect(LOTTERY.prizes.reduce((s, p) => s + p.chance, 0)).toBeCloseTo(1, 9);
    expect(LOTTERY.prizes.reduce((s, p) => s + p.amount * p.chance, 0)).toBeCloseTo(14_000, -3);
    expect(drawPrize(0)).toBe(0);
    expect(drawPrize(0.6)).toBe(5_000);
    expect(drawPrize(0.9999)).toBe(1_000_000);
  });
  it('금액마다 한 줄이 있다', () => {
    for (const p of LOTTERY.prizes) expect(prizeLine(p.amount, 3)).not.toBe('');
  });
});

describe('받은 주식·복권 당첨금 (엔진)', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 16, 10, 0));
  const g = G.start('물개');
  const d0 = g.clock.game.day;

  it('받은 주식은 받은 때 값으로 산 것으로: 현금은 그대로, 그날 손익·누적 수익에 받은 값은 들지 않는다', () => {
    const t = { day: d0, minute: 10 * 60 };
    P.sync(g.account, G.world, t);
    const cash = g.account.cash;
    const price = P.receiveStock(g.account, G.world, t, 'dundeun-bank');
    expect(price).toBe(G.world.price('dundeun-bank', t));
    expect(g.account.cash).toBe(cash);
    expect(g.account.holdings['dundeun-bank']).toEqual({ qty: 1, avg: price });
    // 받은 그 순간 누적 수익은 0, 그 뒤 오르내림만
    expect(P.investProfit(g.account, G.world, t).amount).toBe(0);
    const later = { day: d0, minute: 14 * 60 };
    expect(P.investProfit(g.account, G.world, later).amount).toBeCloseTo(G.world.price('dundeun-bank', later) - price, 6);
    // 그날 결산의 손익도 받은 값 없이 그 뒤 움직임만
    P.sync(g.account, G.world, { day: d0, minute: 20 * 60 + 5 });
    const rec = g.account.days.at(-1)!;
    const close = G.world.day(d0).stocks['dundeun-bank']!.close;
    expect(rec.pnl).toBeCloseTo(close - price, 6);
  });

  it('복권 당첨금은 가계부 수입("복권"), 그날 손익에는 들지 않는다', () => {
    const t = { day: d0 + 1, minute: 11 * 60 };
    P.sync(g.account, G.world, t);
    const cash = g.account.cash;
    P.receiveLottery(g.account, G.world, t, 50_000);
    expect(g.account.cash).toBe(cash + 50_000);
    const b = monthBudget(g.account, G.world.calendar, t);
    expect(b.lottery).toEqual({ amount: 50_000, count: 1 });
    P.receiveLottery(g.account, G.world, t, 0); // 꽝은 장부에 안 남는다
    expect(monthBudget(g.account, G.world.calendar, t).lottery.count).toBe(1);
  });

  it('지금 내 모습: 보유 금액, 누적 수익률, 보유 종목과 종목별 수익률·평균 매수가', () => {
    const t = { day: d0 + 1, minute: 14 * 60 };
    const s = mySnapshot(g, t, 123);
    expect(s.at).toBe(123);
    expect(s.stocks).toBe(P.portfolio(g.account, G.world, t).stocks);
    expect(s.holdings.map((h) => h.stock)).toEqual(['dundeun-bank']);
    expect(s.holdings[0]!.avg).toBe(Math.round(g.account.holdings['dundeun-bank']!.avg));
    expect(s.invest).toBeCloseTo(P.investProfit(g.account, G.world, t).rate, 9);
  });
});

describe('친구·계정·복권 (가짜 서버 socialLocal)', () => {
  it('간단 가입: 아이디가 겹치면 안 되고, 닉네임이 친구에게 보이는 이름. 복구 코드 12자', async () => {
    expect(social.me()).toBeNull();
    expect(await social.idAvailable('eunbin')).toBe(false); // 가짜 친구의 아이디
    expect(await social.idAvailable('mulgae')).toBe(true);
    const r = await social.signup('mulgae', '물개', 'mulyeotda1');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.recovery).toMatch(/^[A-Z2-9]{12}$/);
    expect(social.me()).toMatchObject({ name: '물개' });
    expect(social.me()!.code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{6}$/);
    expect(await social.idAvailable('MULGAE')).toBe(false); // 대소문자 구분 없이
    expect((await social.signup('mulgae2', '물', 'mulyeotda1')).ok).toBe(false); // 서버도 다시 검사
    // 저장소에 남는다
    expect(store.get('stuck-again-today:social')).toContain('mulgae');
  });

  it('로그인과 복구 코드로 새 비밀번호', async () => {
    expect(await social.login('mulgae', 'wrong1234')).toBe('wrong');
    expect(await social.login('MulGae', 'mulyeotda1')).toBe('ok');
  });

  it('친구 코드로 찾아 추가 (추가한 차례), 없는 코드·내 코드는 못 찾는다', async () => {
    expect(await social.lookup('ZZZZZZ')).toBeNull();
    expect(await social.lookup(social.me()!.code)).toBeNull();
    expect(await social.lookup(FAKE[1]!.code)).toMatchObject({ name: '건우' });
    await social.addFriend(FAKE[1]!.code);
    await social.addFriend(FAKE[0]!.code);
    await social.addFriend(FAKE[1]!.code); // 두 번 넣어도 하나
    expect(social.friends().map((f) => f.name)).toEqual(['건우', '은빈']);
  });

  it('친구들의 모습: 보유 금액·누적 수익률·보유 종목, 같은 세상의 주가로, 기준 시각은 지금보다 앞', async () => {
    const t = { day: G.start('셋').clock.game.day + 2, minute: 15 * 60 };
    const list = await social.friendSnapshots(t);
    for (const f of social.friends()) {
      const s = list[f.code]!;
      expect(s).toBeTruthy();
      expect(s.at).toBeLessThanOrEqual(Date.now());
      expect(s.stocks).toBeGreaterThanOrEqual(0);
      for (const h of s.holdings) expect(Number.isFinite(h.rate)).toBe(true);
      if (!s.holdings.length) expect(s.stocks).toBe(0);
    }
    // 같은 날 다시 물어도 같다
    expect(await social.friendSnapshots(t)).toEqual(list);
  });

  it('친구들의 모습에 종목마다 평균 매수가', async () => {
    const t = { day: G.start('평단').clock.game.day + 2, minute: 15 * 60 };
    const list = await social.friendSnapshots(t);
    const hs = Object.values(list).flatMap((s) => s?.holdings ?? []);
    for (const h of hs) expect(h.avg).toBeGreaterThan(0);
  });

  it('수첩은 칸 넷 (친구 칸은 친구 화면으로): 예전 저장의 친구 칸은 가계부로', () => {
    const g = G.start('넷');
    g.note = { tab: 'friend' as never, diary: 999 };
    expect(openingTab(g)).toBe('home');
    seeNoteTab(g, 'dex');
    expect(openingTab(g)).toBe('dex');
  });

  it('메시지: 1~40자, 보내면 내 말풍선, 친구가 보낸 것은 대화를 열면 읽음', async () => {
    const eb = FAKE[0]!.code;
    expect(social.messages(eb)).toEqual([]);
    expect(await social.sendMessage(eb, '   ')).toBe('invalid');
    expect(await social.sendMessage(eb, '가'.repeat(41))).toBe('invalid');
    expect(await social.sendMessage(eb, '  나 또 물렸어 ')).toBe('ok');
    expect(social.messages(eb)!.map((m) => [m.mine, m.text])).toEqual([[true, '나 또 물렸어']]);
    expect(await social.sendMessage('ZZZZZZ', '안녕')).toBe('gone');
    const { devIncoming } = await import('./socialLocal.ts');
    devIncoming('나도', eb);
    const f = social.friends().find((x) => x.code === eb)!;
    expect(f.unread).toBe(1);
    expect(f.last?.text).toBe('나도');
    social.openChat(eb);
    expect(social.friends().find((x) => x.code === eb)!.unread).toBe(0);
    devIncoming('점심 사 줘', eb); // 대화가 열려 있으면 바로 읽음
    expect(social.friends().find((x) => x.code === eb)!.unread).toBe(0);
    social.openChat(null);
  });

  it('공개 설정: 기본 켬, 끄고 켤 수 있다', async () => {
    expect(social.isPublic()).toBe(true);
    await social.setPublic(false);
    expect(social.isPublic()).toBe(false);
    await social.setPublic(true);
    expect(social.isPublic()).toBe(true);
  });

  it('끊기·차단: 목록과 메시지에서 빠지고, 차단하면 코드로 다시 못 찾는다. 풀면 다시 추가할 수 있다', async () => {
    const eb = FAKE[0]!.code;
    const gw = FAKE[1]!.code;
    expect(await social.unfriend(gw)).toBe(true);
    expect(social.friends().some((f) => f.code === gw)).toBe(false);
    expect(await social.block(eb)).toBe(true);
    expect(social.friends().some((f) => f.code === eb)).toBe(false);
    expect(social.messages(eb)).toEqual([]);
    expect(social.blocked().map((p) => p.name)).toEqual(['은빈']);
    expect(await social.lookup(eb)).toBeNull();
    expect(await social.addFriend(eb)).toBeNull();
    await social.unblock(eb);
    expect(social.blocked()).toEqual([]);
    expect(social.friends().some((f) => f.code === eb)).toBe(false); // 저절로 친구가 되지는 않는다
    expect(await social.addFriend(eb)).toMatchObject({ name: '은빈' });
    await social.addFriend(gw);
  });

  it('복권: 하루 5장까지, 날이 바뀌면 다시', async () => {
    const date = '2026-11-18';
    expect(social.ticketsLeft(date)).toBe(5);
    const got = [];
    for (let i = 0; i < 6; i++) got.push(await social.takeTicket(date));
    expect(got.slice(0, 5).map((x) => x?.nth)).toEqual([1, 2, 3, 4, 5]);
    expect(got[5]).toBeNull();
    expect(social.ticketsLeft(date)).toBe(0);
    expect(social.ticketsLeft('2026-11-19')).toBe(5);
    for (const x of got.slice(0, 5)) expect(LOTTERY.prizes.map((p) => p.amount)).toContain(x!.prize);
  });

  it('초대장 주소로 시작하면 둘 다 1주: 받을 보상이 생기고, 받으면 사라진다', async () => {
    expect(social.inviteUrl('7Q2K9M')).toBe('https://example.test/?invite=7Q2K9M');
    await social.acceptInvite(FAKE[2]!.code, '물개');
    const j = social.joins()[0]!;
    expect(j).toMatchObject({ side: 'invitee', friend: { name: '정환' } });
    await social.claimJoin(j.id);
    expect(social.joins()).toEqual([]);
  });

  it('하던 사람이 초대 링크를 열면 선물 없이 서로 친구. 가입 전이면 가입·로그인한 뒤에, 내 코드는 버린다', async () => {
    const I = await import('./invite.ts');
    // 로그인해 있으면 바로
    I.rememberInvite(FAKE[3]!.code);
    expect(await I.followInvite(social)).toMatchObject({ name: '윤재' });
    expect(I.pendingInvite()).toBeNull();
    expect(social.friends().map((f) => f.name)).toContain('윤재');
    expect(social.joins()).toEqual([]); // 선물은 없다
    // 로그아웃해 있으면 적어 두었다가 로그인한 뒤에
    await social.logout();
    expect(social.me()).toBeNull();
    I.rememberInvite(FAKE[4]!.code);
    expect(await I.followInvite(social)).toBeNull();
    expect(I.pendingInvite()).toBe(FAKE[4]!.code);
    expect(await social.login('mulgae', 'mulyeotda1')).toBe('ok');
    expect(await I.followInvite(social)).toMatchObject({ name: '용관' });
    expect(I.pendingInvite()).toBeNull();
    // 내 코드면 그냥 버린다, 없는 코드는 세 번 해 보고 버린다
    I.rememberInvite(social.me()!.code);
    expect(await I.followInvite(social)).toBeNull();
    expect(I.pendingInvite()).toBeNull();
    I.rememberInvite('ZZZZZZ');
    for (let i = 0; i < 2; i++) await I.followInvite(social);
    expect(I.pendingInvite()).toBe('ZZZZZZ');
    await I.followInvite(social);
    expect(I.pendingInvite()).toBeNull();
  });

  it('로그아웃: 계정만 나가고 친구 목록은 다시 로그인하면 그대로', async () => {
    const n = social.friends().length;
    await social.logout();
    expect(social.me()).toBeNull();
    expect(social.friends()).toEqual([]);
    expect(await social.login('mulgae', 'mulyeotda1')).toBe('ok');
    expect(social.friends()).toHaveLength(n);
  });
});

describe('작은 글', () => {
  it('언제 기준인지: 방금, N분 전, N시간 전, 어제 HH:MM', () => {
    const now = new Date(2026, 11, 11, 14, 30).getTime();
    expect(agoLabel(now - 20_000, now)).toBe('방금');
    expect(agoLabel(now - 3 * 60_000, now)).toBe('3분 전');
    expect(agoLabel(now - 150 * 60_000, now)).toBe('2시간 전');
    expect(agoLabel(new Date(2026, 11, 10, 20, 12).getTime(), now)).toBe('어제 20:12');
    expect(agoLabel(new Date(2026, 11, 8, 9, 0).getTime(), now)).toBe('12월 8일');
  });
  it('이름 뒤 이/가', () => {
    expect(iGa('은빈')).toBe('이');
    expect(iGa('건우')).toBe('가');
  });
});

describe('친구 화면의 계산 (friends.ts)', () => {
  const now = new Date(2026, 10, 16, 15, 0).getTime();
  const f = (name: string, o: Partial<{ pub: boolean; online: boolean; seen: number | null; added: number }>) => ({
    name,
    code: name,
    color: '',
    added: 0,
    pub: true,
    online: false,
    seen: null as number | null,
    unread: 0,
    last: null,
    ...o,
  });
  it('목록 순서: 접속 중 → 최근 접속 → 접속 기록 없음 → 비공개(추가한 순), 순위 없음', () => {
    const list = [
      f('비공개', { pub: false, added: 1 }),
      f('어제', { seen: now - 86_400_000, added: 2 }),
      f('접속', { online: true, seen: now, added: 3 }),
      f('없음', { added: 4 }),
      f('방금', { seen: now - 600_000, added: 5 }),
    ];
    expect(friendOrder(list).map((x) => x.name)).toEqual(['접속', '방금', '어제', '없음', '비공개']);
  });
  it('조사·날짜 줄', () => {
    expect(josa('은빈', '과', '와')).toBe('은빈과');
    expect(josa('건우', '을', '를')).toBe('건우를');
    expect(dayLabel(now - 3_600_000, now)).toBe('오늘');
    expect(dayLabel(now - 86_400_000, now)).toBe('어제');
    expect(dayLabel(new Date(2026, 10, 12, 21, 0).getTime(), now)).toBe('11월 12일');
    const m = (at: number) => ({ id: String(at), mine: false, text: 'x', at, read: true });
    expect(threadOf([m(now - 86_400_000), m(now - 86_000_000), m(now - 60_000)], now).map((r) => ('day' in r ? r.day : 'msg'))).toEqual(['어제', 'msg', 'msg', '오늘', 'msg']);
  });
});
