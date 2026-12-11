// 내 주식 탭(내 투자, 주문 가능, 보유·관심)과 발견 탭(찾기, 업종 줄, 모든 종목)의 목록.
// 내 투자와 주문 가능은 목록과 함께 밀려 올라가고, 고르기 줄은 위에 붙어 남는다.

import type { NewsEntry } from './news.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';
import { chapterEdition, preferenceKey } from '../edition.ts';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { SECTORS, type SectorId } from '../data/sectors.ts';
import type { GameTime } from '../engine/clock.ts';
import { availableCash, portfolio, type Portfolio } from '../engine/player.ts';
import { Icon, Logo, type IconName } from './art.tsx';
import { CreditBox } from './CreditView.tsx';
import { pct, plainPct, signedWon, tone, won } from './format.ts';
import { devFlags, type Game } from './game.ts';
import { holdingEvaluation, LIMIT_NAME, movers, quote, sectorName, type Quote } from './market.ts';
import { ActionButton, CompactFilterButton } from './UiChrome.tsx';

export type MineFilter = 'hold' | 'watch';

// 찾기: 이름의 일부나 첫소리(ㅂㅇ)로 찾는다
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = (s: string) => s.replace(/[가-힣]/g, (ch) => CHO[Math.floor((ch.charCodeAt(0) - 0xac00) / 588)]!);
function match(name: string, q: string): boolean {
  const k = q.replace(/\s/g, '').toLowerCase();
  const n = name.replace(/\s/g, '').toLowerCase();
  return !k || n.includes(k) || (/^[ㄱ-ㅎ]+$/.test(k) && cho(n).includes(k));
}

/** 내 주식의 표시 방식은 브라우저에 목록별로 기억한다. */
type ListMetric = 'pnl' | 'today';
type Position = Portfolio['holdings'][number];
const DEFAULT_METRIC: Record<MineFilter, ListMetric> = { hold: 'pnl', watch: 'today' };
const metricKey = (filter: MineFilter) => preferenceKey(`${filter}-num`);
function loadMetric(filter: MineFilter): ListMetric {
  if (devFlags.includes('today')) return 'today';
  try {
    const value = localStorage.getItem(metricKey(filter));
    if (value === 'pnl' || value === 'today') return value;
  } catch {
    // 저장소 없이도 목록을 열 수 있다.
  }
  return DEFAULT_METRIC[filter];
}
function saveMetric(filter: MineFilter, value: ListMetric): void {
  try {
    localStorage.setItem(metricKey(filter), value);
  } catch {
    // 기억하지 못해도 이번에는 바뀐다
  }
}

function LimitMark({ q }: { q: Quote }) {
  return q.limit ? (
    <>
      {' · '}
      <span className={tone(q.change)}>{LIMIT_NAME[q.limit]}</span>
    </>
  ) : null;
}

function TodayNumbers({ q }: { q: Quote }) {
  return (
    <span className="pr">
      <span className="t11">{won(q.shown)}원</span>
      <span className={`t9 ${tone(q.change)}`}>{pct(q.change)}</span>
    </span>
  );
}

function EvaluationNumbers({ position }: { position?: Position }) {
  return (
    <span className="pr">
      <span className="t11">{position ? `${won(position.value)}원` : '—'}</span>
      <span className={`t9 ${position ? tone(position.pnlRate) : 'sub'}`}>
        {position ? `${signedWon(position.pnl)} (${plainPct(position.pnlRate)})` : '—'}
      </span>
    </span>
  );
}

function MineRow({ q, position, metric, onOpen }: {
  q: Quote;
  position?: Position;
  metric: ListMetric;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="row hold-row" onClick={onOpen}>
      <span className="main">
        <Logo stock={q.stock} />
        <span className="nm">
          <span className="t11">{q.stock.name}</span>
          <span className="t9 sub">
            {position ? `${won(position.qty)}주` : '미보유'}
            <LimitMark q={q} />
          </span>
        </span>
      </span>
      {metric === 'today' ? <TodayNumbers q={q} /> : <EvaluationNumbers position={position} />}
    </button>
  );
}

