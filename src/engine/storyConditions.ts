import type { Calendar } from './calendar.ts';

/**
 * 새 이야기의 조건. 문자열 하나는 그 기록이 있다는 뜻이고, 끝의 `*`는 앞부분이 같은 기록이다.
 * `all`은 전부, `any`는 하나라도, `none`은 하나도 없어야 맞는다. 셋을 함께 쓰면 모두 맞아야 한다.
 */
export type StoryCond = string | {
  readonly all?: readonly StoryCond[];
  readonly any?: readonly StoryCond[];
  readonly none?: readonly StoryCond[];
};

function hasId(pattern: string, ids: readonly string[]) {
  if (!pattern.endsWith('*')) return ids.includes(pattern);
  const prefix = pattern.slice(0, -1);
  return ids.some(id => id.startsWith(prefix));
}

/** 클라이언트와 서버 재생이 같이 쓰는 순수 판정 */
export function matchesStory(cond: StoryCond | undefined, ids: readonly string[]): boolean {
  if (cond === undefined) return true;
  if (typeof cond === 'string') return hasId(cond, ids);
  return (cond.all ?? []).every(item => matchesStory(item, ids)) &&
    (!cond.any || cond.any.some(item => matchesStory(item, ids))) &&
    !(cond.none ?? []).some(item => matchesStory(item, ids));
}

/**
 * 새 이야기는 life-v3 시장으로 시작한 판에만 열린다.
 * 저장의 storySet은 예전 판의 새 입력에도 최신 값이 붙어 판을 가리지 못하므로 장 시드로 가린다.
 */
export function isNewStoryMarket(calendar: Pick<Calendar, 'lifeMarketSeed'> | undefined): boolean {
  return /^life-v3:/.test(calendar?.lifeMarketSeed ?? '');
}
