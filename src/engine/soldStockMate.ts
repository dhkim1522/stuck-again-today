/**
 * 「판 종목을 동기가 산다」의 첫 매도 장면(기획 `docs/game-2.0/sold-stock-story.md`, 문구 `src/data/stories/soldStockMate.ts`).
 *
 * 판이 시작될 때 `soldStockMates = []`를 두고, 그 판에서 플레이어가 처음 판 주문이 남긴 한 줄을 계좌에 적는다.
 * 전량 매도면 12:20(「네가 판 거, 내가 샀다」)과 15:40(「동기의 성적」)을 연다. 12:00부터 판 것은 15:40 한 장으로 합치고,
 * 15:20부터 판 것은 다음 거래일 12:20에 시작한다. 일부만 팔았으면 기록만 남기고 장면은 없다(그 판의 첫 매도는 지나갔다).
 * 시각은 매도 시각으로, 등락은 체결가와 15:40 시세로만 정해진다. 플레이어가 고르는 일은 `applySoldMateChoice` 하나로,
 * 클라이언트와 서버 재생이 같이 쓴다. 옛 저장은 `soldStockMates`가 없어 장면이 나오지 않는다.
 */
import { SOLD_STOCK_MATE_RULES as RULES, type SoldMateChoice } from '../data/stories/soldStockMate.ts';
import type { Account, GameWorld } from './account/state.ts';
import type { GameTime } from './clock.ts';
import { isDelisted } from './delisting.ts';
import { isLunchScheduled, lunchBetOn } from './lunchBet.ts';
import { quietAfterBigEvent } from './quietDays.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import { threeDaysActive } from './threeDays.ts';

/** 시계가 멈추는 자리와 화면 카드의 ID */
export const SOLD_MATE_LUNCH_STOP = 'sold-mate-lunch';
export const SOLD_MATE_REPORT_STOP = 'sold-mate-report';

export interface SoldStockMate {
  stock: string;
  /** 매도 체결 시각과 체결가 */
  sold: GameTime;
  price: number;
  /** 12:20 장면이 열리는 날. 없으면 15:40 한 장으로 합친다 */
  lunchDay?: number;
  /** 15:40 장면이 열리는 날 */
  reportDay: number;
  choice?: SoldMateChoice;
  lunchOpen?: true;
  reportOpen?: true;
  /** 장면 없이 지나간 기록(일부 매도, 쉬는 날, 판 끝을 넘김) */
  skipped?: true;
  /** 매도 때 이미 장면이 없던 기록(일부 매도, 판 끝을 넘김). 생활 카드 시각도 비키지 않는다 */
  unscheduled?: true;
  /** 12:20은 나왔고 15:40만 쉬었다 */
  reportSkipped?: true;
  /** 장면이 끝나기 전에 같은 종목을 다시 샀다 */
  rebought?: true;
}

const lastDay = (a: Account) => a.lifeEventDays ? a.startDay + a.lifeEventDays - 1 : undefined;

/** 이 판에서 이 이야기의 기록(첫 매도 하나) */
export function soldStockMate(a: Pick<Account, 'soldStockMates'>): SoldStockMate | undefined {
  return a.soldStockMates?.[0];
}

/**
 * 플레이어의 매도가 체결된 뒤(`checkedSale`). 이 판의 첫 매도만 적는다. 판이 바뀌며 정리하는 매도와 반대매매는 부르지 않는다.
 */
export function noteSoldStock(a: Account, world: GameWorld, t: GameTime, stock: string, price: number): void {
  const list = a.soldStockMates;
  if (!list || list.length || !(RULES.ages as readonly number[]).includes(a.lifeEventAge ?? -1) ||
    !isNewStoryMarket(world.calendar)) return;
  const nextDay = t.minute >= RULES.nextDayFrom;
  const reportDay = nextDay ? t.day + 1 : t.day;
  const rec: SoldStockMate = { stock, sold: { day: t.day, minute: t.minute }, price, reportDay };
  if (t.minute < RULES.mergeFrom || nextDay) rec.lunchDay = reportDay;
  const end = lastDay(a);
  if (a.holdings[stock] || price <= 0 || end === undefined || reportDay > end) rec.skipped = rec.unscheduled = true;
  list.push(rec);
}

/** 플레이어의 매수가 체결된 뒤. 장면이 끝나기 전에 판 종목을 다시 사면 남은 장면을 쉰다 */
export function noteBoughtStock(a: Account, stock: string): void {
  const rec = soldStockMate(a);
  if (rec && rec.stock === stock && !rec.skipped) rec.rebought = true;
}

/**
 * 그 시각에 이 장면을 쉬는지. 점심 내기 날, 큰 사건 뒤 조용한 날, 그날 반대매매·고용 변동, 사흘 진행 중,
 * 앞뒤 `storyGap`분 안에 다른 이야기 카드나 이미 나온 카드, 같은 종목 속보가 있으면 쉰다. 몰아서 내지 않는다.
 * `otherMinutes`는 그날 다른 이야기 카드가 열리는(열릴 수 있는) 시각이다(`lifeCards.ts` `otherStoryMinutes`).
 */
