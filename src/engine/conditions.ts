// 오늘의 조건: (시드, 게임 시각, 내 계좌) → 장소, 시간대, 계절, 날씨, 특별한 날, 진행 중인 이벤트, 계좌 상태.
// 화면은 이 조건으로 장면을 고른다(기획서 7장 "장면은 조건이 붙은 목록"). 엔진은 그림을 다루지 않는다.
// 계좌 상태를 뺀 나머지는 같은 게임 시각이면 모든 플레이어에게 같다.

import {
  ACCOUNT_MOOD,
  PLACES,
  SEASONS,
  SLEEP_PLACE,
  SPECIAL_DAYS,
  TIMES_OF_DAY,
  WEATHER,
  type AccountMoodId,
  type PlaceId,
  type SeasonId,
  type SpecialRule,
  type TimeOfDayId,
  type WeatherId,
} from '../data/conditions.ts';
import { EVENTS, type EventLayer, type StageTag } from '../data/events.ts';
import { STORY_CLEAR_DATES, STORY_RAIN_DATES } from '../data/stories/index.ts';
import { FIRST_LIFE_MARKET_EVENTS } from '../data/firstLifeMarketEvents.ts';
import { LIFE_MARKET_SERIES_EVENTS } from '../data/lifeMarketSeriesEvents.ts';
import { LIFE_V3_EVENTS, LIFE_V3_ONLY_EVENTS } from '../data/lifeV3/rules.ts';
import { TIME } from '../data/time.ts';
import { Calendar, dateToEpochDay, epochDayToDate, weekday } from './calendar.ts';
import { sessionAt, type GameTime, type Session } from './clock.ts';
import type { EventState, NewsItem } from './events.ts';
import { fearGreedIndex, MINUTES_PER_DAY } from './market.ts';
import { Rng } from './rng.ts';
import { isNewStoryMarket } from './storyConditions.ts';
import type { World } from './world.ts';

export interface OngoingStory {
  story: string;
  template: string;
  layer: EventLayer;
  stock?: string;
  /** 지금까지 나온 마지막 단계의 딱지 */
  lastTag: StageTag;
  /** 이야기가 시작된 날짜 */
  startedOn: string;
}

export interface TodayConditions {
  newStory?: boolean;
  date: string;
  day: number;
  minute: number;
  /** 0 = 일요일 ... 6 = 토요일 */
  weekday: number;
  place: PlaceId;
  placeName: string;
  timeOfDay: TimeOfDayId;
  session: Session;
  season: SeasonId;
  weather: WeatherId;
  /** 특별한 날 id 목록 (월급날, 명절 전날, 연말 등) */
  special: string[];
  events: {
    /** 오늘 지금까지 나온 뉴스 */
    today: NewsItem[];
    /** 아직 끝나지 않은 이야기 */
    ongoing: OngoingStory[];
  };
  /** 시장 분위기 (공포·탐욕 지수 0~100) */
  fearGreed: number;
  /** 계좌 상태. 플레이어마다 다르다 */
  account: AccountMoodId;
}

export interface AccountSnapshot {
  /** 오늘 총자산 손익률 (0.03 = +3%) */
  today: number;
  /** 최근 며칠 누적 총자산 손익률 */
  recent: number;
}

// ───────────────────────── 하나씩 ─────────────────────────

export function placeAt(minute: number, asleep = false): { id: PlaceId; name: string } {
  if (asleep) return SLEEP_PLACE;
  let cur: (typeof PLACES)[number] = PLACES[0];
  for (const p of PLACES) if (minute >= p.from) cur = p;
  return cur;
}

export function timeOfDayAt(minute: number): TimeOfDayId {
  let cur: TimeOfDayId = TIMES_OF_DAY[0].id;
  for (const t of TIMES_OF_DAY) if (minute >= t.from) cur = t.id;
  return cur;
}

export function seasonOf(date: string): SeasonId {
  const m = Number(date.slice(5, 7));
  return SEASONS.find((s) => (s.months as readonly number[]).includes(m))!.id;
}

export function accountMood(a: AccountSnapshot | undefined): AccountMoodId {
  if (!a) return 'normal';
  const A = ACCOUNT_MOOD;
  if (a.today <= A.stuck.today || a.recent <= A.stuck.recent) return 'stuck';
  if (a.today >= A.jackpot.today || a.recent >= A.jackpot.recent) return 'jackpot';
  return 'normal';
}

