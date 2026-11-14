// 폰 시트: 닫혀 있으면 아래에 "내 투자" 한 줄만 보이고, 누르면 올라와 증권 앱이 된다.
// 아래 탭은 증권 / 뉴스 / 내 정보. 시안: docs/pixel/mock.src.html, list.src.html, stock.src.html, phone.src.html

import { useState } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, type IconName } from './art.tsx';
import { pct, tone, won } from './format.ts';
import { world, type Game } from './game.ts';
import { todayPnl } from './market.ts';
import { MeTab } from './MeTab.tsx';
import type { NewsEntry } from './news.ts';
import { hasUnseen, NewsTab } from './NewsTab.tsx';
import { StockDetail } from './StockDetail.tsx';
import { StockList } from './StockList.tsx';

export type PhoneView = { kind: 'list' } | { kind: 'stock'; id: string };
export type PhoneTab = 'stock' | 'news' | 'me';

const TABS: { id: PhoneTab; name: string; icon: IconName }[] = [
  { id: 'stock', name: '증권', icon: 'chart' },
  { id: 'news', name: '뉴스', icon: 'news' },
  { id: 'me', name: '내 정보', icon: 'me' },
];

export interface PhoneNav {
  open: boolean;
  setOpen: (v: boolean) => void;
  tab: PhoneTab;
  setTab: (v: PhoneTab) => void;
  view: PhoneView;
  setView: (v: PhoneView) => void;
}

export function Phone({ game, t, nav, onNews }: { game: Game; t: GameTime; nav: PhoneNav; onNews: (e: NewsEntry) => void }) {
  const { open, setOpen, tab, setTab, view, setView } = nav;
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  const total = portfolio(game.account, world, t).total;
  const today = todayPnl(game.account, t).rate;
  const detail = tab === 'stock' && view.kind === 'stock';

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
      {open && detail && <StockDetail game={game} t={t} id={view.id} onBack={() => setView({ kind: 'list' })} onChange={changed} onNews={onNews} />}
      {open && !detail && (
        <>
          {tab === 'stock' && <StockList game={game} t={t} onOpen={(id) => setView({ kind: 'stock', id })} />}
          {tab === 'news' && <NewsTab game={game} t={t} onOpen={onNews} />}
          {tab === 'me' && <MeTab game={game} t={t} onChange={changed} />}
          <nav className="tabs" aria-label="폰 메뉴">
            {TABS.map((b) => (
              <button key={b.id} type="button" className="t9" aria-current={tab === b.id ? 'page' : undefined} onClick={() => setTab(b.id)}>
                <Icon name={b.icon} on={tab === b.id} />
                {b.name}
                {b.id === 'news' && tab !== 'news' && hasUnseen(game, t) && <i className="dot" aria-label="새 소식" />}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
