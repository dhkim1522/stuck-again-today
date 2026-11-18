// 이어 하기의 저장 충돌 (V3-2, cloud.ts. 시안 docs/pixel/lottery.src.html #conflict #conflict-here):
// 다른 기기에서 더 했고 이 기기에서도 그사이 고른 것이 있을 때(또는 처음 로그인한 기기에 다른 기록이 있을 때), 어느 기록으로 이어 갈지 고른다.
// 판 둘(다른 기기 / 이 기기): 마지막으로 한 때, 게임 날짜·시각, 내 투자, 누적 수익률. 처음엔 게임 날짜가 늦은 쪽이 골라져 있다.
// 덮개를 눌러도 닫히지 않는다(둘 중 하나를 골라야 한다).

import { useState } from 'react';
import { clockSkew } from '../net/client.ts';
import { formatMinute } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { dateLabel, pct, tone, won } from './format.ts';
import { agoLabel } from './friends.ts';
import { devFlags, world } from './game.ts';
import { laterSide, pickMine, pickTheirs, summaryOf, type CloudConflict } from './cloud.ts';
import { PanelHeader } from './UiChrome.tsx';

type Side = 'theirs' | 'mine';

function Pick({ who, data, when, on, onPick }: { who: string; data: string | null; when: string; on: boolean; onPick: () => void }) {
  const s = data ? summaryOf(data) : null;
  return (
    <button type="button" className="cf-pick px6" role="radio" aria-checked={on} onClick={onPick}>
      <span className="ph">
        <i className="mk" />
        <span className="t11">{who}</span>
        <span className="t9 sub">{when}</span>
      </span>
      {s && (
        <>
          <span className="t9 sub">
            {dateLabel(world.calendar.dateOf(s.at.day))} · {formatMinute(s.at.minute)}
          </span>
          <span className="kv">
            <span className="t9 sub">총 자산</span>
            <span className="t14 big">
              {won(s.total)}
              <small>원</small>
            </span>
          </span>
          <span className="kv">
            <span className="t9 sub">누적 수익률</span>
            <span className={`t11 ${tone(s.invest)}`}>{pct(s.invest)}</span>
          </span>
        </>
      )}
    </button>
  );
}

/** mine: 이 기기의 저장 글 (화면 확인용은 만든 계좌) */
export function CloudChoice({ conflict, mine, onDone }: { conflict: CloudConflict; mine: string | null; onDone: (next: CloudConflict | null) => void }) {
  const [side, setSide] = useState<Side>(() => (devFlags.includes('here') ? 'mine' : laterSide(conflict.theirs.data, mine)));
  const [busy, setBusy] = useState(false);
  // 서버가 받은 때(서버 시각)를 이 기기 시계로
  const theirsAt = agoLabel(conflict.theirs.savedAt + (clockSkew() ?? 0));
  const go = () => {
    if (busy) return;
    if (side === 'theirs') return pickTheirs(conflict);
    setBusy(true);
    void pickMine(conflict).then(onDone);
  };
  return (
    <div className={`event-layer ac-layer cloud-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" />
      <div className="modal ac-modal cloud-choice console-dialog ui-panel" role="dialog" aria-modal="true" aria-label="기록 고르기">
        <PanelHeader title="어느 기록으로 할까요?" icon="notebook" />
        <div className="console-dialog-content">
          <div className="cf-picks" role="radiogroup" aria-label="기록">
            <Pick who="다른 기기" data={conflict.theirs.data} when={theirsAt} on={side === 'theirs'} onPick={() => setSide('theirs')} />
            <Pick who="이 기기" data={mine} when="지금" on={side === 'mine'} onPick={() => setSide('mine')} />
          </div>
          <span className="t9 ac-warn ac-center cf-warn"><Icon name="warning" size={17} />고르지 않은 기록은 지워져요</span>
          <button type="button" className="btn main ui-action t11b" disabled={busy} onClick={go}>
            이 기록으로 이어 하기
          </button>
        </div>
      </div>
    </div>
  );
}
