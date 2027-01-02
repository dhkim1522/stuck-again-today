// 집 규칙 시뮬레이션. 현행 시장·주문·급여·생활 카드·재기 규칙을 그대로 쓰고 집만 얹는다.
// npx tsx docs/game-2.0/home/sim.ts run <시작 번호> <판 수> <출력 json> [성향,...] [조건,...]
// npx tsx docs/game-2.0/home/sim.ts report <json...>
// 조건: nogap(집 없는 판이 세월 동안 모은 돈 없음), jeonse45(전세 월 45만 원)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { seededLifeMarketsV3 } from '../../../src/data/lifeMarkets.ts';
import { MONEY } from '../../../src/data/money.ts';
import { TIME } from '../../../src/data/time.ts';
import { carryLifeCardLog } from '../../../src/engine/account/lifeCardLog.ts';
import { scheduledCardStep } from '../../../src/engine/account/lifeCards.ts';
import { addFlow } from '../../../src/engine/account/state.ts';
import { chapterDeadline, LIFE_AGES } from '../../../src/engine/chapterLife.ts';
import { openChapterMarket } from '../../../src/engine/chapterMarket.ts';
import { advanceChapter, chooseChapterLife, createChapterProgress, startArrivedChapter, type ChapterProgress } from '../../../src/engine/chapterProgress.ts';
import { compareTime, type GameTime } from '../../../src/engine/clock.ts';
import { datingNow } from '../../../src/engine/datingNow.ts';
import { CHAPTER_TRADE_RULES, newAccount, portfolio, sell, sync, type Account, type GameWorld } from '../../../src/engine/player.ts';
import { canConfirmRecoveryClose } from '../../../src/engine/recovery.ts';
import { Rng } from '../../../src/engine/rng.ts';
import { chapterDayNews } from '../../../src/engine/shareholderStory.ts';
import { confirmAuditRecoveryClose, recoveryChapterStats, recoveryEveningResponse, type RecoveryAudit } from '../../../src/tools/balance-audit-engine-recovery.ts';
import { openingResponse, responseStats, type ResponseState } from '../../../src/tools/balance-audit-response.ts';
import { chooseAuditCard, endAuditStories, nextStory, payForBlindDate, playStory, type StoryState } from '../../../src/tools/balance-audit-stories.ts';
import { dayQuotes, startStrategy, TRADE_MINUTES, tradeStrategy, type Strategy, type StrategyState } from '../../../src/tools/balance-audit-strategies.ts';
import { gapSaving, HOME, homePrice, loanBalance, loanFor, loanPayment, type HomeLoan } from './model.ts';

const STRATEGIES = ['cash', 'diversified', 'concentrated', 'contrarian'] as const;
const REPORTED = [...STRATEGIES, 'chase'] as const;
/** rent 월세 유지, jeonse 전세 유지, buy 전세를 거쳐 첫 집을 사고 지킴, flip 산 집이 45세에 2억 원을 넘으면 팔고 전세로 감 */
const POLICIES = ['rent', 'jeonse', 'buy', 'flip'] as const;
type Policy = typeof POLICIES[number];
/** 집 이야기가 차지하는 카드. 새 판에서는 전세·첫 집 카드가 대신한다 */
const REPLACED = /^(household-renewal|lease-)/;
const FORKS = ['move-tworoom', 'buy-car'];
const DECIDE = 19 * 60 + 30;
const SELL = 14 * 60;

interface House { deposit: number; loan?: HomeLoan; owned: boolean; contract: boolean }
interface Part { start: number; end: number; net: number; big: number; days: number; negative: number; grace: number; bankrupt: number; forced: number }
interface Run {
  strategy: Strategy; policy: Policy; seed: string; progress: ChapterProgress; trade: StrategyState; stories: StoryState;
  response: ResponseState; recovery: RecoveryAudit; house: House; plan?: ReturnType<typeof nextStory>; dirty: boolean; parts: Part[]; part: Part;
  log: { jeonse?: number; sold?: boolean; signed?: boolean; signCash?: number; bought?: number; forfeited?: boolean; closingCash?: number; november?: number; december?: number };
}
const month = (date: string) => date.slice(0, 7);
const newPart = (start: number): Part => ({ start, end: 0, net: 0, big: 0, days: 0, negative: 0, grace: 0, bankrupt: 0, forced: 0 });

function equity(run: Run, age: number, date: string) {
  const { house } = run;
  return house.deposit + (house.owned ? homePrice(run.seed, age) - (house.loan ? loanBalance(house.loan, month(date)) : 0) : 0);
}

