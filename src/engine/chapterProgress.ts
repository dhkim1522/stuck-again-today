import { validHourlyRecord } from './hourlyJobReceipt.ts';
import { initializeRecovery, validRecoveryState } from './recovery.ts';
import { isRecoveryLifeMarket, nextLifeMarket, sameMarket } from '../data/lifeMarkets.ts';
import { RECOVERY } from '../data/recovery.ts';
import { wardrobeOutfitItem, wardrobeResaleValue, wardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { THREE_DAYS_OUTFIT_CARD } from './threeDays.ts';
import { chapterDeadline, type LifeFact } from './chapterLife.ts';
import { TIME } from '../data/time.ts';
import { canWearWardrobe, isStoredCharacterAppearance, isWardrobe, restoreWardrobe, type StoredCharacterAppearance, type Wardrobe } from '../data/characterAppearance.ts';
import { chapterSettlementStatus, prepareChapterSettlement, type ChapterSettlementQuote } from './chapterSettlement.ts';
import { dateToEpochDay, type Calendar } from './calendar.ts';
import { compareTime, type GameTime } from './clock.ts';
import { debtOf, realizedFromLedger, sellForChapterTransition, type Account, type DayRecord, type GameWorld } from './player.ts';
import { validLunchBet } from './lunchBet.ts';
import { validSoldStockMate } from './soldStockMate.ts';
import { validLifeCardLog } from './account/lifeCardLog.ts';

export interface ChapterMarket {
  seed: string;
  dataVersion: string;
  /** 시장의 0번 거래일과 이 장의 첫 거래일. */
  startDate: string;
  entryDate: string;
}

export interface ChapterSetup {
  age: number;
  target: number;
  market: ChapterMarket;
}

export interface LifeChoice {
  id: string;
  cost: number;
}

interface Settlement {
  reason?: 'goal' | 'deadline';
  /** 기존 10거래일 기한으로 확정한 저장에는 없다. */
  annual?: true;
  completedAt?: number;
  date: string;
  quote: ChapterSettlementQuote;
}

interface FinishedChapter extends ChapterSetup, Settlement {
  chapter: number;
  startCash: number;
  choice: LifeChoice;
  /** 최종 정리 이전 매도까지 포함한다. 이전 저장에는 없을 수 있다. */
  realized?: number;
}

interface ChapterState extends ChapterSetup {
  verification?: { token: string; seq: number };
  version: 1;
  runId: string;
  revision: number;
  chapter: number;
  startCash: number;
  account: Account;
  history: FinishedChapter[];
  facts?: LifeFact[];
  /** 이전 버전에서 저장한 머리와 얼굴 */
  appearance?: StoredCharacterAppearance;
  wardrobe?: Wardrobe;
  ownedWardrobe?: readonly WardrobeShopItemId[];
}

export type ChapterProgress = ChapterState & (
  | { phase: 'playing' | 'arrival' }
  | { phase: 'prologue' | 'appearance' }
  | { phase: 'choice'; settlement: Settlement }
);

export type ChapterIntroProgress = Extract<ChapterProgress, { phase: 'prologue' | 'appearance' }>;

export type ChapterCursor = Pick<ChapterProgress, 'runId' | 'revision' | 'chapter' | 'phase'>;
export function chapterCursor({ runId, revision, chapter, phase }: ChapterProgress): ChapterCursor {
  return { runId, revision, chapter, phase };
}

export function sameChapterCursor(a: ChapterCursor, b: ChapterCursor): boolean {
  return a.runId === b.runId && a.revision === b.revision && a.chapter === b.chapter && a.phase === b.phase;
}

const object = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && Object.getPrototypeOf(v) === Object.prototype;
const named = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const integer = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);
const count = (v: unknown): v is number => integer(v) && v >= 0;
const date = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false;
  const parsed = new Date(v);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v;
};

