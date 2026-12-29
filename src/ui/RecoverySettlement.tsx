import { RECOVERY } from '../data/recovery.ts';
import { RECOVERY_COPY as copy } from '../data/recoveryCopy.ts';
import { recoveryStoryCopy as story } from '../data/recoveryStoryCopy.ts';
import { DAILY_LINE_V3_EVENTS } from '../data/dailyLinesV3.ts';
import { TIME } from '../data/time.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import type { GameTime } from '../engine/clock.ts';
import type { DayRecord } from '../engine/player.ts';
import type { RecoveryEvent } from '../engine/recovery.ts';
import { canDriveTonight } from './designatedDriver.ts';
import { lastBankruptDebt, repayingEnding } from './recoveryMemories.ts';
import { signedWon, won } from './format.ts';
import { pendingSideJobScene, type Game } from './game.ts';
import { canChooseRecoveryEvening, canReviewRecoveryClose, previewRecoveryClose, recoveryCloseEvent } from './recoveryPlay.ts';
import './recovery-settlement.css';

interface SettlementNotice {
  phase: 'shortfall' | 'grace' | 'preview' | 'bankrupt' | 'cleared' | 'repaying' | 'recovered';
  title: string;
  detail?: string;
  line?: string;
  rows: [string, string][];
}

function bankruptcyRows(event: RecoveryEvent, before: number): SettlementNotice['rows'] {
  return [
    [copy.rows.before, `${won(before)}원`],
    [copy.rows.sale, signedWon(event.liquidated ?? 0)],
    [copy.rows.adjustment, signedWon(event.adjusted ?? 0)],
    [copy.rows.remaining, `${won(event.amount)}원`],
  ];
}

function shortfallDetail(game: Game, at: GameTime): string | undefined {
  if (!game.life || !game.commands) return;
  const nextDay = at.day + 1;
  const canSell = nextDay <= game.life.deadline.day && Object.entries(game.account.holdings)
    .some(([stock, holding]) => holding.qty > 0 && Boolean(game.world.day(nextDay).stocks[stock]));
  // Evaluate the existing evening rules as if this settlement had just been closed.
  const afterClose = { ...game, seen: [...game.seen, `settle:${at.day}`] };
  const canDoActivity = !game.weekendVisit?.race && !pendingSideJobScene(game) &&
    (canDriveTonight(afterClose, at) || canChooseRecoveryEvening(afterClose, at, 'shopShift') ||
      canChooseRecoveryEvening(afterClose, at, 'budgetWeek'));
  if (canSell && canDoActivity) return copy.shortfall.sellOrActivity;
  if (canSell) return copy.shortfall.sell;
  if (canDoActivity) return copy.shortfall.activity;
}

/** 새 판(life-v3)은 빚을 갚는 날의 결산 창에 그날의 한 줄을 쓴다. 그날의 일이 따로 있는 묶음(월급날 등)과 기존 판은 고정 문장.
 *  갚는 중 묶음(마·나·다)이 같은 문장을 너무 자주 내면 다른 묶음으로 넘기므로(DAILY_LINE_GAP_V3), 그 날도 고정 문장으로 모이지 않게 한다 */
function repayingLine(game: Game, rec: DayRecord, debt: number, at: GameTime): string {
  if (!isNewStoryMarket(game.world.calendar)) return story.ending.repaying;
  const finalLife = game.life?.age === 67 && at.day === game.life.deadline.day;
  const atBankrupt = lastBankruptDebt(game.account.recovery!);
  if (finalLife && atBankrupt !== undefined && debt > atBankrupt) return story.ending.debtGrew;
  if (rec.lineRule && !DAILY_LINE_V3_EVENTS.includes(rec.lineRule)) return rec.line;
  const before = previousDebt(game, rec);
  return repayingEnding(undefined, debt, before !== undefined && debt < before);
}

