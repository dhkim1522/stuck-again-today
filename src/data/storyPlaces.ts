// 이야기 카드가 벌어지는 자리(1회차 재주행 가6). 새 판(life-v3)에만 쓴다.
import type { LifeCardTime } from './lifeCardTimes.ts';
import type { StoryPlace } from './lifeStoryBundle.ts';

/**
 * 집 안에서 벌어지는 저녁 카드. 직장에 다니는 판은 퇴근해 집에 닿은 뒤(시간표의 19:00)부터 보여 준다.
 * 카드가 열리는 창(서버 재생이 받는 시각)은 그대로 두어, 예전에 18시대에 고른 저장도 그대로 통과한다.
 */
export const HOME_STORY_CARDS: readonly string[] = [
  'household-renewal', // 35세 「갱신 봉투」: 식탁 위의 봉투
  'household-book-and-account', // 45세 「장부와 계좌」: 장부를 펼친다
  'lease-contract', // 35세 「집을 보고 난 뒤」: 계약 조건을 다시 본다
  'lease-midlife', // 45세 「창가의 자리」: 집 창가
  'lease-retirement', // 55세 「집에서 맞을 아침」: 집 안을 둘러본다
  'neighbor-introduction', // 55세 「이웃의 초대」: 복도에서 만난 이웃
];

/** 소개팅 상대 이야기 가운데 시간표의 장소(회사)와 다른 곳에서 벌어지는 카드 */
export const BLIND_DATE_STORY_PLACES: Readonly<Record<string, StoryPlace>> = {
  // 55세 「같이 동네 한 바퀴」: 평일 오전(새 판에서 회사에 다니는 판은 저녁 19시)에 함께 동네를 걷는다
  'retirement-walk': { label: '동네', street: true },
};

/**
 * 사무실 시간표의 화장실 칸(10:40~11:00, 14:10~14:30)에 열려도 그 칸에 두는 카드. 새 판(life-v3)에서 회사에 열린
 * 다른 카드(생활 카드, 희망퇴직 공고처럼 모니터·책상이 나오는 이야기 카드)는 열려 있는 동안 책상 자리를 띄운다
 */
export const OFFICE_STALL_CARDS: readonly string[] = [
  'lunch-bet-mid', // 점심 내기 「두 시의 순위」: 화장실 가는 길에 시세를 한 번 더 본다
];

/** 동네 골목. 카드가 열려 있는 동안 시계 옆에 「동네」, 배경은 그 시각 날씨의 골목 */
const NEIGHBORHOOD: StoryPlace = { label: '동네', street: true };

/**
 * 생활 카드가 시간표의 「집」 시간(재직하지 않는 판은 하루 내내, 재직 판은 07:00과 19:00 뒤)에 열릴 때의 자리.
 * 카드의 때(data/lifeCardTimes.ts)로 가른다. 밖에서 벌어지는 카드(밖·끼니·저녁 약속·늦은 점심)는 「동네」,
 * 집 갈래는 「집」. 출퇴근 갈래(지하철·개찰구)는 재직하지 않는 판에서만 「동네」다(재직 판은 출퇴근 시간에만 뜬다).
 * 재직 판의 회사·점심·출퇴근길에 열린 카드는 시간표의 장소 그대로 둔다. 새 판(life-v3)에만 쓴다.
 */
export const LIFE_CARD_HOME_TIME_PLACES: Readonly<Partial<Record<LifeCardTime, { employed?: StoryPlace; jobless: StoryPlace }>>> = {
  out: { employed: NEIGHBORHOOD, jobless: NEIGHBORHOOD },
  meal: { employed: NEIGHBORHOOD, jobless: NEIGHBORHOOD },
  dinner: { employed: NEIGHBORHOOD, jobless: NEIGHBORHOOD },
  idleLunch: { jobless: NEIGHBORHOOD },
  daytime: { jobless: NEIGHBORHOOD },
  commute: { jobless: NEIGHBORHOOD },
  home: { employed: { label: '집' }, jobless: { label: '집' } },
};