function time(v: unknown, earliest: number) {
  return object(v) && count(v.day) && finite(v.minute) && v.minute >= earliest && v.minute < TIME.forcedSleepMinute;
}

function setup(v: unknown): v is ChapterSetup {
  if (!object(v) || !object(v.market)) return false;
  const m = v.market;
  return count(v.age) && count(v.target) && named(m.seed) && named(m.dataVersion) &&
    date(m.startDate) && date(m.entryDate) && m.entryDate >= m.startDate;
}

function ledgerEntry(e: unknown) {
  if (!object(e) || !count(e.day) || !finite(e.minute)) return false;
  if (e.kind === 'delisting') {
    return Object.keys(e).length === 8 && e.minute === TIME.afterClose && named(e.stock) &&
      count(e.qty) && e.qty > 0 && e.amount === 0 && e.price === 0 && finite(e.pnl) && e.pnl <= 0;
  }
  if (e.startMinute !== undefined || e.elapsedMs !== undefined) {
    return (e.kind === 'shopShift' || e.kind === 'designatedDrive') && Object.keys(e).length === 6 &&
      validHourlyRecord(e.startMinute, e.elapsedMs, e.minute, e.amount);
  }
  if (e.saved !== undefined && (e.kind !== 'living' || !count(e.saved))) return false;
  if (e.kind === 'shopShift' || e.kind === 'budgetWeek' || e.kind === 'recoveryAdjustment') {
    return Object.keys(e).length === 4 && (e.kind === 'shopShift' ? e.amount === RECOVERY.shiftPay :
      e.kind === 'budgetWeek' ? e.amount === 0 : count(e.amount) && e.amount > 0);
  }
  if (e.kind === 'wardrobePurchase') {
    const item = wardrobeShopItem(e.wardrobeItem);
    return !!item && e.amount === -item.price && e.note === item.label;
  }
  if (e.card === THREE_DAYS_OUTFIT_CARD) {
    // 사흘의 옷 길. 판 값으로 팔고 같은 값으로 되산다
    const item = wardrobeOutfitItem(e.wardrobeItem);
    const value = item && wardrobeResaleValue(item);
    return e.kind === 'card' && !!item && Object.keys(e).length === 7 &&
      (e.amount === value ? e.note === `${item.label} 판매` : e.amount === -value! && e.note === `${item.label} 되사기`);
  }
  return typeof e.kind === 'string' && e.wardrobeItem === undefined &&
    ['buy', 'sell', 'living', 'salary', 'rent', 'card', 'fork', 'reset', 'gift', 'lottery', 'borrow', 'repay', 'interest', 'race', 'designatedDrive', 'severance', 'bonus'].includes(e.kind) &&
    integer(e.amount) && (e.stock === undefined || named(e.stock)) && (e.qty === undefined || count(e.qty)) &&
    (e.price === undefined || count(e.price)) && (e.pnl === undefined || finite(e.pnl)) &&
    (e.debt === undefined || integer(e.debt)) && (e.forced === undefined || typeof e.forced === 'boolean') &&
    (e.card === undefined || named(e.card)) && (e.note === undefined || typeof e.note === 'string');
}

export function dayRecord(d: unknown): d is DayRecord {
  if (!object(d)) return false;
  const credit = d.credit;
  return count(d.day) && date(d.date) && integer(d.total) && integer(d.before) && integer(d.cash) &&
    integer(d.cashFlow) && integer(d.pnl) && finite(d.pnlRate) && count(d.lossStreak) && count(d.winStreak) &&
    typeof d.line === 'string' && named(d.lineRule) && (d.lifeFollowUp === undefined || named(d.lifeFollowUp)) &&
    Array.isArray(d.flags) && d.flags.every(named) && Array.isArray(d.holdings) && d.holdings.every(
      h => object(h) && named(h.stock) && count(h.qty) && count(h.close) && finite(h.change)) &&
    (credit === undefined || (object(credit) && count(credit.debt) && finite(credit.ratio) &&
      count(credit.interest) && typeof credit.short === 'boolean'));
}

