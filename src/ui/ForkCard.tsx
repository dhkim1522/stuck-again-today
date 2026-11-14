// 갈림길 카드 (V2-1, 기획서 6장 "자산 단계와 갈림길", 자료 src/data/milestones.ts). 시안: docs/pixel/milestone.src.html
// 생활 카드 틀에 노란 `갈림길` 딱지와 윗줄(4px 노랑), 버튼은 세로로 둘(위가 노란 주 버튼). 고를 때까지 닫히지 않고,
// 고르면 같은 카드 안에서 결과 한 줄과 바뀌는 돈으로 바뀐다. "예"면 화면이 잠깐 어두워졌다 밝아지며 장면이 바뀐다(App).

import { useLayoutEffect, useRef, useState } from 'react';
import { MILESTONES } from '../data/milestones.ts';
import type { GameTime } from '../engine/clock.ts';
import { chooseFork, type ForkShown } from '../engine/player.ts';
import { won } from './format.ts';
import { devFlags, save, world, type Game } from './game.ts';

/** 작은 그림: 창이 두 개인 집 (집이 바뀌는 갈림길) */
function House() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    const P = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    P(0, 0, 32, 32, '#2a2550');
    for (let k = 0; k < 9; k++) P(15 - k, 5 + k, 2 + k * 2, 1, '#e04855'); // 지붕
    P(6, 14, 20, 1, '#b02f45');
    P(7, 15, 18, 13, '#ece5d6');
    P(7, 27, 18, 1, '#b5aba9');
    P(9, 17, 5, 5, '#fcd58e');
    P(18, 17, 5, 5, '#fcd58e');
    P(11, 17, 1, 5, '#d39858');
    P(20, 17, 1, 5, '#d39858'); // 창 두 개
    P(14, 23, 4, 5, '#84407a');
    P(16, 25, 1, 1, '#fcd58e');
    P(21, 7, 3, 5, '#b5aba9');
    P(3, 28, 26, 1, '#4a8d5e');
  }, []);
  return <canvas ref={ref} className="pic px6" width={32} height={32} aria-hidden="true" />;
}

/** 작은 그림: 앞에서 본 작은 차 (출퇴근이 바뀌는 갈림길). 디자이너 그림이 오면 바꾼다 */
function Car() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    const P = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    P(0, 0, 32, 32, '#2a2550');
    P(3, 26, 26, 1, '#4a8d5e'); // 땅
    P(9, 9, 14, 1, '#b02f45');
    P(8, 10, 16, 7, '#e04855'); // 지붕과 앞유리 테
    P(10, 11, 12, 5, '#9fd3e6'); // 앞유리
    P(11, 12, 3, 1, '#ece5d6'); // 유리 빛
    P(5, 17, 22, 7, '#e04855'); // 몸통
    P(5, 22, 22, 2, '#b02f45');
    P(6, 18, 4, 3, '#fcd58e');
    P(22, 18, 4, 3, '#fcd58e'); // 전조등
    P(12, 19, 8, 2, '#84407a'); // 그릴
    P(13, 22, 6, 1, '#ece5d6'); // 번호판
    P(6, 24, 4, 2, '#1a1530');
    P(22, 24, 4, 2, '#1a1530'); // 바퀴
    P(3, 15, 2, 2, '#e04855');
    P(27, 15, 2, 2, '#e04855'); // 거울
  }, []);
  return <canvas ref={ref} className="pic px6" width={32} height={32} aria-hidden="true" />;
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="t9 sub">{label}</span>
      <span className="t11">{value}</span>
    </div>
  );
}

export function ForkCard({ game, t, fork, onClose, onYes }: { game: Game; t: GameTime; fork: ForkShown; onClose: () => void; onYes: () => void }) {
  const m = MILESTONES.find((x) => x.id === fork.id)!;
  const [picked, setPicked] = useState<'yes' | 'no' | null>(null);
  const choose = (v: 'yes' | 'no') => {
    chooseFork(game.account, world, m.id, v, t);
    save(game);
    setPicked(v);
    if (v === 'yes') onYes();
  };
  const y = m.yes;
  return (
    <div className={`event-layer life${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal fork-modal px10" role="dialog" aria-label={`갈림길: ${m.title}`}>
        <div className="top">
          {y.scene?.home ? <House /> : y.scene?.commute ? <Car /> : null}
          <div className="meta col">
            <span className="tag px6 t9">갈림길</span>
            <span className="t9 sub">자산 {m.name} 돌파</span>
          </div>
        </div>
        <h1 className="t14 title">{m.title}</h1>
        <p className={`t9 txt${picked ? ' swap' : ''}`} key={picked ?? 'body'}>
          {picked ? m[picked].after : m.body}
        </p>
        {!picked && (y.cash || y.rent || y.livingPerDay) ? (
          <div className="money fork-money px6">
            {y.cash ? <Line label={y.scene?.home ? '이사비' : '한 번에'} value={`-${won(-y.cash)}원`} /> : null}
            {y.rent ? <Line label="월세" value={`달마다 +${won(y.rent)}원`} /> : null}
            {y.livingPerDay ? <Line label="생활비" value={`하루 +${won(y.livingPerDay)}원`} /> : null}
          </div>
        ) : null}
        {picked === 'yes' && (y.cash || y.rent || y.livingPerDay) ? (
          <div className="money fork-money px6 swap">
            {y.cash ? <Line label="나간 돈" value={`-${won(-y.cash)}원`} /> : null}
            {y.rent ? <Line label="다음 달부터 월세" value={`+${won(y.rent)}원`} /> : null}
            {y.livingPerDay ? <Line label="하루 생활비" value={`+${won(y.livingPerDay)}원`} /> : null}
          </div>
        ) : null}
        {picked === 'no' && (
          <div className="money fork-money px6 swap">
            <Line label="다시 물어보는 날" value={`${m.askAgainDays}일 뒤 아침`} />
          </div>
        )}
        <div className="btns">
          {picked ? (
            <button type="button" className="btn main px6 t11b" onClick={onClose}>
              확인
            </button>
          ) : (
            <>
              <button type="button" className="btn main px6 t11b" onClick={() => choose('yes')}>
                {y.label}
              </button>
              <button type="button" className="btn px6 t11" onClick={() => choose('no')}>
                {m.no.label}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
