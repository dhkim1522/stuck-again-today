import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { EMPLOYMENT_COPY as copy } from '../data/employmentCopy.ts';
import type { GameTime } from '../engine/clock.ts';
import type { EmploymentAction, EmploymentApplication } from '../engine/employment.ts';
import { livingCosts } from '../engine/player.ts';
import { ArticleRow } from './ArticleRow.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { employmentForGame, employmentDate, employmentMoney, employmentRange, employmentDeadline, commitEmployment,
  investmentLivelihood } from './employmentPlay.ts';
import { won } from './format.ts';
import type { Game } from './game.ts';
import { LifeChoiceActions } from './LifeChoiceActions.tsx';
import { useCloser } from './motion.ts';
import { ConfirmationPanel, EmptyState, IconButton, PanelHeader } from './UiChrome.tsx';
import './employment-panel.css';

type Page = 'career' | 'jobs' | 'applications';

const specialty = {
  audit: '월말 검산',
  collaboration: '부서 간 협업',
  improvement: '업무 개선',
  overtime: '업무 마무리',
  weekendWork: '업무 마무리',
} as const;

function applicationStatus(game: Game, application: EmploymentApplication): {
  label: string;
  tone?: 'warning' | 'life';
  detail: ReactNode;
} {
  const { status, appliedDate, deadline, deadlineDate, readyAt, decidedDate, resultDate, offerSalary, age } = application;
  switch (status) {
    case 'applied':
      return { label: '지원 완료', detail: `지원 ${employmentDate(appliedDate)} · 연락 ${employmentDate(game.world.calendar.dateOf(readyAt.day))} 예정` };
    case 'interview':
      return { label: '면접 요청', tone: 'warning', detail: <><em>답변 기한 {employmentDeadline(deadlineDate, deadline)}</em> · 면접 {EMPLOYMENT_RULES.interviewMinutes}분</> };
    case 'waiting':
      return { label: '결과 대기', detail: `결과 발표 ${employmentDate(game.world.calendar.dateOf(readyAt.day))} 예정` };
    case 'offered':
      return { label: application.source === 'scout' ? '스카우트 제안' : '합격', tone: 'life',
        detail: <>월 {employmentMoney(offerSalary!)} · <em>수락 {employmentDeadline(deadlineDate, deadline)}까지</em></> };
    case 'rejected':
      return { label: '불합격', detail: employmentDate(resultDate ?? appliedDate, age !== game.life?.age) };
    case 'accepted': {
      const pending = game.account.employment?.pending?.applicationId === application.id;
      return { label: pending ? '입사 예정' : '수락', tone: 'life', detail: <>월 {employmentMoney(offerSalary!)} · {pending
        ? `${employmentDate(game.account.employment!.pending!.date)} 첫 출근`
        : `${employmentDate(decidedDate ?? appliedDate, age !== game.life?.age)} 수락`}</> };
    }
    case 'declined':
      return { label: '거절', detail: `${employmentDate(decidedDate ?? appliedDate, age !== game.life?.age)} ${offerSalary ? '제안' : '면접 요청'} 거절` };
    case 'expired':
      return { label: '기한 만료', detail: `${employmentDate(decidedDate ?? deadlineDate, age !== game.life?.age)} ${offerSalary ? '수락' : '답변'} 기한 만료` };
  }
}

