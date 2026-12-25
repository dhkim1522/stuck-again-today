/**
 * 이야기 2 「다시 일어서는 사흘」. 대본은 `docs/game-2.0/revamp/stories/2-three-days.md`이고 문구는 이 파일에만 둔다.
 *
 * - 29·35·45·55세에 생애 첫 파산이 난 다음 거래일 07:30부터 사흘(`src/engine/threeDays.ts`).
 *   카드의 날짜는 판의 기록이 아니라 계좌로 정한다(`{ threeDays }`, `{ rebuy, after }`).
 * - 첫 카드에서 동기에게 털어놓거나(동기 길), 아끼던 옷을 중고로 내놓거나(옷 길), 새벽 일을 구한다(새벽 일 길).
 *   셋이 다 열린 판은 「혼자 해 본다」 뒤의 둘째 카드(T0b)에서 옷과 새벽 일을 고른다(대본 1절의 두 버튼 표).
 * - 다시 주식을 산 날 동기에게 문자를 보내고, 옷을 산 사람은 그날 밤 되살지 묻고, 새벽 일 길은 다음 날 아침 반장님의 답장을 받는다.
 * - 35세 첫날 아침에는 신용 거래가 열렸다는 알림을 한 번 띄운다(8절).
 *
 * 카드 키는 나이마다 따로 쓰고, 기록 ID는 `factStep`으로 나이와 상관없이 같게 둔다. 그래서 사흘은 생애 한 번이다.
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard, StoryVariant } from '../lifeStoryBundle.ts';
import type { StoryCond } from '../../engine/storyConditions.ts';
import type { StoryClip, StoryEnding } from './index.ts';

export const THREE_DAYS_STORY = 'three-days';
/** 새벽 일을 고른 기록(첫 카드, 「혼자 해 본다」 뒤의 둘째 카드). 이 선택이 계좌에 새벽 일당(`dawnShift`)을 남긴다 */
export const THREE_DAYS_DAWN_FACTS = ['three-days-start:dawn', 'three-days-self:dawn'] as const;
/** 화면에 내지 않는 기록. `STORY_HIDDEN_TEXT`와 같다(이 파일이 index를 import하면 순환이 생겨 따로 둔다) */
const HIDDEN = '·';

const CALL = 'three-days-start:call';
const DAWN = { any: THREE_DAYS_DAWN_FACTS } as const;
/** 옷을 중고로 올린 판 */
const CLOTHES = { any: ['three-days-start:clothes', 'three-days-self:clothes'] } as const;
/** 역 앞에서 옷을 판 판 */
const SOLD = { any: ['three-days-day2:honest', 'three-days-day2:smile'] } as const;
/** 내놓을 옷이 있는 판(`threeDaysOutfit`). 옷장으로 정하는 값이라 버튼 조건에만 쓰고 카드 조건에는 쓰지 않는다 */
const HAS_OUTFIT = '@three-days:clothes';
/** 고깃집에 간 판 */
const WENT = { any: ['three-days-day2:again', 'three-days-day2:unsure'] } as const;
/** 저녁에 못 간 판 */
const SKIPPED = 'three-days-day2:missed';
const PROMISED = 'three-days-day3:seen';
const RETURNED = 'three-days-return:seen';

type Age = 29 | 35 | 45 | 55;
const story = { story: THREE_DAYS_STORY } as const;
const late = 23 * 60;
const lunch = 12 * 60 + 20;
const evening = 18 * 60;
/** 사흘 첫날에서 n 거래일 뒤 */
const on = (age: Age, n: number, minute: number) =>
  ({ ...story, age, start: { threeDays: n }, minute, days: 0, untilMinute: late }) as const;

/** 동기에게 털어놓을 수 있는 판. 29세는 같은 직장, 35세부터는 첫날 저녁을 같이 먹은 판(1절) */
const friend = (age: Age): StoryCond =>
  age === 29 ? { any: ['@three-days:first-job', 'coworker-dinner:attended'] } : 'coworker-dinner:attended';

