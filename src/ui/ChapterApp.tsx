import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { DEFAULT_WARDROBE, type Wardrobe } from '../data/characterAppearance.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import type { CompletedLife } from '../engine/chapterLife.ts';
import { chapterCursor } from '../engine/chapterProgress.ts';
import { compareTime } from '../engine/clock.ts';
import { lifeServerUrl } from '../net/lifeVerification.ts';
import { Play, Stage, StartView, useAudioUnlock } from './App.tsx';
import { ChapterInterlude } from './ChapterInterlude.tsx';
import { chapterInterludeShots } from './chapterInterludeStory.ts';
import ChapterEnding from './ChapterEnding.tsx';
import { ChapterRanking } from './ChapterRanking.tsx';
import { flushLifeRanks, watchLifeRanks } from './chapterRanking.ts';
import { Opening } from './Opening.tsx';
import { loadChapterMarketFiles } from './chapterMarketFiles.ts';
import { beginChapterIntro, endingFor, enterNextAge, resumeChapterStage, type ChapterProblem, type LifeStage } from './chapterPlay.ts';
import { CharacterSetup } from './CharacterSetup.tsx';
import { loadCompletedLives } from './chapterStore.ts';
import { now, type Game } from './game.ts';
import { won } from './format.ts';
import { saveOpen } from './phoneMode.ts';
import { unreadBankruptcyClose } from './recoveryPlay.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterJourney.css';

type Screen = 'loading' | 'lobby' | 'intro' | 'playing' | 'transition' | 'ending' | 'records' | 'ranking';

function readyToFinish(game: Game): boolean {
  const deadline = game.life?.deadline;
  const at = now(game);
  return !!deadline && !game.weekendVisit?.race && !game.activeSideJob && game.pendingShopDay === undefined &&
    !game.designatedDrive && !game.confirmingDesignatedDrive &&
    compareTime(at, deadline) >= 0 && !unreadBankruptcyClose(game, at);
}

