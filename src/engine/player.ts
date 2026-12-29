// 계좌 엔진의 공개 API. 화면과 서버는 같은 계좌·시간 진행 규칙을 사용한다.
export type { Account, CardShown, Credit, DayRecord, ForkShown, GameWorld, Holding, LedgerEntry, LedgerKind } from './account/state.ts';
export { loadAccount, newAccount, realizedFromLedger, saveAccount, toggleWatch } from './account/state.ts';
export { accountSnapshot, conditionsFor, investProfit, moodName, ownStocks, pnlBase, pnlRateOf, portfolio, priceOf, type Portfolio } from './account/valuation.ts';
export {
  availableCash, buy, buyingPower, CHAPTER_TRADE_RULES, chapterTradeRules, CREDIT_AGES, CREDIT_CHAPTER_TRADE_RULES, LEGACY_TRADE_RULES, maxBuy, receiveLottery,
  receiveStock, repayCredit, sell, sellForChapterTransition, TRADE_FAIL_TEXT,
  type PayMode, type TradeFail, type TradeResult, type TradeRules,
} from './account/orders.ts';
export { creditRoom, debtOf, forcedSales, marginRatio } from './account/credit.ts';
export { cardText, chooseCard, isFirstWeekCard, lifeFollowUp, nextFirstWeekCard, pendingCards } from './account/lifeCards.ts';
export { chooseFork, livingCosts, pendingFork, sceneVariants, stageName } from './account/milestones.ts';
export { dailyLineRulesV3, dailyRecord, HISTORY, pickDailyLine, pickLineV3, pickScreenLine, pickScreenLineV3, type LineSituation } from './account/settlement.ts';
export { sync } from './account/sync.ts';
