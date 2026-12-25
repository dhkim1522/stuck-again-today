// 「지금 사귀는 중」을 한 값으로 돌려준다. 생활 카드의 partner:'dating' 조건이 쓴다.
// canStartRelationship(romanceRelationships.ts)이 쓰는 교제 기록과 같은 값을 읽고,
// 이야기 3(docs/game-2.0/revamp/stories/3-returned.md 5절)의 헤어짐·다시 만남 기록을 더 읽는다.
import { REUNION_DATING_FACTS, RUNNING_DATING_FACTS, RUNNING_ENDED } from '../data/romanceStoryCopy.ts';
import { blindDateRelationship } from './blindDateWindows.ts';

/** 옛 연인(지안 또는 소개팅 상대)과 다시 만나기로 했다 */
export const RETURNED_AGAIN = 'returned-again:go';
/** 지금 사람(해원·소개팅 상대)과 끝냈다. 내가 버튼으로 고른 기록만 센다(:missed는 세지 않는다) */
export const RETURNED_PARTNER_ENDED = ['returned-confess:break', 'returned-rain-partner:let'] as const;

export function datingNow(ids: readonly string[]): boolean {
  const has = (id: string) => ids.includes(id);
  if (has(RETURNED_AGAIN)) return true;
  if (RETURNED_PARTNER_ENDED.some(has)) return false;
  return (RUNNING_DATING_FACTS.some(has) && !has(RUNNING_ENDED)) ||
    REUNION_DATING_FACTS.some(has) ||
    blindDateRelationship(ids) === 'dating';
}
