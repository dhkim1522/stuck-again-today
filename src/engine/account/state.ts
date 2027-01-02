import type { EmploymentState } from '../employment.ts';
import type { AchievementState } from '../achievements.ts';
import type { WardrobeShopItemId } from '../../data/wardrobeShop.ts';
import type { DailyFlag } from '../../data/dailyLines.ts';
import { MONEY } from '../../data/money.ts';
import { playerStart, type GameTime } from '../clock.ts';
import type { EventState, NewsItem } from '../events.ts';
import type { World } from '../world.ts';

export type GameWorld = World<EventState, NewsItem>;

export interface Holding {
  qty: number;
  /** 평균 매수 단가 */
  avg: number;
}

/** 뜬 갈림길 하나 */
export interface ForkShown {
  id: string;
  /** 뜬 거래일 */
  day: number;
  /** 아직 고르지 않았다 */
  pending: boolean;
  choice?: 'yes' | 'no';
  /** "아직"을 골랐으면 이 날(epoch day) 아침부터 다시 물을 수 있다 */
  askAfter?: number;
}

/**
 * gift: 받은 주식(친구가 시작했을 때 1주, 현금은 그대로), lottery: 초대 복권 당첨금 (V3-3)
 * borrow·repay·interest: 신용(빚투)으로 빌린 돈, 갚은 돈, 빌린 돈에 붙은 이자 (debt 칸에 빌린 돈의 증감)
 */
export type LedgerKind = 'buy' | 'sell' | 'delisting' | 'living' | 'salary' | 'rent' | 'card' | 'fork' | 'reset' | 'gift' | 'lottery' | 'borrow' | 'repay' | 'interest' | 'race' | 'designatedDrive' | 'wardrobePurchase' | 'shopShift' | 'budgetWeek' | 'recoveryAdjustment'
  /** 희망퇴직 위로금과 특별 상여(이야기 7) */
  | 'severance' | 'bonus';

export interface LedgerEntry {
  day: number;
  minute: number;
  kind: LedgerKind;
  /** 현금 증감 (원) */
  amount: number;
  stock?: string;
  qty?: number;
  price?: number;
  card?: string;
  note?: string;
  saved?: number;
  startMinute?: number;
  elapsedMs?: number;
  wardrobeItem?: WardrobeShopItemId;
  /** 매도·상장폐지 정산의 실현 손익 (원). 이 칸이 생기기 전 매도 기록에는 없다 */
  pnl?: number;
  /** 신용: 빌린 돈의 증감 (원. 빌림·이자 +, 갚음 −) */
  debt?: number;
  /** 매도: 반대매매로 강제로 팔렸다 */
  forced?: boolean;
}

/** 신용(빚투): 증권 계좌에 빌린 돈 하나 (기획서 7장, 수치 src/data/money.ts CREDIT) */
export interface Credit {
  /** 빌린 돈 (원, 붙은 이자 포함) */
  debt: number;
  /** 이자를 이날(epoch day)까지 붙였다 */
  paidThrough: number;
  /** 지금까지 붙은 이자 합 (누적 수익에서 뺀다) */
  interest: number;
  /** 결산 때 담보 부족이었던 거래일. 다음 거래일 08:00에 다시 보고 반대매매한다 */
  short?: number;
}

export interface CardShown {
  /** 날짜:카드 */
  key: string;
  card: string;
  day: number;
  minute: number;
  /** tip 카드처럼 종목이 들어가는 카드 */
  stock?: string;
  /** 고른 선택지 (고르는 카드). 아직 안 골랐으면 없음 */
  choice?: number;
  /** 첫 주 이야기에서 직접 고른 거래일. 옛 기록은 처음 카드가 나온 날을 쓴다. */
  chosenDay?: number;
  /** 아직 고르지 않았다 */
  pending: boolean;
  /** 그날 고르지 못하고 지나가 저절로 정해졌다 (missCards) */
  missed?: boolean;
}