function employmentTime(v: unknown) {
  return object(v) && count(v.day) && finite(v.minute) && v.minute >= TIME.wakeMinute &&
    v.minute <= TIME.forcedSleepMinute;
}

function employmentTransition(v: unknown) {
  return object(v) && count(v.age) && date(v.date) && employmentTime(v.at) &&
    (v.applicationId === undefined || named(v.applicationId)) &&
    (v.retireOffer === undefined || v.retireOffer === true && v.mode === 'unemployed') &&
    (v.mode === 'employed' ? object(v.employer) && named(v.employer.id) && named(v.employer.name) &&
      count(v.employer.salary) && v.employer.salary > 0 : v.mode === 'unemployed' || v.mode === 'investor' || v.mode === 'retired');
}

function employmentApplication(v: unknown) {
  return object(v) && named(v.id) && object(v.employer) && named(v.employer.id) && named(v.employer.name) &&
    count(v.minSalary) && count(v.maxSalary) && v.minSalary <= v.maxSalary &&
    count(v.age) && count(v.experience) && (v.source === 'direct' || v.source === 'scout') &&
    ['applied', 'interview', 'waiting', 'rejected', 'offered', 'accepted', 'declined', 'expired', 'withdrawn'].includes(String(v.status)) &&
    date(v.appliedDate) && date(v.deadlineDate) && employmentTime(v.appliedAt) && employmentTime(v.readyAt) &&
    employmentTime(v.deadline) && (v.interviewAt === undefined || employmentTime(v.interviewAt)) &&
    (v.resultAt === undefined || employmentTime(v.resultAt)) && (v.resultDate === undefined || date(v.resultDate)) &&
    (v.decidedDate === undefined || date(v.decidedDate)) && (v.deferred === undefined || v.deferred === true) &&
    (v.offerSalary === undefined || count(v.offerSalary) && v.offerSalary >= v.minSalary && v.offerSalary <= v.maxSalary);
}

function employmentState(v: unknown) {
  if (!object(v) || v.version !== 1 || !count(v.completedTradingDays) ||
    !Array.isArray(v.history) || !v.history.every(employmentTransition) ||
    !Array.isArray(v.applications) || !v.applications.every(employmentApplication) ||
    (v.pending !== undefined && !employmentTransition(v.pending)) ||
    (v.busyUntil !== undefined && !employmentTime(v.busyUntil)) ||
    (v.overtimeDay !== undefined && !count(v.overtimeDay)) ||
    (v.workedWeekend !== undefined && !date(v.workedWeekend)) ||
    (v.retireOffer !== undefined && !(object(v.retireOffer) && employmentTime(v.retireOffer.at))) ||
    (v.careerWorkplace !== undefined && (!object(v.careerWorkplace) || !Object.values(v.careerWorkplace).every(named)))) return false;
  const period = v.investment;
  return period === undefined || (object(period) && date(period.date) && finite(period.priorRealized) &&
    finite(period.startingRealized) && count(period.livingExpenses));
}

function achievementState(v: unknown) {
  return object(v) && Object.values(v).every(item => object(item) && named(item.achievement) && count(item.version) &&
    count(item.points) && object(item.contributions) && Object.values(item.contributions).every(named) &&
    Array.isArray(item.issuedStages) && item.issuedStages.every(named));
}

function validOutfitSale(v: unknown, startDay: number, today: number) {
  if (!object(v) || Object.keys(v).length !== 3 || !count(v.day) || v.day < startDay || v.day > today) return false;
  const item = wardrobeOutfitItem(v.item);
  return !!item && v.value === wardrobeResaleValue(item);
}