function accountFor(market: ChapterProgress['market'], world: GameWorld, age: number, cash: number, before?: Account, ids: readonly string[] = []) {
  const account = newAccount(world, market.entryDate);
  account.cash = account.base = cash;
  account.lifeEventAge = age;
  account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
  // 투룸·차 갈림길은 이 비교에서 열지 않는다
  account.forks = FORKS.map(id => ({ id, day: account.startDay, pending: false, choice: 'no' as const, askAfter: 999_999_999 }));
  if (before) {
    account.retired = age === 67;
    account.watch = [...before.watch];
    carryLifeCardLog(before, account, world.calendar, datingNow(ids));
  } else account.firstDayDinner = account.firstWeekStories = true;
  return account;
}

/** 현금이 모자라면 큰 종목부터 팔아 need를 마련한다 */
function raise(account: Account, world: GameWorld, at: GameTime, need: number) {
  for (const h of portfolio(account, world, at).holdings.sort((a, b) => b.value - a.value)) {
    if (account.cash >= need) break;
    sell(account, world, at, h.stock, Math.min(h.qty, Math.ceil((need - account.cash) / h.price)), CHAPTER_TRADE_RULES);
  }
  return account.cash >= need;
}
const pay = (account: Account, at: GameTime, amount: number, note: string) => addFlow(account, { ...at, kind: 'card', card: 'home', amount, note });

function houseStep(run: Run, world: GameWorld, at: GameTime, date: string) {
  const { account, age } = run.progress;
  const { house, policy, log } = run;
  const md = date.slice(5);
  const liquid = () => portfolio(account, world, at).total;
  if (age === 35) {
    if (md >= '11-10' && log.november === undefined) log.november = liquid();
    if (md >= '12-28' && log.december === undefined) log.december = liquid();
  }
  // 전세: 29세 11월 중순부터, 못 한 판은 35세 4월
  const window = age === 29 ? md >= '11-26' && md <= '12-31' : age === 35 && md >= '04-12' && md <= '05-14';
  if (policy !== 'rent' && window && !house.owned && !house.deposit && !account.recovery!.events.some(e => e.kind === 'bankrupt')) {
    const cost = HOME.jeonse.deposit + HOME.jeonse.moving;
    if (liquid() >= cost + HOME.leftover && raise(account, world, at, cost)) {
      pay(account, at, -cost, '전세 보증금과 이사비');
      house.deposit = HOME.jeonse.deposit;
      log.jeonse ??= age;
    }
  }
  if ((policy === 'buy' || policy === 'flip') && !house.owned && !log.sold) {
    if (age === 35 && md >= '11-10' && log.signed === undefined) {
      log.signed = liquid() + house.deposit >= 26_000_000 && raise(account, world, at, HOME.first.contract);
      log.signCash = liquid();
      if (log.signed) { pay(account, at, -HOME.first.contract, '계약금'); house.contract = true; }
    } else if (age === 35 && md >= '12-28' && house.contract) {
      const rest = HOME.first.down - HOME.first.contract - house.deposit;
      log.closingCash = liquid();
      house.contract = false;
      if (liquid() >= rest && raise(account, world, at, rest)) {
        pay(account, at, -rest, '잔금');
        house.deposit = 0;
        house.owned = true;
        house.loan = { principal: HOME.first.price - HOME.first.down, month: month(date) };
        log.bought = 35;
      } else log.forfeited = true;
    } else if (age === 45 && md >= '04-14' && md <= '05-16') {
      const price = homePrice(run.seed, 45);
      const down = price - loanFor(price);
      const rest = down - house.deposit;
      if (liquid() >= rest + HOME.leftover && raise(account, world, at, rest)) {
        pay(account, at, -rest, '45세 집');
        house.deposit = 0;
        house.owned = true;
        house.loan = { principal: price - down, month: month(date) };
        log.bought = 45;
      }
    }
  }
}

/** 유예의 마지막 확인 전에 집이나 보증금을 돈으로 바꾼다 */
function forcedSale(run: Run, at: GameTime, date: string) {
  const { account, age } = run.progress;
  const { house } = run;
  if (!house.owned && !house.deposit) return;
  const price = house.owned ? homePrice(run.seed, age) : 0;
  const value = house.deposit + (house.owned
    ? Math.max(0, price * (1 - HOME.forcedDiscount) - (house.loan ? loanBalance(house.loan, month(date)) : 0)) : 0);
  pay(account, at, Math.max(0, Math.round(value) - HOME.sellMoving), '집을 내놓음');
  run.house = { deposit: 0, owned: false, contract: false };
  run.part.forced++;
}

