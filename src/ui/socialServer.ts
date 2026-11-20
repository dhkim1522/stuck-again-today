// social.ts의 진짜 구현: 서버(server/, 부르는 함수는 src/net/)와 이야기한다 (V3).
// - 화면이 동기로 읽는 값(내 계정, 친구 목록, 남은 복권, 받을 선물)은 가까이 둔 사본(localStorage stuck-again-today:social-server)이다.
//   누가 subscribe하면(App) 바로 한 번, 그 뒤 1분마다와 화면이 다시 보일 때 서버에서 새로 받는다.
// - 선물 주식·복권 당첨금은 화면이 계좌에 넣은 뒤 서버에 "받았다"고 알린다. 알리기 전에 끊겨도 두 번 넣지 않게
//   넣은 번호를 먼저 이 기기에 적어 두고(claimed), 서버가 받았다고 할 때까지 다시 알린다.
// - 가짜(socialLocal.ts)와 다른 점: 아이디 겹침은 서버가 판단, 선물은 둘이 같은 종목, 초대 링크로 들어온 사람은 가입 전까지 손님 계정
//   (선물은 받고, 친구 칸은 가입한 뒤), 이어 하기 저장은 cloud.ts.
// - 친구 화면(2026-11-16): 화면이 보이는 동안 1분마다 접속 신호, 친구 목록(접속·안 읽은 메시지)은 15초마다(친구 창이 열려 있으면 5초),
//   열린 대화는 4초마다 새 메시지를 받고 읽은 것으로 한다. 폰 푸시는 보내지 않는다(사용자 결정).

import { chapterEdition } from '../edition.ts';
import * as net from '../net/index.ts';
import type { GameTime } from '../engine/clock.ts';
import { LOTTERY } from '../data/lottery.ts';
import { AVATAR_COLORS } from './friends.ts';
import { world } from './game.ts';
import type { ChatMessage, Friend, FriendSnapshot, JoinReward, LoginResult, NetTrouble, Profile, SendResult, SignupResult, SocialApi, Ticket } from './social.ts';

const KEY = 'stuck-again-today:social-server';
/** 계정·선물·복권을 새로 받고 접속 신호를 보내는 간격 (화면이 보이는 동안. 3분 안에 신호가 있으면 친구에게 "접속 중") */
const POLL_MS = 60_000;
/** 친구 목록(접속·안 읽은 메시지)을 새로 받는 간격: 친구 창이 닫혀 있을 때 / 열려 있을 때 */
const FRIENDS_MS = 15_000;
const FRIENDS_OPEN_MS = 5_000;
/** 열린 대화의 새 메시지를 받는 간격 */
const CHAT_MS = 4_000;
/** 보이는 값이 그대로여도 이만큼 지나면 내 모습을 다시 올린다 (친구 칸의 "언제 기준"이 새로) */
const REPOST_MS = 10 * 60_000;

interface Cache {
  /** 로그인한 계정 (초대 링크로 들어온 손님 포함). 토큰은 src/net이 따로 둔다 */
  me: net.Me | null;
  friends: net.Friend[];
  /** 오늘(한국 날짜) 남은 복권 */
  left: { date: string; n: number } | null;
  /** 받았지만 아직 긁지 않은 복권 */
  unclaimed: net.Ticket[];
  /** 아직 계좌에 넣지 않은 선물 */
  rewards: net.Reward[];
  /** 계좌·가계부에 넣었지만 서버가 아직 받았다고 하지 않은 것 (번호) */
  claimed: { rewards: number[]; tickets: number[] };
  /** 이 기기에 지문 로그인(패스키)을 만든 아이디 */
  passkey: string | null;
  /** 마지막으로 올린 내 모습과 올린 때 (같은 값을 자꾸 올리지 않게) */
  posted: { snap: net.Snapshot; at: number } | null;
  /** 내가 차단한 사람 */
  blocked: net.Profile[];
}

const empty = (): Cache => ({ me: null, friends: [], left: null, unclaimed: [], rewards: [], claimed: { rewards: [], tickets: [] }, passkey: null, posted: null, blocked: [] });

