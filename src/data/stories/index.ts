/**
 * 2.1의 새 인생 이야기(`docs/game-2.0/revamp/stories/`)를 모으는 곳.
 * 여기에 든 카드와 문장은 life-v3 시장으로 새로 시작한 판에만 쓰인다(`isNewStoryMarket`).
 *
 * 편을 하나 더할 때
 * 1. 이 폴더에 `<이야기>.ts`를 만들고 카드를 `as const satisfies Record<string, BundleCard>`로 쓴다.
 *    대본 문구는 그 파일에만 둔다. 조건은 `when`(전부 `all`, 하나라도 `any`, 없음 `none`, 끝의 `*`는 앞부분 일치),
 *    기록에 따라 바뀌는 문장은 `variants`, 열릴 때 남기는 숨은 값은 `marks`, 나이가 달라도 같은 기록 ID는 `factStep`,
 *    앞 카드에 답한 바로 뒤에 뜨는 카드는 `chained`로 쓴다.
 *    저녁에 집 밖(공원, 식당, 카페)에서 벌어지는 카드는 `place: { label, street: true }`를 붙인다. 카드가 열려 있는 동안
 *    화면 위 장소 글이 그 이름으로 바뀌고(시계 옆 칸은 네 글자까지라 짧게 쓴다) 그날 날씨의 밤 퇴근길 거리 장면을 배경으로 쓴다.
 *    식당·카페 안 장면은 없어 실내 카드도 거리를 쓴다. 낮 거리 장면도 없어 낮에 집 밖에서 여는 카드는 글로만 장소를 알린다.
 *    변형(`variants`)에도 따로 붙일 수 있다. 화면에만 쓰여 저장과 서버 재생에는 영향이 없다.
 *    창이 다음 거래일까지 이어지는 카드는 그날 열어도 맞는 글과 그림을 `nextDay`에 둔다. 「밤」「내일」, 밤 그림,
 *    집에서만 보이는 물건(경비실·우편함·상자)처럼 첫날 저녁에만 맞는 것을 바꾼다. 기록 문장과 선택지는 그대로 둔다.
 * 2. 아래 `StoryId`에 이름을 더하고 `STORY_CARDS`에 펼친다.
 * 3. 이야기가 기존 카드의 문장을 바꾸면 `STORY_CARD_VARIANTS`, 그 바뀐 기록이 고르는 컷 문장은 `STORY_CLIP_TEXTS`,
 *    날씨를 정해 둔 장면은 `STORY_RAIN_DATES`·`STORY_CLEAR_DATES`, 다른 카드의 선택지를 잠시 숨기면 `STORY_HIDDEN_CHOICES`,
 *    기존 카드를 결말에 따라 다시 열거나 닫으면 `STORY_CARD_RULES`,
 *    나이 전환 컷은 `STORY_CLIPS`, 엔딩 한 문장은 `STORY_ENDINGS`에 더한다.
 *    카드 묶음이 아니라 날마다 되풀이되는 이야기(점심 내기 `lunchBet.ts`)는 계좌에 한 줄씩 남기고 sync 단계와
 *    서버 입력(`LifeInput`)을 따로 둔다. 장 끝에 일대기 한 줄과 컷 판정 기록만 `LifeFact`로 남긴다.
 * 4. 예전 판(life-v1·v2)의 카드 목록과 시장 지문이 그대로인지 `src/engine/lifeStoryV3.test.ts`와
 *    `npx tsx src/tools/market-fingerprint.ts check`로 확인한다.
 */
import type { StoryVariant } from '../lifeStoryBundle.ts';
import { LUNCH_BET_CLIPS } from './lunchBet.ts';
import type { StoryCond } from '../../engine/storyConditions.ts';
import {
  RETURNED_CARDS, RETURNED_CARD_RULES, RETURNED_CARD_VARIANTS, RETURNED_CLIP_TEXTS, RETURNED_CLIPS, RETURNED_ENDINGS,
  RETURNED_CLEAR_DATES, RETURNED_HIDDEN_CHOICES, RETURNED_RAIN_DATES, RETURNED_WEDDING_PLACES,
} from './returned.ts';
import {
  EARLY_RETIREMENT_CARDS, EARLY_RETIREMENT_CARD_VARIANTS, EARLY_RETIREMENT_CLIP_TEXTS, EARLY_RETIREMENT_CLIPS,
  EARLY_RETIREMENT_ENDINGS,
} from './earlyRetirement.ts';
import { PASSBOOK_CARDS, PASSBOOK_CLIPS, PASSBOOK_ENDINGS } from './passbook.ts';
import { LIMITED_DRAW_CARDS, LIMITED_DRAW_CLIPS, LIMITED_DRAW_ENDINGS } from './limitedDraw.ts';
import {
  THREE_DAYS_CARD_VARIANTS, THREE_DAYS_CARDS, THREE_DAYS_CLIP_TEXTS, THREE_DAYS_CLIPS, THREE_DAYS_ENDINGS,
} from './threeDays.ts';
import { PROOF_ROOM_CARDS, PROOF_ROOM_CLIPS } from './proofRoom.ts';
import { COPY_FIX_CARD_VARIANTS, COPY_FIX_CLIP_TEXTS } from './copyFixes.ts';
import { BRIDGE_CARD_VARIANTS, BRIDGE_CARDS, BRIDGE_RAIN_DATES } from './bridge.ts';
import { RUNNING_CLEAR_DATES } from '../romanceStoryCopy.ts';

