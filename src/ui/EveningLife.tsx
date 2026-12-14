import { useId, useLayoutEffect, useRef, useState } from 'react';
import shopIcon from '../assets/evening/shop.svg';
import savingsIcon from '../assets/evening/savings.svg';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { RECOVERY } from '../data/recovery.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { epochDayToDate } from '../engine/calendar.ts';
import { advance, formatMinute, type GameTime } from '../engine/clock.ts';
import type { RecoveryEvening as RecoveryAction, RecoveryEvent } from '../engine/recovery.ts';
import { Icon } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon, won } from './format.ts';
import { usePanelSound } from './panelSound.ts';
import { ActionButton, IconButton, Panel, TabBar, TabButton } from './UiChrome.tsx';
import './evening-life.css';

export type EveningAction = RecoveryAction | 'designatedDrive';

const tabs = [
  { id: 'today', label: '오늘' },
  { id: 'jobs', label: '부업' },
  { id: 'savings', label: '절약' },
] as const;
type EveningTab = typeof tabs[number]['id'];

const activities = {
  shopShift: {
    title: RECOVERY_COPY.shopShift.title,
    tab: 'jobs',
    minutes: RECOVERY.shiftMinutes,
    effect: `+${won(RECOVERY.shiftPay / 10_000)}만 원`,
    start: RECOVERY_COPY.shopShift.title,
  },
  budgetWeek: {
    title: RECOVERY_COPY.budgetWeek.title,
    tab: 'savings',
    minutes: RECOVERY.budgetMinutes,
    effect: `하루 ${won(RECOVERY.dailySaving / 10_000)}만 원 절약`,
    start: RECOVERY_COPY.budgetWeek.start,
  },
  designatedDrive: {
    title: DESIGNATED_DRIVER.label,
    tab: 'jobs',
    minutes: DESIGNATED_DRIVER.minutes,
    effect: signedWon(DESIGNATED_DRIVER.pay),
    start: DESIGNATED_DRIVER.offer,
  },
} as const;

const monthDay = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'UTC' });

function budgetDates(start: number, full = false) {
  const first = new Date(epochDayToDate(start));
  const last = new Date(epochDayToDate(start + RECOVERY.budgetDays - 1));
  if (full) return `${monthDay.format(first)}부터 ${monthDay.format(last)}까지`;
  const end = first.getUTCMonth() === last.getUTCMonth() ? `${last.getUTCDate()}일` : monthDay.format(last);
  return `${monthDay.format(first)}~${end}`;
}

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours && `${hours}시간`, remainder && `${remainder}분`].filter(Boolean).join(' ');
}

function ActivityIcon({ action }: { action: EveningAction }) {
  return <span className="evening-life-icon" aria-hidden="true">
    {action === 'designatedDrive'
      ? <Icon name="bag" />
      : <img src={action === 'shopShift' ? shopIcon : savingsIcon} alt="" />}
  </span>;
}

function ActivityDetail({ action, time, planStart }: { action: EveningAction; time: GameTime; planStart: number }) {
  const activity = activities[action];
  const saving = action === 'budgetWeek';
  const subtitle = saving ? budgetDates(planStart) : action === 'shopShift' ? RECOVERY_COPY.shopShift.place : DESIGNATED_DRIVER.call;
  const effect = saving ? `${won(RECOVERY.dailySaving)}원` :
    signedWon(action === 'shopShift' ? RECOVERY.shiftPay : DESIGNATED_DRIVER.pay);
  return <>
    <div className="evening-life-detail-top">
      <ActivityIcon action={action} />
      <div>
        <h3>{activity.title}</h3>
        <p>{subtitle}</p>
      </div>
    </div>
    <dl className="evening-life-facts">
      <div><dt>시간</dt><dd>{formatMinute(time.minute)} → {formatMinute(advance(time, activity.minutes).minute)}</dd></div>
      <div><dt>{saving ? '하루 절약액' : '보수'}</dt><dd>{effect}</dd></div>
      {saving && <>
        <div><dt>{RECOVERY.budgetDays}일간 절약액</dt><dd>{won(RECOVERY.budgetDays * RECOVERY.dailySaving)}원</dd></div>
        <div><dt>절약 기간</dt><dd>{RECOVERY_COPY.budgetWeek.racePreview}</dd></div>
      </>}
    </dl>
  </>;
}