function validAccount(v: unknown, market: ChapterMarket): v is Account {
  if (!object(v) || v.version !== 1 || v.seed !== market.seed || !count(v.startDay) ||
    !time(v.at, TIME.wakeMinute - 1) || !object(v.at) || !count(v.at.day) || v.at.day < v.startDay ||
    !integer(v.cash) || !integer(v.base) || !integer(v.flow) || !integer(v.livingPaidThrough) ||
    v.startDay > dateToEpochDay(market.entryDate) - dateToEpochDay(market.startDate) ||
    v.at.day > dateToEpochDay('9999-12-31') - dateToEpochDay(market.startDate) ||
    (v.employment !== undefined && !employmentState(v.employment)) ||
    (v.achievements !== undefined && !achievementState(v.achievements)) ||
    (v.retired !== undefined && typeof v.retired !== 'boolean') ||
    (v.lifeEventAge !== undefined && !count(v.lifeEventAge)) ||
    (v.lifeEventDays !== undefined && (!count(v.lifeEventDays) || v.lifeEventDays === 0)) ||
    (v.lifeCardLog !== undefined && (!/^life-v3:/.test(market.seed) || !validLifeCardLog(v.lifeCardLog))) ||
    typeof v.everBought !== 'boolean' || !count(v.resets) || !object(v.holdings)) return false;
  const holdings = Object.entries(v.holdings).every(([id, h]) =>
    named(id) && object(h) && count(h.qty) && h.qty > 0 && finite(h.avg) && h.avg >= 0);
  const credit = v.credit;
  const recoveryMarket = isRecoveryLifeMarket(market);
  if (recoveryMarket) {
    if (!validRecoveryState(v.recovery)) return false;
    const last = v.recovery.lastConfirmed;
    if (last !== undefined && (last < v.startDay || last > v.at.day)) return false;
  } else if (v.recovery !== undefined) return false;
  return holdings && (credit === undefined || (object(credit) && count(credit.debt) &&
    integer(credit.paidThrough) && count(credit.interest) && (credit.short === undefined || count(credit.short)))) &&
    (v.realized === undefined || finite(v.realized)) &&
    (v.grossBase === undefined || (finite(v.grossBase) && v.grossBase >= 0)) &&
    Array.isArray(v.watch) && v.watch.every(named) && Array.isArray(v.recentLines) && v.recentLines.every(named) &&
    Array.isArray(v.ledger) && v.ledger.every(e => ledgerEntry(e) && (recoveryMarket ||
      (e.saved === undefined && e.kind !== 'recoveryAdjustment' && e.kind !== 'budgetWeek' && e.kind !== 'shopShift'))) && Array.isArray(v.days) && v.days.every(dayRecord) &&
    (v.firstBuyDay === undefined || count(v.firstBuyDay)) &&
    (v.firstDayDinner === undefined || typeof v.firstDayDinner === 'boolean') &&
    (v.firstWeekStories === undefined || typeof v.firstWeekStories === 'boolean') &&
    Array.isArray(v.cards) && v.cards.every(c => object(c) && named(c.key) && named(c.card) && count(c.day) &&
      finite(c.minute) && typeof c.pending === 'boolean' && (c.choice === undefined || count(c.choice)) &&
      (c.chosenDay === undefined || count(c.chosenDay)) && (c.stock === undefined || named(c.stock)) &&
      (c.missed === undefined || typeof c.missed === 'boolean')) &&
    (v.lunchBets === undefined || (Array.isArray(v.lunchBets) && v.lunchBets.every(validLunchBet))) &&
    (v.soldStockMates === undefined || (Array.isArray(v.soldStockMates) && v.soldStockMates.length <= 1 && v.soldStockMates.every(validSoldStockMate))) &&
    (v.lifeCards35 === undefined || v.lifeCards35 === true) &&
    (v.dawnShift === undefined || (count(v.dawnShift) && v.dawnShift >= v.startDay && v.dawnShift <= v.at.day)) &&
    (v.outfitSale === undefined || validOutfitSale(v.outfitSale, v.startDay, v.at.day)) &&
    (v.forks === undefined || (Array.isArray(v.forks) && v.forks.every(f => object(f) && named(f.id) && count(f.day) &&
      typeof f.pending === 'boolean' && (f.choice === undefined || f.choice === 'yes' || f.choice === 'no') &&
      (f.askAfter === undefined || integer(f.askAfter)))));
}

