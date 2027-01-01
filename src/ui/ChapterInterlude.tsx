import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import dayOffice from '../assets/redesign/scenes/dayOffice.png';
import { TIME } from '../data/time.ts';
import { dateToEpochDay } from '../engine/calendar.ts';
import type { ChapterProgress } from '../engine/chapterProgress.ts';
import { formatMinute } from '../engine/clock.ts';
import { conditionsFor, sceneVariants, type GameWorld } from '../engine/player.ts';
import { pickScene } from '../engine/scenes.ts';
import { SceneCanvas } from './App.tsx';
import { SceneClock } from './SceneClock.tsx';
import { retirementBudget } from './budget.ts';
import type { InterludeShot } from './chapterInterludeStory.ts';
import { signedWon, won } from './format.ts';
import { reducedMotion } from './motion.ts';
import { useMusic } from './music.ts';
import { hasOwnVariantArt, PXScenes } from './pixel.ts';
import { RetirementBudget } from './RecoveryBudget.tsx';
import { play } from './sound.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterInterlude.css';

const SHOT_MS = 6000;
const ARRIVAL_SHOT = 2;

type Arrival = { progress: ChapterProgress; world: GameWorld };

type PlaybackProps = {
  shots: readonly [InterludeShot, InterludeShot, InterludeShot];
  arrival?: Arrival;
  /** 전체 버전이 있어야 이어 가는 아침. 있으면 방을 멈추고 결산 대신 이 창을 띄운다 */
  purchase?: ReactNode;
  pending: boolean;
  failed: boolean;
  onComplete: () => void;
  onClose: () => void;
};

function openingRoom({ progress, world }: Arrival) {
  const { account } = progress;
  const variants = sceneVariants(account);
  const at = { day: account.startDay, minute: TIME.wakeMinute };
  const conditions = conditionsFor(account, world, at);
  const scene = pickScene(conditions, undefined, variants)?.scene ?? 'wakeMorning';
  const twoRoom = variants.home === 'tworoom' && (PXScenes[scene + 'Two'] || hasOwnVariantArt(scene, 'Two'));
  return { scene: twoRoom ? scene + 'Two' : scene,
    useRetirementArt: !variants.home && scene === 'wakeMorningWinter' && conditions.weather === 'clear' };
}

function ShotImage({ src, kind }: { src: string; kind: 'still' | 'motion' }) {
  const [ready, setReady] = useState(false);
  return <img src={src} alt="" draggable={false} data-kind={kind} data-ready={ready}
    onLoad={() => setReady(true)} onError={() => setReady(false)} />;
}

function ShotPictures({ shot, frozen, decorative }: { shot: InterludeShot; frozen: boolean; decorative: boolean }) {
  return <div className="chapter-interlude-pictures" role={!decorative && shot.alt ? 'img' : undefined}
    aria-label={decorative ? undefined : shot.alt} aria-hidden={decorative || undefined}
    style={decorative ? undefined : { backgroundImage: `url("${dayOffice}")` }}>
    {shot.still && <ShotImage src={shot.still} key={shot.still} kind="still" />}
    {!frozen && shot.motion && <ShotImage src={shot.motion} key={shot.motion} kind="motion" />}
  </div>;
}

