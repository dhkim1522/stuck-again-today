import { isEmployed } from '../employment.ts';
import { resolveRecoveryAtClose } from '../recovery.ts';
import { DAILY_LINES, RETIRED_DAILY_LINES, type DailyFlag, type DailyLineRule, type DailyLineScreen } from '../../data/dailyLines.ts';
import { LIFE_CARDS } from '../../data/lifeCards.ts';
import { CREDIT, DAILY_LINE_MEMORY } from '../../data/money.ts';
import { TIME } from '../../data/time.ts';
import { isDelisted } from '../delisting.ts';
import { todayConditions } from '../conditions.ts';
import { Rng } from '../rng.ts';
import { debtOf, forcedSales, marginRatio } from './credit.ts';
import { lifeFollowUp } from './lifeCards.ts';
import type { Account, DayRecord, GameWorld } from './state.ts';
import { portfolio } from './valuation.ts';

// 지난 기록 덜어 내기. 매일 사고파는 사람이면 3년에 1.5MB까지 커지므로(src/tools/save-size.ts) 오래된 것은 버린다.
// 덜어 내도 계좌는 똑같이 움직인다: 결산은 그날 장부만, 계좌 상태는 최근 며칠 결산만, 생활 카드는 쉬는 기간만큼만 본다.
// 화면도 이 안에서 본다: 내 정보 탭은 이번 달 장부와 최근 7일, 돌아왔을 때 요약은 최근 20거래일.
// (시험에서 덜어 내지 않은 계좌와 견주려고 바꿀 수 있는 객체로 둔다)
export const HISTORY = {
  /** 장부(ledger)와 결산(days)은 최근 이만큼의 거래일을 남긴다 (석 달 남짓) */
  keepDays: 70,
  /** 날마다 덜지 않고 이만큼 더 쌓이면 한꺼번에 덜어 낸다 (화면은 기록 길이가 바뀌면 저장한다) */
  trimEvery: 20,
};
/** 생활 카드는 가장 긴 쉬는 기간(cooldown)만큼 남긴다. 아직 고르지 않은 카드는 늘 남긴다 */
const CARD_KEEP_DAYS = Math.max(...LIFE_CARDS.map((c) => c.cooldown));

export interface LineSituation {
  /** 오늘 손익률 (%) */
  pnl: number;
  lossStreak: number;
  winStreak: number;
  flags: DailyFlag[];
  special: string[];
  weather: string;
  /** 오늘 매수·매도를 했나 (요약 화면은 없음 = 안 했음) */
  traded?: boolean;
}

function lineMatches(r: DailyLineRule, s: LineSituation): boolean {
  const w = r.when;
  if (w.pnlMin != null && s.pnl < w.pnlMin) return false;
  if (w.pnlMax != null && s.pnl >= w.pnlMax) return false;
  if (w.lossStreak != null && s.lossStreak < w.lossStreak) return false;
  if (w.winStreak != null && s.winStreak < w.winStreak) return false;
  if (w.flags && !w.flags.every((f) => s.flags.includes(f))) return false;
  if (w.traded != null && w.traded !== !!s.traded) return false;
  if (w.special && !w.special.some((d) => s.special.includes(d))) return false;
  if (w.weather && !w.weather.includes(s.weather)) return false;
  return true;
}

/** 우선순위가 큰 묶음부터 보고, 확률(날짜 시드)로 쓸지 정한다. 묶음 안에서는 최근에 쓴 문구를 뺀다 */
function pickFrom(rules: DailyLineRule[], seed: string, date: string, s: LineSituation, recent: string[]): { rule: string; line: string } {
  const cands = rules.filter((r) => lineMatches(r, s)).sort((a, b) => b.priority - a.priority);
  let rule = cands[cands.length - 1] ?? rules[rules.length - 1]!;
  for (const r of cands) {
    if (Rng.of(seed, 'line-rule', date, r.id).next() < r.chance) {
      rule = r;
      break;
    }
  }
  const fresh = rule.lines.filter((l) => !recent.includes(l));
  const list = fresh.length ? fresh : rule.lines;
  return { rule: rule.id, line: Rng.of(seed, 'line', date, rule.id).pick(list) };
}

/** 20시 결산의 한 줄. 요약 화면용 묶음(on)은 빼고 고른다 */
export function pickDailyLine(seed: string, date: string, s: LineSituation, recent: string[], rules: DailyLineRule[] = DAILY_LINES): { rule: string; line: string } {
  return pickFrom(rules.filter((r) => !r.on), seed, date, s, recent);
}

/** 요약 화면(주말, 돌아옴)의 한 줄. 그 화면의 묶음 중 맞는 것이 없으면 없음 */
export function pickScreenLine(
  on: DailyLineScreen,
  seed: string,
  date: string,
  s: LineSituation,
  recent: string[],
  rules: DailyLineRule[] = DAILY_LINES,
): { rule: string; line: string } | null {
  const mine = rules.filter((r) => r.on === on);
  if (!mine.some((r) => lineMatches(r, s))) return null;
  return pickFrom(mine, seed, date, s, recent);
}

