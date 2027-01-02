import type { Wardrobe } from '../data/characterAppearance.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import type { WardrobePurchase } from '../engine/wardrobePurchase.ts';
import type { StoreFailure } from './chapterStore.ts';
import type { GameTime } from '../engine/clock.ts';
import type { RecoveryEvening } from '../engine/recovery.ts';
import { buy, sell, type PayMode, type TradeResult, type TradeRules } from '../engine/player.ts';
import { traded } from './calls.ts';
import type { ChoiceReceipt, Game, LifeDecision } from './game.ts';
import type { NewsEntry } from './news.ts';
import type { SkipTodayResult } from './skipToday.ts';

export interface TradeOrder {
  stock: string;
  side: 'buy' | 'sell';
  qty: number;
  pay: PayMode;
  at: GameTime;
  news?: NewsEntry;
}

export interface GameCommands {
  wear(wardrobe: Wardrobe): Promise<boolean>;
  buyWardrobeItem(id: WardrobeShopItemId): Promise<WardrobePurchase | StoreFailure>;
  trade(order: TradeOrder): Promise<TradeResult | undefined>;
  decide(decision: LifeDecision): Promise<ChoiceReceipt | undefined>;
  race(expectedDay: number, choice: import('../data/weekendRace.ts').RaceChoice): Promise<import('../data/weekendRace.ts').RaceResult | undefined>;
  /** 이야기 1 「점심 내기」의 제안과 종목 고르기 */
  lunch(expectedDay: number, choice: import('../engine/lunchBet.ts').LunchChoice): Promise<boolean>;
  /** 판 종목을 동기가 산다(29세) 12:20 선택 */
  soldMate(expectedDay: number, choice: import('../data/stories/soldStockMate.ts').SoldMateChoice): Promise<boolean>;
  beginSideJob(kind: import('../data/sideJobs.ts').SideJobKind, expectedDay: number): Promise<boolean>;
  checkpointSideJob(elapsedMs: number): Promise<boolean>;
  finishSideJob(elapsedMs: number): Promise<ChoiceReceipt | undefined>;
  drive(expectedDay: number, animated?: boolean): Promise<ChoiceReceipt | undefined>;
  confirmShop(): Promise<boolean>;
  confirmDrive(): Promise<boolean>;
  confirmRecoveryClose(expectedDay: number): Promise<boolean>;
  recoveryEvening(expectedDay: number, action: RecoveryEvening, animated?: boolean): Promise<ChoiceReceipt | undefined>;
  dailyStop(expectedDay: number): Promise<ReturnType<typeof import('./dailyPlay.ts').applyDailyStop>>;
  /** 지켜보기 한 구간 (ui/watch.ts) */
  watch(from: GameTime, to: GameTime): Promise<ReturnType<typeof import('./dailyPlay.ts').applyWatch>>;
  skipToday(expectedDay: number, confirmed: boolean): Promise<SkipTodayResult | undefined>;
}

export function applyOrder(game: Game, order: TradeOrder, rules: TradeRules): TradeResult {
  const { stock, side, qty, pay, at, news } = order;
  const result = side === 'buy'
    ? buy(game.account, game.world, at, stock, qty, pay, rules)
    : sell(game.account, game.world, at, stock, qty, rules);
  if (result.ok) traded(game, stock, side, result.price, at, news);
  return result;
}
