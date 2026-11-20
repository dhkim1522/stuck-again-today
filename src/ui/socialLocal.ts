// social.ts의 가짜 구현: 서버 없이 이 브라우저 안에서 돈다 (V3-3 화면을 먼저 붙이려고. 플레이 아티팩트와 화면 확인 주소는 늘 이것).
// - 계정·친구·복권·보상·메시지·차단은 localStorage(stuck-again-today:social)에. 화면 확인 주소(#1410-…)면 저장하지 않고 꼬리표대로 꾸민 자료.
// - 친구는 미리 정해 둔 가짜 사람들(FAKE). 코드를 넣으면 친구가 된다. 그들의 보유 종목·평균 매수가·수익률은 같은 세상의 주가로 시드로 만든다
//   (마지막으로 게임을 한 때는 대개 몇 분~몇 시간 전, 가끔 접속 중). 가짜 친구는 답장하지 않는다.
// - 비밀번호는 흉내만(이 브라우저에 섞은 값으로), 지문 로그인은 등록했다는 표시만 남긴다. 진짜 일은 서버(src/net/)가 한다.

import { chapterEdition } from '../edition.ts';
import { STOCKS } from '../data/stocks.ts';
import { LOTTERY, drawPrize } from '../data/lottery.ts';
import { MONEY } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { hashKey, Rng } from '../engine/rng.ts';
import { normalizeNickname, normalizeLoginId, checkLoginId, checkNickname, checkPassword, cleanMessage } from '../net/validate.ts';
import { devFlags, devMode, world } from './game.ts';
import { AVATAR_COLORS } from './friends.ts';
import type { ChatMessage, Friend, FriendSnapshot, JoinReward, Profile, SendResult, SignupResult, SocialApi, Ticket } from './social.ts';

const KEY = 'stuck-again-today:social';
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS = AVATAR_COLORS;

/** 가짜 친구들 (코드를 넣으면 찾아진다). 이름은 숨은 이름(people.ts) 중에서 */
export const FAKE: Profile[] = [
  { name: '은빈', code: 'E8BN4K', color: '#f6aaa2' },
  { name: '건우', code: 'G4WQ7N', color: '#a8dcae' },
  { name: '정환', code: 'J5HW2P', color: '#fcd58e' },
  { name: '윤재', code: 'Y7JE3D', color: '#9ccbec' },
  { name: '용관', code: 'Y6GW3K', color: '#f0c4a0' },
  { name: '정호', code: 'J9HX4T', color: '#e8b4dc' },
  { name: '종민', code: 'J3MN8R', color: '#cdbcf0' },
  { name: '진혁', code: 'J8HK5W', color: '#b8e0d8' },
];

interface User {
  /** 닉네임 (친구에게 보이는 이름) */
  nick: string;
  pw: string;
  recovery: string;
  code: string;
  color: string;
}

interface Store {
  /** 아이디(소문자) → 계정 */
  users: Record<string, User>;
  /** 로그인한 아이디 */
  me: string | null;
  /** 이 기기에 지문 로그인을 등록한 아이디 */
  passkey: string[];
  /** 아이디 → 친구 (코드, 추가한 차례) */
  friends: Record<string, { code: string; added: number }[]>;
  /** 아이디 → 그날 받은 복권 수 */
  tickets: Record<string, { date: string; used: number }>;
  joins: JoinReward[];
  /** 아이디 → 차단한 사람 코드 (차단한 순서) */
  blocked: Record<string, string[]>;
  /** 친구에게 내 기록 보이기를 끈 아이디 */
  hidden: string[];
  /** 아이디 → 친구 코드 → 메시지 (오래된 것부터) */
  msgs: Record<string, Record<string, ChatMessage[]>>;
}

const empty = (): Store => ({ users: {}, me: null, passkey: [], friends: {}, tickets: {}, joins: [], blocked: {}, hidden: [], msgs: {} });

/** 섞은 값 (흉내. 진짜 비밀번호 보관은 서버 몫) */
const mix = (s: string) => hashKey('pw', s).toString(36);

function randomCode(n: number): string {
  const r = new Uint32Array(n);
  crypto.getRandomValues(r);
  return [...r].map((x) => CHARS[x % CHARS.length]).join('');
}

/** 가짜 친구들의 아이디 (가입 창의 "이미 있는 아이디") */
const FAKE_IDS = ['eunbin', 'gunwoo', 'junghwan', 'yoonjae', 'yonggwan', 'jungho', 'jongmin', 'jinhyuk'];

