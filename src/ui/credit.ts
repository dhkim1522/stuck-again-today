// 신용(빚투) 화면 도움: 담보 비율 글, 반대매매·담보 부족 알림 글 (기획서 7장 "친구 피드백 뒤 결정").
// 계산은 엔진(src/engine/player.ts의 신용 칸), 수치는 src/data/money.ts CREDIT, 알림 글은 src/data/notices.ts.

import { CREDIT } from '../data/money.ts';
import { fillNotice, NOTICES } from '../data/notices.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { forcedSales, type Account } from '../engine/player.ts';
import { won } from './format.ts';
import type { Game } from './game.ts';
import { stockOf } from './market.ts';

/** 담보 비율 "182%" (빌린 돈이 없으면 "-") */
export function ratioText(r: number): string {
  return Number.isFinite(r) && r > 0 ? `${Math.round(r * 100)}%` : '-';
}

/** 담보 비율이 기준(140%)에 가까우면(160% 아래) 경고 색 */
export function ratioWarn(r: number): boolean {
  return r < CREDIT.keepRatio + 0.2;
}

/** 그날 반대매매 알림 한 줄 ("담보가 모자라 로봇친구 120주를 대신 팔았어요…"). 없으면 null */
export function marginCallText(a: Account, day: number): string | null {
  const sold = forcedSales(a, day);
  const top = sold[0];
  if (!top) return null;
  const first = `${stockOf(top.stock).name} ${won(top.qty)}주`;
  return fillNotice(NOTICES.marginCall, { sold: sold.length > 1 ? `${first} 외 ${sold.length - 1}종목` : first });
}

/** 아직 알리지 않은 오늘의 반대매매 (위쪽 알림 한 줄). 알렸으면 key를 본 것으로 남긴다(game.ts markSeen) */
export function unseenMarginCall(g: Game, t: GameTime): { key: string; text: string } | null {
  if (t.minute < TIME.preOpen) return null;
  const key = `margin:${t.day}`;
  if (g.seen.includes(key)) return null;
  const text = marginCallText(g.account, t.day);
  return text ? { key, text } : null;
}

/** 결산의 담보 부족 알림 한 줄 */
export function marginShortText(ratio: number): string {
  return fillNotice(NOTICES.marginShort, { ratio: ratioText(ratio) });
}