/** 사흘 첫 카드의 본문. 직장이 없는 판은 출근 알람 대신 지우지 않은 알람이 울린다(빈 계좌의 아침) */
const startText = (head: string, debt: string, alarm: string) => `${head} ${debt} 당분간 주식은 살 수 없다. ${alarm}`;
const SETTLED = '파산 절차가 끝났다.';
const CREDIT_END = '반대매매 문자로 시작한 일이 파산으로 끝났다.';
const HALVED = '남은 빚은 절반을 덜어 냈고';
const KEPT = '빚은 덜지 못한 채 남았고';
const ALARM = '알람은 평소처럼 일곱 시에 울렸다.';
const ALARM_UNTIMED = '알람은 평소처럼 울렸다.';
const JOBLESS_ALARM = '지우지 않은 알람이 일곱 시에 울렸다.';
const JOBLESS_ALARM_UNTIMED = '지우지 않은 알람이 울렸다.';
const START_TEXT = startText(SETTLED, HALVED, ALARM);
const JOBLESS = '@three-days:jobless';
/** 뒤의 변형이 앞의 글을 덮는다 */
const START_VARIANTS: readonly StoryVariant[] = [
  { when: '@three-days:kept', text: startText(SETTLED, KEPT, ALARM) },
  { when: '@three-days:credit', text: startText(CREDIT_END, HALVED, ALARM_UNTIMED) },
  { when: { all: ['@three-days:credit', '@three-days:kept'] }, text: startText(CREDIT_END, KEPT, ALARM_UNTIMED) },
  { when: JOBLESS, text: startText(SETTLED, HALVED, JOBLESS_ALARM) },
  { when: { all: [JOBLESS, '@three-days:kept'] }, text: startText(SETTLED, KEPT, JOBLESS_ALARM) },
  { when: { all: [JOBLESS, '@three-days:credit'] }, text: startText(CREDIT_END, HALVED, JOBLESS_ALARM_UNTIMED) },
  { when: { all: [JOBLESS, '@three-days:credit', '@three-days:kept'] }, text: startText(CREDIT_END, KEPT, JOBLESS_ALARM_UNTIMED) },
];

/** T0 빈 계좌의 아침(2절). 열린 길만 버튼으로 낸다. 길이 셋이면 「누구에게 말할 것인가」만 묻는다(1절) */
function start(age: Age) {
  const three = { all: [friend(age), HAS_OUTFIT] } as const;
  return {
    ...on(age, 0, 7 * 60 + 30), factStep: 'three-days-start', art: 'bills',
    title: '빈 계좌의 아침',
    text: START_TEXT,
    variants: START_VARIANTS,
    choices: {
      call: {
        label: age === 29 ? '동기에게 말한다' : '동기에게 전화한다', fact: '동기에게 계좌가 비었다고 털어놓았다.',
        kind: 'activity', minutes: 30, when: friend(age),
      },
      self: { label: '혼자 해 본다', fact: '누구에게도 말하지 않고 혼자 해 보기로 했다.', when: three },
      clothes: { ...LIST, when: { all: [HAS_OUTFIT], none: [friend(age)] } },
      dawn: { ...DAWN_CHOICE, when: { none: [three] } },
      pass: { label: '평소대로 지낸다', fact: '평소대로 지내기로 했다.', when: { none: [friend(age), HAS_OUTFIT] } },
    },
  } as const;
}

/** 옷을 중고로 올린다. `{옷}`과 `{값}`은 화면이 고른 옷의 이름과 판 값으로 바꿔 쓴다 */
const LIST = { label: '옷을 내놓는다', fact: '{옷}{을/를} 중고마당에 {값}원에 올렸다.', outfit: 'list' } as const;
const DAWN_CHOICE = { label: '새벽 일을 구한다', fact: '새벽 물류 센터 일을 사흘 치 구했다.' } as const;

/**
 * T0b 「혼자 해 본다」 뒤의 둘째 카드. 같은 날 퇴근해 집에 온 19:00, 23:00까지(08:00은 회사라 「방을 둘러본다」와 맞지 않는다).
 * 놓치면 사흘이 여기서 끝난다
 */
function self(age: Age) {
  return {
    ...on(age, 0, 19 * 60), factStep: 'three-days-self', art: 'bills', when: 'three-days-start:self',
    title: '방 안에 있는 것',
    text: '방을 둘러본다. 아끼던 {옷}{이/가} 눈에 들어온다. 휴대폰에는 새벽 물류 센터 사람 구하는 글이 떠 있다.',
    choices: { clothes: { ...LIST, when: HAS_OUTFIT }, dawn: DAWN_CHOICE },
  } as const;
}

