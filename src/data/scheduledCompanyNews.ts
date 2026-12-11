/** 공개 일정을 예고한 기업 소식. 기사 날짜는 시장의 거래일, 예정 날짜는 달력 날짜다. */
export interface ScheduledCompanyNews {
  seed: string;
  stock: string;
  notice: { date: string; id: string };
  result: { date: string; id: string };
  scheduled: { date: string; minute: number };
  title: string;
  source: string;
}

export const SCHEDULED_COMPANY_NEWS: readonly ScheduledCompanyNews[] = [
  {
    seed: 'live',
    stock: 'mirae-chips',
    notice: { date: '2026-01-12', id: '2026-01-12-c3:rumor' },
    result: { date: '2026-01-14', id: '2026-01-12-c3:signed' },
    scheduled: { date: '2026-01-15', minute: 30 },
    title: '공급사 선정 결과',
    source: '구매사가 공급사 선정 결과를 이 시각에 공개한다고 밝혔어요.',
  },
];
