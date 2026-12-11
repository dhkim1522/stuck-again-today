import { useLayoutEffect, useRef } from 'react';
import { MONEY } from '../data/money.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { specialDaysOf, type OngoingStory } from '../engine/conditions.ts';
import { livingCosts } from '../engine/player.ts';
import { ongoingHeadline } from './back.ts';
import { blindDateAppointments } from './blindDate.ts';
import { careerAppointment } from './careerStory.ts';
import { bundleAppointments } from './lifeStoryBundle.ts';
import { lifeStoryCardCandidates } from './lifeStoryCards.ts';
import { ChoiceDuration } from './ChoiceDuration.tsx';
import { AnnouncementPending } from './CompanyAnnouncement.tsx';
import { Icon } from './art.tsx';
import { dateLabel, won } from './format.ts';
import type { Game } from './game.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import { keepTabInside } from './dialogFocus.ts';
import { stockOf } from './market.ts';
import type { NewsEntry } from './news.ts';
import { publicationDateTime, publicationLabel, publicationTime, type scheduledAnnouncements } from './scheduledCompanyNews.ts';

export function dailyAttention(game: Game, at: GameTime, stories: OngoingStory[]) {
  const calendar = game.world.calendar;
  const today = calendar.dateOf(at.day);
  const career = careerAppointment(game, at);
  const appointments = [...blindDateAppointments(game, at), ...bundleAppointments(game, at), ...(career ? [career] : [])]
    .filter(item => item.date === today || ('availableDate' in item && item.availableDate === today))
    .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
    .map(item => {
      const when = { day: at.day, minute: Math.max(at.minute, item.minute ?? 0) };
      const action = lifeStoryCardCandidates(game, when).find(card => card.id === item.id)?.actions.find(a => a.minutes > 0);
      return { ...item, action };
    });
  const news = ongoingHeadline(game.account, stories, [], at, game.world)?.text;
  // The next working week uses the same adjusted pay and rent dates as the ledger.
  const bills: string[] = [];
  for (let day = at.day; day <= Math.min(at.day + 5, game.life!.deadline.day); day++) {
    const date = day === at.day ? '오늘' : dateLabel(calendar.dateOf(day));
    const days = specialDaysOf(calendar, day, game.account.startDay);
    if (days.includes('payday') && !game.account.retired) bills.push(`${date} · 월급 ${won(MONEY.salary)}원`);
    if (days.includes('rentday')) bills.push(`${date} · 월세 ${won(livingCosts(game.account).rent)}원`);
  }
  return { appointments, news, bills };
}

export function DailyAttention({ game, at, stories, announcements, openArticle, close }: {
  game: Game; at: GameTime; stories: OngoingStory[];
  announcements: ReturnType<typeof scheduledAnnouncements>;
  openArticle(entry: NewsEntry): void;
  close(): void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  const { appointments, news, bills } = dailyAttention(game, at, stories);
  return <div className="event-layer set-layer">
    <div className="scrim" onClick={close} />
    <Panel className="modal daily-attention" role="dialog" aria-modal="true" aria-labelledby="daily-title"
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); close(); }
        else keepTabInside(event.currentTarget, event.nativeEvent);
      }}>
      <span className="t9 sub">오늘 신경 쓸 일</span>
      <h2 className="t14 title" ref={title} tabIndex={-1} id="daily-title">어떤 하루를 보낼까요?</h2>
      {appointments.length ? appointments.map(item => <p key={item.id} className="t11">
        {item.date !== game.world.calendar.dateOf(at.day) ? dateLabel(item.date) + ' · '
          : item.minute !== undefined && formatMinute(item.minute) + ' · '}{item.title}
        {item.action && <small>{won(item.action.cost)}원 · <ChoiceDuration minutes={item.action.minutes} /></small>}
      </p>) : <p className="t11">확정된 약속이 없어요.</p>}
      {announcements.map(({ schedule, result }) => {
        const subject = stockOf(schedule.stock).name;
        if (!result) return <AnnouncementPending key={schedule.notice.id} schedule={schedule} subject={subject} />;
        const publication = publicationTime(result);
        return <button type="button" className="company-announcement" key={schedule.result.id}
          aria-haspopup="dialog" onClick={() => openArticle(result)}>
          <span>
            <strong className="t9">{subject} · {result.item.tag}</strong>
            <time className="t9 sub" dateTime={publicationDateTime(publication)}>{publicationLabel(publication)}</time>
          </span>
          <Icon name="r" size={20} />
        </button>;
      })}
      {news && <p className="t11">{news}</p>}
      {bills.map(bill => <p key={bill} className="t9">{bill}</p>)}
      <p className="t9 sub">소식은 도착하면 알려 드려요.<br />약속과 결산도 시간에 맞춰 알려 드려요.</p>
      <ActionButton className="daily-close" onClick={close}>닫기</ActionButton>
    </Panel>
  </div>;
}
