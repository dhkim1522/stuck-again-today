// 암호 도구: 비밀번호 해시(PBKDF2), 토큰·코드 만들기, base64url. Workers의 WebCrypto만 쓴다(Node 시험에서도 같은 코드).

import { CODE_CHARS, LOTTERY, PBKDF2_ITERATIONS } from './rules.ts';

const enc = new TextEncoder();

export function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64url(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('base64url이 아니다');
  const t = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function hex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

/** [0, 1) 고른 난수 (암호용 난수에서) */
export function randomUnit(): number {
  const [a, b] = crypto.getRandomValues(new Uint32Array(2)) as unknown as [number, number];
  // 53비트
  return ((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992;
}

/** 0 이상 n 미만 정수 (치우침 없이) */
export function randomInt(n: number): number {
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  for (;;) {
    const [x] = crypto.getRandomValues(new Uint32Array(1)) as unknown as [number];
    if (x < limit) return x % n;
  }
}

/** 코드 글자(0·O·1·I 없음)로 len자 */
export function randomCode(len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
  return s;
}

/** 복권 한 장의 금액 (u는 [0,1) 난수) */
export function drawPrize(u: number = randomUnit()): number {
  let acc = 0;
  for (const row of LOTTERY) {
    acc += row.p;
    if (u < acc) return row.prize;
  }
  return LOTTERY[0]!.prize;
}

export async function sha256(data: Uint8Array | string): Promise<Uint8Array> {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
}

/** 길이가 같으면 끝까지 다 견준다 */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** 비밀번호 해시: 'pbkdf2-sha256$반복수$소금$해시' */
export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = randomBytes(16);
  return `pbkdf2-sha256$${iterations}$${b64url(salt)}$${b64url(await pbkdf2(password, salt, iterations))}`;
}

/** 맞으면 true. rehash면 지금 반복 수와 달라 다시 만들어 둘 때 */
export async function checkPassword(password: string, stored: string): Promise<{ ok: boolean; rehash: boolean }> {
  const [kind, it, salt, hash] = stored.split('$');
  if (kind !== 'pbkdf2-sha256' || !it || !salt || !hash) return { ok: false, rehash: false };
  const iterations = Number(it);
  const ok = sameBytes(await pbkdf2(password, fromB64url(salt), iterations), fromB64url(hash));
  return { ok, rehash: ok && iterations !== PBKDF2_ITERATIONS };
}

/** 복구 코드처럼 그 자체가 긴 난수인 비밀: 소금 친 SHA-256 한 번이면 충분 */
export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16);
  return `sha256$${b64url(salt)}$${b64url(await sha256(concat(salt, enc.encode(secret))))}`;
}

export async function checkSecret(secret: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split('$');
  if (kind !== 'sha256' || !salt || !hash) return false;
  const s = fromB64url(salt);
  return sameBytes(await sha256(concat(s, enc.encode(secret))), fromB64url(hash));
}

/** 세션 토큰: 32바이트 난수. 서버에는 SHA-256만 남긴다 */
export function newToken(): string {
  return b64url(randomBytes(32));
}

export async function tokenHash(token: string): Promise<string> {
  return hex(await sha256(token));
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
