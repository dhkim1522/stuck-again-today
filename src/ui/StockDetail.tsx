// 종목 화면과 주문: 지금 값, 선 차트(1일·1주·1달·3달), 내 보유, 최근 소식 한 줄, 매도·매수.
// 매수·매도를 누르면 같은 시트 위로 주문 화면이 덮인다. 예약 주문 없이 지금 값에 바로 체결된다.
// 시안: docs/pixel/stock.src.html. 상한가에서는 매수, 하한가에서는 매도를 끈다(기획서 4장).

import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { CREDIT } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { buy, debtOf, maxBuy, sell, toggleWatch, TRADE_FAIL_TEXT, type PayMode } from '../engine/player.ts';
import { Icon, Logo } from './art.tsx';
import { newsTag, pct, plainPct, signedWon, tone, won } from './format.ts';
import { devFlags, fireGuide, save, world, type Game } from './game.ts';
import { closedText, latestNews, LIMIT_NAME, quote, RANGES, sectorName, series, type Range, type Series } from './market.ts';
import type { NewsEntry } from './news.ts';
import { track } from './metrics.ts';
import { play } from './sound.ts';
import { useBackStep } from './backstep.ts';
import { IconButton, PanelHeader } from './UiChrome.tsx';
import { traded } from './calls.ts';
import { firstDayOn } from './firstDay.ts';

const CW = 175;
const CH = 96;
const PT = 22;
const PB = 10;

function cssVar(el: Element, name: string): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/** 선 하나 차트. 시작 값보다 높으면 빨강, 낮으면 파랑. 시작 값은 점선 */
function Chart({ data, name }: { data: Series; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hx, setHx] = useState<number | null>(null);
  const { s, base } = data;
  let lo = Math.min(base, ...s);
  let hi = Math.max(base, ...s);
  if (hi === lo) [lo, hi] = [lo * 0.99, hi * 1.01];
  const yOf = (v: number) => Math.round(PT + (1 - (v - lo) / (hi - lo)) * (CH - PT - PB));
  const at = (x: number) => s[Math.round((x / (CW - 1)) * (s.length - 1))]!;

  useLayoutEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const col = cssVar(c, s[s.length - 1]! >= base ? '--up' : '--down');
    g.clearRect(0, 0, CW, CH);
    g.fillStyle = cssVar(c, '--line');
    const by = yOf(base);
    for (let x = 0; x < CW; x += 4) g.fillRect(x, by, 2, 1);
    g.fillStyle = col;
    let py: number | null = null;
    for (let x = 0; x < CW; x++) {
      const y = yOf(at(x));
      g.globalAlpha = 0.14;
      g.fillRect(x, y + 1, 1, CH - y - 1);
      g.globalAlpha = 1;
      const a = py == null ? y : Math.min(py, y);
      const b = py == null ? y : Math.max(py, y);
      g.fillRect(x, a, 1, b - a + 1);
      g.fillRect(x, a - 1, 1, 1);
      py = y;
    }
    if (hx != null) {
      g.fillStyle = cssVar(c, '--sub');
      for (let i = PT - 4; i < CH; i += 2) g.fillRect(hx, i, 1, 1);
      g.fillStyle = cssVar(c, '--ink');
      g.fillRect(hx - 1, yOf(at(hx)) - 1, 3, 3);
    }
  });

  const hover = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHx(Math.max(0, Math.min(CW - 1, Math.round(((e.clientX - r.left) / r.width) * CW))));
  };
  const v = hx != null ? at(hx) : 0;
  const p = (v / base - 1) * 100;
  return (
    <div className="chartbox px6">
      <canvas
        ref={ref}
        className="chart"
        width={CW}
        height={CH}
        role="img"
        aria-label={`${name} 주가 차트`}
        onPointerDown={hover}
        onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && hover(e)}
        onPointerLeave={() => setHx(null)}
        onPointerUp={(e) => e.pointerType !== 'mouse' && setHx(null)}
      />
      {hx != null && (
        <div className={`tip t9 px6 ${tone(p / 100)}`}>
          {won(v)}원 {pct(p / 100)}
        </div>
      )}
    </div>
  );
}

