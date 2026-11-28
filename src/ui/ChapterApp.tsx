import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { DEFAULT_APPEARANCE, type CharacterAppearance } from '../data/characterAppearance.ts';
import { LIFE_AGES, type CompletedLife } from '../engine/chapterLife.ts';
import { nextLifeMarket } from '../data/lifeMarkets.ts';
import { dateToEpochDay } from '../engine/calendar.ts';
import { chapterCursor } from '../engine/chapterProgress.ts';
import { compareTime } from '../engine/clock.ts';
import { lifeServerUrl } from '../net/lifeVerification.ts';
import { Play, SceneCanvas, Stage, StartView, useAudioUnlock } from './App.tsx';
import { blindDateTransition } from './blindDatePresentation.ts';
import ChapterEnding from './ChapterEnding.tsx';
import { ChapterRanking } from './ChapterRanking.tsx';
import { flushLifeRanks, watchLifeRanks } from './chapterRanking.ts';
import { Opening } from './Opening.tsx';
import { beginChapterIntro, endingFor, enterNextAge, resumeChapterStage, type ChapterProblem, type LifeStage } from './chapterPlay.ts';
import { CharacterSetup } from './CharacterSetup.tsx';
import { loadCompletedLives } from './chapterStore.ts';
import { now } from './game.ts';
import { signedWon, won } from './format.ts';
import { saveOpen } from './phoneMode.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterJourney.css';

const LANDSCAPES: Record<number, { name: string; label: string; morning: string }> = {
  35: { name: 'morningSubwayWinter', label: '출근길 전철 창가', morning: '오늘은 출근길 전철에 오른다.' },
  45: { name: 'dayOffice', label: '볕이 드는 회사 책상', morning: '오늘은 지금 살고 있는 집에서 아침을 시작한다.' },
  55: { name: 'subwayGripWinter', label: '마지막 겨울의 출근길', morning: '오늘도 집 열쇠를 챙겨 출근한다.' },
  67: { name: 'wakeMorningWinter', label: '출근 알람이 사라진 집', morning: '오늘은 출근 알람 없이 아침을 맞는다.' },
};

type Screen = 'loading' | 'lobby' | 'intro' | 'playing' | 'transition' | 'ending' | 'records' | 'ranking';

