// 종목 화면과 주문: 지금 값, 차트, 보유 현황, 최근 소식 한 줄, 매도·매수.
// 매수·매도를 누르면 같은 시트 위로 주문 화면이 덮인다. 예약 주문 없이 지금 값에 바로 체결된다.
// 시안: docs/pixel/stock.src.html. 매매 제한은 각 판의 거래 규칙을 따른다.

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { DELISTING_CLOSED, delistingDeadline } from '../data/delistingCopy.ts';
import { CREDIT } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import { chapterEdition } from '../edition.ts';
import { delistingDeadlineFor } from '../engine/delisting.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { availableCash, chapterTradeRules, debtOf, LEGACY_TRADE_RULES, maxBuy, portfolio, toggleWatch,
  TRADE_FAIL_TEXT, type PayMode, type TradeResult, type TradeRules } from '../engine/player.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { Icon, Logo } from './art.tsx';
import { ArticleRow } from './ArticleRow.tsx';
import { BackButton } from './BackButton.tsx';
import { AnnouncementArticle, AnnouncementPending } from './CompanyAnnouncement.tsx';
import { pct, plainPct, signedWon, tone, won } from './format.ts';
import { devFlags, save, type Game } from './game.ts';
import { closedText, latestNews, LIMIT_NAME, quote, RANGES, sectorName, series, type Range, type Series } from './market.ts';
import type { NewsEntry } from './news.ts';
import { track } from './metrics.ts';
import { play } from './sound.ts';
import { minutesToAnnouncement, regularPublication, scheduledAnnouncements } from './scheduledCompanyNews.ts';
import { useBackStep } from './backstep.ts';
import { markBigMoveSeen, tradeReaction, type TradeReaction } from './bigReactions.ts';
import { ActionButton, CompactFilterButton, IconButton, PanelHeader } from './UiChrome.tsx';
import { applyOrder } from './gameCommands.ts';
import { firstDayOn } from './firstDay.ts';
import { StockChart, type ChartEvent } from './StockChart.tsx';

const CW = 175;
const CH = 96;
const PT = 22;
const PB = 10;

/** 판의 매매 규칙. 2.0은 장의 나이와 판에 따라 신용이 열린다 (이야기 2 8절) */
function tradeRulesOf(game: Game): TradeRules {
  return chapterEdition ? chapterTradeRules(game.world.calendar, game.life?.age) : LEGACY_TRADE_RULES;
}

/** 새 이야기 판의 67세 장: 신용 탭은 남기고 막는다 */
const RETIRED_CREDIT = '은퇴 뒤에는 신용으로 살 수 없어요.';

/** 주문 뒤 평가 금액이 얼마나 내리면 결산의 담보 비율이 기준 아래로 내려가는지 (0~1). 빌린 돈이 없으면 null */
function marginDrop(stocks: number, cash: number, debt: number): number | null {
  if (debt <= 0 || stocks <= 0) return null;
  return Math.min(1, Math.max(0, 1 - (CREDIT.keepRatio * debt - Math.max(0, cash)) / stocks));
}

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
/** pnl: 매도면 판 손익 (체결 화면의 실현 손익). loan: 신용으로 빌린 돈, repaid: 판 돈으로 갚은 빌린 돈.
 * reaction: 매도 손익이 팔기 직전 총자산에 비해 얼마나 큰지 (bigReactions.ts) */
type Done = {
  side: Side; qty: number; price: number; amount: number; pnl?: number; loan?: number; repaid?: number; reaction?: TradeReaction;
};

