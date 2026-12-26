/**
 * 이야기 5 「아버지의 통장」. 대본은 `docs/game-2.0/revamp/stories/5-passbook.md`이고 문구는 이 파일에만 둔다.
 *
 * - 45세 10월: 엄마의 전화 → 토요일 본가(주말 장소) → 월요일 저녁 통장 → 아버지께 전화한 판만 「아버지의 대답」.
 * - 45세 12월: 본가에 가지 않은 판은 상자로 통장을 받고, 묻지 않은 판과 상자 판에 아버지의 전화가 온다.
 * - 67세 3월: 통장을 화면에서 본 판만 서랍을 한 번 더 연다. 엔딩 문장은 그 카드를 본 판에만 쓴다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard } from '../lifeStoryBundle.ts';
import type { StoryClip, StoryEnding } from './index.ts';
import { TIME } from '../time.ts';
import { WEEKEND_PLACES, type WeekendPlace } from '../weekend.ts';

export const PASSBOOK_STORY = 'passbook';
export const PASSBOOK_PLACE = 'passbook-home' as const satisfies WeekendPlace;
/** 판 판. 31,000원은 「아버지의 문자」에 답장할 때 들어온다. */
export const PASSBOOK_SOLD = 'passbook-story:sell';
export const PASSBOOK_TEXT_READ = 'passbook-sold:seen';

const HOME = 'passbook-home:yes';
/** 본가에 가지 않은 판: 전화에서 어렵다고 했거나, 전화를 놓쳤거나, 주말에 가지 않았다(2절). */
const STAYED = { any: ['passbook-call:later', 'passbook-call:missed', 'passbook-home:no', 'passbook-home:missed'] } as const;
/** 둔 판. 「아버지의 대답」을 놓친 판도 본문(돌 반지)은 봤다(6절). */
const HELD = { any: ['passbook-story:hold', 'passbook-story:missed'] } as const;
/** 통장을 화면에서 본 판(4절). 상자와 전화를 모두 놓친 판은 67세 카드도 컷도 없다. */
const SAW = { any: [HOME, 'passbook-parcel:seen', 'passbook-father-call:seen'] } as const;

const story = { story: PASSBOOK_STORY } as const;
const at = (age: number, date: string, minute: number, days: number, untilMinute?: number) =>
  ({ ...story, age, start: { date }, minute, days, ...(untilMinute !== undefined && { untilMinute }) }) as const;
const late = 23 * 60;

/** 기존 연애 이야기의 `weekend()`와 같은 틀. 엄마의 전화에서 간다고 한 판의 주말 화면에만 본가가 나온다. */
function home() {
  const { title, description, result } = WEEKEND_PLACES[PASSBOOK_PLACE];
  return {
    ...story, age: 45, start: { weekendAfter: '10-10' }, minute: TIME.wakeMinute, days: 0,
    title, text: description, art: 'bills',
    appointment: true, requires: ['passbook-call:go'], warning: title, missed: '본가에 가기로 한 주말을 그냥 지나쳤다.',
    choices: {
      yes: { label: title, fact: result, kind: 'activity', minutes: 180, place: PASSBOOK_PLACE },
      no: { label: '이번에는 가지 않는다', fact: '이번 주말에는 본가에 가지 않았다.' },
    },
  } as const;
}

