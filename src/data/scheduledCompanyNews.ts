import { SHAREHOLDER_STOCK, SHAREHOLDER_TEMPLATE, shareholderDates } from './shareholderStory.ts';

/** 공개 일정을 예고한 기업 소식. 기사 날짜는 시장의 거래일, 예정 날짜는 달력 날짜다. */
export interface ScheduledCompanyNews {
  stock: string;
  notice: { date: string; id: string };
  result: { date: string; id: string };
  scheduled: { date: string; minute: number };
  title: string;
  source: string;
}

export const FIXED_COMPANY_NEWS: readonly (ScheduledCompanyNews & { seed: string })[] = [
  {
    seed: 'live',
    stock: 'mirae-chips',
    notice: { date: '2026-01-12', id: '2026-01-12-c3:rumor' },
    result: { date: '2026-01-14', id: '2026-01-12-c3:signed' },
    scheduled: { date: '2026-01-15', minute: 30 },
    title: '공급사 선정 결과',
    source: '구매사가 공급사 선정 결과를 이 시각에 공개한다고 밝혔어요.',
  },
  {
    seed: 'life-2032',
    stock: SHAREHOLDER_STOCK,
    notice: { date: shareholderDates.announcement.date, id: `${SHAREHOLDER_TEMPLATE}:announcement` },
    result: { date: shareholderDates.earnings.date, id: `${SHAREHOLDER_TEMPLATE}:earnings` },
    scheduled: shareholderDates.earnings,
    title: '실적 발표',
    source: '회사가 실적 발표 일정을 공개했어요.',
  },
];

/** 기사 내용과 관계없이 공개 일정을 갖는 연재 유형. 양쪽 결과 모두 같은 예고를 사용한다. */
export const COMPANY_NEWS_SCHEDULE_RULES = new Map<string, {
  notice: string;
  results: readonly string[];
  maxTradingDays: number;
  title: string;
  source: string;
}>([
  ['earnings', {
    notice: 'rumor',
    results: ['beat', 'miss'],
    maxTradingDays: 5,
    title: '실적 발표',
    source: '회사가 실적 발표 일정을 공개했어요.',
  }],
]);

/** 실제 장중 시세를 나란히 보일 때 쓰는 본문. 시장 기사 원본은 가격 규격과 함께 보존한다. */
export const INTRADAY_COMPANY_NEWS_BODY = new Map<string, ReadonlyMap<string, string>>([
  ['earnings:beat', new Map([
    ['숫자는 좋았다. 그런데 이미 오른 주가는 "알던 얘기"라며 숨을 고른다.', '숫자는 좋았다. 소문이 먼저 돌고 실적 발표가 뒤따랐다.'],
    ['주말 특근은 진짜였다. 주가는 소문 때 이미 올라 오늘은 제자리다.', '주말 특근은 진짜였다. 주차장 사진이 실적 발표보다 빨랐다.'],
    ['보고서가 맞았는데 주가는 내린다. 소문에 사서 뉴스에 판다더니.', '보고서가 맞았다. 소문이 먼저 돌고 실적이 뒤따랐다.'],
  ])],
]);
