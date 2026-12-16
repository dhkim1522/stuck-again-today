import {
  COMPANY_NEWS_SCHEDULE_RULES, FIXED_COMPANY_NEWS, INTRADAY_COMPANY_NEWS_BODY, type ScheduledCompanyNews,
} from '../data/scheduledCompanyNews.ts';
import { SHAREHOLDER_TEMPLATE } from '../data/shareholderStory.ts';
import { TIME } from '../data/time.ts';
import { dateToEpochDay, weekday, WEEKDAY_NAMES } from '../engine/calendar.ts';
import { compareTime, formatMinute, type GameTime } from '../engine/clock.ts';
import type { Account, GameWorld, Holding } from '../engine/player.ts';
import { matchesShareholderMarket } from '../engine/shareholderStory.ts';
import { calendarDateTime, gameCalendarDate } from './format.ts';
import { sourceDayNews } from './marketNews.ts';
import type { NewsEntry } from './news.ts';

interface PublicationTime {
  date: string;
  minute: number;
}

export function publicationTime({ item }: NewsEntry): PublicationTime {
  return calendarDateTime(item.date, item.minute);
}

export function publicationLabel({ date, minute }: PublicationTime): string {
  const [, month, day] = date.split('-').map(Number);
  const dayName = WEEKDAY_NAMES[weekday(dateToEpochDay(date))];
  return `${month}월 ${day}일(${dayName}) ${formatMinute(minute)}`;
}

export function publicationDateTime({ date, minute }: PublicationTime): string {
  return `${date}T${formatMinute(minute)}`;
}

const noticeWindow = Math.max(...[...COMPANY_NEWS_SCHEDULE_RULES.values()].map(rule => rule.maxTradingDays));
const marketCaches = new WeakMap<GameWorld, {
  articles: Map<number, readonly NewsEntry[]>;
  schedules: Map<string, { day: number; schedule?: ScheduledCompanyNews }>;
}>();

function cacheFor(world: GameWorld) {
  let cache = marketCaches.get(world);
  if (!cache) {
    cache = { articles: new Map(), schedules: new Map() };
    marketCaches.set(world, cache);
  }
  return cache;
}

/** The cache contains actual market articles and scripted disclosures, excluding synthetic closing reports. */
function articlesOn(world: GameWorld, day: number): readonly NewsEntry[] {
  const { articles, schedules } = cacheFor(world);
  const cached = articles.get(day);
  if (cached) return cached;
  const entries = sourceDayNews(world, day).map(item => ({ day, item }));
  articles.set(day, entries);
  if (articles.size > 3 * (noticeWindow + 1)) {
    const oldest = articles.keys().next().value!;
    articles.delete(oldest);
    for (const [id, entry] of schedules) if (entry.day === oldest) schedules.delete(id);
  }
  return entries;
}

function isPublished(world: GameWorld, entry: NewsEntry, at: GameTime): boolean {
  if (entry.day > at.day) return false;
  const today = calendarDateTime(world.calendar.dateOf(at.day), at.minute);
  const released = publicationTime(entry);
  return released.date < today.date || (released.date === today.date && released.minute <= today.minute);
}

function articleFor(world: GameWorld, schedule: ScheduledCompanyNews, kind: 'notice' | 'result', at: GameTime): NewsEntry | undefined {
  const { date, id } = schedule[kind];
  const day = world.calendar.indexOf(date);
  if (day < 0 || day > at.day) return;
  return articlesOn(world, day).find(entry => entry.item.id === id && entry.item.stock === schedule.stock && isPublished(world, entry, at));
}

function ruleForNotice({ item }: NewsEntry) {
  const rule = COMPANY_NEWS_SCHEDULE_RULES.get(item.template);
  return item.layer === 'company' && item.stock && rule?.notice === item.stage ? rule : undefined;
}

