// 돌아왔을 때와 주말 요약. 지난 소식은 요약에서 선택해 본다.
// 게임을 한 시간(게임 시간) 넘게 닫아 두었다 열거나, 잠자는 사이 주말·공휴일을 건너뛰면 보여 준다.
// 두 경우는 같은 화면이고 담는 것만 다르다.
//   주말: 장이 쉬었으니 자산 대신 쉰 날 동안 나간 돈, 내 보유 종목과 관련된 소식.
//   돌아옴: 비운 날만큼 장이 돌았으니 자산 변화와 크게 움직인 내 종목.

import type { DailyFlag } from '../data/dailyLines.ts';
import { eventArtFor } from '../data/eventArt.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { LUNCH_BET_CARD } from '../data/stories/lunchBet.ts';
import { THREE_DAYS_DAWN_CARD, THREE_DAYS_OUTFIT_CARD } from '../engine/threeDays.ts';
import { MONEY } from '../data/money.ts';
import { TIME } from '../data/time.ts';
import type { WeekendPlace } from '../data/weekend.ts';
import type { RaceResult } from '../data/weekendRace.ts';
import { BUNDLE_CARD_LIST } from '../data/lifeStoryBundle.ts';
import { isShownFactText } from '../data/stories/index.ts';
import { EARLY_RETIREMENT_COPY } from '../data/stories/earlyRetirement.ts';
import { isBundleStep, isStoryAppointment } from '../engine/lifeStoryBundle.ts';
import { bundleMissedFacts, storyWeekendResult } from './lifeStoryBundle.ts';
import { missedCareerFact } from './careerStory.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { WEEKDAY_NAMES, dateToEpochDay, epochDayToDate, weekday } from '../engine/calendar.ts';
import type { OngoingStory } from '../engine/conditions.ts';
import { cardText, conditionsFor, pickScreenLine, pickScreenLineV3, portfolio, type Account, type GameWorld, type LineSituation } from '../engine/player.ts';
import { quietAfterBigEvent } from '../engine/quietDays.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import type { LineFact } from '../data/dailyLinesV3.ts';
import { dateLabel, won } from './format.ts';
import { world as legacyWorld, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { publishedDayNews } from './marketNews.ts';
import { recentNews, type NewsEntry } from './news.ts';
import { detailedNewsAffectsStock } from './newsImpact.ts';

/** 이만큼(게임 분) 넘게 비웠으면 요약을 보여 준다 */
export const AWAY_MINUTES = 60;
/** 너무 오래 비웠으면 최근 이만큼의 거래일만 훑는다 */
const MAX_DAYS = 20;

export interface Away {
  /** 마지막으로 본 때와 그때 총자산 */
  from: GameTime;
  fromTotal: number;
  /** 주말을 건너뛰고 일어난 아침인가 (요약의 딱지가 달라진다) */
  weekend?: boolean;
  weekendPlace?: WeekendPlace;
  race?: RaceResult;
  /** 새 판에서 닫아 둔 동안 시간이 흘렀다: 그때 판의 기록(life.facts) 수. 그 뒤에 놓친 이야기 카드를 고르지 못한 일로 묶는다 */
  factsFrom?: number;
}

/** 장소를 고른 뒤 다시 열면, 다음 거래일에 한해 주말 요약을 복원한다. */
export function weekendAwayFor(game: Game, to: GameTime): Away | undefined {
  const visit = game.weekendVisit;
  if (visit && to.day === visit.from.day + 1) return { ...visit, weekend: true };
}

export function isAway(from: GameTime, to: GameTime): boolean {
  return to.day > from.day || to.minute - from.minute > AWAY_MINUTES;
}

/** from 뒤로 to까지 나온 소식 (오래된 것부터) */
export function newsSince(from: GameTime, to: GameTime, world = legacyWorld): NewsEntry[] {
  if (compareTime(to, from) <= 0) return [];
  const out: NewsEntry[] = [];
  const fromDate = world.calendar.dateOf(from.day);
  for (let n = Math.max(from.day, to.day - MAX_DAYS); n <= to.day; n++) {
    for (const item of publishedDayNews(world, n, n === to.day ? to.minute : Infinity)) {
      const after = n > from.day ? true : item.date === fromDate && item.minute > from.minute;
      if (after) out.push({ item, day: n });
    }
  }
  const real = (e: NewsEntry) => dateToEpochDay(e.item.date) * 1440 + e.item.minute;
  return out.sort((a, b) => real(a) - real(b));
}

export interface BackSummary {
  /** 지난 소식 카드 (많아야 다섯) */
  cards: NewsEntry[];
  /** "6월 15일 월 · 사흘 만에" 의 뒷부분 */
  gap: string;
  /** 주말인가 (장이 쉰 날이 있다) */
  weekend: boolean;
  weekdayClosure: boolean;
  weekendPlace?: WeekendPlace;
  /** 새 이야기의 주말 약속처럼 판마다 결과 문장이 다른 장소. 없으면 장소의 기본 문장을 쓴다. */
  weekendResult?: string;
  race?: RaceResult;
  cash: number;
  /** 딱지 옆 때: 돌아옴은 "6월 16일 화 · 나흘 만에", 주말은 쉰 날들 "6월 13일 토 ~ 14일 일" */
  when: string;
  before: number;
  after: number;
  /** 주말: 쉰 날 동안 나간 돈 (0 이하)과 그 내역 "생활비 이틀 · 축의금" */
  spent: number;
  spentDetail: string;
  /** 돌아옴: 크게 움직인 내 종목 */
  movers: { stock: string; change: number; pnl?: number }[];
  /** 주말: 내 보유 종목과 관련된 소식 */
  watch: { stock: string; why: string; entry: NewsEntry }[];
  happened: ({ tag: string; kind: 'life'; text: string } | { kind: 'news'; entry: NewsEntry })[];
  /** 새 판: 비운 사이 고르지 못하고 지나간 카드 (passedChoices). 예전 판은 늘 비어 있다 */
  passed: string[];
  /** 보유·관심 종목에 남은 이야기에서 이미 공개된 소식 하나 */
  ongoing: BackStory | null;
  /** 맨 아래 한 줄 (dailyLines.ts의 on 묶음). 그 화면의 묶음이 없거나 맞는 것이 없으면 없음 */
  line: string | null;
  /** 깨어난 거래일의 요일 ("월") */
  nextDay: string;
  /** 버튼: "하루 시작하기", 주말은 그 요일로 "월요일 시작하기" */
  ok: string;
}

interface BackStory {
  text: string;
  entry?: NewsEntry;
}

const KOREAN_DAYS = ['', '하루', '이틀', '사흘', '나흘', '닷새', '엿새', '이레'];
const daysText = (n: number) => KOREAN_DAYS[n] ?? `${n}일`;

function gapText(from: GameTime, to: GameTime, world: GameWorld): string {
  const days = dateToEpochDay(world.calendar.dateOf(to.day)) - dateToEpochDay(world.calendar.dateOf(from.day));
  if (days <= 0) return `${Math.max(1, Math.round((to.minute - from.minute) / 60))}시간 만에`;
  return `${daysText(days)} 만에`;
}

/** 장이 쉰 날들 (epoch day): 잠든 거래일 다음 날부터 깨어난 거래일 전날까지 */
function closedDays(from: GameTime, to: GameTime, world: GameWorld): number[] {
  const out: number[] = [];
  const last = dateToEpochDay(world.calendar.dateOf(to.day));
  for (let d = dateToEpochDay(world.calendar.dateOf(from.day)) + 1; d < last; d++) out.push(d);
  return out;
}

/** "6월 13일(토) ~ 14일(일)" (달이 바뀌면 뒤에도 달을 쓴다) */
function rangeText(days: number[]): string {
  const first = epochDayToDate(days[0]!);
  const last = epochDayToDate(days[days.length - 1]!);
  if (days.length === 1) return dateLabel(first);
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${dateLabel(first)} ~ ${sameMonth ? dateLabel(last).replace(/^\d+월 /, '') : dateLabel(last)}`;
}

/** 소식 제목 앞에 붙은 종목 이름을 뗀다 ("별빛엔터, 열애 인정" → "열애 인정") */
function whyText(stock: string, title: string): string {
  const prefix = `${stockOf(stock).name},`;
  if (!title.startsWith(prefix)) return title;
  return title.slice(prefix.length).trimStart() || title;
}

export function ongoingHeadline(a: Account, stories: OngoingStory[], missed: NewsEntry[], to: GameTime, world: GameWorld): BackStory | null {
  const held = new Set(Object.keys(a.holdings));
  const watch = new Set(a.watch);
  if (!held.size && !watch.size) return null;
  const scoped = new Set(stories.filter(s => !s.stock).map(s => s.story));
  const recent = scoped.size ? recentNews(to, undefined, world).flatMap(group => group.items) : undefined;
  const scopedArticles = new Map<string, NewsEntry>();
  for (const entry of [...missed].reverse().concat(recent ?? [])) {
    const { story, impact } = entry.item;
    if (impact && scoped.has(story) && !scopedArticles.has(story)) scopedArticles.set(story, entry);
  }
  const relevant = stories.flatMap(story => {
    const impact = scopedArticles.get(story.story)?.item.impact;
    const matches = (stock: string) => impact ? detailedNewsAffectsStock(impact, stockOf(stock)) : story.stock === stock;
    const owned = [...held].find(matches);
    const stock = owned ?? [...watch].find(matches);
    return stock ? [{ ...story, stock, owned: !!owned }] : [];
  });
  if (!relevant.length) return null;

  // 보유 종목을 먼저 살피고, 같은 범위 안에서는 실제로 가장 최근에 나온 제목을 쓴다.
  const owned = relevant.filter(s => s.owned);
  const candidates = owned.length ? owned : relevant;
  const ids = new Set(candidates.map(s => s.story));
  for (let i = missed.length - 1; i >= 0; i--) {
    const entry = missed[i]!;
    if (ids.has(entry.item.story)) return { text: entry.item.title, entry };
  }
  const latest = (recent ?? recentNews(to, undefined, world).flatMap(group => group.items)).find(e => ids.has(e.item.story));
  if (latest) return { text: latest.item.title, entry: latest };

  // 최근 기록 밖이면 공개된 제목을 대신 만들어 내지 않고 종목만 알린다.
  const story = candidates.sort((a, b) => b.startedOn.localeCompare(a.startedOn))[0]!;
  return { text: `${stockOf(story.stock).name} 관련 소식` };
}

/**
 * 새 판(life-v3): 비운 사이(away.from 뒤로 to까지) 고르지 못하고 지나간 카드. 나온 순서대로.
 * 생활 카드는 제목과 그 카드로 오간 돈("대학 동기 민수의 결혼식 -50,000원"), 이야기 카드는 판에 남는 놓침 기록의 문장.
 * 이야기 카드는 닫아 둔 동안 시간이 흐른 복귀(away.factsFrom)에서만 센다. 예전 판은 늘 빈 목록이다
 */
export function passedChoices(game: Game, away: Away, to: GameTime): { text: string; card?: string; fact?: string }[] {
  if (!game.life || !isNewStoryMarket(game.world.calendar)) return [];
  const inGap = (t: GameTime) => compareTime(t, away.from) > 0 && compareTime(t, to) <= 0;
  const a = game.account;
  const cards = a.cards
    .filter(card => card.missed && inGap(card) && lifeCardById(card.card, true))
    .sort(compareTime)
    .map(card => {
      const title = cardText(card, id => stockOf(id).name, true).title.trim();
      const paid = a.ledger.reduce((sum, e) => e.kind === 'card' && e.card === card.card && inGap(e) ? sum + e.amount : sum, 0);
      return { text: paid ? `${title} ${paid < 0 ? '-' : '+'}${won(Math.abs(paid))}원` : title, card: card.card };
    });
  if (away.factsFrom === undefined) return cards;
  // 기록에 이미 들어간 놓침과, 화면이 곧 기록할 놓침(BackView가 먼저 열린다)
  const life = game.life;
  const career = missedCareerFact(game, to);
  const facts = [...life.facts.slice(away.factsFrom), ...bundleMissedFacts(game, to), ...(career ? [career] : [])];
  const seen = new Set<string>();
  const stories = facts.filter(fact => {
    if (seen.has(fact.id) || fact.id.split(':')[1] !== 'missed' || fact.age !== life.age || !isShownFactText(fact.text)) return false;
    seen.add(fact.id);
    return true;
  }).map(fact => ({ text: fact.text, fact: fact.id }));
  return [...cards, ...stories];
}

export function backSummary(game: Game, away: Away, to: GameTime): BackSummary {
  const a = game.account;
  const news = newsSince(away.from, to, game.world);
  const held = new Set(Object.keys(a.holdings));
  const mine = ({ item }: NewsEntry) => {
    const impact = item.impact;
    return impact ? [...held].some(id => detailedNewsAffectsStock(impact, stockOf(id))) : !!item.stock && held.has(item.stock);
  };
  const major = ({ item }: NewsEntry) => item.headline || (item.impact ? item.impact.market : item.layer === 'macro');
  const notable = ({ item }: NewsEntry) => item.headline || item.tag === '공식 발표';
  // 그림 카드: 주요 발표와 보유 종목을 먼저 고르고, 다섯 개까지 본래 시간 순으로 보여 준다.
  const illustrated = news.filter(e => notable(e) && eventArtFor(e.item.template, e.item.stage));
  const ranked = [
    ...illustrated.filter(e => e.item.headline),
    ...illustrated.filter(e => !e.item.headline && mine(e)),
    ...illustrated.filter(e => !mine(e) && !e.item.headline && major(e)),
    ...illustrated.filter(e => !mine(e) && !major(e)),
  ];
  const picked = new Set(ranked.slice(0, 5));
  const cards = illustrated.filter((e) => picked.has(e));

  const p = portfolio(a, game.world, to);
  const after = p.total;
  const movers = Object.entries(a.holdings)
    .map(([stock, holding]) => {
      const before = game.world.price(stock, away.from);
      const after = game.world.price(stock, to);
      return { stock, change: after / before - 1, pnl: game.life ? holding.qty * (after - before) : undefined };
    })
    .sort((x, y) => Math.abs(y.change) - Math.abs(x.change))
    .slice(0, 3);

  const happened: BackSummary['happened'] = [];
  for (const e of [...news.filter(mine), ...news.filter((x) => !mine(x) && major(x))]) {
    if (notable(e) || mine(e)) happened.push({ kind: 'news', entry: e });
  }
  const inGap = (day: number, minute: number) => compareTime({ day, minute }, away.from) > 0 && compareTime({ day, minute }, to) <= 0;
  const ledger = a.ledger.filter((x) => inGap(x.day, x.minute));
  const cashFlows: BackSummary['happened'] = [];
  const recordCash = game.life ? cashFlows : happened;
  const cardFlows: BackSummary['happened'] = [];
  const passed = passedChoices(game, away, to);
  const passedCards = new Set(passed.flatMap(x => x.card ?? []));
  const passedFacts = new Set(passed.flatMap(x => x.fact ?? []));
  if (game.life && to.day > away.from.day) {
    const fromDate = game.world.calendar.dateOf(away.from.day);
    const toDate = game.world.calendar.dateOf(to.day);
    for (const fact of game.life.facts) {
      const [step, result] = fact.id.split(':');
      if (isShownFactText(fact.text) && fact.age === game.life.age && isStoryAppointment(fact.storyId) && fact.date > fromDate && fact.date <= toDate &&
          (result === 'no' || result === 'missed') && isBundleStep(step) && BUNDLE_CARD_LIST[step].appointment && !passedFacts.has(fact.id)) {
        cardFlows.push({ tag: '생활', kind: 'life', text: fact.text });
      }
    }
  }
  // 신용 반대매매 (비운 사이에 강제로 팔렸으면 맨 앞에)
  const forced = ledger.filter((e) => e.kind === 'sell' && e.forced);
  if (forced.length) happened.unshift({ tag: '신용', kind: 'life', text: `반대매매 ${[...new Set(forced.map((e) => stockOf(e.stock!).name))].join(', ')}` });
  for (const e of ledger) {
    if (e.kind === 'salary') recordCash.push({ tag: '생활', kind: 'life', text: `월급 +${won(e.amount)}원` });
    if (e.kind === 'severance') recordCash.push({ tag: '생활', kind: 'life', text: EARLY_RETIREMENT_COPY.severance(`${won(e.amount)}원`) });
    if (e.kind === 'bonus') recordCash.push({ tag: '생활', kind: 'life', text: EARLY_RETIREMENT_COPY.bonus(`${won(e.amount)}원`) });
    if (e.kind === 'rent') recordCash.push({ tag: '생활', kind: 'life', text: `월세 -${won(-e.amount)}원` });
    if (e.kind === 'card' && !(e.card !== undefined && passedCards.has(e.card))) {
      const card = e.card === undefined ? undefined : lifeCardById(e.card);
      const label = card?.title.replaceAll('{stock}', '') ?? (e.card === 'blind-date' || e.card === LUNCH_BET_CARD || e.card === THREE_DAYS_DAWN_CARD || e.card === THREE_DAYS_OUTFIT_CARD ? e.note : undefined);
      if (label) (game.life ? cardFlows : happened).push({ tag: '생활', kind: 'life', text: `${label} ${e.amount < 0 ? '-' : '+'}${won(Math.abs(e.amount))}원` });
    }
  }
  if (game.life && !away.weekend) {
    const living = ledger.reduce((total, e) => e.kind === 'living' ? total - e.amount : total, 0);
    if (living > 0) cashFlows.push({ tag: '생활', kind: 'life', text: `생활비 -${won(living)}원` });
  }

  // 주말: 장이 쉬었으니 자산 변화 대신 쉰 날 동안 나간 돈.
  // 생활비는 깨어난 아침에 그날 몫까지 한꺼번에 나가므로 쉰 날 수만큼만 친다. 들어온 돈(월급)은 "있었던 일"에만 둔다
  const closed = away.weekend ? closedDays(away.from, to, game.world) : [];
  const weekend = closed.length > 0;
  const weekdayClosure = weekend && closed.every(day => weekday(day) !== 0 && weekday(day) !== 6);
  const reasons = weekdayClosure ? [...new Set(closed.map(day => game.world.calendar.closedReason(day)).filter(Boolean))] : [];
  let spent = 0;
  const parts: string[] = [];
  if (weekend) {
    let living = 0;
    let coveredDays = 0;
    for (const e of ledger) {
      if (e.amount >= 0) continue;
      if (e.kind === 'living') {
        const days = Math.max(1, Number(e.note?.match(/^(\d+)일치/)?.[1]) || Math.round(-e.amount / MONEY.livingPerDay));
        const through = game.world.calendar.epochDayOf(e.day);
        const overlap = closed.filter(day => day > through - days && day <= through).length;
        living += Math.round(e.amount * overlap / days);
        coveredDays += overlap;
      }
      if (e.kind === 'rent' || e.kind === 'card') {
        spent += e.amount;
        // 이름: 확인만 하는 카드는 돈 한 줄의 이름표("축의금"), 고르는 카드는 카드 제목 (선택지 이름은 "10만 원"처럼 금액이라)
        const card = e.card === undefined ? undefined : lifeCardById(e.card);
        const name = e.kind === 'rent' ? '월세' : (card?.label ?? card?.title.replaceAll('{stock}', '').trim() ?? (e.card === 'blind-date' || e.card === LUNCH_BET_CARD || e.card === THREE_DAYS_DAWN_CARD || e.card === THREE_DAYS_OUTFIT_CARD ? e.note : undefined));
        if (name && !parts.includes(name)) parts.push(name);
      }
    }
    spent += living;
    if (coveredDays > 0) parts.unshift(`생활비 ${daysText(coveredDays)}`);
  }

  // 주말: 쉬는 동안 나온 소식 중 내 종목에 닿는 것, 많아야 셋.
  // 종목마다 그 종목 소식(공식 발표 먼저) → 그 업종이 맨 앞인 시장 소식 → 그 업종이 들어 있는 시장 소식 차례로 하나. 같으면 나중 소식
  const watch: BackSummary['watch'] = [];
  if (weekend) {
    const found = Object.keys(a.holdings).flatMap((stock) => {
      const sector = stockOf(stock).sector;
      const score = (e: NewsEntry) => {
        const impact = e.item.impact;
        if (impact) {
          if (Object.hasOwn(impact.stocks, stock)) return e.item.tag === '공식 발표' ? 4 : 3;
          return impact.sectors.includes(sector) ? 2 : impact.market ? 1 : 0;
        }
        if (e.item.stock) return e.item.stock === stock ? (e.item.tag === '공식 발표' ? 4 : 3) : 0;
        return e.item.sectors[0] === sector ? 2 : e.item.sectors.includes(sector) ? 1 : 0;
      };
      let best: { e: NewsEntry; s: number } | null = null;
      for (const e of news) {
        const s = score(e);
        if (s > 0 && (!best || s >= best.s)) best = { e, s };
      }
      return best ? [{ stock, why: whyText(stock, best.e.item.title), entry: best.e, s: best.s }] : [];
    });
    for (const w of found.sort((x, y) => y.s - x.s).slice(0, 3)) watch.push({ stock: w.stock, why: w.why, entry: w.entry });
  }

  // 맨 아래 한 줄. 손익률 자리에: 돌아옴은 비운 동안 총자산 변화율, 주말은 나간 돈을 총자산에 견준 비율(0 이하)
  const base = away.fromTotal;
  const pnl = base > 0 ? ((weekend ? spent : after - base) / base) * 100 : 0;
  const flags: DailyFlag[] = [];
  if (p.holdings.length === 0) flags.push('noHoldings');
  else if (p.cash < p.total * 0.05) flags.push('allIn');
  const last = a.days[a.days.length - 1];
  const cond = conditionsFor(a, game.world, to);
  const situation: LineSituation = { pnl, lossStreak: last?.lossStreak ?? 0, winStreak: last?.winStreak ?? 0, flags, special: cond.special, weather: cond.weather };
  // 새 판(life-v3)은 큰 사건 뒤 조용한 주말 문장을 먼저 보고, 거짓이 되는 문장을 뺀다 (dailyLinesV3.ts)
  const facts: LineFact[] = [];
  if (quietAfterBigEvent(a, game.world.calendar, to)) facts.push('quiet');
  if (away.race || away.weekendPlace === 'racecourse') facts.push('race');
  if (p.holdings.length > 0) facts.push('holding');
  if (p.holdings.some((h) => h.pnl < 0)) facts.push('holdingLoss');
  if (passed.length > 0) facts.push('passed');
  const line = isNewStoryMarket(game.world.calendar)
    ? pickScreenLineV3(weekend ? 'weekend' : 'back', a.seed, backDate(to, game.world), { ...situation, season: cond.season, facts }, a.recentLines)
    : pickScreenLine(weekend ? 'weekend' : 'back', a.seed, backDate(to, game.world), situation, a.recentLines);

  const weekendResult = weekend && away.weekendPlace && to.day > away.from.day
    ? storyWeekendResult(game, away.weekendPlace, game.world.calendar.dateOf(away.from.day), game.world.calendar.dateOf(to.day))
    : undefined;
  const nextDay = WEEKDAY_NAMES[weekday(dateToEpochDay(game.world.calendar.dateOf(to.day)))]!;
  return {
    cards,
    gap: gapText(away.from, to, game.world),
    weekend,
    weekdayClosure,
    weekendPlace: weekend ? away.weekendPlace : undefined,
    ...(weekendResult && { weekendResult }),
    race: weekend ? away.race : undefined,
    cash: p.cash,
    when: weekend ? [rangeText(closed), ...reasons].join(' · ') : `${dateLabel(backDate(to, game.world))} · ${gapText(away.from, to, game.world)}`,
    before: base,
    after,
    spent,
    spentDetail: parts.join(' · '),
    movers,
    watch,
    happened: [...cashFlows, ...cardFlows, ...happened].slice(0, 4),
    passed: passed.map(x => x.text),
    ongoing: ongoingHeadline(a, cond.events.ongoing, news, to, game.world),
    line: line?.line ?? null,
    nextDay,
    // 새 판의 자동 진행은 20:00 결산에서 멈춘다. 밤에 돌아왔으면 하루를 시작하는 것이 아니라 결산으로 이어진다
    ok: away.race || (!weekend && to.minute >= TIME.afterClose && game.life && isNewStoryMarket(game.world.calendar))
      ? '확인' : weekend ? `${nextDay}요일 시작하기` : '하루 시작하기',
  };
}

/** 'MM월 DD일 요일' 의 날짜 (자정 넘김은 다음 날로) */
export function backDate(t: GameTime, world = legacyWorld): string {
  const d = world.calendar.dateOf(t.day);
  return t.minute >= 1440 ? epochDayToDate(dateToEpochDay(d) + 1) : d;
}

/** 지금 총자산 (마지막으로 본 때를 기억할 때) */
export function totalNow(game: Game, t: GameTime): number {
  return portfolio(game.account, game.world, t).total;
}