export function closeDay(a: Account, world: GameWorld, day: number): void {
  const t = { day, minute: TIME.afterClose };
  for (const [stock, { qty, avg }] of Object.entries(a.holdings)) {
    if (!isDelisted(world.seed, stock, t)) continue;
    const pnl = -avg * qty;
    a.realized = (a.realized ?? 0) + pnl;
    delete a.holdings[stock];
    a.ledger.push({ ...t, kind: 'delisting', stock, qty, amount: 0, price: 0, pnl });
  }
  const md = world.day(day);
  const p = portfolio(a, world, t);
  const pnl = p.total - a.base - a.flow;
  const pnlRate = a.base > 0 ? pnl / a.base : 0;
  const trades = a.ledger.filter((e) => e.day === day && (e.kind === 'buy' || e.kind === 'sell'));

  const flags: DailyFlag[] = [];
  for (const h of p.holdings) {
    const s = md.stocks[h.stock];
    if (!s) continue;
    // 상·하한가로 마쳤나: 정규장 종가로 (증권 앱의 등락 기준과 같게)
    if (s.regularClose >= s.upper && !flags.includes('upperHeld')) flags.push('upperHeld');
    if (s.regularClose <= s.lower && !flags.includes('lowerHeld')) flags.push('lowerHeld');
  }
  for (const e of trades) {
    const close = md.stocks[e.stock!]?.close ?? e.price!;
    if (e.kind === 'sell' && close > e.price! * 1.03 && !flags.includes('soldThenRose')) flags.push('soldThenRose');
    if (e.kind === 'buy' && close < e.price! * 0.97 && !flags.includes('boughtThenFell')) flags.push('boughtThenFell');
  }
  const firstBuyToday = trades.some((e) => e.kind === 'buy') && !(a.firstBuyDay !== undefined && a.firstBuyDay < day);
  if (firstBuyToday) flags.push('firstBuy');
  if (p.holdings.length === 0) flags.push('noHoldings');
  else if (trades.length === 0) flags.push('noTrade');
  if (p.holdings.length && p.cash < p.total * 0.05) flags.push('allIn');
  if (p.cash < 0) flags.push('minusCash');
  // 신용: 오늘 반대매매를 당했나, 빌린 돈이 있나, 담보 부족인가(다음 거래일 08:00 반대매매)
  if (forcedSales(a, day).length) flags.push('marginCall');
  const severance = a.ledger.some((e) => e.day === day && e.kind === 'severance');
  if (severance) flags.push('severance');
  if (a.ledger.some((e) => e.day === day && e.kind === 'bonus')) flags.push('bonus');
  const debt = debtOf(a);
  const ratio = marginRatio(a, world, t);
  const interest = a.ledger.filter((e) => e.day === day && e.kind === 'interest').reduce((s, e) => s + (e.debt ?? 0), 0);
  if (debt > 0) flags.push('onCredit');
  if (debt > 0 && ratio < CREDIT.keepRatio) {
    flags.push('marginShort');
    a.credit!.short = day;
  }

  const prev = a.days[a.days.length - 1];
  const lossStreak = pnl < 0 ? (prev?.lossStreak ?? 0) + 1 : 0;
  const winStreak = pnl > 0 ? (prev?.winStreak ?? 0) + 1 : 0;

  const cond = todayConditions(world, t, { playerStartDay: a.startDay });
  const date = world.calendar.dateOf(day);
  const { rule, line } = pickDailyLine(
    a.seed,
    date,
    { pnl: pnlRate * 100, lossStreak, winStreak, flags, special: cond.special, weather: cond.weather, traded: trades.length > 0 },
    a.recentLines,
    // 위로금을 받은 날은 퇴근 때 직장을 떠났어도 그날 출근했다
    isEmployed(a) || severance ? DAILY_LINES : RETIRED_DAILY_LINES,
  );
  a.recentLines = [...a.recentLines, line].slice(-DAILY_LINE_MEMORY);
  const followUp = lifeFollowUp(a, day);

  a.days.push({
    day,
    date,
    before: a.base,
    total: p.total,
    cash: p.cash,
    cashFlow: a.flow,
    pnl,
    pnlRate,
    flags,
    lossStreak,
    winStreak,
    line,
    lineRule: rule,
    ...(followUp ? { lifeFollowUp: followUp } : {}),
    holdings: p.holdings.map((h) => {
      const s = md.stocks[h.stock]!;
      // 등락은 증권 앱과 같은 기준: 전날 정규장 종가 → 오늘 정규장 종가 (상한가면 딱 +30%, src/ui/market.ts refPrice). close는 평가에 쓰는 20:00 값
      return { stock: h.stock, qty: h.qty, close: s.close, change: s.regularClose / s.base - 1 };
    }),
    ...(debt > 0 || interest > 0 ? { credit: { debt, ratio: Number.isFinite(ratio) ? ratio : 0, interest, short: flags.includes('marginShort') } } : {}),
  });
  resolveRecoveryAtClose(a, date, t, p.total);
  a.base = p.total;
  a.flow = 0;
  trimHistory(a, day);
}

/** 그날 결산 뒤 오래된 기록을 덜어 낸다 (HISTORY). 기록이 trimEvery만큼 더 쌓였을 때만 */
function trimHistory(a: Account, day: number): void {
  if (a.days.length <= HISTORY.keepDays + HISTORY.trimEvery) return;
  const from = day - HISTORY.keepDays + 1;
  a.days = a.days.filter((d) => d.day >= from);
  // 옷값(상점 구매, 사흘의 옷 판매·되사기)과 상장폐지 정산, 희망퇴직 위로금은 같은 장의 오래된 일일 기록을 덜어 낸 뒤에도 장부에 남긴다.
  a.ledger = a.ledger.filter((e) => e.day >= from || e.wardrobeItem !== undefined || e.kind === 'delisting' || e.kind === 'severance');
  a.cards = a.cards.filter((c) => c.pending || (c.chosenDay ?? c.day) > day - CARD_KEEP_DAYS);
}

/** 20시 결산 (그날 기록). 아직 결산 전이면 없음 */
export function dailyRecord(a: Account, day: number): DayRecord | undefined {
  return a.days.find((d) => d.day === day);
}