function recurringSchedule(world: GameWorld, notice: NewsEntry): ScheduledCompanyNews | undefined {
  const rule = ruleForNotice(notice);
  if (!rule) return;
  const { item, day } = notice;
  const { schedules } = cacheFor(world);
  const cached = schedules.get(item.id);
  if (cached) return cached.schedule;

  // The close-of-day story already has the exact next stage and due trading day. Read its actual article
  // once for the market's publication adjustment, including older price profiles and late-night dates.
  const next = world.storyAt(day + 1).active.find(story => story.id === item.story && rule.results.includes(story.stage));
  const result = next && next.dueDay > day && next.dueDay <= day + rule.maxTradingDays
    ? articlesOn(world, next.dueDay).find(({ item: result }) =>
      result.story === item.story && result.stage === next.stage && result.stock === item.stock && result.tag === '공식 발표')
    : undefined;
  const schedule = result && {
    stock: item.stock!,
    notice: { date: world.calendar.dateOf(day), id: item.id },
    result: { date: world.calendar.dateOf(result.day), id: result.item.id },
    scheduled: publicationTime(result),
    title: rule.title,
    source: rule.source,
  };
  schedules.set(item.id, { day, schedule });
  return schedule;
}

function hasFixedSchedule(world: GameWorld, schedule: typeof FIXED_COMPANY_NEWS[number]) {
  return schedule.seed === world.seed || (schedule.notice.id === `${SHAREHOLDER_TEMPLATE}:announcement` &&
    matchesShareholderMarket(world.seed, schedule.notice.date));
}

export function scheduledNotice(world: GameWorld, entry: NewsEntry, at: GameTime): ScheduledCompanyNews | undefined {
  if (!isPublished(world, entry, at)) return;
  const date = world.calendar.dateOf(entry.day);
  const fixed = FIXED_COMPANY_NEWS.find(schedule =>
    hasFixedSchedule(world, schedule) && schedule.notice.id === entry.item.id && schedule.notice.date === date && schedule.stock === entry.item.stock);
  // Once the rule's window has passed, reopening a years-old rumor doesn't replay its market.
  if (!fixed && at.day > entry.day + noticeWindow) return;
  const schedule = fixed ?? recurringSchedule(world, entry);
  if (schedule && !articleFor(world, schedule, 'result', at)) return schedule;
}

type Announcement = { schedule: ScheduledCompanyNews; result?: NewsEntry };
type AnnouncementScope = { stock?: string; following?: readonly string[]; publicOnDate?: boolean };

export function scheduledAnnouncements(
  world: GameWorld, seen: readonly string[], at: GameTime, scope: AnnouncementScope = {},
): Announcement[] {
  const today = gameCalendarDate(world.calendar, at);
  const announcements: Announcement[] = [];
  const relevant = (id: string, stock: string) => scope.stock ? scope.stock === stock
    : seen.includes(id) || scope.following?.includes(stock);
  const add = (schedule: ScheduledCompanyNews, followed: boolean, showUnfollowedResult = false) => {
    const result = articleFor(world, schedule, 'result', at);
    if (result) {
      const publicToday = scope.publicOnDate && schedule.scheduled.date === today && announcementSource(world, schedule, at);
      if ((followed || showUnfollowedResult || publicToday || seen.includes(result.item.id)) && publicationTime(result).date === today) {
        announcements.push({ schedule, result });
      }
    } else if ((followed || scope.publicOnDate && minutesToAnnouncement(world, at, schedule.scheduled) !== undefined) &&
        announcementSource(world, schedule, at)) {
      announcements.push({ schedule });
    }
  };
  for (const schedule of FIXED_COMPANY_NEWS) {
    if (!hasFixedSchedule(world, schedule) || (scope.stock && scope.stock !== schedule.stock)) continue;
    add(schedule, !!relevant(schedule.notice.id, schedule.stock), true);
  }
  for (let day = Math.max(0, at.day - noticeWindow - 1); day <= at.day; day++) {
    for (const entry of articlesOn(world, day)) {
      const { id, stock, story } = entry.item;
      const rule = ruleForNotice(entry);
      if (!stock || !rule || !isPublished(world, entry, at)) continue;
      const followed = !!relevant(id, stock);
      const readResult = !scope.stock && rule.results.some(stage => seen.includes(`${story}:${stage}`));
      if (!followed && !readResult && !scope.publicOnDate) continue;
      const schedule = recurringSchedule(world, entry);
      if (schedule) add(schedule, followed);
    }
  }
  const timeOf = ({ schedule, result }: Announcement) => result ? publicationTime(result) : schedule.scheduled;
  return announcements.sort((a, b) => {
    const first = timeOf(a), second = timeOf(b);
    return first.date.localeCompare(second.date) || first.minute - second.minute;
  });
}

