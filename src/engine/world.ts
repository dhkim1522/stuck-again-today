// 세계: (시드, 게임 시각) → 주가·뉴스.
//
// 하루씩 차례로 계산하며, 매일 아침의 상태를 기억해 둔다. 그래서
// - 같은 시드면 누가 언제 계산해도 같은 날 같은 주가가 나온다.
// - 접속하지 않은 동안의 날들은 한꺼번에 빠르게 다시 계산한다.
// - 이미 계산한 날은 그날 아침 상태에서 바로 다시 만든다.

import { HOLIDAYS } from '../data/holidays.ts';
import { STOCKS, type StockDef } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { Calendar, dateToEpochDay } from './calendar.ts';
import type { GameTime } from './clock.ts';
import { chapterDelisting, isDelisted, isDelistingMarketSeed, opensWithDelistingBulletin } from './delisting.ts';
import {
  BAR_DURATION_MINUTES,
  MINUTES_PER_DAY,
  cloneMarketState,
  initialMarketState,
  simulateDay,
  type DayContext,
  type MarketDay,
  type MarketState,
  type ScheduledImpulse,
  type StockDay,
} from './market.ts';

/** 이벤트 엔진이 지키는 약속. 매일 아침 그날 일어날 일(주가 충격과 뉴스)을 정한다 */
export interface EventSource<S, N> {
  initial(): S;
  /** state를 고쳐 다음 날로 넘길 상태로 만들고, 오늘의 충격과 뉴스를 돌려준다 */
  planDay(state: S, ctx: PlanContext): { impulses: ScheduledImpulse[]; news: N[] };
  /**
   * 그날 주가를 계산한 뒤에 붙는 소식(주가는 바꾸지 않는다. 세력 소식 등). before는 그날 아침 시장 상태.
   * 오늘의 뉴스 전체(planDay의 것 포함)를 돌려준다. state를 고치면 다음 날로 넘어간다
   */
  afterDay?(state: S, ctx: PlanContext, day: MarketDay, before: MarketState, news: N[]): N[];
}

export interface PlanContext {
  seed: string;
  day: number;
  date: string;
  /** 직전 거래일 뒤로 쉰 날들의 날짜 (주말·공휴일). 그사이 일어난 일도 오늘 아침에 정한다 */
  closedDates: string[];
  stocks: StockDef[];
}

/** 아무 일도 일어나지 않는 세계 (이벤트 없이 주가 모델만 볼 때) */
export const NO_EVENTS: EventSource<null, never> = {
  initial: () => null,
  planDay: () => ({ impulses: [], news: [] }),
};

interface DayStart<S> {
  market: MarketState;
  story: S;
}

/** 거래일 아침 상태 하나 (미리 계산해 두는 것) */
export interface Checkpoint<S> extends DayStart<S> {
  day: number;
}

export interface WorldDay<N> extends MarketDay {
  day: number;
  date: string;
  news: N[];
  impulses: ScheduledImpulse[];
}

export type DailyStockPrices = Pick<StockDay, 'open' | 'high' | 'low' | 'close'>;
/** 월봉 12개를 조회할 때 필요한 최근 거래일의 요약을 남긴다. */
export const DAILY_PRICE_HISTORY_LIMIT = 300;

export interface WorldOptions<S, N> {
  seed: string;
  stocks?: StockDef[];
  calendar?: Calendar;
  events?: EventSource<S, N>;
  balance?: DayContext['balance'];
  seededMoodScale?: (day: number) => number;
}

export class World<S = null, N = never> {
  readonly seed: string;
  readonly stocks: StockDef[];
  readonly calendar: Calendar;
  private readonly events: EventSource<S, N>;
  private readonly seededMoodScale: WorldOptions<S, N>['seededMoodScale'];
  private readonly balance: DayContext['balance'];
  /** n번째 거래일 아침 상태 (계산했거나 미리 받아 둔 날만) */
  private readonly starts = new Map<number, DayStart<S>>();
  /** 최근에 만든 날 몇 개 */
  private readonly recent = new Map<number, WorldDay<N>>();
  private readonly dailyPrices = new Map<number, Record<string, DailyStockPrices>>();

  constructor(opts: WorldOptions<S, N>) {
    this.seed = opts.seed;
    this.stocks = opts.stocks ?? STOCKS;
    this.calendar = opts.calendar ?? new Calendar(TIME.startDate, HOLIDAYS);
    this.events = (opts.events ?? NO_EVENTS) as EventSource<S, N>;
    this.balance = opts.balance;
    this.seededMoodScale = opts.seededMoodScale;
    this.starts.set(0, { market: initialMarketState(this.listedOn(this.calendar.dateOf(0))), story: this.events.initial() });
  }

  /** n번째 거래일 아침 상태를 알 때까지, 아는 가장 가까운 앞날부터 하루씩 돌린다 */
  private reach(n: number): DayStart<S> {
    let k = n;
    while (!this.starts.has(k)) k--;
    for (; k < n; k++) this.runDay(k, true);
    return this.starts.get(n)!;
  }

  /**
   * 미리 계산해 둔 아침 상태 (배포할 때 만든 것이나 브라우저에 남겨 둔 것). 늦게 시작한 플레이어가
   * 세계 첫날부터 다시 계산하지 않게 한다. 같은 시드·같은 자료로 만든 것만 넣어야 한다.
   */
  addCheckpoints(list: Checkpoint<S>[]): void {
    for (const c of list) if (!this.starts.has(c.day)) this.starts.set(c.day, structuredClone({ market: c.market, story: c.story }));
  }