function validSettlement(v: unknown, chapter: ChapterSetup, life = false): v is Settlement {
  if (!object(v) || !date(v.date) || v.date < chapter.market.entryDate || !object(v.quote) ||
    (v.reason !== undefined && v.reason !== 'goal' && v.reason !== 'deadline') ||
    (v.annual !== undefined && (v.annual !== true || v.reason !== 'deadline' || !life)) ||
    (v.completedAt !== undefined && !count(v.completedAt))) return false;
  const q = v.quote;
  if (!time(q.at, TIME.wakeMinute) || q.target !== chapter.target || !integer(q.cashBefore) ||
    !integer(q.cashAfter) || (!life && q.cashAfter < chapter.target) || !count(q.proceeds) || !count(q.repaid) ||
    !finite(q.realized) || q.cashBefore + q.proceeds - q.repaid !== q.cashAfter || !Array.isArray(q.sales)) return false;
  let proceeds = 0;
  const stocks = new Set<string>();
  for (const s of q.sales) {
    if (!object(s) || !named(s.stock) || stocks.has(s.stock) || !count(s.qty) || s.qty === 0 ||
      !count(s.price) || !count(s.amount) || s.amount !== s.price * s.qty) return false;
    stocks.add(s.stock);
    proceeds += s.amount;
  }
  return proceeds === q.proceeds;
}

function validChoice(v: unknown): v is LifeChoice {
  return object(v) && named(v.id) && count(v.cost);
}

function freshAccount(a: Account, cash: number, market: ChapterMarket) {
  const firstDay = dateToEpochDay(market.entryDate);
  return a.cash === cash && a.base === cash && a.flow === 0 && a.at.day === a.startDay &&
    a.at.minute === TIME.wakeMinute - 1 && a.livingPaidThrough === firstDay - 1 &&
    Object.keys(a.holdings).length === 0 && debtOf(a) === 0 && a.ledger.length === 0 && a.days.length === 0;
}

function validOwnedWardrobe(value: unknown, age: number): value is readonly WardrobeShopItemId[] | undefined {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const owned = new Set(value);
  return owned.size === value.length && [...owned].every(id => {
    const item = wardrobeShopItem(id);
    return item !== undefined && item.age <= age;
  });
}

/**
 * 이번 장의 옷 사건(상점 구매, 사흘의 옷 길 판매·되사기)을 옷마다 차례로 따라가 지금 옷장과 맞춘다.
 * 구매·되사기는 얻고 판매는 내놓는다. 첫 사건이 판매면 장을 시작할 때 갖고 있던 옷이다.
 * 판매와 되사기는 중고로 올린 옷(`outfitSale`)에 한 번씩이고, 되사기는 판매 뒤에만 온다.
 */
function validWardrobeHistory(owned: readonly WardrobeShopItemId[], account: Account) {
  const events = new Map<WardrobeShopItemId, ('buy' | 'sell' | 'rebuy')[]>();
  for (const entry of account.ledger) {
    if (entry.kind !== 'wardrobePurchase' && entry.card !== THREE_DAYS_OUTFIT_CARD) continue;
    if (!entry.wardrobeItem) return false;
    const kind = entry.kind === 'wardrobePurchase' ? 'buy' : entry.amount > 0 ? 'sell' : 'rebuy';
    if (kind !== 'buy' && entry.wardrobeItem !== account.outfitSale?.item) return false;
    events.set(entry.wardrobeItem, [...events.get(entry.wardrobeItem) ?? [], kind]);
  }
  for (const [item, list] of events) {
    const sold = list.indexOf('sell');
    const rebought = list.indexOf('rebuy');
    if (sold !== list.lastIndexOf('sell') || rebought !== list.lastIndexOf('rebuy') ||
      (rebought >= 0 && rebought < sold) || (rebought >= 0 && sold < 0)) return false;
    let has = list[0] === 'sell';
    for (const kind of list) {
      if (kind === 'sell' ? !has : has) return false;
      has = kind !== 'sell';
    }
    if (has !== owned.includes(item)) return false;
  }
  return true;
}