/** 날씨 기록부. 게임 첫날부터 하루씩 이어서 정한다 (어제 날씨가 오늘에 이어지도록) */
export class WeatherBook {
  private readonly firstDay: number;
  private readonly days: WeatherId[] = [];
  private readonly storyRain: boolean;

  constructor(
    private readonly seed: string,
    calendar: Calendar,
  ) {
    this.firstDay = calendar.startEpochDay - 7; // 첫날 전 일주일부터 굴려서 첫날도 자연스럽게
    this.storyRain = isNewStoryMarket(calendar);
  }

  on(date: string): WeatherId {
    const idx = dateToEpochDay(date) - this.firstDay;
    if (idx < 0) throw new RangeError(`게임 시작 전 날짜: ${date}`);
    while (this.days.length <= idx) {
      const d = this.firstDay + this.days.length;
      const ds = epochDayToDate(d);
      const prev = this.days[this.days.length - 1];
      const rng = Rng.of(this.seed, 'weather', ds);
      const stayRoll = rng.next();
      const pickRoll = rng.next();
      const climate = climateOn(ds);
      let w: WeatherId;
      if (prev && stayRoll < WEATHER.stay && (climate[prev] ?? 0) > 0) w = prev;
      else {
        let acc = 0;
        w = 'clear';
        for (const k of WEATHER.kinds) {
          acc += climate[k.id];
          if (pickRoll < acc) {
            w = k.id;
            break;
          }
        }
      }
      this.days.push(w);
    }
    // 새 이야기가 비나 맑은 하늘을 전제로 쓴 날은 그날만 그 날씨로 둔다. 다음 날로 이어지는 날씨 사슬은 건드리지 않는다.
    if (this.storyRain && STORY_RAIN_DATES.includes(date)) return 'rain';
    if (this.storyRain && STORY_CLEAR_DATES.includes(date)) return 'clear';
    return this.days[idx]!;
  }
}

function climateOn(date: string): Record<WeatherId, number> {
  const md = date.slice(5);
  const r = WEATHER.rainySeason;
  if (md >= r.from && md <= r.to) return r.climate;
  return WEATHER.climate[seasonOf(date)];
}

/** 그 거래일에 해당하는 특별한 날 id 목록 */
/** playerStartDay: 이 플레이어가 처음 시작한 거래일 번호 (게임 첫날 판정용) */
export function specialDaysOf(calendar: Calendar, day: number, playerStartDay = 0, rules: SpecialRule[] = SPECIAL_DAYS): string[] {
  const ed = calendar.epochDayOf(day);
  const date = epochDayToDate(ed);
  const prevEd = day > 0 ? calendar.epochDayOf(day - 1) : ed - 1;
  const nextEd = calendar.epochDayOf(day + 1);
  const closedAfter: string[] = [];
  for (let d = ed + 1; d < nextEd; d++) closedAfter.push(calendar.closedReason(d) ?? '');
  const closedBefore: string[] = [];
  for (let d = prevEd + 1; d < ed; d++) closedBefore.push(calendar.closedReason(d) ?? '');
  const out: string[] = [];
  for (const r of rules) {
    let hit = false;
    switch (r.kind) {
      case 'monthDay': {
        let t = dateToEpochDay(`${date.slice(0, 7)}-${String(r.day).padStart(2, '0')}`);
        while (!calendar.isTradingEpochDay(t)) t += r.shift === 'earlier' ? -1 : 1;
        hit = t === ed;
        // 다음 달 1일이 쉬는 날이라 앞당겨져 이번 달에 오는 경우
        if (!hit && r.shift === 'earlier') {
          const [y, m] = date.split('-').map(Number) as [number, number];
          const ny = m === 12 ? y + 1 : y;
          const nm = m === 12 ? 1 : m + 1;
          let t2 = dateToEpochDay(`${ny}-${String(nm).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`);
          while (!calendar.isTradingEpochDay(t2)) t2 -= 1;
          hit = t2 === ed;
        }
        if (!hit && r.shift === 'later') {
          const [y, m] = date.split('-').map(Number) as [number, number];
          const py = m === 1 ? y - 1 : y;
          const pm = m === 1 ? 12 : m - 1;
          let t2 = dateToEpochDay(`${py}-${String(pm).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`);
          while (!calendar.isTradingEpochDay(t2)) t2 += 1;
          hit = t2 === ed;
        }
        break;
      }
      case 'dateRange': {
        const md = date.slice(5);
        hit = r.from <= r.to ? md >= r.from && md <= r.to : md >= r.from || md <= r.to;
        break;
      }
      case 'weekday':
        hit = weekday(ed) === r.weekday;
        break;
      case 'beforeHoliday':
        hit = closedAfter.some((n) => r.match.some((m) => n.includes(m)));
        break;
      case 'afterHoliday':
        hit = closedBefore.some((n) => r.match.some((m) => n.includes(m)));
        break;
      case 'beforeLongBreak':
        hit = closedAfter.length >= r.minDays;
        break;
      case 'firstTradingDayOfYear':
        hit = day === 0 ? false : epochDayToDate(prevEd).slice(0, 4) !== date.slice(0, 4);
        break;
      case 'lastTradingDayOfYear':
        hit = epochDayToDate(nextEd).slice(0, 4) !== date.slice(0, 4);
        break;
      case 'gameFirstDay':
        hit = day === playerStartDay;
        break;
    }
    if (hit) out.push(r.id);
  }
  return out;
}

