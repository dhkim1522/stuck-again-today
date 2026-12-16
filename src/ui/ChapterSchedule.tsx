import { formatMinute, type GameTime } from '../engine/clock.ts';
import type { OngoingStory } from '../engine/conditions.ts';
import { AnnouncementArticle, AnnouncementPending } from './CompanyAnnouncement.tsx';
import { dailyAttention } from './DailyAttention.tsx';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { employmentDeadline } from './employmentPlay.ts';
import { Icon } from './art.tsx';
import { dateLabel, gameCalendarDate, won } from './format.ts';
import type { Game } from './game.ts';
import { stockOf } from './market.ts';
import type { NewsEntry } from './news.ts';
import { EmptyState } from './UiChrome.tsx';
import { scheduledLifeEvents } from './scheduledLifeEvents.ts';
import { announcementSource, missedAnnouncements, publicationDateTime, publicationTime, scheduledAnnouncements } from './scheduledCompanyNews.ts';

type Appointment = ReturnType<typeof dailyAttention>['appointments'][number] |
  ReturnType<typeof dailyAttention>['upcomingAppointments'][number];

function AppointmentTime({ item, isToday }: { item: Appointment; isToday?: boolean }) {
  return (
    <span className="chapter-schedule-date">
      <time dateTime={item.date}>{dateLabel(item.date)}</time>
      {item.minute === undefined ? '시간 미정'
        : <time dateTime={publicationDateTime({ date: item.date, minute: item.minute })}>{formatMinute(item.minute)}부터</time>}
      {isToday && 'availableDate' in item && item.availableDate !== item.date && <span>오늘 밤에 선택 가능</span>}
    </span>
  );
}

function AppointmentRow({ item, isToday }: { item: Appointment; isToday?: boolean }) {
  return (
    <li className="chapter-schedule-item">
      <div>
        <h3>{item.title}</h3>
        {'action' in item && item.action && <p>{won(item.action.cost)}원 · <ChoiceDuration minutes={item.action.minutes} /></p>}
      </div>
      <AppointmentTime item={item} isToday={isToday} />
    </li>
  );
}

