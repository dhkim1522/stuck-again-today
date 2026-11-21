import { useEffect, useRef, useState } from 'react';
import { Play, Stage, StartView, useAudioUnlock } from './App.tsx';
import { Opening } from './Opening.tsx';
import { beginChapter, resumeChapter, type ChapterProblem, type PlayingSession } from './chapterPlay.ts';
import { saveOpen } from './phoneMode.ts';

export default function ChapterApp() {
  const [session, setSession] = useState<PlayingSession | null>(null);
  const [screen, setScreen] = useState<'loading' | 'lobby' | 'opening' | 'playing'>('loading');
  const [problem, setProblem] = useState<ChapterProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const firstMorning = useRef(false);
  useAudioUnlock();

  useEffect(() => {
    let active = true;
    void resumeChapter(setProblem).then(result => {
      if (!active) return;
      if (!result.ok) return setProblem(result.reason);
      setSession(result.session);
      setScreen('lobby');
    }).catch(() => { if (active) setProblem('storageFailure'); });
    return () => { active = false; };
  }, [attempt]);

  const start = async (name: string, restart: boolean) => {
    if (!!session !== restart) return false;
    try {
      const result = await beginChapter(name, session?.cursor() ?? null, setProblem);
      if (!result.ok) {
        setProblem(result.reason);
        return false;
      }
      saveOpen(false);
      setSession(result.session);
      firstMorning.current = true;
      setScreen('opening');
      return true;
    } catch {
      setProblem('storageFailure');
      return false;
    }
  };
  const reload = () => {
    setProblem(null);
    setSession(null);
    setScreen('loading');
    setAttempt(n => n + 1);
  };
  const lobby = async () => {
    if (!await session?.game.persist?.()) return;
    firstMorning.current = false;
    setScreen('lobby');
  };
  return <Stage>
    {problem || screen === 'loading' ? (
      <main className="view lobby">
        <div className="lobby-actions ui-panel">
          <p className="t11" role={problem ? 'alert' : 'status'}>
            {!problem ? '기록을 읽고 있어요.' : problem === 'conflict' ? '다른 탭에서 기록이 바뀌었어요.' :
              problem === 'corrupt' || problem === 'unsupportedChapter' || problem === 'unsupportedVersion'
                ? '이 버전에서 기록을 열 수 없어요.' : '기록을 저장하거나 읽을 수 없어요.'}
          </p>
          {problem && <button type="button" className="btn ui-action t11" onClick={reload}>기록 다시 읽기</button>}
        </div>
      </main>
    ) : session && screen === 'opening' ? (
      <Opening name={session.game.name} from={0} still={false} onDone={() => setScreen('playing')} />
    ) : session && screen === 'playing' ? (
      <Play game={session.game} chapterStartCash={session.startCash} firstMorning={firstMorning.current} onLobby={() => void lobby()} />
    ) : (
      <StartView game={session?.game ?? null} onContinue={() => setScreen('playing')} onStart={start} />
    )}
  </Stage>;
}
