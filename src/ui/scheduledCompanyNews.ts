import { SCHEDULED_COMPANY_NEWS, type ScheduledCompanyNews } from '../data/scheduledCompanyNews.ts';
import { TIME } from '../data/time.ts';
import { dateToEpochDay, epochDayToDate, weekday, WEEKDAY_NAMES } from '../engine/calendar.ts';
import { compareTime, formatMinute, type GameTime } from '../engine/clock.ts';
import type { Account, GameWorld, Holding } from '../engine/player.ts';
import { publishedDayNews } from './marketNews.ts';
import type { NewsEntry } from './news.ts';

interface PublicationTime {
  date: string;
  minute: number;
}

function calendarTime(date: string, minute: number): PublicationTime {
  return { date: epochDayToDate(dateToEpochDay(date) + Math.floor(minute / 1440)), minute: Math.floor(minute) % 1440 };
}

export function publicationTime({ item }: NewsEntry): PublicationTime {
  return calendarTime(item.date, item.minute);
}

export function publicationLabel({ date, minute }: PublicationTime): string {
  const [, month, day] = date.split('-').map(Number);
  const dayName = WEEKDAY_NAMES[weekday(dateToEpochDay(date))];
  return `${month}월 ${day}일(${dayName}) ${formatMinute(minute)}`;
}

export function publicationDateTime({ date, minute }: PublicationTime): string {
  return `${date}T${formatMinute(minute)}`;
}

function schedulesIn(world: GameWorld) {
  return SCHEDULED_COMPANY_NEWS.filter(schedule => schedule.seed === world.seed);
}

function publishedArticle(world: GameWorld, schedule: ScheduledCompanyNews, kind: 'notice' | 'result', at: GameTime): NewsEntry | undefined {
  const { date, id } = schedule[kind];
  const day = world.calendar.indexOf(date);
  if (day < 0 || day > at.day) return;
  const item = publishedDayNews(world, day, day === at.day ? at.minute : Infinity)
    .find(item => item.id === id && item.stock === schedule.stock);
  if (item) return { day, item };
}

export function scheduledNotice(world: GameWorld, entry: NewsEntry, at: GameTime): ScheduledCompanyNews | undefined {
  return schedulesIn(world).find(schedule =>
    schedule.notice.id === entry.item.id && schedule.notice.date === world.calendar.dateOf(entry.day) && schedule.stock === entry.item.stock &&
    publishedArticle(world, schedule, 'notice', at) && !publishedArticle(world, schedule, 'result', at));
}

type Announcement = { schedule: ScheduledCompanyNews; result?: NewsEntry };

export function scheduledAnnouncements(world: GameWorld, seen: readonly string[], at: GameTime): Announcement[] {
  const today = calendarTime(world.calendar.dateOf(at.day), at.minute).date;
  const announcements: Announcement[] = [];
  for (const schedule of schedulesIn(world)) {
    const result = publishedArticle(world, schedule, 'result', at);
    if (result) {
      if (publicationTime(result).date === today) announcements.push({ schedule, result });
    } else if (seen.includes(schedule.notice.id) && publishedArticle(world, schedule, 'notice', at)) {
      announcements.push({ schedule });
    }
  }
  return announcements;
}

function nextRegularOpen(world: GameWorld, entry: NewsEntry): GameTime {
  const released = publicationTime(entry);
  let day = entry.day;
  while (world.calendar.dateOf(day) < released.date ||
    (world.calendar.dateOf(day) === released.date && released.minute > TIME.regularOpen)) day++;
  return { day, minute: TIME.regularOpen };
}

/** The opening snapshot excludes orders placed at the opening price or after it. */
function holdingBeforeOpen(account: Account, stock: string, open: GameTime): Holding | undefined {
  const firstRecord = account.days[0];
  if (account.startDay > open.day || (firstRecord && firstRecord.day > account.startDay)) return;
  const holding: Holding = { qty: 0, avg: 0 };
  for (const line of account.ledger) {
    if (compareTime(line, open) >= 0) continue;
    if (line.kind === 'reset') {
      holding.qty = 0;
      holding.avg = 0;
    }
    if (line.stock !== stock) continue;
    if (line.kind === 'buy' || line.kind === 'gift') {
      if (!line.qty || line.price === undefined) return;
      holding.avg = (holding.qty * holding.avg + line.qty * line.price) / (holding.qty + line.qty);
      holding.qty += line.qty;
    } else if (line.kind === 'sell') {
      if (!line.qty || line.qty > holding.qty) return;
      holding.qty -= line.qty;
    }
  }
  return holding;
}

export function scheduledResult(world: GameWorld, account: Account, entry: NewsEntry, at: GameTime) {
  const schedule = schedulesIn(world).find(item =>
    item.result.id === entry.item.id && item.result.date === world.calendar.dateOf(entry.day) && item.stock === entry.item.stock);
  if (!schedule || !publishedArticle(world, schedule, 'result', at)) return;

  const openAt = nextRegularOpen(world, entry);
  const open = { date: world.calendar.dateOf(openAt.day), minute: openAt.minute };
  if (compareTime(at, openAt) < 0) return { open };
  const base = world.day(openAt.day).stocks[schedule.stock]?.base;
  if (base === undefined) return { open };
  const price = world.price(schedule.stock, openAt);
  const holding = holdingBeforeOpen(account, schedule.stock, openAt);
  const notice = publishedArticle(world, schedule, 'notice', at);
  const noticePrice = notice && world.price(schedule.stock, { day: notice.day, minute: notice.item.minute });
  return { open, market: { price, base, holding, noticePrice } };
}
