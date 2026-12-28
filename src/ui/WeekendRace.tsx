import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import loseArt from '../assets/weekend/race-lose.webp';
import winArt from '../assets/weekend/race-win.webp';
import loseWinterArt from '../assets/weekend/race-lose-winter.webp';
import winWinterArt from '../assets/weekend/race-win-winter.webp';
import racehorseArt from '../assets/weekend/racehorse.png';
import { RECOVERY_COPY } from '../data/recoveryCopy.ts';
import { RACE_HORSES, RACE_STAKES, type RaceChoice, type RaceHorseNumber, type RaceResult, type RaceStake } from '../data/weekendRace.ts';
import { BackButton } from './BackButton.tsx';
import { useBackStep } from './backstep.ts';
import { keepTabInside } from './dialogFocus.ts';
import { josa, signedWon, tone, won } from './format.ts';
import { reducedMotion } from './motion.ts';
import { play } from './sound.ts';
import { ActionButton } from './UiChrome.tsx';
import './weekend-race.css';

const firstFinish = 3950;
const finishGap = 260;
const finishHold = 280;
const midRacePositions = [48, 40, 52, 43];
// 돈을 건 경주는 결승 뒤 관중석의 적중·낙첨 그림을 이만큼 보인 다음 요약으로 간다(2.1 B1·B2)
const outcomeHold = 1800;
// 「결과 바로 보기」를 두 번 누르거나 키를 누르고 있을 때 그림이 곧바로 넘어가지 않게 한다
const outcomeTapGuard = 300;
const outcomeArt = { win: winArt, lose: loseArt } as const;
/** 겨울(12~2월) 결승 그림(B5·B6). 경마장 배경(B4)은 weekend-race.css의 `data-season` */
const winterOutcomeArt: Record<keyof typeof outcomeArt, string> = { win: winWinterArt, lose: loseWinterArt };

type RacePhase = 'entries' | 'stake' | 'running' | 'outcome';
type RaceOutcome = keyof typeof outcomeArt;

/** 돈을 건 경주만 결과 그림이 있다. 관전은 지금처럼 바로 요약으로 간다 */
function outcomeOf(race: RaceResult): RaceOutcome | null {
  if (race.choice.stake <= 0 || race.choice.horse === null) return null;
  return race.choice.horse === race.order[0] ? 'win' : 'lose';
}

