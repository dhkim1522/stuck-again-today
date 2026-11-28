import { WEEKDAY_NAMES, dateToEpochDay, weekday } from '../engine/calendar.ts';
import { formatMinute, type GameTime } from '../engine/clock.ts';
import { blindDateAppointments } from './blindDate.ts';
import { careerAppointment } from './careerStory.ts';
import { bundleAppointments } from './lifeStoryBundle.ts';
import type { Game } from './game.ts';

export function ChapterSchedule({ game, t }: { game: Game; t: GameTime }) {
  const blindDates = blindDateAppointments(game, t);
  const career = careerAppointment(game, t);
  const appointments = [...blindDates, ...bundleAppointments(game, t), ...(career ? [career] : [])]
    .sort((a, b) => a.date.localeCompare(b.date) || (a.minute ?? 0) - (b.minute ?? 0));
  const today = game.world.calendar.dateOf(t.day);

  return (
    <section className="chapter-schedule">
      <h2>다가오는 일정</h2>
      {appointments.length === 0 ? (
        <p className="chapter-schedule-empty">예정된 일정이 없어요.</p>
      ) : (
        <ol className="chapter-schedule-list">
          {appointments.map(({ id, date, title, minute }) => {
            const [, month, day] = date.split('-').map(Number);
            return (
              <li key={id} className="chapter-schedule-item">
                <time className="chapter-schedule-date" dateTime={date}>
                  <span>{month}월</span>{' '}
                  <strong>{day}<span className="chapter-schedule-unit">일</span></strong>{' '}
                  <span>{WEEKDAY_NAMES[weekday(dateToEpochDay(date))]}요일</span>
                </time>
                <div>
                  <h3>{title}</h3>
                  <p>
                    {date === today && '오늘 · '}
                    {minute === undefined ? '시간 미정' : `${formatMinute(minute)}부터`}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
