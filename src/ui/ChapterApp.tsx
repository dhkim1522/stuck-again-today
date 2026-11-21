import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterAppearance } from '../data/characterAppearance.ts';
import { LIFE_AGES, type CompletedLife } from '../engine/chapterLife.ts';
import { chapterCursor } from '../engine/chapterProgress.ts';
import { compareTime } from '../engine/clock.ts';
import { Play, SceneCanvas, Stage, StartView, useAudioUnlock } from './App.tsx';
import ChapterEnding from './ChapterEnding.tsx';
import { Opening } from './Opening.tsx';
import { beginChapter, endingFor, enterNextAge, resumeChapterStage, type ChapterProblem, type LifeStage } from './chapterPlay.ts';
import { loadCompletedLives } from './chapterStore.ts';
import { now } from './game.ts';
import { signedWon, won } from './format.ts';
import { saveOpen } from './phoneMode.ts';
import './chapterJourney.css';

const LANDSCAPES: Record<number, { name: string; label: string }> = {
  35: { name: 'morningSubwayWinter', label: '출근길 전철 창가' },
  45: { name: 'dayOffice', label: '볕이 드는 회사 책상' },
  55: { name: 'subwayGripWinter', label: '마지막 겨울의 출근길' },
  67: { name: 'wakeMorningWinter', label: '출근 알람이 사라진 집' },
};

type Screen = 'loading' | 'lobby' | 'opening' | 'playing' | 'transition' | 'ending' | 'records';