// life-v3은 같은 id의 사건에 단계를 더한다. 원래 단계의 종결 여부는 그대로라 합쳐서 찾는다.
const KNOWN_TEMPLATES = [...EVENTS, ...LIFE_V3_EVENTS, ...LIFE_V3_ONLY_EVENTS, ...FIRST_LIFE_MARKET_EVENTS.templates, ...LIFE_MARKET_SERIES_EVENTS.flatMap(chapter => chapter.templates)];
const TERMINAL = new Set(KNOWN_TEMPLATES.flatMap((e) => Object.entries(e.stages).filter(([, s]) => !s.next?.length).map(([k]) => `${e.id}:${k}`)));

// ───────────────────────── 한 번에 ─────────────────────────

const weatherBooks = new WeakMap<object, WeatherBook>();

/** 이 세계의 날씨 기록부. todayConditions와 같은 기록부를 쓴다 */
export function weatherBookOf(world: { seed: string; calendar: Calendar }): WeatherBook {
  let book = weatherBooks.get(world);
  if (!book) {
    book = new WeatherBook(world.seed, world.calendar);
    weatherBooks.set(world, book);
  }
  return book;
}

export function todayConditions(
  world: World<EventState, NewsItem>,
  t: GameTime,
  opts: { asleep?: boolean; account?: AccountSnapshot; playerStartDay?: number } = {},
): TodayConditions {
  const date = world.calendar.dateOf(t.day);
  const minute = t.minute;
  const place = placeAt(minute, opts.asleep);

  const book = weatherBookOf(world);

  // 이벤트: 오늘 아침까지 진행 중이던 이야기 + 오늘 지금까지 나온 뉴스
  const day = world.day(t.day);
  const today = day.news.filter((n) => n.date < date || n.minute <= minute);
  const ongoing = new Map<string, OngoingStory>();
  for (const s of world.storyAt(t.day).active) {
    if (!s.lastTag) continue; // 아직 첫 단계도 안 나온 이야기
    ongoing.set(s.id, { story: s.id, template: s.template, layer: layerOf(s.template), stock: s.stock, lastTag: s.lastTag, startedOn: s.startedOn });
  }
  for (const n of today) {
    if (TERMINAL.has(`${n.template}:${n.stage}`)) {
      ongoing.delete(n.story);
      continue;
    }
    const prev = ongoing.get(n.story);
    ongoing.set(n.story, { story: n.story, template: n.template, layer: n.layer, stock: n.stock, lastTag: n.tag, startedOn: prev?.startedOn ?? n.date });
  }

  const idx = Math.max(0, Math.min(MINUTES_PER_DAY - 1, Math.floor(minute - TIME.preOpen) - 1));
  return {
    date,
    day: t.day,
    ...(isNewStoryMarket(world.calendar) && { newStory: true }),
    minute,
    weekday: weekday(world.calendar.epochDayOf(t.day)),
    place: place.id,
    placeName: place.name,
    timeOfDay: timeOfDayAt(minute),
    session: sessionAt(minute),
    season: seasonOf(date),
    weather: book.on(date),
    special: specialDaysOf(world.calendar, t.day, opts.playerStartDay ?? 0),
    events: { today, ongoing: [...ongoing.values()] },
    fearGreed: fearGreedIndex(day.marketMood[idx]!),
    account: accountMood(opts.account),
  };
}

const LAYER_BY_TEMPLATE = new Map(KNOWN_TEMPLATES.map((e) => [e.id, e.layer]));
function layerOf(template: string): EventLayer {
  return LAYER_BY_TEMPLATE.get(template) ?? 'company';
}
