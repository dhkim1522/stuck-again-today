// 수첩 친구 칸의 계산 (V3-3, 기획서 7장 "친구": 단순하게, 사용자 결정 2026-11-15). 화면은 Friends.tsx.
// 친구마다 보유 금액(주식 평가 금액)·누적 수익률·보유 종목과 종목별 수익률, 언제 기준인지. 친구들의 것은 서버(social.ts)에서,
// 내 것은 지금 내 계좌에서 만든다(같은 모양으로 서버에 올린다).

import type { GameTime } from '../engine/clock.ts';
import { investProfit, portfolio } from '../engine/player.ts';
import { world, type Game } from './game.ts';
import type { FriendSnapshot } from './social.ts';

/** 아바타 바탕색 8가지 (서버는 번호 0~7로 준다) */
export const AVATAR_COLORS = ['#f6aaa2', '#a8dcae', '#9ccbec', '#fcd58e', '#e8b4dc', '#cdbcf0', '#f0c4a0', '#b8e0d8'];

/** 지금 내 모습 (친구에게 보이는 모양): 보유 금액, 누적 수익률, 보유 종목(평가 금액이 큰 순)과 종목별 수익률 */
export function mySnapshot(g: Game, t: GameTime, at = Date.now()): FriendSnapshot {
  const p = portfolio(g.account, world, t);
  return {
    at,
    stocks: p.stocks,
    invest: investProfit(g.account, world, t).rate,
    holdings: [...p.holdings].sort((a, b) => b.value - a.value).map((h) => ({ stock: h.stock, rate: h.pnlRate })),
  };
}

/** 언제 기준인지 작게: "방금", "3분 전", "2시간 전"(같은 날), "어제 20:12", "12월 9일" */
export function agoLabel(at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60_000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  const a = new Date(at);
  const n = new Date(now);
  const day = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);
  const gap = day(n) - day(a);
  if (gap === 0) return `${Math.floor(min / 60)}시간 전`;
  const hm = `${String(a.getHours()).padStart(2, '0')}:${String(a.getMinutes()).padStart(2, '0')}`;
  if (gap === 1) return `어제 ${hm}`;
  return `${a.getMonth() + 1}월 ${a.getDate()}일`;
}

/** 이름 뒤의 이/가 (받침이 있으면 이) */
export function iGa(name: string): string {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0 ? '이' : '가';
}
