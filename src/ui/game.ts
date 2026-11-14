// 화면과 엔진 사이: 세계, 내 계좌, 게임 시계, 브라우저 저장.
//
// 게임 시계는 저장하지 않고 계산한다: 마지막으로 맞춘 (게임 시각, 현실 시각) + 그사이 흐른 현실 시간 × 배속.
// 그래서 창을 닫아도 시간이 흐르고, 다시 열면 그사이 일(생활비, 월급, 결산)이 sync로 한꺼번에 처리된다.

import { TIME } from '../data/time.ts';
import { advance, realMsToGameMinutes, sleep, type GameTime } from '../engine/clock.ts';
import { createEventSource } from '../engine/events.ts';
import { buy, loadAccount, newAccount, portfolio, sync, type Account, type GameWorld } from '../engine/player.ts';
import { World } from '../engine/world.ts';

const KEY = 'stuck-again-today';

export type Speed = 1 | 2;

interface Clock {
  game: GameTime;
  /** game 시각이었던 현실 시각 (ms) */
  real: number;
  speed: Speed;
}

interface Save {
  v: 1;
  name: string;
  clock: Clock;
  account: Account;
  /** 열어 본 소식 (뉴스 탭의 새 소식 점) */
  seen?: string[];
  /** 마지막으로 화면을 본 때와 그때 총자산 (돌아왔을 때 요약) */
  lastSeen?: { at: GameTime; total: number };
}

export interface Game {
  world: GameWorld;
  name: string;
  account: Account;
  clock: Clock;
  seen: string[];
  lastSeen?: { at: GameTime; total: number };
}

export const world: GameWorld = new World({ seed: TIME.worldSeed, events: createEventSource() });

/**
 * 화면 확인용: 주소 끝 #1410 이면 그 시각에 시계를 세우고, 아무것도 저장하지 않는다(시험용 계좌 "테스트").
 * 뒤에 -로 이어 붙이는 것: open(폰을 연 채), hold(10시에 종목 셋을 사 둔 계좌), s12(12번째 종목 화면), buy(그 종목 매수 주문),
 * news(뉴스 탭), rumor·official(그 딱지의 소식 모달), alert(알림 한 줄), still(연출 없이 다 뜬 모습), x60(60배로 흐름), d3(3거래일 뒤),
 * me(내 정보 탭), dream(꿈이었다 확인), back(첫날 10:30에 마지막으로 본 계좌: 돌아왔을 때 요약)
 * 예: #1410-open-hold-s12
 */
const devHash = location.hash.match(/^#(\d\d)(\d\d)((?:-[\w.~]+)*)$/);
const frozenAt = (() => {
  if (!devHash) return null;
  const hh = Number(devHash[1]);
  return (hh < 7 ? hh + 24 : hh) * 60 + Number(devHash[2]);
})();
export const devFlags: string[] = devHash?.[3]?.split('-').filter(Boolean) ?? [];
/** 화면 확인용: -x60 처럼 붙이면 세운 시각에서 60배로 흐른다 */
const devSpeed = Number(devFlags.find((f) => /^x\d+$/.test(f))?.slice(1) ?? 0);
const devStart = Date.now();
export const devMode = frozenAt != null || /^#(start|sleep)/.test(location.hash);

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function load(): Game | null {
  if (devMode) return location.hash === '#start' ? null : devGame();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Save;
      if (s.v === 1) return { world, name: s.name, clock: s.clock, account: loadAccount(JSON.stringify(s.account)), seen: s.seen ?? [], lastSeen: s.lastSeen };
    }
  } catch {
    // 저장이 막혔거나 깨졌으면 새로 시작
  }
  return null;
}

