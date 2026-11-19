// 폰 시트: 닫혀 있으면 아래의 개미증권 띠에 총 자산과 오늘 등락이 보이고, 누르면 증권 앱이 올라온다.
// 아래 탭은 내 주식 / 발견 / 뉴스 셋(토스증권처럼, 2026-11-15). 생활·게임 기능(가계부·목표·일기·도감, 설정)은 앱 밖의 수첩(Notebook.tsx). 시안: docs/pixel/mock.src.html, list.src.html, stock.src.html, phone.src.html

import { useRef, useState, type ReactNode } from 'react';
import type { SectorId } from '../data/sectors.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, type IconName } from './art.tsx';
import { RepayView } from './CreditView.tsx';
import { pct, tone, won } from './format.ts';
import { devFlags, world, type Game } from './game.ts';
import { todayPnl } from './market.ts';
import { useDragClose } from './drag.ts';
import type { NewsEntry } from './news.ts';
import { hasUnseen, NewsTab } from './NewsTab.tsx';
import { StockDetail } from './StockDetail.tsx';
import { DiscoverList, MineList, type MineFilter } from './StockList.tsx';
import { PanelHeader } from './UiChrome.tsx';
import './investment-readability.css';
import './broker-trade.css';

/** n은 같은 종목의 상세를 다시 열 때 주문 상태까지 초기화하는 표시다. */
export type PhoneView = { kind: 'list' } | { kind: 'stock'; id: string; news?: NewsEntry; n?: number };
export type PhoneTab = 'mine' | 'discover' | 'news';
export type DiscoverRoute = { revision: number; related: readonly SectorId[]; sector?: SectorId };

const TABS: { id: PhoneTab; name: string; icon: IconName }[] = [
  { id: 'mine', name: '내 주식', icon: 'bag' },
  { id: 'discover', name: '발견', icon: 'find' },
  { id: 'news', name: '뉴스', icon: 'news' },
];

export interface PhoneNav {
  open: boolean;
  setOpen: (v: boolean) => void;
  tab: PhoneTab;
  setTab: (v: PhoneTab) => void;
  view: PhoneView;
  setView: (v: PhoneView) => void;
  discover: DiscoverRoute;
  setDiscoverSector: (sector?: SectorId) => void;
}

export function Phone({ game, t, nav, onNews, onOrderStock, guide }: { game: Game; t: GameTime; nav: PhoneNav; onNews: (e: NewsEntry) => void; onOrderStock: (id: string | null) => void; guide?: ReactNode }) {
  const { open, setOpen, tab, setTab, view, setView, discover, setDiscoverSector } = nav;
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  // 종목 상세를 다녀와도 같은 목록과 정렬로 돌아온다.
  const [mineFilter, setMineFilter] = useState<MineFilter>('hold');
  const [mineSort, setMineSort] = useState({ hold: true, watch: true });
  // 신용 갚기 화면 (내 주식 머리의 신용 칸에서 연다). 화면 확인용 -repay
  const [repay, setRepay] = useState(() => devFlags.includes('repay'));
  const total = portfolio(game.account, world, t).total;
  const today = todayPnl(game.account, t).rate;
  const detail = (tab === 'mine' || tab === 'discover') && view.kind === 'stock';
  const repaying = !detail && tab === 'mine' && repay;
  // 열린 폰은 맨 윗줄(손잡이)을 잡고 아래로 끌어 닫는다
  const sheet = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  useDragClose(grip, sheet, 'sheet', () => setOpen(false), undefined, open);

  return (
    <div className={`sheet${open ? ' ui-panel open' : ' px-top'}`} ref={sheet}>
      {/* 맨 윗줄(48px)은 앱 이름·손잡이 전용. 아래 내용과 겹치지 않는다 */}
      {open && (
        <PanelHeader className="portfolio-header" title="개미증권" icon="chart" closeLabel="개미증권 닫기" onClose={() => setOpen(false)} />
      )}
      <button type="button" className="grip" ref={grip} aria-label={open ? '개미증권 접기' : '개미증권 열기'} onClick={() => setOpen(!open)}>
        <i />
      </button>
      {!open && (
        <div className="head">
          <button type="button" className="peek-row" aria-label="개미증권 열기" onClick={() => setOpen(true)}>
            <span className="broker-open-label">
              <Icon name="chevron-down" size={16} />
              개미증권
            </span>
            <span className="broker-peek-totals">
              <span className="col">
                <span className="t9 sub">총 자산</span>
                <span className="t14 total">
                  {won(total)}
                  <small>원</small>
                </span>
              </span>
              <span className="col">
                <span className="t9 sub">오늘</span>
                <span className={`t14 ${tone(today)}`}>{pct(today)}</span>
              </span>
            </span>
          </button>
        </div>
      )}
      {open && detail && (
        <StockDetail key={view.n ?? view.id} game={game} t={t} id={view.id} sourceNews={view.news} onBack={() => setView({ kind: 'list' })} onChange={changed} onNews={onNews} onOrderStock={onOrderStock} guide={guide} />
      )}
      {open && !detail && (
        <>
          {tab === 'mine' && (
            <div className="broker-mine" inert={repaying}>
              <MineList
                game={game}
                t={t}
                filter={mineFilter}
                up={mineSort[mineFilter]}
                onFilter={setMineFilter}
                onSort={() => setMineSort((sort) => ({ ...sort, [mineFilter]: !sort[mineFilter] }))}
                onOpen={(id) => setView({ kind: 'stock', id })}
                onDiscover={() => setTab('discover')}
                onRepay={() => setRepay(true)}
              />
            </div>
          )}
          {tab === 'discover' && (
            <DiscoverList
              key={discover.revision}
              game={game}
              t={t}
              sector={discover.sector}
              related={discover.related}
              onSectorChange={setDiscoverSector}
              onOpen={(id) => setView({ kind: 'stock', id })}
            />
          )}
          {tab === 'news' && <NewsTab game={game} t={t} onOpen={onNews} />}
          {!repaying && guide}
          <nav className="tabs ui-tabs" aria-label="개미증권 메뉴" inert={repaying}>
            {TABS.map((b) => (
              <button key={b.id} type="button" className="t9" aria-current={tab === b.id ? 'page' : undefined} onClick={() => setTab(b.id)}>
                <Icon name={b.icon} on={tab === b.id} />
                {b.name}
                {b.id === 'news' && tab !== 'news' && hasUnseen(game, t) && <i className="dot" aria-label="새 소식" />}
              </button>
            ))}
          </nav>
          {repaying && (
            <RepayView
              game={game}
              t={t}
              onClose={() => {
                setRepay(false);
                changed();
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