export function ChapterSchedule({ game, t, stories, readInSchedule, onArticle, onStock, onLife }: {
  game: Game;
  t: GameTime;
  stories: OngoingStory[];
  readInSchedule: readonly string[];
  onArticle(entry: NewsEntry, missed?: boolean): void;
  onStock(stock: string): void;
  onLife(key: string): void;
}) {
  const today = gameCalendarDate(game.world.calendar, t);
  const { appointments, upcomingAppointments, headline, bills } = dailyAttention(game, t, stories);
  const lifeEvents = scheduledLifeEvents(game, t);
  const appointmentsById = new Map<string, Appointment>([...appointments, ...upcomingAppointments].map(item => [item.id, item]));
  const appointmentActions = new Map<string, (typeof appointments)[number]["action"]>(appointments.map(item => [item.id, item.action]));
  const sameAppointment = new Set<string>(lifeEvents.flatMap(event => event.kind === 'story' ? [event.card.id] : []));
  const announcements = scheduledAnnouncements(game.world, game.seen, t, {
    following: [...Object.keys(game.account.holdings), ...game.account.watch],
    publicOnDate: true,
  });
  const missed = missedAnnouncements(game.world, game.seen, t, readInSchedule);
  const shownArticleIds = new Set(missed.map(({ item }) => item.id));
  const rows = announcements.map(({ schedule, result }) => {
    const { date, minute } = result ? publicationTime(result) : schedule.scheduled;
    const subject = stockOf(schedule.stock).name;
    const notice = announcementSource(game.world, schedule, t);
    if (notice) shownArticleIds.add(notice.item.id);
    if (result) shownArticleIds.add(result.item.id);
    return {
      date, minute,
      row: (
        <li key={schedule.notice.id} className="chapter-schedule-announcement">
          {result
            ? <AnnouncementArticle entry={result} onOpen={entry => onArticle(entry)} />
            : <AnnouncementPending schedule={schedule} subject={subject} onStock={onStock} />}
          {notice && <AnnouncementArticle entry={notice} onOpen={entry => onArticle(entry)} />}
        </li>
      ),
    };
  });
  rows.push(
    ...appointments.filter(item => !sameAppointment.has(item.id)).map(item => ({
      date: today, minute: item.minute ?? 0, row: <AppointmentRow key={item.id} item={item} isToday />,
    })),
    ...upcomingAppointments.filter(item => !sameAppointment.has(item.id)).map(item => ({
      date: item.date, minute: item.minute ?? 0, row: <AppointmentRow key={item.id} item={item} />,
    })),
  );
  for (const { date, minute, title, amount } of bills) {
    rows.push({
      date, minute,
      row: (
        <li className="chapter-schedule-item" key={`${date}-${title}`}>
          <div><h3>{title}</h3><p>{amount}</p></div>
          <time className="chapter-schedule-date" dateTime={date}>{dateLabel(date)}</time>
        </li>
      ),
    });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
  const todayRows = rows.filter(({ date }) => date <= today);
  const upcomingRows = rows.filter(({ date }) => date > today);
  const headlineArticle = headline?.entry && !shownArticleIds.has(headline.entry.item.id)
    ? <li><AnnouncementArticle entry={headline.entry} onOpen={entry => onArticle(entry)} /></li>
    : null;
  const headlineText = headline && !headline.entry ? headline.text : null;
  const hasToday = todayRows.length > 0 || Boolean(headlineArticle || headlineText);

  if (!lifeEvents.length && !hasToday && !missed.length && !upcomingRows.length) {
    return <section className="chapter-schedule"><EmptyState icon="calendar" title="일정 없음" /></section>;
  }

  return (
    <section className="chapter-schedule">
      {lifeEvents.length > 0 && (
        <>
          <h2>선택 가능한 생활 이벤트</h2>
          <ul className="chapter-schedule-list">
            {lifeEvents.map(event => {
              const { key, title } = event;
              const appointment = event.kind === 'story' ? appointmentsById.get(event.card.id) : undefined;
              const action = appointment && appointmentActions.get(appointment.id);
              const answerBy = event.kind === 'story' ? event.card.answerBy : undefined;
              const answerDate = answerBy && game.world.calendar.dateOf(answerBy.day);
              return (
                <li key={key}>
                  <button type="button" className="chapter-schedule-item chapter-schedule-life"
                    data-life-id={key} aria-haspopup="dialog" onClick={() => onLife(key)}>
                    <span><strong>{title}</strong>
                      {action && <span className="chapter-schedule-action">{won(action.cost)}원 · <ChoiceDuration minutes={action.minutes} /></span>}
                    </span>
                    {appointment && <AppointmentTime item={appointment} />}
                    {answerBy && answerDate && <span className="chapter-schedule-date">
                      <span>답변 마감</span>
                      <time dateTime={publicationDateTime({ date: answerDate, minute: answerBy.minute })}>
                        {employmentDeadline(answerDate, answerBy)}
                      </time>
                    </span>}
                    <Icon name="r" size={20} />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {(!lifeEvents.length || hasToday) && (
        <>
          <h2>오늘 <time dateTime={today}>{dateLabel(today)}</time></h2>
          {(todayRows.length > 0 || headlineArticle) && (
            <ul className="chapter-schedule-list">
              {todayRows.map(({ row }) => row)}
              {headlineArticle}
            </ul>
          )}
          {headlineText && <p className="chapter-schedule-headline">{headlineText}</p>}
          {!hasToday && <EmptyState icon="calendar" title="오늘 일정 없음" />}
        </>
      )}
      {missed.length > 0 && (
        <>
          <h2>놓친 발표</h2>
          <ul className="chapter-schedule-list chapter-schedule-missed">
            {missed.map(entry => (
              <li key={entry.item.id}>
                <AnnouncementArticle entry={entry}
                  confirmation={readInSchedule.includes(entry.item.id) ? 'read' : 'unread'}
                  onOpen={entry => onArticle(entry, true)} />
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>다가오는 일정</h2>
      {upcomingRows.length ? (
        <ul className="chapter-schedule-list">{upcomingRows.map(({ row }) => row)}</ul>
      ) : <EmptyState icon="calendar" title="예정된 일정 없음" />}
    </section>
  );
}
