export const CAREER_SCHEDULE = {
  offerDaysBeforeHandover: 15,
  handoverMinute: 17 * 60,
  handoverMinutes: 60,
  contact: { from: '06-01', until: '07-01' },
  /** 새 판(life-v3)의 월말 일이 열리는 시각. 장 마감 뒤 회사에서(구판은 첫날 07:00) */
  workMinute: 15 * 60 + 30,
  work: {
    29: { from: '02-20', until: '03-01' },
    35: { from: '03-20', until: '04-01' },
    45: { from: '05-20', until: '06-01' },
  },
} as const;
