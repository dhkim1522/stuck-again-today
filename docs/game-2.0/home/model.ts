// 집 규칙의 계산식. 기준 설명은 rules.md. 구현할 때 이 파일의 함수와 상수를 제품 코드로 옮긴다.
import { Rng } from '../../../src/engine/rng.ts';

export const HOME = {
  jeonse: { deposit: 15_000_000, monthly: 500_000, moving: 1_000_000 },
  first: { price: 150_000_000, down: 30_000_000, contract: 3_000_000 },
  /** 대출은 집값의 80%까지, 많아도 1억 2천만 원. 45세에 사는 집에도 같다 */
  loanRate: 0.8, loanCap: 120_000_000,
  rate: 0.04,
  /** 대출은 언제 사든 65세 12월에 끝난다 */
  lastPayment: '2062-12',
  /** 대출이 끝난 집의 관리비 */
  paidOffMonthly: 150_000,
  /** 집을 팔고 나올 때 드는 이사비 */
  sellMoving: 1_000_000,
  /** 전세나 45세 집을 계약하고 남아 있어야 하는 돈. 다음 월급날까지의 생활비 */
  leftover: 1_500_000,
  /** 집이나 보증금이 있는 판은 움직이는 돈이 이만큼 모자랄 때부터 유예를 센다 */
  crisisLine: 2_000_000,
  /** 유예가 끝나 저절로 팔릴 때 깎이는 비율 */
  forcedDiscount: 0.1,
} as const;

/** 한 번의 세월에 집값이 움직이는 폭. [확률, 최소, 최대] */
export const PRICE_BANDS = [
  [0.35, -0.25, -0.08],
  [0.20, -0.08, 0.08],
  [0.30, 0.08, 0.45],
  [0.15, 0.50, 1.00],
] as const;

/** 지난 세월에 오르내린 폭은 절반만 남는다. 많이 오른 집은 식기 쉽고, 내린 집은 회복하기 쉽다 */
export const PRICE_MEMORY = 0.5;

/** 29세와 35세의 집값은 늘 같다. 45·55·67세의 집값은 판의 씨앗으로 정한다 */
export function homePrice(runSeed: string, age: number): number {
  let price: number = HOME.first.price;
  for (const reveal of [45, 55, 67]) {
    if (age < reveal) break;
    const rng = Rng.of(runSeed, 'home-price', reveal);
    let u = rng.next();
    let change = 0;
    for (const [share, low, high] of PRICE_BANDS) {
      if (u < share) { change = low + (high - low) * (u / share); break; }
      u -= share;
    }
    const kept = HOME.first.price * (price / HOME.first.price) ** PRICE_MEMORY;
    price = Math.round(kept * (1 + change) / 1_000_000) * 1_000_000;
  }
  return price;
}

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
export const monthsBetween = (from: string, to: string) => monthIndex(to) - monthIndex(from);

export interface HomeLoan { principal: number; /** 잔금을 낸 달. 다음 달부터 갚는다 */ month: string }
export const loanTerm = (loan: HomeLoan) => monthsBetween(loan.month, HOME.lastPayment);

/** 매달 내는 돈. 만 원 단위로 버린다 */
export function loanPayment(loan: HomeLoan): number {
  const r = HOME.rate / 12;
  return Math.floor(loan.principal * r / (1 - (1 + r) ** -loanTerm(loan)) / 10_000) * 10_000;
}

/** 그 달의 납부가 끝난 뒤 남은 대출 */
export function loanBalance(loan: HomeLoan, month: string): number {
  const term = loanTerm(loan);
  const paid = Math.max(0, Math.min(term, monthsBetween(loan.month, month)));
  const g = 1 + HOME.rate / 12;
  return Math.round(loan.principal * (g ** term - g ** paid) / (g ** term - 1) / 10_000) * 10_000;
}

export const loanFor = (price: number) => Math.min(HOME.loanCap, Math.floor(price * HOME.loanRate));

/** 35세에 산 집의 표준 대출. 집이 없는 판이 세월 동안 모은 돈의 기준이기도 하다 */
export const STANDARD_LOAN: HomeLoan = { principal: HOME.first.price - HOME.first.down, month: '2032-12' };
/** 지난 나이의 마지막 납부 달과 새 나이의 첫 아침까지 끝난 납부 달 */
export const GAP_MONTHS: Record<number, readonly [string, string]> = {
  45: ['2033-01', '2042-01'], 55: ['2043-01', '2052-01'], 67: ['2053-01', '2064-01'],
};
export function gapSaving(age: number): number {
  const gap = GAP_MONTHS[age];
  return gap ? loanBalance(STANDARD_LOAN, gap[0]) - loanBalance(STANDARD_LOAN, gap[1]) : 0;
}
