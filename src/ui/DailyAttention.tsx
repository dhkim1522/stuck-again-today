import { TIME } from '../data/time.ts';
import { MONEY } from '../data/money.ts';
import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import { closingEmploymentSalary } from '../engine/employment.ts';
import { retireOfferForecast } from '../engine/earlyRetirement.ts';
import type { GameTime } from '../engine/clock.ts';
import { specialDaysOf, type OngoingStory } from '../engine/conditions.ts';
import { livingCosts } from '../engine/player.ts';
import { ongoingHeadline } from './back.ts';
import { blindDateAppointments } from './blindDate.ts';
import { careerAppointment } from './careerStory.ts';
import { upcomingSalary } from './earlyRetirement.ts';
import { bundleAppointments } from './lifeStoryBundle.ts';
import { lifeStoryCardCandidates } from './lifeStoryCards.ts';
import { gameCalendarDate, won } from './format.ts';
import type { Game } from './game.ts';
import { publicationTime } from './scheduledCompanyNews.ts';

export function dailyAttention(game: Game, at: GameTime, stories: OngoingStory[]) {
  const calendar = game.world.calendar;
  const today = gameCalendarDate(calendar, at);
  const career = careerAppointment(game, at);
  const booked = [...blindDateAppointments(game, at), ...bundleAppointments(game, at), ...(career ? [career] : [])];
  const upcoming = [...new Map(booked.map(item => [item.id, item])).values()];
  const todayItems = upcoming.filter(item => item.date === today || ('availableDate' in item && item.availableDate === today));
  const upcomingAppointments = upcoming.filter(item => !todayItems.includes(item));
  const appointments = todayItems
    .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
    .map(item => {
      const when = { day: at.day, minute: Math.max(at.minute, item.minute ?? 0) };
      const action = lifeStoryCardCandidates(game, when).find(card => card.id === item.id)?.actions.find(a => a.minutes > 0);
      return { ...item, action };
    });
  const ongoing = ongoingHeadline(game.account, stories, [], at, game.world)?.entry;
  const headline = ongoing && publicationTime(ongoing).date === today ? ongoing : undefined;
  // The next working week uses the same adjusted pay and rent dates as the ledger.
  const bills: { date: string; minute: number; title: string; amount: string }[] = [];
  const lastDay = Math.min(at.day + 5, game.life?.deadline.day ?? at.day);
  for (let day = at.day; day <= lastDay; day++) {
    const date = calendar.dateOf(day);
    const days = specialDaysOf(calendar, day, game.account.startDay);
    const paid = game.account.ledger.find(entry => entry.kind === 'salary' && entry.day === day);
    const closingPay = at.day < day || at.minute < TIME.afterClose ? closingEmploymentSalary(game.account, calendar, day) : 0;
    const salary = paid?.amount ?? (day > game.account.at.day ? upcomingSalary(game.account, calendar, day) : 0) + closingPay;
    if (salary > 0) bills.push({ date, minute: paid?.minute ?? (closingPay ? TIME.afterClose : MONEY.morningMinute),
      title: '월급', amount: `${won(salary)}원` });
    const story = game.account.ledger.find(entry => (entry.kind === 'severance' || entry.kind === 'bonus') && entry.day === day)
      ?? (day > game.account.at.day || (day === game.account.at.day && at.minute < TIME.afterClose)
        ? retireOfferForecast(game.account, calendar, day, salary > 0) : undefined);
    if (story) bills.push({ date, minute: story.minute,
      title: story.kind === 'severance' ? EARLY_RETIREMENT_COPY.severanceLabel : EARLY_RETIREMENT_COPY.bonusLabel, amount: `${won(story.amount)}원` });
    if (days.includes('rentday')) bills.push({ date, minute: MONEY.morningMinute, title: '월세', amount: `${won(livingCosts(game.account).rent)}원` });
  }
  return { appointments, upcomingAppointments, headline, bills };
}