function monthly(run: Run, date: string, flags: Set<string>) {
  const { house } = run;
  if (house.owned) return house.loan && month(date) <= HOME.lastPayment ? loanPayment(house.loan) : HOME.paidOffMonthly;
  return house.deposit ? (flags.has('jeonse45') ? 450_000 : HOME.jeonse.monthly) : MONEY.rent;
}

function playDay(run: Run, world: GameWorld, day: number, date: string, deadline: GameTime, stocks: ReturnType<GameWorld['listedOn']>,
  quotes: ReturnType<typeof dayQuotes>, flags: Set<string>) {
  const { account, chapter, age } = run.progress;
  const rng = (key: string, time: number | string = '') => Rng.of('home/' + run.seed, key === 'trade' ? run.strategy : 'cash', age, key, time);
  const step = (at: GameTime) => {
    sync(account, world, at);
    const day = account.days.at(-1);
    // 집이나 보증금이 있으면 움직이는 돈이 −200만 원이 될 때까지는 유예를 시작하거나 세지 않는다
    const housed = (run.house.owned || run.house.deposit > 0) && (day?.total ?? 0) > -HOME.crisisLine;
    if (at.day < deadline.day && !housed && canConfirmRecoveryClose(account, at)) {
      const r = account.recovery!;
      if (r.phase === 'grace' && (r.remaining ?? 9) <= 1) forcedSale(run, at, date);
      confirmAuditRecoveryClose(account, world, at, run.recovery);
    }
  };
  const wake = { day, minute: TIME.wakeMinute };
  sync(account, world, wake);
  for (const e of account.ledger.slice(-12)) {
    if (e.day === day && e.kind === 'rent' && e.note === undefined) {
      const diff = -e.amount - monthly(run, date, flags);
      e.note = 'seen';
      if (diff) addFlow(account, { ...e, amount: diff, note: 'home' });
    }
  }
  if (run.stories.pendingWeekendPay) { payForBlindDate(account, run.stories.pendingWeekendPay); delete run.stories.pendingWeekendPay; }

  const bed = day === deadline.day ? deadline.minute : 22 * 60;
  const tradeRng = day >= run.trade.nextTrade ? rng('trade', day) : undefined;
  const actions = [
    { minute: scheduledCardStep(account, world, day).minute, kind: 'card' },
    { minute: tradeRng ? TRADE_MINUTES[tradeRng.int(0, TRADE_MINUTES.length - 1)]! : Infinity, kind: 'trade' },
    { minute: SELL, kind: 'home' },
    ...(Object.keys(account.holdings).length ? [{ minute: TIME.preOpen, kind: 'response' }] : []),
    ...(bed > TIME.afterClose ? [{ minute: TIME.afterClose, kind: 'close' }] : []),
    { minute: bed, kind: 'bed' },
  ].filter(a => a.minute <= bed).sort((a, b) => a.minute - b.minute);
  let at: GameTime = wake;
  let sold = false;
  for (const action of actions) {
    for (;;) {
      if (run.dirty) { run.plan = nextStory(account, world, run.stories, deadline, at); run.dirty = false; }
      const story = run.plan;
      if (!story || story.at.day !== day || story.at.minute > action.minute || at.day !== day) break;
      if (REPLACED.test(story.entry.window.step)) { run.stories.offered.add(story.key); run.dirty = true; continue; }
      const from = compareTime(story.at, at) < 0 ? at : story.at;
      step(from);
      const result = playStory(account, world, run.stories, deadline, { ...story, at: from }, chapter, false, rng('story', story.key));
      run.dirty = true;
      at = result?.to ?? from;
      if (at.day === day && compareTime(at, from) > 0) step(at);
    }
    if (at.day !== day) break;
    if (action.minute < at.minute && action.kind !== 'card') {
      if (action.kind === 'trade') run.trade.nextTrade = day + 1;
      if (action.kind !== 'home') continue;
    }
    at = { day, minute: Math.max(at.minute, action.minute) };
    step(at);
    if (action.kind === 'card') {
      const shown = account.cards.at(-1);
      if (shown?.day === day && shown.pending) {
        const to = chooseAuditCard(account, world, run.stories, shown, at, chapter, false, rng('card', shown.key), deadline);
        run.dirty ||= day === account.startDay;
        if (to?.day === day) { at = to; step(at); }
      }
    } else if (action.kind === 'response') {
      if (account.cash < 0 && openingResponse(account, world, at, run.response)?.orders) sold = true;
    } else if (action.kind === 'home') {
      if (at.minute < DECIDE) houseStep(run, world, at, date);
    } else if (action.kind === 'trade') {
      // 계약한 판은 잔금만큼 주식에 넣지 않고 기다리지 않는다. 사고파는 습관은 그대로 둔다
      if (sold || account.cash < 0) { run.trade.nextTrade = day + 1; continue; }
      tradeStrategy(run.strategy, run.trade, tradeRng!, account, world, at, stocks, quotes(at.minute));
    }
  }
  if (account.at.day === day && account.at.minute < TIME.afterClose) step({ day, minute: TIME.afterClose });
  if (at.day === day) recoveryEveningResponse(account, world, { day, minute: Math.max(at.minute, bed) }, deadline, run.response);
  const record = account.days.at(-1)!;
  run.part.days++;
  run.part.big += Number(Math.abs(record.pnlRate) >= 0.07);
  run.part.negative += Number(record.cash < 0);
}