export function missedAnnouncements(
  world: GameWorld, seen: readonly string[], at: GameTime, readInSchedule: readonly string[] = [],
): NewsEntry[] {
  const calendar = world.calendar;
  const tradingDate = calendar.dateOf(at.day);
  const today = gameCalendarDate(calendar, at);
  const firstDay = today === tradingDate ? Math.max(0, at.day - 1) : at.day;
  const firstDate = calendar.dateOf(firstDay);
  const missed: NewsEntry[] = [];

  // The preceding trading day's after-midnight publication can land on the first calendar date.
  for (let day = Math.max(0, firstDay - 1); day <= at.day; day++) {
    for (const entry of articlesOn(world, day)) {
      const { item } = entry;
      if (item.layer !== 'company' || item.tag !== '공식 발표' || !item.stock) continue;
      const { date } = publicationTime(entry);
      if (date < firstDate || date >= today || (seen.includes(item.id) && !readInSchedule.includes(item.id))) continue;
      const rule = COMPANY_NEWS_SCHEDULE_RULES.get(item.template);
      const schedule = fixedResultSchedule(world, entry) ?? (rule?.results.includes(item.stage)
        ? findPreviousSchedule(world, entry, rule.maxTradingDays) : undefined);
      if (schedule?.result.id === item.id && announcementSource(world, schedule, { day, minute: item.minute })) {
        missed.push(entry);
      }
    }
  }

  return missed.sort((a, b) => {
    const first = publicationTime(a), second = publicationTime(b);
    return second.date.localeCompare(first.date) || second.minute - first.minute;
  });
}

export function announcementSource(world: GameWorld, schedule: ScheduledCompanyNews, at: GameTime): NewsEntry | undefined {
  return articleFor(world, schedule, 'notice', at);
}

export function nextPublicAnnouncement(world: GameWorld, at: GameTime): ScheduledCompanyNews | undefined {
  return scheduledAnnouncements(world, [], at, { publicOnDate: true }).find(({ schedule, result }) =>
    !result && minutesToAnnouncement(world, at, schedule.scheduled) !== undefined)?.schedule;
}

export function minutesToAnnouncement(world: GameWorld, at: GameTime, when: PublicationTime): number | undefined {
  const today = calendarDateTime(world.calendar.dateOf(at.day), at.minute);
  return today.date === when.date && today.minute < when.minute ? when.minute - today.minute : undefined;
}

function nextRegularOpen(world: GameWorld, entry: NewsEntry): GameTime {
  const released = publicationTime(entry);
  let day = entry.day;
  while (world.calendar.dateOf(day) < released.date ||
    (world.calendar.dateOf(day) === released.date && released.minute > TIME.regularOpen)) day++;
  return { day, minute: TIME.regularOpen };
}

/** Before the retained ledger, or across a reset that discarded a position, the cost basis is unknown. */
function holdingBefore(account: Account, stock: string, cutoff: GameTime): Holding | undefined {
  if (account.startDay > cutoff.day) return;
  const firstRecord = account.days[0];
  if (!firstRecord || firstRecord.day === account.startDay) {
    const holding: Holding = { qty: 0, avg: 0 };
    for (const line of account.ledger) {
      if (compareTime(line, cutoff) >= 0) continue;
      if (line.kind === 'reset') {
        holding.qty = 0;
        holding.avg = 0;
      }
      if (line.stock !== stock) continue;
      if (line.kind === 'buy' || line.kind === 'gift') {
        if (!line.qty || line.price === undefined) return;
        holding.avg = (holding.qty * holding.avg + line.qty * line.price) / (holding.qty + line.qty);
        holding.qty += line.qty;
      } else if (line.kind === 'sell' || line.kind === 'delisting') {
        if (!line.qty || line.qty > holding.qty) return;
        holding.qty -= line.qty;
      }
    }
    return holding;
  }

  if (cutoff.day < firstRecord.day) return;
  const holding = { qty: 0, avg: 0, ...account.holdings[stock] };
  for (let i = account.ledger.length - 1; i >= 0; i--) {
    const line = account.ledger[i]!;
    if (compareTime(line, cutoff) < 0) continue;
    if (line.kind === 'reset') return;
    if (line.stock !== stock) continue;
    if (line.kind === 'buy' || line.kind === 'gift') {
      if (!line.qty || line.qty > holding.qty || line.price === undefined) return;
      const priorQty = holding.qty - line.qty;
      holding.avg = priorQty ? (holding.qty * holding.avg - line.qty * line.price) / priorQty : 0;
      holding.qty = priorQty;
    } else if (line.kind === 'sell' || line.kind === 'delisting') {
      if (!line.qty) return;
      if (!holding.qty) {
        if (line.pnl === undefined || line.price === undefined) return;
        holding.avg = line.price - line.pnl / line.qty;
      }
      holding.qty += line.qty;
    }
  }
  return Number.isFinite(holding.avg) && holding.avg >= 0 ? holding : undefined;
}