/** DB 경계에서 장 순서, 선택 비용과 시작금, 대기 중인 정산 계좌도 함께 대조한다. */
export function isChapterProgress(v: unknown): v is ChapterProgress {
  if (!object(v) || v.version !== 1 || !named(v.runId) || !count(v.revision) || !count(v.chapter) ||
    (v.appearance !== undefined && !isStoredCharacterAppearance(v.appearance)) ||
    !integer(v.startCash) || (v.facts === undefined && v.startCash < 0) || !setup(v) ||
    !validOwnedWardrobe(v.ownedWardrobe, v.age) ||
    (v.wardrobe !== undefined && (!isWardrobe(v.wardrobe) || !canWearWardrobe(v.wardrobe, v.ownedWardrobe))) ||
    !validAccount(v.account, v.market) || !Array.isArray(v.history) ||
    v.chapter !== v.history.length + 1) return false;
  if (!validWardrobeHistory(v.ownedWardrobe ?? [], v.account)) return false;
  const life = v.facts !== undefined;
  if (life && (!Array.isArray(v.facts) || !v.facts.every(f => object(f) && named(f.id) && named(f.storyId) &&
    named(f.text) && date(f.date) && (f.personId === undefined || named(f.personId)) && count(f.age) && count(f.chapter) &&
    f.chapter >= 1 && f.chapter <= Number(v.chapter) && ['choice','activity','result'].includes(String(f.kind))) ||
    new Set(v.facts.map(f => f.id)).size !== v.facts.length)) return false;
  const minimumRevision = 3 * v.history.length + (v.phase === 'choice' ? 1 : v.phase === 'arrival' ? -1 : 0);
  if (v.revision < minimumRevision) return false;
  let previous: FinishedChapter | undefined;
  for (const [index, h] of v.history.entries()) {
    if (!object(h) || !setup(h) || h.chapter !== index + 1 || !integer(h.startCash) || (!life && h.startCash < 0) ||
      !validChoice(h.choice) || !validSettlement(h, h, life) || (h.choice.cost > 0 && h.choice.cost > h.quote.cashAfter) ||
      (h.realized !== undefined && !finite(h.realized))) return false;
    if (previous && !follows(previous, h, h.startCash)) return false;
    previous = { ...h, chapter: index + 1, startCash: h.startCash, choice: h.choice };
  }
  if (previous && !follows(previous, v, v.startCash)) return false;
  if (v.phase === 'choice') {
    const s = v.settlement;
    return validSettlement(s, v, life) && s.quote.cashAfter === v.account.cash &&
      s.quote.at.day === v.account.at.day && s.quote.at.minute === v.account.at.minute &&
      Object.keys(v.account.holdings).length === 0 && debtOf(v.account) === 0;
  }
  if (v.phase === 'prologue' || v.phase === 'appearance') {
    return v.chapter === 1 && v.revision === (v.phase === 'prologue' ? 0 : 1) &&
      v.appearance === undefined && v.wardrobe === undefined && v.settlement === undefined &&
      freshAccount(v.account, v.startCash, v.market);
  }
  return v.settlement === undefined && (v.phase === 'playing' ||
    (v.phase === 'arrival' && previous !== undefined && freshAccount(v.account, v.startCash, v.market)));
}

