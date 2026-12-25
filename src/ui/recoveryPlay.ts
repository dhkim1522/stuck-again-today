import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { TIME } from '../data/time.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio, sync, type DayRecord } from '../engine/player.ts';
import {
  canConfirmRecoveryClose, canTakeRecoveryEvening, completeRecoveryEvening, confirmRecoveryClose,
  type RecoveryEvening,
} from '../engine/recovery.ts';
import { now, touch, type Game } from './game.ts';
import { settleSeen } from './popups.ts';

export function canReviewRecoveryClose(game: Game, at: GameTime, expectedDay: number): boolean {
  return at.day === expectedDay && canConfirmRecoveryClose(game.account, at) &&
    portfolio(game.account, game.world, at).total <= 0;
}

export function applyRecoveryClose(game: Game, expectedDay: number) {
  const at = now(game);
  if (at.day !== expectedDay || at.minute < TIME.afterClose || settleSeen(game, at)) return;
  sync(game.account, game.world, at);
  if (!confirmRecoveryClose(game.account, game.world, at)) return;
  const record = game.account.days.at(-1);
  if (record && recoveryCloseEvent(game, record)?.kind === 'bankrupt') game.unreadRecoveryClose = record;
  return { ok: true as const, at };
}

export function canChooseRecoveryEvening(game: Game, at: GameTime, action: RecoveryEvening): boolean {
  return !!game.life && !game.activeSideJob && game.pendingShopDay === undefined && !game.designatedDrive && !game.confirmingDesignatedDrive &&
    !game.weekendVisit?.race && settleSeen(game, at) &&
    canTakeRecoveryEvening(game.account, game.world, at, game.life.deadline, action);
}

export function applyRecoveryEvening(game: Game, expectedDay: number, action: RecoveryEvening) {
  const from = now(game);
  if (from.day !== expectedDay || !game.life || !canChooseRecoveryEvening(game, from, action)) return;
  sync(game.account, game.world, from);
  const done = completeRecoveryEvening(game.account, game.world, from, game.life.deadline, action);
  if (!done) return;
  game.clock = { ...game.clock, game: done.to, real: Date.now() };
  sync(game.account, game.world, done.to);
  touch(game, done.to);
  return { ok: true as const, receipt: { ...done, from, minutes: done.to.minute - from.minute } };
}

export function recoveryCloseEvent(game: Game, rec: DayRecord) {
  return game.account.recovery?.events.find(e => e.date === rec.date &&
    (e.kind === 'bankrupt' || e.kind === 'cleared' || e.kind === 'recovered'));
}

/** 정리 금액 확인 전에 접속이 끊기면 같은 결산에서 이어서 읽는다. */
export function unreadBankruptcyClose(game: Game, at: GameTime): DayRecord | undefined {
  const record = game.unreadRecoveryClose;
  if (record && record.day <= at.day && !settleSeen(game, { day: record.day, minute: TIME.afterClose })) return record;
}

export function previewRecoveryClose(game: Game, at: GameTime, day: number) {
  if (game.account.recovery?.remaining !== 1 || !canReviewRecoveryClose(game, at, day)) return;
  const account = structuredClone(game.account);
  const before = Math.max(0, -account.cash);
  if (!confirmRecoveryClose(account, game.world, at)) return;
  const event = account.recovery?.events.at(-1);
  if (event?.kind === 'bankrupt') return { event, before };
}

export function recoveryMorning(game: Game, at: GameTime): string | undefined {
  if (at.day <= game.account.startDay || at.minute >= TIME.afterClose) return;
  const yesterday = game.world.calendar.dateOf(at.day - 1);
  const event = game.account.recovery?.events.find(e => e.date === yesterday &&
    (e.kind === 'shopShift' || e.kind === 'designatedDrive'));
  if (event && event.amount > 0) return event.kind === 'shopShift' ? RECOVERY_COPY.shopShift.nextMorning : RECOVERY_COPY.designatedDriveMorning;
}

/**
 * 한 저녁에 부업(대리운전·가게 알바)과 야근은 하나만 화면에서 제안한다. 가계부 정리는 어느 쪽과도 고를 수 있다.
 * 엔진 규칙은 그대로 둬서 이미 둘 다 한 저장도 검증된다.
 */
export function eveningWorkTonight(game: Game, day: number) {
  return {
    sideJob: game.account.ledger.some(e => e.day === day && (e.kind === 'designatedDrive' || e.kind === 'shopShift')),
    overtime: game.account.employment?.overtimeDay === day,
  };
}

/** 야근 제안은 부업과 같은 시각에 닫는다: 대리운전 마감(23:00) 전에만, 22:59까지 고를 수 있다. 엔진의 야근 규칙은 그대로다. */
export function overtimeOfferOpen(at: GameTime): boolean {
  return at.minute < DESIGNATED_DRIVER.cutoffMinute;
}

export function sameEveningResult(game: Game, at: GameTime) {
  const date = game.world.calendar.dateOf(at.day);
  return game.account.recovery?.events.find(e => e.date === date &&
    (e.kind === 'shopShift' || e.kind === 'budgetWeek'));
}
