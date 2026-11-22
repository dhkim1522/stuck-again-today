// 닫아 둔 동안의 알림 (V3-5, 기획서 7장 "알림"): 웹 푸시 보내기와 알림 계획 처리.
//
// 게임 세상은 시드로 정해지고, 창을 닫아 둔 동안에는 매매가 없다(예약 주문 없음). 그래서 엔진을 서버에서 다시 돌리지 않고
// 게임이 앞으로 며칠 동안 올 알림(보유 종목 소문·공식 발표, ±10%·상하한가, 20:00 결산, 월급날)을 미리 계산해 올린다(src/ui/pushPlan.ts).
// 서버는 1분마다(Cron Trigger) 때가 된 줄을 한도·밤 규칙대로 보낸다. 규칙은 켜 둔 동안의 알림(src/ui/notify.ts)과 같다.
//
// 푸시: 글은 RFC 8291(aes128gcm)로 암호화하고, VAPID(RFC 8292) 서명을 붙여 브라우저의 푸시 서비스(FCM·Mozilla·Apple·WNS)로 보낸다.
// 라이브러리 없이 Workers의 WebCrypto만 쓴다(Node 시험에서도 같은 코드).

import { fillNotice, NOTICES } from '../../src/data/notices.ts';
import { isNotificationQuietTime } from '../../src/data/notificationPolicy.ts';
import type { PushItem, PushKind } from '../../src/net/types.ts';
import { b64url, fromB64url, randomBytes } from './crypto.ts';
import { PUSH } from './rules.ts';
import { kst } from './time.ts';

const enc = new TextEncoder();

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

/** 받는 브라우저의 열쇠(p256dh, auth)로 글을 잠근다 (RFC 8291 aes128gcm, 레코드 하나) */
export async function encryptPayload(payload: Uint8Array, p256dh: string, auth: string): Promise<Uint8Array> {
  const ua = fromB64url(p256dh);
  const secret = fromB64url(auth);
  if (ua.length !== 65 || ua[0] !== 4 || secret.length < 16) throw new Error('구독 열쇠가 이상하다');
  const eph = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const asPub = new Uint8Array((await crypto.subtle.exportKey('raw', eph.publicKey)) as ArrayBuffer);
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, eph.privateKey, 256));
  const ikm = await hkdf(secret, shared, concat(enc.encode('WebPush: info\0'), ua, asPub), 32);
  const salt = randomBytes(16);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // 끝 레코드 표시 0x02, 채움 없음
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(payload, new Uint8Array([2]))));
  const head = new Uint8Array(21 + asPub.length);
  head.set(salt, 0);
  new DataView(head.buffer).setUint32(16, 4096);
  head[20] = asPub.length;
  head.set(asPub, 21);
  return concat(head, sealed);
}

export interface Vapid {
  /** 공개 열쇠 65바이트(0x04 x y)의 base64url. wrangler.toml의 VAPID_PUBLIC */
  publicKey: string;
  /** 비밀 열쇠 d 32바이트의 base64url. wrangler secret VAPID_PRIVATE (저장소에 올리지 않는다) */
  privateKey: string;
  /** 연락처 (푸시 서비스가 문제가 있을 때 보는 곳). 게임 주소 */
  subject: string;
}

const signKeys = new Map<string, Promise<CryptoKey>>();
function signKey(v: Vapid): Promise<CryptoKey> {
  let k = signKeys.get(v.privateKey);
  if (!k) {
    const pub = fromB64url(v.publicKey);
    const jwk: JsonWebKey = { kty: 'EC', crv: 'P-256', x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), d: v.privateKey, ext: true };
    k = crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    signKeys.set(v.privateKey, k);
  }
  return k;
}

/** VAPID 머리말: 푸시 서비스 주소(origin)에 대한 ES256 JWT (1시간) + 공개 열쇠 */
export async function vapidHeader(endpoint: string, v: Vapid, now: number): Promise<string> {
  const part = (o: unknown) => b64url(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 3600, sub: v.subject })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await signKey(v), enc.encode(unsigned)));
  return `vapid t=${unsigned}.${b64url(sig)}, k=${v.publicKey}`;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** 서비스 워커가 받는 글 (public/sw.js) */
export interface PushMessage {
  title: string;
  body: string;
  /** 같은 이름표의 알림은 하나로 바뀐다 */
  tag: string;
}

