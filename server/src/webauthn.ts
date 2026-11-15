// 패스키(WebAuthn) 확인. 라이브러리 없이 필요한 만큼만: 증명서(attestation)는 보지 않고('none'),
// 등록 때 공개 키(ES256·RS256)를 꺼내 두고, 로그인 때 서명을 확인한다.
// 확인하는 것: 문제(challenge), 출처(origin), RP ID 해시, 사용자 확인(UP), 서명, 서명 횟수.

import { concat, fromB64url, sameBytes, sha256 } from './crypto.ts';

// ───────────── CBOR (읽기만) ─────────────

type Cbor = number | bigint | string | Uint8Array | boolean | null | undefined | Cbor[] | Map<Cbor, Cbor>;

/** CBOR 하나를 읽고 다음 자리를 돌려준다 */
export function decodeCbor(buf: Uint8Array, start = 0): [Cbor, number] {
  let o = start;
  const byte = () => {
    if (o >= buf.length) throw new Error('CBOR가 짧다');
    return buf[o++]!;
  };
  const arg = (info: number): number => {
    if (info < 24) return info;
    let n = info === 24 ? 1 : info === 25 ? 2 : info === 26 ? 4 : info === 27 ? 8 : 0;
    if (!n) throw new Error('CBOR 길이를 모른다');
    let v = 0;
    while (n--) v = v * 256 + byte();
    return v;
  };
  const item = (depth: number): Cbor => {
    if (depth > 16) throw new Error('CBOR가 너무 깊다');
    const ib = byte();
    const major = ib >> 5;
    const info = ib & 31;
    switch (major) {
      case 0:
        return arg(info);
      case 1:
        return -1 - arg(info);
      case 2: {
        const n = arg(info);
        if (o + n > buf.length) throw new Error('CBOR가 짧다');
        const v = buf.slice(o, o + n);
        o += n;
        return v;
      }
      case 3: {
        const n = arg(info);
        if (o + n > buf.length) throw new Error('CBOR가 짧다');
        const v = new TextDecoder().decode(buf.subarray(o, o + n));
        o += n;
        return v;
      }
      case 4: {
        const n = arg(info);
        const out: Cbor[] = [];
        for (let i = 0; i < n; i++) out.push(item(depth + 1));
        return out;
      }
      case 5: {
        const n = arg(info);
        const m = new Map<Cbor, Cbor>();
        for (let i = 0; i < n; i++) {
          const k = item(depth + 1);
          m.set(k, item(depth + 1));
        }
        return m;
      }
      case 7:
        if (info === 20) return false;
        if (info === 21) return true;
        if (info === 22) return null;
        if (info === 23) return undefined;
        throw new Error('CBOR 값을 모른다');
      default:
        throw new Error('CBOR 종류를 모른다');
    }
  };
  const v = item(0);
  return [v, o];
}

// ───────────── 인증기 데이터 ─────────────

export interface AuthData {
  rpIdHash: Uint8Array;
  flags: number;
  signCount: number;
  credentialId?: Uint8Array;
  /** COSE 공개 키 */
  cose?: Map<Cbor, Cbor>;
}

export const FLAG_UP = 0x01;
export const FLAG_UV = 0x04;
export const FLAG_AT = 0x40;

export function parseAuthData(d: Uint8Array): AuthData {
  if (d.length < 37) throw new Error('인증기 데이터가 짧다');
  const flags = d[32]!;
  const signCount = ((d[33]! << 24) | (d[34]! << 16) | (d[35]! << 8) | d[36]!) >>> 0;
  const out: AuthData = { rpIdHash: d.slice(0, 32), flags, signCount };
  if (flags & FLAG_AT) {
    if (d.length < 55) throw new Error('인증기 데이터가 짧다');
    const len = (d[53]! << 8) | d[54]!;
    out.credentialId = d.slice(55, 55 + len);
    const [cose] = decodeCbor(d, 55 + len);
    if (!(cose instanceof Map)) throw new Error('공개 키가 없다');
    out.cose = cose;
  }
  return out;
}

/** 저장해 두는 공개 키 */
export interface StoredKey {
  alg: number;
  jwk: JsonWebKey;
}