/** D1 동기의 대답(3절). `{내일}`은 둘째 날이고 화면이 요일로 바꿔 쓴다 */
function call1(age: Age) {
  return {
    ...on(age, 0, lunch), factStep: 'three-days-day1', art: 'messages', when: CALL,
    title: age === 29 ? '동기의 대답' : '오랜만에 건 전화',
    text: age === 29
      ? '동기에게 말했다. “얼마 남았는데.” “영.” “그럼 더 잃을 것도 없네. {내일} 저녁 비워. 내가 산다.”'
      : '연락처를 한참 내려 동기를 찾았다. “얼마 남았는데.” “영.” “더 잃을 것도 없네. {내일} 저녁 비워. 내가 산다.”',
    choices: { seen: { label: '알겠다고 한다', fact: '동기가 저녁을 사겠다고 했다.' } },
  } as const;
}

/** D2 고깃집 */
function call2(age: Age) {
  const choice = (label: string, fact: string) => ({ label, fact, kind: 'activity', minutes: 90 }) as const;
  return {
    ...on(age, 1, 18 * 60 + 30), factStep: 'three-days-day2', art: 'dinner-story', when: CALL, place: { label: '고깃집', street: true },
    title: '동기가 사는 고기',
    text: age === 29
      ? '입사 첫날 내가 안 간 그 고깃집이다. “나도 작년에 반 토막 났어. 우리 엄마는 아직 적금인 줄 알아. 다시 할 거야?”'
      : '동기가 고기를 뒤집는다. “나도 회사 옮기고 한 번 다 날렸어. 집에서는 아직 적금인 줄 알아. 다시 할 거야?”',
    ...(age === 29 && {
      variants: [{
        when: 'coworker-dinner:attended',
        text: '입사 첫날 그 고깃집이다. 동기가 고기를 뒤집는다. “나도 작년에 반 토막 났어. 우리 엄마는 아직 적금인 줄 알아. 다시 할 거야?”',
      }],
    }),
    missed: '동기와의 저녁 자리에 가지 못했다.',
    choices: {
      again: choice('다시 한다고 한다', '동기에게 다시 해 보겠다고 말했다. 고깃값은 동기가 냈다.'),
      unsure: choice('모르겠다고 한다', '동기에게 아직 모르겠다고 말했다. 고깃값은 동기가 냈다.'),
    },
  } as const;
}

/**
 * D3 동기의 부탁. 29세에 같은 직장이면 점심에 마주 보고 말하고, 그 밖에는 저녁에 문자로 온다(6절의 퇴사·이직).
 * 판정은 카드를 띄울 때의 직장으로 하므로, 사흘 도중 그만두면 저녁 문자로 바뀐다.
 */
function call3(age: Age, minute: number, texted: boolean) {
  const open = texted ? '동기의 문자가 와 있다.' : '동기가 말한다.';
  return {
    ...on(age, 2, minute), factStep: 'three-days-day3', art: 'messages',
    when: age === 29 ? { all: [CALL, texted ? { none: ['@three-days:first-job'] } : '@three-days:first-job'] } : CALL,
    title: '동기의 부탁',
    text: `${open} “다시 사는 날 뭘 샀는지만 문자해. 말리진 않을게. 따라 사지도 않고. 그냥 알고 있으려고.”`,
    variants: [
      { when: 'three-days-day2:unsure', text: `${open} “안 해도 돼. 근데 하게 되면 뭘 샀는지만 문자해. 말리진 않을게.”` },
      { when: SKIPPED, text: '동기의 문자가 와 있다. “못 온 건 괜찮아. 고기는 다음에 먹자. 다시 사는 날 뭘 샀는지만 문자해. 말리진 않을게.”' },
    ],
    choices: { seen: { label: '그러겠다고 한다', fact: '다시 주식을 사는 날 동기에게 문자를 보내기로 했다.' } },
  } as const;
}

/** D4 다시 산 날의 문자. 셋째 날부터 처음 산 날 19:00. `{종목}`은 그날 처음 산 종목이다 */
function call4(age: Age) {
  return {
    ...story, age, start: { rebuy: 0, after: 2 }, minute: 19 * 60, days: 0, untilMinute: late,
    factStep: 'three-days-return', art: 'messages', when: { all: [CALL, PROMISED] },
    title: '다시 산 날의 문자',
    text: '동기에게 문자를 보냈다. “{종목} 샀어.” 답은 늦게 왔다. “그래. 말리진 않는다고 했다. 고기는 익절하면 네가 사.”',
    variants: [{
      when: SKIPPED,
      text: '동기에게 문자를 보냈다. “{종목} 샀어.” 답은 늦게 왔다. “그래. 말리진 않는다고 했다. 못 먹은 고기는 익절하면 먹자.”',
    }],
    choices: { seen: { label: '휴대폰을 내려놓는다', fact: '다시 주식을 산 날 동기에게 무엇을 샀는지 알렸다.' } },
  } as const;
}