function DiscoverRow({ q, held, onOpen }: { q: Quote; held?: number; onOpen: (row: HTMLButtonElement) => void }) {
  return (
    <button type="button" className="row" onClick={(event) => onOpen(event.currentTarget)}>
      <Logo stock={q.stock} />
      <span className="nm">
        <span className="t11">{q.stock.name}</span>
        <span className="t9 sub">
          {sectorName(q.stock)}
          {held ? ` · ${won(held)}주` : ''}
          <LimitMark q={q} />
        </span>
      </span>
      <TodayNumbers q={q} />
    </button>
  );
}

function Empty({ icon, title, text, go, onGo }: { icon: IconName; title: string; text?: string; go?: string; onGo?: () => void }) {
  return (
    <div className="empty">
      <Icon name={icon} size={48} className="dimmed" />
      <span className="t11">{title}</span>
      {text && <span className="t9 sub">{text}</span>}
      {go && (
        <ActionButton variant="go" onClick={onGo}>
          {go}
        </ActionButton>
      )}
    </div>
  );
}

/** 평가 손익에서는 수익률, 오늘 등락과 발견에서는 오늘 등락률을 기준으로 삼는다. */
function SortButton({ up, byReturn, onClick }: { up: boolean; byReturn?: boolean; onClick: () => void }) {
  const high = byReturn ? '수익률 높은 순' : '상승률순';
  const low = byReturn ? '수익률 낮은 순' : '하락률순';
  const current = up ? high : low;
  const next = up ? low : high;
  return (
    <button type="button" className="sort t9" aria-label={`${current} · ${next}으로 바꾸기`} onClick={onClick}>
      {current}
      <Icon name="chevron-down" size={16} className={up ? 'sort-up' : undefined} />
    </button>
  );
}