const MIN = 60_000;
/** 오늘 h시 m분 (이 기기 시계, days일 전) */
const clockAt = (days: number, h: number, m: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

/**
 * 화면 확인용 친구 넷 (시안 friends.src.html과 같은 사람·값): 은빈 접속 중·안 읽은 메시지 둘, 건우 2시간 전,
 * 윤재 어제 22:40·보유 종목 없음, 정환 비공개·안 읽은 메시지 하나. 꼬리표 -added면 다섯째로 용관("새")
 */
const DEV_FRIENDS: Record<string, { pub: boolean; seen: () => number | null; stocks: number; invest: number; holds: [string, number, number][] }> = {
  E8BN4K: { pub: true, seen: () => Date.now(), stocks: 3_336_425, invest: 0.222, holds: [['은빈제과', 12_400, 0.126], ['버추얼스타', 48_900, -0.102], ['한빛반도체', 62_000, 0.004]] },
  G4WQ7N: { pub: true, seen: () => Date.now() - 2 * 60 * MIN - 5 * MIN, stocks: 1_204_800, invest: -0.031, holds: [['건우치킨', 8_750, -0.064], ['새싹바이오', 31_500, 0.022]] },
  Y7JE3D: { pub: true, seen: () => clockAt(1, 22, 40), stocks: 0, invest: 0.041, holds: [] },
  J5HW2P: { pub: false, seen: () => null, stocks: 0, invest: 0, holds: [] },
  Y6GW3K: { pub: true, seen: () => Date.now() - 1 * MIN, stocks: 2_410_000, invest: 0.008, holds: [['큰마트', 41_200, 0.008]] },
};

/** 화면 확인용 메시지 (시안의 은빈·윤재·정환) */
function devMessages(): Record<string, ChatMessage[]> {
  let n = 0;
  const m = (mine: boolean, text: string, at: number, read = true): ChatMessage => ({ id: `d${++n}`, mine, text, at, read });
  return {
    E8BN4K: [
      m(false, '별빛엔터 왜 너만 올라', clockAt(1, 14, 2)),
      m(true, '운이야 운', clockAt(1, 14, 5)),
      m(false, '그 운 나도 좀', clockAt(1, 14, 5)),
      m(false, '나 버추얼스타 또 물렸어', clockAt(0, 12, 31), false),
      m(false, '점심 사 줘', clockAt(0, 12, 31), false),
    ],
    Y7JE3D: [m(true, '다 팔았다며', clockAt(4, 21, 10)), m(false, '현금도 종목이다', clockAt(4, 21, 14))],
    J5HW2P: [m(false, '내일 상한가 간다 이거', clockAt(0, 19, 2), false)],
  };
}

/** 화면 확인용 자료: 나는 아이디 donghyun·닉네임 "동현"(코드 7Q2K9M, 비밀번호 mulyeotda1), 친구 넷, 차단한 사람 진혁. 꼬리표로 바꾼다 */
function devStore(): Store {
  const s = empty();
  const has = (f: string) => devFlags.includes(f);
  s.users['donghyun'] = { nick: '동현', pw: mix('mulyeotda1'), recovery: 'K7QM2X9PW4TB', code: '7Q2K9M', color: '#e8b4dc' };
  s.passkey = ['donghyun'];
  if (!has('signup') && !has('login') && !has('reset') && !has('nobody')) s.me = 'donghyun';
  const four = ['E8BN4K', 'G4WQ7N', 'Y7JE3D', 'J5HW2P'];
  const list = has('fresh') ? [] : four.map((code, i) => ({ code, added: i + 1 }));
  if (has('added')) list.push({ code: 'Y6GW3K', added: 5 });
  s.friends['donghyun'] = list;
  s.blocked['donghyun'] = has('fresh') ? [] : ['J8HK5W'];
  if (has('off')) s.hidden = ['donghyun'];
  s.msgs['donghyun'] = has('fresh') ? {} : devMessages();
  if (has('sent')) s.tickets['donghyun'] = { date: '*', used: LOTTERY.daily };
  if (has('join')) {
    const invitee = has('new');
    s.joins = [{ id: 'dev-join', side: invitee ? 'invitee' : 'inviter', friend: FAKE[0]!, stock: 'dundeun-bank' }];
  }
  return s;
}

function load(): Store {
  if (chapterEdition) return empty();
  if (devMode) return devStore();
  try {
    return { ...empty(), ...(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null) };
  } catch {
    return empty();
  }
}

let store = load();
let ver = 0;
const subs = new Set<() => void>();
/** 열린 대화 (그 친구가 보낸 것은 바로 읽은 것으로) */
let chatOpen: string | null = null;

function changed(): void {
  ver++;
  if (!devMode) {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      // 저장 공간이 없으면 이번 판만
    }
  }
  for (const f of subs) f();
}