type Side = 'buy' | 'sell';
/** pnl: 매도면 판 손익 (체결 화면의 실현 손익). loan: 신용으로 빌린 돈, repaid: 판 돈으로 갚은 빌린 돈 */
type Done = { side: Side; qty: number; price: number; amount: number; pnl?: number; loan?: number; repaid?: number };

export function StockDetail({
  game,
  t,
  id,
  sourceNews,
  onBack,
  onChange,
  onNews,
  onOrderStock,
  guide,
}: {
  game: Game;
  t: GameTime;
  id: string;
  /** 기업 속보에서 열린 상세에서 체결되면 결산에 그 판단을 남긴다. */
  sourceNews?: NewsEntry;
  onBack: () => void;
  onChange: () => void;
  onNews: (e: NewsEntry) => void;
  onOrderStock: (id: string | null) => void;
  guide?: ReactNode;
}) {
  const a = game.account;
  const [range, setRange] = useState<Range>('d');
  const [order, setOrder] = useState<Side | null>(() => !sourceNews && devFlags.includes('buy') ? 'buy' : null);
  const [done, setDone] = useState<Done | null>(null);
  // 주문과 체결 확인이 끝나거나 이 종목 화면이 닫힐 때까지 속보에 주문 종목을 알려 준다.
  useLayoutEffect(() => {
    if (!order) return;
    onOrderStock(id);
    return () => onOrderStock(null);
  }, [id, onOrderStock, order]);
  // 뒤로 가기: 체결 화면·주문 화면 → 종목 화면 (backstep.ts)
  useBackStep(!!order, 3, () => {
    setDone(null);
    setOrder(null);
  });
  const q = quote(id, t);
  const data = series(id, range, t);
  const h = a.holdings[id];
  const heldValue = h ? h.qty * q.price : 0;
  const heldPnl = h ? (q.price - h.avg) * h.qty : 0;
  const heldRate = h ? q.price / h.avg - 1 : 0;
  const open = isMarketOpen(t.minute);
  const news = latestNews(id, t);
  const watched = a.watch.includes(id);

  // 큰 값과 등락은 정규장 종가 기준(15:30 뒤·장 열기 전에는 종가에 멈춤), 그 뒤 움직임은 아래 "애프터" 줄 (사용자 결정 2026-11-16)
  const d = q.shown - data.base;
  // 사고팔 수 있는지는 지금 값으로 (애프터에 상한가에서 풀렸으면 매수가 된다)
  const noBuy = q.lock === 'upper';
  const noSell = q.lock === 'lower';
  const closeLabel = t.minute < TIME.preOpen ? '어제 종가' : t.minute >= TIME.regularClose ? '종가' : '';

  return (
    <>
      <div className="stock-detail" inert={!!order}>
        <PanelHeader
          className="bar trade-header"
          title={
            <span className="nm">
              <Logo stock={q.stock} size={32} />
              <span className="t11b">{q.stock.name}</span>
              <span className="t9 sub">{sectorName(q.stock)}</span>
            </span>
          }
          leading={<IconButton icon="back" label="종목 목록으로" className="ic" onClick={onBack} />}
          actions={
            <button
              type="button"
              className="ic star ui-icon-button"
              aria-pressed={watched}
              aria-label="관심 종목"
              onClick={() => {
                toggleWatch(a, id);
                save(game);
                onChange();
              }}
            >
              <Icon name="star" size={20} on={watched} />
            </button>
          }
        />
        <div className="scroll stock-detail-scroll">
          {!order && guide}
          <div className="price">
            <div className="trade-main-price">
              <span className="t14 total">
                {won(q.shown)}
                <small>원</small>
              </span>
              <span className="t9 sub">{closeLabel || '현재가'}</span>
            </div>
            <span className={`t11 ${tone(d / data.base)}`}>
              {signedWon(d)} ({plainPct(d / data.base)}) <span className="t9 sub">{data.label} 등락</span>
              {q.limit && range === 'd' && <span className={`lim px6 t9 ${q.limit === 'upper' ? 'up' : 'down'}`}>{LIMIT_NAME[q.limit]}</span>}
            </span>
            {q.after && (
              <span className="t9 after">
                <span className="sub">애프터</span> {won(q.after.price)}원 <span className={tone(q.after.change)}>{pct(q.after.change)}</span>
              </span>
            )}
          </div>
          <Chart data={data} name={q.stock.name} />
          <div className="range" role="group" aria-label="기간">
            {RANGES.map((r) => (
              <button key={r.id} type="button" className="t9 px6" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>
                {r.name}
              </button>
            ))}
          </div>
          <section className="hold stock-hold" aria-label="내 보유">
            <h2 className="t11b">내 보유</h2>
            {h ? (
              <div className="holding-metrics">
                <div className="kv">
                  <span className="t9 sub">평가 손익</span>
                  <span className={`t11 ${tone(heldRate)}`}>{signedWon(heldPnl)} ({plainPct(heldRate)})</span>
                </div>
                <div className="kv">
                  <span className="t9 sub">평가 금액</span>
                  <span className="t11">{won(heldValue)}원</span>
                </div>
                <div className="kv">
                  <span className="t9 sub">보유 수량</span>
                  <span className="t11">{won(h.qty)}주</span>
                </div>
                <div className="kv">
                  <span className="t9 sub">평균 단가</span>
                  <span className="t11">{won(h.avg)}원</span>
                </div>
              </div>
            ) : (
              <span className="t9 sub">보유 주식이 없어요.</span>
            )}
          </section>
          {news && (
            <section className="stock-news">
              <h2 className="t11b">최근 소식</h2>
              <button type="button" className="newsrow" onClick={() => onNews({ item: news.item, day: news.day })}>
                <span className="stock-news-story">
                  <span className="stock-news-meta">
                    <span className={`tag px6 t9${newsTag(news.item.tag)}`}>{news.item.tag}</span>
                    <span className="t9 sub">{news.when}</span>
                  </span>
                  <span className="t9 tt">{news.item.title}</span>
                </span>
                <Icon name="r" size={20} />
              </button>
            </section>
          )}
        </div>
        {open && (noBuy || noSell) && (
          <div className="note t9" role="status">
            {noBuy ? '상한가라 지금은 매수할 수 없어요.' : '하한가라 지금은 매도할 수 없어요.'}
          </div>
        )}
        <div className="acts">
          {open ? (
            <>
              <button type="button" className="act sell ui-action t11b" disabled={!h || noSell} onClick={() => setOrder('sell')}>
                매도
              </button>
              <button type="button" className="act buy ui-action t11b" disabled={noBuy} onClick={() => setOrder('buy')}>
                매수
              </button>
            </>
          ) : (
            <button type="button" className="act ui-action t9" disabled>
              {closedText(t)}
            </button>
          )}
        </div>
      </div>

      {order && !done && (
        <Order
          game={game}
          t={t}
          id={id}
          side={order}
          guide={guide}
          onBack={() => setOrder(null)}
          onDone={(r) => {
            traded(game, id, r.side, r.price, t, sourceNews);
            setDone(r);
            onChange();
          }}
        />
      )}
      {done && (
        <DoneView
          done={done}
          onOk={() => {
            setDone(null);
            setOrder(null);
          }}
        />
      )}
    </>
  );
}

