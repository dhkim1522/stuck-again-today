import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { ARRIVAL_TEST_MARKET } from '../../src/data/chapterMarkets';
import { FIRST_CHAPTER } from '../../src/data/firstChapter';
import { HOLIDAYS } from '../../src/data/holidays';
import { MILESTONES } from '../../src/data/milestones';
import { MONEY } from '../../src/data/money';
import { TIME } from '../../src/data/time';
import { openChapterMarket } from '../../src/engine/chapterMarket';
import { chapterCursor } from '../../src/engine/chapterProgress';
import { chapterMarketVersion } from '../../src/engine/checkpoints';
import { formatMinute } from '../../src/engine/clock';
import { CHAPTER_TRADE_RULES, TRADE_FAIL_TEXT, buy, livingCosts, newAccount, portfolio, sceneVariants, sync } from '../../src/engine/player';
import { loadChapterMarketFiles } from '../../src/ui/chapterMarketFiles';
import { beginChapter, resumeChapterStage, type PlayingSession } from '../../src/ui/chapterPlay';
import { save } from '../../src/ui/game';
import { STOCK_BY_ID } from '../../src/ui/market';

type Stage = Extract<Awaited<ReturnType<typeof resumeChapterStage>>, { ok: true }>['stage'];
type Status = Extract<Awaited<ReturnType<PlayingSession['status']>>, { ok: true }>;
const root = createRoot(document.getElementById('review')!);
const money = (v: number) => v.toLocaleString('ko-KR') + '원';
const signedMoney = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v));
const move = MILESTONES.find(m => m.id === 'move-tworoom')!;
const orders = [{ stock: 'mirae-chips', qty: 30 }, { stock: 'saessak-bio', qty: 201 }] as const;
const orderMinute = 9 * 60 + 30;
const afterHoursCheck = 19 * 60 + 55;
const nextMarket = { ...ARRIVAL_TEST_MARKET, dataVersion: chapterMarketVersion(ARRIVAL_TEST_MARKET.seed, ARRIVAL_TEST_MARKET.startDate, HOLIDAYS) };
let stage: Stage = null;
let busy = false;
let error = '';
let mode: 'A' | 'B' = 'A';
let view: 'settlement' | 'goal' = 'settlement';
let status: Status | undefined;

