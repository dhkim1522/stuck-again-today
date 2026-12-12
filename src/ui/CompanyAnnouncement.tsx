import type { ScheduledCompanyNews } from '../data/scheduledCompanyNews.ts';
import { formatMinute } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { pct, signedWon, tone, won } from './format.ts';
import type { NewsEntry } from './news.ts';
import { publicationDateTime, publicationLabel, publicationTime, type intradayAnnouncementResult, type scheduledResult } from './scheduledCompanyNews.ts';
import './company-announcement.css';

export function AnnouncementPending({ schedule, subject, showSource, minutesLeft, onStock }: {
  schedule: ScheduledCompanyNews; subject?: string; showSource?: boolean; minutesLeft?: number;
  onStock?(stock: string): void;
}) {
  const pending = <>
    <span className="t9 sub">{subject && `${subject} · `}{schedule.title}</span>
    <strong className="t9">발표 예정 <time dateTime={publicationDateTime(schedule.scheduled)}>{publicationLabel(schedule.scheduled)}</time></strong>
    {minutesLeft !== undefined && <span className="t9 sub">발표까지 {minutesLeft}분</span>}
    {showSource && <span className="t9 sub">{schedule.source}</span>}
  </>;
  if (onStock) return <button type="button" className="company-announcement company-announcement-link"
    onClick={() => onStock(schedule.stock)}>
    <span>{pending}</span>
    <Icon name="r" size={20} />
  </button>;
  return <div className="company-announcement">{pending}</div>;
}

export function AnnouncementArticle({ entry, title, actionLabel, onOpen }: {
  entry: NewsEntry; title: string; actionLabel?: string; onOpen(entry: NewsEntry): void;
}) {
  const publication = publicationTime(entry);
  return <button type="button" className="company-announcement company-announcement-link"
    data-news-id={entry.item.id} aria-haspopup="dialog" onClick={() => onOpen(entry)}>
    <span>
      <strong className="t9">{title}</strong>
      <time className="t9 sub" dateTime={publicationDateTime(publication)}>{publicationLabel(publication)}</time>
    </span>
    {actionLabel ? <span className="company-announcement-action">
      {actionLabel}<Icon name="r" size={20} />
    </span> : <Icon name="r" size={20} />}
  </button>;
}

export function AnnouncementIntraday({ result }: {
  result: NonNullable<ReturnType<typeof intradayAnnouncementResult>>;
}) {
  const { price, previousPrice, previous, holding } = result;
  const change = price / previousPrice - 1;
  const pnl = holding ? (price - holding.avg) * holding.qty : 0;
  return <section className="company-announcement company-intraday" aria-label="발표 직후 시세와 평가 손익">
    <span className="t9 sub">발표 당시 주가</span>
    <strong className="t11b company-intraday-price">{won(price)}원 <span className={tone(change)}>{pct(change)}</span></strong>
    <span className="t9 sub"><time dateTime={publicationDateTime(previous)}>{formatMinute(previous.minute)}</time> 발표 직전 {won(previousPrice)}원 대비</span>
    {holding && <dl className="company-opening-metrics t9">
      <dt>발표 직전 보유 수량</dt><dd>{won(holding.qty)}주</dd>
      {holding.qty > 0 && <><dt>평균 매수가</dt><dd>{won(holding.avg)}원</dd></>}
      <dt>평가 손익</dt><dd className={tone(pnl)}>{signedWon(pnl)}</dd>
    </dl>}
  </section>;
}

export function AnnouncementOpening({ result }: {
  result: NonNullable<ReturnType<typeof scheduledResult>>;
}) {
  const { market, open } = result;
  const when = <time dateTime={publicationDateTime(open)}>{publicationLabel(open)}</time>;
  if (!market) return <div className="company-announcement t9 sub"><span>정규장은 {when}에 열려요.</span></div>;

  const { price, base, holding, noticePrice } = market;
  const change = price / base - 1;
  const comparisonPrice = holding?.qty ? holding.avg : noticePrice;
  const difference = comparisonPrice === undefined ? undefined : price - comparisonPrice;
  const holdingPnl = holding ? (price - holding.avg) * holding.qty : 0;

  return <section className="company-announcement" aria-label="정규장 개장">
    <span className="t9 sub">정규장 개장가 · {when}</span>
    <strong className="t11b">{won(price)}원 <span className={tone(change)}>{pct(change)}</span></strong>
    <span className="t9 sub">전일 정규장 종가 {won(base)}원 대비</span>
    <dl className="company-opening-metrics t9">
      {holding && <>
        <dt>개장 직전 보유 수량</dt><dd>{won(holding.qty)}주</dd>
        <dt>개장가 기준 평가 손익</dt><dd className={tone(holdingPnl)}>{signedWon(holdingPnl)}</dd>
      </>}
      {difference !== undefined && comparisonPrice !== undefined && <>
        <dt>{holding?.qty ? '내 평균 매수가 대비' : '소문 당시 시세 대비'}</dt>
        <dd className={tone(difference)}>{signedWon(difference)} ({pct(price / comparisonPrice - 1)})</dd>
      </>}
    </dl>
  </section>;
}