/** 그 시각에 많이 움직인 종목 셋을 100만 원씩 산다 (화면 확인용) */
function buyMovers(g: Game, t: GameTime): void {
  const day = world.day(t.day);
  const idx = t.minute - TIME.preOpen - 1;
  const picks = Object.entries(day.stocks)
    .sort(([, x], [, y]) => Math.abs(y.prices[idx]! / y.base - 1) - Math.abs(x.prices[idx]! / x.base - 1))
    .slice(0, 3);
  for (const [id] of picks) buy(g.account, world, t, id, Math.floor(1_000_000 / world.price(id, t)));
}

/** 화면 확인용 계좌. hold면 첫날 10시에 오늘 많이 움직인 종목 셋을 100만 원씩 사 둔다 */
function devGame(): Game {
  const g = start('테스트');
  // -d3: 처음 시작한 날보다 3거래일 뒤 (그사이 생활비·카드·결산은 정산된다)
  const later = Number(devFlags.find((f) => /^d\d+$/.test(f))?.slice(1) ?? 0);
  g.clock.game = { ...g.clock.game, day: g.clock.game.day + later };
  // -back: 첫날 10시에 종목 셋을 사 두고 10:30에 마지막으로 본 계좌 (돌아왔을 때 요약)
  if (devFlags.includes('back')) {
    const t = { day: g.account.startDay, minute: 10 * 60 };
    buyMovers(g, t);
    const at = { day: t.day, minute: 10 * 60 + 30 };
    g.lastSeen = { at, total: portfolio(g.account, world, at).total };
  }
  if (devFlags.includes('hold') && (frozenAt ?? 0) >= 10 * 60) {
    buyMovers(g, { day: g.clock.game.day, minute: 10 * 60 });
  }
  return g;
}

export function start(name: string): Game {
  const account = newAccount(world, today());
  const g: Game = { world, name, account, clock: { game: { day: account.startDay, minute: TIME.wakeMinute }, real: Date.now(), speed: 1 }, seen: [] };
  save(g);
  return g;
}

export function save(g: Game): void {
  if (devMode) return;
  const s: Save = { v: 1, name: g.name, clock: g.clock, account: g.account, seen: g.seen, lastSeen: g.lastSeen };
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 저장 공간이 없으면 이번 판은 저장하지 않는다
  }
}

/** 지금 화면을 보고 있다 (돌아왔을 때 요약의 기준). save는 부르는 쪽이 가끔 */
export function touch(g: Game, t: GameTime): void {
  g.lastSeen = { at: t, total: portfolio(g.account, world, t).total };
}

/** 소식을 열어 봤다 (최근 300개만 기억) */
export function markSeen(g: Game, id: string): void {
  if (g.seen.includes(id)) return;
  g.seen = [...g.seen, id].slice(-300);
  save(g);
}

/** 지금 게임 시각 */
export function now(g: Game, realMs = Date.now()): GameTime {
  if (frozenAt != null) {
    const at = { day: g.clock.game.day, minute: frozenAt };
    return devSpeed ? advance(at, realMsToGameMinutes(Math.max(0, realMs - devStart), devSpeed)) : at;
  }
  return advance(g.clock.game, realMsToGameMinutes(Math.max(0, realMs - g.clock.real), g.clock.speed));
}

/** 지금까지 지나간 일을 정산한다. 바뀐 것이 있으면 저장 */
export function tick(g: Game): GameTime {
  const t = now(g);
  const before = g.account.ledger.length + g.account.days.length + g.account.cards.length;
  sync(g.account, world, t);
  if (g.account.ledger.length + g.account.days.length + g.account.cards.length !== before) save(g);
  return t;
}

export function setSpeed(g: Game, speed: Speed): void {
  const t = now(g);
  g.clock = { game: t, real: Date.now(), speed };
  save(g);
}

/** 잠자기: 다음 거래일 07:00으로 */
export function goToSleep(g: Game): GameTime {
  const t = tick(g);
  const next = sleep(t);
  g.clock = { ...g.clock, game: next, real: Date.now() };
  sync(g.account, world, next);
  save(g);
  return t;
}