function expectOk<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new Error('진행 상태를 확인하지 못했어요.');
  return result as Extract<T, { ok: true }>;
}
async function run(action: () => Promise<void> | void) {
  if (busy) return;
  busy = true;
  error = '';
  render();
  try {
    await action();
  } catch {
    error = '처리하지 못했어요. 저장된 단계에서 다시 시도해 주세요.';
  } finally {
    busy = false;
    render();
  }
}
// 검수 시각은 버튼으로만 전진한다. 엔진 조회 중에도 같은 분의 시작점을 사용한다.
function hold(session: PlayingSession) {
  const at = session.game.clock.game;
  session.game.ff = { from: at, to: at, real: Date.now(), ms: 0, freeze: 1 };
}
async function show(next: Stage) {
  stage = next;
  view = 'settlement';
  status = undefined;
  if (next?.phase === 'playing' && next.cursor().chapter === 1 && next.game.clock.game.minute >= afterHoursCheck) {
    hold(next);
    status = expectOk(await next.status());
  }
}
async function restore() {
  await show(expectOk(await resumeChapterStage(() => {})).stage);
}
async function begin() {
  const previous = stage?.phase === 'playing' ? stage.cursor() : stage && chapterCursor(stage.progress);
  const result = expectOk(await beginChapter('첫 장 검수', previous, () => {}));
  await show(result.session);
}
async function advance(session: PlayingSession, day: number, minute: number) {
  const { game } = session;
  if (stage !== session || day < game.clock.game.day ||
      (day === game.clock.game.day && minute <= game.clock.game.minute)) return;
  game.clock.game = { day, minute };
  delete game.ff;
  game.clock.real = Date.now();
  sync(game.account, game.world, game.clock.game);
  if (!await save(game)) throw new Error('저장 실패');
  await show(session);
}
async function order(session: PlayingSession, { stock, qty }: typeof orders[number]) {
  const { game } = session;
  const at = game.clock.game;
  if (stage !== session || at.day !== game.account.startDay || at.minute !== orderMinute ||
      orders.some(option => game.account.holdings[option.stock]?.qty)) return;
  expectOk(buy(game.account, game.world, at, stock, qty, 'cash', CHAPTER_TRADE_RULES));
  if (!await save(game)) throw new Error('주문 저장 실패');
  await show(session);
}
async function finishChapter(session: PlayingSession) {
  hold(session);
  const result = await session.advance();
  if (result.ok) {
    await show(result.stage);
  } else if (result.reason === 'belowTarget' || result.reason === 'tradeFailed' || result.reason === 'remainingDebt' || result.reason === 'incompleteSale') {
    status = expectOk(await session.status());
  } else {
    throw new Error('정산 실패');
  }
}
async function choose(selection: Extract<Stage, { phase: 'choice' }>, moving: boolean) {
  const files = await loadChapterMarketFiles(nextMarket);
  const cost = moving ? -(move.yes.cash ?? 0) : 0;
  const result = await selection.choose({ id: moving ? 'two' : 'one', cost }, cash => {
    const opened = openChapterMarket(nextMarket, files.holidays, files.checkpoints);
    const account = newAccount(opened.world, nextMarket.entryDate);
    account.cash = account.base = cash;
    account.forks = [{ id: move.id, day: account.startDay, pending: false, choice: moving ? 'yes' : 'no' }];
    return { ...opened, market: nextMarket, account, age: selection.progress.age + 3, target: move.at };
  });
  await show(expectOk(result).stage);
}
const row = (label: string, value: string) => <div className="row"><span>{label}</span><b>{value}</b></div>;
const button = (label: string, action: () => void | Promise<void>, primary = true, disabled = false) =>
  <button type="button" className={primary ? 'primary' : ''} disabled={busy || disabled} onClick={() => void run(action)}>{label}</button>;
function panel(title: string, content: ReactNode, actions?: ReactNode) {
  return <section><h1>{title}</h1><div className="content">{content}</div><footer>{actions}</footer></section>;
}
function settlementMessage({ settlement, target }: Status) {
  if (settlement.ok) return '목표 금액에 도달했어요';
  switch (settlement.reason) {
    case 'belowTarget': return `목표까지 ${money(target - settlement.cashAfter)} 남았어요`;
    case 'tradeFailed': return `${STOCK_BY_ID.get(settlement.stock)?.name ?? settlement.stock} · ${TRADE_FAIL_TEXT[settlement.tradeReason]}`;
    case 'remainingDebt': return `갚지 못한 신용 ${money(settlement.debt)}이 남아요`;
    case 'incompleteSale': return '보유 주식을 모두 정리할 수 없어요';
  }
}
function settlement(session: PlayingSession, state: Status) {
  const { game } = session;
  const after = 'cashAfter' in state.settlement ? state.settlement.cashAfter : undefined;
  const reached = state.settlement.ok;
  const closed = state.at.minute >= TIME.afterClose;
  const hasHoldings = Object.values(game.account.holdings).some(holding => holding.qty > 0);
  const basis = !hasHoldings ? '현금으로 정산' : closed ? '20:00 장후 마감 가격 기준' : '지금 장후 거래 가격 기준';
  const goal = <div className="card"><small>첫 목돈 모으기 · 목표 {money(state.target)}</small>
    {after !== undefined && row('정리 후 현금', money(after))}
    <div className="status" role="status">{settlementMessage(state)}</div><small>{basis}</small></div>;
  const nextChapter = button('다음 장으로', () => finishChapter(session), true, !reached);
  if (view === 'goal') return panel('첫 목돈 모으기', goal,
    <>{button('돌아가기', () => { view = 'settlement'; }, false)}{nextChapter}</>);
  const account = portfolio(game.account, game.world, state.at);
  const accountRows = <>{row('보유 주식', money(account.stocks))}{row('현금', money(account.cash))}{row('신용 잔액', money(account.debt))}</>;
  const pnl = game.account.days.find(d => d.day === state.at.day)?.pnl;
  const salary = game.account.ledger.find(entry => entry.day === state.at.day && entry.kind === 'salary');
  const nextDay = state.at.day + 1;
  const [, month, day] = game.world.calendar.dateOf(nextDay).split('-').map(Number);
  const showAfterHours = closed && state.at.day === game.account.startDay && !!game.account.holdings['mirae-chips']?.qty;
  return panel(closed ? '오늘의 결산' : '장후 거래', <><nav aria-label="결산 비교">{(['A','B'] as const).map(m =>
    <button key={m} disabled={busy} aria-pressed={mode === m} onClick={() => { mode = m; render(); }}>{m} · {m === 'A' ? '결산에서 보기' : '목표에서 보기'}</button>)}</nav>
    {pnl !== undefined && <><h2>오늘의 손익</h2><b className="money">{signedMoney(pnl)}</b></>}
    {salary && row('월급 입금', signedMoney(salary.amount))}
    {mode === 'A' ? <>{goal}<details><summary>계좌 상세</summary>{accountRows}</details></> :
      <div className="card">{row('현재 순자산', money(state.netWorth))}{accountRows}</div>}
    {showAfterHours && <div className="scenario-jump">{button(`${month}/${day} 19:55 장후로`, () => advance(session, nextDay, afterHoursCheck), false)}</div>}</>,
    <>{!closed && button('20시 결산으로', () => advance(session, state.at.day, TIME.afterClose), false)}
      {closed && !reached && button(`${month}/${day} 결산으로`, () => advance(session, nextDay, TIME.afterClose), false)}
      {mode === 'A' ? nextChapter : button('첫 장 목표 보기', () => { view = 'goal'; })}</>);
}