export function EmploymentPanel({ game, t, closer, onClose }: {
  game: Game;
  t: GameTime;
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
}) {
  const id = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const cancelResign = useRef<HTMLButtonElement>(null);
  const confirmResign = useRef<HTMLButtonElement>(null);
  const confirmingPanel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const returnLabel = useRef<string | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const [page, setPage] = useState<Page>('career');
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const view = employmentForGame(game, t);
  const costs = livingCosts(game.account);
  const finances = view?.mode === 'investor' ? investmentLivelihood(game.account) : undefined;
  const stage = document.getElementById('stage');

  const goTo = (next: Page) => {
    setMessage(undefined);
    setPage(next);
  };
  const dismissConfirmation = () => {
    if (busy.current) return false;
    returnLabel.current = copy.resign;
    setMessage(undefined);
    setConfirm(false);
  };
  const back = () => {
    if (busy.current) return false;
    if (confirm) {
      dismissConfirmation();
      return false;
    }
    if (page !== 'career') {
      returnLabel.current = copy[page];
      goTo('career');
      return false;
    }
    onClose();
  };
  useCloser(closer, back);
  useBackStep(true, 3, back, true);
  useLayoutEffect(() => {
    if (confirm) {
      (pending ? confirmingPanel : message?.error ? confirmResign : cancelResign).current?.focus({ preventScroll: true });
    } else if (message) {
      feedback.current?.focus({ preventScroll: true });
    } else {
      const label = returnLabel.current;
      const previous = label && [...(content.current?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? [])]
        .find(button => button.textContent.trim() === label);
      (previous || closeButton.current)?.focus({ preventScroll: true });
    }
    returnLabel.current = null;
  }, [page, confirm, pending, message]);

  const takeAction = async (action: EmploymentAction, text: string) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setMessage(undefined);
    try {
      if (!await commitEmployment(game, action)) {
        setMessage({ text: copy.retry, error: true });
        return;
      }
      setConfirm(false);
      setMessage({ text });
    } catch {
      setMessage({ text: copy.retry, error: true });
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  if (!view) return null;
  const { mode, employer, salary, openings, applications, canChange } = view;
  const change = view.pending;
  const openJobs = () => goTo('jobs');
  const openApplications = () => goTo('applications');

  return <>
    <div className="chapter-more-content" inert={confirm}>
      <div className="nb-page">
        <PanelHeader title={copy[page]} actions={pending ? undefined : <IconButton icon="x" ref={closeButton}
          label={page === 'career' ? '내 정보로 돌아가기' : '직업으로 돌아가기'} onClick={back} />} />
        <div ref={content} className="employment-content" aria-busy={pending}>
          {!confirm && message && <p ref={feedback} tabIndex={-1} className={`t9 employment-feedback${message.error ? ' warn-t' : ''}`}
            role={message.error ? 'alert' : 'status'}>{message.text}</p>}
          {page === 'career' && <>
            <section className="employment-section">
              <h2 className="t9">{mode === 'employed' && employer?.id !== 'first-office' ? employer?.name : copy[mode]}</h2>
              <div className="employment-copy">
                {mode === 'employed' && <p className="employment-emphasis">월 실수령 {employmentMoney(salary)}</p>}
                {mode === 'unemployed' && <p className="sub">월급 없음</p>}
                {mode === 'investor' && finances && <>
                  <p className="sub">월세 {employmentMoney(costs.rent)} · 하루 생활비 {won(costs.livingPerDay)}원</p>
                  <p className="sub">30일 기준 {employmentMoney(costs.rent + costs.livingPerDay * 30)}</p>
                  <p className="employment-emphasis">전업 후 실현 손익 {finances.realized > 0 ? '+' : ''}{employmentMoney(finances.realized)}</p>
                  <p className="sub">같은 기간 생활비·월세 {employmentMoney(finances.livingExpenses)}</p>
                </>}
                {change?.mode === 'employed' && <p role="status">{employmentDate(change.date)} {change.employer.name} 첫 출근</p>}
                {change?.mode === 'unemployed' && <p role="status">{employmentDate(change.date)}부터 월급 없음</p>}
                {change?.mode === 'investor' && <p role="status">{employmentDate(change.date)}부터 전업 투자</p>}
              </div>
            </section>
            <LifeChoiceActions choices={[
              { key: 'jobs', label: copy.jobs, disabled: pending, onClick: openJobs },
              { key: 'applications', label: copy.applications, disabled: pending, onClick: openApplications },
              ...(mode === 'employed' ? [{ key: 'resign', label: copy.resign, disabled: pending || !canChange, onClick: () => { setMessage(undefined); setConfirm(true); } }]
                : mode === 'unemployed' ? [{ key: 'investor', label: copy.invest, disabled: pending || !canChange,
                  onClick: () => void takeAction({ kind: 'investor' }, copy.startInvesting) }] : []),
            ]} />
          </>}
          {page === 'jobs' && (openings.length ? openings.map(opening => (
            <section key={opening.id} className="employment-section">
              <h2 className="t9">{opening.employer.name}</h2>
              <div className="employment-copy">
                <p className="employment-emphasis">월 실수령 {employmentRange(opening.minSalary, opening.maxSalary)}</p>
                <p className="sub">선호 경력 {opening.experience}년{opening.specialty && ` · ${specialty[opening.specialty]}`} · 면접 {EMPLOYMENT_RULES.interviewMinutes}분</p>
              </div>
              <LifeChoiceActions choices={[{
                key: opening.id, label: copy.apply, disabled: pending,
                onClick: () => void takeAction({ kind: 'apply', id: opening.id }, `${opening.employer.name}에 지원서를 보냈다.`),
              }]} />
            </section>
          )) : <EmptyState icon="calendar" title="지원할 수 있는 채용 공고가 없어요." />)}
          {page === 'applications' && (applications.length ? <div className="employment-applications">
            {applications.map(application => {
              const { label, tone, detail } = applicationStatus(game, application);
              return <ArticleRow key={application.id} id={application.id} title={application.employer.name}
                status={{ label, tone }} detail={detail} />;
            })}
          </div> : <EmptyState icon="calendar" title="지원 현황이 없어요." />)}
        </div>
      </div>
    </div>
    {confirm && stage && createPortal(
      <div className="event-layer set-layer exit-layer">
        <div className="scrim" aria-hidden="true" onClick={dismissConfirmation} />
        <ConfirmationPanel ref={confirmingPanel} className="exit-confirm" idPrefix={`${id}-resign`}
          title={copy.resignTitle}
          description={`다음 거래일부터 월급이 중단돼요. 일한 기간의 급여는 정산돼요. 월세 ${employmentMoney(costs.rent)}과 하루 생활비 ${won(costs.livingPerDay)}원은 계속 나가요. 30일 기준 ${employmentMoney(costs.rent + costs.livingPerDay * 30)}이에요.`}
          feedback={message?.error && <p className="t9" role="alert">{message.text}</p>}
          cancel={{ label: copy.cancelResign, ref: cancelResign, onClick: dismissConfirmation }}
          confirm={{ label: copy.confirmResign, ref: confirmResign, onClick: () => void takeAction({ kind: 'resign' }, copy.resigned) }}
          busy={pending} tabIndex={-1}
          onKeyDown={event => {
            event.stopPropagation();
            if (event.key === 'Escape') {
              event.preventDefault();
              dismissConfirmation();
            } else keepTabInside(event.currentTarget, event.nativeEvent);
          }} />
      </div>, stage)}
  </>;
}