/** 내 주식 탭: 내 것만 (내 투자, 주문 가능, 보유·관심). 모든 종목은 발견 탭 */
export function MineList({
  game,
  t,
  filter,
  up,
  onFilter,
  onSort,
  onOpen,
  onDiscover,
  onRepay = () => {},
}: {
  game: Game;
  t: GameTime;
  filter: MineFilter;
  up: boolean;
  onFilter: (filter: MineFilter) => void;
  onSort: () => void;
  onOpen: (id: string) => void;
  onDiscover: () => void;
  /** 신용 갚기 화면 열기 */
  onRepay?: () => void;
}) {
  const a = game.account;
  const [showAccount, setShowAccount] = useState(false);
  const accountDetailsId = useId();
  const scroll = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);

  const [metrics, setMetrics] = useState(() => ({ hold: loadMetric('hold'), watch: loadMetric('watch') }));
  const metric = metrics[filter];
  const flipMetric = () => {
    const next = metric === 'pnl' ? 'today' : 'pnl';
    setMetrics({ ...metrics, [filter]: next });
    saveMetric(filter, next);
  };

  const p = portfolio(a, game.world, t);
  const { pnl, rate } = holdingEvaluation(p);
  const displayedPnl = chapterEdition ? p.stocks - Math.round(p.stocks - pnl) : pnl;
  const holds = p.holdings;
  const positions = new Map(holds.map((h) => [h.stock, h]));
  const byReturn = metric === 'pnl';
  const sortValue = (q: Quote) => (byReturn ? positions.get(q.stock.id)?.pnlRate : q.change);
  // 오늘 받은 주식(친구가 시작했을 때 1주, V3-3)은 보유 목록 맨 위에
  const gifted = new Set(a.ledger.filter((e) => e.kind === 'gift' && e.day === t.day).map((e) => e.stock!));
  const ids = filter === 'hold' ? holds.map((h) => h.stock) : a.watch;
  const shown = ids.map((id) => quote(id, t, game.world)).sort((x, y) => {
    if (filter === 'hold' && gifted.has(x.stock.id) !== gifted.has(y.stock.id)) {
      return gifted.has(x.stock.id) ? -1 : 1;
    }
    const xValue = sortValue(x);
    const yValue = sortValue(y);
    // 평가 손익이 없는 종목은 정렬 방향에 관계없이 아래에 둔다.
    if (xValue === undefined || yValue === undefined) return Number(xValue === undefined) - Number(yValue === undefined);
    return up ? yValue - xValue : xValue - yValue;
  });
  const pick = (next: MineFilter) => {
    onFilter(next);
    if (scroll.current && stick.current) scroll.current.scrollTop = Math.min(scroll.current.scrollTop, stick.current.offsetTop);
  };

  const orderAvailable = (
    <>
      <span className="sub">주문 가능</span>
      <strong>{won(availableCash(a))}원</strong>
    </>
  );

  return (
    <div className="scroll mine-list" ref={scroll}>
      <div className="head mine-overview">
        <span className="t9 sub">{chapterEdition ? '내 투자' : '총 자산'}</span>
        <strong className="t14 total">{won(chapterEdition ? p.stocks : p.total)}<small>원</small></strong>
        <div className="evaluation-metric" role={chapterEdition ? 'group' : undefined} aria-label={chapterEdition ? '평가 손익' : undefined}>
          {!chapterEdition && <span className="sub">평가 손익</span>}
          <strong className={tone(displayedPnl)}>{signedWon(displayedPnl)}</strong>
          <span className={tone(displayedPnl) || 'sub'}>({plainPct(rate)})</span>
        </div>
      </div>
      {chapterEdition ? (
        <div className="account-summary order-available">{orderAvailable}</div>
      ) : (
        <>
          <button className="account-summary" type="button" aria-expanded={showAccount} aria-controls={accountDetailsId} onClick={() => setShowAccount(!showAccount)}>
            {orderAvailable}
            <span className="account-summary-action sub">계좌 상세 <Icon name="chevron-down" size={18} /></span>
          </button>
          <div className="cash investment-breakdown" id={accountDetailsId} hidden={!showAccount}>
            <span className="kv">
              <span className="t9 sub">주식 평가 금액</span>
              <span className="t11">{won(p.stocks)}원</span>
            </span>
            <span className="kv">
              <span className="t9 sub">보유 현금</span>
              <span className={`t11${a.cash < 0 ? ' down' : ''}`}>{won(a.cash)}원</span>
            </span>
          </div>
        </>
      )}
      <CreditBox game={game} t={t} onRepay={onRepay} />
      <div className="stick" ref={stick}>
        <div className="mine-list-controls">
          <div className="ui-filter-group" role="group" aria-label="종목 범위">
            <CompactFilterButton selected={filter === 'hold'} onClick={() => pick('hold')}>보유 {holds.length}</CompactFilterButton>
            <CompactFilterButton selected={filter === 'watch'} onClick={() => pick('watch')}>관심 {a.watch.length}</CompactFilterButton>
          </div>
          {shown.length > 0 && (
            <div className="numhead">
              <button type="button" className="t9" aria-label={metric === 'pnl' ? '평가 손익 · 오늘 등락 보기' : '오늘 등락 · 평가 손익 보기'} onClick={flipMetric}>
                <span className="on">{metric === 'pnl' ? '평가 손익' : '오늘 등락'}</span>
                <span className="num-swap" aria-hidden="true">↔</span>
              </button>
            </div>
          )}
          {/* 종목이 한 줄뿐이면 정렬할 것이 없다 */}
          {shown.length > 1 && <SortButton up={up} byReturn={byReturn} onClick={onSort} />}
        </div>
      </div>
      <div className="list">
        {shown.length ? shown.map((q) => (
          <MineRow key={q.stock.id} q={q} position={positions.get(q.stock.id)} metric={metric} onOpen={() => onOpen(q.stock.id)} />
        )) : (
          <Empty icon={filter === 'hold' ? 'bag' : 'star'} title={filter === 'hold' ? '보유 종목 없음' : '관심 종목 없음'} go="발견으로" onGo={onDiscover} />
        )}
      </div>
    </div>
  );
}

