// 서버 없이 부르는 쪽만 본다(가짜 fetch). 서버와 함께 끝까지는 server/test/flow.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as net from './index.ts';
import { setToken } from './client.ts';
import { claimLifeRun } from './lifeVerification.ts';

const calls: { url: string; init: RequestInit }[] = [];
let reply: (url: string, init: RequestInit) => { status: number; body: unknown } = () => ({ status: 200, body: {} });

beforeEach(() => {
  calls.length = 0;
  net.setServerUrl('http://test.local/');
  net.setTokenStore(net.memoryStore());
  net.setDevNow(null);
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = reply(url, init);
    return new Response(JSON.stringify(r.body), { status: r.status });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  net.setServerUrl(undefined);
});

const me = { id: 1, nickname: '동현', code: '7Q2K9M', color: 3, loginId: 'donghyun', member: true, passkeys: 0 };

describe('src/net', () => {
  it('서버 주소가 없으면 offline', async () => {
    net.setServerUrl(null);
    expect(net.hasServer()).toBe(false);
    await expect(net.me()).rejects.toMatchObject({ code: 'offline' });
  });

  it('가입하면 토큰을 기억하고 다음 요청에 붙인다', async () => {
    reply = () => ({ status: 200, body: { token: 'T'.repeat(43), me, recoveryCode: 'K7QM2X9PW4TB' } });
    const s = await net.signup('donghyun', '동현', 'abcd1234', '2026-11-16');
    expect(calls[0]!.url).toBe('http://test.local/api/signup');
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ loginId: 'donghyun', nickname: '동현', password: 'abcd1234', gameDate: '2026-11-16' });
    expect(net.formatRecoveryCode(s.recoveryCode)).toBe('K7QM 2X9P W4TB');
    expect(net.getToken()).toBe('T'.repeat(43));
    reply = () => ({ status: 200, body: me });
    await net.me();
    expect((calls[1]!.init.headers as Record<string, string>).Authorization).toBe(`Bearer ${'T'.repeat(43)}`);
  });

  it('서버가 토큰을 모르면 버린다', async () => {
    net.setTokenStore(net.memoryStore());
    reply = () => ({ status: 200, body: { token: 'A'.repeat(43), me } });
    await net.login('donghyun', 'abcd1234');
    reply = () => ({ status: 401, body: { error: 'need-login' } });
    await expect(net.friends()).rejects.toMatchObject({ code: 'need-login', status: 401 });
    expect(net.loggedIn()).toBe(false);
  });

  it('완주 기록 확인과 보관에 확인한 계정의 세션을 사용한다', async () => {
    const connection = { base: 'http://life.local', token: 'confirmed-member' };
    reply = () => ({ status: 200, body: me });
    await expect(net.me(connection)).resolves.toMatchObject({ id: me.id });
    setToken('new-member');
    reply = () => ({ status: 409, body: { error: 'not-completed' } });
    await expect(claimLifeRun('test-run', 'run-proof', connection)).rejects.toMatchObject({ code: 'not-completed' });
    expect(calls.map(call => [call.url, (call.init.headers as Record<string, string>).Authorization])).toEqual([
      ['http://life.local/api/me', 'Bearer confirmed-member'],
      ['http://life.local/api/life-runs/test-run/claim', 'Bearer confirmed-member'],
    ]);
    expect(JSON.parse(String(calls[1]!.init.body))).toEqual({ token: 'run-proof' });
    reply = () => ({ status: 401, body: { error: 'need-login' } });
    await expect(claimLifeRun('test-run', 'run-proof', connection)).rejects.toMatchObject({ code: 'need-login' });
    expect(net.getToken()).toBe('new-member');
  });

  it('오류 이름표와 칸 아래 글', async () => {
    reply = () => ({ status: 409, body: { error: 'login-id-taken' } });
    const e = await net.signup('donghyun', '동현', 'abcd1234').catch((x: unknown) => x);
    expect(e).toBeInstanceOf(net.NetError);
    expect(net.fieldTextOf((e as net.NetError).code)).toBe('이미 있는 아이디');
  });

  it('없는 코드·없는 저장은 null', async () => {
    reply = () => ({ status: 404, body: { error: 'not-found' } });
    expect(await net.lookupFriend('ZZZZZZ')).toBeNull();
    expect(await net.downloadSave()).toBeNull();
    expect(await net.mySnapshot()).toBeNull();
  });

  it('저장 충돌은 서버의 rev를 함께 준다', async () => {
    reply = () => ({ status: 409, body: { error: 'conflict', rev: 4, savedAt: 9 } });
    await expect(net.uploadSave('{}', 2)).rejects.toMatchObject({ code: 'conflict', detail: { rev: 4 } });
  });

  it('초대 링크', () => {
    expect(net.inviteLink('7Q2K9M', 'https://g.example/')).toBe('https://g.example/?invite=7Q2K9M');
    expect(net.inviteCodeFrom('?invite=7q2k9m')).toBe('7Q2K9M');
    expect(net.inviteCodeFrom('?invite=0OI1AB')).toBeNull();
    expect(net.isFriendCode('7Q2K9M')).toBe(true);
  });

  it('초대 링크로 시작: 토큰이 없으면 손님 계정부터', async () => {
    reply = (url) =>
      url.endsWith('/api/guest')
        ? { status: 200, body: { token: 'G'.repeat(43), me: { ...me, loginId: null, member: false } } }
        : { status: 200, body: { inviter: me, reward: { id: 1, kind: 'join', role: 'invitee', stock: 'x', qty: 1, other: me, at: 0 } } };
    const r = await net.joinByInvite('7Q2K9M', '지수');
    expect(calls.map((c) => c.url.replace('http://test.local', ''))).toEqual(['/api/guest', '/api/invite/join']);
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ nickname: '지수' });
    expect(r.reward.role).toBe('invitee');
  });

  it('서버 시각: 이 기기 시계와의 차이', async () => {
    reply = () => ({ status: 200, body: { now: Date.now() + 60_000, kstDate: '2026-11-16', kstMinute: 840 } });
    const t = await net.syncServerTime();
    expect(Math.abs(t.offset - 60_000)).toBeLessThan(1_000);
    expect(Math.abs(net.serverNow() - Date.now() - 60_000)).toBeLessThan(1_000);
    expect(Math.abs(net.clockSkew()! + 60_000)).toBeLessThan(1_000);
  });
});