function simulate(seed: string, strategies: readonly Strategy[], flags: Set<string>) {
  const markets = seededLifeMarketsV3(seed);
  let runs: Run[] = [];
  for (const [index, age] of LIFE_AGES.entries()) {
    const market = markets[index]!;
    const opened = openChapterMarket(market);
    const { world, entryDay } = opened;
    const dateOf = world.calendar.dateOf.bind(world.calendar);
    const dates: string[] = [];
    world.calendar.dateOf = day => dates[day] ??= dateOf(day);
    const storyAt = world.storyAt.bind(world);
    const snapshots: ReturnType<typeof storyAt>[] = [];
    world.storyAt = day => snapshots[day] ??= storyAt(day);
    const deadline = chapterDeadline(world.calendar, entryDay);
    const allocate = (strategy: Strategy) => startStrategy(strategy, Rng.of('home/' + seed, 'cash', age, 'allocation'),
      world.listedOn(market.entryDate), entryDay);
    if (!index) {
      runs = strategies.flatMap(strategy => POLICIES.map(policy => {
        const account = accountFor(market, world, age, MONEY.startCash);
        const progress = createChapterProgress(`${strategy}/${policy}/${seed}`, { market, age, target: 0 }, account);
        progress.facts = [];
        return { strategy, policy, seed, progress, trade: allocate(strategy), stories: { ids: [], facts: [], offered: new Set<string>() },
          response: { policy: 'sell' as const, stats: responseStats(), insolventDays: 0, noOrderStreak: 0 },
          recovery: { chapter: recoveryChapterStats(), qualifyingSinceEntry: 0 },
          house: { deposit: 0, owned: false, contract: false }, dirty: true, parts: [], part: newPart(MONEY.startCash), log: {} };
      }));
    } else {
      for (const run of runs) {
        const before = run.progress;
        const arrival = chooseChapterLife(before, { id: 'years-pass', cost: 0 }, cash => ({ ...opened,
          account: accountFor(market, world, age, cash, before.account, run.stories.ids), market, age, target: 0 }));
        if (!arrival.ok) throw new Error(arrival.reason);
        const started = startArrivedChapter(arrival.next);
        if (!started.ok) throw new Error(started.reason);
        run.progress = started.next;
        run.stories.offered = new Set();
        run.dirty = true;
        run.recovery = { chapter: recoveryChapterStats(), qualifyingSinceEntry: 0 };
        run.trade = allocate(run.strategy);
        // 첫 아침에 세월 동안 모은 돈을 연다. 집을 산 판은 같은 금액이 대출 원금으로 갚혔다
        const saved = run.house.owned || flags.has('nogap') ? 0 : gapSaving(age);
        if (saved) {
          sync(run.progress.account, world, { day: entryDay, minute: TIME.wakeMinute });
          pay(run.progress.account, run.progress.account.at, saved, '세월 통장');
        }
        // 비싸게 판 집. 판 돈에서 전세 보증금을 내고 남은 돈이 현금이 된다
        if (age === 45 && run.policy === 'flip' && run.house.owned && homePrice(run.seed, 45) >= 200_000_000) {
          sync(run.progress.account, world, { day: entryDay, minute: TIME.wakeMinute });
          const left = equity(run, age, market.entryDate) - HOME.sellMoving - HOME.jeonse.deposit;
          pay(run.progress.account, run.progress.account.at, left, '집을 팔고 전세로');
          run.house = { deposit: HOME.jeonse.deposit, owned: false, contract: false };
          run.log.sold = true;
        }
        run.part = newPart(run.progress.startCash + saved);
      }
    }
    for (let day = entryDay; day <= deadline.day; day++) {
      const date = world.calendar.dateOf(day);
      const stocks = world.listedOn(date);
      const quotes = dayQuotes(world, stocks, chapterDayNews(world, day), day);
      for (const run of runs) playDay(run, world, day, date, deadline, stocks, quotes, flags);
    }
    for (const run of runs) {
      endAuditStories(run.progress.account, world, run.stories, run.progress.chapter, deadline);
      const events = run.progress.account.recovery!.events.filter(e => e.age === age);
      const result = advanceChapter({ ...run.progress, facts: run.stories.facts }, opened, deadline);
      if (!result.ok || result.next.phase !== 'choice') throw new Error('settle ' + JSON.stringify(result).slice(0, 300));
      run.progress = result.next;
      run.part.end = run.progress.account.cash;
      run.part.net = run.part.end + equity(run, age, result.next.settlement.date);
      run.part.grace = events.filter(e => e.kind === 'grace').length;
      run.part.bankrupt = events.filter(e => e.kind === 'bankrupt').length;
      run.parts.push(run.part);
    }
  }
  return runs.map(({ strategy, policy, parts, log, house }) => ({ seed, strategy, policy, parts, log, owned: house.owned,
    prices: [45, 55, 67].map(age => homePrice(seed, age)) }));
}
type Result = ReturnType<typeof simulate>[number];

