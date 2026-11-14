// 돌아왔을 때와 주말 주마등: 그사이 나온 큰 소식(그림으로 스쳐 감)과 요약 한 장. 시안: docs/pixel/flow.src.html "돌아왔을 때"
// 게임을 한 시간(게임 시간) 넘게 닫아 두었다 열거나, 잠자는 사이 주말·공휴일을 건너뛰면 보여 준다.

import { EVENT_ART } from '../data/eventArt.ts';
import { LIFE_CARDS } from '../data/lifeCards.ts';
import { compareTime, type GameTime } from '../engine/clock.ts';
import { dateToEpochDay, epochDayToDate } from '../engine/calendar.ts';
import { portfolio } from '../engine/player.ts';
import { won } from './format.ts';
import { world, type Game } from './game.ts';
import type { NewsEntry } from './news.ts';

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
}

export function isAway(from: GameTime, to: GameTime): boolean {
  return to.day > from.day || to.minute - from.minute > AWAY_MINUTES;
}

/** from 뒤로 to까지 나온 소식 (오래된 것부터) */
export function newsSince(from: GameTime, to: GameTime): NewsEntry[] {
  if (compareTime(to, from) <= 0) return [];
  const out: NewsEntry[] = [];
  const fromDate = world.calendar.dateOf(from.day);
  const toDate = world.calendar.dateOf(to.day);
  for (let n = Math.max(from.day, to.day - MAX_DAYS); n <= to.day; n++) {
    for (const item of world.day(n).news) {
      const after = n > from.day ? true : item.date === fromDate && item.minute > from.minute;
      const before = n < to.day || item.date < toDate || item.minute <= to.minute;
      if (after && before) out.push({ item, day: n });
    }
  }
  const real = (e: NewsEntry) => dateToEpochDay(e.item.date) * 1440 + e.item.minute;
  return out.sort((a, b) => real(a) - real(b));
}

export interface BackSummary {
  /** 스쳐 가는 그림 카드 (많아야 다섯) */
  cards: NewsEntry[];
  /** "6월 15일 월 · 사흘 만에" 의 뒷부분 */
  gap: string;
  before: number;
  after: number;
  movers: { stock: string; change: number }[];
  happened: { tag: string; kind: 'rumor' | 'off' | 'life'; text: string }[];
}

const KOREAN_DAYS = ['', '하루', '이틀', '사흘', '나흘', '닷새', '엿새', '이레'];

function gapText(from: GameTime, to: GameTime): string {
  const days = dateToEpochDay(world.calendar.dateOf(to.day)) - dateToEpochDay(world.calendar.dateOf(from.day));
  if (days <= 0) return `${Math.max(1, Math.round((to.minute - from.minute) / 60))}시간 만에`;
  return `${KOREAN_DAYS[days] ?? `${days}일`} 만에`;
}

export function backSummary(game: Game, away: Away, to: GameTime): BackSummary {
  const a = game.account;
  const news = newsSince(away.from, to);
  const held = new Set(Object.keys(a.holdings));
  const mine = (e: NewsEntry) => !!e.item.stock && held.has(e.item.stock);
  // 그림 카드: 공식 발표 중에서 내 종목 → 시장 전체 → 그림이 있는 것 차례로, 다섯 개까지. 본래 시간 순으로 보여 준다
  const official = news.filter((e) => e.item.tag === '공식 발표' && EVENT_ART[e.item.template]);
  const ranked = [...official.filter(mine), ...official.filter((e) => !mine(e) && e.item.layer === 'macro'), ...official.filter((e) => !mine(e) && e.item.layer !== 'macro')];
  const picked = new Set(ranked.slice(0, 5));
  const cards = official.filter((e) => picked.has(e));

  const after = portfolio(a, world, to).total;
  const movers = Object.keys(a.holdings)
    .map((stock) => ({ stock, change: world.price(stock, to) / world.price(stock, away.from) - 1 }))
    .sort((x, y) => Math.abs(y.change) - Math.abs(x.change))
    .slice(0, 3);

  const happened: BackSummary['happened'] = [];
  for (const e of [...news.filter(mine), ...news.filter((x) => !mine(x) && x.item.layer === 'macro')]) {
    if (e.item.tag === '공식 발표' || mine(e)) happened.push({ tag: e.item.tag, kind: e.item.tag === '소문' ? 'rumor' : 'off', text: e.item.title });
  }
  const inGap = (day: number, minute: number) => compareTime({ day, minute }, away.from) > 0 && compareTime({ day, minute }, to) <= 0;
  for (const e of a.ledger.filter((x) => inGap(x.day, x.minute))) {
    if (e.kind === 'salary') happened.push({ tag: '생활', kind: 'life', text: `월급 +${won(e.amount)}원` });
    if (e.kind === 'rent') happened.push({ tag: '생활', kind: 'life', text: `월세 -${won(-e.amount)}원` });
    if (e.kind === 'card') {
      const card = LIFE_CARDS.find((c) => c.id === e.card);
      if (card) happened.push({ tag: '생활', kind: 'life', text: `${card.title.replaceAll('{stock}', '')} ${e.amount < 0 ? '-' : '+'}${won(Math.abs(e.amount))}원` });
    }
  }

  return { cards, gap: gapText(away.from, to), before: away.fromTotal, after, movers, happened: happened.slice(0, 4) };
}

/** 'MM월 DD일 요일' 의 날짜 (자정 넘김은 다음 날로) */
export function backDate(t: GameTime): string {
  const d = world.calendar.dateOf(t.day);
  return t.minute >= 1440 ? epochDayToDate(dateToEpochDay(d) + 1) : d;
}

/** 지금 총자산 (마지막으로 본 때를 기억할 때) */
export function totalNow(game: Game, t: GameTime): number {
  return portfolio(game.account, world, t).total;
}

