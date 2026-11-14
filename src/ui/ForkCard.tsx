// 갈림길 카드 (V2-1, 기획서 6장 "자산 단계와 갈림길", 자료 src/data/milestones.ts).
// 자산이 단계를 처음 넘은 날 아침에 뜬다. 고를 때까지 닫히지 않고, 고르면 같은 카드 안에서 결과 한 줄과 바뀌는 돈으로 바뀐다.
// 모양은 생활 카드를 빌렸다(디자이너 시안이 오면 옮긴다): 딱지 `갈림길`, 그림 대신 단계 이름.

import { useState } from 'react';
import { MILESTONES } from '../data/milestones.ts';
import type { GameTime } from '../engine/clock.ts';
import { chooseFork, type ForkShown } from '../engine/player.ts';
import { won } from './format.ts';
import { devFlags, save, world, type Game } from './game.ts';

function Money({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="money px6">
      <span className="t9 sub">{label}</span>
      <span className={`t11${amount >= 0 ? ' in' : ''}`}>
        {amount >= 0 ? '+' : '-'}
        {won(Math.abs(amount))}원
      </span>
    </div>
  );
}

export function ForkCard({ game, t, fork, onClose }: { game: Game; t: GameTime; fork: ForkShown; onClose: () => void }) {
  const m = MILESTONES.find((x) => x.id === fork.id)!;
  const [picked, setPicked] = useState<'yes' | 'no' | null>(null);
  const c = picked ? m[picked] : undefined;
  const choose = (v: 'yes' | 'no') => {
    chooseFork(game.account, world, m.id, v, t);
    save(game);
    setPicked(v);
  };
  return (
    <div className={`event-layer life${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal card-modal fork-modal px10" role="dialog" aria-label={`갈림길: ${m.title}`}>
        <div className="top">
          <div className="meta col">
            <span className="tag px6 t9">갈림길</span>
            <span className="t9 sub">자산 {m.name}</span>
          </div>
        </div>
        <h1 className="t14 title">{m.title}</h1>
        <p className={`t9 txt${c ? ' swap' : ''}`} key={picked ?? 'body'}>
          {c ? c.after : m.body}
        </p>
        {c?.cash ? <Money label="한 번 나간 돈" amount={c.cash} /> : null}
        {c?.rent ? <Money label="달마다 월세·관리비" amount={-c.rent} /> : null}
        {c?.livingPerDay ? <Money label="하루 생활비" amount={-c.livingPerDay} /> : null}
        <div className="btns">
          {picked ? (
            <button type="button" className="btn main px6 t11b" onClick={onClose}>
              확인
            </button>
          ) : (
            (['no', 'yes'] as const).map((v) => (
              <button key={v} type="button" className={`btn px6 ${v === 'yes' ? 'main t11b' : 't11'}`} onClick={() => choose(v)}>
                {m[v].label}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
