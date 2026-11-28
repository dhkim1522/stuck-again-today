import { afterEach, expect, it, vi } from 'vitest';
import { getToken, memoryStore, setToken, setTokenStore } from '../net/client.ts';
import { browserDevice } from '../net/passkey.ts';
import { chapterAccount } from './chapterAccount.ts';

vi.mock('../net/lifeVerification.ts', () => ({ lifeServerUrl: () => 'http://life.local' }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('가입 후 패스키 설정은 가입 세션에 고정하고 다른 계정에 등록하지 않는다', async () => {
  const member = { id: 3, loginId: 'member', member: true };
  const signupToken = 'signup-session';
  const calls: { path: string; bearer: string | null }[] = [];
  setTokenStore(memoryStore());
  vi.stubGlobal('localStorage', { setItem: vi.fn() });
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push({ path, bearer: new Headers(init.headers).get('Authorization') });
    const body = path === '/api/signup' ? { me: member, token: signupToken, recoveryCode: 'K7QM2X9PW4TB' } : member;
    return new Response(JSON.stringify(body));
  });
  expect(await chapterAccount.signup('member', '검수', 'secure1234')).toMatchObject({ ok: true });

  setToken('another-account');
  expect(await chapterAccount.addPasskey()).toBe(false);
  expect(calls).toEqual([{ path: '/api/signup', bearer: null }]);

  setToken(signupToken);
  vi.spyOn(browserDevice, 'create').mockImplementation(async () => {
    setToken('another-account');
    return { id: '', rawId: '', type: 'public-key', response: { clientDataJSON: '', attestationObject: '' } };
  });
  expect(await chapterAccount.addPasskey()).toBe(true);
  expect(calls.slice(1)).toEqual([
    { path: '/api/passkey/register/options', bearer: 'Bearer ' + signupToken },
    { path: '/api/passkey/register', bearer: 'Bearer ' + signupToken },
  ]);
  expect(getToken()).toBe('another-account');
});