/** 친구마다 메시지 (이 창에서만 기억한다. 열 때 서버에서 받는다) */
let chats = new Map<string, ChatMessage[]>();
/** 열린 대화 (친구 코드) */
let chatOpen: string | null = null;
/** 친구 창이 열려 있나 */
let friendsWatched = false;
/** 보내는 중인 말풍선 번호 */
let pendingNo = 0;

function load(): Cache {
  try {
    return { ...empty(), ...(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Cache> | null) };
  } catch {
    return empty();
  }
}

let cache: Cache = chapterEdition || typeof localStorage === 'undefined' ? empty() : load();
let ver = 0;
const subs = new Set<() => void>();
const sessionSubs = new Set<() => void>();

function changed(): void {
  ver++;
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // 저장 공간이 없으면 이번 창에서만
  }
  for (const f of subs) f();
}

/** 서버 오류 이름 (끊겼으면 'network') */
const codeOf = (e: unknown): string => (e instanceof net.NetError ? e.code : 'network');

/** 화면에 알릴 사정: 너무 많이 틀림 / 서버에 닿지 않음 */
const trouble = (e: unknown): NetTrouble => (codeOf(e) === 'too-many-tries' ? 'locked' : 'offline');

/** 서버의 사람 → 화면의 사람 (닉네임이 없는 손님은 "친구") */
export function profileOf(p: net.Profile): Profile {
  return { name: p.nickname ?? '친구', code: p.code, color: AVATAR_COLORS[((p.color % AVATAR_COLORS.length) + AVATAR_COLORS.length) % AVATAR_COLORS.length]! };
}

/** 서버 시각으로 친 한국 날짜 (복권 하루 5장은 서버가 이 날짜로 센다) */
const kstToday = () => new Date(net.serverNow() + 9 * 3_600_000).toISOString().slice(0, 10);

/** 서버의 복권 → 화면의 복권. 한 줄은 번호로 고르고, 표의 일련번호는 "1211-0007"(한국 날짜·복권 번호) */
export function ticketOf(t: net.Ticket): Ticket {
  return { id: String(t.id), prize: t.prize, line: t.id, nth: t.nth, serial: `${t.date.slice(5, 7)}${t.date.slice(8, 10)}-${String(t.id % 10_000).padStart(4, '0')}` };
}

/** 계정이 바뀌었다(가입·로그인·새 비밀번호·지문 로그인): 앞 사람의 사본은 버린다. 패스키 아이디는 이 기기 것이라 남긴다 */
function newSession(me: net.Me): void {
  const same = cache.me?.id === me.id;
  if (!same) chats = new Map();
  cache = { ...(same ? cache : { ...empty(), passkey: cache.passkey }), me };
  changed();
  for (const f of sessionSubs) f();
  void refresh();
}

/** 계정이 바뀌면 부른다 (이어 하기 저장 확인, cloud.ts) */
export function onSession(f: () => void): () => void {
  sessionSubs.add(f);
  return () => sessionSubs.delete(f);
}

/** 간단 가입을 한 내 계정 번호 (손님이거나 로그인 전이면 null) */
export function memberId(): number | null {
  return cache.me?.member && net.loggedIn() ? cache.me.id : null;
}

// ───────── 서버에서 새로 받기 ─────────

let refreshing: Promise<void> | null = null;

/** 계정·선물·친구·복권을 서버에서 새로 받는다 (겹쳐 부르면 하나로) */
export function refresh(): Promise<void> {
  refreshing ??= pull().finally(() => (refreshing = null));
  return refreshing;
}

