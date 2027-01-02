// 매도한 종목이 크게 오르면 알려 주기 (이슈 #372).
// 전량 매도한 종목의 지금 값이 마지막 매도 체결가보다 rate 이상 오르면 기존 상단 알림에 한 줄을 띄운다.
// 한 종목은 한 나이에 한 번, 알림 사이는 gapDays 거래일 이상. 판단은 src/ui/soldStockRise.ts.

export const SOLD_STOCK_RISE = {
  /** 마지막 매도가 대비 오름폭. 화면의 % 는 내림한 정수라 이 값보다 작게 보이지 않는다 */
  rate: 0.3,
  /** 알림과 알림 사이의 최소 거래일 */
  gapDays: 15,
} as const;

/** 상단 알림 한 줄. pct 는 내림한 정수 */
export function soldRiseText(name: string, pct: number): string {
  return `${name} 주식이 매도한 가격보다 ${pct}% 올랐어요`;
}

/** 상단 알림의 작은 꼬리표 */
export const SOLD_RISE_TAG = '시세';
