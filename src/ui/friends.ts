// 친구 화면의 계산 (기획서 7장 "친구 화면", 사용자 결정 2026-11-16). 화면은 Friends.tsx.
// 친구마다 접속, 보유 금액·누적 수익률·보유 종목과 종목별 평균 매수가·수익률. 친구들의 것은 서버(social.ts)에서,
// 내 것은 지금 내 계좌에서 만든다(같은 모양으로 서버에 올린다).

import type { GameTime } from '../engine/clock.ts';
import { investProfit, ownStocks, portfolio } from '../engine/player.ts';
import { world, type Game } from './game.ts';
import type { ChatMessage, Friend, FriendSnapshot } from './social.ts';

/** 아바타 바탕색 8가지 (서버는 번호 0~7로 준다) */
export const AVATAR_COLORS = ['#f6aaa2', '#a8dcae', '#9ccbec', '#fcd58e', '#e8b4dc', '#cdbcf0', '#f0c4a0', '#b8e0d8'];

/** 지금 내 모습 (친구에게 보이는 모양): 보유 금액, 누적 수익률, 보유 종목(평가 금액이 큰 순)과 종목별 수익률·평균 매수가 */
export function mySnapshot(g: Game, t: GameTime, at = Date.now()): FriendSnapshot {
  const p = portfolio(g.account, world, t);
  return {
    at,
    stocks: ownStocks(p),
    invest: investProfit(g.account, world, t).rate,
    holdings: [...p.holdings]
      .filter((h) => h.qty > 0)
      .sort((a, b) => b.value - a.value)
      .map((h) => ({ stock: h.stock, rate: h.pnlRate, avg: Math.round(h.avg) })),
  };
}

/** 이 기기 시계로 친 날 번호 (자정 기준) */
const dayNo = (ms: number) => {
  const d = new Date(ms);
  return Math.floor((ms - d.getTimezoneOffset() * 60_000) / 86_400_000);
};

const hm = (ms: number) => {
  const a = new Date(ms);
  return `${String(a.getHours()).padStart(2, '0')}:${String(a.getMinutes()).padStart(2, '0')}`;
};

/** 마지막 접속을 작게: "방금", "3분 전", "2시간 전"(같은 날), "어제 22:40", "11월 12일" */
export function agoLabel(at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60_000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  const gap = dayNo(now) - dayNo(at);
  if (gap === 0) return `${Math.floor(min / 60)}시간 전`;
  if (gap === 1) return `어제 ${hm(at)}`;
  const a = new Date(at);
  return `${a.getMonth() + 1}월 ${a.getDate()}일`;
}

/** 말풍선 옆 시각 "14:02" (현실 시각) */
export const timeLabel = hm;

/** 메시지 날짜 줄: "오늘", "어제", "11월 12일" */
export function dayLabel(at: number, now = Date.now()): string {
  const gap = dayNo(now) - dayNo(at);
  if (gap <= 0) return '오늘';
  if (gap === 1) return '어제';
  const a = new Date(at);
  return `${a.getMonth() + 1}월 ${a.getDate()}일`;
}

/** 대화를 날짜 줄과 말풍선으로 (날이 바뀌는 곳마다 날짜 줄) */
export function threadOf(list: ChatMessage[], now = Date.now()): ({ day: string } | { msg: ChatMessage })[] {
  const out: ({ day: string } | { msg: ChatMessage })[] = [];
  let last = '';
  for (const m of list) {
    const d = dayLabel(m.at, now);
    if (d !== last) out.push({ day: d });
    last = d;
    out.push({ msg: m });
  }
  return out;
}

/**
 * 목록 순서 (순위 없음): 접속 중 → 최근 접속 순 → 비공개(접속을 모르니 맨 뒤, 추가한 순서).
 * 접속 기록이 없는 공개 친구는 비공개 앞, 추가한 순서
 */
export function friendOrder(list: Friend[]): Friend[] {
  const rank = (f: Friend) => (!f.pub ? 3 : f.online ? 0 : f.seen != null ? 1 : 2);
  return [...list].sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? b.seen! - a.seen! : 0) || a.added - b.added);
}

/** 받침이 있으면 a, 없으면 b ("은빈과"/"건우와", "은빈을"/"건우를") */
export function josa(name: string, a: string, b: string): string {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return name + (c >= 0 && c < 11172 && c % 28 ? a : b);
}

/** 이름 뒤의 이/가 (받침이 있으면 이) */
export function iGa(name: string): string {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0 ? '이' : '가';
}