/** 구형 옷차림을 읽을 때만 보완한다. 판의 커서와 저장된 원본은 그대로 둔다. */
export function restoreChapterProgress(value: unknown): ChapterProgress | undefined {
  if (object(value) && value.wardrobe !== undefined && !isWardrobe(value.wardrobe)) {
    const wardrobe = restoreWardrobe(value.wardrobe);
    if (!wardrobe) return;
    value = { ...value, wardrobe };
  }
  if (isChapterProgress(value)) return value;
}

function follows(previous: FinishedChapter, next: ChapterSetup, startCash: number) {
  if (isRecoveryLifeMarket(previous.market) || isRecoveryLifeMarket(next.market)) {
    const expected = nextLifeMarket(previous.market, previous.chapter);
    if (!expected || !sameMarket(expected, next.market)) return false;
  }
  return next.age > previous.age && next.market.entryDate > previous.date &&
    startCash === previous.quote.cashAfter - previous.choice.cost;
}

export function createChapterProgress(runId: string, first: ChapterSetup, account: Account): ChapterProgress {
  const { age, target, market } = first;
  initializeRecovery(account, market);
  const progress = { age, target, market, version: 1, runId, revision: 0, chapter: 1, phase: 'playing',
    startCash: account.cash, account, history: [] } as const;
  if (!isChapterProgress(progress)) throw new Error('Invalid first chapter');
  return structuredClone(progress);
}

/** 호출부가 식별자에 맞는 시장 자료를 불러온 뒤 전달한다. */
export interface ChapterWorld {
  world: GameWorld;
  dataVersion: string;
}

function matchesMarket(account: Account, market: ChapterMarket, { world, dataVersion }: ChapterWorld) {
  return market.seed === world.seed && market.dataVersion === dataVersion &&
    market.startDate === world.calendar.dateOf(0) && world.calendar.indexOf(market.entryDate) === account.startDay;
}

function settlementAccount(progress: ChapterProgress, market: ChapterWorld) {
  if (progress.phase !== 'playing') return { ok: false, reason: 'wrongPhase' } as const;
  if (!matchesMarket(progress.account, progress.market, market)) {
    return { ok: false, reason: 'wrongMarket' } as const;
  }
  const account = progress.account.realized === undefined
    ? { ...progress.account, realized: realizedFromLedger(progress.account) }
    : progress.account;
  return { ok: true, account } as const;
}

function settlementTerms(progress: ChapterProgress, at: GameTime, calendar: Calendar) {
  if (!progress.facts) return { ok: true, at, deadline: false } as const;
  const cutoff = chapterDeadline(calendar, progress.account.startDay);
  const untilCutoff = compareTime(cutoff, at);
  if (!Number.isFinite(untilCutoff)) return { ok: false, reason: 'invalidTime' } as const;
  if (untilCutoff > 0) return { ok: false, reason: 'beforeDeadline' } as const;
  // 기한 도입 전 계좌에만 기한을 넘긴 체결이 존재한다.
  const final = compareTime(progress.account.at, cutoff) > 0 ? progress.account.at : cutoff;
  return { ok: true, at: final, deadline: true } as const;
}

export function chapterStatus(progress: ChapterProgress, market: ChapterWorld, at: GameTime) {
  const ready = settlementAccount(progress, market);
  if (!ready.ok) return ready;
  const terms = settlementTerms(progress, at, market.world.calendar);
  if (!terms.ok) return terms;
  return chapterSettlementStatus(ready.account, market.world, terms.at, progress.target, sellForChapterTransition, terms.deadline);
}

