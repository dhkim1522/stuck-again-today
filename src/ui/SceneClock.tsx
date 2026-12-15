import type { ReactNode, Ref } from 'react';

export function SceneClock({ time, place, date, live, morning }: {
  time?: string;
  place?: string;
  date?: ReactNode;
  live?: { time: Ref<HTMLSpanElement>; place: Ref<HTMLSpanElement>; date: Ref<HTMLSpanElement> };
  morning?: boolean;
}) {
  const detail = morning ? 't9' : 't9 sub';
  const TimeLabel = morning ? 'strong' : 'time';
  return (
    <div className={morning ? 'clock' : 'clock px6'}>
      <span className="crow">
        {live ? <span className="t14" ref={live.time} /> : <TimeLabel className="t14">{time}</TimeLabel>}
        <span className={detail} ref={live?.place}>{place}</span>
      </span>
      {(live || date) && <span className={detail} ref={live?.date}>{date}</span>}
    </div>
  );
}