export function ChapterInterlude({ shots, arrival, purchase, pending, failed, onComplete, onClose }: PlaybackProps) {
  const [memoryShot, setMemoryShot] = useState<0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(reducedMotion);
  const [saving, setSaving] = useState(false);
  // 도착 저장에서 다시 연 판은 이미 새 아침까지 왔다.
  const [showSummary, setShowSummary] = useState(!!arrival);
  const timerBudget = useRef({ shot: 0, remaining: SHOT_MS });
  const scene = useRef<HTMLElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const restoreNextFocus = useRef(false);
  const playedMorningAlarm = useRef(false);
  const shot = arrival ? ARRIVAL_SHOT : memoryShot;
  const showingMorning = shot === ARRIVAL_SHOT && !showSummary;
  const currentShot = shots[shot];
  const waiting = saving && !arrival;
  const locked = !!purchase;
  const frozen = paused || reduce || waiting || showSummary || locked;
  const room = useMemo(() => arrival && openingRoom(arrival), [arrival]);
  const roomArt = room?.useRetirementArt && currentShot.arrival && currentShot.still ? currentShot : undefined;
  const progress = arrival?.progress;
  const date = progress?.market.entryDate;

  // 구매 창은 스스로 초점을 가져간다
  useLayoutEffect(() => { if (!locked) scene.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (locked) return;
    if (showSummary && !pending) close.current?.focus({ preventScroll: true });
    else if (waiting && !pending && failed) retry.current?.focus({ preventScroll: true });
    else if (arrival && restoreNextFocus.current) {
      restoreNextFocus.current = false;
      nextButton.current?.focus({ preventScroll: true });
    }
  }, [arrival, failed, locked, pending, showSummary, waiting]);

  useMusic({
    song: arrival || waiting ? null : 'interlude',
    duck: false,
    quietNow: !!arrival || waiting,
    ctx: { day: 0, minute: 0, melody: 'on' },
  });
  useEffect(() => {
    if (!showingMorning || playedMorningAlarm.current) return;
    playedMorningAlarm.current = true;
    return play('alarm');
  }, [showingMorning]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduce(preference.matches);
    change();
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);

  const next = useCallback(() => {
    if (showSummary || waiting || pending) return;
    if (arrival) setShowSummary(true);
    else if (memoryShot === 0) setMemoryShot(1);
    else {
      restoreNextFocus.current = document.activeElement === nextButton.current;
      setSaving(true);
      onComplete();
    }
  }, [arrival, memoryShot, onComplete, pending, showSummary, waiting]);

  useEffect(() => {
    if (timerBudget.current.shot !== shot) timerBudget.current = { shot, remaining: SHOT_MS };
    if (paused || waiting || showSummary) return;
    const budget = timerBudget.current;
    const start = performance.now();
    const timer = window.setTimeout(next, budget.remaining);
    return () => {
      window.clearTimeout(timer);
      budget.remaining = Math.max(0, budget.remaining - (performance.now() - start));
    };
  }, [next, paused, shot, showSummary, waiting]);

  return <main className={arrival ? 'view chapter-landscape chapter-interlude chapter-interlude-morning' : 'view chapter-interlude'}
    aria-label={arrival ? '아침' : '흘러간 시간'} tabIndex={-1} ref={scene} data-frozen={frozen} data-locked={locked || undefined}>
    {room ? <>
      <SceneCanvas frame={() => ({ name: room.scene })} label={roomArt?.alt ?? '아침 방'} still={frozen} />
      {roomArt && <ShotPictures shot={roomArt} frozen={frozen} decorative />}
    </> : <ShotPictures key={shot} shot={currentShot} frozen={frozen} decorative={false} />}
    {!showSummary && !locked && <>
      <div className="chapter-interlude-shade" aria-hidden="true" />
      <div className="chapter-interlude-copy" aria-live="polite"><p key={shot}>{currentShot.text}</p></div>
    </>}
    {progress && date && !locked && <div className="hud" aria-hidden={showSummary || undefined}>
      <SceneClock morning time={formatMinute(TIME.wakeMinute)} place="집"
        date={showSummary ? undefined : <><time dateTime={date}>{date.replaceAll('-', '.')}</time> · {progress.age}세</>} />
    </div>}
    {locked ? purchase : showSummary && arrival ? (
      <MorningSummary arrival={arrival} pending={pending} failed={failed} onClose={onClose} close={close} />
    ) : <div className="chapter-interlude-controls">
      {waiting ? failed && !pending ? <>
        <span role="status">기록을 저장할 수 없어요.</span>
        <button type="button" ref={retry} onClick={() => { restoreNextFocus.current = true; onComplete(); }}>다시 저장</button>
      </> : <span role="status">새 기록을 저장하고 있어요.</span> : <>
        <button type="button" onClick={() => setPaused(value => !value)}>{paused ? '계속 재생' : '일시정지'}</button>
        <span className="chapter-interlude-progress" aria-hidden="true">
          {shots.map((_, index) => <i key={index} className={index === shot ? 'current' : undefined} />)}
        </span>
        <button type="button" ref={nextButton} onClick={next}>다음 ›</button>
      </>}
    </div>}
  </main>;
}

function MorningSummary({ arrival, pending, failed, onClose, close }: {
  arrival: Arrival;
  pending: boolean;
  failed: boolean;
  onClose: () => void;
  close: RefObject<HTMLButtonElement | null>;
}) {
  const { progress, world } = arrival;
  const date = progress.market.entryDate;
  const last = progress.history.at(-1);
  const elapsed = last ? Math.round((dateToEpochDay(date) - dateToEpochDay(last.date)) / 365.2425) : 0;
  const investment = last ? Math.round(last.realized ?? last.quote.realized) : 0;
  return <div className="chapter-interlude-summary">
    <Panel className="chapter-arrival" role="dialog" aria-modal="true" aria-labelledby="chapter-arrival-title"
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); if (!pending) onClose(); }
        if (event.key === 'Tab') { event.preventDefault(); close.current?.focus({ preventScroll: true }); }
      }}>
      <time className="chapter-arrival-date" dateTime={date}>{date.replaceAll('-', '.')}</time>
      <h1 id="chapter-arrival-title">{progress.age}세의 아침</h1>
      {elapsed > 0 && <p className="chapter-arrival-date">약 {elapsed}년 뒤</p>}
      <section className="chapter-settlement" aria-labelledby="chapter-settlement-heading">
        <h2 id="chapter-settlement-heading">지난 장 결산</h2>
        <dl>
          {last && <>
            <dt>주식 손익</dt><dd>{signedWon(investment)}</dd>
            <dt>생활 수지</dt><dd>{signedWon(last.quote.cashAfter - last.startCash - investment)}</dd>
          </>}
          <dt>이번 장 시작 현금</dt><dd>{won(progress.account.cash)}원</dd>
        </dl>
      </section>
      {last && last.quote.repaid > 0 && <p className="chapter-settlement-note">장을 마치며 신용 {won(last.quote.repaid)}원을 갚았어요.</p>}
      {progress.age === 67 && progress.account.recovery && <RetirementBudget
        budget={retirementBudget(progress.account, { cash: progress.startCash, stocks: 0, debt: 0 }, world.calendar)} />}
      {failed && <p role="status">아침 기록을 저장할 수 없어요.</p>}
      <ActionButton variant="primary" ref={close} disabled={pending} onClick={onClose}>
        {failed ? '다시 저장' : '닫기'}
      </ActionButton>
    </Panel>
  </div>;
}
