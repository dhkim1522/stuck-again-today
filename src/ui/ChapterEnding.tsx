import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CompletedLife } from '../engine/chapterLife.ts';
import freeMorning from '../assets/ending/freeMorning.webp';
import { Icon } from './art.tsx';
import { lifeStoryEnding, lifeStoryTimeline, ordinaryEndingMemory } from './lifeStoryEnding.ts';
import { ChapterRanking } from './ChapterRanking.tsx';
import { tone, won } from './format.ts';
import { useMusic } from './music.ts';
import { recoveryEnding, recoveryTimeline } from './recoveryMemories.ts';
import { ActionButton, Panel } from './UiChrome.tsx';
import './chapterEnding.css';

type Step = 'scene' | 'story' | 'result';

interface ChapterEndingProps {
  record: CompletedLife;
  onDone: () => void;
  initialStep?: 'scene' | 'story';
  rankingBase?: string;
}

const SCENE_DURATION_MS = 6500;
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
});

function RecordDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date))}</time>;
}

function Amount({ amount, signed = false }: { amount: number; signed?: boolean }) {
  const value = Math.round(amount);
  const sign = value < 0 ? '−' : signed && value > 0 ? '+' : '';
  return <strong className={tone(value)}>{sign}{won(Math.abs(value))}<span>원</span></strong>;
}

export default function ChapterEnding({ record, onDone, initialStep = 'scene', rankingBase }: ChapterEndingProps) {
  const [step, setStep] = useState<Step>(initialStep);
  const [autoplay, setAutoplay] = useState(initialStep === 'scene');
  const [artReady, setArtReady] = useState(false);
  const [rankingOpen, setRankingOpen] = useState(false);
  const rankingButton = useRef<HTMLButtonElement>(null);
  const returnFromRanking = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastChapter = record.chapters.at(-1);
  const ages = `${record.chapters[0]?.age ?? 29}세부터 ${lastChapter?.age ?? 67}세까지`;
  const lifeMemory = lifeStoryEnding(record.facts);
  const financialMemory = record.recovery && recoveryEnding(record.recovery, record.finalCash, record.newStory);
  const memory = lifeMemory === ordinaryEndingMemory && financialMemory ? financialMemory : lifeMemory;

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useLayoutEffect(() => {
    if (!rankingOpen && returnFromRanking.current) {
      returnFromRanking.current = false;
      rankingButton.current?.focus({ preventScroll: true });
    }
  }, [rankingOpen]);
  useEffect(() => {
    if (step !== 'scene' || !autoplay || !artReady) return;
    const timeout = window.setTimeout(() => {
      setStep('story');
      setAutoplay(false);
    }, SCENE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [step, autoplay, artReady]);
  const quiet = step !== 'scene';
  useMusic({
    song: 'ending',
    ctx: { day: 0, minute: 20 * 60, melody: 'on' },
    duck: quiet,
  });

  if (step === 'scene') {
    const toStory = () => {
      setStep('story');
      setAutoplay(false);
    };
    return (
      <main className="view life-ending life-ending-scene" aria-labelledby="life-ending-heading" data-ready={artReady}>
        <img src={freeMorning} alt="" onLoad={() => setArtReady(true)} onError={() => setArtReady(true)} />
        <div className="life-ending-scene-line">
          <p>{lastChapter?.age ?? 67}세의 마지막 하루</p>
          <h1 id="life-ending-heading" ref={heading} tabIndex={-1}>
            알람이 울리지 않는 아침.<br />창밖을 한참 바라본다.
          </h1>
          {memory && <p className="life-ending-scene-memory">{memory}</p>}
        </div>
        <ActionButton variant="bare" className="life-ending-skip" onClick={toStory}>일대기 보기</ActionButton>
        <div className="life-ending-veil" aria-hidden="true" />
      </main>
    );
  }

  const story = step === 'story';
  const totalProfit = record.chapters.reduce((total, chapter) => total + chapter.investmentProfit, 0);
  const facts = lifeStoryTimeline([...record.facts, ...recoveryTimeline(record.recovery)]);
  if (rankingOpen && rankingBase) return <ChapterRanking base={rankingBase} runId={record.runId} onBack={() => {
    returnFromRanking.current = true;
    setRankingOpen(false);
  }} />;
  return (
    <Panel as="main" className="view life-ending life-ending-panel" aria-labelledby="life-ending-heading">
      <header className="life-ending-header">
        <p>{ages}</p>
        <h1 id="life-ending-heading" ref={heading} tabIndex={-1}>{story ? '나의 일대기' : '나의 주식 기록'}</h1>
      </header>
      {story ? (
        <div key="story" className="life-ending-body" role="region" tabIndex={0} aria-label="나이별 일대기">
          {record.chapters.map(chapter => {
            const entries = facts.filter(fact => fact.chapter === chapter.chapter);
            return (
              <section key={chapter.chapter} className="life-ending-chapter">
                <h2>{chapter.age}세</h2>
                {entries.length > 0 ? (
                  <ul>
                    {entries.map(fact => (
                      <li key={fact.id}>
                        <p>{fact.text}</p>
                        <RecordDate date={fact.date} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div>
                    <p>{chapter.chapter === lastChapter?.chapter ? '마지막 정산을 마쳤다.' : '이 장의 정산을 마쳤다.'}</p>
                    <RecordDate date={chapter.date} />
                  </div>
                )}
                {chapter.chapter === lastChapter?.chapter && financialMemory && <p className="life-ending-recovery-status">{financialMemory}</p>}
              </section>
            );
          })}
        </div>
      ) : (
        <div key="result" className="life-ending-body life-ending-amounts" role="region" tabIndex={0} aria-label="주식 성적과 완주 기록">
          <dl className="life-ending-totals">
            <div><dt>생애 주식 손익</dt><dd><Amount amount={totalProfit} signed /></dd></div>
            <div><dt>최종 순자산</dt><dd><Amount amount={record.finalCash} /></dd></div>
          </dl>
          <p className="life-ending-saved">이 기기에 완주 기록을 저장했어요.</p>
          {rankingBase && <ActionButton className="life-rank-launch life-ending-rank-launch" textSize="small" ref={rankingButton}
            onClick={() => setRankingOpen(true)}><Icon name="crown" size={20} />랭킹 보기</ActionButton>}
          <details>
            <summary>나이별 주식 성적</summary>
            <div className="life-ending-results">
              {record.chapters.map(chapter => (
                <section key={chapter.chapter}>
                  <h2>{chapter.age}세</h2>
                  <dl>
                    <div><dt>주식 손익</dt><dd><Amount amount={chapter.investmentProfit} signed /></dd></div>
                    <div><dt>정산 후 순자산</dt><dd><Amount amount={chapter.endCash} /></dd></div>
                  </dl>
                </section>
              ))}
            </div>
          </details>
        </div>
      )}
      <div className="life-ending-nav">
        <ActionButton textSize="inherit" onClick={() => setStep(story ? 'scene' : 'story')}>
          {story ? '이전' : '일대기'}
        </ActionButton>
        <ActionButton variant="primary" textSize="inherit" onClick={story ? () => setStep('result') : onDone}>
          {story ? '주식 성적 보기' : '완료'}
        </ActionButton>
      </div>
    </Panel>
  );
}
