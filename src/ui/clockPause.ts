// 새 판(life-v3)의 멈추는 시계 (src/engine/clockRules.ts, handoff/features/v2-1-clock-rules.md)
// - 앱을 닫거나 숨기면 멈추고(pauseClock), 돌아오면 멈춘 자리에서 잇는다(wakeClock). 「자동 진행」이면 정해진 끝까지 흐른 뒤 잇는다.
// - 보고 있는 동안 고르지 않은 카드가 닫힐 시각이 되면 그 앞에서 시계를 세우고, 카드를 고르거나 닫으면 다시 간다(tickPlay).
// 예전 판(life-v1·life-v2)에서는 아무것도 하지 않는다.

import { TIME } from '../data/time.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { pausesClock, resumedAt } from '../engine/clockRules.ts';
import { isAway, passedChoices, type Away } from './back.ts';
import { now, pendingSideJobScene, save, tick, type Game } from './game.ts';
import { isLifeStoryDismissed, lifeStoryCardCandidates, lifeStoryWindowKey, openLifeStoryWindows } from './lifeStoryCards.ts';
import { availableLifeCards, lifeCardKey } from './popups.ts';

/** 이 판은 멈추는 시계를 쓰나 */
export function pausable(g: Game): boolean {
  return !!g.life && pausesClock(g.world.calendar);
}

/** at에 플레이어가 열어 고를 수 있는 카드(생활 카드, 화면에 띄울 이야기 카드) */
export function shownChoices(g: Game, at: GameTime): string[] {
  const cards = availableLifeCards(g, at).map(card => 'card:' + lifeCardKey(card));
  const stories = lifeStoryCardCandidates(g, at)
    .filter(card => card.actions.length > 0 && !isLifeStoryDismissed(g, card))
    .map(card => 'story:' + lifeStoryWindowKey(card));
  return [...cards, ...stories];
}

/**
 * 고르지 않은 카드 때문에 세워 둔 시계라면 아직 고를 수 있는 그 카드의 키('card:…' 또는 'story:…').
 * 알림을 한 번 보고 닫은 카드도 세워 두므로, 화면은 이 키로 알림을 다시 띄워 멈춘 이유와 여는 곳을 보여 준다.
 */
export function heldChoice(g: Game): string | undefined {
  if (!pausable(g) || !g.clock.paused || !g.heldFor?.length) return undefined;
  const shown = shownChoices(g, g.clock.game);
  return g.heldFor.find(key => shown.includes(key));
}

/** at에 아직 창이 열려 있는 카드 (화면에 띄우는 때를 미루는 것도 열린 것으로 본다) */
function openChoices(g: Game, at: GameTime): Set<string> {
  return new Set([
    ...availableLifeCards(g, at).map(card => 'card:' + lifeCardKey(card)),
    ...openLifeStoryWindows(g, at).map(key => 'story:' + key),
  ]);
}

/** 시계를 멈출 수 없는 때: 부업 중(이미 멈춤), 감는 중, 대리운전 영수증·부업 장면이 남은 때 */
function busy(g: Game, real: number): boolean {
  return !!g.activeSideJob || !!g.ff || !!g.designatedDrive || !!g.confirmingDesignatedDrive || !!pendingSideJobScene(g, real);
}

/** 보고 있는 동안 지난 칸의 게임 시각 (저장하지 않는다) */
const lastTick = new WeakMap<Game, GameTime>();

/**
 * 앱을 닫거나 숨긴다: 지금 시각에서 시계를 멈춘다. 그때 고를 카드가 떠 있으면(알림으로 기다리는 카드 포함) 자동 진행이어도 그 자리에서 잇는다.
 * 이미 카드 때문에 세워져 있었으면 멈춘 현실 시각만 지금으로 옮긴다. 멈췄으면 true (부르는 쪽이 저장한다)
 */
export function pauseClock(g: Game, real = Date.now()): boolean {
  if (!pausable(g) || busy(g, real)) return false;
  const at = now(g, real);
  const { onCard: _onCard, ...clock } = g.clock;
  g.clock = { ...clock, game: at, real, paused: true, ...(shownChoices(g, at).length ? { onCard: true as const } : {}) };
  g.heldFor = undefined;
  lastTick.delete(g);
  return true;
}

/** 다시 연 뒤 시계가 이어진 구간. facts는 그때 판의 기록 수(복귀 요약이 그 뒤의 놓친 이야기를 센다) */
export interface Woke {
  from: GameTime;
  to: GameTime;
  facts: number;
}

/**
 * 돌아왔다: 멈춘 자리에서 잇거나, 자동 진행이면 닫아 둔 시간만큼(다음 20:00 결산까지) 흐른 뒤 잇는다.
 * 멈춰 있지 않았거나 이을 수 없으면 undefined
 */
