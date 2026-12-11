import { useLayoutEffect, useRef, useState } from 'react';
import type { ScheduledCompanyNews } from '../data/scheduledCompanyNews.ts';
import { formatMinute } from '../engine/clock.ts';
import { stockOf } from './market.ts';
import { publicationDateTime } from './scheduledCompanyNews.ts';

export function AnnouncementMarker({ schedule, hidden, onStock }: {
  schedule: ScheduledCompanyNews;
  hidden: boolean;
  onStock(stock: string): void;
}) {
  const [entered, setEntered] = useState(false);
  const started = useRef(false);
  useLayoutEffect(() => {
    if (hidden && started.current) setEntered(true);
  }, [hidden]);
  const { stock, scheduled } = schedule;
  const company = stockOf(stock).name;
  return (
    <button type="button" className={`announcement-marker${entered ? '' : ' entering'}`} hidden={hidden}
      aria-label={`발표 예정, ${company} ${formatMinute(scheduled.minute)}, 종목 보기`}
      onAnimationStart={() => { started.current = true; }} onAnimationEnd={() => setEntered(true)} onClick={() => onStock(stock)}>
      <span className="announcement-marker-dot" aria-hidden="true" />
      <span className="announcement-marker-name">
        <span>발표 예정</span>
        <strong>{company}</strong>
      </span>
      <time dateTime={publicationDateTime(scheduled)}>{formatMinute(scheduled.minute)}</time>
      <span className="announcement-marker-chevron" aria-hidden="true" />
    </button>
  );
}
