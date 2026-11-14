// 화면과 엔진 사이: 세계, 내 계좌, 게임 시계, 브라우저 저장.
//
// 게임 시계는 저장하지 않고 계산한다: 마지막으로 맞춘 (게임 시각, 현실 시각) + 그사이 흐른 현실 시간 × 배속.
// 그래서 창을 닫아도 시간이 흐르고, 다시 열면 그사이 일(생활비, 월급, 결산)이 sync로 한꺼번에 처리된다.

import { TIME } from '../data/time.ts';
import { advance, realMsToGameMinutes, sleep, type GameTime } from '../engine/clock.ts';
import { createEventSource } from '../engine/events.ts';
import { loadAccount, newAccount, sync, type Account, type GameWorld } from '../engine/player.ts';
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
}

export interface Game {
  world: GameWorld;
  name: string;
  account: Account;
  clock: Clock;
}

export const world: GameWorld = new World({ seed: TIME.worldSeed, events: createEventSource() });

/** 시안 확인용: 주소 끝 #1410 이면 그 시각에 시계를 세우고, 아무것도 저장하지 않는다 */
const frozenAt = (() => {
  const m = location.hash.match(/^#(\d\d)(\d\d)$/);
  if (!m) return null;
  const hh = Number(m[1]);
  return (hh < 7 ? hh + 24 : hh) * 60 + Number(m[2]);
})();
export const devMode = frozenAt != null || /^#(start|sleep)/.test(location.hash);

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function load(): Game | null {
  if (devMode && location.hash === '#start') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Save;
      if (s.v === 1) return { world, name: s.name, clock: s.clock, account: loadAccount(JSON.stringify(s.account)) };
    }
  } catch {
    // 저장이 막혔거나 깨졌으면 새로 시작
  }
  return devMode ? start('테스트') : null;
}

export function start(name: string): Game {
  const account = newAccount(world, today());
  const g: Game = { world, name, account, clock: { game: { day: account.startDay, minute: TIME.wakeMinute }, real: Date.now(), speed: 1 } };
  save(g);
  return g;
}

export function save(g: Game): void {
  if (devMode) return;
  const s: Save = { v: 1, name: g.name, clock: g.clock, account: g.account };
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 저장 공간이 없으면 이번 판은 저장하지 않는다
  }
}

/** 지금 게임 시각 */
export function now(g: Game, realMs = Date.now()): GameTime {
  if (frozenAt != null) return { day: g.clock.game.day, minute: frozenAt };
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