export function wakeClock(g: Game, real = Date.now()): Woke | undefined {
  if (!pausable(g) || !g.clock.paused || busy(g, real)) return;
  const life = g.life!;
  const { onCard, paused: _paused, ...clock } = g.clock;
  const from = { ...clock.game };
  const to = resumedAt(clock, real, !!g.autoAdvance && !onCard, g.world.calendar, life.deadline);
  g.heldFor = undefined;
  g.clock = { ...clock, game: to, real };
  lastTick.delete(g);
  return { from, to, facts: life.facts.length };
}

/**
 * 다시 열었을 때 띄울 복귀 요약. 새 판은 멈춰 있다 그 자리에서 이었으면 띄우지 않고, 자동 진행으로 흘렀으면
 * 한 시간이 넘었거나 고르지 못한 일이 있을 때 띄운다. 예전 판은 지금처럼 마지막으로 본 때에서 한 시간이 넘었을 때
 */
export function returnAway(g: Game, at: GameTime, woke?: Woke): Away | null {
  const last = g.lastSeen;
  if (!last) return null;
  if (!woke) return pausable(g) && g.clock.paused || !isAway(last.at, at) ? null : { from: last.at, fromTotal: last.total };
  if (compareTime(woke.to, woke.from) <= 0) return null;
  const away: Away = { from: last.at, fromTotal: last.total, factsFrom: woke.facts };
  return isAway(last.at, at) || passedChoices(g, away, at).length ? away : null;
}

/**
 * 저장을 열 때: 멈추지 않은 새 판 저장(앱이 강제로 꺼졌거나 이 규칙 전에 저장한 판)은 마지막으로 정산한 시각에서 멈춘 것으로 본다.
 * 그 시각이었을 현실 시각을 멈춘 시각으로 둔다(자동 진행이면 그때부터 흐른다)
 */
export function pauseOnOpen(g: Game): void {
  if (!pausable(g) || g.clock.paused || busy(g, Date.now())) return;
  const clock = g.clock;
  const at = compareTime(g.account.at, clock.game) > 0 ? g.account.at : clock.game;
  const linear = (t: GameTime) => t.day * (TIME.forcedSleepMinute - TIME.wakeMinute) + t.minute;
  const real = clock.real + (linear(at) - linear(clock.game)) * (clock.msPerMinute ?? TIME.realMsPerGameMinuteAt1x) / clock.speed;
  g.clock = { ...clock, game: { ...at }, real, paused: true };
}

/**
 * 고른 결과를 읽는 동안 흐른 현실 시간을 시계에서 뺀다. 결과를 닫으면 고른 결과의 시각에서 잇는다.
 * 저장하지 않는다(저장은 고른 순간 한 번). 읽다가 앱을 닫으면 다시 열 때 pauseOnOpen이 그 자리에서 멈춘다.
 */
export function skipReadingTime(g: Game, since: number, real = Date.now()): void {
  if (g.clock.paused || busy(g, real) || real <= since) return;
  g.clock = { ...g.clock, real: g.clock.real + (real - since) };
  lastTick.delete(g);
}

/** 멈춘 자리에서 흐르지 않고 다시 간다 */
function resumeHere(g: Game, real: number) {
  const { paused: _paused, onCard: _onCard, ...clock } = g.clock;
  g.heldFor = undefined;
  g.clock = { ...clock, real };
  save(g);
}

/**
 * 보고 있는 동안의 시계 한 칸(visible: 화면이 보인다). 지난 칸에 띄울 수 있던 카드가 이번 칸에 닫히면 지난 칸에서 시계를 세운다.
 * 세운 카드를 모두 고르거나 놓치면(잠자기처럼 플레이어가 시간을 넘긴 때) 그 자리에서 다시 간다.
 * 화면이 보이는데 세운 카드 없이 멈춰 있으면(숨김을 다시 열지 못한 때) 흐르지 않고 그 자리에서 잇는다.
 */
export function tickPlay(g: Game, visible: boolean, real = Date.now()): GameTime {
  if (pausable(g) && !busy(g, real)) {
    if (g.clock.paused) {
      if (visible && !g.heldFor) resumeHere(g, real);
      else if (visible) {
        const shown = shownChoices(g, g.clock.game);
        if (!g.heldFor!.some(key => shown.includes(key))) resumeHere(g, real);
      }
      lastTick.delete(g);
    } else if (visible) {
      const before = lastTick.get(g);
      const next = now(g, real);
      const at = before && compareTime(before, g.clock.game) > 0 ? before : g.clock.game;
      lastTick.set(g, next);
      if (before && compareTime(next, at) > 0) {
        const shown = shownChoices(g, at);
        const open = shown.length ? openChoices(g, next) : new Set<string>();
        const closing = shown.filter(key => !open.has(key));
        if (closing.length) {
          g.heldFor = closing;
          g.clock = { ...g.clock, game: { ...at }, real, paused: true };
          lastTick.delete(g);
          save(g);
        }
      }
    }
  }
  return tick(g);
}