export default function ChapterApp() {
  const [stage, setStage] = useState<LifeStage | null>(null);
  const [screen, setScreen] = useState<Screen>('loading');
  const [problem, setProblem] = useState<ChapterProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [records, setRecords] = useState<CompletedLife[]>([]);
  const [ending, setEnding] = useState<CompletedLife | null>(null);
  const [rereading, setRereading] = useState(false);
  const [appearanceDraft, setAppearanceDraft] = useState<{ runId: string; value: CharacterAppearance }>();
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [appearanceSaveFailed, setAppearanceSaveFailed] = useState(false);
  const appearanceHeading = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const firstMorning = useRef(false);
  const rankingButton = useRef<HTMLButtonElement>(null);
  const returnFromRanking = useRef(false);
  const rankingBase = lifeServerUrl();
  useAudioUnlock();

  useEffect(() => {
    if (!rankingBase) return;
    flushLifeRanks();
    const refresh = watchLifeRanks(flushLifeRanks);
    document.addEventListener('visibilitychange', flushLifeRanks);
    return () => {
      refresh();
      document.removeEventListener('visibilitychange', flushLifeRanks);
    };
  }, [rankingBase]);

  useLayoutEffect(() => {
    if (screen === 'lobby' && returnFromRanking.current) {
      returnFromRanking.current = false;
      rankingButton.current?.focus({ preventScroll: true });
    }
  }, [screen]);

  const settled = useCallback((next: LifeStage) => {
    setStage(next);
    const record = endingFor(next);
    if (record) {
      flushLifeRanks();
      setRecords(list => [record, ...list.filter(other => other.runId !== record.runId)]);
      setEnding(record);
      setRereading(false);
      setScreen('ending');
    } else setScreen('transition');
  }, []);

  const finish = useCallback(async (session: Extract<LifeStage, { phase: 'playing' }>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const result = await session.finishLife();
      if (result.ok) settled(result.stage);
      else if (result.reason !== 'wrongPhase' && result.reason !== 'beforeDeadline') {
        setProblem(result.reason === 'conflict' ? 'conflict' : 'storageFailure');
      }
    } catch { setProblem('storageFailure'); }
    finally { busy.current = false; }
  }, [settled]);

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await resumeChapterStage(setProblem, undefined, true);
      if (!active) return;
      if (!result.ok) return setProblem(result.reason);
      const saved = await loadCompletedLives();
      if (!active) return;
      setRecords(saved);
      const next = result.stage;
      setStage(next);
      if (next?.phase === 'intro') setScreen('intro');
      else if (next?.phase === 'playing' && next.game.life && compareTime(now(next.game), next.game.life.deadline) >= 0) {
        await finish(next);
      } else if (next && endingFor(next)) setScreen('lobby');
      else if (next && next.phase !== 'playing') settled(next);
      else setScreen('lobby');
    })().catch(() => { if (active) setProblem('storageFailure'); });
    return () => { active = false; };
  }, [attempt, finish, settled]);

  useEffect(() => {
    if (stage?.phase !== 'playing' || problem || screen === 'loading') return;
    const check = () => {
      if (stage.game.life && compareTime(now(stage.game), stage.game.life.deadline) >= 0) void finish(stage);
    };
    const timer = window.setInterval(check, 350);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [stage, problem, screen, finish]);

  const intro = stage?.phase === 'intro' ? stage : null;
  const appearance = appearanceDraft && appearanceDraft.runId === intro?.progress.runId ? appearanceDraft.value : DEFAULT_APPEARANCE;
  const chooseAppearance = screen === 'intro' && intro?.progress.phase === 'appearance' && !problem;
  useLayoutEffect(() => {
    if (chooseAppearance) appearanceHeading.current?.focus({ preventScroll: true });
  }, [chooseAppearance]);

  const checkStartProblem = (reason: ChapterProblem) => {
    if (reason === 'conflict' || reason === 'corrupt' || reason === 'unsupportedVersion') setProblem(reason);
  };

  const start = async (name: string, restart: boolean) => {
    const session = stage?.phase === 'playing' ? stage : null;
    if (!!session !== restart) return false;
    const previous = session?.cursor() ?? (stage && stage.phase !== 'playing' ? chapterCursor(stage.progress) : null);
    try {
      const result = await beginChapterIntro(name, previous, setProblem);
      if (!result.ok) {
        checkStartProblem(result.reason);
        return false;
      }
      saveOpen(false);
      setAppearanceDraft(undefined);
      setAppearanceSaveFailed(false);
      setStage(result.stage);
      setScreen('intro');
      return true;
    } catch { return false; }
  };

  const finishPrologue = async () => {
    if (!intro || busy.current) return false;
    busy.current = true;
    try {
      const result = await intro.finishPrologue();
      if (!result.ok) {
        checkStartProblem(result.reason);
        return false;
      }
      setStage(result.stage);
      return true;
    } catch { return false; }
    finally { busy.current = false; }
  };

  const startFirstMorning = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!intro || busy.current) return;
    busy.current = true;
    setSavingAppearance(true);
    setAppearanceSaveFailed(false);
    try {
      const result = await intro.start(appearance);
      if (!result.ok) {
        checkStartProblem(result.reason);
        setAppearanceSaveFailed(true);
        return;
      }
      firstMorning.current = true;
      setStage(result.session);
      setScreen('playing');
    } catch { setAppearanceSaveFailed(true); }
    finally {
      busy.current = false;
      setSavingAppearance(false);
    }
  };

  const nextMorning = async () => {
    if (!stage || stage.phase === 'playing' || stage.phase === 'intro' || busy.current) return;
    busy.current = true;
    try {
      let arrival = stage;
      if (arrival.phase === 'choice') {
        const moved = await enterNextAge(arrival);
        if (!moved.ok) { setProblem(moved.reason === 'conflict' ? 'conflict' : 'storageFailure'); return; }
        arrival = moved.stage;
        setStage(arrival);
      }
      const result = await arrival.start();
      if (!result.ok) { setProblem(result.reason === 'conflict' ? 'conflict' : 'storageFailure'); return; }
      firstMorning.current = false;
      setStage(result.session);
      setScreen('playing');
    } catch { setProblem('storageFailure'); }
    finally { busy.current = false; }
  };

  const session = stage?.phase === 'playing' ? stage : null;
  const transition = stage && stage.phase !== 'playing' && stage.phase !== 'intro' ? stage.progress : null;
  const age = transition && (transition.phase === 'choice' ? LIFE_AGES[transition.chapter] : transition.age);
  const scene = age && LANDSCAPES[age];
  const previous = transition?.history.at(-1);
  const summary = transition?.phase === 'choice' ? {
    reason: transition.settlement.reason, annual: transition.settlement.annual, startCash: transition.startCash,
    investment: Math.round((transition.account.realized ?? transition.settlement.quote.realized) - (transition.account.credit?.interest ?? 0)),
  } : previous && {
    reason: previous.reason, annual: previous.annual, startCash: previous.startCash,
    investment: Math.round(previous.realized ?? previous.quote.realized),
  };
  const pastChapter = transition && (transition.phase === 'choice' ? transition.chapter : transition.chapter - 1);
  const pastAge = transition && (transition.phase === 'choice' ? transition.age : previous?.age);
  const pastFacts = transition?.facts?.filter(fact => fact.chapter === pastChapter) ?? [];
  const memory = pastAge ? blindDateTransition(pastAge, pastFacts) ?? pastFacts.at(-1)?.text : undefined;
  const arrivalDate = transition && (transition.phase === 'choice'
    ? nextLifeMarket(transition.market, transition.chapter)?.entryDate : transition.market.entryDate);
  const settledDate = transition?.phase === 'choice' ? transition.settlement.date : previous?.date;
  const years = arrivalDate && settledDate
    ? Math.round((dateToEpochDay(arrivalDate) - dateToEpochDay(settledDate)) / 365.2425) : undefined;
  return <Stage>
    {problem || screen === 'loading' ? (
      <main className="view lobby"><Panel className="lobby-actions chapter-save-status">
        <p className="t11" role={problem ? 'alert' : 'status'}>
          {!problem ? '기록을 읽고 있어요.' : problem === 'conflict' ? '더 최근에 저장된 기록이 있어요.' :
            problem === 'corrupt' || problem === 'unsupportedChapter' || problem === 'unsupportedVersion'
              ? '이 버전에서 기록을 열 수 없어요.' : '기록을 저장하거나 읽을 수 없어요.'}
        </p>
        {problem && <ActionButton onClick={() => {
          setProblem(null); setStage(null); setScreen('loading'); setAttempt(n => n + 1);
        }}>{problem === 'conflict' ? '최신 기록 불러오기' : '기록 다시 읽기'}</ActionButton>}
      </Panel></main>
    ) : intro && screen === 'intro' ? (
      intro.progress.phase === 'prologue' ? <Opening name={intro.name} onDone={finishPrologue} /> : (
        <CharacterSetup appearance={appearance} onChange={value => setAppearanceDraft({ runId: intro.progress.runId, value })}
          onStart={startFirstMorning} busy={savingAppearance} saveFailed={appearanceSaveFailed} heading={appearanceHeading} />
      )
    ) : session && screen === 'playing' ? (
      <Play key={session.cursor().chapter} game={session.game} firstMorning={firstMorning.current} onLobby={async () => {
        if (await session.game.persist?.()) { firstMorning.current = false; setScreen('lobby'); }
      }} />
    ) : screen === 'transition' && scene && transition ? (
      <main className="view chapter-landscape">
        <SceneCanvas frame={() => ({ name: scene.name })} label={scene.label} />
        <Panel className="lobby-actions lobby-name chapter-arrival">
          <h1>{age}세 · {scene.label}</h1>
          <div className="chapter-arrival-note">
            {arrivalDate && <p className="chapter-arrival-date">
              <time dateTime={arrivalDate}>{arrivalDate.replaceAll('-', '.')}</time>
              {years ? ` · 약 ${years}년 뒤` : ''}
            </p>}
            {memory && <p>{memory}</p>}
            <p className="chapter-arrival-morning">{scene.morning}</p>
          </div>
          {summary && <section className="chapter-settlement" aria-labelledby="chapter-settlement-heading">
            <h2 className="t9" id="chapter-settlement-heading">{summary.annual ? '1년 결산' :
              summary.reason === 'deadline' ? '10거래일째 저녁 8시 결산' :
              summary.reason === 'goal' ? '투자 수익 20% 달성' : '지난 장 결산'}</h2>
            <dl className="t9">
              <dt>투자 손익</dt><dd>{signedWon(summary.investment)}</dd>
              <dt>생활 수지</dt><dd>{signedWon(transition.account.cash - summary.startCash - summary.investment)}</dd>
              <dt>이어 온 돈</dt><dd>{won(transition.account.cash)}원</dd>
            </dl>
          </section>}
          <ActionButton variant="primary" onClick={() => void nextMorning()}>다음 아침</ActionButton>
        </Panel>
      </main>
    ) : screen === 'ending' && ending ? (
      <ChapterEnding key={ending.runId} record={ending} rankingBase={rankingBase} initialStep={rereading ? 'story' : 'scene'}
        onDone={() => setScreen(rereading ? 'records' : 'lobby')} />
    ) : screen === 'records' ? (
      <main className="view lobby"><Panel className="lobby-actions lobby-name chapter-record-list">
        <h1 className="t14">완주 기록</h1>
        {records.map(record => <ActionButton key={record.runId} onClick={() => {
          setEnding(record); setRereading(true); setScreen('ending');
        }}>{record.name} · {won(record.finalCash)}원
          {record.completedAt && <small>{new Date(record.completedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })} 완주</small>}</ActionButton>)}
        <ActionButton onClick={() => setScreen('lobby')}>로비로</ActionButton>
      </Panel></main>
    ) : screen === 'ranking' && rankingBase ? (
      <ChapterRanking base={rankingBase} onBack={() => { returnFromRanking.current = true; setScreen('lobby'); }} />
    ) : (
      <StartView game={session?.game ?? null} onContinue={() => setScreen('playing')} onStart={start}
        onRecords={records.length ? () => setScreen('records') : undefined}
        onRanking={rankingBase ? () => setScreen('ranking') : undefined} rankingButton={rankingButton} />
    )}
  </Stage>;
}