/** 발견 탭: 모든 종목. 이름(일부나 첫소리)과 업종으로 좁히고, 오늘 등락률로 늘어놓는다(버튼 하나로 상승률순 ↔ 하락률순) */
export function DiscoverList({ game, t, sector, related, article, hidden, onSectorChange, onOpen }: {
  game: Game;
  t: GameTime;
  sector?: SectorId;
  related: readonly SectorId[];
  article?: NewsEntry;
  hidden: boolean;
  onSectorChange: (sector?: SectorId) => void;
  onOpen: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [up, setUp] = useState(() => !devFlags.includes('down'));
  const scroll = useRef<HTMLDivElement>(null);
  const sectorBar = useRef<HTMLDivElement>(null);
  const lastStock = useRef<HTMLButtonElement>(null);
  const filters = [
    ...related.map((id) => SECTORS.find((s) => s.id === id)).filter((s) => s !== undefined),
    ...SECTORS.filter((s) => !related.includes(s.id)),
  ];
  useLayoutEffect(() => {
    const bar = sectorBar.current;
    const active = bar?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (bar && active) bar.scrollLeft = Math.max(0, active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2);
  }, [sector, article]);
  useLayoutEffect(() => {
    if (hidden) return;
    lastStock.current?.focus({ preventScroll: true });
    lastStock.current = null;
  }, [hidden]);
  const heldQty = new Map(Object.entries(game.account.holdings).map(([id, h]) => [id, h.qty]));
  const toTop = () => {
    if (scroll.current) scroll.current.scrollTop = 0;
  };
  const impact = article?.item.impact;
  const hit = movers(t, game.world)
    .filter((q) => (!impact || detailedNewsAffectsStock(impact, q.stock)) &&
      (!sector || q.stock.sector === sector) && match(q.stock.name, query))
    .sort((x, y) => (up ? y.change - x.change : x.change - y.change));

  return (
    <div className="scroll discover-list" ref={scroll} hidden={hidden} data-keyboard-inputs="search" data-keyboard-scroll>
      <div className="stick flat">
        <div className="findbar">
          <label className="findbox px6">
            <Icon name="find" size={21} />
            <input
              type="search"
              placeholder="종목 이름 또는 초성"
              autoComplete="off"
              aria-label="종목 이름 또는 초성으로 찾기"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                toTop();
              }}
            />
          </label>
        </div>
        <div className="sectors" ref={sectorBar} role="group" aria-label="업종">
          {impact && <CompactFilterButton selected onClick={toTop}>관련 종목</CompactFilterButton>}
          {[{ id: undefined, name: '모든 업종' }, ...filters].map(({ id, name }) => (
            <CompactFilterButton
              key={name}
              selected={!impact && sector === id}
              onClick={() => {
                onSectorChange(id);
                toTop();
              }}
            >
              {name}
            </CompactFilterButton>
          ))}
        </div>
        <div className="discover-results">
          <span className="count t9 sub">{!impact && !sector && !query.trim() ? '모든 종목' : '찾은 종목'} {hit.length}개</span>
          <SortButton up={up} onClick={() => { setUp(!up); toTop(); }} />
        </div>
      </div>
      <div className="list">
        {hit.length ? (
          hit.map((q) => (
            <DiscoverRow key={q.stock.id} q={q} held={heldQty.get(q.stock.id)} onOpen={(row) => {
              lastStock.current = row;
              onOpen(q.stock.id);
            }} />
          ))
        ) : (
          <Empty icon="find" title="검색 결과 없음" text="이름을 다시 확인해 주세요" />
        )}
      </div>
    </div>
  );
}