export default function ChapterApp() {
  const [stage, setStage] = useState<LifeStage | null>(null);
  const [screen, setScreen] = useState<Screen>('loading');
  const [problem, setProblem] = useState<ChapterProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [records, setRecords] = useState<CompletedLife[]>([]);
  const [ending, setEnding] = useState<CompletedLife | null>(null);
  const [rereading, setRereading] = useState(false);
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const firstMorning = useRef(false);
  useAudioUnlock();

  const settled = useCallback((next: LifeStage) => {
    setStage(next);
    setNotice('');
    const record = endingFor(next);
    if (record) {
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
      else if (result.reason === 'belowTarget') setNotice('지금 가격에서는 이번 장의 투자 목표에 닿지 못했어요.');
      else if (result.reason !== 'wrongPhase') setProblem(result.reason === 'conflict' ? 'conflict' : 'storageFailure');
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
      if (next?.phase === 'playing' && next.game.life && compareTime(now(next.game), next.game.life.deadline) >= 0) {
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

  const start = async (name: string, restart: boolean, appearance: CharacterAppearance) => {
    const session = stage?.phase === 'playing' ? stage : null;
    if (!!session !== restart) return false;
    const previous = session?.cursor() ?? (stage && stage.phase !== 'playing' ? chapterCursor(stage.progress) : null);
    try {
      const result = await beginChapter(name, previous, setProblem, true, appearance);
      if (!result.ok) {
        if (result.reason === 'conflict' || result.reason === 'corrupt' || result.reason === 'unsupportedVersion') {
          setProblem(result.reason);
        }
        return false;
      }
      saveOpen(false);
      firstMorning.current = true;
      setStage(result.session);
      setScreen('opening');
      return true;
    } catch { return false; }
  };

  const nextMorning = async () => {
    if (!stage || stage.phase === 'playing' || busy.current) return;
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
  const transition = stage && stage.phase !== 'playing' ? stage.progress : null;
  const age = transition && (transition.phase === 'choice' ? LIFE_AGES[transition.chapter] : transition.age);
  const scene = age && LANDSCAPES[age];
  const previous = transition?.history.at(-1);
  const summary = transition?.phase === 'choice' ? {
    reason: transition.settlement.reason, startCash: transition.startCash,
    investment: (transition.account.realized ?? transition.settlement.quote.realized) - (transition.account.credit?.interest ?? 0),
  } : previous && { reason: previous.reason, startCash: previous.startCash, investment: previous.realized ?? previous.quote.realized };
  const latest = transition?.facts?.filter(f => f.chapter === (transition.phase === 'choice' ? transition.chapter : transition.chapter - 1)).at(-1);
  return <Stage>
    {problem || screen === 'loading' ? (
      <main className="view lobby"><div className="lobby-actions ui-panel">
        <p className="t11" role={problem ? 'alert' : 'status'}>
          {!problem ? '기록을 읽고 있어요.' : problem === 'conflict' ? '다른 탭에서 기록이 바뀌었어요.' :
            problem === 'corrupt' || problem === 'unsupportedChapter' || problem === 'unsupportedVersion'
              ? '이 버전에서 기록을 열 수 없어요.' : '기록을 저장하거나 읽을 수 없어요.'}
        </p>
        {problem && <button type="button" className="btn ui-action t11" onClick={() => {
          setProblem(null); setStage(null); setScreen('loading'); setAttempt(n => n + 1);
        }}>기록 다시 읽기</button>}
      </div></main>
    ) : session && screen === 'opening' ? (
      <Opening name={session.game.name} from={0} still={false} onDone={() => setScreen('playing')} />
    ) : session && screen === 'playing' ? (
      <>
        <Play key={session.cursor().chapter} game={session.game} chapterStartCash={session.startCash} firstMorning={firstMorning.current}
          onChapterAdvance={() => void finish(session)} onLobby={async () => {
            if (await session.game.persist?.()) { firstMorning.current = false; setScreen('lobby'); }
          }} />
        {notice && <button className="chapter-notice btn ui-action t9" onClick={() => setNotice('')}>{notice} · 닫기</button>}
      </>
    ) : screen === 'transition' && scene && transition ? (
      <main className="view chapter-landscape">
        <SceneCanvas frame={() => ({ name: scene.name })} label={scene.label} />
        <div className="lobby-actions lobby-name ui-panel">
          <h1 className="t14">{age}세 · {scene.label}</h1>
          {latest && <p className="t11">{latest.text}</p>}
          {summary && <section className="chapter-settlement" aria-label="지난 장 정산">
            <h2 className="t9">{summary.reason === 'deadline' ? '10거래일째 저녁 8시 결산' :
              summary.reason === 'goal' ? '투자 수익 20% 달성' : '지난 장 결산'}</h2>
            <dl className="t9">
              <dt>투자 손익</dt><dd>{signedWon(summary.investment)}</dd>
              <dt>생활 수지</dt><dd>{signedWon(transition.account.cash - summary.startCash - summary.investment)}</dd>
              <dt>이어 온 돈</dt><dd>{won(transition.account.cash)}원</dd>
            </dl>
          </section>}
          <button className="btn main ui-action t11b" onClick={() => void nextMorning()}>다음 아침</button>
        </div>
      </main>
    ) : screen === 'ending' && ending ? (
      <ChapterEnding key={ending.runId} record={ending} initialStep={rereading ? 'story' : 'scene'} onDone={() => setScreen(rereading ? 'records' : 'lobby')} />
    ) : screen === 'records' ? (
      <main className="view lobby"><div className="lobby-actions lobby-name ui-panel chapter-record-list">
        <h1 className="t14">완주 기록</h1>
        {records.map(record => <button key={record.runId} className="btn ui-action t11" onClick={() => {
          setEnding(record); setRereading(true); setScreen('ending');
        }}>{record.name} · {won(record.finalCash)}원
          {record.completedAt && <small>{new Date(record.completedAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })} 완주</small>}</button>)}
        <button className="btn ui-action t11" onClick={() => setScreen('lobby')}>로비로</button>
      </div></main>
    ) : (
      <StartView game={session?.game ?? null} customizeAppearance onContinue={() => setScreen('playing')} onStart={start}
        onRecords={records.length ? () => setScreen('records') : undefined} />
    )}
  </Stage>;
}
