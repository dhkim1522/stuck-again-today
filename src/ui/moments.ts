// 가까이 잡은 특별 장면의 때 (V2-4, 기획서 7장 "특별 장면"): 드물어야 특별하다.
// - 상한가 날: 그날 보유 종목 하나가 상한가이고 그 종목이 내 평가 금액의 10% 이상
// - 반대매매 날: 그날 아침 신용으로 산 주식이 강제로 팔림
// - 크게 물린 날: 그날 계좌 -7% 이하 / 대박 날: +7% 이상 / 월급날: 월급이 들어온 날
// - 파산한 밤: 재기 기록(src/engine/recovery.ts)에 그날 밤 파산이 정해졌다. 그날 결산을 확인한 뒤로 그날 밤 내내
// - 다시 산 다음 아침: 빚을 다 갚고 처음 다시 산(재기 기록의 rebuy) 뒤 첫 아침. 한 번만 나오고, 그림이 맞지 않는 아침(비·눈, 투룸)은 다음 아침으로 미룬다
// 겹치면 파산한 밤 > 상한가 > 반대매매 > 크게 물린 날 > 대박 > 다시 산 다음 아침 > 월급날. 같은 특별 장면은 7거래일 안에 다시 나오지 않는다(나온 그날은 계속).
// 반대매매 날과 파산한 밤은 쉬는 중이어도 나온다(드물고, 그날을 놓치면 안 되니까).
// 장면 목록(src/data/scenes.ts)의 moment 칸과 견준다. 그 그림이 아직 없으면 평소 장면이 나오고 쉬는 날도 세지 않는다.

import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { forcedSales, livingCosts, marginRatio, portfolio, type DayRecord } from '../engine/player.ts';
import { ratioText } from './credit.ts';
import { pct, won } from './format.ts';
import { save, type Game } from './game.ts';
import { quote, stockDayPnl, todayPnl } from './market.ts';

export type Moment = 'bankrupt' | 'upperDay' | 'marginCall' | 'bigLoss' | 'bigWin' | 'rebuy' | 'payday';
const ORDER: Moment[] = ['bankrupt', 'upperDay', 'marginCall', 'bigLoss', 'bigWin', 'rebuy', 'payday'];
const REST_DAYS = 7;
const BIG = 0.07;

/** 오늘 해당하는 특별한 때 (우선순위 순) */
export function todayMoments(g: Game, t: GameTime): Moment[] {
  const a = g.account;
  const out: Moment[] = [];
  if (bankruptTonight(g, t)) out.push('bankrupt');
  const p = portfolio(a, g.world, t);
  if (p.stocks > 0 && p.holdings.some((h) => h.value >= p.stocks * 0.1 && quote(h.stock, t, g.world).limit === 'upper')) out.push('upperDay');
  const { rate } = todayPnl(a, t, g.world);
  if (marginCalled(g, t)) out.push('marginCall');
  if (rate <= -BIG) out.push('bigLoss');
  if (rate >= BIG) out.push('bigWin');
  if (rebuyMorning(g, t)) out.push('rebuy');
  if (a.ledger.some((e) => e.kind === 'salary' && e.day === t.day)) out.push('payday');
  return out;
}

/** 이 장(나이)의 재기 기록 중 그 종류 */
function recoveryEvents(g: Game, kind: 'bankrupt' | 'rebuy') {
  const a = g.account;
  return (a.recovery?.events ?? []).filter((e) => e.kind === kind && e.age === a.lifeEventAge);
}

/** 오늘 밤 파산이 정해졌고 그 결산을 확인한 뒤다 (저장된 재기 기록으로만 본다) */
function bankruptTonight(g: Game, t: GameTime): boolean {
  const today = g.world.calendar.dateOf(t.day);
  return recoveryEvents(g, 'bankrupt').some((e) => e.date === today && e.minute <= t.minute);
}

/** 처음 다시 산 날 뒤의 아침이고, 그 아침 장면을 아직 보지 않았다 (본 그날은 계속) */
function rebuyMorning(g: Game, t: GameTime): boolean {
  if (t.minute >= TIME.preOpen) return false;
  const seen = g.moments?.rebuy;
  if (seen !== undefined && seen !== t.day) return false;
  const today = g.world.calendar.dateOf(t.day);
  return recoveryEvents(g, 'rebuy').some((e) => e.date < today);
}

