// 오늘의 조건을 정하는 기준 (임시값). 화면은 이 조건으로 장면을 고른다(기획서 7장).
// 엔진은 그림을 다루지 않고, 조건만 정확히 낸다.

/** 장소 시간표 (평일). from: 그날 0시부터 센 분. 위에서부터 차례로, 다음 줄의 from 전까지 */
export const PLACES = [
  { id: 'home', name: '집', from: 7 * 60 }, // 07:00 기상
  { id: 'commute', name: '출근길 지하철', from: 7 * 60 + 30 },
  { id: 'office', name: '회사', from: 8 * 60 },
  { id: 'commuteHome', name: '퇴근길 지하철', from: 18 * 60 },
  { id: 'home', name: '집', from: 19 * 60 },
] as const;

/** 잠든 동안의 장소 */
export const SLEEP_PLACE = { id: 'bedroom', name: '불 꺼진 방' } as const;

export type PlaceId = (typeof PLACES)[number]['id'] | typeof SLEEP_PLACE.id;

/** 시간대. from부터 다음 줄 전까지 (밤은 다음 날 02:00까지) */
export const TIMES_OF_DAY = [
  { id: 'morning', name: '아침', from: 7 * 60 },
  { id: 'day', name: '낮', from: 11 * 60 },
  { id: 'evening', name: '저녁', from: 17 * 60 },
  { id: 'night', name: '밤', from: 20 * 60 },
] as const;
export type TimeOfDayId = (typeof TIMES_OF_DAY)[number]['id'];

/** 계절 (달 기준) */
export const SEASONS = [
  { id: 'spring', name: '봄', months: [3, 4, 5] },
  { id: 'summer', name: '여름', months: [6, 7, 8] },
  { id: 'autumn', name: '가을', months: [9, 10, 11] },
  { id: 'winter', name: '겨울', months: [12, 1, 2] },
] as const;
export type SeasonId = (typeof SEASONS)[number]['id'];

/**
 * 날씨. 같은 게임 날짜면 모든 플레이어에게 같다(시드에서 나옴).
 * 어제 날씨가 이어질 확률(stay)이 있고, 바뀌면 그 계절의 비율대로 고른다.
 * 장마(rainySeason) 기간에는 비가 잦다.
 */
export const WEATHER = {
  kinds: [
    { id: 'clear', name: '맑음' },
    { id: 'cloudy', name: '흐림' },
    { id: 'rain', name: '비' },
    { id: 'snow', name: '눈' },
  ],
  stay: 0.5,
  climate: {
    spring: { clear: 0.5, cloudy: 0.32, rain: 0.18, snow: 0 },
    summer: { clear: 0.4, cloudy: 0.3, rain: 0.3, snow: 0 },
    autumn: { clear: 0.58, cloudy: 0.28, rain: 0.14, snow: 0 },
    winter: { clear: 0.48, cloudy: 0.32, rain: 0.05, snow: 0.15 },
  },
  rainySeason: { from: '06-20', to: '07-25', climate: { clear: 0.15, cloudy: 0.3, rain: 0.55, snow: 0 } },
} as const;
export type WeatherId = (typeof WEATHER.kinds)[number]['id'];

/**
 * 특별한 날. 한 날짜에 여러 개가 겹칠 수 있다.
 * kind
 * - monthDay: 매달 day일. 그날이 쉬는 날이면 shift 방향의 가장 가까운 거래일로 (월급은 앞당겨 준다)
 * - dateRange: 매년 from~to (MM-DD)
 * - weekday: 요일 (1 = 월요일 ... 5 = 금요일)
 * - beforeHoliday / afterHoliday: 이름에 match가 들어간 휴장일 바로 앞·뒤 거래일
 * - beforeLongBreak: 쉬는 날이 minDays일 이상 이어지기 바로 전 거래일
 * - firstTradingDayOfYear / lastTradingDayOfYear: 개장일·폐장일
 * - gameFirstDay: 이 플레이어가 게임을 처음 시작한 날
 */
export type SpecialRule =
  | { id: string; name: string; kind: 'monthDay'; day: number; shift: 'earlier' | 'later' }
  | { id: string; name: string; kind: 'dateRange'; from: string; to: string }
  | { id: string; name: string; kind: 'weekday'; weekday: number }
  | { id: string; name: string; kind: 'beforeHoliday' | 'afterHoliday'; match: string[] }
  | { id: string; name: string; kind: 'beforeLongBreak'; minDays: number }
  | { id: string; name: string; kind: 'firstTradingDayOfYear' | 'lastTradingDayOfYear' | 'gameFirstDay' };

export const SPECIAL_DAYS: SpecialRule[] = [
  { id: 'payday', name: '월급날', kind: 'monthDay', day: 25, shift: 'earlier' },
  { id: 'rentday', name: '월세 내는 날', kind: 'monthDay', day: 1, shift: 'later' },
  { id: 'beforeFestival', name: '명절 전날', kind: 'beforeHoliday', match: ['설날', '추석'] },
  { id: 'afterFestival', name: '명절 끝', kind: 'afterHoliday', match: ['설날', '추석'] },
  { id: 'beforeLongBreak', name: '연휴 전날', kind: 'beforeLongBreak', minDays: 3 },
  { id: 'ginkgo', name: '은행잎', kind: 'dateRange', from: '10-20', to: '11-10' },
  { id: 'christmasEve', name: '크리스마스이브', kind: 'dateRange', from: '12-24', to: '12-24' },
  { id: 'yearEnd', name: '연말', kind: 'dateRange', from: '12-20', to: '12-31' },
  { id: 'newYear', name: '새해', kind: 'dateRange', from: '01-01', to: '01-07' },
  { id: 'firstTradingDay', name: '개장일', kind: 'firstTradingDayOfYear' },
  { id: 'lastTradingDay', name: '폐장일', kind: 'lastTradingDayOfYear' },
  { id: 'monday', name: '월요일', kind: 'weekday', weekday: 1 },
  { id: 'friday', name: '금요일', kind: 'weekday', weekday: 5 },
  { id: 'gameFirstDay', name: '게임 첫날', kind: 'gameFirstDay' },
];

/**
 * 계좌 상태 (플레이어마다 다름). 총자산 기준 손익률.
 * 오늘 손익률이나 최근 며칠 누적 손익률 중 하나라도 기준을 넘으면 그 상태.
 */
export const ACCOUNT_MOOD = {
  recentDays: 5,
  jackpot: { today: 0.03, recent: 0.08 }, // 대박: 오늘 +3% 이상 또는 최근 5일 +8% 이상
  stuck: { today: -0.03, recent: -0.08 }, // 물림: 오늘 -3% 이하 또는 최근 5일 -8% 이하
  names: { normal: '평범', stuck: '물림', jackpot: '대박' },
} as const;
export type AccountMoodId = keyof typeof ACCOUNT_MOOD.names;
