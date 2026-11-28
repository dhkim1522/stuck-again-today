import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import dayOffice from '../assets/redesign/scenes/dayOffice.png';
import desk from '../assets/redesign/scenes/deskSneak.png';
import subway from '../assets/redesign/scenes/morningSubway.png';
import rain from '../assets/redesign/scenes/nightRain.png';
import grip from '../assets/redesign/scenes/subwayGrip.png';
import alley from '../assets/redesign/scenes/dayAlley.webp';
import morning from '../assets/redesign/scenes/wakeMorning.png';
import { dateToEpochDay } from '../engine/calendar.ts';
import type { ChapterProgress } from '../engine/chapterProgress.ts';
import { SceneCanvas } from './App.tsx';
import { signedWon, won } from './format.ts';
import { setMusic } from './music.ts';
import { preparePixelDesign } from './sceneRedesign.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterInterlude.css';

const SCENES: Record<number, readonly [string, string, string]> = {
  29: [dayOffice, desk, subway],
  35: [dayOffice, desk, rain],
  45: [dayOffice, desk, grip],
  55: [dayOffice, alley, morning],
};
const SHOT_MS = 6000;

type PlaybackProps = {
  age: number;
  story: readonly [string, string, string];
  pending: boolean;
  failed: boolean;
  onComplete: () => void;
};
export function ChapterInterlude({ age, story, pending, failed, onComplete }: PlaybackProps) {
  const [shot, setShot] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [loaded, setLoaded] = useState<boolean[]>([]);
  const timerBudget = useRef({ shot: 0, remaining: SHOT_MS });
  const scene = useRef<HTMLElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const active = loaded[shot];

  useLayoutEffect(() => { scene.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => { if (failed) retry.current?.focus({ preventScroll: true }); }, [failed]);
  useEffect(() => setMusic({ song: null, duck: false, ctx: { day: 0, minute: 0 } }), []);

  useEffect(() => {
    if (timerBudget.current.shot !== shot) timerBudget.current = { shot, remaining: SHOT_MS };
    if (paused || finished || !active) return;
    const budget = timerBudget.current;
    const start = performance.now();
    const timer = window.setTimeout(() => {
      if (shot < 2) setShot(shot + 1);
      else setFinished(true);
    }, budget.remaining);
    return () => {
      window.clearTimeout(timer);
      budget.remaining = Math.max(0, budget.remaining - (performance.now() - start));
    };
  }, [shot, paused, finished, active]);

  useEffect(() => {
    if (finished) onComplete();
  }, [finished, onComplete]);

  const ready = (index: number) => setLoaded(previous => {
    if (previous[index]) return previous;
    const next = [...previous];
    next[index] = true;
    return next;
  });
  const next = () => {
    if (shot < 2) setShot(shot + 1);
    else setFinished(true);
  };

  return <main className="view chapter-interlude" aria-label="흘러간 시간" tabIndex={-1} ref={scene} data-paused={paused || finished}>
    <div className="chapter-interlude-pictures" aria-hidden="true">
      {(SCENES[age] ?? SCENES[29]!).map((image, index) => <img key={index}
        src={image}
        className={index === shot ? 'current' : undefined}
        onLoad={() => ready(index)}
        onError={() => ready(index)}
        alt=""
        draggable={false}
      />)}
    </div>
    <div className="chapter-interlude-shade" />
    <div className="chapter-interlude-copy" aria-live="polite">
      {active && <p key={shot}>{story[shot]}</p>}
    </div>
    <div className="chapter-interlude-controls">
      {finished ? failed ? <>
        <span role="status">기록을 저장할 수 없어요.</span>
        <button type="button" ref={retry} disabled={pending} onClick={onComplete}>다시 저장</button>
      </> : <span role="status">기록을 옮기고 있어요.</span> : <>
        <button type="button" onClick={() => setPaused(value => !value)}>{paused ? '계속 재생' : '일시정지'}</button>
        <span className="chapter-interlude-progress" aria-hidden="true">
          {[0, 1, 2].map(index => <i key={index} className={index === shot ? 'current' : undefined} />)}
        </span>
        <button type="button" onClick={next}>다음 ›</button>
      </>}
    </div>
  </main>;
}

type MorningProps = {
  progress: ChapterProgress;
  pending: boolean;
  failed: boolean;
  onClose: () => void;
};
export function ChapterInterludeMorning({ progress, pending, failed, onClose }: MorningProps) {
  const [showSummary, setShowSummary] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const morningScene = 'wakeMorningWinter';
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    void preparePixelDesign(morningScene).then(() => {
      if (!cancelled) timer = window.setTimeout(() => setShowSummary(true), 1000);
    });
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [morningScene]);
  useLayoutEffect(() => {
    if (showSummary || failed) close.current?.focus({ preventScroll: true });
  }, [showSummary, failed]);

  const date = progress.market.entryDate;
  const last = progress.history.at(-1);
  const elapsed = last ? Math.round((dateToEpochDay(date) - dateToEpochDay(last.date)) / 365.2425) : 0;
  const investment = last ? Math.round(last.realized ?? last.quote.realized) : 0;
  return <main className="view chapter-landscape chapter-interlude-morning" aria-label="아침">
    <SceneCanvas frame={() => ({ name: morningScene })} label="아침 방" />
    <div className="hud" aria-hidden="true">
      <div className="clock"><div className="crow"><strong className="t14">07:00</strong><span className="t9">집</span></div></div>
    </div>
    {showSummary && <div className="chapter-interlude-summary">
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
              <dt>투자 손익</dt><dd>{signedWon(investment)}</dd>
              <dt>생활 수지</dt><dd>{signedWon(last.quote.cashAfter - last.startCash - investment)}</dd>
            </>}
            <dt>이어 온 돈</dt><dd>{won(progress.account.cash)}원</dd>
          </dl>
        </section>
        {failed && <p role="status">아침 기록을 저장할 수 없어요.</p>}
        <ActionButton variant="primary" ref={close} disabled={pending} onClick={onClose}>
          {failed ? '다시 저장' : '닫기'}
        </ActionButton>
      </Panel>
    </div>}
  </main>;
}
