import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { DEFAULT_WARDROBE, type Wardrobe } from '../data/characterAppearance.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import type { CompletedLife } from '../engine/chapterLife.ts';
import { chapterCursor } from '../engine/chapterProgress.ts';
import { compareTime } from '../engine/clock.ts';
import { Play, Stage, StartView, useAudioUnlock } from './App.tsx';
import { ChapterInterlude } from './ChapterInterlude.tsx';
import { FullVersionDialog } from './FullVersionDialog.tsx';
import { appStoreUrl, lifeNeedsFullVersion, needsFullVersion } from './fullVersion.ts';
import { loadStore } from './fullVersionStore.ts';
import { useFullVersion } from './useFullVersion.ts';
import { chapterInterludeShots } from './chapterInterludeStory.ts';
import ChapterEnding from './ChapterEnding.tsx';
import { clearEndingOpen, markEndingOpen, reopenableEnding } from './endingReopen.ts';
import { Opening } from './Opening.tsx';
import { loadChapterMarketFiles } from './chapterMarketFiles.ts';
import { beginChapterIntro, endingFor, enterNextAge, resumeChapterStage, type ChapterProblem, type LifeStage } from './chapterPlay.ts';
import { CharacterSetup } from './CharacterSetup.tsx';
import { now, type Game } from './game.ts';
import { saveOpen } from './phoneMode.ts';
import { unreadBankruptcyClose } from './recoveryPlay.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterJourney.css';

type Screen = 'loading' | 'lobby' | 'intro' | 'playing' | 'transition' | 'ending';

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
  const [ending, setEnding] = useState<CompletedLife | null>(null);
  const [wardrobeDraft, setWardrobeDraft] = useState<{ runId: string; value: Wardrobe }>();
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [appearanceSaveFailed, setAppearanceSaveFailed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveFailed, setMoveFailed] = useState(false);
  const appearanceHeading = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const firstMorning = useRef(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const full = useFullVersion(purchaseOpen, loadStore);
  const locked = full.mode !== 'off' && !full.owned;
  useAudioUnlock();

  const settled = useCallback((next: LifeStage) => {
    setMoveFailed(false);
    setStage(next);
    const record = endingFor(next);
    if (record) {
      markEndingOpen(record.runId);
      setEnding(record);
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
      const next = result.stage;
      setStage(next);
      if (next?.phase === 'intro') setScreen('intro');
      else if (next?.phase === 'playing' && readyToFinish(next.game)) {
        await finish(next);
      } else if (next && endingFor(next)) {
        // 「완료」 전에 닫은 엔딩만 로비의 「이어하기」로 다시 연다.
        setEnding(reopenableEnding(endingFor(next)) ?? null);
        setScreen('lobby');
      }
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

  // 「완료」하지 않은 엔딩은 로비에서 하던 판으로 보인다.
  const openEnding = () => stage?.phase === 'choice' && ending?.runId === stage.progress.runId ? ending : null;

  const checkStartProblem = (reason: ChapterProblem) => {
    if (reason === 'conflict' || reason === 'corrupt' || reason === 'unsupportedVersion') setProblem(reason);
  };

  const start = async (name: string, restart: boolean) => {
    const session = stage?.phase === 'playing' ? stage : null;
    const unfinished = openEnding();
    // 전체 버전 창 앞에서 멈춘 나이 아침도 하던 판이다.
    const waiting = stage?.phase === 'arrival' ? stage : null;
    if (!!(session || unfinished || waiting) !== restart) return false;
    const previous = session?.cursor() ?? (stage && stage.phase !== 'playing' ? chapterCursor(stage.progress) : null);
    try {
      const result = await beginChapterIntro(name, previous, setProblem);
      if (!result.ok) {
        checkStartProblem(result.reason);
        return false;
      }
      if (unfinished) clearEndingOpen(unfinished.runId);
      setEnding(null);
      saveOpen(false);
      setWardrobeDraft(undefined);
      setAppearanceSaveFailed(false);
      setPurchaseOpen(false);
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
    if (locked && needsFullVersion(stage.progress)) {
      setPurchaseOpen(true);
      return;
    }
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

  // 사거나 복원하면 창을 닫고 같은 판의 다음 아침으로 간다. 시작 저장이 실패하면 기존 다시 시도로 남는다.
  useEffect(() => {
    if (!purchaseOpen || !full.owned) return;
    setPurchaseOpen(false);
    full.reset();
    if (stage?.phase === 'arrival') void closeArrival();
    else if (stage?.phase === 'playing') setScreen('playing');
  });

  const purchase = purchaseOpen && full.mode !== 'off' ? <FullVersionDialog mode={full.mode} price={full.price} priceFailed={full.priceFailed}
    notice={full.notice} busy={full.busy} pending={full.pending} storeUrl={appStoreUrl() ?? undefined}
    onBuy={full.buy} onRestore={full.restore} onRetry={full.retry}
    onLater={() => { setPurchaseOpen(false); full.reset(); setScreen('lobby'); }} /> : undefined;

  const session = stage?.phase === 'playing' ? stage : null;
  const settledProgress = stage?.phase === 'choice' ? stage.progress : undefined;
  const unfinished = openEnding();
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
        pending={moving} failed={moveFailed} onComplete={finishInterlude} onClose={closeArrival}
        purchase={screen === 'transition' ? purchase : undefined} />
    ) : screen === 'ending' && ending ? (
      <ChapterEnding key={ending.runId} record={ending} onDone={() => {
        clearEndingOpen(ending.runId);
        setEnding(null);
        setScreen('lobby');
      }} />
    ) : (<>
      <StartView game={session?.game ?? null}
        savedLife={unfinished ? { name: unfinished.name, date: unfinished.chapters.at(-1)?.date }
          : stage?.phase === 'arrival' ? { name: stage.name, date: stage.progress.history.at(-1)?.date } : undefined}
        character={{
          wardrobe: session?.game.wardrobe ?? settledProgress?.wardrobe ?? DEFAULT_WARDROBE,
          age: session?.game.life?.age ?? settledProgress?.age ?? FIRST_CHAPTER.age,
        }}
        onContinue={() => {
          if (stage?.phase === 'arrival') {
            setScreen('transition');
            if (locked && needsFullVersion(stage.progress)) setPurchaseOpen(true);
          } else if (session && locked && lifeNeedsFullVersion(session.game.life?.age)) setPurchaseOpen(true);
          else setScreen(unfinished ? 'ending' : 'playing');
        }} onStart={start} />
      {screen !== 'transition' && purchase}
    </>)}
  </Stage>;
}
