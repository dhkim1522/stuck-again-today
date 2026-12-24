import {
  COMPARISON_STOCK, SHAREHOLDER_STOCK, SHAREHOLDER_STORY, SHAREHOLDER_TEMPLATE, shareholderDates,
} from '../data/shareholderStory.ts';
import { shareholderStoryCopy as copy } from '../data/shareholderStoryCopy.ts';
import type { Account, GameWorld } from './account/state.ts';
import type { Calendar } from './calendar.ts';
import { compareTime, type GameTime } from './clock.ts';
import type { NewsItem } from './events.ts';

export function shareholderEligible(account: Pick<Account, 'holdings' | 'ledger'>, calendar: Calendar) {
  const day = calendar.indexOf(shareholderDates.announcement.date);
  if (day < 0) return false;
  const cutoff = { day, minute: shareholderDates.announcement.minute };
  let qty = account.holdings[SHAREHOLDER_STOCK]?.qty ?? 0;
  // Rewind any same-minute or later orders. Buying after the announcement cannot qualify.
  for (let i = account.ledger.length - 1; i >= 0; i--) {
    const entry = account.ledger[i]!;
    if (compareTime(entry, cutoff) < 0) break;
    if (entry.stock !== SHAREHOLDER_STOCK || !entry.qty) continue;
    if (entry.kind === 'buy' || entry.kind === 'gift') qty -= entry.qty;
    if (entry.kind === 'sell' || entry.kind === 'delisting') qty += entry.qty;
  }
  return qty >= 1;
}

const disclosures: Record<string, { stage: string; stock: string; minute: number; title: string; body: string }> = {
  [shareholderDates.announcement.date]: {
    stage: 'announcement', stock: SHAREHOLDER_STOCK, minute: shareholderDates.announcement.minute,
    title: copy.announcement.title, body: copy.announcement.text,
  },
  [shareholderDates.earnings.date]: {
    stage: 'earnings', stock: SHAREHOLDER_STOCK, minute: shareholderDates.earnings.minute,
    title: copy.earningsNews.title, body: copy.earningsNews.text,
  },
  [shareholderDates.comparison.date]: {
    stage: 'comparison', stock: COMPARISON_STOCK, minute: shareholderDates.comparison.minute,
    title: copy.comparison.newsTitle, body: copy.comparison.newsText,
  },
};

export function matchesShareholderMarket(seed: string, disclosureDate: string): boolean {
  const year = disclosureDate.slice(0, 4);
  const chapter = year === '2032' ? '2' : year === '2042' ? '3' : undefined;
  return seed === 'life-' + year || (chapter !== undefined && /^life-v[123]:[0-9a-f]{32}:([23])$/.exec(seed)?.[1] === chapter);
}

/** Public disclosures share the chapter clock while leaving the market simulation and its saved data intact. */
export function chapterDayNews(world: GameWorld, day: number, marketNews = world.day(day).news): readonly NewsItem[] {
  const date = world.calendar.dateOf(day);
  const disclosure = disclosures[date];
  if (!disclosure || !matchesShareholderMarket(world.seed, date)) return marketNews;
  return [...marketNews, {
    ...disclosure, date, id: `${SHAREHOLDER_TEMPLATE}:${disclosure.stage}`, story: SHAREHOLDER_STORY,
    template: SHAREHOLDER_TEMPLATE, layer: 'company', tag: '공식 발표', sectors: ['ent'], direction: 0,
  } satisfies NewsItem].sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
}

export function shareholderTradeStock(age: number, at: GameTime, calendar: Calendar) {
  const date = calendar.dateOf(at.day);
  const from = age === 35 ? shareholderDates.announcement : shareholderDates.comparison;
  const until = age === 35 ? shareholderDates.resultCloses : shareholderDates.comparisonCloses;
  if ((age === 35 || age === 45) && (date > from.date || date === from.date && at.minute >= from.minute) && (date < until.date || date === until.date && at.minute < until.minute)) {
    return age === 35 ? SHAREHOLDER_STOCK : COMPARISON_STOCK;
  }
}