/** 한 기기로 보낸다. 푸시 서비스의 응답 코드 (201이면 됨, 404·410이면 구독이 없어짐). 연결이 안 되면 0 */
export async function sendPush(t: PushTarget, m: PushMessage, v: Vapid, now: number, fetcher: typeof fetch = fetch): Promise<number> {
  try {
    const body = await encryptPayload(enc.encode(JSON.stringify(m)), t.p256dh, t.auth);
    const res = await fetcher(t.endpoint, {
      method: 'POST',
      headers: {
        Authorization: await vapidHeader(t.endpoint, v, now),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: String(PUSH.ttlSec),
        Urgency: 'normal',
      },
      body,
    });
    return res.status;
  } catch {
    return 0;
  }
}

/** 받아 주는 푸시 서비스 (서버가 아무 주소로나 요청을 보내지 않게). 로컬 시험(DEV_CLOCK)은 아무 주소나 */
const PUSH_HOSTS = ['fcm.googleapis.com', 'android.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
export function pushEndpointOk(endpoint: string, anyHost = false): boolean {
  let u: URL;
  try {
    u = new URL(endpoint);
  } catch {
    return false;
  }
  if (endpoint.length > 1000) return false;
  if (anyHost) return u.protocol === 'https:' || u.protocol === 'http:';
  return u.protocol === 'https:' && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
}

// ───────────── 알림 계획: 때가 된 줄을 한도·밤 규칙대로 ─────────────

const KINDS: PushKind[] = ['news', 'move', 'settle', 'payday'];

/** 게임이 올린 계획을 고른다 (모양이 다르거나 너무 먼 줄은 버린다) */
export function cleanItems(v: unknown, now: number): PushItem[] | null {
  if (!Array.isArray(v) || v.length > PUSH.items) return null;
  const out: PushItem[] = [];
  const keys = new Set<string>();
  for (const x of v as Record<string, unknown>[]) {
    if (!x || typeof x !== 'object') return null;
    const { key, at, kind, body } = x;
    if (typeof key !== 'string' || !key || key.length > 80 || keys.has(key)) return null;
    if (typeof at !== 'number' || !Number.isFinite(at) || typeof body !== 'string' || !body || body.length > PUSH.body) return null;
    if (!KINDS.includes(kind as PushKind)) return null;
    keys.add(key);
    if (at < now - PUSH.staleMs || at > now + PUSH.aheadMs) continue;
    out.push({ key, at: Math.round(at), kind: kind as PushKind, body });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** 한 사람의 계획과 오늘 보낸 수 (push_plans 한 줄) */
export interface PlanState {
  items: PushItem[];
  /** 처리한(보냈거나 넘긴) 줄의 이름표 */
  done: string[];
  /** 아래 셈이 어느 한국 날짜의 것인가 */
  date: string;
  sent: number;
  news: number;
  /** 밤에 못 보낸 것 수 */
  quiet: number;
}

/** 다음 아침 07:00 (한국 시각) */
export function nextMorning(now: number): number {
  const k = kst(now);
  const base = Date.parse(`${k.kstDate}T00:00:00Z`) - 9 * 3_600_000 + PUSH.nightTo * 60_000;
  return k.kstMinute < PUSH.nightTo ? base : base + 86_400_000;
}

/** 다음에 이 계획을 볼 때 (없으면 null) */
export function nextDueOf(s: PlanState, now: number): number | null {
  const done = new Set(s.done);
  let next = Infinity;
  for (const i of s.items) if (!done.has(i.key)) next = Math.min(next, i.at);
  if (s.quiet > 0) {
    const k = kst(now);
    // 밤이거나 오늘 한도를 다 썼으면 다음 아침, 아니면 바로
    next = Math.min(next, isNotificationQuietTime(k.kstMinute) || (s.date === k.kstDate && s.sent >= PUSH.day) ? nextMorning(now) : now);
  }
  return next === Infinity ? null : next;
}

/**
 * 지금 때가 된 줄을 처리한다: 보낼 글과 바뀐 셈. (src/ui/notify.ts의 notifyBetween과 같은 규칙)
 * 소문·공식 발표는 하루 2개, 모두 합쳐 하루 4개. 밤(23:00~07:00)에는 세어 두었다가 아침에 "밤사이 소식 N개" 하나.
 */
export function runPlan(s0: PlanState, now: number): { send: PushMessage[]; state: PlanState; nextDue: number | null } {
  const s: PlanState = { ...s0, done: [...s0.done] };
  const k = kst(now);
  if (s.date !== k.kstDate) Object.assign(s, { date: k.kstDate, sent: 0, news: 0 });
  const night = isNotificationQuietTime(k.kstMinute);
  const send: PushMessage[] = [];
  const done = new Set(s.done);
  if (!night && s.quiet > 0 && s.sent < PUSH.day) {
    send.push({ title: NOTICES.title, body: NOTICES.prefix + fillNotice(NOTICES.night, { count: s.quiet }), tag: 'night' });
    s.sent += 1;
    s.quiet = 0;
  }
  for (const i of s.items) {
    if (done.has(i.key) || i.at > now) continue;
    done.add(i.key);
    s.done.push(i.key);
    if (now - i.at > PUSH.staleMs) continue;
    if (i.kind === 'news' && s.news >= PUSH.news) continue;
    if (s.sent >= PUSH.day) continue;
    if (night) {
      s.quiet += 1;
      continue;
    }
    if (i.kind === 'news') s.news += 1;
    s.sent += 1;
    send.push({ title: NOTICES.title, body: NOTICES.prefix + i.body, tag: i.key });
  }
  // 기억할 이름표: 지금 계획에 있는 것 + 최근 것 조금
  const live = new Set(s.items.map((i) => i.key));
  s.done = s.done.filter((x, n) => live.has(x) || n >= s.done.length - 100);
  return { send, state: s, nextDue: nextDueOf(s, now) };
}

// ───────────── D1과 함께: 1분마다 ─────────────

export interface PushEnv {
  DB: D1Database;
  VAPID_PUBLIC?: string;
  VAPID_PRIVATE?: string;
  VAPID_SUBJECT?: string;
}

export function vapidOf(env: PushEnv): Vapid | null {
  if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) return null;
  return { publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE, subject: env.VAPID_SUBJECT || 'https://stuck-again-today.dhplay.workers.dev' };
}

interface PlanRow {
  user_id: number;
  items: string;
  done: string;
  kst_date: string;
  sent: number;
  news: number;
  quiet: number;
}

export const stateOf = (r: PlanRow): PlanState => ({
  items: JSON.parse(r.items) as PushItem[],
  done: JSON.parse(r.done) as string[],
  date: r.kst_date,
  sent: r.sent,
  news: r.news,
  quiet: r.quiet,
});

/** 그 사람의 기기가 하나라도 있으면 다음 볼 때, 없으면 null (기기가 없으면 1분마다 보지 않는다) */
export async function dueFor(db: D1Database, userId: number, s: PlanState, now: number): Promise<number | null> {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM push_subs WHERE user_id = ?').bind(userId).first<{ n: number }>();
  return n?.n ? nextDueOf(s, now) : null;
}

/** 때가 된 계획을 처리하고 보낸다 (Cron Trigger가 1분마다, 로컬 시험은 POST /api/push/run). 보낸 요청 수 */
export async function runPushes(env: PushEnv, now: number, fetcher: typeof fetch = fetch): Promise<{ users: number; sent: number; gone: number }> {
  const v = vapidOf(env);
  const out = { users: 0, sent: 0, gone: 0 };
  if (!v) return out;
  const db = env.DB;
  const rows = await db.prepare('SELECT * FROM push_plans WHERE next_due IS NOT NULL AND next_due <= ? ORDER BY next_due LIMIT ?').bind(now, PUSH.perRun).all<PlanRow>();
  let budget = PUSH.fetches;
  for (const row of rows.results) {
    const subs = (await db.prepare('SELECT endpoint, p256dh, auth FROM push_subs WHERE user_id = ?').bind(row.user_id).all<PushTarget>()).results;
    const r = runPlan(stateOf(row), now);
    // 이번에 다 보내지 못하면 다음 1분에 (처리한 셈도 남기지 않는다)
    if (r.send.length * subs.length > budget) break;
    out.users += 1;
    let alive = subs.length;
    for (const m of r.send) {
      for (const t of subs) {
        if (!t.endpoint) continue;
        const status = await sendPush(t, m, v, now, fetcher);
        budget -= 1;
        if (status >= 200 && status < 300) out.sent += 1;
        else if (status === 404 || status === 410) {
          // 브라우저가 구독을 버렸다
          await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(t.endpoint).run();
          t.endpoint = '';
          alive -= 1;
          out.gone += 1;
        } else console.warn('push', status, new URL(t.endpoint).host);
      }
    }
    const s = r.state;
    await db
      .prepare('UPDATE push_plans SET done = ?, kst_date = ?, sent = ?, news = ?, quiet = ?, next_due = ? WHERE user_id = ?')
      .bind(JSON.stringify(s.done), s.date, s.sent, s.news, s.quiet, alive > 0 ? r.nextDue : null, row.user_id)
      .run();
  }
  return out;
}
