// 패스키("이 기기에서는 지문으로 로그인", 선택). 서버와는 JSON(base64url 글)으로 주고받고,
// 브라우저(navigator.credentials)와는 바이트로 주고받는다. 기기는 바꿔 끼울 수 있다(시험에서는 코드로 만든 인증기).

import { request, setToken, type RequestOptions } from './client.ts';
import type { Me, Session } from './types.ts';

/** 서버가 주는 등록 문제 (WebAuthn creation options, 바이트는 base64url 글) */
export interface RegisterOptionsJSON {
  challenge: string;
  rp: { id: string; name: string };
  user: { id: string; name: string; displayName: string };
  pubKeyCredParams: { type: 'public-key'; alg: number }[];
  authenticatorSelection?: { residentKey?: string; userVerification?: string };
  attestation?: string;
  timeout?: number;
  excludeCredentials?: { type: 'public-key'; id: string }[];
}

export interface LoginOptionsJSON {
  challenge: string;
  rpId: string;
  allowCredentials: { type: 'public-key'; id: string }[];
  userVerification?: string;
  timeout?: number;
}

export interface RegistrationJSON {
  id: string;
  rawId: string;
  type: 'public-key';
  response: { clientDataJSON: string; attestationObject: string; transports?: string[] };
}

export interface AssertionJSON {
  id: string;
  rawId: string;
  type: 'public-key';
  response: { clientDataJSON: string; authenticatorData: string; signature: string; userHandle?: string | null };
}

/** 패스키를 만들고 쓰는 기기 */
export interface PasskeyDevice {
  create(options: RegisterOptionsJSON): Promise<RegistrationJSON>;
  get(options: LoginOptionsJSON): Promise<AssertionJSON>;
}

// ───────────── base64url ↔ 바이트 ─────────────

export function toB64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ───────────── 브라우저 ─────────────

/** 이 브라우저의 패스키 (지문·얼굴·화면 잠금) */
export const browserDevice: PasskeyDevice = {
  async create(o) {
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge: fromB64url(o.challenge),
        rp: o.rp,
        user: { id: fromB64url(o.user.id), name: o.user.name, displayName: o.user.displayName },
        pubKeyCredParams: o.pubKeyCredParams,
        authenticatorSelection: o.authenticatorSelection as AuthenticatorSelectionCriteria,
        attestation: (o.attestation ?? 'none') as AttestationConveyancePreference,
        timeout: o.timeout,
        excludeCredentials: (o.excludeCredentials ?? []).map((c) => ({ type: c.type, id: fromB64url(c.id) })),
      },
    })) as PublicKeyCredential | null;
    if (!cred) throw new Error('패스키를 만들지 않았다');
    const r = cred.response as AuthenticatorAttestationResponse;
    return {
      id: cred.id,
      rawId: toB64url(cred.rawId),
      type: 'public-key',
      response: { clientDataJSON: toB64url(r.clientDataJSON), attestationObject: toB64url(r.attestationObject), transports: r.getTransports?.() },
    };
  },
  async get(o) {
    const cred = (await navigator.credentials.get({
      publicKey: {
        challenge: fromB64url(o.challenge),
        rpId: o.rpId,
        allowCredentials: o.allowCredentials.map((c) => ({ type: c.type, id: fromB64url(c.id) })),
        userVerification: (o.userVerification ?? 'preferred') as UserVerificationRequirement,
        timeout: o.timeout,
      },
    })) as PublicKeyCredential | null;
    if (!cred) throw new Error('패스키를 고르지 않았다');
    const r = cred.response as AuthenticatorAssertionResponse;
    return {
      id: cred.id,
      rawId: toB64url(cred.rawId),
      type: 'public-key',
      response: {
        clientDataJSON: toB64url(r.clientDataJSON),
        authenticatorData: toB64url(r.authenticatorData),
        signature: toB64url(r.signature),
        userHandle: r.userHandle ? toB64url(r.userHandle) : null,
      },
    };
  },
};

/** 이 기기에서 지문(얼굴·화면 잠금) 패스키를 쓸 수 있나. 시안: 쓸 수 있는 기기에서만 권한다 */
export async function passkeyAvailable(): Promise<boolean> {
  try {
    return typeof PublicKeyCredential !== 'undefined' && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

// ───────────── 서버와 ─────────────

/** 로그인한 계정에 이 기기의 패스키를 더한다 (가입 직후 "좋아요") */
export async function registerPasskey(device: PasskeyDevice = browserDevice, connection?: RequestOptions): Promise<Me> {
  const options = await request<RegisterOptionsJSON>('POST', '/api/passkey/register/options', {}, connection);
  const cred = await device.create(options);
  return request<Me>('POST', '/api/passkey/register', cred, connection);
}

/** 패스키로 로그인 ("지문으로 로그인"). 아이디를 주면 그 사람의 키만, 안 주면 기기에 있는 키 아무거나 */
export async function loginWithPasskey(loginId?: string, device: PasskeyDevice = browserDevice, connection?: RequestOptions): Promise<Session> {
  const options = await request<LoginOptionsJSON>('POST', '/api/passkey/login/options', { loginId }, connection);
  const cred = await device.get(options);
  const s = await request<Session>('POST', '/api/passkey/login', cred, connection);
  setToken(s.token);
  return s;
}