/** COSE 키 → JWK (ES256 P-256, RS256만) */
export function coseToKey(cose: Map<Cbor, Cbor>): StoredKey {
  const kty = cose.get(1);
  const alg = cose.get(3);
  const bytes = (k: number) => {
    const v = cose.get(k);
    if (!(v instanceof Uint8Array)) throw new Error('키 값이 없다');
    return v;
  };
  const enc = (b: Uint8Array) => {
    let s = '';
    for (const x of b) s += String.fromCharCode(x);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  if (kty === 2 && alg === -7 && cose.get(-1) === 1) {
    return { alg: -7, jwk: { kty: 'EC', crv: 'P-256', x: enc(bytes(-2)), y: enc(bytes(-3)) } };
  }
  if (kty === 3 && alg === -257) {
    return { alg: -257, jwk: { kty: 'RSA', n: enc(bytes(-1)), e: enc(bytes(-2)) } };
  }
  throw new Error('쓸 수 없는 키 종류');
}

async function importKey(k: StoredKey): Promise<CryptoKey> {
  if (k.alg === -7) return crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.importKey('jwk', k.jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}

/** ECDSA 서명 DER → r||s 64바이트 (WebCrypto 모양) */
export function derToRaw(der: Uint8Array): Uint8Array {
  let o = 0;
  const read = () => {
    if (o >= der.length) throw new Error('서명이 짧다');
    return der[o++]!;
  };
  if (read() !== 0x30) throw new Error('서명 모양이 아니다');
  let len = read();
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + read();
  }
  const int = () => {
    if (read() !== 0x02) throw new Error('서명 모양이 아니다');
    const n = read();
    let v = der.slice(o, o + n);
    o += n;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    if (v.length > 32) throw new Error('서명 모양이 아니다');
    const out = new Uint8Array(32);
    out.set(v, 32 - v.length);
    return out;
  };
  return concat(int(), int());
}

// ───────────── 확인 ─────────────

export interface ClientData {
  type: string;
  challenge: string;
  origin: string;
  crossOrigin?: boolean;
}

export function parseClientData(b64: string): { raw: Uint8Array; data: ClientData } {
  const raw = fromB64url(b64);
  const data = JSON.parse(new TextDecoder().decode(raw)) as ClientData;
  if (typeof data.type !== 'string' || typeof data.challenge !== 'string' || typeof data.origin !== 'string') throw new Error('clientData 모양이 아니다');
  return { raw, data };
}

/** 출처가 RP ID와 맞나: 그 이름이거나 그 아래 이름, https (localhost만 http도) */
export function originMatches(origin: string, rpId: string): boolean {
  try {
    const u = new URL(origin);
    const hostOk = u.hostname === rpId || u.hostname.endsWith(`.${rpId}`);
    const schemeOk = u.protocol === 'https:' || (u.protocol === 'http:' && rpId === 'localhost');
    return hostOk && schemeOk;
  } catch {
    return false;
  }
}

async function checkRp(auth: AuthData, rpId: string): Promise<void> {
  if (!sameBytes(auth.rpIdHash, await sha256(rpId))) throw new Error('RP ID가 다르다');
  if (!(auth.flags & FLAG_UP)) throw new Error('사용자 확인이 없다');
}

/** 등록 응답 확인 → 저장할 키 */
export async function verifyRegistration(opts: {
  clientDataJSON: string;
  attestationObject: string;
  rawId: string;
  rpId: string;
  /** 문제가 맞는지와 출처가 맞는지는 부르는 쪽이 clientData를 보고 정한다 */
}): Promise<{ credentialId: string; key: StoredKey; signCount: number; uv: boolean }> {
  const [att] = decodeCbor(fromB64url(opts.attestationObject));
  if (!(att instanceof Map)) throw new Error('attestation 모양이 아니다');
  const authData = att.get('authData');
  if (!(authData instanceof Uint8Array)) throw new Error('authData가 없다');
  const auth = parseAuthData(authData);
  await checkRp(auth, opts.rpId);
  if (!auth.credentialId || !auth.cose) throw new Error('새 키가 없다');
  const raw = fromB64url(opts.rawId);
  if (!sameBytes(raw, auth.credentialId)) throw new Error('키 id가 다르다');
  const key = coseToKey(auth.cose);
  await importKey(key);
  return { credentialId: opts.rawId, key, signCount: auth.signCount, uv: !!(auth.flags & FLAG_UV) };
}

/** 로그인 응답의 서명 확인 → 새 서명 횟수 */
export async function verifyAssertion(opts: {
  clientDataRaw: Uint8Array;
  authenticatorData: string;
  signature: string;
  rpId: string;
  key: StoredKey;
  storedCount: number;
}): Promise<{ signCount: number; uv: boolean }> {
  const authBytes = fromB64url(opts.authenticatorData);
  const auth = parseAuthData(authBytes);
  await checkRp(auth, opts.rpId);
  const signed = concat(authBytes, await sha256(opts.clientDataRaw));
  const sig = fromB64url(opts.signature);
  const key = await importKey(opts.key);
  const ok =
    opts.key.alg === -7
      ? await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(sig) as BufferSource, signed as BufferSource)
      : await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig as BufferSource, signed as BufferSource);
  if (!ok) throw new Error('서명이 맞지 않다');
  // 서명 횟수가 뒤로 가면 복제된 키
  if (auth.signCount !== 0 || opts.storedCount !== 0) {
    if (auth.signCount <= opts.storedCount) throw new Error('서명 횟수가 맞지 않다');
  }
  return { signCount: auth.signCount, uv: !!(auth.flags & FLAG_UV) };
}