function restsAt(a: Account, world: GameWorld, rec: SoldStockMate, at: GameTime, otherMinutes: readonly number[]): boolean {
  const { day, minute } = at;
  const near = (m: number) => Math.abs(m - minute) < RULES.storyGap;
  return Boolean(rec.rebought) ||
    Boolean(lunchBetOn(a, day)) || isLunchScheduled(a, world, day) ||
    quietAfterBigEvent(a, world.calendar, at) ||
    a.ledger.some(entry => entry.day === day && entry.kind === 'sell' && entry.forced) ||
    Boolean(a.employment?.history.some(item => item.age === a.lifeEventAge && item.at.day === day)) ||
    threeDaysActive(a, world.calendar, day) ||
    otherMinutes.some(near) ||
    a.cards.some(card => card.day === day && near(card.minute)) ||
    world.day(day).news.some(item => item.stock === rec.stock && near(item.minute));
}

/** 12:20: 점심 장면을 연다. 쉬는 날이면 이 기록은 장면 없이 지나간다 */
export function soldMateLunchStep(a: Account, world: GameWorld, day: number, otherMinutes: readonly number[]): void {
  const rec = soldStockMate(a);
  if (!rec || rec.skipped || rec.lunchOpen || rec.lunchDay !== day) return;
  if (restsAt(a, world, rec, { day, minute: RULES.lunchMinute }, otherMinutes)) rec.skipped = true;
  else rec.lunchOpen = true;
}

/** 15:40: 성적 장면을 연다. 점심 장면이 나온 뒤 쉬면 15:40만 건너뛰고, 합친 한 장이 쉬면 기록이 지나간다 */
export function soldMateReportStep(a: Account, world: GameWorld, day: number, otherMinutes: readonly number[]): void {
  const rec = soldStockMate(a);
  if (!rec || rec.skipped || rec.reportSkipped || rec.reportOpen || rec.reportDay !== day) return;
  if (rec.lunchDay !== undefined && !rec.lunchOpen) return;
  const at = { day, minute: RULES.reportMinute };
  if (isDelisted(world.seed, rec.stock, at) || restsAt(a, world, rec, at, otherMinutes)) {
    if (rec.lunchOpen) rec.reportSkipped = true;
    else rec.skipped = true;
  } else rec.reportOpen = true;
}

/** 그날 그 장면이 열렸는지 */
export function soldMateOpened(a: Pick<Account, 'soldStockMates'>, scene: 'lunch' | 'report', day: number): boolean {
  const rec = soldStockMate(a);
  if (!rec) return false;
  return scene === 'lunch' ? Boolean(rec.lunchOpen) && rec.lunchDay === day : Boolean(rec.reportOpen) && rec.reportDay === day;
}

/**
 * 그날 이 이야기가 열릴 수 있는 시각. 생활 카드가 이 앞뒤를 피한다. 매도 때 정해진 일정만 보고 쉬는 표시는 보지 않는다
 * (쉬는 표시는 12:20·15:40 단계에서 바뀌므로, 동기화를 어디서 나눠도 생활 카드 시각이 같게). 기록이 없거나 매도 때부터 장면이 없던 판은 빈 목록이다.
 */
export function soldMateMinutesOn(a: Pick<Account, 'soldStockMates'>, day: number): number[] {
  const rec = soldStockMate(a);
  const minutes: number[] = [];
  if (!rec || rec.unscheduled) return minutes;
  if (rec.lunchDay === day) minutes.push(RULES.lunchMinute);
  if (rec.reportDay === day) minutes.push(RULES.reportMinute);
  return minutes;
}

/** 동기가 산 뒤의 등락률: 체결가 → 15:40 시세 */
export function soldMateRate(world: GameWorld, rec: SoldStockMate): number {
  const now = world.price(rec.stock, { day: rec.reportDay, minute: RULES.reportMinute });
  return rec.price > 0 && now > 0 ? now / rec.price - 1 : 0;
}

export function isSoldMateChoice(v: unknown): v is SoldMateChoice {
  return v === 'why' || v === 'stop';
}

/** 12:20 장면의 선택. 받아들이면 true. 점심 장면이 열린 날 12:20부터 15:40 전까지 한 번만 받는다 */
export function applySoldMateChoice(a: Account, at: GameTime, choice: SoldMateChoice): boolean {
  const rec = soldStockMate(a);
  if (!rec?.lunchOpen || rec.choice || at.day !== rec.lunchDay || at.minute < RULES.lunchMinute ||
    at.minute >= RULES.reportMinute || !isSoldMateChoice(choice)) return false;
  rec.choice = choice;
  return true;
}

const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const named = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const flag = (v: unknown) => v === undefined || v === true;

/** 저장 검사 */
export function validSoldStockMate(v: unknown): boolean {
  return object(v) && named(v.stock) && object(v.sold) && count(v.sold.day) && finite(v.sold.minute) && finite(v.price) &&
    count(v.reportDay) && (v.lunchDay === undefined || count(v.lunchDay)) &&
    (v.choice === undefined || isSoldMateChoice(v.choice)) &&
    flag(v.lunchOpen) && flag(v.reportOpen) && flag(v.skipped) && flag(v.reportSkipped) && flag(v.rebought) && flag(v.unscheduled);
}