/** 새벽 일 카드가 열린 동안의 장소. 일터의 장면이 없어 집 밖 거리를 띄운다. 닫으면 집으로 돌아온다 */
const DAWN_PLACE = { label: '물류센터', street: true } as const;

/** W1~W3 새벽 일(4절). 일은 05:00~07:00, 카드는 일을 마친 07:00에 뜬다. 일당은 sync가 넣는다 */
function dawn1(age: Age) {
  return {
    ...on(age, 1, 7 * 60), factStep: 'three-days-day1', art: 'three-days-warehouse', when: DAWN, place: DAWN_PLACE,
    title: '새벽 다섯 시의 상자',
    text: '반장님이 장갑을 던져 준다. “주식?” “네…” “이번 달에 자네가 셋째야. 허리 말고 무릎으로 들어.”',
    choices: { seen: { label: '장갑을 낀다', fact: '새벽 물류 센터에서 상자를 날랐다. 일당은 7만 원이다.' } },
  } as const;
}

function dawn2(age: Age) {
  return {
    ...on(age, 2, 7 * 60), factStep: 'three-days-day2', art: 'three-days-warehouse', when: DAWN, place: DAWN_PLACE,
    title: '십 분의 쉬는 시간',
    text: '쉬는 시간에 휴대폰을 꺼냈다. 반장님이 본다. “장은 아홉 시에 열려. 지금은 상자가 먼저야.”',
    choices: {
      pocket: { label: '휴대폰을 넣는다', fact: '휴대폰을 넣고 상자를 날랐다. 반장님이 믹스커피를 뽑아 줬다.' },
      peek: { label: '종가를 본다', fact: '쉬는 시간에 종가를 봤다. 반장님은 혀를 차고 믹스커피를 뽑아 줬다.' },
    },
  } as const;
}

function dawn3(age: Age) {
  return {
    ...on(age, 3, 7 * 60), factStep: 'three-days-day3', art: 'three-days-warehouse', when: DAWN, place: DAWN_PLACE,
    title: '사흘째의 봉투',
    text: '반장님이 봉투를 준다. “다시 사게 되면 문자 넣어. 명단에서 지워야 하니까. 지워지는 사람이 드물어.”',
    choices: { seen: { label: '번호를 받는다', fact: '사흘 일을 마쳤다. 다시 주식을 사면 반장님께 문자를 넣기로 했다.' } },
  } as const;
}

/** W4 새벽 네 시의 답장. 넷째 날부터 처음 산 날의 다음 거래일 07:10 */
function dawn4(age: Age) {
  return {
    ...story, age, start: { rebuy: 1, after: 3 }, minute: 7 * 60 + 10, days: 0, untilMinute: late,
    factStep: 'three-days-return', art: 'messages', when: { all: [DAWN, PROMISED] },
    title: '새벽 네 시의 답장',
    text: '다시 산 날 반장님께 문자를 넣었다. 답은 새벽 네 시에 와 있다. “명단에서 지웠다. 다시 오지 마라.”',
    variants: [{ when: '@three-days:jobless', choices: { seen: { label: '하루를 시작한다' } } }],
    choices: { seen: { label: '출근한다', fact: '반장님이 나를 새벽 일 명단에서 지웠다.' } },
  } as const;
}

/**
 * C1 첫 문의(5절). 첫날 21:00, 23:00까지. 21:00 뒤에 올린 판은 올리고 바로 뜬다(D1과 같다).
 * `{모레}`는 셋째 날, `{내일}`은 둘째 날이다. 주말이 끼면 요일 이름이 된다.
 */
function clothes1(age: Age) {
  return {
    ...on(age, 0, 21 * 60), factStep: 'three-days-day1', art: 'messages', when: CLOTHES,
    title: '중고마당의 첫 문의',
    text: '중고마당에 올린 {옷}에 문의가 왔다. “{모레} 면접인데 편하게 입고 오래요. 그 말이 제일 어렵네요. {내일} 저녁에 받을 수 있을까요?”',
    choices: { seen: { label: '그러자고 답한다', fact: '면접에 입을 옷을 찾는 사람과 역 앞에서 만나기로 했다.' } },
  } as const;
}

