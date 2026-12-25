import type { SectorId } from '../data/sectors.ts';
import { REGIME_TIMING } from '../data/lifeRegimes.ts';
import { EVENTS, type EventTemplate } from '../data/events.ts';
import { lifeV3EventsFor } from '../data/lifeV3/rules.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from '../data/firstLifeMarketEvents.ts';
import { CHAPTER_VOLATILITY } from '../data/chapterVolatility.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { lifeMarketSeriesEvents, seededMarketVersion } from '../data/lifeMarkets.ts';
import { Calendar, dateToEpochDay, epochDayToDate } from './calendar.ts';
import type { ChapterMarket, ChapterWorld } from './chapterProgress.ts';
import { chapterMarketVersion, firstLifeMarketVersion, lifeMarketSeriesVersion } from './checkpoints.ts';
import { isDelistingMarketSeed } from './delisting.ts';
import { delistingCompanyReservation, withDelistingEvents } from './delistingEvents.ts';
import { proofRoomCompanyReservation, withProofRoomEvents } from './proofRoomEvents.ts';
import { withLifeV3News } from './lifeV3News.ts';
import { createEventSource, type EventState } from './events.ts';
import { attachHistory, HISTORY_DAYS, sampleStocks, type HistoryDay, type MarketHistory } from './marketHistory.ts';
import { World, type Checkpoint } from './world.ts';

export interface ChapterCheckpoints {
  dataVersion: string;
  entryDate: string;
  list: Checkpoint<EventState>[];
  history?: MarketHistory;
}

function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || epochDayToDate(dateToEpochDay(date)) !== date) {
    throw new RangeError(`Invalid market date: ${date}`);
  }
}

function checkpointDays(entryDay: number) {
  return entryDay === 0 ? [0] : [entryDay - 1, entryDay];
}

function resolveChapterMarket(market: ChapterMarket, holidays: typeof HOLIDAYS) {
  const { seed, startDate, entryDate, dataVersion } = market;
  checkDate(startDate);
  checkDate(entryDate);
  const series = lifeMarketSeriesEvents(market);
  const seeded = !!seededMarketVersion(seed);
  if (seeded && (!series || (holidays !== HOLIDAYS && JSON.stringify(holidays) !== JSON.stringify(HOLIDAYS)))) {
    throw new Error('Chapter market data version mismatch');
  }
  const effectiveHolidays = series?.closures.length ? [...holidays, ...series.closures] : holidays;
  for (const holiday of effectiveHolidays) checkDate(holiday.date);
  const legacyAi = !series && seed === FIRST_CHAPTER.seed && startDate === FIRST_CHAPTER.startDate &&
    dataVersion === firstLifeMarketVersion(holidays);
  const scheduled = series ?? (legacyAi ? FIRST_LIFE_MARKET_EVENTS : undefined);
  const balanced = !!scheduled || dataVersion === chapterMarketVersion(seed, startDate, holidays, true);
  if ((series && !seeded && holidays !== HOLIDAYS && dataVersion !== lifeMarketSeriesVersion(seed, startDate, holidays, series)) ||
      (!balanced && dataVersion !== chapterMarketVersion(seed, startDate, holidays))) {
    throw new Error('Chapter market data version mismatch');
  }

  const calendar = new Calendar(startDate, effectiveHolidays, seeded ? seed : undefined);
  if (calendar.dateOf(0) !== startDate) throw new RangeError('Market start date is closed');
  const entryDay = calendar.indexOf(entryDate);
  if (entryDay < 0) throw new RangeError('Chapter entry date must be a market trading day');
  const windows = seeded ? series!.schedule.filter(item => item.template.startsWith('life-regime-')).map(item => {
    const template = series!.templates.find(t => t.id === item.template)!;
    const stage = template.stages.report!;
    const start = calendar.indexOf(item.date);
    return { start, end: start + template.days, strength: stage.impact!, impact: stage.impactOverride!,
      flat: item.template === 'life-regime-flat' };
  }) : [];
  const activeWindow = (day: number) => windows.find(w => day >= w.start && day < w.end);
  const sectorOutlook = (day: number, sector: SectorId) => {
    const window = activeWindow(day);
    return window ? window.strength * ((window.impact.market ?? 0) + (window.impact.sectors?.[sector] ?? 0)) : 0;
  };
  const seededMoodScale = (day: number) => {
    const window = activeWindow(day);
    return window?.flat ? REGIME_TIMING.flatMoodScale / window.strength : 1;
  };
  return { calendar, entryDay, balanced, scheduled, seeded, sectorOutlook, seededMoodScale, stockMoodHalfLife: series?.stockMoodHalfLife };
}

