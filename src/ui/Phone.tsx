// 폰 시트: 닫혀 있으면 아래에 "내 투자" 한 줄만 보이고, 누르면 올라와 증권 앱이 된다.
// 아래 탭은 증권 / 뉴스 / 내 정보. 시안: docs/pixel/mock.src.html, list.src.html, stock.src.html, phone.src.html

import { useLayoutEffect, useRef, useState } from 'react';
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
import { MarketList, StockList } from './StockList.tsx';

export type PhoneView = { kind: 'list' } | { kind: 'stock'; id: string };
export type PhoneTab = 'stock' | 'market' | 'news' | 'me';

const TABS: { id: PhoneTab; name: string; icon: IconName }[] = [
  { id: 'stock', name: '증권', icon: 'chart' },
  { id: 'market', name: '시장', icon: 'find' },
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
  /** 폰 모드 (증권 앱이 화면을 꽉 채움) */
  full: boolean;
  setFull: (v: boolean) => void;
}

/** 크게 / 작게 그림 (시안 list.src.html) */
const MODE_ICON = {
  big: ['............', '.#####......', '.##.........', '.#.#........', '.#..#.......', '.#...#......', '......#...#.', '.......#..#.', '........#.#.', '.........##.', '......#####.', '............'],
  small: ['............', '.#..........', '..#...#.....', '...#..#.....', '....#.#.....', '..#####.....', '.....#####..', '.....#.#....', '.....#..#...', '.....#...#..', '..........#.', '............'],
};

function ModeButton({ full, onClick }: { full: boolean; onClick: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 12, 12);
    g.fillStyle = getComputedStyle(ref.current!).color;
    MODE_ICON[full ? 'small' : 'big'].forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && g.fillRect(x, y, 1, 1)));
  }, [full]);
  return (
    <button type="button" className="mode t9 px6" aria-pressed={full} aria-label={full ? '장면으로 돌아가기' : '증권 앱을 크게 보기'} onClick={onClick}>
      <canvas ref={ref} width={12} height={12} aria-hidden="true" />
      {full ? '작게' : '크게'}
    </button>
  );
}

export function Phone({ game, t, nav, onNews }: { game: Game; t: GameTime; nav: PhoneNav; onNews: (e: NewsEntry) => void }) {
  const { open, setOpen, tab, setTab, view, setView, full, setFull } = nav;
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  const total = portfolio(game.account, world, t).total;
  const today = todayPnl(game.account, t).rate;
  const detail = (tab === 'stock' || tab === 'market') && view.kind === 'stock';

  return (
    <div className={`sheet px-top${open ? ' open' : ''}`}>
      {/* 맨 윗줄(48px)은 앱 이름·손잡이·크게/작게 전용. 아래 내용과 겹치지 않는다 */}
      {open && <ModeButton full={full} onClick={() => setFull(!full)} />}
      {open && (
        <span className="brand t9" aria-label="증권 앱 이름">
          <i />
          투스증권
        </span>
      )}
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
          {tab === 'stock' && <StockList game={game} t={t} onOpen={(id) => setView({ kind: 'stock', id })} onMarket={() => setTab('market')} />}
          {tab === 'market' && <MarketList game={game} t={t} onOpen={(id) => setView({ kind: 'stock', id })} />}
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