export const PASSBOOK_CARDS = {
  // A
  'passbook-call': {
    ...at(45, '10-10', 19 * 60 + 10, 0, late), art: 'messages',
    title: '엄마의 전화',
    text: '엄마의 전화다. “작은 집으로 옮기려고 짐을 줄인다. 누나 방은 지난달에 비웠다. 네 방 물건은 네가 봐야지. 주말에 올 수 있니?”',
    missed: '엄마의 전화를 받지 못했다.',
    choices: {
      go: { label: '주말에 간다', fact: '주말에 본가에 가서 내 방 짐을 정리하기로 했다.' },
      later: { label: '이번에는 어렵다', fact: '엄마에게 이번 주말에는 본가에 가기 어렵다고 했다.' },
    },
  },
  // B
  'passbook-home': home(),
  // C
  'passbook-open': {
    ...at(45, '10-13', 19 * 60 + 10, 1, late), art: 'passbook-box',
    when: HOME,
    title: '아버지 이름의 통장',
    text: '본가에서 가져온 상자 맨 위에 그 통장이 있다. 그날은 아버지께 묻지 못했다. 내가 돌이던 해에 두 주를 샀고 그 뒤로는 한 줄도 없다.',
    // 다음 날은 집 밖에서 열 수 있어 상자 앞이 아니라 떠올리는 글로 쓴다.
    nextDay: {
      art: 'messages',
      text: '상자 맨 위에 둔 그 통장이 자꾸 떠오른다. 그날은 아버지께 묻지 못했다. 내가 돌이던 해에 두 주를 샀고 그 뒤로는 한 줄도 없다.',
    },
    choices: {
      ask: { label: '아버지께 전화한다', fact: '아버지에게 전화를 걸어 서랍에서 나온 통장을 물었다.', kind: 'activity', minutes: 15 },
      keep: { label: '서랍에 넣어 둔다', fact: '아버지 이름의 통장을 묻지 않고 내 서랍 맨 아래 칸에 넣었다.' },
    },
  },
  // D
  'passbook-story': {
    ...at(45, '10-13', 19 * 60 + 10, 1, late), art: 'messages', chained: true,
    when: 'passbook-open:ask',
    title: '아버지의 대답',
    text: '아버지가 한참 말이 없다. “네 돌 반지 판 돈으로 샀다. 본전 오면 도로 사 놓으려 했지. 사십 년 넘게 안 온다. 네 거니 네가 정해라.”',
    missed: '대답을 못 한 채 전화가 끝났다.',
    choices: {
      sell: { label: '팔자고 한다', fact: '두 주를 팔자고 했다. 아버지는 사십 년 들고 있었으면 됐다고 했다.' },
      hold: { label: '그냥 두자고 한다', fact: '두 주를 그냥 두자고 했다. 아버지는 그럼 네가 들고 있으라고 했다.' },
    },
  },
  // E. 31,000원은 답장할 때 들어온다. 문자를 놓친 판은 돈을 말하는 컷과 엔딩이 없다(6절의 대체 문장).
  'passbook-sold': {
    ...at(45, '10-17', 15 * 60 + 10, 0, late), art: 'messages',
    when: PASSBOOK_SOLD,
    title: '아버지의 문자',
    text: '아버지의 문자다. “수요일에 지점 가서 팔았다. 돈이 오늘 나와서 31,000원 보낸다. 저녁 사 먹어라. 네 반지 값이다.”',
    choices: { seen: { label: '답장을 보낸다', fact: '아버지가 두 주를 판 돈 31,000원을 저녁값으로 보내왔다.', cost: -31_000 } },
  },
  // F
  'passbook-parcel': {
    ...at(45, '12-02', 19 * 60 + 30, 0, late), art: 'bills',
    when: STAYED,
    title: '본가에서 온 상자',
    text: '엄마가 부친 상자가 왔다. 내 방 물건들이다. 졸업 앨범 밑에 아버지 이름의 통장이 끼어 있다. 내가 돌이던 해에 두 주를 샀다.',
    choices: { seen: { label: '상자를 닫는다', fact: '본가에서 온 상자에서 아버지 이름의 통장이 나왔다.' } },
  },
  // G
  'passbook-father-call': {
    ...at(45, '12-05', 20 * 60 + 10, 0, late), art: 'messages',
    when: { any: ['passbook-open:keep', 'passbook-open:missed', 'passbook-parcel:*'] },
    title: '아버지의 전화',
    text: '아버지의 전화다. “짐 싸다 보니 네 방 서랍이 비었더라. 통장 네가 가져갔냐. 버리지는 마라. 네 돌 때 산 거다.”',
    variants: [{
      when: 'passbook-parcel:*',
      text: '아버지의 전화다. “상자에 통장 하나 딸려 갔지. 네 엄마가 모르고 넣었다. 버리지는 마라. 네 돌 때 산 거다.”',
    }],
    missed: '아버지의 전화를 받지 못했다.',
    choices: { seen: { label: '알겠다고 한다', fact: '아버지가 통장을 버리지 말라고 전화했다. 왜 못 팔았는지는 말하지 않았다.' } },
  },
  // H. 기본 문장은 「모르는 판」이다.
  'passbook-drawer': {
    ...at(67, '03-10', 14 * 60 + 30, 4), art: 'passbook-drawer',
    when: SAW,
    title: '종이 통장을 없앤다는 안내문',
    text: '증권사 안내문을 들고 서랍 맨 아래 칸을 연다. 아버지가 떠난 뒤로 처음이다. 왜 한 번도 안 팔았는지는 끝내 못 들었다.',
    variants: [
      {
        when: HELD,
        text: '증권사 안내문을 들고 서랍 맨 아래 칸을 연다. 아버지가 떠난 뒤로 처음이다. 통장은 그대로다. 본전이 왔는지는 찾아보지 않았다.',
        choices: { seen: { fact: '아버지가 못 판 두 주의 통장을 그대로 두고 서랍을 닫았다.' } },
      },
      {
        when: PASSBOOK_SOLD,
        text: '증권사 안내문을 들고 서랍 맨 아래 칸을 연다. 아버지가 떠난 뒤로 처음이다. 통장에는 판 줄이 없다. 아직도 두 주라고 적혀 있다.',
        choices: { seen: { fact: '이미 판 두 주가 그대로 적힌 아버지 통장을 서랍에 두었다.' } },
      },
    ],
    missed: '안내문을 뜯지 않았다.',
    choices: { seen: { label: '서랍을 닫는다', fact: '왜 안 팔았는지 듣지 못한 아버지 통장을 서랍에 그대로 두었다.' } },
  },
} as const satisfies Record<string, BundleCard>;