function reviewPanel() {
  if (error) return panel('진행 확인', <p role="alert">{error}</p>, button('저장 다시 읽기', restore));
  if (!stage) return panel('첫 장 플레이 검수', <><small>첫 장 · {FIRST_CHAPTER.age}세</small><h2>첫 목돈 모으기</h2>목표 {money(FIRST_CHAPTER.target)}
    <p className="muted">1월 12일 주문에서 시작해 거래일마다 결산을 확인해요.</p></>, button('첫 장 시작', begin));
  if (stage.phase === 'intro') return panel('첫 장 플레이 검수',
    <p>게임에서 외형을 정하고 첫날을 시작한 뒤 다시 열어 주세요.</p>, <a href="../../">게임으로 돌아가기</a>);
  if (stage.phase === 'choice') {
    const selection = stage;
    const settled = selection.progress.phase === 'choice' ? selection.progress.settlement : undefined;
    return panel('갈림길', <><h2>어디에서 살까?</h2>
      {settled && <details className="card"><summary>정리 내역 · {money(settled.quote.cashAfter)}</summary>
        <small>{settled.date} · {formatMinute(settled.quote.at.minute)} 정리</small>
        {settled.quote.sales.map(sale => <p key={sale.stock}>{STOCK_BY_ID.get(sale.stock)?.name ?? sale.stock} {sale.qty}주 × {money(sale.price)}</p>)}
        {settled.quote.sales.length > 0 && row('실현 손익', signedMoney(settled.quote.realized))}
        {settled.quote.repaid > 0 && row('신용 상환', signedMoney(-settled.quote.repaid))}
      </details>}
      {[true, false].map(moving => {
        const choice = moving ? move.yes : move.no;
        return <button key={choice.label} disabled={busy} className="choice" onClick={() => void run(() => choose(selection, moving))}>
          <b>{moving ? '투룸으로 이사하기' : '원룸에 계속 살기'}</b>
          <span>{moving ? '이사비 ' + money(choice.cash ?? 0) : '이사비 없음'} · 월세 {money(MONEY.rent + (choice.rent ?? 0))}</span>
          <span className="status">남는 현금 {money(selection.progress.account.cash + (choice.cash ?? 0))}</span></button>;
      })}</>);
  }
  if (stage.phase === 'arrival' || stage.cursor().chapter === 2) {
    const next = stage;
    const arrival = next.phase === 'arrival';
    const account = arrival ? next.progress.account : next.game.account;
    const costs = livingCosts(account);
    const moving = sceneVariants(account).home === 'tworoom';
    const ended = arrival ? next.progress.history.at(-1) : undefined;
    return panel(arrival ? '다음 장' : '새로운 아침', <>
      <small>{nextMarket.entryDate} · 검수용 도착일</small>
      {arrival && ended && <p>{next.progress.age - ended.age}년 후 · {ended.age}세 → {next.progress.age}세</p>}
      <h2>{moving ? '새 집에서 맞는 아침' : '익숙한 방에서 맞는 아침'}</h2>
      <div className="card">{row('집', moving ? '투룸' : '원룸')}{row('월세', money(costs.rent))}
      {arrival && row('도착 직후 현금', money(account.cash))}{row('첫 아침 생활비', money(-costs.livingPerDay))}
      {row(arrival ? '아침 지출 후 현금' : '남은 현금', money(account.cash - (arrival ? costs.livingPerDay : 0)))}</div></>,
      arrival ? button('다음 장 시작', async () => { await show(expectOk(await next.start()).session); }) :
      button('처음부터 다시 검수', begin, false));
  }
  const session = stage;
  const { game } = session;
  const at = game.clock.game;
  if (status) return settlement(session, status);
  if (at.minute < orderMinute) return panel('첫 장 · 아침', <><small>첫 장 · {FIRST_CHAPTER.age}세</small><h2>첫 목돈 모으기</h2>{row('목표', money(FIRST_CHAPTER.target))}
    {row('현금', money(game.account.cash))}</>, button('09:30 정규장으로', () => advance(session, at.day, orderMinute)));
  const held = orders.find(({ stock }) => game.account.holdings[stock]?.qty);
  const close = () => advance(session, at.day, TIME.afterClose);
  if (held) return panel('개미증권 · 정규장', <><h2>{STOCK_BY_ID.get(held.stock)!.name}</h2><b className="money">{money(game.world.price(held.stock, at))}</b>
    <div className="card">{row('보유 주식', game.account.holdings[held.stock]!.qty + '주')}{row('현금', money(game.account.cash))}</div></>,
    button('1/12 결산으로', close));
  return panel('개미증권 · 정규장', <>
    {row('현금', money(game.account.cash))}
    <div className="orders">{orders.map(option => {
      const name = STOCK_BY_ID.get(option.stock)!.name;
      return <div className="order" key={option.stock}>
        <small>{name} · 1주 {money(game.world.price(option.stock, at))}</small>
        {button(`${name} ${option.qty}주 매수`, () => order(session, option))}
      </div>;
    })}</div></>, button('매매 없이 마감', close, false));
}
function render() {
  const playing = stage?.phase === 'playing' ? stage.game : undefined;
  const at = playing?.clock.game;
  const arrival = stage?.phase === 'arrival';
  const morning = stage?.phase !== 'choice' && (!at || at.minute < afterHoursCheck);
  const account = stage?.phase === 'playing' ? stage.game.account : stage?.progress.account;
  const moving = account && sceneVariants(account).home === 'tworoom';
  const date = playing && at ? playing.world.calendar.dateOf(at.day) : arrival ? nextMarket.entryDate : stage?.phase === 'choice' && stage.progress.phase === 'choice' ? stage.progress.settlement.date : FIRST_CHAPTER.entryDate;
  const minute = at?.minute ?? (stage?.phase === 'choice' && stage.progress.phase === 'choice' ? stage.progress.settlement.quote.at.minute : TIME.wakeMinute);
  const time = formatMinute(minute);
  root.render(<div className={'phone' + (morning ? ' morning' : '') + (moving ? ' move' : '')} aria-busy={busy}>
    <header>첫 장 검수 · {date}<b>{time}</b></header>{reviewPanel()}</div>);
}
void run(restore);
