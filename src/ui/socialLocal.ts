// social.ts의 가짜 구현: 서버 없이 이 브라우저 안에서 돈다 (V3-3 화면을 먼저 붙이려고).
// - 계정·친구·복권·보상은 localStorage(stuck-again-today:social)에. 화면 확인 주소(#1410-…)면 저장하지 않고 꼬리표대로 꾸민 자료.
// - 친구는 미리 정해 둔 가짜 사람들(FAKE). 코드를 넣으면 친구가 된다. 그들의 보유 종목·수익률은 같은 세상의 주가로 시드로 만든다
//   (마지막으로 게임을 한 때는 대개 몇 분~몇십 분 전, 가끔 어제 저녁).
// - 비밀번호는 흉내만(이 브라우저에 섞은 값으로), 지문 로그인은 등록했다는 표시만 남긴다. 진짜 일은 서버(src/net/)가 한다.
// 서버가 생기면 이 파일은 쓰지 않는다.

import { STOCKS } from '../data/stocks.ts';
import { LOTTERY, drawPrize } from '../data/lottery.ts';
import { MONEY } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { hashKey, Rng } from '../engine/rng.ts';
import { normalizeNickname, normalizeLoginId, checkLoginId, checkNickname, checkPassword } from '../net/validate.ts';
import { devFlags, devMode, world } from './game.ts';
import { AVATAR_COLORS } from './friends.ts';
import type { FriendSnapshot, JoinReward, Profile, SignupResult, SocialApi, Ticket } from './social.ts';

const KEY = 'stuck-again-today:social';
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS = AVATAR_COLORS;

/** 가짜 친구들 (코드를 넣으면 찾아진다). 이름은 숨은 이름(people.ts) 중에서 */
export const FAKE: Profile[] = [
  { name: '은빈', code: 'E8BN4K', color: '#f6aaa2' },
  { name: '건우', code: 'G4WQ7N', color: '#a8dcae' },
  { name: '정환', code: 'J5HW2P', color: '#9ccbec' },
  { name: '윤재', code: 'Y7JE3D', color: '#fcd58e' },
  { name: '용관', code: 'Y6GW3K', color: '#e8b4dc' },
  { name: '정호', code: 'J9HX4T', color: '#b8e0d8' },
  { name: '종민', code: 'J3MN8R', color: '#f0c4a0' },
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
}

const empty = (): Store => ({ users: {}, me: null, passkey: [], friends: {}, tickets: {}, joins: [] });

/** 섞은 값 (흉내. 진짜 비밀번호 보관은 서버 몫) */
const mix = (s: string) => hashKey('pw', s).toString(36);

function randomCode(n: number): string {
  const r = new Uint32Array(n);
  crypto.getRandomValues(r);
  return [...r].map((x) => CHARS[x % CHARS.length]).join('');
}

/** 가짜 친구들의 아이디 (가입 창의 "이미 있는 아이디") */
const FAKE_IDS = ['eunbin', 'gunwoo', 'junghwan', 'yoonjae', 'yonggwan', 'jungho', 'jongmin'];

/** 화면 확인용 자료: 나는 아이디 donghyun·닉네임 "동현"(코드 7Q2K9M, 비밀번호 mulyeotda1), 친구 넷. 꼬리표로 바꾼다 */
function devStore(): Store {
  const s = empty();
  const has = (f: string) => devFlags.includes(f);
  s.users['donghyun'] = { nick: '동현', pw: mix('mulyeotda1'), recovery: 'K7QM2X9PW4TB', code: '7Q2K9M', color: '#2a2550' };
  s.passkey = ['donghyun'];
  if (!has('signup') && !has('login') && !has('reset') && !has('nobody')) s.me = 'donghyun';
  const list = has('fresh') ? [] : FAKE.slice(0, 4).map((p, i) => ({ code: p.code, added: i + 1 }));
  if (has('added')) list.push({ code: FAKE[4]!.code, added: 5 });
  s.friends['donghyun'] = list;
  if (has('sent')) s.tickets['donghyun'] = { date: '*', used: LOTTERY.daily };
  if (has('join')) {
    const invitee = has('new');
    s.joins = [{ id: 'dev-join', side: invitee ? 'invitee' : 'inviter', friend: FAKE[0]!, stock: 'dundeun-bank' }];
  }
  return s;
}

function load(): Store {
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

// ───────── 가짜 친구의 모습 (같은 세상, 시드) ─────────

/** 그 친구가 마지막으로 게임을 한 때: 대개 몇 분~몇십 분 전, 가끔 오늘 아침, 가끔 어제 저녁 (내 게임 시각 now 기준) */
function lastPlayed(code: string, now: GameTime): { t: GameTime; ago: number } {
  const r = Rng.of('friend-seen', code, now.day);
  const open = 7 * 60;
  const k = r.next();
  if (k < 0.15 || now.minute <= open + 5) {
    const m = r.int(19 * 60, 23 * 60 + 50);
    return { t: { day: Math.max(0, now.day - 1), minute: m }, ago: now.minute + 24 * 60 - m };
  }
  const m = k < 0.5 ? r.int(open, now.minute) : Math.max(open, now.minute - r.int(1, 40));
  return { t: { day: now.day, minute: m }, ago: now.minute - m };
}

function fakeSnapshot(code: string, now: GameTime): FriendSnapshot {
  const { t, ago } = lastPlayed(code, now);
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
    return { stock: id, rate: price / avg - 1, value: price * qty };
  });
  holdings.sort((x, y) => y.value - x.value);
  const realized = (Rng.of('friend-base', code).next() - 0.4) * 0.6 * MONEY.startCash;
  return {
    at: Date.now() - ago * 60_000,
    stocks,
    invest: (stocks - cost + realized) / MONEY.startCash,
    holdings: holdings.map(({ stock, rate }) => ({ stock, rate })),
  };
}

/** 친구 칸의 새 점: 마지막으로 만든 모습들의 가장 늦은 기준 시각 */
let updatedAt = 0;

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

  friends() {
    if (!store.me) return [];
    return (store.friends[store.me] ?? [])
      .map((f) => ({ ...profileOf(f.code)!, added: f.added }))
      .filter((f) => f.name)
      .sort((a, b) => a.added - b.added);
  },
  lookup(code) {
    const me = localSocial.me();
    return later(code === me?.code ? null : profileOf(code));
  },
  addFriend(code) {
    const me = store.me;
    const p = profileOf(code);
    if (!me || !p || p.code === store.users[me]?.code) return later(null);
    const list = (store.friends[me] ??= []);
    let f = list.find((x) => x.code === code);
    if (!f) {
      f = { code, added: Math.max(0, ...list.map((x) => x.added)) + 1 };
      list.push(f);
      changed();
    }
    return later({ ...p, added: f.added });
  },
  friendSnapshots(now) {
    const out: Record<string, FriendSnapshot | null> = {};
    for (const f of localSocial.friends()) out[f.code] = FAKE.some((p) => p.code === f.code) ? fakeSnapshot(f.code, now) : null;
    const at = Math.max(0, ...Object.values(out).map((x) => x?.at ?? 0));
    if (Math.abs(at - updatedAt) > 60_000) {
      updatedAt = at;
      ver++;
      for (const f of subs) f();
    }
    return later(out);
  },
  friendsUpdatedAt() {
    return updatedAt;
  },
  postSnapshot(_s: FriendSnapshot, _t: GameTime) {
    return later(undefined);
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
    // 가짜: 코드의 사람이 있으면 둘 다 1주 (친구 맺기는 가입 뒤 친구 추가 창에서)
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