/** 오늘 아침 신용 반대매매로 강제로 팔렸다 */
function marginCalled(g: Game, t: GameTime): boolean {
  return forcedSales(g.account, t.day).length > 0;
}

/** 지금 보여 줄 수 있는 특별한 때 하나 (쉬는 중인 것은 빼고, 우선순위가 높은 것). 반대매매 날과 파산한 밤은 쉬는 중이어도 */
export function specialMoment(g: Game, t: GameTime): Moment | undefined {
  const last = g.moments ?? {};
  return todayMoments(g, t)
    .sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y))
    .find((m) => last[m] === undefined || last[m] === t.day || t.day - last[m]! >= REST_DAYS || m === 'marginCall' || m === 'bankrupt');
}

/**
 * 특별 장면 속 폰 화면에 쓸 게임 값. 장면 그림(docs/pixel/scene-special.js)의 draw(S, t, o)에 넘기는 o의 바탕이다.
 * 종목은 id로 준다(이름과 칸에 맞게 줄이기는 화면 쪽에서). 금액은 장면에 쓰는 모양 그대로의 글자.
 * - upperDay: stock(상한가인 내 종목 중 가장 큰 것), price(쉼표 든 숫자 '27,700'), change(+30.0%)
 * - marginCall: stock(그날 반대매매로 팔린 종목 중 가장 큰 것), qty(그 종목의 판 주 수, 쉼표 없는 '635'), change(오늘 계좌 등락),
 *   ratio(지금 담보 비율 '160%', 빌린 돈이 없으면 비움 → 장면의 예시). 손익 금액은 쓰지 않는다(장면 docs/pixel/scene-special-margin.js)
 * - bigLoss·bigWin: change(오늘 계좌 등락), amount(오늘 손익 '-412,000'), rows(종목 셋 [id, 오늘 그 종목 손익률 '-12%'], 그날 가장 많이 잃은(번) 종목부터, 아침에 판 것도)
 * - payday: salary·rent·living(만 원: 월급, 이번 월세, 이번 달 생활비), start(지금 현금 − 월급, 원),
 *   pay(장면의 알림 줄과 같은 모양 [뜨는 초, 이름, 만 원]. 그날 실제로 들어오는 월급 한 줄뿐이라 마지막 잔액 = 지금 현금)
 */
export interface MomentPhone {
  stock?: string;
  price?: string;
  change?: string;
  amount?: string;
  qty?: string;
  ratio?: string;
  rows?: [string, string][];
  salary?: number;
  rent?: number;
  living?: number;
  start?: number;
  pay?: [number, string, number][];
}

const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '-' : '') + won(Math.abs(n));
const wholePct = (r: number) => {
  const v = Math.round(r * 100);
  return `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.abs(v)}%`;
};
const man = (n: number) => Math.round(n / 10_000);

