import { useId, useLayoutEffect, useRef, useState } from 'react';
import savingsIcon from '../assets/evening/savings.svg';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { EMPLOYMENT_COPY } from '../data/employmentCopy.ts';
import { DESIGNATED_DRIVER } from '../data/designatedDriver.ts';
import { RECOVERY } from '../data/recovery.ts';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { SIDE_JOB_COPY } from '../data/sideJobs.ts';
import { SIDE_JOB_WAGES } from '../data/sideJobWages.ts';
import { epochDayToDate } from '../engine/calendar.ts';
import { advance, formatMinute, type GameTime } from '../engine/clock.ts';
import type { RecoveryEvening as RecoveryAction } from '../engine/recovery.ts';
import { Icon } from './art.tsx';
import { BackButton } from './BackButton.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { choiceWon } from './format.ts';
import { usePanelSound } from './panelSound.ts';
import { activityDuration, SideJobIcon } from './SideJobCompletion.tsx';
import { ActionButton, EmptyState, IconButton, Panel, TabBar, TabButton } from './UiChrome.tsx';
import './evening-life.css';

export type EveningAction = RecoveryAction | 'designatedDrive' | 'overtime';

const tabs = [
  { id: 'today', label: '오늘', empty: '오늘 가능한 활동 없음' },
  { id: 'jobs', label: '부업', empty: '오늘 가능한 부업 없음' },
  { id: 'savings', label: '절약', empty: '오늘 가능한 절약 없음' },
] as const;
type EveningTab = typeof tabs[number]['id'];

