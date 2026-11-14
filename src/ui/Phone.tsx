// 폰 시트: 닫혀 있으면 아래에 "내 투자" 한 줄만 보이고, 누르면 올라와 증권 앱이 된다.
// 아래 탭은 증권 / 뉴스 / 내 정보. 시안: docs/pixel/mock.src.html, list.src.html, stock.src.html

import { useState } from 'react';
import { STOCKS } from '../data/stocks.ts';
import type { GameTime } from '../engine/clock.ts';
import { accountSnapshot, portfolio } from '../engine/player.ts';
import { Icon, type IconName } from './art.tsx';
import { pct, tone, won } from './format.ts';
import { devFlags, world, type Game } from './game.ts';
import { StockDetail } from './StockDetail.tsx';
import { StockList } from './StockList.tsx';

type View = { kind: 'list' } | { kind: 'stock'; id: string };

const TABS: { id: string; name: string; icon: IconName }[] = [
  { id: 'stock', name: '증권', icon: 'chart' },
  { id: 'news', name: '뉴스', icon: 'news' },
  { id: 'me', name: '내 정보', icon: 'me' },
];

export function Phone({ game, t, open, setOpen }: { game: Game; t: GameTime; open: boolean; setOpen: (v: boolean) => void }) {
  const [view, setView] = useState<View>(() => {
    const n = devFlags.find((f) => /^s\d+$/.test(f));
    return n ? { kind: 'stock', id: STOCKS[Number(n.slice(1))]!.id } : { kind: 'list' };
  });
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  const total = portfolio(game.account, world, t).total;
  const today = accountSnapshot(game.account, world, t).today;

  return (
    <div className={`sheet px-top${open ? ' open' : ''}`}>
      <button type="button" className="grip" aria-label={open ? '폰 닫기' : '폰 열기'} onClick={() => setOpen(!open)}>
        <i />
      </button>
      {!open && (
        <div className="head">
          <button type="button" className="peek-row" aria-label="폰 열기" onClick={() => setOpen(true)}>
            <span className="col">
              <span className="t9 sub">내 투자</span>
              <span className="t14 total">
                {won(total)}
                <small>원</small>
              </span>
            </span>
            <span className="col" style={{ alignItems: 'flex-end' }}>
              <span className="t9 sub">오늘</span>
              <span className={`t14 ${tone(today)}`}>{pct(today)}</span>
            </span>
          </button>
        </div>
      )}
      {open && view.kind === 'list' && (
        <>
          <StockList game={game} t={t} onOpen={(id) => setView({ kind: 'stock', id })} />
          <nav className="tabs" aria-label="폰 메뉴">
            {TABS.map((tab) => (
              // 뉴스와 내 정보는 다음 단계에서 붙인다
              <button key={tab.id} type="button" className="t9" aria-current={tab.id === 'stock' ? 'page' : undefined} disabled={tab.id !== 'stock'}>
                <Icon name={tab.icon} on={tab.id === 'stock'} />
                {tab.name}
              </button>
            ))}
          </nav>
        </>
      )}
      {open && view.kind === 'stock' && <StockDetail game={game} t={t} id={view.id} onBack={() => setView({ kind: 'list' })} onChange={changed} />}
    </div>
  );
}