/** C2 역 앞의 직거래. 둘째 날 19:00. 고르면 판 값이 들고 옷이 옷장에서 빠진다. 놓치면 옷은 남고 이 길은 끝난다 */
function clothes2(age: Age) {
  const sell = (label: string, fact: string) => ({ label, fact, kind: 'activity', minutes: 30, outfit: 'sell' }) as const;
  return {
    ...on(age, 1, 19 * 60), factStep: 'three-days-day2', art: 'three-days-handover', when: CLOTHES, place: { label: '역 앞', street: true },
    title: '역 앞의 직거래',
    text: '역 앞에서 옷을 건넸다. 산 사람이 옷감을 만져 본다. “거의 새 옷인데 왜 파세요?”',
    missed: '역 앞의 약속에 나가지 못했다. 옷은 팔지 않았다.',
    choices: {
      honest: sell('주식이라고 한다', '옷을 판 이유를 주식이라고 말했다. 산 사람은 고개만 끄덕였다.'),
      smile: sell('그냥 웃는다', '옷을 판 이유는 말하지 않았다. 돈은 봉투째 받았다.'),
    },
  } as const;
}

/** C3 면접 날의 문자. 셋째 날 21:00 */
function clothes3(age: Age) {
  return {
    ...on(age, 2, 21 * 60), factStep: 'three-days-day3', art: 'messages', when: SOLD,
    title: '면접 날의 문자',
    text: '옷을 산 사람의 문자다. “면접 잘 봤어요. 옷 덕이라고 치려고요. 주식도 잘되시길요. 저는 적금만 해요.”',
    variants: [{ when: 'three-days-day2:smile', text: '옷을 산 사람의 문자다. “면접 잘 봤어요. 옷 덕이라고 치려고요. 좋은 옷 싸게 주셔서 고맙습니다.”' }],
    choices: { seen: { label: '잘됐다고 답한다', fact: '옷을 산 사람이 면접을 잘 봤다고 알려 왔다.' } },
  } as const;
}

/**
 * C4 같은 값. 셋째 날부터 처음 산 날 21:00, 23:00까지(D4와 같은 시작이라 점심 내기가 쉬는 날이 늘지 않는다).
 * 판 뒤 상점에서 같은 옷을 다시 산 판에는 되살 옷이 없어 「되산다」를 내지 않는다.
 */
function clothes4(age: Age) {
  return {
    ...story, age, start: { rebuy: 0, after: 2 }, minute: 21 * 60, days: 0, untilMinute: late,
    factStep: 'three-days-return', art: 'messages', when: { all: [CLOTHES, PROMISED] },
    title: '안 읽은 메시지',
    text: '그 옷이 생각나 중고마당을 열었다. 메시지가 와 있다. “합격했어요. 주식 때문에 파신다고 했죠. 같은 값에 돌려 드릴까요?”',
    variants: [{
      when: 'three-days-day2:smile',
      text: '그 옷이 생각나 중고마당을 열었다. 메시지가 와 있다. “합격했어요. 회사에서 근무복을 주네요. 같은 값에 돌려 드릴까요?”',
    }],
    shortfall: '되살 돈이 부족해요.',
    choices: {
      buyback: {
        label: '되산다', fact: '판 값 그대로 옷을 되샀다. 종이 가방에 박하사탕이 하나 들어 있었다.', outfit: 'buyback',
        when: { none: ['@three-days:outfit-owned'] },
      },
      leave: { label: '그 사람에게 둔다', fact: '옷은 그 사람에게 두었다. 쉬는 날에 입으라고 답했다.' },
    },
  } as const;
}

