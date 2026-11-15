// 시험용 인증기: 지문 대신 코드로 패스키를 만들고 서명한다(브라우저 navigator.credentials와 같은 JSON을 낸다).

import type { AssertionJSON, LoginOptionsJSON, PasskeyDevice, RegisterOptionsJSON, RegistrationJSON } from '../../src/net/passkey.ts';

const enc = new TextEncoder();

// ───────────── CBOR 쓰기 (필요한 만큼) ─────────────

type Val = number | string | Uint8Array | Map<number | string, Val>;

function head(major: number, n: number): number[] {
  if (n < 24) return [(major << 5) | n];
  if (n < 256) return [(major << 5) | 24, n];
  if (n < 65536) return [(major << 5) | 25, n >> 8, n & 255];
  return [(major << 5) | 26, (n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function encodeCbor(v: Val): Uint8Array {
  const out: number[] = [];
  const put = (x: Val) => {
    if (typeof x === 'number') out.push(...(x >= 0 ? head(0, x) : head(1, -1 - x)));
    else if (typeof x === 'string') {
      const b = enc.encode(x);
      out.push(...head(3, b.length), ...b);
    } else if (x instanceof Uint8Array) out.push(...head(2, x.length), ...x);
    else {
      out.push(...head(5, x.size));
      for (const [k, val] of x) {
        put(k);
        put(val);
      }
    }
  };
  put(v);
  return new Uint8Array(out);
}

// ───────────── 도구 ─────────────

const b64 = (b: Uint8Array) => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const sha = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource));
const cat = (...p: Uint8Array[]) => {
  const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of p) {
    o.set(x, i);
    i += x.length;
  }
  return o;
};
const u32 = (n: number) => new Uint8Array([(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255]);

/** r||s 64바이트 → DER */
export function rawToDer(raw: Uint8Array): Uint8Array {
  const int = (b: Uint8Array) => {
    let i = 0;
    while (i < b.length - 1 && b[i] === 0) i++;
    let v = b.slice(i);
    if (v[0]! & 0x80) v = cat(new Uint8Array([0]), v);
    return cat(new Uint8Array([0x02, v.length]), v);
  };
  const body = cat(int(raw.slice(0, 32)), int(raw.slice(32)));
  return cat(new Uint8Array([0x30, body.length]), body);
}

interface Cred {
  id: Uint8Array;
  rpId: string;
  userHandle: string;
  keys: CryptoKeyPair;
  alg: -7 | -257;
  count: number;
}

export class SoftAuthenticator implements PasskeyDevice {
  readonly creds: Cred[] = [];
  /** 서명 횟수를 세지 않는 인증기 흉내 (늘 0) */
  noCounter = false;

  constructor(
    public origin: string,
    public alg: -7 | -257 = -7,
  ) {}

  async create(o: RegisterOptionsJSON): Promise<RegistrationJSON> {
    const keys =
      this.alg === -7
        ? ((await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair)
        : ((await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair);
    const jwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
    const cose =
      this.alg === -7
        ? new Map<number | string, Val>([
            [1, 2],
            [3, -7],
            [-1, 1],
            [-2, unb64(jwk.x!)],
            [-3, unb64(jwk.y!)],
          ])
        : new Map<number | string, Val>([
            [1, 3],
            [3, -257],
            [-1, unb64(jwk.n!)],
            [-2, unb64(jwk.e!)],
          ]);
    const id = crypto.getRandomValues(new Uint8Array(16));
    const cred: Cred = { id, rpId: o.rp.id, userHandle: o.user.id, keys, alg: this.alg, count: 0 };
    this.creds.push(cred);
    const authData = cat(await sha(enc.encode(o.rp.id)), new Uint8Array([0x45]), u32(0), new Uint8Array(16), new Uint8Array([0, id.length]), id, encodeCbor(cose));
    const clientData = enc.encode(JSON.stringify({ type: 'webauthn.create', challenge: o.challenge, origin: this.origin, crossOrigin: false }));
    const att = encodeCbor(
      new Map<number | string, Val>([
        ['fmt', 'none'],
        ['attStmt', new Map()],
        ['authData', authData],
      ]),
    );
    return { id: b64(id), rawId: b64(id), type: 'public-key', response: { clientDataJSON: b64(clientData), attestationObject: b64(att) } };
  }

  async get(o: LoginOptionsJSON): Promise<AssertionJSON> {
    const allow = new Set(o.allowCredentials.map((c) => c.id));
    const cred = this.creds.find((c) => c.rpId === o.rpId && (allow.size === 0 || allow.has(b64(c.id))));
    if (!cred) throw new Error('이 기기에 맞는 패스키가 없다');
    if (!this.noCounter) cred.count++;
    const authData = cat(await sha(enc.encode(cred.rpId)), new Uint8Array([0x05]), u32(cred.count));
    const clientData = enc.encode(JSON.stringify({ type: 'webauthn.get', challenge: o.challenge, origin: this.origin, crossOrigin: false }));
    const signed = cat(authData, await sha(clientData));
    const sig =
      cred.alg === -7
        ? rawToDer(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cred.keys.privateKey, signed as BufferSource)))
        : new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cred.keys.privateKey, signed as BufferSource));
    return {
      id: b64(cred.id),
      rawId: b64(cred.id),
      type: 'public-key',
      response: { clientDataJSON: b64(clientData), authenticatorData: b64(authData), signature: b64(sig), userHandle: cred.userHandle },
    };
  }
}