export interface DayRecord {
  day: number;
  date: string;
  /** 전날 결산(또는 시작) 때 총자산 */
  before: number;
  /** 오늘 20:00 총자산 */
  total: number;
  cash: number;
  /** 매매가 아닌 돈의 드나듦 (월급, 생활비, 카드 등) */
  cashFlow: number;
  /** 오늘 손익 (원) = 총자산 변화 - 매매 아닌 드나듦 */
  pnl: number;
  /** 오늘 손익률 (0.03 = +3%) */
  pnlRate: number;
  flags: DailyFlag[];
  lossStreak: number;
  winStreak: number;
  /** 오늘의 한 줄 */
  line: string;
  lineRule: string;
  /** 전 거래일에 직접 고른 생활 선택의 후속 이야기 */
  lifeFollowUp?: string;
  /** 20:00 보유 종목 (수량, 그날 등락률) */
  holdings: { stock: string; qty: number; close: number; change: number }[];
  /** 신용: 20:00 빌린 돈, 담보 비율, 그날 붙은 이자, 담보 부족(다음 거래일 08:00 반대매매). 빌린 돈도 이자도 없던 날은 없음 */
  credit?: { debt: number; ratio: number; interest: number; short: boolean };
}

export interface Account {
  recovery?: import('../recovery.ts').RecoveryState;
  retired?: boolean;
  employment?: EmploymentState;
  achievements?: AchievementState;
  /** 이 장의 2.0 생활 카드 배치 기준. */
  lifeEventAge?: number;
  /** 이 장에서 생활 카드가 배치되는 거래일 수. */
  lifeEventDays?: number;
  /** 새 판(life-v3)의 생활 카드 기록. 기존 판에는 없다 */
  lifeCardLog?: import('./lifeCardLog.ts').LifeCardLog;
  version: 1;
  seed: string;
  /** 처음 시작한 거래일 번호 */
  startDay: number;
  /** 이 계좌를 만든 첫날 18:30에 동기의 저녁 약속이 있다 */
  firstDayDinner?: boolean;
  /** 처음 시작한 첫 주에는 정해진 날의 생활 선택이 다음 거래일로 이어진다 */
  firstWeekStories?: boolean;
  cash: number;
  holdings: Record<string, Holding>;
  watch: string[];
  ledger: LedgerEntry[];
  /** 여기까지 정산했다 */
  at: GameTime;
  /** 생활비를 낸 마지막 날 (epoch day) */
  livingPaidThrough: number;
  /** 전날 결산 총자산 */
  base: number;
  /** 전날 결산 뒤 매매 아닌 드나듦 */
  flow: number;
  /**
   * 새 이야기 시장에서 오늘 손익률의 분모: 전날 결산 뒤 들고 있던 주식 평가액 + 남은 현금 (src/engine/account/valuation.ts `pnlBase`).
   * 빚으로 산 주식이 있으면 총자산(base)이 작아져 손익률이 −100% 아래로 내려가서 따로 둔다. 옛 판과 옛 저장은 없음
   */
  grossBase?: number;
  days: DayRecord[];
  cards: CardShown[];
  recentLines: string[];
  everBought: boolean;
  /** 처음 매수한 거래일 (오늘의 한 줄 firstBuy. 장부를 덜어 내도 남는다). 산 적 없으면 없음 */
  firstBuyDay?: number;
  /** 옛 저장과 클라우드 기록 비교의 호환을 위해 보존하는 값 */
  resets: number;
  /** 갈림길(src/data/milestones.ts): 뜬 것과 고른 것 */
  forks?: ForkShown[];
  /** 지금까지 판 손익 합 (매도 값 − 평균 매수 단가 × 수량). 장부를 덜어 내도 남는다 */
  realized?: number;
  /** 신용(빚투). 빌린 적이 없으면 없음 */
  credit?: Credit;
  /** 이야기 1 「점심 내기」: 이 장에 열린 날마다 한 줄 (src/engine/lunchBet.ts). 연 적이 없으면 없음 */
  lunchBets?: import('../lunchBet.ts').LunchBet[];
  /** 판 종목을 동기가 산다(29세, `soldStockMate.ts`). 새로 시작한 판에만 `[]`로 두고, 첫 매도 한 줄만 적는다 */
  soldStockMates?: import('../soldStockMate.ts').SoldStockMate[];
  /** 35세 생활 카드 20장(#356, `FROM_35_NEW`)을 후보에 넣는 판. 새로 시작한 판에만 두고 다음 나이로 넘긴다. 옛 판은 없어 추첨 순서가 그대로다 */
  lifeCards35?: true;
  /** 이야기 2 「사흘」에서 새벽 일을 구한 거래일. 다음 거래일부터 사흘 아침에 일당이 든다 (src/engine/threeDays.ts) */
  dawnShift?: number;
  /**
   * 이야기 2 「사흘」에서 중고로 올린 옷(item), 판 값(value), 올린 거래일(day). 판 것과 되산 것은 장부의 옷 카드 줄로 남는다
   * (src/engine/threeDays.ts `threeDaysOutfit`)
   */
  outfitSale?: { item: WardrobeShopItemId; value: number; day: number };
}