/** 녹화한 시장도 실제 플레이와 동일한 버전의 거래일을 사용한다. */
export function chapterMarketCalendar(market: ChapterMarket): Calendar {
  return resolveChapterMarket(market, HOLIDAYS).calendar;
}

/**
 * 저장한 장의 설정과 현재 자료가 일치할 때만 거래에 쓸 세계를 연다.
 * baseTemplates는 v3 규칙 후보를 재는 측정 도구만 넘긴다. 게임은 시장 버전의 사건 목록을 쓴다.
 */
export function openChapterMarket(market: ChapterMarket, holidays = HOLIDAYS, saved?: ChapterCheckpoints, baseTemplates?: readonly EventTemplate[]) {
  const { dataVersion } = market;
  const { calendar, entryDay, balanced, scheduled, seeded, sectorOutlook, seededMoodScale, stockMoodHalfLife } = resolveChapterMarket(market, holidays);
  const balance = stockMoodHalfLife === undefined ? CHAPTER_VOLATILITY : { ...CHAPTER_VOLATILITY, stockMoodHalfLife };
  const delisting = isDelistingMarketSeed(market.seed);
  const v3 = seededMarketVersion(market.seed) === '3';
  const base = baseTemplates ?? (v3 ? lifeV3EventsFor(market.seed) : EVENTS);
  const templates = delisting ? base.filter(event => event.id !== 'delisting') : base;
  const delistingReserved = delisting ? delistingCompanyReservation(market.seed) : undefined;
  // life-v3 29세 장의 인증방 종목은 앞뒤로 다른 기업 사건을 받지 않는다
  const proofReserved = seeded ? proofRoomCompanyReservation(market.seed, calendar) : undefined;
  const reserved = proofReserved && delistingReserved
    ? (day: number, stock: string) => delistingReserved(day, stock) || proofReserved(day, stock)
    : delistingReserved ?? proofReserved;
  const events = scheduled
    ? createEventSource([...templates, ...scheduled.templates], 'barClose', true, scheduled.schedule,
      seeded ? sectorOutlook : undefined, reserved)
    : createEventSource(undefined, 'barClose', balanced);
  const withDelisting = delisting ? withDelistingEvents(events, calendar, market.seed) : events;
  const withProofRoom = seeded ? withProofRoomEvents(withDelisting, calendar, market.seed) : withDelisting;
  const world = new World({
    seed: market.seed, calendar,
    // life-v3는 주가를 계산한 뒤 기사 글만 시세에 맞춰 다시 고른다
    events: v3 ? withLifeV3News(withProofRoom, templates) : withProofRoom,
    balance: seeded ? { ...balance, seeded } : balanced ? balance : undefined,
    ...(seeded && { seededMoodScale }),
  });
  if (saved) {
    const days = checkpointDays(entryDay);
    if (saved.dataVersion !== dataVersion || saved.entryDate !== market.entryDate ||
      saved.list.length !== days.length || !days.every((day, i) => saved.list[i]?.day === day)) {
      throw new Error('Chapter checkpoint mismatch');
    }
    world.addCheckpoints(saved.list);
    if (saved.history !== undefined) attachHistory(world, dataVersion, entryDay, saved.history);
  }
  return { world, dataVersion, entryDay } satisfies ChapterWorld & { entryDay: number };
}

/** 배포 자료를 만들 때 호출한다. 개장 전 가격은 전 거래일의 애프터장 마감가를 쓴다. */
export function prepareChapterCheckpoints(market: ChapterMarket, holidays = HOLIDAYS): ChapterCheckpoints {
  const { world, entryDay, dataVersion } = openChapterMarket(market, holidays);
  const list = checkpointDays(entryDay).map(day => world.checkpoint(day));
  const firstDay = Math.max(0, entryDay - HISTORY_DAYS);
  const days: HistoryDay[] = [];
  for (let n = firstDay; n < entryDay; n++) {
    const { date, stocks, news } = world.day(n);
    days.push({ date, news, stocks: sampleStocks(stocks) });
  }
  const entryDate = market.entryDate;
  return { dataVersion, entryDate, list, history: { format: 2, dataVersion, entryDate, firstDay, days } };
}