const quantile = (values: number[], p: number) => {
  const v = [...values].sort((a, b) => a - b);
  const i = (v.length - 1) * p;
  return v.length ? v[Math.floor(i)]! + (v[Math.ceil(i)]! - v[Math.floor(i)]!) * (i % 1) : NaN;
};
const man = (n: number) => Math.round(n / 10_000);
const mid = (values: number[]) => man(quantile(values, 0.5));
const range = (values: number[]) => `${mid(values)} (${man(quantile(values, 0.25))}~${man(quantile(values, 0.75))})`;

function report(results: Result[]) {
  const seeds = new Set(results.map(r => r.seed)).size;
  console.log(`시장 ${seeds}개, ${results.length}판`);
  const rows = [], versus = [], safety = [], home = [];
  const paths = Array.from({ length: 20_000 }, (_, i) => [45, 55, 67].map(age => homePrice('path/' + i, age)));
  const wide = [], flips = [];
  for (const strategy of REPORTED) {
    const of = (policy: Policy) => results.filter(r => r.strategy === strategy && r.policy === policy);
    if (!of('rent').length) continue;
    const base = new Map(of('rent').map(r => [r.seed, r]));
    for (const policy of POLICIES) {
      const list = of(policy);
      if (!list.length) continue;
      rows.push({ strategy, policy, ...Object.fromEntries(LIFE_AGES.map((age, i) => [age, range(list.map(r => r.parts[i]!.net))])) });
      const total = (key: 'grace' | 'bankrupt' | 'forced') => list.filter(r => r.parts.some(p => p[key])).length;
      safety.push({ strategy, policy, n: list.length, 유예: total('grace'), 집처분: total('forced'), 파산: total('bankrupt'),
        ...Object.fromEntries(LIFE_AGES.map((age, i) => ['7%날_' + age, (list.reduce((s, r) => s + r.parts[i]!.big, 0) / list.length).toFixed(1)])),
        부족일: (list.reduce((s, r) => s + r.parts.reduce((x, p) => x + p.negative, 0), 0) / list.length).toFixed(1) });
      if (policy === 'rent') continue;
      const picks = policy === 'flip' ? [['45 매도', list.filter(r => r.log.sold)]] as const : policy === 'buy' ? [['35 구입', list.filter(r => r.log.bought === 35)], ['45 구입', list.filter(r => r.log.bought === 45)]] as const
        : [['전세', list.filter(r => r.log.jeonse)]] as const;
      for (const [name, group] of picks) {
        if (!group.length) continue;
        const diff = (i: number) => group.map(r => r.parts[i]!.net - base.get(r.seed)!.parts[i]!.net);
        versus.push({ strategy, name, n: group.length, ...Object.fromEntries([1, 2, 3, 4].flatMap(i => [
          [`${LIFE_AGES[i]} 차이`, range(diff(i))], [`${LIFE_AGES[i]} 이김`, Math.round(100 * diff(i).filter(d => d > 0).length / group.length) + '%']])) });
      }
    }
    // 집값은 시장과 따로 정해지므로, 집을 끝까지 지킨 35세 구입 판의 집값만 2만 갈래로 바꿔 표본의 운을 줄인다
    const kept = of('buy').filter(r => r.log.bought === 35 && r.owned);
    if (kept.length) wide.push({ strategy, n: kept.length, ...Object.fromEntries([2, 3, 4].flatMap(i => {
      const gaps = kept.map(r => r.parts[i]!.net - r.prices[i - 2]! - base.get(r.seed)!.parts[i]!.net);
      const wins = gaps.map(gap => paths.filter(p => p[i - 2]! + gap > 0).length / paths.length);
      const mean = wins.reduce((a, b) => a + b, 0) / wins.length;
      const error = Math.sqrt(wins.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, wins.length - 1) / wins.length);
      const all = gaps.flatMap(gap => paths.slice(0, 2000).map(p => p[i - 2]! + gap));
      return [[LIFE_AGES[i] + ' 이김', `${Math.round(100 * mean)}% ±${Math.round(196 * error)}`], [LIFE_AGES[i] + ' 차이', range(all)]];
    })) });
    const sold = of('flip').filter(r => r.log.sold);
    const held = new Map(of('buy').map(r => [r.seed, r]));
    if (sold.length) flips.push({ strategy, n: sold.length, ...Object.fromEntries([3, 4].flatMap(i => {
      const diff = sold.map(r => r.parts[i]!.net - held.get(r.seed)!.parts[i]!.net);
      return [[`${LIFE_AGES[i]} 차이`, range(diff)], [`${LIFE_AGES[i]} 판 쪽이 이김`, Math.round(100 * diff.filter(d => d > 0).length / diff.length) + '%']];
    })) });
    const jeonse = of('jeonse'), buy = of('buy');
    const logged = (key: 'november' | 'december') => range(buy.flatMap(r => r.log[key] === undefined ? [] : [r.log[key]! + (r.log.jeonse ? HOME.jeonse.deposit : 0) +
      (key === 'december' && r.log.signed ? HOME.first.contract : 0)]));
    const plain = of('rent').flatMap(r => r.log.december ?? []);
    home.push({ strategy, '월세 판 12월': range(plain), '월세 판 3000 이상': plain.filter(v => v >= HOME.first.down).length, 전세29: jeonse.filter(r => r.log.jeonse === 29).length, 전세35: jeonse.filter(r => r.log.jeonse === 35).length,
      계약: buy.filter(r => r.log.signed).length, 구입35: buy.filter(r => r.log.bought === 35).length, 계약금잃음: buy.filter(r => r.log.forfeited).length,
      구입45: buy.filter(r => r.log.bought === 45).length, '35세 11월': logged('november'), '12월(보증금·계약금 포함)': logged('december'),
      '월세 판 35세 1억 이상': of('rent').filter(r => r.parts[1]!.net >= 100_000_000).length, n: buy.length });
  }
  console.log('나이별 마지막 순자산(만 원, 중앙값과 25~75%)'); console.table(rows);
  console.log('같은 시장의 월세 판과 비교'); console.table(versus);
  console.log('35세 구입과 월세의 차이, 집값 2만 갈래(±는 시장 표본의 95% 오차)'); console.table(wide);
  console.log('45세에 2억 원 이상이라 판 판과 계속 지킨 판'); console.table(flips);
  console.log('안전'); console.table(safety);
  console.log('집'); console.table(home);
  const price = [...new Map(results.map(r => [r.seed, r.prices])).values()];
  console.log('집값', [0, 1, 2].map(i => range(price.map(p => p[i]!))).join(' / '));
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'run') {
  const [from, count, output, list, options] = args;
  const strategies = (list ? list.split(',') : [...STRATEGIES]) as Strategy[];
  const flags = new Set((options ?? '').split(',').filter(Boolean));
  const results: Result[] = [];
  const began = performance.now();
  for (let i = Number(from); i < Number(from) + Number(count); i++) {
    results.push(...simulate(createHash('md5').update('home-rules/' + i).digest('hex'), strategies, flags));
  }
  writeFileSync(output!, JSON.stringify(results));
  console.log(`${results.length}판 ${((performance.now() - began) / 1000).toFixed(0)}초`);
} else if (mode === 'report') report(args.flatMap(file => JSON.parse(readFileSync(file, 'utf8')) as Result[]));
