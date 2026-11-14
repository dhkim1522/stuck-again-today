// 증권 탭 첫 화면: 내 투자, 주문 가능, 보유·관심·전체와 찾기, 업종 줄, 종목 목록.
// 시안: docs/pixel/list.src.html. 내 투자와 주문 가능은 목록과 함께 밀려 올라가고, 고르기 줄은 위에 붙어 남는다.

import { useRef, useState, type ReactNode } from 'react';
import { SECTORS } from '../data/sectors.ts';
import type { GameTime } from '../engine/clock.ts';
import { portfolio } from '../engine/player.ts';
import { Icon, Logo, type IconName } from './art.tsx';
import { pct, tone, won } from './format.ts';
import { world, type Game } from './game.ts';
import { LIMIT_NAME, movers, quote, sectorName, todayPnl, type Quote } from './market.ts';

type Filter = 'hold' | 'watch' | 'all';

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

function Empty({ icon, title, text, go, onGo }: { icon: IconName; title: string; text: string; go?: string; onGo?: () => void }) {
  return (
    <div className="empty">
      <Icon name={icon} size={48} className="dimmed" />
      <span className="t11">{title}</span>
      <span className="t9 sub">{text}</span>
      {go && (
        <button type="button" className="go px6 t11b" onClick={onGo}>
          {go}
        </button>
      )}
    </div>
  );
}

export function StockList({ game, t, onOpen }: { game: Game; t: GameTime; onOpen: (id: string) => void }) {
  const a = game.account;
  const [filter, setFilter] = useState<Filter>('hold');
  const [sector, setSector] = useState(-1);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState('');
  const scroll = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);

  const p = portfolio(a, world, t);
  const { pnl, rate } = todayPnl(a, t);
  const all = movers(t);
  const holds = p.holdings.sort((x, y) => y.value - x.value);
  const heldQty = new Map(holds.map((h) => [h.stock, h.qty]));

  // 고르기를 바꾸면 목록 머리로 (내 투자는 밀려 올라간 채로 둔다)
  const toTop = () => {
    if (scroll.current && stick.current) scroll.current.scrollTop = Math.min(scroll.current.scrollTop, stick.current.offsetTop);
  };
  const pick = (f: Filter) => {
    setFilter(f);
    toTop();
  };

  let body: ReactNode;
  if (finding) {
    const hit = all.filter((q) => match(q.stock.name, query));
    body = hit.length ? hit.map((q) => <Row key={q.stock.id} q={q} held={heldQty.get(q.stock.id)} onOpen={() => onOpen(q.stock.id)} />) : <Empty icon="find" title="찾는 종목이 없어요" text="이름을 다시 확인해 주세요" />;
  } else if (filter === 'hold') {
    const others = all.filter((q) => !heldQty.has(q.stock.id)).slice(0, holds.length ? 3 : 5);
    body = (
      <>
        {holds.length ? (
          holds.map((h) => <Row key={h.stock} q={quote(h.stock, t)} qty={h.qty} onOpen={() => onOpen(h.stock)} />)
        ) : (
          <Empty icon="bag" title="아직 가진 종목이 없어요" text="전체에서 골라 첫 주식을 매수해 보세요" go="전체 종목 보기" onGo={() => pick('all')} />
        )}
        <div className="sect t9 sub">오늘 많이 움직였어요</div>
        {others.map((q) => (
          <Row key={q.stock.id} q={q} onOpen={() => onOpen(q.stock.id)} />
        ))}
      </>
    );
  } else if (filter === 'watch') {
    body = a.watch.length ? (
      a.watch.map((id) => <Row key={id} q={quote(id, t)} held={heldQty.get(id)} onOpen={() => onOpen(id)} />)
    ) : (
      <Empty icon="star" title="관심 종목이 없어요" text="종목 화면의 별을 누르면 여기 모여요" go="전체 종목 보기" onGo={() => pick('all')} />
    );
  } else {
    body = all
      .filter((q) => sector < 0 || q.stock.sector === SECTORS[sector]!.id)
      .map((q) => <Row key={q.stock.id} q={q} held={heldQty.get(q.stock.id)} onOpen={() => onOpen(q.stock.id)} />);
  }

  return (
    <div className="scroll" ref={scroll}>
      <div className="head open-head">
        <span className="t9 sub">
          <span className="app-name">투스증권</span> · 내 투자
        </span>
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
        {finding ? (
          <div className="findbar">
            <label className="findbox px6">
              <Icon name="find" />
              <input
                type="search"
                placeholder="종목 이름"
                autoComplete="off"
                aria-label="종목 이름으로 찾기"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="cancel t9"
              onClick={() => {
                setFinding(false);
                setQuery('');
              }}
            >
              닫기
            </button>
          </div>
        ) : (
          <div className="chips" role="group" aria-label="종목 범위">
            {(
              [
                ['hold', `보유 ${holds.length}`],
                ['watch', `관심 ${a.watch.length}`],
                ['all', `전체 ${all.length}`],
              ] as [Filter, string][]
            ).map(([f, label]) => (
              <button key={f} type="button" className="chip t9 px6" aria-pressed={filter === f} onClick={() => pick(f)}>
                {label}
              </button>
            ))}
            <button
              type="button"
              className="find"
              aria-label="종목 찾기"
              onClick={() => {
                setFinding(true);
                if (scroll.current && stick.current) scroll.current.scrollTop = stick.current.offsetTop;
              }}
            >
              <Icon name="find" />
            </button>
          </div>
        )}
        {!finding && filter === 'all' && (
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
        )}
      </div>
      <div className="list">{body}</div>
    </div>
  );
}