const hourlyPay = choiceWon(SIDE_JOB_WAGES.hourlyPay);
const activities = {
  shopShift: {
    title: RECOVERY_COPY.shopShift.title,
    tab: 'jobs',
    start: RECOVERY_COPY.shopShift.title,
  },
  budgetWeek: {
    title: RECOVERY_COPY.budgetWeek.title,
    tab: 'savings',
    minutes: RECOVERY.budgetMinutes,
    effect: `하루 ${choiceWon(RECOVERY.dailySaving)} 절약`,
    start: RECOVERY_COPY.budgetWeek.start,
  },
  overtime: {
    title: EMPLOYMENT_COPY.overtime,
    tab: 'today',
    start: EMPLOYMENT_COPY.startOvertime,
  },
  designatedDrive: {
    title: DESIGNATED_DRIVER.label,
    tab: 'jobs',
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

function ActivityIcon({ action }: { action: EveningAction }) {
  if (action === 'overtime') return <span className="evening-life-icon" aria-hidden="true"><Icon name="calendar" size={20} /></span>;
  if (action !== 'budgetWeek') return <SideJobIcon kind={action} className="evening-life-icon" />;
  return <span className="evening-life-icon" aria-hidden="true"><img src={savingsIcon} alt="" /></span>;
}

function ActivityDetail({ action, time, planStart }: { action: EveningAction; time: GameTime; planStart: number }) {
  const activity = activities[action];
  const saving = action === 'budgetWeek';
  const subtitle = saving ? budgetDates(planStart) : action === 'shopShift' ? RECOVERY_COPY.shopShift.place : DESIGNATED_DRIVER.call;
  const overtime = action === 'overtime';
  const minutes = saving ? RECOVERY.budgetMinutes : EMPLOYMENT_RULES.overtimeMinutes;
  const endsAt = saving || overtime ? formatMinute(advance(time, minutes).minute) : SIDE_JOB_COPY.closingTime;
  return <>
    <div className="evening-life-detail-top">
      <ActivityIcon action={action} />
      <div>
        <h3>{activity.title}</h3>
        {!overtime && <p>{subtitle}</p>}
      </div>
    </div>
    <dl className="evening-life-facts">
      <div><dt>시간</dt><dd>{formatMinute(time.minute)} → {endsAt}</dd></div>
      {!overtime && <div><dt>{saving ? '하루 절약액' : '시급'}</dt><dd>{saving ? choiceWon(RECOVERY.dailySaving) : hourlyPay}</dd></div>}
      {saving && <>
        <div><dt>{RECOVERY.budgetDays}일간 절약액</dt><dd>{choiceWon(RECOVERY.budgetDays * RECOVERY.dailySaving)}</dd></div>
        <div><dt>주말 경마</dt><dd>{RECOVERY_COPY.budgetWeek.racePreview}</dd></div>
      </>}
    </dl>
    {!saving && !overtime && <p className="evening-life-pay-guide">{SIDE_JOB_COPY.payGuide}</p>}
  </>;
}

export function EveningLife({ actions, time, planStart, budgetComplete, budgetStart, pending, feedback, onStart, onClose }: {
  actions: readonly EveningAction[];
  time: GameTime;
  planStart: number;
  budgetComplete: boolean;
  budgetStart?: number;
  pending: boolean;
  feedback?: string;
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
  const completed = !pending && budgetComplete;
  const activeTab = tabs.find(item => item.id === (detail ? activities[detail].tab : tab))!;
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
        {detail && !completed && <BackButton className="evening-life-back" label="목록으로"
          disabled={pending} onClick={back} />}
        <h2>{completed ? '완료' : detail ? activeTab.label : '오늘의 생활'}</h2>
        <IconButton icon="x" label="닫기" disabled={pending} onClick={close} />
      </header>
      {completed ? <div className="evening-life-completion">
        <div className="recovery-evening-result" data-recovery-action="budgetWeek" role="status">
          <ActivityIcon action="budgetWeek" />
          <div><strong>{RECOVERY_COPY.budgetWeek.start}</strong>{budgetStart !== undefined && <span>{budgetDates(budgetStart, true)}</span>}</div>
        </div>
        <ActionButton className="evening-life-start evening-life-confirm" variant="primary" onClick={close}>확인</ActionButton>
      </div> : detail ? (
        <div className="evening-life-detail" tabIndex={-1}>
          <ActivityDetail action={detail} time={time} planStart={planStart} />
          {feedback && <p className="t9 warn-t" role="alert">{feedback}</p>}
          <div className="evening-life-choice">
            <ActionButton variant="primary" className="evening-life-start" disabled={pending} onClick={() => onStart(detail)}>
              {activities[detail].start}
            </ActionButton>
          </div>
        </div>
      ) : <>
        <TabBar className="evening-life-tabs" aria-label="생활 카테고리">
          {tabs.map(item => <TabButton key={item.id} id={`${id}-${item.id}`} selected={tab === item.id}
            aria-controls={`${id}-list`} onClick={() => pickTab(item.id)}>{item.label}</TabButton>)}
        </TabBar>
        <div className="evening-life-rows" id={`${id}-list`} role="tabpanel" aria-labelledby={`${id}-${tab}`}>
          {options.length ? options.map(action => {
            const activity = activities[action];
            return <ActionButton key={action} variant="bare" className="evening-life-row"
              data-evening-action={action} data-recovery-action={action === 'designatedDrive' || action === 'overtime' ? undefined : action}
              aria-labelledby={`${id}-${action}`} onClick={() => {
                returnCard.current = action;
                setSelected(action);
              }}>
              <ActivityIcon action={action} />
              <span className="evening-life-row-text">
                <strong id={`${id}-${action}`}>{activity.title}</strong>
                {action === 'budgetWeek' ? (
                  <span className="evening-life-meta">{activityDuration(activities.budgetWeek.minutes)} · <span>{activities.budgetWeek.effect}</span></span>
                ) : action === 'overtime' ? (
                  <span className="evening-life-meta">{activityDuration(EMPLOYMENT_RULES.overtimeMinutes)}</span>
                ) : (
                  <span className="evening-life-meta">{SIDE_JOB_COPY.closingGuide} · <span>시급 {hourlyPay}</span></span>
                )}
              </span>
              <Icon name="r" size={20} />
            </ActionButton>;
          }) : <EmptyState icon="calendar" title={activeTab.empty} />}
        </div>
      </>}
    </Panel>
  </div>;
}
