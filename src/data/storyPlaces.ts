// 이야기 카드가 벌어지는 자리(1회차 재주행 가6). 새 판(life-v3)에만 쓴다.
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
  // 55세 「같이 동네 한 바퀴」: 평일 오전에 함께 동네를 걷는다
  'retirement-walk': { label: '동네', street: true },
};