export function advanceChapter(progress: ChapterProgress, market: ChapterWorld, at: GameTime) {
  const ready = settlementAccount(progress, market);
  if (!ready.ok) return ready;
  const terms = settlementTerms(progress, at, market.world.calendar);
  if (!terms.ok) return terms;
  const result = prepareChapterSettlement(ready.account, market.world, terms.at, progress.target, sellForChapterTransition, terms.deadline);
  if (!result.ok) return result;
  const next: ChapterProgress = { ...progress, revision: progress.revision + 1, phase: 'choice',
    account: result.account, settlement: { ...(terms.deadline ? { reason: 'deadline' as const, annual: true as const } : {}),
      date: market.world.calendar.dateOf(terms.at.day), quote: result.quote } };
  if (!isChapterProgress(next)) return { ok: false, reason: 'invalidProgress' } as const;
  return { ok: true, next } as const;
}

/** 호출부가 승인된 선택에 맞는 새 시장·생활 상태를 갖춘 계좌를 만든다. 장 사이에는 sync를 하지 않는다. */
export function chooseChapterLife(progress: ChapterProgress, choice: LifeChoice,
  initialize: (startCash: number) => ChapterSetup & ChapterWorld & { account: Account }) {
  if (progress.phase !== 'choice') return { ok: false, reason: 'wrongPhase' } as const;
  if (!validChoice(choice)) return { ok: false, reason: 'invalidChoice' } as const;
  const startCash = progress.account.cash - choice.cost;
  if (startCash < 0 && (!progress.facts || choice.cost > 0)) return { ok: false, reason: 'insufficientCash' } as const;
  try {
    const incoming = initialize(startCash);
    initializeRecovery(incoming.account, incoming.market, progress.account);
    if (!setup(incoming) || !validAccount(incoming.account, incoming.market) || !freshAccount(incoming.account, startCash, incoming.market) ||
      !matchesMarket(incoming.account, incoming.market, incoming)) {
      return { ok: false, reason: 'invalidNextChapter' } as const;
    }
    const finished: FinishedChapter = { chapter: progress.chapter, startCash: progress.startCash, age: progress.age,
      market: progress.market, target: progress.target, ...progress.settlement, choice: { ...choice },
      realized: (progress.account.realized ?? realizedFromLedger(progress.account)) - (progress.account.credit?.interest ?? 0) };
    const next: ChapterProgress = { version: 1, runId: progress.runId, revision: progress.revision + 1,
      chapter: progress.chapter + 1, phase: 'arrival', age: incoming.age, target: incoming.target,
      market: incoming.market, account: incoming.account, startCash, facts: progress.facts,
      appearance: progress.appearance, wardrobe: progress.wardrobe, ownedWardrobe: progress.ownedWardrobe,
      verification: progress.verification, history: [...progress.history, finished] };
    if (!isChapterProgress(next)) return { ok: false, reason: 'invalidNextChapter' } as const;
    return { ok: true, next: structuredClone(next), opened: { world: incoming.world, dataVersion: incoming.dataVersion } } as const;
  } catch {
    return { ok: false, reason: 'invalidNextChapter' } as const;
  }
}

export function startArrivedChapter(progress: ChapterProgress) {
  if (progress.phase !== 'arrival') return { ok: false, reason: 'wrongPhase' } as const;
  const next: ChapterProgress = { ...progress, phase: 'playing', revision: progress.revision + 1 };
  if (!isChapterProgress(next)) return { ok: false, reason: 'invalidProgress' } as const;
  return { ok: true, next } as const;
}

/** 매매·시간 진행을 적용한 계좌 복사본도 다른 전환과 같은 커서로 저장한다. */
export function updatePlayingAccount(progress: ChapterProgress, account: Account) {
  if (progress.phase !== 'playing') return { ok: false, reason: 'wrongPhase' } as const;
  if (!validAccount(account, progress.market) || account.startDay !== progress.account.startDay ||
    compareTime(account.at, progress.account.at) < 0) return { ok: false, reason: 'invalidProgress' } as const;
  const next: ChapterProgress = { ...progress, account: structuredClone(account), revision: progress.revision + 1 };
  if (!isChapterProgress(next)) return { ok: false, reason: 'invalidProgress' } as const;
  return { ok: true, next } as const;
}
