import { RECOVERY } from '../data/recovery.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { epochDayToDate } from '../engine/calendar.ts';
import type { RecoveryEvening as EveningAction, RecoveryEvent } from '../engine/recovery.ts';
import { signedWon, won } from './format.ts';
import { ActionButton } from './UiChrome.tsx';
import './recovery-evening.css';

const monthDay = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'UTC' });

export function RecoveryEvening({ actions, result, budgetStart, onChoose }: {
  actions: readonly EveningAction[];
  result: RecoveryEvent | undefined;
  budgetStart: number | undefined;
  onChoose: (action: EveningAction) => void;
}) {
  const { shopShift, budgetWeek } = RECOVERY_COPY;
  return <div className="recovery-evening">
    {actions.map(action => <ActionButton key={action} className="recovery-evening-action"
      variant="bare" data-recovery-action={action} onClick={() => onChoose(action)}>
      <strong>{RECOVERY_COPY[action].title}</strong>
      <span className="recovery-evening-meta">
        {action === 'shopShift' ? `${RECOVERY.shiftMinutes}분 · +${won(RECOVERY.shiftPay / 10_000)}만 원` : `${RECOVERY.budgetMinutes}분`}
      </span>
      {action === 'budgetWeek' && <span className="recovery-evening-detail">
        {RECOVERY.budgetDays}일간 하루 {won(RECOVERY.dailySaving / 10_000)}만 원 절약 · {budgetWeek.race}
      </span>}
    </ActionButton>)}
    {result && <div className="recovery-evening-result" data-recovery-action={result.kind} role="status">
      {result.kind === 'shopShift'
        ? <><strong>{shopShift.done}</strong> <span className="recovery-evening-meta">{signedWon(result.amount)}</span></>
        : budgetStart !== undefined && <><strong>{budgetWeek.done}</strong>
          <span className="recovery-evening-detail">
            {monthDay.format(new Date(epochDayToDate(budgetStart)))}부터 {monthDay.format(new Date(epochDayToDate(budgetStart + RECOVERY.budgetDays - 1)))}까지
          </span>
        </>}
    </div>}
  </div>;
}