async function pull(): Promise<void> {
  if (!net.loggedIn()) {
    if (cache.me) {
      cache = { ...empty(), passkey: cache.passkey };
      changed();
    }
    return;
  }
  try {
    if (net.clockSkew() == null) await net.syncServerTime().catch(() => undefined);
    const me = await net.me();
    const was = cache.me?.id;
    cache.me = me;
    if (was != null && was !== me.id) cache = { ...empty(), passkey: cache.passkey, me };
    // 선물: 이미 계좌에 넣은 것은 빼고, 서버에 아직 못 알렸으면 다시 알린다
    const rewards = await net.rewards();
    cache.rewards = rewards.filter((r) => !cache.claimed.rewards.includes(r.id));
    const still = rewards.filter((r) => cache.claimed.rewards.includes(r.id)).map((r) => r.id);
    cache.claimed.rewards = cache.claimed.rewards.filter((id) => still.includes(id));
    for (const id of still) void sendClaimReward(id);
    if (me.member) {
      // 접속 신호: 화면이 보이는 동안만
      if (typeof document === 'undefined' || !document.hidden) await net.presence().catch(() => undefined);
      cache.friends = await net.friends();
      const lot = await net.lottery();
      cache.left = { date: kstToday(), n: lot.left };
      cache.unclaimed = lot.unclaimed.filter((t) => !cache.claimed.tickets.includes(t.id));
      const left = lot.unclaimed.filter((t) => cache.claimed.tickets.includes(t.id)).map((t) => t.id);
      cache.claimed.tickets = cache.claimed.tickets.filter((id) => left.includes(id));
      for (const id of left) void sendClaimTicket(id);
    }
    changed();
  } catch (e) {
    // 토큰이 끊겼으면(서버가 모름) 로그아웃된 것으로. 그 밖에는 다음에 다시
    if (codeOf(e) === 'need-login') {
      cache = { ...empty(), passkey: cache.passkey };
      changed();
    }
  }
}

let timer: ReturnType<typeof setInterval> | null = null;

/** 친구 목록만 새로 받는다 (접속·안 읽은 메시지·모습). 겹쳐 부르면 하나로 */
let pullingFriends: Promise<void> | null = null;
function pullFriends(): Promise<void> {
  if (!cache.me?.member || !net.loggedIn()) return Promise.resolve();
  pullingFriends ??= net
    .friends()
    .then((list) => {
      cache.friends = list;
      // 열어 둔 대화의 친구가 보낸 것은 바로 읽으니 안 읽은 표시를 남기지 않는다
      if (chatOpen) cache.friends = cache.friends.map((f) => (f.code === chatOpen ? { ...f, unread: 0, lastUnread: null } : f));
      // 이제 친구가 아닌 사람의 대화는 버린다
      for (const k of [...chats.keys()]) if (!list.some((f) => f.code === k)) chats.delete(k);
      changed();
    })
    .catch(() => undefined)
    .finally(() => (pullingFriends = null));
  return pullingFriends;
}

/** 서버의 메시지 → 화면의 메시지 (서버 시각을 이 기기 시계로) */
const chatOf = (m: net.Message): ChatMessage => ({ id: String(m.id), mine: m.mine, text: m.text, at: m.at + (net.clockSkew() ?? 0), read: m.read });

/** 그 친구와의 새 메시지를 받는다 (처음이면 전부, 다음부터는 마지막 번호 뒤). read면 받은 것을 읽은 것으로 */
async function pullChat(code: string, read: boolean): Promise<void> {
  if (!cache.me?.member || !net.loggedIn()) return;
  const had = chats.get(code);
  const done = had?.filter((m) => !m.pending) ?? [];
  const lastId = done.length ? Number(done[done.length - 1]!.id) : 0;
  try {
    const got = (await net.messages(code, { after: lastId || undefined, read })).map(chatOf);
    const now = chats.get(code) ?? [];
    const known = new Set(now.map((m) => m.id));
    const add = got.filter((m) => !known.has(m.id));
    // 처음 받을 때는 통째로. 그 뒤로는 보내는 중인 말풍선을 맨 뒤에 둔 채 새것을 끼운다
    if (!had) chats.set(code, got);
    else if (add.length) {
      const sent = now.filter((m) => !m.pending);
      chats.set(code, [...sent, ...add, ...now.filter((m) => m.pending)]);
    }
    // 내가 보낸 것의 읽음은 처음 받을 때만 맞춘다 (말풍선에는 읽음 표시를 두지 않는다)
    if (read) cache.friends = cache.friends.map((f) => (f.code === code ? { ...f, unread: 0, lastUnread: null } : f));
    if (!had || add.length || read) changed();
  } catch (e) {
    // 이제 친구가 아니면(끊김·차단) 대화를 버리고 목록을 새로
    if (codeOf(e) === 'not-friends' || codeOf(e) === 'not-found') {
      chats.delete(code);
      void pullFriends();
    }
  }
}

let fastAt = 0;
let fastTimer: ReturnType<typeof setInterval> | null = null;

