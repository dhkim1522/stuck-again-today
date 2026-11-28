import { preferenceKey } from '../edition.ts';
import { login, loginIdAvailable, me, recover, signup } from '../net/api.ts';
import { getToken, NetError } from '../net/client.ts';
import { lifeServerUrl } from '../net/lifeVerification.ts';
import { loginWithPasskey, passkeyAvailable, registerPasskey } from '../net/passkey.ts';
import type { Me, Session } from '../net/types.ts';
import type { AccountActions } from './Account.tsx';
import type { NetTrouble } from './social.ts';

const passkeyKey = preferenceKey('account-passkey');

function passkeyLoginId(): string | null {
  try { return localStorage.getItem(passkeyKey); }
  catch { return null; }
}

const errorCode = (error: unknown) => error instanceof NetError ? error.code : 'network';
const trouble = (error: unknown): NetTrouble => errorCode(error) === 'too-many-tries' ? 'locked' : 'offline';

export async function lifeMember(base: string, token: string): Promise<Me | undefined> {
  try {
    const account = await me({ base, token });
    return account?.member ? account : undefined;
  } catch (error) {
    if (errorCode(error) !== 'need-login') throw error;
  }
}

/** 2.0은 계정 API만 호출하고 친구나 이어 하기 저장을 열지 않는다. */
export function createChapterAccount(onSession?: (session: Session) => void): AccountActions {
  let signupSession: string | undefined;
  return {
    async idAvailable(id) {
      try { return await loginIdAvailable(id, { base: lifeServerUrl(), token: null }); }
      catch { return null; }
    },
    async signup(id, nickname, password) {
      try {
        const base = lifeServerUrl();
        let token = getToken();
        if (token) {
          const account = await me({ base, token }).catch(error => {
            if (errorCode(error) !== 'need-login') throw error;
          });
          if (!account || account.member || token !== getToken()) token = null;
        }
        const result = await signup(id, nickname, password, undefined, { base, token });
        signupSession = result.token;
        onSession?.(result);
        return { ok: true, recovery: result.recoveryCode };
      } catch (error) {
        const code = errorCode(error);
        if (code === 'login-id-taken') return { ok: false, reason: 'taken' };
        if (code.startsWith('bad-') || code === 'password-same-as-id') return { ok: false, reason: 'invalid' };
        return { ok: false, reason: 'offline' };
      }
    },
    async login(id, password) {
      try {
        const result = await login(id, password, { base: lifeServerUrl(), token: null });
        onSession?.(result);
        return 'ok';
      } catch (error) {
        return errorCode(error) === 'wrong-login' ? 'wrong' : trouble(error);
      }
    },
    canPasskey: passkeyAvailable,
    hasPasskey: () => !!passkeyLoginId(),
    async addPasskey() {
      const token = signupSession;
      if (!token || token !== getToken()) return false;
      try {
        const account = await registerPasskey(undefined, { base: lifeServerUrl(), token });
        if (account.loginId) localStorage.setItem(passkeyKey, account.loginId);
        return true;
      } catch { return false; }
    },
    async loginPasskey() {
      try {
        const result = await loginWithPasskey(passkeyLoginId() ?? undefined, undefined, { base: lifeServerUrl(), token: null });
        onSession?.(result);
        return true;
      } catch { return false; }
    },
    async resetPassword(id, recovery, password) {
      try {
        await recover(id, recovery, password, { base: lifeServerUrl(), token: null });
        return 'ok';
      } catch (error) {
        const code = errorCode(error);
        return code === 'wrong-code' || code.startsWith('bad-') || code === 'password-same-as-id' ? 'wrong' : trouble(error);
      }
    },
  };
}

export const chapterAccount = createChapterAccount();