export type StoryId = 'returned' | 'lunch-bet' | 'passbook' | 'limited-draw' | 'three-days' | 'retire-offer' | 'proof-room' | 'bridge';

export const STORY_CARDS = {
  ...RETURNED_CARDS, ...PASSBOOK_CARDS, ...LIMITED_DRAW_CARDS, ...THREE_DAYS_CARDS, ...EARLY_RETIREMENT_CARDS,
  ...PROOF_ROOM_CARDS, ...BRIDGE_CARDS,
} as const;

/** 새 이야기가 기존 묶음 카드(연애·생활)의 문장을 바꾸는 변형. life-v3 판에서만 카드의 `variants` 뒤에 더한다. */
export const STORY_CARD_VARIANTS: Readonly<Record<string, readonly StoryVariant[]>> = mergeVariants(
  RETURNED_CARD_VARIANTS, THREE_DAYS_CARD_VARIANTS, EARLY_RETIREMENT_CARD_VARIANTS, COPY_FIX_CARD_VARIANTS, BRIDGE_CARD_VARIANTS,
);

function mergeVariants(...sets: readonly Readonly<Record<string, readonly StoryVariant[]>>[]) {
  const merged: Record<string, StoryVariant[]> = {};
  for (const set of sets) for (const [step, variants] of Object.entries(set)) (merged[step] ??= []).push(...variants);
  return merged;
}

/**
 * 위 변형이 남긴 기록 문장 → 그 기록이 고른 나이 전환 컷의 문장.
 * 변형 문장은 life-v3 판에서만 기록되므로 예전 판의 컷은 그대로다.
 */
export const STORY_CLIP_TEXTS: Readonly<Record<string, string>> = {
  ...RETURNED_CLIP_TEXTS, ...THREE_DAYS_CLIP_TEXTS, ...EARLY_RETIREMENT_CLIP_TEXTS, ...COPY_FIX_CLIP_TEXTS,
};

/**
 * 화면에 내지 않는 기록(카드가 열릴 때의 숨은 값, 놓침 문장이 없는 카드의 놓침)에 저장하는 문장.
 * 저장 형식은 빈 문장을 받지 않으므로 이 문장을 두고, 일대기와 요약에서는 뺀다.
 */
export const STORY_HIDDEN_TEXT = '·';
export function isShownFactText(text: string): boolean {
  return !!text && text !== STORY_HIDDEN_TEXT;
}

/** 대본이 비를 전제로 쓴 날. life-v3 판에서는 이 날의 날씨를 비로 둔다. 날씨는 시세에 쓰이지 않는다. */
export const STORY_RAIN_DATES: readonly string[] = [...RETURNED_RAIN_DATES, ...BRIDGE_RAIN_DATES];

/** 대본이 맑은 하늘을 전제로 쓴 날. life-v3 판에서는 이 날을 맑음으로 둔다. 비 날짜와 겹치지 않는다. */
export const STORY_CLEAR_DATES: readonly string[] = [...RETURNED_CLEAR_DATES, ...RUNNING_CLEAR_DATES];

/** 결혼식 주말 장소. 주말 경마 화면의 약속 알림이 「만남」 대신 「결혼식」이라고 쓴다. */
export const STORY_WEDDING_PLACES: ReadonlySet<string> = new Set<string>([...RETURNED_WEDDING_PLACES]);

/** 연애가 아닌 이야기의 주말 약속. 주말 경마 화면이 「만남」 대신 이 문장으로 알린다. */
export const STORY_RACE_NOTICES: Readonly<Record<string, string>> = {
  'passbook-home': '베팅하거나 관전하면 이번 주말 본가에 가지 않아요.',
};