// ───────────────────────── 만들기·저장 ─────────────────────────

/** 새 계좌. realDate: 실제 오늘 날짜 'YYYY-MM-DD' (그날 아침부터 시작) */
export function newAccount(world: GameWorld, realDate: string): Account {
  const start = playerStart(world.calendar, realDate);
  return {
    version: 1,
    seed: world.seed,
    startDay: start.day,
    cash: MONEY.startCash,
    holdings: {},
    watch: [],
    ledger: [],
    at: { day: start.day, minute: MONEY.morningMinute - 1 },
    livingPaidThrough: world.calendar.epochDayOf(start.day) - 1,
    base: MONEY.startCash,
    flow: 0,
    days: [],
    cards: [],
    recentLines: [],
    everBought: false,
    resets: 0,
    realized: 0,
  };
}

export function saveAccount(a: Account): string {
  return JSON.stringify(a);
}

export function loadAccount(json: string): Account {
  const a = JSON.parse(json) as Account;
  if (a.version !== 1) throw new Error(`알 수 없는 저장 형식: ${String(a.version)}`);
  // firstBuyDay가 생기기 전 저장: 그때는 장부를 덜어 내지 않았으니 장부에서 찾는다
  if (a.firstBuyDay === undefined) {
    const days = a.ledger.filter((e) => e.kind === 'buy').map((e) => e.day);
    if (days.length) a.firstBuyDay = Math.min(...days);
  }
  if (a.realized === undefined) a.realized = realizedFromLedger(a);
  return a;
}

/**
 * realized가 생기기 전 저장: 마지막 reset 장부 항목 이후의 판 손익을 다시 센다.
 * 덜어 낸 장부라 산 기록이 없는 종목은 지금 가진 평균 단가로(그것도 없으면 판 값으로, 손익 0) 본다.
 */
export function realizedFromLedger(a: Account): number {
  const reset = a.ledger.map((e) => e.kind).lastIndexOf('reset');
  const pos = new Map<string, Holding>();
  let sum = 0;
  for (const e of a.ledger.slice(reset + 1)) {
    if (!e.stock || !e.qty || e.price === undefined) continue;
    const h = pos.get(e.stock) ?? { qty: 0, avg: 0 };
    if (e.kind === 'buy' || e.kind === 'gift') {
      h.avg = (h.avg * h.qty + e.price * e.qty) / (h.qty + e.qty);
      h.qty += e.qty;
    } else if (e.kind === 'delisting') {
      sum += e.pnl ?? -(h.avg * h.qty);
      h.qty = 0;
    } else if (e.kind === 'sell') {
      const avg = h.qty > 0 ? h.avg : (a.holdings[e.stock]?.avg ?? e.price);
      sum += (e.price - avg) * e.qty;
      h.qty = Math.max(0, h.qty - e.qty);
    }
    pos.set(e.stock, h);
  }
  return sum;
}

export function addFlow(a: Account, e: LedgerEntry): void {
  a.cash += e.amount;
  a.flow += e.amount;
  a.ledger.push(e);
}

export function toggleWatch(a: Account, stock: string): void {
  a.watch = a.watch.includes(stock) ? a.watch.filter((s) => s !== stock) : [...a.watch, stock];
}