/** 서버에 다녀오는 척 (화면이 기다리는 모양을 미리 맞춰 둔다) */
const later = <T>(v: T) => Promise.resolve(v);

function profileOf(code: string): Profile | null {
  const f = FAKE.find((p) => p.code === code);
  if (f) return f;
  const u = Object.values(store.users).find((x) => x.code === code);
  return u ? { name: u.nick, code: u.code, color: u.color } : null;
}

/** 상장된 처음 종목들 중 하나 (가짜 서버가 고르는 랜덤 주식) */
function pickStock(seed: string): string {
  const pool = STOCKS.filter((s) => !s.since);
  return Rng.of('gift', seed, Date.now()).pick(pool).id;
}

/** 나와 그 사람 사이에 차단이 있나 (가짜 친구는 차단하지 않으니 내 쪽만) */
const blockedWith = (code: string) => !!store.me && (store.blocked[store.me] ?? []).includes(code);

/** 내 대화들 */
const myChats = (): Record<string, ChatMessage[]> => (store.me ? (store.msgs[store.me] ??= {}) : {});

// ───────── 가짜 친구의 모습 (같은 세상, 시드) ─────────

/** 가짜 친구가 마지막으로 게임을 한 때 (현실 시각, 한 시간마다 바뀐다): 셋에 하나는 접속 중, 아니면 5분~5시간 전 */
function fakeSeen(code: string): number {
  if (devMode && DEV_FRIENDS[code]) return DEV_FRIENDS[code].seen() ?? 0;
  const hour = Math.floor(Date.now() / 3_600_000);
  const r = Rng.of('friend-seen', code, hour);
  return r.next() < 0.34 ? Date.now() - r.int(0, 2) * MIN : Date.now() - r.int(5, 300) * MIN;
}

/** 가짜 친구는 기록을 보이게 해 둔다 (화면 확인용 정환만 비공개) */
const fakePub = (code: string) => (devMode && DEV_FRIENDS[code] ? DEV_FRIENDS[code].pub : true);

function fakeSnapshot(code: string, now: GameTime): FriendSnapshot {
  const seen = fakeSeen(code);
  const dev = devMode ? DEV_FRIENDS[code] : undefined;
  if (dev) {
    const byName = (n: string) => STOCKS.find((s) => s.name === n)?.id;
    return {
      at: seen,
      stocks: dev.stocks,
      invest: dev.invest,
      holdings: dev.holds.flatMap(([n, avg, rate]) => (byName(n) ? [{ stock: byName(n)!, rate, avg }] : [])),
    };
  }
  const t = now;
  const r = Rng.of('friend-hold', code, Math.floor(t.day / 5));
  const listed = Object.keys(world.day(t.day).stocks);
  const n = r.int(0, 4);
  const picks: string[] = [];
  for (let i = 0; i < n * 3 && picks.length < n; i++) {
    const id = r.pick(listed);
    if (!picks.includes(id)) picks.push(id);
  }
  let stocks = 0;
  let cost = 0;
  const holdings = picks.map((id) => {
    const price = world.price(id, t);
    const from = Math.max(0, t.day - r.int(1, 8));
    const avg = world.price(id, { day: from, minute: 9 * 60 + r.int(1, 380) }) * (1 + r.normal() * 0.01);
    const qty = Math.max(1, Math.round(r.range(300_000, 2_500_000) / price));
    stocks += price * qty;
    cost += avg * qty;
    return { stock: id, rate: price / avg - 1, avg: Math.round(avg), value: price * qty };
  });
  holdings.sort((x, y) => y.value - x.value);
  const realized = (Rng.of('friend-base', code).next() - 0.4) * 0.6 * MONEY.startCash;
  return {
    at: seen,
    stocks,
    invest: (stocks - cost + realized) / MONEY.startCash,
    holdings: holdings.map(({ stock, rate, avg }) => ({ stock, rate, avg })),
  };
}

/** 접속 중으로 보는 때 (서버와 같이 3분) */
const ONLINE_MS = 3 * MIN;

// ───────── 구현 ─────────

