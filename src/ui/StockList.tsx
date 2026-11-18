// 내 주식 탭(총 자산, 주식·주문 가능, 보유·관심)과 발견 탭(찾기, 업종 줄, 모든 종목)의 목록.
// 시안: docs/pixel/list.src.html. 총 자산과 주문 가능은 목록과 함께 밀려 올라가고, 고르기 줄은 위에 붙어 남는다.

import { useRef, useState, type ReactNode } from 'react';
import { SECTORS } from '../data/sectors.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, Logo, type IconName } from './art.tsx';
import { CreditBox } from './CreditView.tsx';
import { pct, plainPct, signedWon, tone, won } from './format.ts';
import { devFlags, world, type Game } from './game.ts';
import { LIMIT_NAME, movers, quote, sectorName, todayPnl, type Quote } from './market.ts';

type Filter = 'hold' | 'watch';

// 찾기: 이름의 일부나 첫소리(ㅂㅇ)로 찾는다
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = (s: string) => s.replace(/[가-힣]/g, (ch) => CHO[Math.floor((ch.charCodeAt(0) - 0xac00) / 588)]!);
function match(name: string, q: string): boolean {
  const k = q.replace(/\s/g, '').toLowerCase();
  const n = name.toLowerCase();
  return !k || n.includes(k) || (/^[ㄱ-ㅎ]+$/.test(k) && cho(n).includes(k));
}

/**
 * 보유 목록의 숫자 (사용자 결정 2026-11-16): 기본은 내 평가 손익(평가 금액과 손익·수익률), 누르면 오늘 등락(지금 값과 등락률).
 * 고른 것은 이 브라우저에 기억한다(정렬 버튼처럼). 화면 확인용 -today는 오늘 등락으로 시작
 */
export type HoldNum = 'pnl' | 'today';
const NUM_KEY = 'stuck-again-today:hold-num';
function loadHoldNum(): HoldNum {
  if (devFlags.includes('today')) return 'today';
  try {
    return localStorage.getItem(NUM_KEY) === 'today' ? 'today' : 'pnl';
  } catch {
    return 'pnl';
  }
}
function saveHoldNum(v: HoldNum): void {
  try {
    localStorage.setItem(NUM_KEY, v);
  } catch {
    // 기억하지 못해도 이번에는 바뀐다
  }
}

/** 보유 한 줄의 수익률 (평가 손익 ÷ 산 돈) */
const holdRate = (q: Quote, avg: number) => (avg > 0 ? q.price / avg - 1 : 0);

function Row({ q, qty, avg, held, num, onNum, onOpen }: { q: Quote; qty?: number; avg?: number; held?: number; num?: HoldNum; onNum?: () => void; onOpen: () => void }) {
  const lim = q.limit ? (
    <>
      {' · '}
      <span className={tone(q.change)}>{LIMIT_NAME[q.limit]}</span>
    </>
  ) : null;
  if (qty) {
    // 보유: 몇 주인지. 오른쪽 숫자는 내 평가 손익 ↔ 오늘 등락 (숫자를 누르면 바뀐다)
    const pnl = (q.price - (avg ?? q.price)) * qty;
    const rate = holdRate(q, avg ?? q.price);
    return (
      <div className="row hold-row">
        <button type="button" className="main" onClick={onOpen}>
          <Logo stock={q.stock} />
          <span className="nm">
            <span className="t11">{q.stock.name}</span>
            <span className="t9 sub">
              {won(qty)}주{lim}
            </span>
          </span>
        </button>
        <button type="button" className="pr" aria-label={num === 'today' ? '오늘 등락 · 눌러서 평가 손익 보기' : '평가 손익 · 눌러서 오늘 등락 보기'} onClick={onNum}>
          {num === 'today' ? (
            <>
              <span className="t11">{won(q.shown)}원</span>
              <span className={`t9 ${tone(q.change)}`}>{pct(q.change)}</span>
            </>
          ) : (
            <>
              <span className="t11">{won(q.price * qty)}원</span>
              <span className={`t9 ${tone(rate)}`}>
                {signedWon(pnl)} ({plainPct(rate)})
              </span>
            </>
          )}
        </button>
      </div>
    );
  }
  return (
    <button type="button" className="row" onClick={onOpen}>
      <Logo stock={q.stock} />
      <span className="nm">
        <span className="t11">{q.stock.name}</span>
        <span className="t9 sub">
          {sectorName(q.stock)}
          {held ? ` · ${held}주` : ''}
          {lim}
        </span>
      </span>
      <span className="pr">
        <span className="t11">{won(q.shown)}원</span>
        <span className={`t9 ${tone(q.change)}`}>{pct(q.change)}</span>
      </span>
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
        <button type="button" className="go ui-action t11b" onClick={onGo}>
          {go}
        </button>
      )}
    </div>
  );
}

