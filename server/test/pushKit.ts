// 시험용 브라우저 쪽 푸시: 구독 열쇠를 만들고, 서버가 보낸 글(RFC 8291 aes128gcm)을 풀고, VAPID 서명을 확인한다.
// server/test/push.test.ts와 test/flow.ts가 함께 쓴다.

import { b64url, fromB64url } from '../src/crypto.ts';

const enc = new TextEncoder();

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

const cat = (...p: Uint8Array[]) => {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of p) {
    o.set(x, i);
    i += x.length;
  }
  return o;
};

/** 브라우저 한 대의 구독 열쇠 */
export interface FakeBrowser {
  p256dh: string;
  auth: string;
  /** 서버가 보낸 몸통을 푼다 */
  open(body: Uint8Array): Promise<string>;
}

export async function fakeBrowser(): Promise<FakeBrowser> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const ua = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  const secret = crypto.getRandomValues(new Uint8Array(16));
  return {
    p256dh: b64url(ua),
    auth: b64url(secret),
    async open(body) {
      const salt = body.slice(0, 16);
      const rs = new DataView(body.buffer, body.byteOffset).getUint32(16);
      const idlen = body[20]!;
      const asPub = body.slice(21, 21 + idlen);
      const sealed = body.slice(21 + idlen);
      if (rs !== 4096 || idlen !== 65 || sealed.length > rs) throw new Error('머리가 이상하다');
      const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
      const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, pair.privateKey, 256));
      const ikm = await hkdf(secret, shared, cat(enc.encode('WebPush: info\0'), ua, asPub), 32);
      const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
      const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
      const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
      const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, sealed));
      if (plain[plain.length - 1] !== 2) throw new Error('끝 레코드 표시가 없다');
      return new TextDecoder().decode(plain.slice(0, -1));
    },
  };
}

/** VAPID 머리말을 확인한다: 서명이 공개 열쇠로 맞고, aud가 푸시 서비스 주소, 아직 유효 */
export async function checkVapid(header: string, endpoint: string, publicKey: string, now = Date.now()): Promise<boolean> {
  const m = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/);
  if (!m || m[4] !== publicKey) return false;
  const claims = JSON.parse(new TextDecoder().decode(fromB64url(m[2]!))) as { aud: string; exp: number; sub: string };
  if (claims.aud !== new URL(endpoint).origin || claims.exp * 1000 < now || claims.exp * 1000 > now + 24 * 3_600_000 || !claims.sub) return false;
  const key = await crypto.subtle.importKey('raw', fromB64url(publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromB64url(m[3]!), enc.encode(`${m[1]}.${m[2]}`));
}

/** VAPID 열쇠 한 쌍 (scripts/vapid.ts와 같은 모양) */
export async function vapidPair(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  const pub = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
  return { publicKey: b64url(pub), privateKey: jwk.d! };
}
