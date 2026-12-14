import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import racehorseArt from '../assets/weekend/racehorse.png';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { RACE_HORSES, RACE_STAKES, type RaceChoice, type RaceHorseNumber, type RaceResult, type RaceStake } from '../data/weekendRace.ts';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { signedWon, won } from './format.ts';
import { reducedMotion } from './motion.ts';
import { play } from './sound.ts';
import { ActionButton } from './UiChrome.tsx';
import './weekend-race.css';

const firstFinish = 3950;
const finishGap = 260;
const finishHold = 280;
const midRacePositions = [48, 40, 52, 43];

type RacePhase = 'entries' | 'stake' | 'running';

export function WeekendRace({ cash, budgetRestricted, appointmentNotices, onBack, onCommit, onFinish }: {
  cash: number;
  budgetRestricted?: boolean;
  appointmentNotices: readonly string[];
  onBack: () => void;
  onCommit: (choice: RaceChoice) => Promise<RaceResult | 'expired' | undefined>;
  onFinish: (result: RaceResult) => void;
}) {
  const [phase, setPhase] = useState<RacePhase>('entries');
  const [selected, setSelected] = useState<RaceHorseNumber | null>(null);
  const [stake, setStake] = useState<RaceStake | null>(null);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<'save' | 'expired' | null>(null);
  // 뒤로 가기가 소비된 후에도, 저장 중이나 경기 중에는 다시 경마장에 머물게 한다.
  const [backRevision, setBackRevision] = useState(0);
  const busy = useRef(false);
  const completed = useRef(false);
  const root = useRef<HTMLElement>(null);
  const commitButton = useRef<HTMLElement | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const amountButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const returnedFromStake = useRef(false);
  const finish = useRef(onFinish);
  finish.current = race => {
    if (completed.current) return;
    completed.current = true;
    onFinish(race);
  };

  const selectedHorse = RACE_HORSES.find(horse => horse.number === selected);
  const availableCash = Math.max(0, cash);
  const canBet = !budgetRestricted && availableCash >= RACE_STAKES[0];
  const chosenStake = !budgetRestricted && stake !== null && stake <= availableCash ? stake : null;
  const gross = chosenStake === null || !selectedHorse ? null : Math.round(chosenStake * selectedHorse.odds);
  const watchedHorse = RACE_HORSES.find(horse => horse.number === result?.choice.horse);
  const unableToCommit = pending || failure === 'expired';

  const goBack = () => {
    if (busy.current || phase === 'running') {
      setBackRevision(revision => revision + 1);
      return;
    }
    if (phase === 'stake' && failure !== 'expired') {
      returnedFromStake.current = true;
      setFailure(null);
      setPhase('entries');
      return;
    }
    onBack();
  };
  const backStep = 5 + (phase === 'entries' ? 0 : phase === 'stake' ? 2 : 4) + backRevision % 2;
  useBackStep(true, backStep, goBack, true);

  useLayoutEffect(() => {
    if (phase === 'running') skipButton.current?.focus({ preventScroll: true });
    else {
      const target = returnedFromStake.current ? amountButton.current : backButton.current;
      (target?.disabled ? backButton.current : target)?.focus({ preventScroll: true });
      returnedFromStake.current = false;
    }
  }, [phase]);
  useLayoutEffect(() => {
    if (pending) root.current?.focus({ preventScroll: true });
    else if (failure === 'expired') backButton.current?.focus({ preventScroll: true });
    else if (failure === 'save') (commitButton.current ?? backButton.current)?.focus({ preventScroll: true });
  }, [pending, failure]);

  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;
    let active = true;
    let stopCrowd: (() => void) | undefined;
    queueMicrotask(() => {
      if (active) stopCrowd = play('raceCrowd');
    });
    const stop = () => {
      active = false;
      stopCrowd?.();
    };
    const motionChanged = (event: MediaQueryListEvent) => { if (event.matches) stop(); };
    motion.addEventListener('change', motionChanged);
    return () => {
      stop();
      motion.removeEventListener('change', motionChanged);
    };
  }, []);

  useLayoutEffect(() => {
    if (!result) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const complete = () => finish.current(result);
    const motionChanged = (event: MediaQueryListEvent) => { if (event.matches) complete(); };
    if (motion.matches) {
      complete();
      return;
    }
    const stopStart = play('raceStart');
    const stopGallop = play('gallop');
    let stopFinish: (() => void) | undefined;
    const finishSound = document.hidden ? undefined : window.setTimeout(() => {
      if (!completed.current) stopFinish = play('raceFinish');
    }, firstFinish);
    const stopAudio = () => {
      window.clearTimeout(finishSound);
      stopStart();
      stopGallop();
      stopFinish?.();
    };
    const hide = () => { if (document.hidden) stopAudio(); };
    const timer = window.setTimeout(complete, firstFinish + finishGap * (result.order.length - 1) + finishHold);
    document.addEventListener('visibilitychange', hide);
    motion.addEventListener('change', motionChanged);
    return () => {
      stopAudio();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', hide);
      motion.removeEventListener('change', motionChanged);
    };
  }, [result]);

  const startRace = async (choice: RaceChoice) => {
    if (busy.current || result || failure === 'expired') return;
    if (choice.stake > availableCash || (choice.stake > 0 && budgetRestricted)) return;
    commitButton.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    busy.current = true;
    setPending(true);
    setFailure(null);
    try {
      const committed = await onCommit(choice);
      if (!committed || committed === 'expired') {
        setFailure(committed === 'expired' ? 'expired' : 'save');
        return;
      }
      if (reducedMotion()) {
        finish.current(committed);
        return;
      }
      setResult(committed);
      setPhase('running');
    } catch {
      setFailure('save');
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  const notices = (
    <>
      {appointmentNotices.length > 0 && <ul className="weekend-race-notices">
        {appointmentNotices.map(notice => <li key={notice}>{notice}</li>)}
      </ul>}
      <div className="weekend-race-status" role="status" aria-live="polite">
        {pending ? '경주를 저장하고 있어요.' : failure === 'save' ? '경주를 저장하지 못했어요. 다시 선택해 주세요.' :
          failure === 'expired' ? '주말이 지나 경주를 시작할 수 없어요. ‘뒤로’를 눌러 주세요.' : null}
      </div>
    </>
  );

  return (
    <main className="weekend-race" data-phase={phase} ref={root} tabIndex={-1} aria-labelledby="weekend-race-title"
      onKeyDown={event => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          goBack();
        } else {
          keepTabInside(event.currentTarget, event.nativeEvent);
        }
      }}>
      <div className="weekend-race-scene" aria-hidden="true" />
      {phase === 'running' && result ? (
        <>
          <header className="weekend-race-head">
            <h1 id="weekend-race-title">경주가 시작됐어요</h1>
            <p>{watchedHorse ? `${watchedHorse.number}번 ${watchedHorse.name} 응원 중` : '이번 경주는 관전해요.'}</p>
          </header>
          <div className="weekend-race-track" aria-hidden="true">
            {RACE_HORSES.map((horse, lane) => (
              <div className="weekend-race-lane" key={horse.number}
                style={{
                  '--lane': lane, '--mid-race': `${midRacePositions[lane]}%`,
                  '--finish-time': `${firstFinish + result.order.indexOf(horse.number) * finishGap}ms`,
                } as CSSProperties}>
                <div className="weekend-race-runner" data-horse={horse.number} data-picked={horse.number === result.choice.horse || undefined}>
                  <span className="weekend-race-number">{horse.number}</span>
                  <span className="weekend-race-sprite"><img src={racehorseArt} alt="" /></span>
                </div>
              </div>
            ))}
          </div>
          <div className="weekend-race-controls">
            <ActionButton variant="primary" ref={skipButton} onClick={() => finish.current(result)}>결과 바로 보기</ActionButton>
          </div>
        </>
      ) : (
        <div className="weekend-race-form">
          <header className="weekend-race-head">
            <ActionButton className="weekend-race-back" aria-label="뒤로" ref={backButton} disabled={pending} onClick={goBack}>
              <span aria-hidden="true">‹ </span>뒤로
            </ActionButton>
            <h1 id="weekend-race-title">
              {phase === 'stake' && selectedHorse ? `${selectedHorse.number}번 ${selectedHorse.name} · ${selectedHorse.odds}배` : '오늘의 출전표'}
            </h1>
            {phase === 'entries' && <p>한 경주에서 1등을 맞혀요.</p>}
            <p>사용 가능 현금 <strong>{won(availableCash)}원</strong></p>
          </header>
          {phase === 'entries' ? (
            <div className="weekend-race-controls">
              <div className="weekend-race-entries" role="group" aria-label="경주마 선택">
                {RACE_HORSES.map(horse => (
                  <ActionButton variant="bare" className="weekend-race-entry" key={horse.number} data-horse={horse.number}
                    aria-label={`${horse.number}번 ${horse.name}, ${horse.odds}배, ${horse.form}`}
                    aria-pressed={selected === horse.number} disabled={unableToCommit} onClick={() => setSelected(horse.number)}>
                    <span className="weekend-race-number" aria-hidden="true">{horse.number}</span>
                    <strong>{horse.name}</strong>
                    <span className="weekend-race-odds">{horse.odds}배</span>
                    <span className="weekend-race-form-line">{horse.form}</span>
                  </ActionButton>
                ))}
              </div>
              {!canBet && <p className="weekend-race-notice">{budgetRestricted
                ? RECOVERY_COPY.budgetWeek.raceBlocked : '베팅할 현금이 부족해요. 경주는 관전할 수 있어요.'}</p>}
              {notices}
              <div className="weekend-race-actions">
                <ActionButton disabled={unableToCommit} onClick={() => void startRace({ horse: null, stake: 0 })}>관전만 하기</ActionButton>
                <ActionButton variant="primary" ref={amountButton} disabled={unableToCommit || !selectedHorse || !canBet} onClick={() => {
                  setStake(null);
                  setFailure(null);
                  setPhase('stake');
                }}>금액 정하기</ActionButton>
              </div>
            </div>
          ) : selectedHorse && (
            <div className="weekend-race-controls">
              <div className="weekend-race-stakes" role="group" aria-label="베팅 금액">
                {RACE_STAKES.map(amount => (
                  <ActionButton key={amount} variant={stake === amount ? 'primary' : 'secondary'}
                    aria-pressed={stake === amount} disabled={unableToCommit || budgetRestricted || amount > availableCash} onClick={() => setStake(amount)}>
                    {won(amount)}원
                  </ActionButton>
                ))}
              </div>
              <dl className="weekend-race-estimate" aria-live="polite">
                <div><dt>적중 시 받는 총액</dt><dd>{gross === null ? '—' : `${won(gross)}원`}</dd></div>
                <div><dt>적중 시 순손익</dt><dd>{gross === null || chosenStake === null ? '—' : signedWon(gross - chosenStake)}</dd></div>
                <div><dt>낙첨 시 손실</dt><dd>{chosenStake === null ? '—' : signedWon(-chosenStake)}</dd></div>
              </dl>
              {notices}
              <ActionButton variant="primary" disabled={unableToCommit || chosenStake === null} onClick={() => {
                if (chosenStake !== null) void startRace({ horse: selectedHorse.number, stake: chosenStake });
              }}>{chosenStake === null ? '금액을 골라 주세요' : `${won(chosenStake)}원 베팅하기`}</ActionButton>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
