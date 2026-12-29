/**
 * 이야기 4 「수익 인증방」 문장의 `{종목}`을 판에서 뽑힌 종목 이름으로 채운다.
 * 조사는 `{종목}{이/가}`, `{종목}{을/를}`, `{종목}{은/는}`처럼 바로 뒤에 붙여 쓴다. 화면에만 쓰고 서버는 문장을 읽지 않는다.
 */
import { PROOF_ROOM_STORY } from '../data/stories/proofRoom.ts';
import { STOCKS } from '../data/stocks.ts';
import type { Calendar } from '../engine/calendar.ts';
import type { BundleWindow } from '../engine/lifeStoryBundle.ts';
import { proofRoomOf } from '../engine/proofRoomStory.ts';
import { josa } from './format.ts';

const STOCK_FACT = 'proof-room-stock:';

export function fillProofRoomStock(text: string, stock: string | undefined): string {
  const name = stock && STOCKS.find(item => item.id === stock)?.name;
  if (!name || !text.includes('{종목}')) return text;
  return text.replace(/\{종목\}(?:\{(\S)\/(\S)\})?/g, (_, withBatchim?: string, without?: string) =>
    withBatchim ? josa(name, withBatchim, without!) : name);
}

/** 화면에 내는 인증방 카드의 제목·본문(다음 날 판 포함)·결과·놓침 문장을 채운다. 다른 카드는 그대로 돌려준다. */
export function proofRoomWindows<T extends BundleWindow>(windows: T[], calendar: Calendar): T[] {
  if (!windows.some(window => window.card.story === PROOF_ROOM_STORY)) return windows;
  const stock = proofRoomOf(calendar)?.stock;
  const fill = (text: string) => fillProofRoomStock(text, stock);
  return windows.map(window => {
    if (window.card.story !== PROOF_ROOM_STORY) return window;
    const { card } = window;
    const choices = Object.fromEntries(Object.entries(card.choices)
      .map(([key, action]) => [key, { ...action, fact: fill(action.fact) }])) as typeof card.choices;
    const nextDay = card.nextDay && { ...card.nextDay,
      ...(card.nextDay.title !== undefined && { title: fill(card.nextDay.title) }),
      ...(card.nextDay.text !== undefined && { text: fill(card.nextDay.text) }) };
    return { ...window, card: { ...card, title: fill(card.title), text: fill(card.text),
      ...(card.missed !== undefined && { missed: fill(card.missed) }), ...(nextDay && { nextDay }), choices } };
  });
}

/** 나이 전환 컷의 문장. 종목은 초대 카드가 남긴 `proof-room-stock:` 기록에서 읽는다. */
export function proofRoomClipText(text: string, ids: readonly string[]): string {
  return fillProofRoomStock(text, ids.find(id => id.startsWith(STOCK_FACT))?.slice(STOCK_FACT.length));
}
