// 폰 시트: 닫혀 있으면 아래의 주식 띠에 내 투자와 오늘 손익률이 보인다.
// 2.0 탭은 종목 / 내 주식 / 뉴스, 1.x 탭은 내 주식 / 발견 / 뉴스다. 생활·게임 기능은 수첩에서 연다.

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { SectorId } from '../data/sectors.ts';
import { chapterEdition } from '../edition.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, type IconName } from './art.tsx';
import { BUMP_TODAY } from './bigReactions.ts';
import { RepayView } from './CreditView.tsx';
import { pct, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { todayPnl } from './market.ts';
import { useDragClose } from './drag.ts';
import { useKeyboardPanel } from './keyboardPanel.ts';
import type { NewsEntry } from './news.ts';
import { hasUnseen, NewsTab } from './NewsTab.tsx';
import type { PhoneTab } from './phoneMode.ts';
import { StockDetail } from './StockDetail.tsx';
import { DiscoverList, MineList, type MineFilter } from './StockList.tsx';
import { Panel, PanelHeader, TabBar, TabButton } from './UiChrome.tsx';
import './investment-readability.css';
import './broker-trade.css';

/** n은 같은 종목의 상세를 다시 열 때 주문 상태까지 초기화하는 표시다. */
type PhoneStockView = { kind: 'stock'; id: string; news?: NewsEntry; n?: number; fromNewsTab?: boolean };
export type PhoneView = { kind: 'list' } | PhoneStockView;
export type DiscoverRoute = { revision: number; related: readonly SectorId[]; sector?: SectorId; article?: NewsEntry };

export function isPhoneStockDetail(view: PhoneView, tab: PhoneTab): view is PhoneStockView {
  return view.kind === 'stock' && (tab !== 'news' || view.fromNewsTab === true);
}

const MINE_TAB = { id: 'mine', name: '내 주식', icon: 'bag' } as const;
const NEWS_TAB = { id: 'news', name: '뉴스', icon: 'news' } as const;
const TABS: readonly { id: PhoneTab; name: string; icon: IconName }[] = chapterEdition
  ? [{ id: 'discover', name: '종목', icon: 'building' }, MINE_TAB, NEWS_TAB]
  : [MINE_TAB, { id: 'discover', name: '발견', icon: 'find' }, NEWS_TAB];

const SWIPE_DISTANCE = 32;
const TAP_SLOP = 8;

function StockPeek({ amount, today, onOpen }: { amount: number; today: number; onOpen: () => void }) {
  const gesture = useRef<{ id: number; x: number; y: number; moved: boolean; cancelled: boolean } | null>(null);
  const suppressClick = useRef(false);
  const openFrame = useRef<number | undefined>(undefined);
  // 들고 있는 종목이 장중에 크게 움직이면 「오늘 손익」이 한 번 튄다(이슈 #354).
  const [bump, setBump] = useState(0);

  useEffect(() => {
    const onBump = () => setBump(n => n + 1);
    window.addEventListener(BUMP_TODAY, onBump);
    return () => window.removeEventListener(BUMP_TODAY, onBump);
  }, []);

  useEffect(() => {
    const cancelOnSecondContact = (event: PointerEvent) => {
      const start = gesture.current;
      if (!start || start.id === event.pointerId || event.pointerType === 'mouse') return;
      start.cancelled = true;
      suppressClick.current = true;
    };

    window.addEventListener('pointerdown', cancelOnSecondContact, true);
    return () => {
      window.removeEventListener('pointerdown', cancelOnSecondContact, true);
      if (openFrame.current !== undefined) cancelAnimationFrame(openFrame.current);
    };
  }, []);

  function startSwipe(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    suppressClick.current = false;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, cancelled: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function trackSwipe(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    start.moved ||= Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP;
  }

  function finishSwipe(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    const rise = start.y - event.clientY;
    const horizontal = Math.abs(event.clientX - start.x);
    suppressClick.current = start.cancelled || start.moved || Math.hypot(horizontal, rise) > TAP_SLOP;
    if (start.cancelled || rise < SWIPE_DISTANCE || rise <= horizontal) return;

    // 스와이프 뒤 브라우저가 만드는 클릭은 기존 버튼에서 처리한 뒤 화면을 연다.
    openFrame.current = requestAnimationFrame(onOpen);
  }

  function cancelSwipe(event: ReactPointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    suppressClick.current = true;
  }

  return (
    <button
      type="button"
      className="peek-row"
      aria-label="주식 열기"
      onClick={event => {
        if (event.detail === 0 || !suppressClick.current) onOpen();
      }}
      onPointerDown={startSwipe}
      onPointerMove={trackSwipe}
      onPointerUp={finishSwipe}
      onPointerCancel={cancelSwipe}
      onLostPointerCapture={cancelSwipe}
    >
      <span className="broker-peek-handle" aria-hidden="true" />
      <span className="broker-peek-totals">
        <span className="col">
          <span className="t9 sub">{chapterEdition ? '내 주식' : '총 자산'}</span>
          <span className="t14 total">
            {won(amount)}
            <small>원</small>
          </span>
        </span>
        <span className="col">
          <span className="t9 sub">오늘 손익</span>
          <span key={bump} className={`t14 ${tone(today)}${bump ? ' big-reaction-bump' : ''}`}>{pct(today)}</span>
        </span>
      </span>
    </button>
  );
}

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

export function Phone({ game, t, nav, onNews, onNewsListArticle, onOrderStock, placingOrder, covered, leaving, guide, alert }: {
  game: Game;
  t: GameTime;
  nav: PhoneNav;
  onNews: (e: NewsEntry, trigger: HTMLButtonElement) => void;
  onNewsListArticle: (e: NewsEntry, trigger: HTMLButtonElement) => void;
  onOrderStock: (id: string | null) => void;
  placingOrder: { current: boolean };
  covered: boolean;
  leaving: boolean;
  guide?: ReactNode;
  alert?: ReactNode;
}) {
  const { open, setOpen, tab, setTab, view, setView, discover, setDiscoverSector } = nav;
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  // 종목 상세를 다녀와도 같은 목록과 정렬로 돌아온다.
  const [mineFilter, setMineFilter] = useState<MineFilter>('hold');
  const [mineSort, setMineSort] = useState({ hold: true, watch: true });
  // 신용 갚기 화면 (내 주식 머리의 신용 칸에서 연다). 화면 확인용 -repay
  const [repay, setRepay] = useState(() => devFlags.includes('repay'));
  const { stocks, total } = portfolio(game.account, game.world, t);
  const today = todayPnl(game.account, t, game.world).rate;
  const detail = isPhoneStockDetail(view, tab);
  const showDiscover = open && tab === 'discover' && (chapterEdition || !detail);
  const repaying = !detail && tab === 'mine' && repay;
  // 열린 폰은 맨 윗줄(손잡이)을 잡고 아래로 끌어 닫는다
  const sheet = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  // 주문 화면에서도 머리줄 X와 손잡이로 폰을 닫는다. 주문을 저장하는 동안은 닫지 않는다.
  const closeSheet = () => { if (!placingOrder.current) setOpen(false); };
  useDragClose(grip, sheet, 'sheet', closeSheet, undefined, open && !leaving && !covered);
  // 화면 키보드로 짧아진 주문에서만 앱 머리를 접는다. 손잡이는 끌어 닫기가 잡고 있어 숨기기만 한다.
  const shortOrder = useKeyboardPanel() === 'order';
  // 다시 열 때 신용 갚기 입력이 남아 있지 않게 한다.
  useEffect(() => { if (!open) setRepay(false); }, [open]);

  const sheetClass = `sheet${open ? ' open' : ' px-top'}${chapterEdition ? ' chapter-phone' : ''}${leaving ? ' phone-leaving' : ''}${covered ? ' phone-covered' : ''}`;
  const peek = <StockPeek amount={chapterEdition ? stocks : total} today={today} onOpen={() => setOpen(true)} />;
  return (<>
    {covered && <Panel framed={false} className="sheet px-top chapter-phone phone-menu-preview">{peek}</Panel>}
    <Panel framed={open} className={sheetClass} ref={sheet} inert={open && leaving}>
      {/* 맨 윗줄(48px)은 앱 이름·손잡이 전용. 아래 내용과 겹치지 않는다 */}
      {open && !shortOrder && (
        <PanelHeader className="portfolio-header" title="주식" icon="chart" closeLabel="주식 닫기" onClose={closeSheet} />
      )}
      <button type="button" className="grip" ref={grip} hidden={shortOrder} aria-label={open ? '주식 접기' : '주식 열기'} onClick={() => (open ? closeSheet() : setOpen(true))}>
        <i />
      </button>
      {shortOrder && alert}
      {!open && peek}
      {/* 상세 뒤에는 열던 목록을 숨겨 두어 필터와 스크롤을 유지한다. */}
      {(open || detail) && tab === 'news' && <NewsTab game={game} t={t} onOpen={onNewsListArticle} hidden={!open || detail} />}
      {showDiscover && (
        <DiscoverList
          key={discover.revision}
          game={game}
          t={t}
          sector={discover.sector}
          related={discover.related}
          article={discover.article}
          hidden={detail}
          onSectorChange={setDiscoverSector}
          onOpen={(id) => setView({ kind: 'stock', id, news: discover.article })}
        />
      )}
      {open && detail && (
        <StockDetail key={view.n ?? view.id} game={game} t={t} id={view.id} sourceNews={view.news} backLabel={view.fromNewsTab ? '뉴스 목록으로' : undefined} onBack={() => setView({ kind: 'list' })} onChange={changed} onNews={onNews} onOrderStock={onOrderStock} placingOrder={placingOrder} covered={covered} />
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
          {!repaying && guide}
          <TabBar mode="navigation" className="tabs" aria-label="주식 메뉴" inert={repaying}>
            {TABS.map((b) => (
              <TabButton mode="page" key={b.id} className="t9" selected={tab === b.id} onClick={() => setTab(b.id)}>
                <Icon name={b.icon} on={tab === b.id} />
                {b.name}
                {b.id === 'news' && tab !== 'news' && hasUnseen(game, t) && <i className="dot" aria-label="새 소식" />}
              </TabButton>
            ))}
          </TabBar>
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
      {/* 앱 머리가 보이면 알림은 주문 중에도 그 머리 안에 겹친다. 머리를 접은 때만 주문 위의 자리를 쓴다(style.css의 phone 알림 규칙) */}
      {!shortOrder && alert}
    </Panel>
  </>);
}