/** 정렬 버튼 하나: 누를 때마다 상승률순 ↔ 하락률순 (발견 탭, 보유·관심 같은 모양) */
function SortButton({ up, onClick }: { up: boolean; onClick: () => void }) {
  return (
    <button type="button" className="sort t9 px6" aria-label="정렬 바꾸기" onClick={onClick}>
      {up ? '상승률순' : '하락률순'}
      <span className={`ar ${up ? 'up' : 'down'}`} aria-hidden="true">
        {up ? '▲' : '▼'}
      </span>
    </button>
  );
}

/** 내 주식 탭: 내 것만 (내 투자, 주문 가능, 보유·관심). 모든 종목은 발견 탭 */
export function MineList({
  game,
  t,
  onOpen,
  onDiscover,
  onRepay = () => {},
}: {
  game: Game;
  t: GameTime;
  onOpen: (id: string) => void;
  onDiscover: () => void;
  /** 신용 갚기 화면 열기 */
  onRepay?: () => void;
}) {
  const a = game.account;
  const [filter, setFilter] = useState<Filter>('hold');
  // 정렬은 보유·관심마다 따로 기억한다 (사용자 요청, 2026-11-14)
  const [up, setUp] = useState<Record<Filter, boolean>>({ hold: true, watch: true });
  const scroll = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);

  const [num, setNum] = useState<HoldNum>(loadHoldNum);
  const flipNum = () => {
    const v = num === 'pnl' ? 'today' : 'pnl';
    setNum(v);
    saveHoldNum(v);
  };

  const p = portfolio(a, world, t);
  const { pnl, rate } = todayPnl(a, t);
  const holds = p.holdings;
  const heldQty = new Map(holds.map((h) => [h.stock, h.qty]));
  const avgOf = new Map(Object.entries(a.holdings).map(([id, h]) => [id, h.avg]));
  // 정렬: 보유를 평가 손익으로 보고 있으면 수익률, 아니면 오늘 등락률
  const key = (q: Quote) => (filter === 'hold' && num === 'pnl' ? holdRate(q, avgOf.get(q.stock.id) ?? q.price) : q.change);
  const byChange = (ids: string[]) => {
    const qs = ids.map((id) => quote(id, t));
    return qs.sort((x, y) => (up[filter] ? key(y) - key(x) : key(x) - key(y)));
  };
  // 오늘 받은 주식(친구가 시작했을 때 1주, V3-3)은 보유 목록 맨 위에
  const gifted = new Set(a.ledger.filter((e) => e.kind === 'gift' && e.day === t.day).map((e) => e.stock!));
  const shown = byChange(filter === 'hold' ? holds.map((h) => h.stock) : a.watch).sort((x, y) => (filter === 'hold' ? Number(gifted.has(y.stock.id)) - Number(gifted.has(x.stock.id)) : 0));
  const pick = (f: Filter) => {
    setFilter(f);
    if (scroll.current && stick.current) scroll.current.scrollTop = Math.min(scroll.current.scrollTop, stick.current.offsetTop);
  };

  let body: ReactNode;
  if (filter === 'hold') {
    body = holds.length ? (
      <>
        {/* 오른쪽 숫자가 무엇인지: 누르면 평가 손익 ↔ 오늘 등락 (줄의 숫자를 눌러도 같다) */}
        <div className="numhead">
          <button type="button" className="t9" aria-label={num === 'pnl' ? '평가 손익을 보는 중 · 눌러서 오늘 등락 보기' : '오늘 등락을 보는 중 · 눌러서 평가 손익 보기'} onClick={flipNum}>
            <span className={num === 'pnl' ? 'on' : ''}>평가 손익</span>
            <span className="sep">/</span>
            <span className={num === 'today' ? 'on' : ''}>오늘 등락</span>
          </button>
        </div>
        {shown.map((q) => (
          <Row key={q.stock.id} q={q} qty={heldQty.get(q.stock.id)} avg={avgOf.get(q.stock.id)} num={num} onNum={flipNum} onOpen={() => onOpen(q.stock.id)} />
        ))}
      </>
    ) : (
      <Empty icon="bag" title="보유 종목 없음" go="발견으로" onGo={onDiscover} />
    );
  } else {
    body = a.watch.length ? (
      shown.map((q) => <Row key={q.stock.id} q={q} held={heldQty.get(q.stock.id)} onOpen={() => onOpen(q.stock.id)} />)
    ) : (
      <Empty icon="star" title="관심 종목 없음" go="발견으로" onGo={onDiscover} />
    );
  }

  return (
    <div className="scroll mine-list" ref={scroll}>
      <div className="head mine-overview">
        <div className="investment-metric">
          <span className="t9 sub">총 자산</span>
          <strong className="t14 total">{won(p.total)}<small>원</small></strong>
        </div>
        <div className="investment-metric today-metric">
          <span className="t9 sub">오늘 손익</span>
          <strong className={`t11 ${tone(pnl)}`}>{pct(rate)}</strong>
          <span className={`t9 ${tone(pnl) || 'sub'}`}>{signedWon(pnl)}</span>
        </div>
      </div>
      {/* 총 자산 = 주식 평가 금액 + 주문 가능 현금 (증권 계좌에 든 돈, 사용자 결정 2026-11-16) */}
      <div className="cash investment-breakdown">
        <span className="kv">
          <span className="t9 sub">주식 평가 금액</span>
          <span className="t11">{won(p.stocks)}원</span>
        </span>
        <span className="kv">
          <span className="t9 sub">주문 가능</span>
          <span className={`t11${a.cash < 0 ? ' down' : ''}`}>{won(a.cash)}원</span>
        </span>
      </div>
      {/* 신용(빚투): 빌린 돈이 있을 때만. 총 자산 = 주식 평가 금액 + 주문 가능 − 신용 빌린 돈 */}
      <CreditBox game={game} t={t} onRepay={onRepay} />
      <div className="stick" ref={stick}>
        <div className="chips" role="group" aria-label="종목 범위">
          {(
            [
              ['hold', `보유 ${holds.length}`],
              ['watch', `관심 ${a.watch.length}`],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button key={f} type="button" className="chip t9 px6" aria-pressed={filter === f} onClick={() => pick(f)}>
              {label}
            </button>
          ))}
          {/* 종목이 한 줄뿐이면 정렬할 것이 없다 */}
          {shown.length > 1 && (
            <span className="chips-end">
              <SortButton up={up[filter]} onClick={() => setUp({ ...up, [filter]: !up[filter] })} />
            </span>
          )}
        </div>
      </div>
      <div className="list">{body}</div>
    </div>
  );
}