export function StockDetail({
  game,
  t,
  id,
  sourceNews,
  backLabel = '종목 목록으로',
  onBack,
  onChange,
  onNews,
  onOrderStock,
  placingOrder,
  covered,
}: {
  game: Game;
  t: GameTime;
  id: string;
  /** 기업 속보에서 열린 상세에서 체결되면 결산에 그 판단을 남긴다. */
  sourceNews?: NewsEntry;
  backLabel?: string;
  onBack: () => void;
  onChange: () => void;
  onNews: (e: NewsEntry, trigger: HTMLButtonElement) => void;
  onOrderStock: (id: string | null) => void;
  placingOrder: { current: boolean };
  covered: boolean;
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
  // 뒤로 가기: 체결 화면·주문 화면 → 종목 화면 (backstep.ts). 저장 중에는 닫기를 보류한다.
  useBackStep(!!order, 3, () => {
    if (placingOrder.current) return false;
    setDone(null);
    setOrder(null);
  });
  const q = quote(id, t, game.world);
  const data = chapterEdition ? null : series(id, range, t, game.world);
  const h = a.holdings[id];
  const heldValue = h ? h.qty * q.price : 0;
  const heldPnl = h ? (q.price - h.avg) * h.qty : 0;
  const heldRate = h ? q.price / h.avg - 1 : 0;
  const open = !q.delisted && isMarketOpen(t.minute);
  const deadline = delistingDeadlineFor(game.world.seed, id, t);
  const chapterDate = chapterEdition ? game.world.calendar.dateOf(a.startDay) : undefined;
  const news = latestNews(id, t, game.world, chapterDate);
  const announcements = game.life ? scheduledAnnouncements(game.world, game.seen, t, { stock: id })
    .filter(({ result }) => !result || regularPublication(game.world, result)) : [];
  const watched = a.watch.includes(id);
  const chartEvents: ChartEvent[] = [];
  if (chapterEdition) {
    if (news) {
      chartEvents.push({ date: news.item.date, minute: news.item.minute, kind: 'news', text: news.item.title });
    }
    const filled = new Set<string>();
    for (let index = a.ledger.length - 1; index >= 0 && filled.size < 2; index--) {
      const fill = a.ledger[index]!;
      const { day, minute, kind, price } = fill;
      if (day < t.day - 1) break;
      if (fill.stock !== id || (kind !== 'buy' && kind !== 'sell') || price === undefined ||
        filled.has(kind) || day > t.day || (day === t.day && minute > t.minute)) continue;
      chartEvents.push({
        date: game.world.calendar.dateOf(day),
        minute: Math.floor(minute),
        kind,
        text: (kind === 'buy' ? '매수' : '매도') + ' ' + won(price) + '원',
      });
      filled.add(kind);
    }
  }

  // 큰 값과 등락은 정규장 종가 기준(15:30 뒤·장 열기 전에는 종가에 멈춤), 그 뒤 움직임은 아래 "애프터" 줄 (사용자 결정 2026-11-16)
  const base = data?.base ?? q.base;
  const d = q.shown - base;
  const lock = tradeRulesOf(game).tradeAtPriceLimit ? null : q.lock;
  const repaying = a.recovery?.phase === 'repaying';
  const noBuy = repaying || lock === 'upper';
  const noSell = lock === 'lower';
  const closeLabel = t.minute < TIME.preOpen ? '어제 종가'
    : t.minute >= TIME.regularClose ? (chapterEdition ? '정규장 종가' : '종가') : '';
  const afterLabel = !chapterEdition ? '애프터' : open ? '애프터 현재가' : '애프터 종가';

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
          leading={<BackButton label={backLabel} className="ic" onClick={onBack} />}
          actions={
            <IconButton
              icon="star"
              label="관심 종목"
              iconOn={watched}
              className="ic star"
              aria-pressed={watched}
              onClick={() => {
                toggleWatch(a, id);
                save(game);
                onChange();
              }}
            />
          }
        />
        <div className="scroll stock-detail-scroll">
          <div className={chapterEdition ? 'price stock-chart-detail-price' : 'price'}>
            <div className="trade-main-price">
              {chapterEdition && !q.delisted && <span className="stock-chart-price-label">{closeLabel || '현재가'}</span>}
              <span className="t14 total">
                {won(q.shown)}
                <small>원</small>
              </span>
              {!chapterEdition && <span className="t9 sub">{closeLabel || '현재가'}</span>}
            </div>
            {!q.delisted && <span className={`${chapterEdition ? 'stock-chart-quote-line' : 't11'} ${tone(d / base)}`}>
              <span>{signedWon(d)} ({plainPct(d / base)})</span>
              <span className="t9 sub">{data ? data.label + ' 등락' : '전일 정규장 종가 대비'}</span>
              {q.limit && (chapterEdition || range === 'd') && <span className={`lim px6 t9 ${q.limit === 'upper' ? 'up' : 'down'}`}>{LIMIT_NAME[q.limit]}</span>}
            </span>}
            {q.after && (
              <span className="t9 after">
                <span className="sub">{afterLabel}</span> {won(q.after.price)}원 <span className={tone(q.after.change)}>{pct(q.after.change)}</span>
              </span>
            )}
            {deadline && <span className="t9 after">{delistingDeadline(game.world.calendar.dateOf(deadline.day))}</span>}
          </div>
          {announcements.map(({ schedule, result }) => result
            ? <div key={schedule.result.id} className="stock-announcement-article"><AnnouncementArticle entry={result} onOpen={onNews} /></div>
            : <AnnouncementPending key={schedule.notice.id} schedule={schedule}
              minutesLeft={minutesToAnnouncement(game.world, t, schedule.scheduled)} />)}
          {data ? (
            <>
              <Chart data={data} name={q.stock.name} />
              <div className="range" role="group" aria-label="기간">
                {RANGES.map((r) => (
                  <CompactFilterButton key={r.id} selected={range === r.id} onClick={() => setRange(r.id)}>
                    {r.name}
                  </CompactFilterButton>
                ))}
              </div>
            </>
          ) : (
            <StockChart key={id} id={id} name={q.stock.name} t={t} world={game.world} events={chartEvents}
              upToday={q.price >= q.base} delisted={q.delisted} covered={!!order || covered} />
          )}
          <section className="hold stock-hold" aria-label="보유 현황">
            <h2 className="t11b">보유 현황</h2>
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
              <span className="t9 sub">보유한 주식이 없어요.</span>
            )}
          </section>
          {news && (
            <section className="stock-news">
              <h2 className="t11b">최근 소식</h2>
              <ArticleRow id={news.item.id} title={news.item.title} tag={news.item.tag}
                when={news.when} unseen={!game.seen.includes(news.item.id)}
                onClick={event => onNews({ item: news.item, day: news.day }, event.currentTarget)} />
            </section>
          )}
        </div>
        {open && (noBuy || noSell) && (
          <div className="note t9" role="status">
            {repaying ? TRADE_FAIL_TEXT.repaying : noBuy ? '상한가라 지금은 매수할 수 없어요.' : '하한가라 지금은 매도할 수 없어요.'}
          </div>
        )}
        <div className="acts">
          {open ? (
            <>
              <ActionButton variant="sell" disabled={!h || noSell} onClick={() => setOrder('sell')}>
                매도
              </ActionButton>
              <ActionButton variant="buy" disabled={noBuy} onClick={() => setOrder('buy')}>
                매수
              </ActionButton>
            </>
          ) : (
            <ActionButton variant="trade" textSize="small" disabled>
              {q.delisted ? DELISTING_CLOSED : closedText(t, game.world)}
            </ActionButton>
          )}
        </div>
      </div>

      {order && !done && (
        <Order
          game={game}
          t={t}
          id={id}
          side={order}
          placing={placingOrder}
          sourceNews={sourceNews}
          onBack={() => setOrder(null)}
          onDone={(r) => {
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

function Order({ game, t, id, side, placing, sourceNews, onBack, onDone }: {
  game: Game;
  t: GameTime;
  id: string;
  side: Side;
  placing: { current: boolean };
  sourceNews?: NewsEntry;
  onBack: () => void;
  onDone: (d: Done) => void;
}) {
  const a = game.account;
  const [typed, setTyped] = useState('');
  // "최대"는 가격이 바뀔 때도 주문 가능 수량을 따라간다. 직접 입력한 수량은 그대로 둔다.
  const [atMax, setAtMax] = useState(false);
  const [fail, setFail] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // 다른 팝업을 여는 바로가기를 누르거나 결산이 뜨면 키보드를 닫는다.
    const surface = input.current?.closest('.play-surface');
    const stage = input.current?.closest('#stage');
    const overlay = new MutationObserver(() => {
      const selector = ':scope > .event-layer:not(.out)';
      const field = input.current;
      if (field && field === document.activeElement && (surface?.querySelector(selector) || stage?.querySelector(selector))) field.blur();
    });
    if (surface) overlay.observe(surface, { childList: true });
    if (stage) overlay.observe(stage, { childList: true });
    return () => overlay.disconnect();
  }, []);
  // 신용은 현금을 먼저 쓰고 모자란 만큼 빌린다.
  const [mode, setMode] = useState<PayMode>(() => (devFlags.includes('credit') ? 'credit' : 'cash'));
  const q = quote(id, t, game.world);
  const isBuy = side === 'buy';
  // 첫날 따라 하기 동안은 신용 고르기를 숨겨 현금 주문부터 익히게 한다.
  const tradeRules = tradeRulesOf(game);
  const canCredit = tradeRules.creditPurchase && isBuy && !firstDayOn(game);
  const creditClosed = chapterEdition && isBuy && game.life?.age === 67 && isNewStoryMarket(game.world.calendar);
  const credit = canCredit && mode === 'credit';
  const pay: PayMode = credit ? 'credit' : 'cash';
  const lock = tradeRules.tradeAtPriceLimit ? null : q.lock;
  const blocked = q.delisted ? TRADE_FAIL_TEXT.delisted : isBuy && a.recovery?.phase === 'repaying' ? TRADE_FAIL_TEXT.repaying : !isMarketOpen(t.minute)
    ? closedText(t, game.world)
    : isBuy && lock === 'upper'
      ? TRADE_FAIL_TEXT.upperLimit
      : !isBuy && lock === 'lower'
        ? TRADE_FAIL_TEXT.lowerLimit
        : '';
  const mx = blocked ? 0 : isBuy ? maxBuy(a, game.world, t, id, pay, tradeRules) : (a.holdings[id]?.qty ?? 0);
  const entered = typed.trim();
  const n = /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(entered) ? Number(entered.replace(/,/g, '')) : NaN;
  const invalid = !atMax && entered !== '' && !Number.isSafeInteger(n);
  const qty = atMax ? mx : !entered || invalid ? 0 : n;
  const over = qty > mx;
  const ready = qty > 0 && !over && !blocked;
  const name = isBuy ? '매수' : '매도';
  const edit = (value: string) => {
    setFail('');
    setAtMax(false);
    // 전각 숫자와 쉼표가 섞인 붙여넣기나 입력기도 같은 수량으로 읽는다.
    setTyped(value.replace(/[０-９，]/g, (ch) => ch.normalize('NFKC')));
  };
  const cancel = () => {
    if (placing.current) return;
    input.current?.blur();
    onBack();
  };
  const keepInputFocus = (event: PointerEvent<HTMLButtonElement>) => {
    // 누르는 중 키보드가 먼저 닫혀 버튼 위치가 바뀌는 일을 막는다.
    if (input.current === document.activeElement) event.preventDefault();
  };
  const pickMode = (m: PayMode) => {
    setFail('');
    setMode(m);
  };
  const [saving, setSaving] = useState(false);
  const go = async () => {
    if (!ready || placing.current) return;
    input.current?.blur();
    const order = { stock: id, side, qty, pay, at: t, news: sourceNews };
    // 매도 반응의 크기는 팔기 직전 총자산과 견준다
    const before = portfolio(a, game.world, t).total;
    placing.current = true;
    if (game.commands) setSaving(true);
    let r: TradeResult | undefined;
    try {
      if (game.commands) {
        r = await game.commands.trade(order);
      } else {
        r = applyOrder(game, order, tradeRules);
        if (r.ok) save(game);
      }
    } finally {
      placing.current = false;
      if (input.current) setSaving(false);
    }
    if (!r || !input.current) return;
    if (!r.ok) {
      setFail(TRADE_FAIL_TEXT[r.reason]);
      return;
    }
    const reaction = isBuy ? undefined : tradeReaction(r.pnl ?? 0, r.amount, before);
    play(isBuy ? 'buy' : reaction === 'big' ? ((r.pnl ?? 0) > 0 ? 'bigGain' : 'bigLoss') : 'sell');
    // 이미 급등락인 종목을 사면 그 반응은 본 것으로 한다
    if (isBuy) markBigMoveSeen(game, id, t);
    track('trade', credit ? { side, credit: true } : { side });
    onDone({ side, qty: r.qty, price: r.price, amount: r.amount, pnl: r.pnl, loan: r.loan, repaid: r.repaid, reaction });
  };
  // 마이너스 통장: 매수만 막는다 (매도는 된다). 신용으로도 못 산다
  const minus = isBuy && a.cash < 0;
  // 1주도 못 사면 왜 그런지 한 줄. 현금이 없어도 신용으로 살 수 있으면 신용으로 바꾸는 단추 (사건 창의 살래요로 왔을 때 막히지 않게)
  const zero = isBuy && mx === 0 && !minus && !blocked;
  const toCredit = zero && canCredit && !credit && maxBuy(a, game.world, t, id, 'credit', tradeRules) > 0;
  const noCash = a.cash > 0 ? '현금이 모자라요' : '현금이 없어요';
  const zeroText = !zero ? '' : credit ? '신용 한도를 다 썼어요. 1주도 살 수 없어요.' : toCredit ? `${noCash} · 신용으로 살 수 있어요` : canCredit ? `${noCash} · 신용 한도도 다 썼어요` : `${noCash}. 1주도 살 수 없어요.`;
  const warn =
    blocked ||
    fail ||
    (minus ? '현금이 부족해 매수할 수 없어요.' : '') ||
    zeroText ||
    (invalid ? '1주 단위로 입력해 주세요.' : '') ||
    (over ? (isBuy ? `${credit ? '신용 한도가' : '현금이'} 모자라요.` : '보유 수량보다 많아요.') : '') ||
    (!isBuy && mx === 0 ? '매도할 주식이 없어요.' : '') ||
    (creditClosed ? RETIRED_CREDIT : '');
  const cost = qty * q.price;
  // 신용으로 빌리는 돈 (현금을 먼저 쓴다), 매도로 먼저 갚는 빌린 돈
  const loan = credit ? Math.max(0, cost - availableCash(a)) : 0;
  const debt = debtOf(a);
  const repay = !isBuy ? Math.min(debt, cost) : 0;
  const after = a.cash + (isBuy ? loan - cost : cost - repay);
  // 2.0 신용: 이 주문 뒤 얼마나 내리면 내일 아침 반대매매가 되는지
  const drop = chapterEdition && credit && qty > 0 && !over && !blocked && !invalid
    ? marginDrop(portfolio(a, game.world, t).stocks + cost, after, debt + loan) : null;
  return (
    <div className="over trade-order" inert={saving} aria-busy={saving} data-keyboard-inputs="order">
      <PanelHeader
        className="bar trade-header"
        title={<span className="t11b">{q.stock.name} {name}</span>}
        leading={<BackButton label="종목 화면으로" className="ic" onPointerDown={keepInputFocus} onClick={cancel} />}
        actions={<span className="t9 sub trade-price">1주 {won(q.price)}원</span>}
      />
      <div className="scroll trade-order-scroll" data-keyboard-scroll>
        {(canCredit || creditClosed) && (
          <div className="order-options order-pay">
            <div className="pay" role="group" aria-label="매수에 쓰는 돈">
              {(
                [
                  ['cash', '현금'],
                  ['credit', '신용'],
                ] as [PayMode, string][]
              ).map(([m, label]) => (
                <button key={m} type="button" className="t9" aria-pressed={pay === m}
                  disabled={creditClosed && m === 'credit'} onClick={() => pickMode(m)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="trade-quantity">
          <span className="trade-quantity-label">
            <span className="t9 sub">수량{credit && <span className="trade-keyboard-pay"> · 신용</span>}</span>
            <span className="t9 sub trade-available">{name} 가능 {won(mx)}주</span>
          </span>
          <span className="trade-quantity-field">
            <input
              ref={input}
              aria-label="수량"
              aria-invalid={invalid || over || undefined}
              className="t14"
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              autoComplete="off"
              spellCheck={false}
              placeholder="0"
              value={atMax ? String(qty) : typed}
              onChange={(event) => edit(event.currentTarget.value)}
              onPaste={(event) => {
                // 브라우저가 줄바꿈을 지워 여러 줄의 숫자를 한 수량으로 합치지 않게 한다.
                if (/[\r\n]/.test(event.clipboardData.getData('text').trim())) {
                  event.preventDefault();
                  edit('');
                  setFail('1주 단위로 입력해 주세요.');
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
            />
            <span className="t9 sub" aria-hidden="true">주</span>
          </span>
        </label>
        <div className="order-options order-shortcuts">
          {toCredit ? (
            <div className="pct">
              <button type="button" className="t9 to-credit" onClick={() => pickMode('credit')}>
                신용으로 바꾸기
              </button>
            </div>
          ) : (
            <div className="pct" role="group" aria-label="최대 수량 기준으로 고르기">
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
                    setTyped(String(Math.floor(mx * (p as number))));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="sum trade-order-summary">
          <div className="trade-order-values">
            <div className="kv trade-estimate">
              <span className="t9 sub">예상 금액</span>
              <strong className="t11b">{qty && Number.isSafeInteger(cost) ? `${won(cost)}원` : '—'}</strong>
            </div>
            {chapterEdition && isBuy && (
              <div className="kv">
                <span className="t9 sub">현금</span>
                <span className="t9">{won(availableCash(a))}원</span>
              </div>
            )}
            <div className="kv">
              <span className="t9 sub">{credit ? '신용으로 빌리는 돈' : '주문 후 잔액'}</span>
              <span className="t9">{over || blocked || invalid ? '—' : `${won(credit ? loan : after)}원`}</span>
            </div>
            {!isBuy && debt > 0 && (
              <div className="kv">
                <span className="t9 sub">먼저 갚는 신용</span>
                <span className="t9">{over || blocked || invalid ? '—' : `${won(repay)}원`}</span>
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
            <div className="trade-risk-note">
              <Icon name="warning" size={22} />
              <span className="t9">연 {Math.round(CREDIT.rate * 1000) / 10}% 이자 · {drop === null
                ? '담보가 부족하면 강제 매도돼요.' : `지금보다 ${Math.floor(drop * 100)}% 내리면 내일 아침 강제 매도돼요.`}</span>
            </div>
          </div>
        )}
      </div>
      <div className="acts">
        {!chapterEdition && (
          <ActionButton variant="trade" className="order-cancel" onPointerDown={keepInputFocus} onClick={cancel}>주문 취소</ActionButton>
        )}
        <ActionButton variant={side} disabled={saving || !ready} onPointerDown={keepInputFocus} onClick={go}>
          {qty ? `${won(qty)}주 ${name}` : name}
        </ActionButton>
      </div>
    </div>
  );
}

function DoneView({ done, onOk }: { done: Done; onOk: () => void }) {
  const prize = done.side === 'sell' && done.pnl != null && done.reaction && done.reaction !== 'quiet' ? done.reaction : null;
  return (
    <div className="over done trade-done">
      {prize ? <BigReaction done={done} reaction={prize} /> : <Icon className="trade-done-mark" name="check" size={56} />}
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
      {!prize && done.side === 'sell' && done.pnl != null && (
        <span className={`t11 ${tone(done.pnl / Math.max(1, done.amount - done.pnl))}`}>
          실현 손익 {signedWon(done.pnl)} ({plainPct(done.pnl / Math.max(1, done.amount - done.pnl))})
        </span>
      )}
      <div className="acts">
        <ActionButton variant="tradeConfirm" onClick={onOk}>
          확인
        </ActionButton>
      </div>
    </div>
  );
}

/** 크게 벌거나 잃은 매도. 체크와 실현 손익 줄 자리에 금액을 크게 띄운다. */
function BigReaction({ done, reaction }: { done: Done; reaction: 'mid' | 'big' }) {
  const pnl = done.pnl ?? 0;
  const rate = pnl / Math.max(1, done.amount - pnl);
  const gain = pnl > 0;
  return (
    <span className={`big-reaction big-reaction-${reaction} big-reaction-${gain ? 'gain' : 'loss'} ${tone(pnl)}`}>
      <span className="t9">실현 손익 ({plainPct(rate)})</span>
      <strong className="big-reaction-amount">{signedWon(pnl)}</strong>
      {reaction === 'big' && <BigReactionBits gain={gain} />}
    </span>
  );
}

function BigReactionBits({ gain }: { gain: boolean }) {
  const side = gain ? (
    <>
      <g transform="translate(34 10) scale(1.25)">
        <path fill="var(--sun-deep)" d="M4 0h10v3h4v14h-4v3H4v-3H0V3h4Z" />
        <path fill="var(--sun)" d="M4 0h8v3h3v11h-3v3H4v-3H0V3h4Z" />
        <path fill="var(--sun-deep)" d="M6 4h3v9H6Z" />
        <path fill="var(--ink)" d="M3 3h3v4H3Z" />
      </g>
      <path fill="var(--sun)" d="M12 66h5v7h7v5h-7v7h-5v-7H5v-5h7ZM84 19h5v6h6v5h-6v6h-5v-6h-6v-5h6Z" />
      <path d="M20 29h6v6h-6ZM66 10h4v6h-4ZM17 95h6v4h-6Z" />
    </>
  ) : (
    <>
      <path fill="var(--edge)" d="M4 123h9v-9h11v5h12v5h18v4h15v5H4ZM77 128h25v5H77Z" />
      <path d="M7 108h8v8H7ZM24 97h7v7h-7ZM29 114h10v7H29ZM49 121h8v6h-8ZM71 126h6v4h-6Z" />
      <path fill="var(--sub)" d="M5 89h5v7H5ZM19 106h6v5h-6ZM39 109h5v5h-5Z" />
    </>
  );
  return (
    <svg className="big-reaction-bits" viewBox="0 0 336 160" aria-hidden="true" shapeRendering="crispEdges">
      <g>{side}</g>
      <g transform="translate(336 0) scale(-1 1)">{side}</g>
    </svg>
  );
}
