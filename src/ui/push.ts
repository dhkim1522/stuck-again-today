// 닫아 둔 동안의 알림 (V3-5, 기획서 7장 "알림"): 이 기기의 웹 푸시 구독과 알림 계획 올리기.
//
// - 서버가 있고, 간단 가입한 계정으로 로그인했고, 알림을 켰고(브라우저 허락), 브라우저가 웹 푸시를 할 때만 구독한다.
//   아니면 지금처럼 켜 둔 동안의 알림(notify.ts)만. 아이폰은 홈 화면에 설치한 앱에서만 웹 푸시가 된다.
// - 구독이 있는 기기에서는 켜 둔 동안의 알림을 쉰다(setPushOn): 같은 알림이 두 번 오지 않게 서버가 보내고,
//   이 기기에서 게임 화면을 보고 있으면 서비스 워커(public/sw.js)가 띄우지 않는다(켜 둔 동안의 알림처럼 보고 있으면 안 보냄).
// - 알림 계획(pushPlan.ts)은 로그인·알림 켬이면 기기마다 올린다(다른 기기에서 사고팔면 계획이 바뀌니까). 바뀔 때만.
// 서버는 server/src/push.ts, 길은 /api/push/*.

import * as net from '../net/index.ts';
import type { PushItem } from '../net/types.ts';
import { devMode, type Game } from './game.ts';
import { canNotify, notifyState, onNotifyChange, setPushOn } from './notify.ts';
import { planPush } from './pushPlan.ts';
import { social } from './social.ts';
import { memberId, onSession } from './socialServer.ts';

const KEY = 'stuck-again-today:push';

/** 이 기기의 기억: 어느 계정에 어떤 구독을 붙였나, 마지막으로 올린 계획 */
interface PushLocal {
  user?: number;
  endpoint?: string;
  /** 마지막으로 올린 계획 (같으면 다시 올리지 않는다) */
  plan?: string;
  planUser?: number;
  sentAt?: number;
}

function read(): PushLocal {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as PushLocal | null) ?? {};
  } catch {
    return {};
  }
}

function write(p: PushLocal): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // 저장이 막혔으면 다음에 다시 한다
  }
}

/** 서버 알림을 쓸 수 있는 판인가 (진짜 서버, 화면 확인 주소가 아님, 배포판의 서비스 워커) */
function serverOn(): boolean {
  return social.server && !devMode;
}

/** 이 브라우저가 웹 푸시를 할 수 있나 */
export function pushCapable(): boolean {
  return serverOn() && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && 'PushManager' in window && canNotify();
}

/** 아이폰·아이패드인데 홈 화면 앱이 아니다 (사파리 탭에서는 알림이 없다) */
export function iosTab(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia?.('(display-mode: standalone)').matches;
  return ios && !standalone;
}

/** 이 기기에 지금 계정의 구독이 붙어 있나 */
export function pushActive(): boolean {
  const p = read();
  return p.endpoint != null && p.user != null && p.user === memberId();
}