export default function ChapterApp() {
  const [stage, setStage] = useState<LifeStage | null>(null);
  const [screen, setScreen] = useState<Screen>('loading');
  const [problem, setProblem] = useState<ChapterProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [records, setRecords] = useState<CompletedLife[]>([]);
  const [ending, setEnding] = useState<CompletedLife | null>(null);
  const [rereading, setRereading] = useState(false);
  const [wardrobeDraft, setWardrobeDraft] = useState<{ runId: string; value: Wardrobe }>();
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [appearanceSaveFailed, setAppearanceSaveFailed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveFailed, setMoveFailed] = useState(false);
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
    setMoveFailed(false);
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
      const result = await resumeChapterStage(setProblem, loadChapterMarketFiles, true);
      if (!active) return;
      if (!result.ok) return setProblem(result.reason);
      const saved = await loadCompletedLives();
      if (!active) return;
      setRecords(saved);
      const next = result.stage;
      setStage(next);
      if (next?.phase === 'intro') setScreen('intro');
      else if (next?.phase === 'playing' && readyToFinish(next.game)) {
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
      if (readyToFinish(stage.game)) void finish(stage);
    };
    const timer = window.setInterval(check, 350);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [stage, problem, screen, finish]);

  const intro = stage?.phase === 'intro' ? stage : null;
  const wardrobe = wardrobeDraft && wardrobeDraft.runId === intro?.progress.runId ? wardrobeDraft.value : DEFAULT_WARDROBE;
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
      setWardrobeDraft(undefined);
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
      const result = await intro.start(wardrobe);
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

  const finishInterlude = useCallback(async () => {
    if (stage?.phase !== 'choice' || busy.current) return;
    busy.current = true;
    setMoving(true);
    setMoveFailed(false);
    try {
      const result = await enterNextAge(stage);
      if (result.ok) setStage(result.stage);
      else if (result.reason === 'conflict') setProblem('conflict');
      else if (result.reason === 'unsupportedChapter') setProblem(result.reason);
      else setMoveFailed(true);
    } catch { setMoveFailed(true); }
    finally { setMoving(false); busy.current = false; }
  }, [stage]);

  const closeArrival = async () => {
    if (stage?.phase !== 'arrival' || busy.current) return;
    busy.current = true;
    setMoving(true);
    setMoveFailed(false);
    try {
      const result = await stage.start();
      if (!result.ok) {
        if (result.reason === 'conflict') setProblem('conflict');
        else setMoveFailed(true);
        return;
      }
      firstMorning.current = false;
      setStage(result.session);
      setScreen('playing');
    } catch { setMoveFailed(true); }
    finally { setMoving(false); busy.current = false; }
  };

  const session = stage?.phase === 'playing' ? stage : null;
  const settledProgress = stage?.phase === 'choice' ? stage.progress : undefined;
  return <Stage>
    {problem || screen === 'loading' ? (
      <main className="view lobby"><Panel className="lobby-actions chapter-save-status">
        <p className="t11" role={problem ? 'alert' : 'status'}>
          {!problem ? '저장 기록을 불러오고 있어요.' : problem === 'conflict' ? '더 최근에 저장된 기록이 있어요.' :
            problem === 'corrupt' || problem === 'unsupportedChapter' || problem === 'unsupportedVersion'
              ? '이 버전에서 기록을 열 수 없어요.' : '기록을 저장하거나 읽을 수 없어요.'}
        </p>
        {problem && <ActionButton onClick={() => {
          setProblem(null); setStage(null); setScreen('loading'); setAttempt(n => n + 1);
        }}>{problem === 'conflict' ? '최신 기록 불러오기' : '기록 다시 불러오기'}</ActionButton>}
      </Panel></main>
    ) : intro && screen === 'intro' ? (
      intro.progress.phase === 'prologue' ? <Opening name={intro.name} onDone={finishPrologue} /> : (
        <CharacterSetup wardrobe={wardrobe} onChange={value => setWardrobeDraft({ runId: intro.progress.runId, value })}
          onStart={startFirstMorning} busy={savingAppearance} saveFailed={appearanceSaveFailed} heading={appearanceHeading} />
      )
    ) : session && screen === 'playing' ? (
      <Play key={session.cursor().chapter} game={session.game} audioRunId={session.cursor().runId} firstMorning={firstMorning.current} onLobby={async () => {
        if (busy.current) return false;
        busy.current = true;
        try {
          if (!await session.flush()) return false;
          firstMorning.current = false;
          setScreen('lobby');
          return true;
        } finally {
          busy.current = false;
        }
      }} />
    ) : screen === 'transition' && (stage?.phase === 'choice' || stage?.phase === 'arrival') ? (
      <ChapterInterlude
        key={`${stage.progress.runId}:${stage.progress.chapter - (stage.phase === 'arrival' ? 1 : 0)}`}
        shots={chapterInterludeShots(
          stage.phase === 'choice' ? stage.progress.age : stage.progress.history.at(-1)?.age ?? stage.progress.age,
          stage.progress.facts ?? [],
          stage.progress.account.recovery,
        )}
        arrival={stage.phase === 'arrival' ? stage : undefined}
        pending={moving} failed={moveFailed} onComplete={finishInterlude} onClose={closeArrival} />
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
      <StartView game={session?.game ?? null}
        character={{
          wardrobe: session?.game.wardrobe ?? settledProgress?.wardrobe ?? DEFAULT_WARDROBE,
          age: session?.game.life?.age ?? settledProgress?.age ?? FIRST_CHAPTER.age,
        }}
        onContinue={() => setScreen('playing')} onStart={start}
        onRecords={records.length ? () => setScreen('records') : undefined}
        onRanking={rankingBase ? () => setScreen('ranking') : undefined} rankingButton={rankingButton} />
    )}
  </Stage>;
}