/** 지난 결산 뒤의 빚. 그날 결산을 마친 뒤 파산했으면 파산 때 남은 빚이다 */
function previousDebt(game: Game, rec: DayRecord): number | undefined {
  const days = game.account.days;
  let prev: DayRecord | undefined;
  for (let i = days.length - 1; i >= 0 && !prev; i--) if (days[i]!.day < rec.day) prev = days[i];
  const events = game.account.recovery?.events ?? [];
  let bankrupt: RecoveryEvent | undefined;
  for (let i = events.length - 1; i >= 0 && !bankrupt; i--) if (events[i]!.kind === 'bankrupt') bankrupt = events[i];
  if (bankrupt && (!prev || bankrupt.date >= prev.date)) return bankrupt.amount;
  return prev && Math.max(0, -prev.cash);
}

export function recoverySettlementNotice(game: Game, at: GameTime, rec: DayRecord): SettlementNotice | undefined {
  const state = game.account.recovery;
  if (!state) return;
  const event = recoveryCloseEvent(game, rec);
  if (event?.kind === 'bankrupt') {
    return {
      phase: 'bankrupt', title: copy.bankrupt.title, detail: event.amount ? copy.bankrupt.detail : copy.bankrupt.noDebt,
      line: event.amount ? story.interlude.bankrupt : story.timeline.bankrupt,
      rows: bankruptcyRows(event, event.before ?? Math.max(0, -rec.cash)),
    };
  }
  if (event?.kind === 'cleared' || event?.kind === 'recovered') {
    const line = event.kind === 'recovered' ? story.interlude.recovered
      : event.amount < 0 ? story.timeline.assetsCleared : story.timeline.cleared;
    return { phase: event.kind, ...copy[event.kind], line, rows: [] };
  }
  if (rec.day !== at.day) return;
  const money: SettlementNotice['rows'] = [
    [copy.rows.unpaid, `${won(Math.max(0, -rec.cash))}원`],
    [copy.rows.total, signedWon(rec.total)],
  ];
  if (state.phase === 'repaying') {
    const remaining = Math.max(0, -game.account.cash);
    return {
      phase: 'repaying', title: copy.repaying.title,
      detail: remaining ? copy.repaying.detail : copy.repaying.awaitingClose,
      line: remaining ? repayingLine(game, rec, remaining, at) : story.ending.repaidPending,
      rows: [[copy.rows.remaining, `${won(remaining)}원`]],
    };
  }
  if (rec.cash >= 0) return;
  const finalDay = at.day === game.life?.deadline.day;
  const reviewed = state.lastConfirmed === rec.day;
  const eligible = canReviewRecoveryClose(game, at, rec.day);
  const estimate = previewRecoveryClose(game, at, rec.day);
  if (estimate) return {
    phase: 'preview', ...copy.preview, rows: bankruptcyRows(estimate.event, estimate.before),
  };
  if ((eligible || reviewed || (finalDay && state.phase === 'grace')) && rec.total <= 0 && game.account.cash < 0) {
    const remaining = state.remaining ?? RECOVERY.graceCloses;
    const noMore = game.life?.age === 67 ? copy.grace.finalLife : copy.grace.finalDay;
    return {
      phase: 'grace', title: copy.grace.title,
      detail: finalDay ? noMore : reviewed ? copy.grace.confirmed : state.phase === 'grace' ? copy.grace.detail : copy.grace.first,
      line: state.phase === 'grace' ? story.ending.grace : undefined,
      rows: [...money, [copy.rows.grace, `거래일 ${remaining}일`]],
    };
  }
  if (at.minute >= TIME.afterClose && game.account.cash < 0) return {
    phase: 'shortfall', title: copy.shortfall.title,
    detail: finalDay ? copy.shortfall.finalDay : shortfallDetail(game, at), rows: money,
  };
}

export function RecoverySettlement({ notice }: { notice: SettlementNotice }) {
  return <section className="recovery-settlement" data-phase={notice.phase} aria-labelledby="recovery-settlement-title">
    <h3 id="recovery-settlement-title" tabIndex={-1}>{notice.title}</h3>
    {notice.rows.length > 0 && <dl>
      {notice.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>}
    {notice.detail && <p>{notice.detail}</p>}
  </section>;
}