export function EveningLife({ actions, time, planStart, result, budgetStart, pending, onStart, onClose }: {
  actions: readonly EveningAction[];
  time: GameTime;
  planStart: number;
  result?: RecoveryEvent;
  budgetStart?: number;
  pending: boolean;
  onStart: (action: EveningAction) => void;
  onClose: (completed: boolean) => void;
}) {
  const [tab, setTab] = useState<EveningTab>('today');
  const [selected, setSelected] = useState<EveningAction | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const returnCard = useRef<EveningAction | null>(null);
  const id = useId();
  const { cue } = usePanelSound();
  const detail = selected && (pending || actions.includes(selected)) ? selected : null;
  const completed = !pending && !!result;
  const tabLabel = tabs.find(item => item.id === (detail ? activities[detail].tab : tab))!.label;
  const close = () => { if (!pending) onClose(completed); };
  const pickTab = (next: EveningTab) => {
    if (tab === next) return;
    setTab(next);
    cue('lifeTab');
  };
  const back = () => {
    if (pending) return false;
    if (detail && !completed) {
      setSelected(null);
      return false;
    }
    close();
    return true;
  };
  useBackStep(true, 5, back, true);
  useLayoutEffect(() => {
    if (pending) {
      panel.current?.focus({ preventScroll: true });
    } else if (completed) {
      panel.current?.querySelector<HTMLElement>('.evening-life-confirm')?.focus({ preventScroll: true });
    } else if (detail) {
      panel.current?.querySelector<HTMLElement>('.evening-life-detail')?.focus({ preventScroll: true });
    } else {
      const card = returnCard.current && panel.current?.querySelector<HTMLElement>(`[data-evening-action="${returnCard.current}"]`);
      (card || panel.current?.querySelector<HTMLElement>('[aria-selected="true"]'))?.focus({ preventScroll: true });
      returnCard.current = null;
    }
  }, [completed, detail, pending]);
  useLayoutEffect(() => {
    if (selected && !detail && !completed) setSelected(null);
  }, [selected, detail, completed]);

  const options = actions.filter(action => tab === 'today' || tab === activities[action].tab);
  return <div className="evening-life-shade" onClick={event => {
    if (event.target === event.currentTarget) close();
  }}>
    <Panel framed={false} className="evening-life-panel" ref={panel} role="dialog" aria-modal="true" aria-label="생활하기"
      aria-busy={pending} tabIndex={-1} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          back();
        } else keepTabInside(event.currentTarget, event.nativeEvent);
      }}>
      <header className="evening-life-header">
        {detail && !completed && <IconButton className="evening-life-back" icon="l" label="목록으로"
          disabled={pending} onClick={back} />}
        <h2>{completed ? '완료' : detail ? tabLabel : '오늘의 생활'}</h2>
        <IconButton icon="x" label="닫기" disabled={pending} onClick={close} />
      </header>
      {completed && result ? <div className="evening-life-completion">
        <div className="recovery-evening-result" data-recovery-action={result.kind} role="status">
          <ActivityIcon action={result.kind === 'shopShift' ? 'shopShift' : 'budgetWeek'} />
          {result.kind === 'shopShift'
            ? <div><strong>{RECOVERY_COPY.shopShift.done}</strong><span>{signedWon(result.amount)}</span></div>
            : <div><strong>{RECOVERY_COPY.budgetWeek.done}</strong>{budgetStart !== undefined && <span>{budgetDates(budgetStart, true)}</span>}</div>}
        </div>
        <ActionButton className="evening-life-start evening-life-confirm" variant="primary" onClick={close}>확인</ActionButton>
      </div> : detail ? (
        <div className="evening-life-detail" tabIndex={-1}>
          <ActivityDetail action={detail} time={time} planStart={planStart} />
          <div className="evening-life-choice">
            <ActionButton variant="primary" className="evening-life-start" disabled={pending} onClick={() => onStart(detail)}>
              {activities[detail].start}
            </ActionButton>
          </div>
        </div>
      ) : <>
        <TabBar className="evening-life-tabs" aria-label="생활 카테고리" onKeyDown={event => {
          const index = tabs.findIndex(item => item.id === tab);
          const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length :
            event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length :
            event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : undefined;
          if (next === undefined) return;
          event.preventDefault();
          pickTab(tabs[next]!.id);
          event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next]?.focus({ preventScroll: true });
        }}>
          {tabs.map(item => <TabButton key={item.id} id={`${id}-${item.id}`} selected={tab === item.id}
            tabIndex={tab === item.id ? 0 : -1} aria-controls={`${id}-list`} onClick={() => pickTab(item.id)}>{item.label}</TabButton>)}
        </TabBar>
        <div className="evening-life-rows" id={`${id}-list`} role="tabpanel" aria-labelledby={`${id}-${tab}`}>
          {options.length ? options.map(action => {
            const activity = activities[action];
            return <ActionButton key={action} variant="bare" className="evening-life-row"
              data-evening-action={action} data-recovery-action={action === 'designatedDrive' ? undefined : action}
              aria-labelledby={`${id}-${action}`} onClick={() => {
                returnCard.current = action;
                setSelected(action);
              }}>
              <ActivityIcon action={action} />
              <span className="evening-life-row-text">
                <strong id={`${id}-${action}`}>{activity.title}</strong>
                <span className="evening-life-meta">{duration(activity.minutes)} · <span>{activity.effect}</span></span>
              </span>
              <Icon name="r" size={20} />
            </ActionButton>;
          }) : <p className="evening-life-empty">오늘 할 수 있는 {tabLabel === '절약' ? '절약이' : '부업이'} 없어요.</p>}
        </div>
      </>}
    </Panel>
  </div>;
}
