// 생활 카드의 돈이 드는 선택지를 잔액으로 막는다(1회차 재주행 가7). 새 판(life-v3) 화면에서만 쓴다.
// 막는 것은 화면의 버튼뿐이다. 엔진과 서버 재생은 예전처럼 받아 예전 저장도 그대로 통과한다.

export const LIFE_CARD_SHORTFALL = '보유 현금이 부족해요.';

/**
 * 선택지마다 잔액이 모자라 막히는지. 가진 현금보다 많이 나가는 선택지를 막되,
 * 가장 덜 나가는 선택지는 남긴다(세탁기 고장처럼 어느 쪽이든 돈이 나가는 카드가 멈추지 않게).
 */
export function lifeChoicesShort(choices: readonly { cash: number }[], cash: number): boolean[] {
  const cheapest = Math.max(...choices.map(choice => choice.cash));
  return choices.map(choice => choice.cash < 0 && -choice.cash > cash && choice.cash < cheapest);
}
