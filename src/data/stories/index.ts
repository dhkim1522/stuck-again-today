/**
 * 2.1의 새 인생 이야기(`docs/game-2.0/revamp/stories/`)를 모으는 곳.
 * 여기에 든 카드와 문장은 life-v3 시장으로 새로 시작한 판에만 쓰인다(`isNewStoryMarket`).
 *
 * 편을 하나 더할 때
 * 1. 이 폴더에 `<이야기>.ts`를 만들고 카드를 `as const satisfies Record<string, BundleCard>`로 쓴다.
 *    대본 문구는 그 파일에만 둔다. 조건은 `when`(전부 `all`, 하나라도 `any`, 없음 `none`, 끝의 `*`는 앞부분 일치),
 *    기록에 따라 바뀌는 문장은 `variants`, 열릴 때 남기는 숨은 값은 `marks`, 나이가 달라도 같은 기록 ID는 `factStep`,
 *    앞 카드에 답한 바로 뒤에 뜨는 카드는 `chained`로 쓴다.
 * 2. 아래 `StoryId`에 이름을 더하고 `STORY_CARDS`에 펼친다.
 * 3. 이야기가 기존 카드의 문장을 바꾸면 `STORY_CARD_VARIANTS`, 그 바뀐 기록이 고르는 컷 문장은 `STORY_CLIP_TEXTS`,
 *    날씨를 정해 둔 장면은 `STORY_RAIN_DATES`, 다른 카드의 선택지를 잠시 숨기면 `STORY_HIDDEN_CHOICES`,
 *    나이 전환 컷은 `STORY_CLIPS`, 엔딩 한 문장은 `STORY_ENDINGS`에 더한다.
 * 4. 예전 판(life-v1·v2)의 카드 목록과 시장 지문이 그대로인지 `src/engine/lifeStoryV3.test.ts`와
 *    `npx tsx src/tools/market-fingerprint.ts check`로 확인한다.
 */
import type { StoryVariant } from '../lifeStoryBundle.ts';
import type { StoryCond } from '../../engine/storyConditions.ts';

export type StoryId = 'returned';

export const STORY_CARDS = {} as const;

/** 새 이야기가 기존 묶음 카드(연애·생활)의 문장을 바꾸는 변형. life-v3 판에서만 카드의 `variants` 뒤에 더한다. */
export const STORY_CARD_VARIANTS: Readonly<Record<string, readonly StoryVariant[]>> = {};

/**
 * 위 변형이 남긴 기록 문장 → 그 기록이 고른 나이 전환 컷의 문장.
 * 변형 문장은 life-v3 판에서만 기록되므로 예전 판의 컷은 그대로다.
 */
export const STORY_CLIP_TEXTS: Readonly<Record<string, string>> = {};

/** 대본이 비를 전제로 쓴 날. life-v3 판에서는 이 날의 날씨를 비로 둔다. 날씨는 시세에 쓰이지 않는다. */
export const STORY_RAIN_DATES: readonly string[] = [];

/** 이야기 도중 다른 카드에서 숨기는 선택지. 그 이야기의 카드가 하나라도 남아 있는 동안만 숨긴다. */
export const STORY_HIDDEN_CHOICES: readonly { story: StoryId; when: StoryCond; choice: string }[] = [];

/** 나이 전환 컷. 이야기마다 위에서부터 처음 맞는 하나를 고른다. 날짜는 그 나이에 남은 그 이야기의 마지막 기록이다. */
export interface StoryClip {
  id: string;
  age: 29 | 35 | 45 | 55;
  story: StoryId;
  area: 'work' | 'home' | 'relationship' | 'care' | 'neighborhood' | 'hobby';
  priority: number;
  when: StoryCond;
  supersedes?: readonly string[];
  text: string;
  /**
   * `INTERLUDE_ART`의 키. 그림 모듈을 서버가 읽지 않도록 여기서는 문자열로 두고,
   * 키가 실제로 있는지는 `src/engine/lifeStoryV3.test.ts`가 확인한다.
   */
  art: string;
}
export const STORY_CLIPS: readonly StoryClip[] = [];

/**
 * 엔딩 한 문장. `afterCafe`는 소개팅 카페 문장 뒤(대본 0편 9절의 3·4번), `afterCareer`는 55세 인계 뒤(6~8번)다.
 * 같은 자리 안에서는 위에 쓴 것이 먼저다.
 */
export interface StoryEnding {
  story: StoryId;
  slot: 'afterCafe' | 'afterCareer';
  when: StoryCond;
  text: string;
}
export const STORY_ENDINGS: readonly StoryEnding[] = [];

/**
 * 이야기끼리 겹칠 때 뒤 편을 미루는 규칙(대본 0편 5절)의 자리. 아직 미루는 편이 없다.
 * 미룰 편이 생기면 `pickTiming`의 새 이야기 카드에서 이 목록을 읽어 시작일을 옮긴다.
 */
export const STORY_DEFERRALS: readonly { story: StoryId; while: StoryCond; until: string }[] = [];