function startPolling(): void {
  if (timer || typeof window === 'undefined') return;
  void refresh();
  timer = setInterval(() => void refresh(), POLL_MS);
  // 친구 목록은 15초마다(친구 창이 열려 있으면 5초), 열린 대화는 4초마다. 화면이 숨어 있으면 쉰다
  fastAt = Date.now();
  fastTimer = setInterval(() => {
    if (document.hidden) return;
    if (chatOpen) void pullChat(chatOpen, true);
    const gap = friendsWatched ? FRIENDS_OPEN_MS : FRIENDS_MS;
    if (Date.now() - fastAt >= gap - 500) {
      fastAt = Date.now();
      void pullFriends();
    }
  }, Math.min(CHAT_MS, FRIENDS_OPEN_MS));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
}

/** 시험용: 기다리는 일을 모두 멈춘다 */
export function stopPolling(): void {
  if (timer) clearInterval(timer);
  if (fastTimer) clearInterval(fastTimer);
  timer = fastTimer = null;
}

async function sendClaimReward(id: number): Promise<void> {
  try {
    await net.claimReward(id);
  } catch (e) {
    // 'conflict'는 이미 받았다는 뜻(다른 기기 등). 끊겼으면 다음에 다시
    if (codeOf(e) !== 'conflict') return;
  }
  cache.claimed.rewards = cache.claimed.rewards.filter((x) => x !== id);
  changed();
}

async function sendClaimTicket(id: number): Promise<void> {
  try {
    await net.claimTicket(id);
  } catch (e) {
    if (codeOf(e) !== 'conflict') return;
  }
  cache.claimed.tickets = cache.claimed.tickets.filter((x) => x !== id);
  changed();
}

const clampRate = (v: number) => (Number.isFinite(v) ? Math.min(1000, Math.max(-1, v)) : 0);

/** 화면의 내 모습 + 기준 게임 시각 → 서버에 올리는 한 장 */
export function snapshotFor(s: FriendSnapshot, t: GameTime): net.Snapshot {
  return {
    held: Math.round(s.stocks),
    totalRate: clampRate(s.invest),
    holdings: s.holdings.map((h) => ({ stock: h.stock, rate: clampRate(h.rate), ...(h.avg != null && Number.isFinite(h.avg) ? { avg: Math.max(0, Math.round(h.avg)) } : {}) })),
    date: world.calendar.dateOf(t.day),
    minute: Math.floor(t.minute),
  };
}

// ───────── 구현 ─────────

