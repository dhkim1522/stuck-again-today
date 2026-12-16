// 달력: 장이 열리는 날(거래일)만 센다.
// 날짜는 'YYYY-MM-DD' 문자열, 내부 계산은 1970-01-01부터 센 날 수(epoch day)로 한다.
// 시간대 문제를 피하려고 모두 UTC 기준으로 계산한다.

const MS_PER_DAY = 86_400_000;

export function dateToEpochDay(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function epochDayToDate(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** 0 = 일요일 ... 6 = 토요일 */
export function weekday(epochDay: number): number {
  // 1970-01-01은 목요일(4)
  return (((epochDay + 4) % 7) + 7) % 7;
}

export const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const;

export class Calendar {
  private readonly holidays: Set<number>;
  private readonly holidayNames: Map<number, string>;
  /** 거래일 번호 → epoch day. 필요한 만큼 늘려 간다. */
  private readonly days: number[] = [];
  /** 거래일 0번은 시작 날짜 당일이거나, 시작 날짜가 휴일이면 그다음 거래일 */
  readonly startEpochDay: number;

  constructor(startDate: string, holidays: { date: string; name: string }[], readonly lifeMarketSeed?: string) {
    this.holidays = new Set(holidays.map((h) => dateToEpochDay(h.date)));
    this.holidayNames = new Map(holidays.map((h) => [dateToEpochDay(h.date), h.name]));
    let d = dateToEpochDay(startDate);
    while (!this.isTradingEpochDay(d)) d++;
    this.startEpochDay = d;
    this.days.push(d);
  }

  isTradingEpochDay(epochDay: number): boolean {
    const w = weekday(epochDay);
    return w !== 0 && w !== 6 && !this.holidays.has(epochDay);
  }

  /** 쉬는 날이면 이유 ('토요일', '추석' 등), 거래일이면 null */
  closedReason(epochDay: number): string | null {
    const w = weekday(epochDay);
    if (w === 6) return '토요일';
    if (w === 0) return '일요일';
    return this.holidayNames.get(epochDay) ?? null;
  }

  /** n번째 거래일의 epoch day */
  epochDayOf(index: number): number {
    if (index < 0) throw new RangeError(`거래일 번호는 0 이상: ${index}`);
    while (this.days.length <= index) {
      let d = this.days[this.days.length - 1]! + 1;
      while (!this.isTradingEpochDay(d)) d++;
      this.days.push(d);
    }
    return this.days[index]!;
  }

  dateOf(index: number): string {
    return epochDayToDate(this.epochDayOf(index));
  }

  /** 날짜 → 거래일 번호. 거래일이 아니면 -1 */
  indexOf(date: string): number {
    const target = dateToEpochDay(date);
    if (target < this.startEpochDay || !this.isTradingEpochDay(target)) return -1;
    let i = 0;
    while (this.epochDayOf(i) < target) i++;
    return this.epochDayOf(i) === target ? i : -1;
  }

  /** n번째 거래일 직전에 쉰 날들 (주말·공휴일). 0번째 날은 빈 목록 */
  closedDaysBefore(index: number): number[] {
    if (index === 0) return [];
    const out: number[] = [];
    for (let d = this.epochDayOf(index - 1) + 1; d < this.epochDayOf(index); d++) out.push(d);
    return out;
  }
}