export const THREE_DAYS_CARDS = {
  'three-days-start-29': start(29),
  'three-days-call1-29': call1(29),
  'three-days-call2-29': call2(29),
  'three-days-call3-29': call3(29, lunch, false),
  'three-days-call3-29-text': call3(29, evening, true),
  'three-days-call4-29': call4(29),
  'three-days-dawn1-29': dawn1(29),
  'three-days-dawn2-29': dawn2(29),
  'three-days-dawn3-29': dawn3(29),
  'three-days-dawn4-29': dawn4(29),
  'three-days-start-35': start(35),
  'three-days-self-35': self(35),
  'three-days-clothes1-35': clothes1(35),
  'three-days-clothes2-35': clothes2(35),
  'three-days-clothes3-35': clothes3(35),
  'three-days-clothes4-35': clothes4(35),
  'three-days-call1-35': call1(35),
  'three-days-call2-35': call2(35),
  'three-days-call3-35': call3(35, evening, false),
  'three-days-call4-35': call4(35),
  'three-days-dawn1-35': dawn1(35),
  'three-days-dawn2-35': dawn2(35),
  'three-days-dawn3-35': dawn3(35),
  'three-days-dawn4-35': dawn4(35),
  'three-days-start-45': start(45),
  'three-days-self-45': self(45),
  'three-days-clothes1-45': clothes1(45),
  'three-days-clothes2-45': clothes2(45),
  'three-days-clothes3-45': clothes3(45),
  'three-days-clothes4-45': clothes4(45),
  'three-days-call1-45': call1(45),
  'three-days-call2-45': call2(45),
  'three-days-call3-45': call3(45, evening, false),
  'three-days-call4-45': call4(45),
  'three-days-dawn1-45': dawn1(45),
  'three-days-dawn2-45': dawn2(45),
  'three-days-dawn3-45': dawn3(45),
  'three-days-dawn4-45': dawn4(45),
  'three-days-start-55': start(55),
  'three-days-self-55': self(55),
  'three-days-clothes1-55': clothes1(55),
  'three-days-clothes2-55': clothes2(55),
  'three-days-clothes3-55': clothes3(55),
  'three-days-clothes4-55': clothes4(55),
  'three-days-call1-55': call1(55),
  'three-days-call2-55': call2(55),
  'three-days-call3-55': call3(55, evening, false),
  'three-days-call4-55': call4(55),
  'three-days-dawn1-55': dawn1(55),
  'three-days-dawn2-55': dawn2(55),
  'three-days-dawn3-55': dawn3(55),
  'three-days-dawn4-55': dawn4(55),
  /** 8절 신용 알림. 35세 첫 거래일 08:00에 한 번만, 확인만 받는다. 45·55세에는 다시 뜨지 않는다 */
  'credit-notice': {
    ...story, age: 35, start: { afterStart: 0 }, minute: 8 * 60, days: 0, untilMinute: late, art: 'messages',
    title: '신용 거래가 열렸어요',
    text: '내 돈만큼 더 빌려 살 수 있어요. 연 8% 이자가 붙고, 담보가 모자라면 다음 날 아침 8시에 대신 팔아요.',
    choices: { seen: { label: '확인', fact: HIDDEN } },
  },
} as const satisfies Record<string, BundleCard>;

/**
 * 3절 끝 「같은 해의 기존 동기 카드」. 35세 사흘에서 동기 길을 걸은 판은 05-09 「동기에게 온 연락」이 「예전에」를 쓰지 않는다.
 * `@three-days:open`은 이 장에 사흘이 열린 판이다(앞 장의 사흘에는 쓰지 않는다).
 */
const REPLY_TEXT = '동기와 입사 첫날의 불판 사진 이야기를 나눴다.';
export const THREE_DAYS_CARD_VARIANTS = {
  'dinner-reconnect': [
    {
      when: { all: ['@three-days:open', CALL, WENT] },
      text: '고기를 사 줬던 동기에게 연락이 온다. 입사 첫날의 불판 사진을 아직 가지고 있느냐고 묻는다.',
      choices: { reply: { fact: REPLY_TEXT } },
    },
    {
      when: { all: ['@three-days:open', CALL, SKIPPED] },
      text: '계좌 얘기를 들어 준 동기에게 연락이 온다. 입사 첫날의 불판 사진을 아직 가지고 있느냐고 묻는다.',
      choices: { reply: { fact: REPLY_TEXT } },
    },
  ],
} as const satisfies Record<string, readonly StoryVariant[]>;

/** 바뀐 답장 기록이 고르는 「동기에게 온 연락」 컷은 같은 문장을 쓴다 */
export const THREE_DAYS_CLIP_TEXTS = { [REPLY_TEXT]: REPLY_TEXT } as const;

