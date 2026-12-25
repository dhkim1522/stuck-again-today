// 이야기 7 「55세 희망퇴직」의 화면 문구. 카드와 확인 창의 {위로금}을 그 판의 금액으로 채우고,
// 특별 상여 알림과 퇴사 확인 창의 경고를 만든다(결산 줄은 Settle.tsx). 규칙은 src/engine/earlyRetirement.ts.
import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import type { Account } from '../engine/account/state.ts';
import type { GameTime } from '../engine/clock.ts';
import { retireOfferAmount, retireOfferForfeits } from '../engine/earlyRetirement.ts';
import type { Calendar } from '../engine/calendar.ts';
import { choiceWon, won } from './format.ts';

const AMOUNT = '{위로금}';

/** 문장의 {위로금}을 그 판의 위로금(선택지 금액 형식)으로 채운다 */
export function retireOfferText(text: string, account: Pick<Account, 'employment' | 'retired' | 'ledger'>): string {
  return text.includes(AMOUNT) ? text.replaceAll(AMOUNT, choiceWon(retireOfferAmount(account))) : text;
}

/** 10월 월급날 특별 상여 알림. 그날 상여가 없으면 없음 */
export function retireOfferBonusNotice(account: Pick<Account, 'ledger'>, day: number): string | undefined {
  const bonus = account.ledger.find(entry => entry.day === day && entry.kind === 'bonus');
  return bonus && EARLY_RETIREMENT_COPY.bonusNotice(won(bonus.amount));
}

/** 희망퇴직을 신청한 판이 위로금 전에 퇴사하려 할 때 확인 창에 더하는 한 줄 */
export function retireOfferForfeitNotice(account: Account, calendar: Calendar, at: GameTime): string | undefined {
  return retireOfferForfeits(account, calendar, at) ? EARLY_RETIREMENT_COPY.forfeit : undefined;
}
