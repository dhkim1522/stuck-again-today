// 내 주식 탭(내 투자, 주문 가능, 보유·관심)과 발견 탭(찾기, 업종 줄, 모든 종목)의 목록.
// 시안: docs/pixel/list.src.html. 내 투자와 주문 가능은 목록과 함께 밀려 올라가고, 고르기 줄은 위에 붙어 남는다.

import { useRef, useState, type ReactNode } from 'react';
import { SECTORS } from '../data/sectors.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, Logo, type IconName } from './art.tsx';
import { pct, tone, won } from './format.ts';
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

function Row({ q, qty, held, onOpen }: { q: Quote; qty?: number; held?: number; onOpen: () => void }) {
  const lim = q.limit ? (
    <>
      {' · '}
      <span className={tone(q.change)}>{LIMIT_NAME[q.limit]}</span>
    </>
  ) : null;
  if (qty) {
    // 보유: 몇 주인지, 평가 금액과 오늘 번 돈
    const d = (q.price - q.base) * qty;
    return (
      <button type="button" className="row" onClick={onOpen}>
        <Logo stock={q.stock} />
        <span className="nm">
          <span className="t11">{q.stock.name}</span>
          <span className="t9 sub">
            {qty}주{lim}
          </span>
        </span>
        <span className="pr">
          <span className="t11">{won(q.price * qty)}원</span>
          <span className={`t9 ${tone(d)}`}>
            {d > 0 ? '+' : d < 0 ? '-' : ''}
            {won(Math.abs(d))} ({Math.abs(Math.round(q.change * 1000) / 10).toFixed(1)}%)
          </span>
        </span>
      </button>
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
        <span className="t11">{won(q.price)}원</span>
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
        <button type="button" className="go px6 t11b" onClick={onGo}>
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
export function MineList({ game, t, onOpen, onDiscover }: { game: Game; t: GameTime; onOpen: (id: string) => void; onDiscover: () => void }) {
  const a = game.account;
  const [filter, setFilter] = useState<Filter>('hold');
  // 정렬은 보유·관심마다 따로 기억한다 (사용자 요청, 2026-11-14)
  const [up, setUp] = useState<Record<Filter, boolean>>({ hold: true, watch: true });
  const scroll = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);

  const p = portfolio(a, world, t);
  const { pnl, rate } = todayPnl(a, t);
  const byChange = (ids: string[]) => {
    const qs = ids.map((id) => quote(id, t));
    return qs.sort((x, y) => (up[filter] ? y.change - x.change : x.change - y.change));
  };
  const holds = p.holdings;
  const heldQty = new Map(holds.map((h) => [h.stock, h.qty]));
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
      shown.map((q) => <Row key={q.stock.id} q={q} qty={heldQty.get(q.stock.id)} onOpen={() => onOpen(q.stock.id)} />)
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
    <div className="scroll" ref={scroll}>
      <div className="head">
        <span className="t9 sub">내 투자</span>
        <span className="t14 total">
          {won(p.total)}
          <small>원</small>
        </span>
        <span className={`t11 ${tone(pnl) || 'sub'}`}>
          {pnl > 0 ? '+' : pnl < 0 ? '-' : ''}
          {won(Math.abs(pnl))}원 ({Math.abs(Math.round(rate * 1000) / 10).toFixed(1)}%) <span className="t9 sub">오늘</span>
        </span>
      </div>
      <div className="cash px6">
        <span className="t9 sub">주문 가능</span>
        <span className={`t11${a.cash < 0 ? ' up' : ''}`}>{won(a.cash)}원</span>
      </div>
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
    <div className="scroll" ref={scroll}>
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