/** 7절 나이 전환 컷(영역 home, 우선순위 30). 위에서부터 처음 맞는 하나를 쓴다. 길을 조건에 꼭 넣는다 */
const clip = (age: Age, id: string, when: StoryCond, art: 'message' | 'alley', text: string): StoryClip => ({
  id: `three-days-${age}-${id}`, age, story: THREE_DAYS_STORY, area: 'home', priority: 30, when, art, text,
});
const clips = (age: Age): StoryClip[] => [
  clip(age, 'call-returned', { all: [CALL, RETURNED, WENT] }, 'message', '계좌가 비었던 주에 동기와 고기를 먹었다. 다시 산 날 문자를 보냈다.'),
  clip(age, 'call-returned-skipped', { all: [CALL, RETURNED, SKIPPED] }, 'message', '계좌가 비었던 주에 동기에게 털어놓았다. 다시 산 날 문자를 보냈다.'),
  clip(age, 'call-went', { all: [CALL, WENT] }, 'message', '계좌가 비었던 주에 동기가 고기를 샀다. 동기네 집은 아직 적금인 줄 안다.'),
  clip(age, 'call-promised', { all: [CALL, SKIPPED, PROMISED] }, 'message', '계좌가 비었던 주에 동기에게 털어놓았다. 고기는 다음에 먹기로 했다.'),
  clip(age, 'call', { all: [CALL, SKIPPED] }, 'message', '계좌가 비었던 주에 동기에게 그 얘기를 털어놓았다.'),
  clip(age, 'dawn-returned', { all: [DAWN, RETURNED] }, 'alley', '사흘 동안 새벽에 상자를 날랐다. 반장님은 나를 명단에서 지웠다.'),
  clip(age, 'dawn-third', { all: [DAWN, 'three-days-day1:seen'] }, 'alley', '사흘 동안 새벽에 상자를 날랐다. 그달에 내가 셋째라고 했다.'),
  clip(age, 'dawn', { all: [DAWN, 'three-days-day1:missed'] }, 'alley', '사흘 동안 새벽에 상자를 날랐다. 일당은 하루 7만 원이었다.'),
  clip(age, 'clothes-buyback', 'three-days-return:buyback', 'message', '아끼던 옷을 팔았다가 같은 값에 되샀다. 산 사람은 면접에 붙었다.'),
  clip(age, 'clothes-leave', 'three-days-return:leave', 'message', '아끼던 옷을 팔았다. 산 사람은 면접에 붙었고 옷은 거기 두었다.'),
  clip(age, 'clothes-interview', { all: [SOLD], any: ['three-days-day1:seen', 'three-days-day3:seen'] }, 'message',
    '아끼던 옷을 면접 보러 가는 사람에게 팔았다.'),
  clip(age, 'clothes', SOLD, 'message', '아끼던 옷을 역 앞에서 팔았다. 산 사람은 옷감을 만져 봤다.'),
];
export const THREE_DAYS_CLIPS: readonly StoryClip[] = [...clips(29), ...clips(35), ...clips(45), ...clips(55)];

/** 7절 엔딩(0편 9절의 일곱째 자리, 55세 인계 뒤). 돌아오는 장면까지 본 판만. 67세에 동기와 저녁을 먹은 판은 기존 문장이 먼저다 */
const ending = (when: StoryCond, text: string): StoryEnding =>
  ({ story: THREE_DAYS_STORY, slot: 'afterCareer', when: { all: [RETURNED, when], none: ['dinner-later:meet'] }, text });
export const THREE_DAYS_ENDINGS: readonly StoryEnding[] = [
  ending({ all: [CALL, WENT] }, '계좌가 비었던 주에 고기를 사 준 동기가 있다. 고깃값은 아직 못 갚았다.'),
  ending({ all: [CALL, SKIPPED] }, '다시 산 날 무엇을 샀는지 알린 동기가 있다. 같이 먹기로 한 고기는 아직이다.'),
  ending(DAWN, '새벽 일 명단에는 지금도 내 이름이 없다. 반장님이 지워 줬다.'),
  // 옷 길의 돌아오는 장면은 `:seen`이 아니라 고른 버튼으로 남는다
  { story: THREE_DAYS_STORY, slot: 'afterCareer', when: { all: ['three-days-return:buyback'], none: ['dinner-later:meet'] },
    text: '그 옷은 아직 옷장에 있다. 한 번 팔았다가 같은 값에 되산 옷이다.' },
  { story: THREE_DAYS_STORY, slot: 'afterCareer', when: { all: ['three-days-return:leave'], none: ['dinner-later:meet'] },
    text: '팔았던 옷을 입고 면접에 붙은 사람이 있다. 지금도 가끔 그 옷이 생각난다.' },
];