export function regularPublication(world: GameWorld, entry: NewsEntry): boolean {
  const { date, minute } = entry.item;
  return date === world.calendar.dateOf(entry.day) && minute >= TIME.regularOpen && minute <= TIME.regularClose;
}

export function intradayCompanyNewsBody({ template, stage, body }: NewsEntry['item']): string {
  return INTRADAY_COMPANY_NEWS_BODY.get(`${template}:${stage}`)?.get(body) ?? body;
}

export function intradayAnnouncementResult(world: GameWorld, account: Account, entry: NewsEntry, at: GameTime) {
  const { item, day } = entry;
  const stock = item.stock;
  if (item.layer !== 'company' || item.tag !== '공식 발표' || !stock ||
      (item.impact && Object.keys(item.impact.stocks).some(id => id !== stock)) ||
      !regularPublication(world, entry) || !isPublished(world, entry, at)) return;
  if (!articlesOn(world, day).some(({ item: article }) => article.id === item.id && article.stock === stock &&
    article.date === item.date && article.minute === item.minute)) return;
  if (!world.dayIfReachable(day, noticeWindow + 1)?.stocks[stock]) return;
  const price = world.price(stock, { day, minute: item.minute });
  const previousPrice = world.price(stock, { day, minute: item.minute - 1 });
  const previous = calendarDateTime(item.date, item.minute - 1);
  const holding = holdingBefore(account, stock, { day, minute: item.minute });
  return { price, previousPrice, previous, holding };
}

function fixedResultSchedule(world: GameWorld, { item, day }: NewsEntry) {
  return FIXED_COMPANY_NEWS.find(schedule => hasFixedSchedule(world, schedule) &&
    schedule.result.id === item.id && schedule.result.date === world.calendar.dateOf(day) && schedule.stock === item.stock);
}

/** Scheduled disclosures outside regular trading use the next regular opening snapshot. */
export function scheduledResult(world: GameWorld, account: Account, entry: NewsEntry, at: GameTime) {
  if (regularPublication(world, entry)) return;
  const { item } = entry;
  const fixed = fixedResultSchedule(world, entry);
  const rule = COMPANY_NEWS_SCHEDULE_RULES.get(item.template);
  if (!fixed && !rule?.results.includes(item.stage)) return;
  const schedule = fixed ?? findPreviousSchedule(world, entry, rule!.maxTradingDays);
  if (!schedule || !articleFor(world, schedule, 'result', at)) return;

  const openAt = nextRegularOpen(world, entry);
  const open = { date: world.calendar.dateOf(openAt.day), minute: openAt.minute };
  if (compareTime(at, openAt) < 0) return { open };
  const base = world.day(openAt.day).stocks[schedule.stock]?.base;
  if (base === undefined) return { open };
  const price = world.price(schedule.stock, openAt);
  const holding = holdingBefore(account, schedule.stock, openAt);
  const notice = articleFor(world, schedule, 'notice', at);
  const noticePrice = notice && world.price(schedule.stock, { day: notice.day, minute: notice.item.minute });
  return { open, market: { price, base, holding, noticePrice } };
}

function findPreviousSchedule(world: GameWorld, result: NewsEntry, maxTradingDays: number) {
  for (let day = result.day - 1; day >= Math.max(0, result.day - maxTradingDays); day--) {
    const notice = articlesOn(world, day).find(entry => entry.item.story === result.item.story && ruleForNotice(entry));
    if (notice) return recurringSchedule(world, notice);
  }
}