export const serverSocial: SocialApi = {
  server: true,
  me() {
    return cache.me?.member ? profileOf(cache.me) : null;
  },
  async idAvailable(id) {
    try {
      return await net.loginIdAvailable(id);
    } catch {
      return null;
    }
  },
  async signup(id, nickname, password): Promise<SignupResult> {
    try {
      const r = await net.signup(id, nickname, password);
      newSession(r.me);
      return { ok: true, recovery: r.recoveryCode };
    } catch (e) {
      const c = codeOf(e);
      if (c === 'login-id-taken') return { ok: false, reason: 'taken' };
      if (c.startsWith('bad-') || c === 'password-same-as-id') return { ok: false, reason: 'invalid' };
      return { ok: false, reason: 'offline' };
    }
  },
  async login(id, password): Promise<LoginResult> {
    try {
      newSession((await net.login(id, password)).me);
      return 'ok';
    } catch (e) {
      return codeOf(e) === 'wrong-login' ? 'wrong' : trouble(e);
    }
  },
  canPasskey() {
    return net.passkeyAvailable();
  },
  hasPasskey() {
    return !!cache.passkey;
  },
  async addPasskey() {
    try {
      const me = await net.registerPasskey();
      cache.me = me;
      cache.passkey = me.loginId;
      changed();
      return true;
    } catch {
      return false;
    }
  },
  async loginPasskey() {
    try {
      newSession((await net.loginWithPasskey(cache.passkey ?? undefined)).me);
      return true;
    } catch {
      return false;
    }
  },
  async resetPassword(id, recovery, password): Promise<LoginResult> {
    try {
      newSession((await net.recover(id, recovery, password)).me);
      return 'ok';
    } catch (e) {
      const c = codeOf(e);
      return c === 'wrong-code' || c.startsWith('bad-') || c === 'password-same-as-id' ? 'wrong' : trouble(e);
    }
  },
  async logout() {
    try {
      await net.logout();
    } catch {
      // 서버에 닿지 않아도 토큰은 이미 지웠다 (src/net logout)
    }
    chats = new Map();
    cache = { ...empty(), passkey: cache.passkey };
    changed();
    for (const f of sessionSubs) f();
  },

  friends(): Friend[] {
    if (!cache.me?.member) return [];
    const skew = net.clockSkew() ?? 0;
    return cache.friends.map((f, i) => ({
      ...profileOf(f),
      added: i + 1,
      // 예전 서버의 사본(칸이 없음)이면 공개로 친다
      pub: f.pub !== false,
      online: !!f.online,
      seen: f.seenAt != null ? f.seenAt + skew : null,
      unread: f.unread ?? 0,
      last: f.lastUnread ? { id: String(f.lastUnread.id), text: f.lastUnread.text, at: f.lastUnread.at + skew } : null,
    }));
  },
  async lookup(code) {
    if (code === cache.me?.code) return null;
    try {
      const p = await net.lookupFriend(code);
      return p ? profileOf(p) : null;
    } catch {
      return null;
    }
  },
  async addFriend(code) {
    try {
      const f = await net.addFriend(code);
      cache.friends = [...cache.friends.filter((x) => x.id !== f.id), f];
      changed();
    } catch (e) {
      // 이미 친구면 목록을 새로 받아 그 사람을 돌려준다
      if (codeOf(e) !== 'already-friends') return null;
      await refresh();
    }
    return serverSocial.friends().find((f) => f.code === code) ?? null;
  },
  async friendSnapshots(_now) {
    // 친구 목록은 따로 자주 받아 두니(pullFriends) 가까이 둔 사본으로
    const out: Record<string, FriendSnapshot | null> = {};
    // 서버가 받은 때(서버 시각)를 이 기기 시계로
    const skew = net.clockSkew() ?? 0;
    for (const f of cache.friends) {
      const s = f.pub === false ? null : f.snapshot;
      out[f.code] = s
        ? { at: s.savedAt + skew, stocks: s.held, invest: s.totalRate, holdings: s.holdings.map((h) => ({ stock: h.stock, rate: h.rate, ...(h.avg != null ? { avg: h.avg } : {}) })) }
        : null;
    }
    return out;
  },
  watchFriends(on) {
    friendsWatched = on;
    if (on) {
      fastAt = Date.now();
      void pullFriends();
    }
  },
  async unfriend(code) {
    try {
      await net.unfriend(code);
    } catch {
      return false;
    }
    cache.friends = cache.friends.filter((f) => f.code !== code);
    chats.delete(code);
    changed();
    return true;
  },
  async block(code) {
    const who = cache.friends.find((f) => f.code === code);
    try {
      await net.block(code);
    } catch {
      return false;
    }
    cache.friends = cache.friends.filter((f) => f.code !== code);
    if (who && !cache.blocked.some((b) => b.code === code)) cache.blocked = [...cache.blocked, { id: who.id, nickname: who.nickname, code: who.code, color: who.color }];
    chats.delete(code);
    changed();
    void serverSocial.loadBlocked();
    return true;
  },
  async unblock(code) {
    try {
      await net.unblock(code);
    } catch {
      return false;
    }
    cache.blocked = cache.blocked.filter((b) => b.code !== code);
    changed();
    return true;
  },
  blocked() {
    return cache.me?.member ? cache.blocked.map(profileOf) : [];
  },
  async loadBlocked() {
    if (!cache.me?.member) return;
    try {
      cache.blocked = await net.blocks();
      changed();
    } catch {
      // 끊겼으면 가까이 둔 사본으로
    }
  },
  isPublic() {
    return cache.me?.pub !== false;
  },
  async setPublic(on) {
    if (!cache.me?.member) return false;
    const was = cache.me.pub;
    cache.me = { ...cache.me, pub: on };
    changed();
    try {
      cache.me = await net.setPublic(on);
      changed();
      return true;
    } catch {
      cache.me = { ...cache.me, pub: was };
      changed();
      return false;
    }
  },

  messages(code) {
    return chats.get(code) ?? null;
  },
  openChat(code) {
    chatOpen = code;
    if (code) void pullChat(code, true);
  },
  async sendMessage(code, raw): Promise<SendResult> {
    const text = net.cleanMessage(raw);
    if (!text) return 'invalid';
    // 말풍선을 먼저 띄우고, 서버가 받으면 진짜 번호로 바꾼다
    const tmp: ChatMessage = { id: `p${++pendingNo}`, mine: true, text, at: Date.now(), read: false, pending: true };
    chats.set(code, [...(chats.get(code) ?? []), tmp]);
    changed();
    const drop = () => chats.set(code, (chats.get(code) ?? []).filter((m) => m !== tmp));
    try {
      const m = chatOf(await net.sendMessage(code, text));
      const list = (chats.get(code) ?? []).filter((x) => x !== tmp && x.id !== m.id);
      // 보내는 사이 받은 새 메시지보다 뒤에 둔다
      chats.set(code, [...list.filter((x) => !x.pending), m, ...list.filter((x) => x.pending)]);
      changed();
      return 'ok';
    } catch (e) {
      drop();
      changed();
      const c = codeOf(e);
      if (c === 'too-many') return 'too-many';
      if (c === 'bad-message') return 'invalid';
      if (c === 'not-friends' || c === 'not-found') {
        void pullFriends();
        return 'gone';
      }
      return 'offline';
    }
  },
  async postSnapshot(s, t) {
    if (!cache.me?.member) return;
    const snap = snapshotFor(s, t);
    const p = cache.posted;
    if (p && p.snap.date === snap.date && net.sameSnapshot(p.snap, snap) && Date.now() - p.at < REPOST_MS) return;
    cache.posted = { snap, at: Date.now() };
    try {
      await net.postSnapshot(snap);
    } catch (e) {
      // 'too-fast'(게임 날짜가 현실보다 너무 빠름: 시계 조작)·'not-trading-day'는 다음 올리기 때(10분 뒤) 다시. 끊겼으면 다음 번에 바로
      if (codeOf(e) === 'network' || codeOf(e) === 'server') cache.posted = p;
      else console.warn('친구에게 보이는 내 모습을 올리지 못했다:', codeOf(e));
    }
  },
  inviteUrl(code) {
    return net.inviteLink(code);
  },

  ticketsLeft(_date) {
    if (!cache.me?.member) return 0;
    return cache.left?.date === kstToday() ? cache.left.n : LOTTERY.daily;
  },
  async takeTicket(_date) {
    if (!cache.me?.member) return null;
    try {
      const r = await net.shareInvite();
      cache.left = { date: kstToday(), n: r.left };
      if (r.ticket) cache.unclaimed = [...cache.unclaimed, r.ticket];
      changed();
      return r.ticket ? ticketOf(r.ticket) : null;
    } catch {
      return null;
    }
  },
  unclaimedTicket() {
    const t = cache.me?.member ? cache.unclaimed.find((x) => !cache.claimed.tickets.includes(x.id)) : undefined;
    return t ? ticketOf(t) : null;
  },
  async claimTicket(id) {
    const n = Number(id);
    cache.unclaimed = cache.unclaimed.filter((t) => t.id !== n);
    if (!cache.claimed.tickets.includes(n)) cache.claimed.tickets.push(n);
    changed();
    await sendClaimTicket(n);
  },

  async acceptInvite(code, name) {
    try {
      const r = await net.joinByInvite(code, name.trim());
      if (!cache.me) cache.me = await net.me().catch(() => null);
      cache.rewards = [...cache.rewards.filter((x) => x.id !== r.reward.id), r.reward];
      changed();
    } catch (e) {
      // 없는 코드·이미 받음·오래됨·나 자신: 선물 없이 그냥 시작
      console.warn('초대 링크로 시작하지 못했다:', codeOf(e));
    }
  },
  joins(): JoinReward[] {
    return cache.rewards
      .filter((r) => !cache.claimed.rewards.includes(r.id))
      .map((r) => ({ id: String(r.id), side: r.role, friend: profileOf(r.other), stock: r.stock }));
  },
  async claimJoin(id) {
    const n = Number(id);
    cache.rewards = cache.rewards.filter((r) => r.id !== n);
    if (!cache.claimed.rewards.includes(n)) cache.claimed.rewards.push(n);
    changed();
    await sendClaimReward(n);
  },

  subscribe(f) {
    subs.add(f);
    startPolling();
    return () => subs.delete(f);
  },
  version() {
    return ver;
  },
};