function Order({ game, t, id, side, onBack, onDone, guide }: { game: Game; t: GameTime; id: string; side: Side; onBack: () => void; onDone: (d: Done) => void; guide?: ReactNode }) {
  const a = game.account;
  const [typed, setTyped] = useState(0);
  // "최대"를 눌렀으면 체결 때까지 최대를 따라간다 (값이 움직여도 1주 넘쳐 꺼지지 않게). 숫자를 누르면 그 수로
  const [atMax, setAtMax] = useState(false);
  const [fail, setFail] = useState('');
  // 매수에 쓰는 돈: 현금 / 신용(현금을 먼저 쓰고 모자란 만큼 빌린다). 처음 신용을 고르면 안내 한 줄
  const [mode, setMode] = useState<PayMode>(() => (devFlags.includes('credit') ? 'credit' : 'cash'));
  const q = quote(id, t);
  const isBuy = side === 'buy';
  // 첫날 따라 하기 동안은 신용 고르기를 숨긴다 (처음 사는 날부터 빚을 지지 않게. 신용 안내는 따라 하기가 끝난 뒤 처음 고를 때)
  const canCredit = isBuy && !firstDayOn(game);
  const credit = canCredit && mode === 'credit';
  const pay: PayMode = credit ? 'credit' : 'cash';
  const blocked = !isMarketOpen(t.minute)
    ? closedText(t)
    : isBuy && q.lock === 'upper'
      ? TRADE_FAIL_TEXT.upperLimit
      : !isBuy && q.lock === 'lower'
        ? TRADE_FAIL_TEXT.lowerLimit
        : '';
  const mx = blocked ? 0 : isBuy ? maxBuy(a, world, t, id, pay) : (a.holdings[id]?.qty ?? 0);
  const qty = atMax ? mx : typed;
  const over = qty > mx;
  const name = isBuy ? '매수' : '매도';
  const press = (k: string) => {
    setFail('');
    setAtMax(false);
    const v = qty;
    setTyped(k === '지움' ? Math.floor(v / 10) : k === '모두 지움' ? 0 : Math.min(99999, v * 10 + Number(k)));
  };
  const pickMode = (m: PayMode) => {
    setFail('');
    setMode(m);
    if (m === 'credit') fireGuide(game, 'first-credit');
  };
  const go = () => {
    const n = atMax ? (isBuy ? maxBuy(a, world, t, id, pay) : (a.holdings[id]?.qty ?? 0)) : qty;
    const r = isBuy ? buy(a, world, t, id, n, pay) : sell(a, world, t, id, n);
    if (!r.ok) {
      setFail(TRADE_FAIL_TEXT[r.reason]);
      return;
    }
    save(game);
    play(isBuy ? 'buy' : 'sell');
    track('trade', credit ? { side, credit: true } : { side });
    onDone({ side, qty: r.qty, price: r.price, amount: r.amount, pnl: r.pnl, loan: r.loan, repaid: r.repaid });
  };
  // 마이너스 통장: 매수만 막는다 (매도는 된다). 신용으로도 못 산다
  const minus = isBuy && a.cash < 0;
  // 1주도 못 사면 왜 그런지 한 줄. 현금이 없어도 신용으로 살 수 있으면 신용으로 바꾸는 단추 (사건 창의 살래요로 왔을 때 막히지 않게)
  const zero = isBuy && mx === 0 && !minus && !blocked;
  const toCredit = zero && canCredit && !credit && maxBuy(a, world, t, id, 'credit') > 0;
  const noCash = a.cash > 0 ? '현금이 모자라요' : '현금이 없어요';
  const zeroText = !zero ? '' : credit ? '신용 한도를 다 썼어요. 1주도 살 수 없어요.' : toCredit ? `${noCash} · 신용으로 살 수 있어요` : canCredit ? `${noCash} · 신용 한도도 다 썼어요` : `${noCash}. 1주도 살 수 없어요.`;
  const warn =
    blocked ||
    fail ||
    (minus ? '현금이 마이너스예요. 매도는 할 수 있어요.' : '') ||
    zeroText ||
    (over ? (isBuy ? `${credit ? '신용 한도가' : '현금이'} 모자라요.` : '보유 수량보다 많아요.') : '') ||
    (!isBuy && mx === 0 ? '매도할 주식이 없어요.' : '');
  const cost = qty * q.price;
  // 신용으로 빌리는 돈 (현금을 먼저 쓴다), 매도로 먼저 갚는 빌린 돈
  const loan = credit ? Math.max(0, cost - Math.max(0, a.cash)) : 0;
  const debt = debtOf(a);
  const repay = !isBuy ? Math.min(debt, cost) : 0;
  const after = a.cash + (isBuy ? loan - cost : cost - repay);
  return (
    <div className="over trade-order">
      <PanelHeader
        className="bar trade-header"
        title={<span className="t11b">{q.stock.name} {name}</span>}
        leading={<IconButton icon="back" label="종목 화면으로" className="ic" onClick={onBack} />}
        actions={<span className="t9 sub trade-price">1주 {won(q.price)}원</span>}
      />
      <div className="scroll trade-order-scroll">
        <div className="order-options">
          {canCredit && (
            <div className="pay" role="group" aria-label="매수에 쓰는 돈">
              {(
                [
                  ['cash', '현금'],
                  ['credit', '신용'],
                ] as [PayMode, string][]
              ).map(([m, label]) => (
                <button key={m} type="button" className="t9" aria-pressed={pay === m} onClick={() => pickMode(m)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {toCredit ? (
            <div className="pct">
              <button type="button" className="t9 to-credit" onClick={() => pickMode('credit')}>
                신용으로 바꾸기
              </button>
            </div>
          ) : (
            <div className="pct" role="group" aria-label="빠른 수량">
              {[
                [0.1, '10%'],
                [0.25, '25%'],
                [0.5, '50%'],
                [1, '최대'],
              ].map(([p, label]) => (
                <button
                  key={label}
                  type="button"
                  className="t9"
                  aria-pressed={p === 1 ? atMax : undefined}
                  onClick={() => {
                    setFail('');
                    setAtMax(p === 1);
                    setTyped(Math.max(0, Math.floor(mx * (p as number))));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="qty trade-qty">
          <div>
            <span className="t9 sub">수량</span>
            <strong className={`t14 big${over ? ' warned' : ''}`}>{won(qty)}<small>주</small></strong>
          </div>
          <div>
            <span className="t9 sub">예상 금액</span>
            <strong className="t11b">{qty ? `${won(cost)}원` : '—'}</strong>
          </div>
        </div>
        <div className="sum trade-order-summary">
          <div className="trade-order-values">
            <div className="kv">
              <span className="t9 sub">{name} 가능</span>
              <span className="t9">{won(mx)}주</span>
            </div>
            <div className="kv">
              <span className="t9 sub">{credit ? '신용으로 빌리는 돈' : '주문 후 잔액'}</span>
              <span className="t9">{over || blocked ? '—' : `${won(credit ? loan : after)}원`}</span>
            </div>
            {!isBuy && debt > 0 && (
              <div className="kv">
                <span className="t9 sub">먼저 갚는 신용</span>
                <span className="t9">{over || blocked ? '—' : `${won(repay)}원`}</span>
              </div>
            )}
          </div>
          {warn && (
            <div className="t9 qwarn" role="status">
              {warn}
            </div>
          )}
        </div>
        {credit && (
          <div className="trade-risk">
            {guide || (
              <div className="trade-risk-note">
                <Icon name="warning" size={22} />
                <span className="t9">연 {Math.round(CREDIT.rate * 1000) / 10}% 이자 · 담보가 모자라면 반대매매로 주식이 팔려요.</span>
              </div>
            )}
          </div>
        )}
        <div className="pad" role="group" aria-label="수량 숫자판">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '모두 지움', '0', '지움'].map((k) => (
            <button key={k} type="button" className={k.length > 1 ? 't9 sub' : 't11'} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="acts">
        <button type="button" className={`act ui-action t11b ${side}`} disabled={!qty || over || !!blocked} onClick={go}>
          {qty ? `${won(qty)}주 ${name}` : name}
        </button>
      </div>
    </div>
  );
}

function DoneView({ done, onOk }: { done: Done; onOk: () => void }) {
  return (
    <div className="over done trade-done">
      <Icon className="trade-done-mark" name="check" size={56} />
      <span className="t14">
        {won(done.qty)}주를 {done.side === 'buy' ? '매수했어요' : '매도했어요'}
      </span>
      <span className="t9 sub">
        1주 {won(done.price)}원 · 총 {won(done.amount)}원
      </span>
      {/* 신용: 빌린 돈, 판 돈으로 먼저 갚은 빌린 돈 */}
      {done.loan ? <span className="t9">신용으로 빌린 돈 {won(done.loan)}원</span> : null}
      {done.repaid ? <span className="t9">신용 {won(done.repaid)}원을 먼저 갚았어요</span> : null}
      {/* 매도는 판 손익(실현 손익)을 함께 */}
      {done.side === 'sell' && done.pnl != null && (
        <span className={`t11 ${tone(done.pnl / Math.max(1, done.amount - done.pnl))}`}>
          실현 손익 {signedWon(done.pnl)} ({plainPct(done.pnl / Math.max(1, done.amount - done.pnl))})
        </span>
      )}
      <div className="acts">
        <button type="button" className="act ok ui-action t11b" onClick={onOk}>
          확인
        </button>
      </div>
    </div>
  );
}