const toBytes = (b64: string): Uint8Array<ArrayBuffer> => {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

async function registration(): Promise<ServiceWorkerRegistration | null> {
  const ready = navigator.serviceWorker.ready;
  const late = new Promise<null>((r) => setTimeout(() => r(null), 8000));
  return Promise.race([ready, late]);
}

async function subscribe(user: number): Promise<boolean> {
  const key = await net.pushKey();
  if (!key) return false;
  const reg = await registration();
  if (!reg) return false;
  const bytes = toBytes(key);
  let sub = await reg.pushManager.getSubscription();
  // 서버 열쇠가 바뀌었으면 새로 구독한다
  if (sub && !sameKey(sub.options.applicationServerKey, bytes)) {
    await sub.unsubscribe().catch(() => false);
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  const j = sub.toJSON() as net.PushSubscriptionJson;
  if (!j.endpoint || !j.keys?.p256dh || !j.keys.auth) return false;
  await net.pushSubscribe({ endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } });
  write({ ...read(), user, endpoint: j.endpoint });
  return true;
}

async function unsubscribe(): Promise<void> {
  const p = read();
  // 같은 계정으로 로그인해 있으면 서버에서도 뗀다 (로그아웃이면 서버가 세션과 함께 이미 지웠다)
  if (p.endpoint && p.user != null && p.user === memberId()) await net.pushUnsubscribe(p.endpoint).catch(() => {});
  try {
    const reg = await registration();
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  } catch {
    // 브라우저가 막으면 그대로
  }
  write({ ...read(), user: undefined, endpoint: undefined });
}

/** 알림을 받기로 했나 (로그인·알림 켬·브라우저 허락) */
function wanted(g: Game): boolean {
  return memberId() != null && !!notifyState(g).on && canNotify() && Notification.permission === 'granted';
}

let chain: Promise<void> = Promise.resolve();

/** 구독을 지금 상태에 맞춘다 (켜기·끄기·로그인·로그아웃 뒤). 겹쳐 불러도 차례로 */
export function syncPush(g: Game): Promise<void> {
  chain = chain
    .then(async () => {
      const user = memberId();
      if (pushCapable() && wanted(g) && user != null) {
        if (!pushActive()) await subscribe(user).catch(() => false);
      } else if (read().endpoint) await unsubscribe();
      setPushOn(pushActive());
      schedulePlan(g, 0);
    })
    .catch(() => {});
  return chain;
}

// ───────── 알림 계획 올리기 ─────────

/** 계획을 다시 만들 때를 정하는 것: 시계(잠자기·배속·시간 넘기기), 보유 종목과 수량, 알림 켬, 계정 */
function signature(g: Game): string {
  const held = Object.entries(g.account.holdings)
    .filter(([, h]) => h.qty > 0)
    .map(([id, h]) => `${id}:${h.qty}`)
    .sort()
    .join();
  return JSON.stringify([g.clock, held, !!notifyState(g).on, memberId()]);
}

/** 이만큼 지나면 같은 계획도 앞을 늘려 다시 올린다 */
const REFRESH_MS = 6 * 3_600_000;
let lastSig = '';
let builtAt = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let current: Game | null = null;

async function upload(g: Game): Promise<void> {
  timer = null;
  const user = memberId();
  if (!serverOn() || user == null) return;
  const items: PushItem[] = notifyState(g).on ? planPush(g, Date.now(), net.clockSkew() ?? 0) : [];
  lastSig = signature(g);
  builtAt = Date.now();
  const text = JSON.stringify(items.map((i) => [i.key, i.body, Math.round(i.at / 60_000)]));
  const p = read();
  if (p.plan === text && p.planUser === user && Date.now() - (p.sentAt ?? 0) < REFRESH_MS) return;
  // 알림을 끈 채 처음이면 올릴 것이 없다
  if (!items.length && p.planUser !== user) return;
  try {
    await net.pushPlan(items);
    write({ ...read(), plan: text, planUser: user, sentAt: Date.now() });
  } catch {
    lastSig = ''; // 다음에 다시
  }
}

function schedulePlan(g: Game, delay: number): void {
  current = g;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void upload(g), delay);
}

/** 게임 시계가 갈 때마다(App) 부른다: 바뀐 것이 있으면 잠시 뒤 계획을 다시 만들어 올린다 */
export function pushTick(g: Game): void {
  if (!serverOn() || memberId() == null) return;
  if (timer) return;
  if (signature(g) !== lastSig || Date.now() - builtAt > REFRESH_MS) schedulePlan(g, 2000);
}

/** App이 열릴 때 한 번: 구독 맞추기, 계정·알림 켬이 바뀔 때, 창을 숨길 때 남은 계획 올리기 */
export function startPush(g: Game): () => void {
  setPushOn(pushActive());
  if (!serverOn()) return () => {};
  void syncPush(g);
  const offSession = onSession(() => void syncPush(g));
  const offNotify = onNotifyChange(() => void syncPush(g));
  const hide = (e: Event) => {
    if ((e.type === 'pagehide' || document.hidden) && timer && current) {
      clearTimeout(timer);
      void upload(current);
    }
  };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', hide);
  return () => {
    offSession();
    offNotify();
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', hide);
  };
}