export function WeekendRace({ cash, budgetRestricted, winter, appointmentNotices, onBack, onCommit, onFinish }: {
  cash: number;
  /** 경주 날이 겨울(12~2월)이면 잎 없는 경마장과 외투 입은 관중 그림을 쓴다 */
  winter?: boolean;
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
  const [outcomeReady, setOutcomeReady] = useState(false);
  const [raced, setRaced] = useState(false);
  const [outcomeNotice, setOutcomeNotice] = useState('');
  // 첫 말이 결승선에 들어온 뒤. 결과 그림 전까지 머리글만 바꾸고 결과는 아직 알리지 않는다
  const [crossed, setCrossed] = useState(false);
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
  const outcomeImage = useRef<HTMLImageElement>(null);
  const outcomeTimer = useRef<number | undefined>(undefined);
  const outcomeShownAt = useRef(0);
  const stopRaceAudio = useRef<(() => void) | undefined>(undefined);
  const finish = useRef(onFinish);
  finish.current = race => {
    if (completed.current) return;
    completed.current = true;
    window.clearTimeout(outcomeTimer.current);
    onFinish(race);
  };
  // 결승을 지났거나 바로 보기를 눌렀을 때. 그림이 늦게 풀려도 정해진 시간에는 요약으로 넘어간다
  const showOutcome = useRef((race: RaceResult) => {
    if (!outcomeOf(race)) {
      finish.current(race);
      return;
    }
    if (completed.current || outcomeTimer.current !== undefined) return;
    stopRaceAudio.current?.();
    outcomeShownAt.current = performance.now();
    outcomeTimer.current = window.setTimeout(() => finish.current(race), outcomeHold);
    setPhase('outcome');
  });
  const outcome = result ? outcomeOf(result) : null;
  // 그림이 풀리기 전에는 달리던 장면(움직임 줄이기는 경마장 배경)을 그대로 둔다
  const shownPhase: RacePhase = phase === 'outcome' && !outcomeReady && raced ? 'running' : phase;

  const selectedHorse = RACE_HORSES.find(horse => horse.number === selected);
  const availableCash = Math.max(0, cash);
  const canBet = !budgetRestricted && availableCash >= RACE_STAKES[0];
  const chosenStake = !budgetRestricted && stake !== null && stake <= availableCash ? stake : null;
  const gross = chosenStake === null || !selectedHorse ? null : Math.round(chosenStake * selectedHorse.odds);
  const watchedHorse = RACE_HORSES.find(horse => horse.number === result?.choice.horse);
  const unableToCommit = pending || failure === 'expired';

  const goBack = () => {
    if (busy.current || phase === 'running' || phase === 'outcome') {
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
    else if (phase === 'outcome') root.current?.focus({ preventScroll: true });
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

  useLayoutEffect(() => () => window.clearTimeout(outcomeTimer.current), []);

  // 결과가 정해지면 결승 그림을 미리 풀어 둔다. 실패하면 경주 장면 그대로 정해진 시간에 넘어간다
  useEffect(() => {
    const image = outcomeImage.current;
    if (!outcome || !image) return;
    let active = true;
    image.decode().then(() => { if (active) setOutcomeReady(true); }, () => undefined);
    return () => { active = false; };
  }, [outcome]);

  // 그림이 바뀐 것을 화면 읽기 프로그램에도 알린다. 빈 알림 자리를 먼저 두고 다음에 채운다
  useEffect(() => {
    if (phase !== 'outcome' || !result || !outcome) return;
    const winner = RACE_HORSES.find(horse => horse.number === result.order[0]);
    const picked = RACE_HORSES.find(horse => horse.number === result.choice.horse);
    const place = outcome === 'lose' && picked ? ` ${picked.number}번 ${josa(picked.name, '은', '는')} ${result.order.indexOf(picked.number) + 1}위.` : '';
    const timer = window.setTimeout(() => setOutcomeNotice(
      `${outcome === 'win' ? '적중했어요' : '낙첨했어요'}. 1등은 ${winner ? `${winner.number}번 ${winner.name}` : ''}.${place} 경주 순손익 ${signedWon(result.net)}.`), 60);
    return () => window.clearTimeout(timer);
  }, [phase, result, outcome]);

  useLayoutEffect(() => {
    if (!result) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const complete = () => showOutcome.current(result);
    const motionChanged = (event: MediaQueryListEvent) => { if (event.matches) complete(); };
    if (motion.matches || outcomeTimer.current !== undefined) {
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
    stopRaceAudio.current = stopAudio;
    const hide = () => { if (document.hidden) stopAudio(); };
    const crossing = window.setTimeout(() => setCrossed(true), firstFinish);
    const timer = window.setTimeout(complete, firstFinish + finishGap * (result.order.length - 1) + finishHold);
    document.addEventListener('visibilitychange', hide);
    motion.addEventListener('change', motionChanged);
    return () => {
      stopAudio();
      stopRaceAudio.current = undefined;
      window.clearTimeout(crossing);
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
        // 움직임을 줄이면 달리는 장면 없이 결과 그림을 멈춘 채 같은 시간 보인다
        if (outcomeOf(committed)) setResult(committed);
        showOutcome.current(committed);
        return;
      }
      setResult(committed);
      setRaced(true);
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

  // 결과 단계에는 경주 때의 머리글 자리에 결과를 쓴다. 화면 읽기 프로그램에는 위 알림으로 한 번만 알린다
  const winner = RACE_HORSES.find(horse => horse.number === result?.order[0]);
  const resultHead = phase === 'outcome' && result && outcome && winner ? (
    <>
      <h1 id="weekend-race-title" className="weekend-race-announce">{outcome === 'win' ? '적중' : '낙첨'}</h1>
      <header className="weekend-race-head" aria-hidden="true">
        <h1>{outcome === 'win' ? `${winner.number}번 ${winner.name}, 1등!` : `${winner.number}번 ${josa(winner.name, '이', '가')} 1등`}</h1>
        <p>
          {outcome === 'lose' && watchedHorse && `${watchedHorse.number}번 ${josa(watchedHorse.name, '은', '는')} ${result.order.indexOf(watchedHorse.number) + 1}위 · `}
          <span className={tone(result.net)}>{signedWon(result.net)}</span>
        </p>
      </header>
    </>
  ) : null;

  // 결과 그림은 눌러서 바로 넘길 수 있다
  const skipOutcome = () => {
    if (phase !== 'outcome' || !result || performance.now() - outcomeShownAt.current < outcomeTapGuard) return;
    finish.current(result);
  };

  return (
    <main className="weekend-race" data-season={winter ? 'winter' : undefined} data-phase={shownPhase} data-outcome={phase === 'outcome' && outcomeReady ? outcome ?? undefined : undefined}
      ref={root} tabIndex={-1} aria-labelledby="weekend-race-title"
      onClick={phase === 'outcome' ? skipOutcome : undefined}
      onKeyDown={event => {
        if (phase === 'outcome' && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (!event.repeat) skipOutcome();
        } else if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          goBack();
        } else {
          keepTabInside(event.currentTarget, event.nativeEvent);
        }
      }}>
      <div className="weekend-race-scene" aria-hidden="true">
        {outcome && <img className="weekend-race-outcome" ref={outcomeImage} src={(winter ? winterOutcomeArt : outcomeArt)[outcome]} alt="" />}
      </div>
      {outcome && <p className="weekend-race-announce" role="status" aria-live="polite">{outcomeNotice}</p>}
      {shownPhase === 'outcome' ? resultHead : shownPhase === 'running' && result ? (
        <>
          {resultHead ?? <header className="weekend-race-head">
            <h1 id="weekend-race-title">{crossed ? '결승선을 지났어요' : '경주가 시작됐어요'}</h1>
            <p>{watchedHorse ? `${watchedHorse.number}번 ${watchedHorse.name} 응원 중` : '이번 경주는 관전해요.'}</p>
          </header>}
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
          {phase === 'running' && <div className="weekend-race-controls">
            <ActionButton variant="primary" size="scene" ref={skipButton} onClick={() => showOutcome.current(result)}>결과 바로 보기</ActionButton>
          </div>}
        </>
      ) : (
        <div className="weekend-race-form">
          <header className="weekend-race-head">
            <BackButton className="weekend-race-back" showLabel label="뒤로" ref={backButton} disabled={pending} onClick={goBack} />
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
                ? RECOVERY_COPY.budgetWeek.raceBlocked : '베팅할 현금이 부족해요.'}</p>}
              {notices}
              <div className="weekend-race-actions">
                <ActionButton size="scene" disabled={unableToCommit} onClick={() => void startRace({ horse: null, stake: 0 })}>관전만 하기</ActionButton>
                <ActionButton variant="primary" size="scene" ref={amountButton} disabled={unableToCommit || !selectedHorse || !canBet} onClick={() => {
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
              <ActionButton variant="primary" size="scene" disabled={unableToCommit || chosenStake === null} onClick={() => {
                if (chosenStake !== null) void startRace({ horse: selectedHorse.number, stake: chosenStake });
              }}>{chosenStake === null ? '금액을 골라 주세요' : `${won(chosenStake)}원 베팅하기`}</ActionButton>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