  /** n번째 거래일 아침 상태 (JSON으로 저장할 수 있다) */
  checkpoint(n: number): Checkpoint<S> {
    const s = this.reach(n);
    return structuredClone({ day: n, market: s.market, story: s.story });
  }

  /** n번째 거래일 아침의 이야기 상태 (진행 중인 이벤트 등). 복사본 */
  storyAt(n: number): S {
    return structuredClone(this.reach(n).story);
  }

  /** 그날 한 번이라도 거래할 수 있는 종목 */
  listedOn(date: string): StockDef[] {
    if (!isDelistingMarketSeed(this.seed)) return this.listedAt(date);
    const day = this.calendar.indexOf(date);
    if (day >= 0) return this.listedAt(date, day);
    let next = Math.max(this.calendar.startEpochDay, dateToEpochDay(date));
    while (!this.calendar.isTradingEpochDay(next)) next++;
    let index = 0;
    while (this.calendar.epochDayOf(index) < next) index++;
    return this.listedAt(date, index);
  }

  private listedAt(date: string, day?: number): StockDef[] {
    return this.stocks.filter(s => (!s.since || s.since <= date) &&
      (day === undefined || !isDelisted(this.seed, s.id, { day, minute: TIME.wakeMinute })));
  }

  /** n번째 거래일 하루치 (1분 단위 주가 포함). 아직 상장 전인 종목은 들어 있지 않다 */
  day(n: number): WorldDay<N> {
    const hit = this.recent.get(n);
    if (hit) return hit;
    this.reach(n);
    const result = this.runDay(n, !!this.seededMoodScale);
    this.recent.set(n, result);
    if (this.recent.size > 8) this.recent.delete(this.recent.keys().next().value!);
    return result;
  }

  /** 가까운 아침 상태에서 재현할 수 있는 날만 읽는다. */
  dayIfReachable(n: number, maxReplayDays: number): WorldDay<N> | undefined {
    const earliest = Math.max(0, n - maxReplayDays);
    for (let start = n; start >= earliest; start--) {
      if (this.starts.has(start)) return this.day(n);
    }
  }

  /** 이미 계산한 거래일 요약. 조회만 요청하면 오래된 시장을 다시 재생하지 않는다. */
  stockDayPrices(n: number, simulate = false): Readonly<Record<string, DailyStockPrices>> | undefined {
    const summary = this.dailyPrices.get(n);
    if (summary || !simulate) return summary;
    const { stocks } = this.day(n);
    return this.rememberDailyPrices(n, stocks);
  }

  private rememberDailyPrices(n: number, stocks: MarketDay['stocks']) {
    const cached = this.dailyPrices.get(n);
    if (cached) return cached;
    const summary: Record<string, DailyStockPrices> = {};
    for (const [id, { open, high, low, close }] of Object.entries(stocks)) {
      summary[id] = { open, high, low, close };
    }
    this.dailyPrices.set(n, summary);
    if (this.dailyPrices.size > DAILY_PRICE_HISTORY_LIMIT) this.dailyPrices.delete(this.dailyPrices.keys().next().value!);
    return summary;
  }

  /** n번째 거래일 아침 상태에서 하루를 돌린다. record면 다음 날 아침 상태를 기억한다 */
  private runDay(n: number, record: boolean): WorldDay<N> {
    const start = this.starts.get(n)!;
    const market = cloneMarketState(start.market);
    const story = structuredClone(start.story);
    const closed = this.calendar.closedDaysBefore(n);
    const date = this.calendar.dateOf(n);
    const listed = this.listedAt(date, n);
    const ctx: PlanContext = {
      seed: this.seed,
      day: n,
      date,
      closedDates: closed.map((d) => new Date(d * 86_400_000).toISOString().slice(0, 10)),
      stocks: listed,
    };
    const plan = this.events.planDay(story, ctx);
    const md = simulateDay(market, {
      seed: this.seed,
      day: n,
      closedDays: n === 0 ? -1 : closed.length,
      stocks: listed,
      impulses: plan.impulses,
      balance: this.balance && this.seededMoodScale ? { ...this.balance, seededMarketMoodScale: this.seededMoodScale(n) } : this.balance,
    });
    const news = this.events.afterDay ? this.events.afterDay(story, ctx, md, start.market, plan.news) : plan.news;
    this.rememberDailyPrices(n, md.stocks);
    if (record && !this.starts.has(n + 1)) {
      const delisting = chapterDelisting(this.seed);
      if (delisting?.outcome === 'exit' && delisting.exitDay === n) delete market.stocks[delisting.stock];
      this.starts.set(n + 1, { market, story });
    }
    return { ...md, day: n, date, news, impulses: plan.impulses };
  }

  /** 게임 시각의 체결가. 장이 열리기 전이면 전날 마지막 가격, 끝난 뒤면 20:00 가격 */
  price(stockId: string, t: GameTime): number {
    if (isDelisted(this.seed, stockId, t)) return 0;
    if (opensWithDelistingBulletin(this.seed, stockId, t)) return this.day(t.day).stocks[stockId]!.open;
    const idx = Math.floor(t.minute - TIME.preOpen) - BAR_DURATION_MINUTES;
    if (idx < 0) {
      if (t.day === 0) return this.stocks.find((s) => s.id === stockId)!.price;
      return this.day(t.day - 1).stocks[stockId]!.close;
    }
    return this.day(t.day).stocks[stockId]!.prices[Math.min(idx, MINUTES_PER_DAY - 1)]!;
  }
}
