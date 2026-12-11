import type { ScheduledCompanyNews } from '../data/scheduledCompanyNews.ts';
import { pct, signedWon, tone, won } from './format.ts';
import { publicationDateTime, publicationLabel, type scheduledResult } from './scheduledCompanyNews.ts';
import './company-announcement.css';

export function AnnouncementPending({ schedule, subject, showSource }: {
  schedule: ScheduledCompanyNews; subject?: string; showSource?: boolean;
}) {
  return <div className="company-announcement">
    <span className="t9 sub">{subject && `${subject} · `}{schedule.title}</span>
    <strong className="t9">발표 예정 <time dateTime={publicationDateTime(schedule.scheduled)}>{publicationLabel(schedule.scheduled)}</time></strong>
    {showSource && <span className="t9 sub">{schedule.source}</span>}
  </div>;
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
        <dt>개장 직전 내 보유</dt><dd>{won(holding.qty)}주</dd>
        <dt>개장가 기준 평가 손익</dt><dd className={tone(holdingPnl)}>{signedWon(holdingPnl)}</dd>
      </>}
      {difference !== undefined && comparisonPrice !== undefined && <>
        <dt>{holding?.qty ? '내 평균 매수가 대비' : '소문 당시 시세 대비'}</dt>
        <dd className={tone(difference)}>{signedWon(difference)} ({pct(price / comparisonPrice - 1)})</dd>
      </>}
    </dl>
  </section>;
}