export function momentPhone(g: Game, t: GameTime, m: Moment): MomentPhone {
  // 파산한 밤과 다시 산 다음 아침은 폰이 보이지 않는 방 그림이다
  if (m === 'bankrupt' || m === 'rebuy') return {};
  const a = g.account;
  const p = portfolio(a, g.world, t);
  if (m === 'upperDay') {
    const h = p.holdings.filter((x) => quote(x.stock, t, g.world).limit === 'upper').sort((x, y) => y.value - x.value)[0];
    if (!h) return {};
    const q = quote(h.stock, t, g.world);
    return { stock: h.stock, price: won(q.shown), change: pct(q.change) };
  }
  if (m === 'marginCall') {
    const top = forcedSales(a, t.day)[0];
    const r = marginRatio(a, g.world, t);
    return {
      stock: top?.stock,
      qty: top ? String(top.qty) : undefined,
      change: pct(todayPnl(a, t, g.world).rate),
      ratio: Number.isFinite(r) ? ratioText(r) : undefined,
    };
  }
  if (m === 'bigLoss' || m === 'bigWin') {
    const { pnl, rate } = todayPnl(a, t, g.world);
    // 그날 가장 많이 잃은(대박 날은 번) 종목부터. 아침에 판 종목도 들어간다
    const dir = m === 'bigLoss' ? 1 : -1;
    const rows = stockDayPnl(a, t, g.world)
      .filter((s) => Math.round(s.pnl) !== 0)
      .sort((x, y) => dir * (x.pnl - y.pnl))
      .slice(0, 3)
      .map((s): [string, string] => [s.stock, wholePct(s.rate)]);
    return { change: pct(rate), amount: signed(pnl), rows };
  }
  const life = livingCosts(a);
  const date = g.world.calendar.dateOf(t.day);
  const [y, mo] = date.split('-').map(Number) as [number, number];
  const days = new Date(y, mo, 0).getDate();
  const paid = a.ledger.filter((e) => e.kind === 'salary' && e.day === t.day).reduce((s, e) => s + e.amount, 0);
  const salary = paid / 10_000;
  const rent = man(life.rent);
  const living = man(life.livingPerDay * days);
  // 폰의 잔액은 실제 현금과 같아야 하므로 그날 실제로 움직이는 돈(월급)만 줄에 넣는다.
  // 월세(매달 1일)·생활비(매일 아침)는 월급날 한꺼번에 빠지지 않는다. salary·rent·living은 이번 달 살림 값으로 따로 둔다.
  return {
    salary,
    rent,
    living,
    start: a.cash - paid,
    pay: [[0.6, '월급', salary]],
  };
}

/** 그날 나온 특별 장면: 그림 이름(Two·Car 판이면 붙인 이름)과 그때 넘긴 폰 화면 값. 결산 카드의 사진으로 다시 그린다 */
export interface MomentShot {
  scene: string;
  opt?: unknown;
}

/** 결산 카드에 쓰려고 남겨 두는 특별 장면 수 (결산 일기 7일보다 넉넉히) */
const SHOTS_KEEP = 30;

/** 특별 장면이 실제로 나왔다 (그날부터 7거래일 쉰다). shot은 그날 처음 나온 그림 (결산 카드 사진) */
export function markMoment(g: Game, m: Moment, day: number, shot?: MomentShot): void {
  g.moments ??= {};
  const fresh = shot && !g.momentShots?.[day];
  if (fresh) {
    const shots = { ...g.momentShots, [day]: shot };
    g.momentShots = Object.fromEntries(
      Object.entries(shots)
        .sort(([a], [b]) => Number(b) - Number(a))
        .slice(0, SHOTS_KEEP),
    );
  }
  if (g.moments[m] === day && !fresh) return;
  g.moments[m] = day;
  save(g);
}

/**
 * 결산 카드의 사진으로 다시 그릴 특별 장면의 폰 값. 장면은 결산(20:00) 전에 나와 그때의 계좌 등락·손익을 보여 주므로
 * 결산과는 그 뒤 애프터에서 움직인 만큼 다르다(빚이 있으면 그 배로). 기준은 같고(어제 결산 뒤로 내 돈이 늘거나 준 것) 잰 때만 다르다.
 * 한 장의 카드 안에서는 결산 값 하나로: 계좌 등락(change)·손익(amount)·담보 비율(ratio)을 그날 결산으로 바꾼다. 상한가 날의 change는 종목 등락이라 그대로.
 * 대박 날 작은 폰은 두 자리 등락이면 소수점을 뗀다(App.tsx specialPhone과 같게)
 */
export function settledPhone(m: Moment | undefined, opt: unknown, rec: Pick<DayRecord, 'pnl' | 'pnlRate' | 'credit'>): unknown {
  if (!opt || typeof opt !== 'object' || (m !== 'bigLoss' && m !== 'bigWin' && m !== 'marginCall')) return opt;
  const o = { ...(opt as Record<string, unknown>) };
  if (typeof o.change === 'string') {
    const c = pct(rec.pnlRate);
    o.change = m === 'bigWin' && /\d\d\./.test(c) ? c.replace(/(\d+)\.(\d)/, (_, i: string, d: string) => String(Number(i) + (Number(d) >= 5 ? 1 : 0))) : c;
  }
  if (typeof o.amount === 'string') o.amount = signed(rec.pnl);
  if (typeof o.ratio === 'string' && rec.credit && rec.credit.debt > 0) o.ratio = ratioText(rec.credit.ratio);
  return o;
}