export const localSocial: SocialApi = {
  server: false,
  me() {
    const u = store.me ? store.users[store.me] : undefined;
    return u ? { name: u.nick, code: u.code, color: u.color } : null;
  },
  idAvailable(id) {
    const k = normalizeLoginId(id);
    return later(!store.users[k] && !FAKE_IDS.includes(k));
  },
  signup(id, nickname, password): Promise<SignupResult> {
    const k = normalizeLoginId(id);
    // 서버도 같은 규칙으로 다시 검사한다
    if (checkLoginId(k) || checkNickname(nickname) || checkPassword(password, k)) return later({ ok: false, reason: 'invalid' });
    if (store.users[k] || FAKE_IDS.includes(k)) return later({ ok: false, reason: 'taken' });
    const recovery = randomCode(12);
    let code = randomCode(6);
    while (profileOf(code)) code = randomCode(6);
    store.users[k] = { nick: normalizeNickname(nickname), pw: mix(password), recovery, code, color: COLORS[hashKey(k) % COLORS.length]! };
    store.me = k;
    changed();
    return later({ ok: true, recovery });
  },
  login(id, password) {
    const k = normalizeLoginId(id);
    const u = store.users[k];
    if (!u || u.pw !== mix(password)) return later('wrong' as const);
    store.me = k;
    changed();
    return later('ok' as const);
  },
  async canPasskey() {
    if (devMode) return true;
    const P = (globalThis as { PublicKeyCredential?: { isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean> } }).PublicKeyCredential;
    try {
      return !!(await P?.isUserVerifyingPlatformAuthenticatorAvailable?.());
    } catch {
      return false;
    }
  },
  hasPasskey() {
    return store.passkey.length > 0;
  },
  addPasskey() {
    if (store.me && !store.passkey.includes(store.me)) store.passkey.push(store.me);
    changed();
    return later(true);
  },
  loginPasskey() {
    const name = store.passkey[store.passkey.length - 1];
    if (!name || !store.users[name]) return later(false);
    store.me = name;
    changed();
    return later(true);
  },
  resetPassword(id, recovery, password) {
    const u = store.users[normalizeLoginId(id)];
    if (!u || u.recovery !== recovery.replace(/\s/g, '').toUpperCase()) return later('wrong' as const);
    u.pw = mix(password);
    changed();
    return later('ok' as const);
  },
  logout() {
    store.me = null;
    changed();
    return later(undefined);
  },

  friends(): Friend[] {
    if (!store.me) return [];
    const chats = myChats();
    return (store.friends[store.me] ?? [])
      .map((f) => {
        const p = profileOf(f.code);
        if (!p) return null;
        const pub = fakePub(f.code);
        const seen = pub ? fakeSeen(f.code) : null;
        const unread = (chats[f.code] ?? []).filter((m) => !m.mine && !m.read);
        const last = unread[unread.length - 1];
        return { ...p, added: f.added, pub, online: seen != null && Date.now() - seen < ONLINE_MS, seen, unread: unread.length, last: last ? { id: last.id, text: last.text, at: last.at } : null };
      })
      .filter((f): f is Friend => !!f)
      .sort((a, b) => a.added - b.added);
  },
  lookup(code) {
    const me = localSocial.me();
    return later(code === me?.code || blockedWith(code) ? null : profileOf(code));
  },
  addFriend(code) {
    const me = store.me;
    const p = profileOf(code);
    if (!me || !p || p.code === store.users[me]?.code || blockedWith(code)) return later(null);
    const list = (store.friends[me] ??= []);
    if (!list.some((x) => x.code === code)) {
      list.push({ code, added: Math.max(0, ...list.map((x) => x.added)) + 1 });
      changed();
    }
    return later(localSocial.friends().find((f) => f.code === code) ?? null);
  },
  friendSnapshots(now) {
    const out: Record<string, FriendSnapshot | null> = {};
    for (const f of localSocial.friends()) out[f.code] = f.pub && FAKE.some((p) => p.code === f.code) ? fakeSnapshot(f.code, now) : null;
    return later(out);
  },
  watchFriends(_on) {
    // 가짜 자료는 받을 것이 없다
  },
  postSnapshot(_s: FriendSnapshot, _t: GameTime) {
    return later(undefined);
  },
  unfriend(code) {
    const me = store.me;
    if (!me) return later(false);
    store.friends[me] = (store.friends[me] ?? []).filter((f) => f.code !== code);
    delete myChats()[code];
    changed();
    return later(true);
  },
  block(code) {
    const me = store.me;
    if (!me) return later(false);
    store.friends[me] = (store.friends[me] ?? []).filter((f) => f.code !== code);
    delete myChats()[code];
    const b = (store.blocked[me] ??= []);
    if (!b.includes(code)) b.push(code);
    changed();
    return later(true);
  },
  unblock(code) {
    const me = store.me;
    if (!me) return later(false);
    store.blocked[me] = (store.blocked[me] ?? []).filter((c) => c !== code);
    changed();
    return later(true);
  },
  blocked() {
    if (!store.me) return [];
    return (store.blocked[store.me] ?? []).map(profileOf).filter((p): p is Profile => !!p);
  },
  loadBlocked() {
    return later(undefined);
  },
  isPublic() {
    return !store.me || !store.hidden.includes(store.me);
  },
  setPublic(on) {
    const me = store.me;
    if (!me) return later(false);
    store.hidden = store.hidden.filter((x) => x !== me);
    if (!on) store.hidden.push(me);
    changed();
    return later(true);
  },

  messages(code) {
    return store.me ? (myChats()[code] ?? []) : null;
  },
  openChat(code) {
    chatOpen = code;
    if (!code) return;
    const list = myChats()[code];
    if (list?.some((m) => !m.mine && !m.read)) {
      myChats()[code] = list.map((m) => (m.mine ? m : { ...m, read: true }));
      changed();
    }
  },
  sendMessage(code, raw): Promise<SendResult> {
    const text = cleanMessage(raw);
    if (!text) return later('invalid');
    if (!store.me || !(store.friends[store.me] ?? []).some((f) => f.code === code)) return later('gone');
    const chats = myChats();
    chats[code] = [...(chats[code] ?? []), { id: `l${Date.now()}-${(chats[code] ?? []).length}`, mine: true, text, at: Date.now(), read: false }];
    changed();
    return later('ok');
  },
  inviteUrl(code) {
    const base = typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`;
    return `${base}?invite=${code}`;
  },

  ticketsLeft(date) {
    const t = store.me ? store.tickets[store.me] : undefined;
    const used = t && (t.date === date || t.date === '*') ? t.used : 0;
    return Math.max(0, LOTTERY.daily - used);
  },
  takeTicket(date): Promise<Ticket | null> {
    const me = store.me;
    if (!me || localSocial.ticketsLeft(date) <= 0) return later(null);
    const t = store.tickets[me];
    const used = t && (t.date === date || t.date === '*') ? t.used : 0;
    store.tickets[me] = { date: t?.date === '*' ? '*' : date, used: used + 1 };
    // 화면 확인용 -lottery-50000 / -lottery-0: 그 금액으로
    const forced = devFlags.includes('lottery') ? devFlags.find((f) => /^\d+$/.test(f)) : undefined;
    const r = new Uint32Array(2);
    crypto.getRandomValues(r);
    const prize = forced != null ? Number(forced) : drawPrize(r[0]! / 4294967296);
    changed();
    const nth = used + 1;
    return later({ id: `${date}-${nth}`, prize, line: devMode ? 0 : r[1]! % 6, nth, serial: `${date.slice(5, 7)}${date.slice(8, 10)}-${String(hashKey(me, date) % 9000 + nth).padStart(4, '0')}` });
  },

  unclaimedTicket() {
    return null;
  },
  claimTicket(_id: string) {
    return later(undefined);
  },

  acceptInvite(code, _name) {
    // 가짜: 코드의 사람이 있으면 둘 다 1주 (친구 맺기는 가입 뒤 친구 추가 탭에서)
    const p = profileOf(code);
    if (p) {
      store.joins.push({ id: `invite-${code}-${Date.now()}`, side: 'invitee', friend: p, stock: pickStock(code) });
      changed();
    }
    return later(undefined);
  },
  joins() {
    return store.joins;
  },
  claimJoin(id) {
    store.joins = store.joins.filter((j) => j.id !== id);
    changed();
    return later(undefined);
  },

  subscribe(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
  version() {
    return ver;
  },
};

/**
 * 화면 확인용 -msg: 몇 초 뒤 은빈에게서 새 메시지 하나 (위쪽 알림 한 줄과 친구 아이콘 빨간 점을 보려고).
 * 그 대화가 열려 있으면 바로 읽은 것으로
 */
export function devIncoming(text: string, code = 'E8BN4K'): void {
  if (!store.me) return;
  const chats = myChats();
  chats[code] = [...(chats[code] ?? []), { id: `in${Date.now()}`, mine: false, text, at: Date.now(), read: chatOpen === code }];
  changed();
}