/** 발견 탭: 모든 종목. 이름(일부나 첫소리)과 업종으로 좁히고, 오늘 등락률로 늘어놓는다(버튼 하나로 상승률순 ↔ 하락률순) */
export function DiscoverList({ game, t, onOpen }: { game: Game; t: GameTime; onOpen: (id: string) => void }) {
  const [sector, setSector] = useState(-1);
  const [query, setQuery] = useState('');
  const [up, setUp] = useState(() => !devFlags.includes('down'));
  const scroll = useRef<HTMLDivElement>(null);
  const heldQty = new Map(Object.entries(game.account.holdings).map(([id, h]) => [id, h.qty]));
  const toTop = () => {
    if (scroll.current) scroll.current.scrollTop = 0;
  };
  const hit = movers(t)
    .filter((q) => (sector < 0 || q.stock.sector === SECTORS[sector]!.id) && match(q.stock.name, query))
    .sort((x, y) => (up ? y.change - x.change : x.change - y.change));

  return (
    <div className="scroll discover-list" ref={scroll}>
      <div className="stick flat">
        <div className="findbar">
          <label className="findbox px6">
            <Icon name="find" />
            <input type="search" placeholder="종목 이름" autoComplete="off" aria-label="종목 이름으로 찾기" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <SortButton
            up={up}
            onClick={() => {
              setUp(!up);
              toTop();
            }}
          />
        </div>
        <div className="sectors" role="group" aria-label="업종">
          {['모든 업종', ...SECTORS.map((s) => s.name)].map((n, i) => (
            <button
              key={n}
              type="button"
              className="t9 px6"
              aria-pressed={sector === i - 1}
              onClick={(e) => {
                setSector(i - 1);
                const b = e.currentTarget;
                b.parentElement!.scrollLeft = Math.max(0, b.offsetLeft - (390 - b.offsetWidth) / 2);
                toTop();
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="count t9 sub">
          {sector < 0 && !query ? '모든 종목' : '찾은 종목'} {hit.length}개
        </div>
      </div>
      <div className="list">
        {hit.length ? (
          hit.map((q) => <Row key={q.stock.id} q={q} held={heldQty.get(q.stock.id)} onOpen={() => onOpen(q.stock.id)} />)
        ) : (
          <Empty icon="find" title="검색 결과 없음" text="이름을 다시 확인해 주세요" />
        )}
      </div>
    </div>
  );
}