/**
 * 6절 45세 → 55세 전환 컷(영역 care, 우선순위 33). 같은 영역의 병원 동행 컷(32)보다 위다.
 * 놓쳐서 보지 못한 장면을 말하지 않도록, 컷이 기대는 기록을 모두 조건에 둔다. 위에서부터 처음 맞는 하나를 쓴다.
 */
const clip = (id: string, when: StoryClip['when'], text: string): StoryClip => ({
  id: `passbook-45-${id}`, age: 45, story: PASSBOOK_STORY, area: 'care', priority: 33, when, art: 'ledger', text,
});
export const PASSBOOK_CLIPS: readonly StoryClip[] = [
  clip('sold', { all: [PASSBOOK_SOLD, PASSBOOK_TEXT_READ] }, '아버지가 사십 년 넘게 들고 있던 두 주를 팔아 31,000원을 보내왔다.'),
  clip('sell', PASSBOOK_SOLD, '아버지에게 두 주를 팔자고 했다. 사십 년 넘게 들고 있던 두 주다.'),
  clip('held', HELD, '아버지의 통장을 받아 왔다. 내 돌 반지를 판 돈으로 산 두 주다.'),
  clip('called', 'passbook-father-call:seen', '아버지의 통장을 서랍에 넣었다. 버리지 말라는 전화가 왔다.'),
  clip('brought', HOME, '본가에서 가져온 아버지의 통장을 서랍 맨 아래 칸에 넣었다.'),
  clip('parcel', 'passbook-parcel:seen', '본가에서 온 아버지의 통장을 서랍 맨 아래 칸에 넣었다.'),
];

/** 6절 엔딩 문장(0편 9절의 셋째 자리, 소개팅 카페 뒤). 67세 서랍 카드를 본 판에만 쓴다. */
const ending = (when: StoryEnding['when'], text: string): StoryEnding =>
  ({ story: PASSBOOK_STORY, slot: 'afterCafe', when: { all: ['passbook-drawer:seen', when] }, text });
export const PASSBOOK_ENDINGS: readonly StoryEnding[] = [
  ending({ all: [PASSBOOK_SOLD, PASSBOOK_TEXT_READ] }, '아버지는 두 주를 판 돈을 저녁값으로 보내왔다. 31,000원이었다.'),
  ending(PASSBOOK_SOLD, '팔자고 한 두 주가 아버지의 통장에는 아직 그대로 적혀 있다.'),
  ending(HELD, '아버지가 사십 년 넘게 들고 있던 두 주를 내가 이어서 들고 있다.'),
  ending('passbook-drawer:seen', '아버지가 왜 그 두 주를 한 번도 팔지 않았는지는 끝내 듣지 못했다.'),
];