/** 이야기 도중 다른 카드에서 숨기는 선택지. 그 이야기의 카드가 하나라도 남아 있는 동안만 숨긴다. */
export const STORY_HIDDEN_CHOICES: readonly { story: StoryId; when: StoryCond; choice: string }[] = [...RETURNED_HIDDEN_CHOICES];

/**
 * 새 이야기의 결말이 기존 카드를 다시 열거나(`open`: 그 카드의 `excludes`를 보지 않는다) 닫는(`close`) 규칙.
 * 위에서부터 처음 맞는 하나를 쓴다.
 */
export const STORY_CARD_RULES: readonly { steps: readonly string[]; when: StoryCond; rule: 'open' | 'close' }[] = [
  ...RETURNED_CARD_RULES,
];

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
export const STORY_CLIPS: readonly StoryClip[] = [
  ...RETURNED_CLIPS, ...LUNCH_BET_CLIPS, ...PASSBOOK_CLIPS, ...LIMITED_DRAW_CLIPS, ...THREE_DAYS_CLIPS,
  ...EARLY_RETIREMENT_CLIPS, ...PROOF_ROOM_CLIPS,
];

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
/**
 * 대본 0편 9절 「엔딩 한 문장의 순서」대로 서랍 맨 아래 칸(5) → 그 회사의 소식(7) → 돌아온 사람(3)
 * → 다시 일어서는 사흘(2) → 한정판(6)
 */
export const STORY_ENDINGS: readonly StoryEnding[] = [
  ...PASSBOOK_ENDINGS, ...EARLY_RETIREMENT_ENDINGS, ...RETURNED_ENDINGS, ...THREE_DAYS_ENDINGS, ...LIMITED_DRAW_ENDINGS,
];

/**
 * 사흘(이야기 2, `src/engine/threeDays.ts`)과 겹친 이야기를 뒤로 미루는 규칙(대본 0편 5절).
 * `trigger` 카드가 사흘 동안(첫날부터 넷째 날까지) 열릴 판에만 옮기고, 이미 열린 카드는 그대로 둔다.
 * - `week` 요일을 지켜 한 주씩, trigger가 사흘 뒤에 열릴 때까지 민다. 같은 이야기·나이에서 trigger 날짜부터
 *   `through`까지의 날짜 카드를 같은 날수만큼 함께 민다. 민 trigger 날짜가 `latest`를 넘으면 그 생애에는 열지 않는다.
 * - `after` trigger 카드만 사흘이 끝난 다음 거래일 같은 시각으로 미룬다. 마감은 그대로라 마감이 먼저면 열지 않는다.
 * - `day` trigger와 `then`의 카드를 사흘이 끝날 때까지 하루씩 민다. 앞 카드보다 늦게 열리도록 차례를 지키고,
 *   나머지 카드(희망퇴직의 면담·마감)는 옮기지 않는다(7편 6절).
 */
export const STORY_DEFERRALS: readonly {
  story: StoryId; age: number; trigger: string; mode: 'week' | 'after' | 'day'; through?: string; latest?: string;
  then?: readonly string[];
}[] = [
  { story: 'passbook', age: 45, trigger: 'passbook-call', mode: 'week', through: '10-31' },
  { story: 'returned', age: 35, trigger: 'returned-board', mode: 'week', latest: '12-06' },
  { story: 'returned', age: 45, trigger: 'returned-cafe', mode: 'week', latest: '12-01' },
  { story: 'limited-draw', age: 35, trigger: 'draw-35-entry', mode: 'after' },
  { story: 'limited-draw', age: 45, trigger: 'draw-45-entry', mode: 'after' },
  { story: 'retire-offer', age: 55, trigger: 'retire-offer-rumor', mode: 'day', then: ['retire-offer-notice'] },
];

/**
 * 대본 0편 5절 「새 이야기끼리 같은 날」. `steps`의 카드는 다른 이야기가 사흘 때문에 밀려(`STORY_DEFERRALS`)
 * 같은 날 열리게 된 판에서만 다음 거래일 같은 시각으로 하루씩 민다. 밀리지 않은 판의 날짜는 그대로다.
 * 45세 「돌아온 사람」이 한 주 밀리면 마지막 카드(11-28)가 12-05가 되어 통장의 아버지 전화가 12-08(월)로 간다.
 */
export const STORY_YIELDS: readonly { story: StoryId; age: number; steps: readonly string[] }[] = [
  { story: 'passbook', age: 45, steps: ['passbook-parcel', 'passbook-father-call'] },
];
