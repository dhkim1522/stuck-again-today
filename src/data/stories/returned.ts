/**
 * 이야기 3 「돌아온 사람」. 대본은 `docs/game-2.0/revamp/stories/3-returned.md`이고 문구는 이 파일에만 둔다.
 *
 * - 지안 판(35세 11월): 6월에 지안과의 교제를 정리한 판. 지금 만나는 사람은 첫 메시지가 열릴 때 `returned-partner`로 정한다.
 * - 소개팅 상대 판(45세 11월): 4월에 교제 중이던 소개팅 상대와 관계를 마친 판. 카드 키 끝이 `-45`이고 기록 ID는 지안 판과 같다.
 * - 결혼식: 지안 판은 45세 3월, 소개팅 상대 판은 55세 9월.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard } from '../lifeStoryBundle.ts';
import type { StoryClip, StoryEnding } from './index.ts';
import {
  REUNION_DATING, REUNION_DATING_FACTS, REUNION_FOLLOW_UP_DATING, RUNNING_DATING_FACTS, RUNNING_ENDED,
} from '../romanceStoryCopy.ts';
import { TIME } from '../time.ts';
import { WEEKEND_PLACES, type WeekendPlace } from '../weekend.ts';

export const RETURNED_STORY = 'returned';
export const RETURNED_PARTNER_HAEWON = 'returned-partner:haewon';
export const RETURNED_PARTNER_BLIND = 'returned-partner:blind';
export const RETURNED_PARTNER_NONE = 'returned-partner:none';
/** 옛 사람과 다시 만나는 판정은 이 기록 하나다(대본 12절). */
export const RETURNED_AGAIN = 'returned-again:go';
/** 지금 사람과 끝나는 판정은 이 둘뿐이다(대본 12절). */
export const RETURNED_BREAK = 'returned-confess:break';
export const RETURNED_LET_PARTNER = 'returned-rain-partner:let';
export const RETURNED_JIAN = 'returned-board:';
export const RETURNED_BLIND = 'returned-cafe:';

/** 45세 4월 카드에서 교제 중이던 판이 「관계를 마친다」를 고른 결과(대본 13절). */
export const APRIL_END_KEY_FACT = '서로 이야기를 나누고 관계를 마쳤다. 내 집 열쇠는 그 사람에게 남았다.';

const HAEWON = RETURNED_PARTNER_HAEWON;
const BLIND = RETURNED_PARTNER_BLIND;
const NONE = RETURNED_PARTNER_NONE;
const PARTNER = { any: [HAEWON, BLIND] } as const;
const CAFE = 'returned-cafe:*';
/** 지안 판의 그해가 끝났다는 기록 */
const JIAN_ENDED = { any: ['returned-after:*', 'returned-left:*', 'returned-settle:*', 'returned-again:*'] } as const;

const story = { story: RETURNED_STORY } as const;
const at = (age: number, date: string, minute: number, days: number, untilMinute?: number) =>
  ({ ...story, age, start: { date }, minute, days, ...(untilMinute !== undefined && { untilMinute }) }) as const;
const evening = 18 * 60 + 40;
const late = 23 * 60;
const hour = { kind: 'activity', minutes: 60 } as const;
// 집 밖에서 벌어지는 저녁 카드의 장소 글. 모두 그날 날씨의 밤 퇴근길 거리를 배경으로 쓴다(식당·카페 안 장면은 없다)
const PARK_PLACE = { label: '공원', street: true } as const;
const DINNER_PLACE = { label: '식당', street: true } as const;
const CAFE_PLACE = { label: '카페', street: true } as const;
const ALLEY_PLACE = { label: '골목', street: true } as const;
// 3회차 검수 14번: 18:40에 건물 앞에서 여는 카드. 장소가 없으면 시간표의 편의점이 뜬다.
const GUARD_PLACE = { label: '경비실', street: true } as const;
const MAILBOX_PLACE = { label: '우편함', street: true } as const;

/** 기존 연애 이야기의 `weekend()`와 같은 틀. 평일 청첩장에서 가겠다고 한 판의 주말 화면에만 장소가 나온다. */
function wedding(age: number, date: string, place: WeekendPlace, declined: string, missed: string) {
  const { title, description, result } = WEEKEND_PLACES[place];
  return {
    ...story, age, factStep: 'returned-wedding', start: { weekendAfter: date }, minute: TIME.wakeMinute, days: 0,
    title, text: description, art: 'romance-reunion',
    appointment: true, requires: ['returned-wedding-invite:go'], warning: title, missed,
    choices: {
      yes: { label: title, fact: result, kind: 'activity', minutes: 120, cost: 50_000, place },
      no: { label: '이번에는 가지 않는다', fact: declined },
    },
  } as const;
}

export const RETURNED_CARDS = {
  // R0
  'returned-board': {
    ...at(35, '11-01', evening, 0, late), art: 'returned-board-autumn', place: ALLEY_PLACE,
    when: { all: [RUNNING_ENDED, { any: RUNNING_DATING_FACTS }], none: ['returned-*'] },
    title: '다시 붙은 모임 글',
    text: '저녁 골목 게시판에 달리기 모임 글이 다시 붙었다. 올해 마지막 달리기라고 한다. 연락처는 여전히 지안이다. 그 앞에 잠시 섰다.',
    choices: { seen: { label: '지나간다', fact: '게시판에서 달리기 모임 글과 지안의 이름을 다시 봤다.' } },
  },
  // R1
  'returned-contact': {
    ...at(35, '11-08', 22 * 60 + 10, 1, 20 * 60 + 30), art: 'returned-night-message',
    when: 'returned-board:*',
    marks: [
      { fact: HAEWON, when: { any: REUNION_DATING_FACTS } },
      { fact: BLIND, when: '@blind-date:dating' },
      { fact: NONE },
    ],
    // 다음 날 저녁까지 열려 있어 제목과 글에 메시지가 온 때를 적고, 다음 날에는 밤 그림 대신 휴대폰 그림을 쓴다.
    title: '지안의 메시지',
    text: '밤 열 시에 온 지안의 메시지다. “지난주에 게시판 앞에 서 있는 거 봤어. 부르려다 말았어. 네 우산이 아직 우리 집에 있더라.”',
    nextDay: { art: 'messages' },
    variants: [{
      when: 'returned-board:missed',
      text: '밤 열 시에 온 지안의 메시지다. “게시판에 글 붙이다 네 생각이 났어. 잘 지내? 네 우산이 아직 우리 집에 있더라.”',
    }],
    choices: {
      reply: { label: '답장한다', fact: '지안에게 잘 지낸다고, 우산은 잊고 있었다고 답했다.' },
      leave: { label: '읽고 둔다', fact: '지안의 메시지를 읽고 답하지 않았다.' },
    },
  },
  // R2
  'returned-tell': {
    ...at(35, '11-09', 21 * 60, 0, late), art: 'messages',
    when: { all: [PARTNER, { any: ['returned-contact:reply', 'returned-contact:leave'] }] },
    title: '해원과의 통화',
    text: '해원이 다른 도시 일자리 얘기를 하다 말고 묻는다. “너 오늘 말이 짧다. 무슨 일 있어?”',
    variants: [
      { when: 'returned-contact:leave', choices: { tell: { fact: '해원에게 지안의 연락을 말했다. 답하지 않았다는 것도.' } } },
      {
        when: BLIND, title: '밤의 통화',
        text: '주말에 그 카페에 가자던 이 사람이 말을 멈춘다. “오늘 목소리가 다르네요. 무슨 일 있어요?”',
        choices: {
          tell: { fact: '이 사람에게 지안의 연락과 내가 보낸 답장을 말했다.' },
          hide: { fact: '이 사람에게 피곤하다고만 하고 전화를 끊었다.' },
        },
      },
      { when: { all: [BLIND, 'returned-contact:leave'] }, choices: { tell: { fact: '이 사람에게 지안의 연락을 말했다. 답하지 않았다는 것도.' } } },
    ],
    choices: {
      tell: { label: '어젯밤 일을 말한다', fact: '해원에게 지안의 연락과 내가 보낸 답장을 말했다.' },
      hide: { label: '피곤하다고 한다', fact: '해원에게 피곤하다고만 하고 전화를 끊었다.' },
    },
  },
  // R3a
  'returned-second': {
    ...at(35, '11-10', 19 * 60 + 40, 1, late), art: 'messages',
    when: { any: ['returned-tell:tell', { all: [NONE, 'returned-contact:*'] }] },
    title: '지안의 두 번째 메시지',
    text: '지안이다. “금요일 저녁 일곱 시 반에 공원 입구로 우산 갖고 나갈게. 나 다음 달에 이사 가. 싫으면 경비실에 둘게.”',
    variants: [
      {
        when: { all: [NONE, { any: ['returned-contact:leave', 'returned-contact:missed'] }] },
        text: '지안이다. “답 없어도 괜찮아. 나 다음 달에 이사 가. 금요일 저녁에 네 우산 갖고 공원 입구로 갈게. 안 오면 경비실에 둘게.”',
      },
      {
        when: { all: [HAEWON, 'returned-contact:reply'] },
        text: '지안이 다음 달에 이사 간다며 금요일 저녁 공원 입구에서 우산을 주겠단다. 해원은 말했다. “다녀와. 근데 답장부터 한 건 좀 그렇다.”',
      },
      {
        when: { all: [HAEWON, 'returned-contact:leave'] },
        text: '지안이 다음 달에 이사 간다며 금요일 저녁 공원 입구에서 우산을 주겠단다. 해원은 말했다. “우산은 받아야지. 다녀와서 전화해.”',
      },
      {
        when: { all: [BLIND, 'returned-contact:reply'] },
        text: '지안이 다음 달에 이사 간다며 금요일 저녁 공원 입구에서 우산을 주겠단다. 이 사람은 말했다. “다녀오세요. 먼저 답하신 건 서운해요.”',
      },
      {
        when: { all: [BLIND, 'returned-contact:leave'] },
        text: '지안이 다음 달에 이사 간다며 금요일 저녁 공원 입구에서 우산을 주겠단다. 이 사람은 말했다. “다녀오세요. 저는 그 카페에 있을게요.”',
      },
    ],
    choices: {
      go: { label: '금요일에 나간다', fact: '금요일 저녁에 공원 입구에서 지안을 만나 우산을 받기로 했다.' },
      desk: { label: '경비실에 부탁한다', fact: '지안에게 우산을 경비실에 맡겨 달라고 답했다.' },
    },
  },
  // R3b
  'returned-seen': {
    ...at(35, '11-10', 19 * 60 + 40, 0, late), art: 'returned-table-alert',
    when: { all: [PARTNER, { any: ['returned-tell:hide', 'returned-tell:missed', 'returned-contact:missed'] }] },
    title: '식탁 위의 알림',
    text: '해원과 저녁을 먹는데 식탁 위 휴대폰이 켜진다. ‘지안: 금요일 저녁 공원 입구에서 우산 줄게’ 해원이 묻는다. “지안이 누구야?”',
    variants: [{
      when: BLIND, title: '탁자 위의 알림', art: 'returned-table-alert', place: CAFE_PLACE,
      text: '그 카페에서 차를 마시는데 탁자 위 휴대폰이 켜진다. ‘지안: 금요일 저녁 공원 입구에서 우산 줄게’ “지안이 누구예요?”',
      choices: {
        truth: { fact: '지안이 여섯 해를 만난 사람이라고 말했다. 이 사람은 다녀오라고 했다.' },
        lie: { fact: '이 사람에게 지안은 모임 사람이라고 했다. 금요일에는 혼자 다녀오기로 했다.' },
      },
    }],
    choices: {
      truth: { label: '사실대로 말한다', fact: '지안이 여섯 해를 만난 사람이라고 말했다. 해원은 다녀오라고 했다.' },
      lie: { label: '모임 사람이라고 한다', fact: '해원에게 지안은 모임 사람이라고 했다. 금요일에는 혼자 다녀오기로 했다.' },
    },
  },
  // R4a
  'returned-rain-ex': {
    ...at(35, '11-12', 19 * 60 + 30, 0, late), art: 'returned-rain-park', place: PARK_PLACE,
    when: { any: ['returned-second:go', 'returned-seen:truth'] },
    title: '비 오는 공원 입구',
    text: '비가 온다. 지안이 내 우산을 쓰고 몇 걸음 앞서 걷는다. “이거 돌려주면 진짜 끝이네. 끝낸 건 넌데 이상하다.”',
    missed: '금요일에 공원 입구로 나가지 못했다.',
    variants: [
      { when: HAEWON, text: '비가 온다. 지안이 내 우산을 쓰고 몇 걸음 앞서 걷는다. “이거 돌려주면 진짜 끝이네.” 주머니에서 전화가 울린다. 해원이다.' },
      { when: BLIND, text: '비가 온다. 지안이 내 우산을 쓰고 몇 걸음 앞서 걷는다. “이거 돌려주면 진짜 끝이네.” 주머니에서 전화가 울린다. 이 사람이다.' },
      { when: PARTNER, choices: { hold: { fact: '지안을 붙잡았다. 지안은 먼저 말하고 오라며 우산을 도로 쓰고 갔다.' } } },
    ],
    choices: {
      hold: { label: '지안을 붙잡는다', fact: '지안에게 가지 말라고 했다. 우산은 지안에게 두고, 비가 오면 받으러 가기로 했다.', ...hour },
      let: { label: '지안을 보낸다', fact: '우산을 받았다. 지안은 모자를 쓰고 빗속을 뛰어갔다.', ...hour },
    },
  },
  // R4b
  'returned-rain-partner': {
    ...at(35, '11-12', 19 * 60 + 30, 0, late), art: 'returned-bus-stop', place: PARK_PLACE,
    when: { any: ['returned-seen:lie', 'returned-seen:missed'] },
    title: '길 건너 정류장',
    text: '빗속에서 지안에게 우산을 받고 돌아서니 길 건너 정류장에 해원이 서 있다. “금요일, 공원 입구. 네 휴대폰에 떠 있었잖아.”',
    missed: '정류장으로 건너가지 못했다.',
    variants: [{
      when: BLIND,
      text: '빗속에서 지안에게 우산을 받고 돌아서니 길 건너 정류장에 이 사람이 서 있다. “금요일, 공원 입구. 화면에 떠 있었어요.”',
      choices: {
        hold: { label: '이 사람을 붙잡는다', fact: '정류장으로 건너가 사과했다. 이 사람은 버스를 타지 않았다.' },
        let: { label: '이 사람을 보낸다', fact: '이 사람이 탄 버스가 떠났다. 손에는 돌려받은 우산만 남았다.' },
      },
    }],
    choices: {
      hold: { label: '해원을 붙잡는다', fact: '정류장으로 건너가 사과했다. 해원은 버스를 타지 않았다.', ...hour },
      let: { label: '해원을 보낸다', fact: '해원이 탄 버스가 떠났다. 손에는 돌려받은 우산만 남았다.', ...hour },
    },
  },
  // R4c
  'returned-left': {
    ...at(35, '11-15', evening, 4), art: 'returned-umbrella-left', place: GUARD_PLACE,
    when: { any: ['returned-second:desk', 'returned-second:missed', 'returned-rain-ex:missed'] },
    title: '경비실의 우산',
    text: '경비실에 우산이 맡겨져 있다. 손잡이에 쪽지가 묶여 있다. “그동안 고마웠어. 이제 돌려줄게. 지안.”',
    // 다음 날은 집 밖에서 열 수 있어 경비실 앞이 아니라 지안의 메시지로 쓰고, 장소는 시간표대로 둔다.
    nextDay: { art: 'messages', place: undefined, text: '지안의 메시지다. “우산은 경비실에 맡겼어. 손잡이에 쪽지도 묶어 뒀어. 그동안 고마웠어.”' },
    variants: [{
      when: 'returned-rain-ex:missed',
      text: '경비실에 우산이 맡겨져 있다. 손잡이에 쪽지가 묶여 있다. “한 시간 기다리다 가. 비 맞지 말고. 지안.”',
      nextDay: { text: '지안의 메시지다. “한 시간 기다리다 갔어. 우산은 경비실에 맡겼고 쪽지도 묶어 뒀어. 비 맞지 말고.”' },
    }],
    choices: { take: { label: '우산을 찾아온다', fact: '경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.' } },
  },
  // R4d
  'returned-confess': {
    ...at(35, '11-15', 19 * 60 + 30, 0, late), art: 'dinner-story', place: DINNER_PLACE,
    when: { all: [PARTNER, 'returned-rain-ex:hold'] },
    title: '해원과 마주 앉은 저녁',
    text: '전화로 할 말이 아니라서 저녁에 해원을 만났다. 해원이 내 빈손을 본다. “금요일에 전화 안 받더라. 우산은?”',
    missed: '월요일 저녁 약속에 나가지 못했다.',
    variants: [{
      when: BLIND, title: '그 카페의 월요일', art: 'messages', place: CAFE_PLACE,
      text: '전화로 할 말이 아니라서 저녁에 그 카페로 갔다. 이 사람이 내 빈손을 본다. “금요일에 전화를 안 받으셨어요. 우산은요?”',
      choices: {
        break: { fact: '이 사람에게 지안을 붙잡았다고, 헤어지자고 말했다. 지안에게는 말하고 왔다고 보냈다.' },
        stay: { fact: '이 사람에게 지안을 붙잡았었다고 말했다. 지안에게는 못 간다고 답했다.' },
      },
    }],
    choices: {
      break: { label: '헤어지자고 말한다', fact: '해원에게 지안을 붙잡았다고, 헤어지자고 말했다. 지안에게는 말하고 왔다고 보냈다.', ...hour },
      stay: { label: '지안에게 안 간다', fact: '해원에게 지안을 붙잡았었다고 말했다. 지안에게는 못 간다고 답했다.', ...hour },
    },
  },
  // R4e
  'returned-answer': {
    ...at(35, '11-15', 19 * 60 + 30, 0, late), art: 'returned-empty-seat-diner', place: DINNER_PLACE, chained: true,
    when: { any: [RETURNED_BREAK, 'returned-confess:stay'] },
    title: '내려놓은 젓가락',
    text: '해원이 젓가락을 놓는다. “헤어지자고?” 한참 말이 없다. “다른 도시 일자리, 아직 대답 안 했어. 간다고 할게.” 먼저 일어선다.',
    variants: [
      {
        when: BLIND, title: '식은 찻잔', art: 'returned-empty-seat', place: CAFE_PLACE,
        text: '이 사람은 찻잔을 든 채 멈춘다. “지금 헤어지자고 하신 거예요?” 잔을 놓는다. “저는 잠깐 들른 사람이었네요.” 찻값을 내고 나간다.',
        choices: { seen: { fact: '이 사람은 자기 찻값을 내고 먼저 카페를 나갔다.' } },
      },
      {
        when: { all: [HAEWON, 'returned-confess:stay'] },
        text: '해원이 젓가락을 놓는다. “붙잡았다고? 그러고 나한테 온 거야?” 한참 말이 없다. “오늘은 먼저 갈게. 연락은 내가 할게.” 일어선다.',
        choices: { seen: { fact: '해원은 연락은 자기가 하겠다며 먼저 일어났다.' } },
      },
      {
        when: { all: [BLIND, 'returned-confess:stay'] }, art: 'returned-empty-seat', place: CAFE_PLACE,
        text: '이 사람은 찻잔을 든 채 멈춘다. “붙잡으셨다고요. 그러고 여기 오셨고요.” 잔을 놓는다. “시간을 주세요. 제가 연락할게요.” 일어선다.',
        choices: { seen: { fact: '이 사람은 생각할 시간을 달라며 먼저 카페를 나갔다.' } },
      },
    ],
    choices: { seen: { label: '혼자 남는다', fact: '해원은 다른 도시 일자리에 가겠다며 먼저 일어났다.' } },
  },
  // R5. 대본에 제목이 없어 「월요일 아침」으로 둔다.
  'returned-after': {
    ...at(35, '11-15', TIME.wakeMinute, 0, late), art: 'messages',
    when: { any: ['returned-rain-ex:let', { all: [NONE, 'returned-rain-ex:hold'] }, 'returned-rain-partner:*'] },
    title: '월요일 아침',
    text: '돌려받은 우산을 현관에 걸었다. 살 하나가 휘어 있다. 내가 두고 온 뒤로 지안이 쓴 흔적이다.',
    variants: [
      {
        when: { all: [HAEWON, 'returned-tell:tell', 'returned-rain-ex:let'] },
        text: '금요일 밤에 해원에게 전화를 걸었다. “받았어?” “받았어.” “그럼 됐어. 다음 주에 밥 먹자. 네가 사.”',
        choices: { seen: { fact: '우산을 받아 온 저녁, 해원에게 전화를 걸었다.' } },
      },
      {
        when: { all: [BLIND, 'returned-tell:tell', 'returned-rain-ex:let'] },
        text: '금요일 밤에 그 카페로 갔다. 이 사람이 젖은 우산을 봤다. “그게 그 우산이군요. 차 식었어요. 다시 시켜요.”',
        choices: { seen: { fact: '우산을 받아 온 저녁, 이 사람과 그 카페에서 차를 마셨다.' } },
      },
      {
        when: { all: [HAEWON, 'returned-seen:truth', 'returned-rain-ex:let'] },
        text: '금요일 밤에 해원에게 전화를 걸었다. “받았어?” “받았어.” “다음엔 내가 묻기 전에 말해. 두 번은 안 물어.”',
        choices: { seen: { fact: '우산을 받아 온 저녁, 해원에게 전화를 걸었다.' } },
      },
      {
        when: { all: [BLIND, 'returned-seen:truth', 'returned-rain-ex:let'] },
        text: '금요일 밤에 그 카페로 갔다. 이 사람은 한참 차만 마셨다. “다음에는 제가 묻기 전에 말해 주세요.”',
        choices: { seen: { fact: '우산을 받아 온 저녁, 이 사람과 그 카페에서 차를 마셨다.' } },
      },
      {
        when: { all: [HAEWON, 'returned-rain-partner:hold'] },
        text: '해원은 주말 내내 답이 없다가 아침에 한 줄을 보냈다. “다음엔 내가 묻기 전에 말해. 이번 한 번이야.”',
        choices: { seen: { fact: '해원에게서 이번 한 번이라는 답을 받았다.' } },
      },
      {
        when: { all: [BLIND, 'returned-rain-partner:hold'] },
        text: '이 사람은 주말 내내 답이 없다가 아침에 한 줄을 보냈다. “다음에는 묻기 전에 말해 주세요. 이번 한 번이에요.”',
        choices: { seen: { fact: '이 사람에게서 이번 한 번이라는 답을 받았다.' } },
      },
      {
        when: { all: [HAEWON, RETURNED_LET_PARTNER] },
        text: '아침에 해원의 메시지가 와 있다. “다른 도시 일자리, 가기로 했어. 붙잡을 줄 알고 버스를 한 대 보냈었어. 잘 지내.”',
        choices: { seen: { fact: '해원은 다른 도시의 일자리로 떠났다.' } },
      },
      {
        when: { all: [BLIND, RETURNED_LET_PARTNER] },
        text: '아침에 이 사람의 메시지가 와 있다. “버스를 한 대 그냥 보냈어요. 안 오시길래 다음 걸 탔어요. 잘 지내요.”',
        choices: { seen: { fact: '이 사람과는 그 뒤로 만나지 않았다.' } },
      },
      {
        when: { all: [HAEWON, 'returned-rain-partner:missed'] },
        text: '아침에 해원의 메시지가 와 있다. “금요일에 길 건너 정류장에 있었어. 우산 받는 거 봤어. 다음엔 숨기지 마.”',
        choices: { seen: { fact: '해원은 금요일에 길 건너 정류장에 있었다고 했다.' } },
      },
      {
        when: { all: [BLIND, 'returned-rain-partner:missed'] },
        text: '아침에 이 사람의 메시지가 와 있다. “금요일에 길 건너 정류장에 있었어요. 우산 받으시는 거 봤어요. 다음에는 숨기지 마세요.”',
        choices: { seen: { fact: '이 사람은 금요일에 길 건너 정류장에 있었다고 했다.' } },
      },
      {
        when: { all: [NONE, 'returned-rain-ex:hold'] },
        text: '월요일 아침에 또 비가 온다. 지안의 메시지가 와 있다. “우산 없지? 정류장으로 갖고 나갈게. 일곱 시 사십 분.”',
        choices: { seen: { fact: '월요일 아침 정류장에서 지안에게 우산을 받았다. 지안은 천천히 하자고 했다.' } },
      },
    ],
    choices: { seen: { label: '하루를 시작한다', fact: '돌려받은 우산을 현관에 걸었다.' } },
  },
  // R5c
  'returned-again': {
    ...at(35, '11-26', evening, 0, late), art: 'returned-park-again', place: ALLEY_PLACE,
    when: { any: [RETURNED_BREAK, { all: [NONE, 'returned-rain-ex:hold'] }] },
    title: '열하루 만의 답',
    text: '지안에게 말하고 왔다고 보낸 지 열하루째다. 오늘 답이 왔다. “일곱 시 반, 공원 입구. 우산은 내가 들고 갈게.”',
    missed: '지안이 기다린 금요일에 공원 입구로 나가지 못했다.',
    variants: [
      {
        when: NONE, title: '두 주 뒤의 금요일',
        text: '정류장에서 우산을 받은 지 열하루째다. 지안의 메시지가 왔다. “천천히가 너무 길었지. 일곱 시 반, 공원 입구. 그 우산 갖고 나와.”',
        choices: { go: { fact: '공원 입구에서 지안을 다시 만났다. 우산은 지안이 도로 가져갔다.' } },
      },
      {
        when: { all: [NONE, 'returned-after:missed'] },
        text: '지안의 메시지다. “월요일 아침에 우산 들고 정류장에 갔었어. 없더라. 오늘 일곱 시 반, 공원 입구. 우산은 내가 들고 갈게.”',
        choices: { go: { fact: '공원 입구에서 지안을 다시 만났다. 우산은 지안이 계속 쓰기로 했다.' } },
      },
    ],
    choices: { go: { label: '공원 입구로 간다', fact: '공원 입구에서 지안을 다시 만났다. 우산은 지안이 계속 쓰기로 했다.', ...hour } },
  },
  // R5d
  'returned-settle': {
    ...at(35, '11-22', evening, 4), art: 'commute', place: GUARD_PLACE,
    when: { any: ['returned-confess:stay', 'returned-confess:missed'] },
    title: '한 주 뒤의 경비실',
    text: '해원이 한 주 만에 연락했다. “일요일에 밥 먹자. 물어볼 게 많아.” 경비실에는 우산과 쪽지가 있다. “붙잡지 말지 그랬어. 지안.”',
    // 다음 날은 집 밖에서 열 수 있어 경비실의 쪽지를 지안의 메시지로 쓰고, 장소는 시간표대로 둔다.
    nextDay: {
      art: 'messages', place: undefined,
      text: '해원이 한 주 만에 연락했다. “일요일에 밥 먹자. 물어볼 게 많아.” 지안의 메시지도 와 있다. “우산은 경비실에 맡겼어. 붙잡지 말지 그랬어.”',
    },
    variants: [
      {
        when: BLIND,
        text: '이 사람이 한 주 만에 연락했다. “토요일에 그 카페에서 봬요.” 경비실에는 우산과 쪽지가 있다. “붙잡지 말지 그랬어. 지안.”',
        nextDay: { text: '이 사람이 한 주 만에 연락했다. “토요일에 그 카페에서 봬요.” 지안의 메시지도 와 있다. “우산은 경비실에 맡겼어. 붙잡지 말지 그랬어.”' },
        choices: { take: { fact: '이 사람이 한 주 만에 연락했다. 경비실에서 지안이 맡긴 우산을 찾아왔다.' } },
      },
      {
        when: { all: [HAEWON, 'returned-confess:missed'] },
        text: '해원의 메시지다. “전화도 약속도 놓쳤더라. 이번만이야.” 경비실에는 우산과 쪽지가 있다. “말 못 했구나. 비 맞지 말고. 지안.”',
        nextDay: { text: '해원의 메시지다. “전화도 약속도 놓쳤더라. 이번만이야.” 지안의 메시지도 와 있다. “우산은 경비실에 맡겼어. 말 못 했구나. 비 맞지 말고.”' },
        choices: { take: { fact: '해원은 이번만이라고 했다. 경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.' } },
      },
      {
        when: { all: [BLIND, 'returned-confess:missed'] },
        text: '이 사람의 메시지다. “전화도 약속도 놓치셨어요. 이번만이에요.” 경비실에는 우산과 쪽지가 있다. “말 못 했구나. 비 맞지 말고. 지안.”',
        nextDay: { text: '이 사람의 메시지다. “전화도 약속도 놓치셨어요. 이번만이에요.” 지안의 메시지도 와 있다. “우산은 경비실에 맡겼어. 말 못 했구나. 비 맞지 말고.”' },
        choices: { take: { fact: '이 사람은 이번만이라고 했다. 경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.' } },
      },
    ],
    choices: { take: { label: '우산을 찾아온다', fact: '해원이 한 주 만에 연락했다. 경비실에서 지안이 맡긴 우산을 찾아왔다.' } },
  },
  // 6절 R6. 지안 판의 다음 나이
  'returned-wedding-invite': {
    ...at(45, '03-03', 18 * 60, 4), art: 'messages',
    when: { all: [`${RETURNED_JIAN}*`, JIAN_ENDED] },
    title: '모임에서 온 청첩장',
    text: '달리기 모임 단체 문자로 청첩장이 왔다. 모임 회원 둘이 토요일에 결혼한다. 문자를 돌린 사람은 연락 담당 지안이다.',
    variants: [{
      when: RETURNED_AGAIN, art: 'wedding',
      text: '지안의 메시지다. “달리기 모임 두 사람이 이번 토요일에 결혼한대. 청첩장 두 장 받아 놨어. 같이 가자.”',
    }],
    choices: {
      go: { label: '가겠다고 답한다', fact: '달리기 모임 사람의 결혼식에 가기로 했다.' },
      skip: { label: '못 간다고 답한다', fact: '달리기 모임 사람의 결혼식에는 가지 않기로 했다.' },
    },
  },
  // 6절 R7
  'returned-wedding': {
    ...wedding(45, '03-03', 'returned-wedding', '달리기 모임 사람의 결혼식에 가지 않았다.', '달리기 모임 사람의 결혼식 날을 그냥 지나쳤다.'),
    when: `${RETURNED_JIAN}*`,
    // 뒤에 쓴 것이 앞을 덮는다. 기본 문장은 「가, 나, 사, 그리고 월요일 카드를 놓친 파」다.
    variants: [
      { when: RETURNED_AGAIN, choices: { yes: { fact: '사회자가 둘이 모임에서 만났다고 했다. 지안이 옆구리를 찌르며 우리가 먼저였다고 속삭였다.' } } },
      {
        when: { any: ['returned-rain-partner:hold', { all: ['returned-rain-partner:missed', 'returned-after:seen'] }] },
        choices: { yes: { fact: '식장에서 지안이 그날 정류장에 서 있던 사람의 안부를 물었다. 잘 있다고 하자 다행이라고 했다.' } },
      },
      { when: RETURNED_LET_PARTNER, choices: { yes: { fact: '식장에서 지안이 그날 정류장에 서 있던 사람의 안부를 물었다. 그날 버스를 타고 갔다고 답했다.' } } },
      { when: 'returned-again:missed', choices: { yes: { fact: '식장에서 지안이 그 금요일에는 왜 안 왔느냐고 물었다. 대답이 늦자 이제 됐다며 웃었다.' } } },
      {
        when: { any: ['returned-left:take', 'returned-settle:take'] },
        choices: { yes: { fact: '식장에서 지안이 쪽지는 읽었느냐고 물었다. 읽었다고 하자 그럼 됐다며 신부 쪽으로 걸어갔다.' } },
      },
      {
        when: { any: ['returned-left:missed', 'returned-settle:missed'] },
        choices: { yes: { fact: '식장에서 지안이 우산은 찾아갔느냐고 물었다. 대답이 늦자 웃으며 신부 쪽으로 걸어갔다.' } },
      },
      { when: 'returned-confess:stay', choices: { yes: { fact: '식장에서 지안이 그때 못 온다고 한 건 잘한 일이었느냐고 물었다. 대답이 늦자 됐다며 웃었다.' } } },
    ],
  },

  // 7절 S0. 소개팅 상대 판. 카드 키 끝이 `-45`이고 기록 ID는 지안 판과 같다.
  'returned-cafe': {
    ...at(45, '11-03', evening, 0, late), art: 'returned-cafe-window', place: CAFE_PLACE,
    when: { all: ['blind-date-relationship-dating', 'blind-date-april-end', '@blind-date:april-dating'], none: ['returned-*'] },
    title: '그 카페의 창가',
    text: '처음 만났던 카페 앞을 지난다. 창가에 낯익은 사람이 메뉴판을 들고 앉아 있다. 들어가지는 않았다.',
    choices: { seen: { label: '지나간다', fact: '처음 만났던 카페 창가에서 그 사람을 봤다.' } },
  },
  // S1
  'returned-contact-45': {
    ...at(45, '11-10', 22 * 60 + 10, 1, late), art: 'returned-night-message', factStep: 'returned-contact',
    when: CAFE,
    title: '그 사람의 메시지',
    text: '밤 열 시에 온 그 사람의 메시지다. “지난주에 카페 창밖에 서 계신 거 봤어요. 저 이 동네로 이사 왔어요. 그 집 열쇠가 아직 저한테 있네요.”',
    nextDay: { art: 'messages' },
    variants: [{
      when: 'returned-cafe:missed',
      text: '밤 열 시에 온 그 사람의 메시지다. “저 그 카페 동네로 이사 왔어요. 짐을 풀다 보니 그 집 열쇠가 아직 저한테 있네요. 잘 지내세요?”',
    }],
    choices: {
      reply: { label: '답장한다', fact: '그 사람에게 잘 지낸다고, 열쇠는 잊고 있었다고 답했다.' },
      leave: { label: '읽고 둔다', fact: '그 사람의 메시지를 읽고 답하지 않았다.' },
    },
  },
  // S3
  'returned-second-45': {
    ...at(45, '11-12', 19 * 60 + 40, 1, late), art: 'messages', factStep: 'returned-second',
    when: { all: [CAFE, 'returned-contact:*'] },
    title: '그 사람의 두 번째 메시지',
    text: '그 사람이다. “금요일 저녁 일곱 시 반에 그 카페에 있을게요. 열쇠 드릴게요. 불편하시면 우편함에 넣어 둘게요.”',
    variants: [{
      when: { any: ['returned-contact:leave', 'returned-contact:missed'] },
      text: '그 사람이다. “답 안 하셔도 돼요. 금요일 저녁에 그 카페에 있을게요. 안 오시면 열쇠는 우편함에 넣을게요.”',
    }],
    choices: {
      go: { label: '금요일에 나간다', fact: '금요일 저녁에 그 카페에서 그 사람을 만나 열쇠를 받기로 했다.' },
      desk: { label: '우편함에 부탁한다', fact: '그 사람에게 열쇠를 우편함에 넣어 달라고 답했다.' },
    },
  },
  // S4
  'returned-rain-ex-45': {
    ...at(45, '11-14', 19 * 60 + 30, 0, late), art: 'returned-key-rain', place: CAFE_PLACE, factStep: 'returned-rain-ex',
    when: { all: [CAFE, 'returned-second:go'] },
    title: '탁자 위의 열쇠',
    text: '그 사람이 탁자에 열쇠를 올려놓는다. “혼자 계약서에 도장을 찍었어요. 옆자리가 비어서 이상하더라고요.”',
    missed: '금요일에 카페로 나가지 못했다.',
    choices: {
      hold: { label: '그 사람을 붙잡는다', fact: '열쇠는 받지 않았다. 다음에 또 이 카페에서 보기로 했다.', ...hour },
      let: { label: '그 사람을 보낸다', fact: '열쇠를 받았다. 그 사람은 우산을 펴고 먼저 나갔다.', ...hour },
    },
  },
  // S4c
  'returned-left-45': {
    ...at(45, '11-17', evening, 4), art: 'messages', place: MAILBOX_PLACE, factStep: 'returned-left',
    when: { all: [CAFE, { any: ['returned-second:desk', 'returned-second:missed', 'returned-rain-ex:missed'] }] },
    title: '우편함의 봉투',
    text: '우편함에 봉투가 있다. 열쇠와 쪽지가 들었다. “십 년 동안 고마웠어요. 메뉴판은 이제 한 번만 읽으세요.”',
    // 다음 날은 집 밖에서 열 수 있어 우편함 앞이 아니라 그 사람의 메시지로 쓰고, 장소는 시간표대로 둔다.
    nextDay: { place: undefined, text: '그 사람의 메시지다. “열쇠는 우편함에 넣어 뒀어요. 십 년 동안 고마웠어요. 메뉴판은 이제 한 번만 읽으세요.”' },
    variants: [{
      when: 'returned-rain-ex:missed',
      text: '우편함에 봉투가 있다. 열쇠와 쪽지가 들었다. “한 시간 기다렸어요. 차는 두 잔 시켰고요. 열쇠 넣어 둡니다.”',
      nextDay: { text: '그 사람의 메시지다. “한 시간 기다렸어요. 차는 두 잔 시켰고요. 열쇠는 우편함에 넣어 뒀어요.”' },
    }],
    choices: { take: { label: '열쇠를 꺼낸다', fact: '우편함에서 그 사람이 넣어 둔 열쇠와 쪽지를 꺼냈다.' } },
  },
  // S5. 대본에 제목이 없어 「월요일 아침」으로 둔다.
  'returned-after-45': {
    ...at(45, '11-17', TIME.wakeMinute, 0, late), art: 'messages', factStep: 'returned-after',
    when: { all: [CAFE, { any: ['returned-rain-ex:hold', 'returned-rain-ex:let'] }] },
    title: '월요일 아침',
    text: '그 사람의 메시지가 와 있다. “열쇠는 제가 더 갖고 있을게요. 다음 주 금요일에 그 카페에서 봬요. 메뉴판은 미리 읽고 오세요.”',
    variants: [{
      when: 'returned-rain-ex:let',
      text: '돌려받은 열쇠를 서랍에 넣었다. 열쇠고리에는 내 열쇠 하나만 남았다. 문은 전과 똑같이 열린다.',
      choices: { seen: { fact: '돌려받은 열쇠를 서랍에 넣었다.' } },
    }],
    choices: { seen: { label: '하루를 시작한다', fact: '그 사람과 다음 주 금요일에 그 카페에서 다시 보기로 했다.' } },
  },
  // S6
  'returned-again-45': {
    ...at(45, '11-28', evening, 0, late), art: 'returned-key-clear', place: ALLEY_PLACE, factStep: 'returned-again',
    when: { all: [CAFE, 'returned-rain-ex:hold'] },
    title: '두 주 뒤의 그 카페',
    text: '그 사람의 메시지다. “오늘 일곱 시 반, 그 카페요. 열쇠는 들고 갈게요. 다음 갱신 때는 미리 얘기해요.”',
    missed: '그 사람이 기다린 금요일에 그 카페로 나가지 못했다.',
    choices: { go: { label: '그 카페로 간다', fact: '그 카페에서 그 사람을 다시 만났다. 이번에도 열쇠는 받지 않았다. 계속 갖고 있으라고 했다.', ...hour } },
  },
  // 7절 55세의 결혼식장
  'returned-wedding-invite-55': {
    ...at(55, '09-02', 18 * 60, 4), art: 'wedding', factStep: 'returned-wedding-invite',
    when: { all: [CAFE, { any: ['returned-after:*', 'returned-left:*', 'returned-again:*'] }] },
    title: '동기에게 온 초대장',
    text: '동기 부부가 결혼기념일에 식을 한 번 더 올린다고 초대장을 보냈다. 스물여섯 해 전에 소개팅을 주선한 그 동기다.',
    variants: [{
      when: RETURNED_AGAIN,
      text: '동기 부부가 결혼기념일에 식을 한 번 더 올린다. 초대장에 우리 둘의 이름이 나란히 적혀 있다. 소개팅을 주선한 그 동기다.',
    }],
    choices: {
      go: { label: '가겠다고 답한다', fact: '소개팅을 주선한 동기 부부의 두 번째 결혼식에 가기로 했다.' },
      skip: { label: '못 간다고 답한다', fact: '소개팅을 주선한 동기 부부의 두 번째 결혼식에는 가지 않기로 했다.' },
    },
  },
  'returned-wedding-55': {
    ...wedding(55, '09-02', 'returned-wedding-late', '동기 부부의 두 번째 결혼식에 가지 않았다.', '동기 부부의 두 번째 결혼식 날을 그냥 지나쳤다.'),
    when: CAFE,
    // 기본 문장은 「보낸 판」이다.
    variants: [
      { when: RETURNED_AGAIN, choices: { yes: { fact: '동기가 우리를 보고 자기 결혼 다음으로 잘한 일이라며 웃었다. 그 사람이 내 소매를 당겼다.' } } },
      { when: 'returned-again:missed', choices: { yes: { fact: '그 사람이 건너편 탁자에서 먼저 고개를 숙였다. 식이 끝나고 그 금요일에는 왜 안 왔느냐고 물었다.' } } },
      { when: 'returned-left:take', choices: { yes: { fact: '그 사람이 건너편 탁자에서 먼저 고개를 숙였다. 식이 끝나고 쪽지는 읽었느냐고 묻고 갔다.' } } },
      { when: 'returned-left:missed', choices: { yes: { fact: '그 사람이 건너편 탁자에서 먼저 고개를 숙였다. 식이 끝나고 열쇠는 찾았느냐고 묻고 갔다.' } } },
    ],
  },
} as const satisfies Record<string, BundleCard>;

/** 13절. 35세 6월 `running-reconnect`의 교제 중인 판 문장. 날짜, 버튼 이름, 기록 ID는 그대로다. */
export const RETURNED_CARD_VARIANTS = {
  'running-reconnect': [{
    when: { any: RUNNING_DATING_FACTS },
    title: '지안의 메시지',
    text: '지안이다. “이번 달에도 한 번을 못 봤네. 서로 바쁘다. 지난번에 두고 간 네 우산은 현관에 걸어 뒀어. 주말에 뛸래?”',
    missed: '주말에 뛰자는 지안의 메시지에 답하지 못했다.',
    choices: {
      reply: { fact: '지안에게 이번 주말에는 같이 뛰자고 답장을 보냈다.' },
      pass: { fact: '지안의 메시지를 읽어 뒀다. 우산은 아직 지안의 집에 있다.' },
      end: { fact: '지안과 이야기를 나누고 교제를 마무리했다. 우산은 지안의 집에 남았다.' },
    },
  }],
} as const;

/** 13절 전환 컷. `running-reconnect:reply`의 교제 중인 판 문장 */
export const RETURNED_CLIP_TEXTS = {
  '지안에게 이번 주말에는 같이 뛰자고 답장을 보냈다.': '뜸하던 지안과 주말에 다시 뛰기로 했다.',
} as const;

/** 이 이야기의 결혼식 주말 장소. 경마를 고르면 「결혼식에 가지 않아요」로 알린다. */
export const RETURNED_WEDDING_PLACES = ['returned-wedding', 'returned-wedding-late'] as const satisfies readonly WeekendPlace[];

/**
 * R4a·R4b(35세 11-12 금), R5 「바」(11-15 월), S4(45세 11-14 금).
 * S4 본문에서는 비 문장을 뺐지만 「보낸다」의 결과가 「우산을 펴고 먼저 나갔다」라서 날짜는 둔다.
 * 첫 카드가 사흘에 걸리면 이야기 전체가 정확히 한 주 밀리므로(`STORY_DEFERRALS`) 한 주 뒤 같은 요일도 비로 둔다.
 * 날씨는 계좌와 상관없이 판마다 정해져서, 밀리지 않은 판에도 그날은 비가 온다.
 */
export const RETURNED_RAIN_DATES = [
  '2032-11-12', '2032-11-15', '2042-11-14',
  '2032-11-19', '2032-11-22', '2042-11-21',
] as const;

/**
 * R5c 「열하루 만의 답」(35세 11-26 금 저녁, 공원 입구에서 다시 만남)과 한 주 밀린 판의 같은 요일.
 * 맑은 밤의 장면이라 이날은 비나 눈이 오지 않게 맑음으로 둔다. 비 날짜와 겹치지 않는다(시험이 본다).
 */
export const RETURNED_CLEAR_DATES = ['2032-11-26', '2032-12-03'] as const;

/** 8절. 지금 사람이 없는 판은 첫 메시지부터 이야기가 끝날 때까지 소개팅 관계 카드의 「교제하기」를 숨긴다. */
export const RETURNED_HIDDEN_CHOICES = [{ story: RETURNED_STORY, when: NONE, choice: 'dating' }] as const;

/**
 * 5절 「기존 판정에 더할 읽는 조건」. 기존 연애 카드의 45·55·67세 카드를 연다(`open`: `excludes`를 보지 않는다)
 * 또는 닫는다(`close`).
 */
export const RETURNED_CARD_RULES = [
  { steps: ['running-midlife', 'running-retirement', 'running-old-offer'], when: { all: [`${RETURNED_JIAN}*`, RETURNED_AGAIN] }, rule: 'open' },
  { steps: ['reunion-midlife', 'reunion-retirement', 'reunion-old-offer'], when: { all: [HAEWON, { any: [RETURNED_BREAK, RETURNED_LET_PARTNER] }] }, rule: 'close' },
] as const;

/**
 * 9절 나이 전환 컷. 위에서부터 처음 맞는 하나를 쓴다. 놓쳐서 보지 못한 장면을 말하지 않도록 컷이 기대는 기록을 모두 조건에 둔다.
 * 35세의 39짜리 컷은 그해의 관계를 11월의 결말로 요약하므로 지안과의 정리·해원과의 교제 시작 컷을 대신한다.
 */
const JIAN = `${RETURNED_JIAN}*`;
const summary35 = [RUNNING_ENDED, 'running-reconnect:reply', REUNION_DATING, REUNION_FOLLOW_UP_DATING, 'reunion-dating'] as const;
const clip35 = (id: string, when: StoryClip['when'], art: string, text: string, priority = 39): StoryClip => ({
  id: `returned-35-${id}`, age: 35, story: RETURNED_STORY, area: 'relationship', priority, when, art, text,
  ...(priority === 39 && { supersedes: summary35 }),
});
const clip45 = (id: string, when: StoryClip['when'], art: string, text: string, priority = 39): StoryClip => ({
  id: `returned-45-${id}`, age: 45, story: RETURNED_STORY, area: 'relationship', priority, when: { all: [CAFE, when] }, art, text,
  ...(priority === 39 && { supersedes: ['april-end'] }),
});
const both = (partner: string, ...rest: StoryClip['when'][]) => ({ all: [JIAN, partner, ...rest] });

export const RETURNED_CLIPS: readonly StoryClip[] = [
  clip35('let-haewon', both(HAEWON, 'returned-rain-ex:let', 'returned-after:seen'), 'rain', '지안에게 우산을 돌려받았다. 그날 저녁 해원에게 전화를 걸었다.'),
  clip35('let-blind', both(BLIND, 'returned-rain-ex:let', 'returned-after:seen'), 'rain', '지안에게 우산을 돌려받았다. 그날 저녁 소개로 만난 사람과 차를 마셨다.'),
  clip35('let', { all: [JIAN, 'returned-rain-ex:let'] }, 'rain', '지안에게 우산을 돌려받았다. 지안은 빗속을 뛰어갔다.'),
  clip35('back-haewon', both(HAEWON, RETURNED_BREAK, RETURNED_AGAIN), 'rain', '해원에게 헤어지자고 말했다. 열하루 뒤 지안을 다시 만났다.'),
  clip35('back-blind', both(BLIND, RETURNED_BREAK, RETURNED_AGAIN), 'rain', '소개로 만난 사람에게 헤어지자고 말했다. 열하루 뒤 지안을 다시 만났다.'),
  clip35('broke-haewon', both(HAEWON, RETURNED_BREAK, 'returned-again:missed'), 'separate', '해원에게 헤어지자고 말했다. 지안이 기다린 금요일에는 나가지 못했다.'),
  clip35('broke-blind', both(BLIND, RETURNED_BREAK, 'returned-again:missed'), 'separate', '소개로 만난 사람에게 헤어지자고 말했다. 지안이 기다린 금요일에는 나가지 못했다.'),
  clip35('stay-haewon', both(HAEWON, 'returned-confess:stay', 'returned-settle:take'), 'message', '지안을 붙잡았다가 해원에게 돌아갔다. 해원의 답은 한 주 뒤에 왔다.'),
  clip35('stay-blind', both(BLIND, 'returned-confess:stay', 'returned-settle:take'), 'message', '지안을 붙잡았다가 소개로 만난 사람에게 돌아갔다. 답은 한 주 뒤에 왔다.'),
  clip35('told-haewon', both(HAEWON, 'returned-confess:stay'), 'message', '해원에게 지안을 붙잡았었다고 말했다. 지안에게는 못 간다고 답했다.'),
  clip35('told-blind', both(BLIND, 'returned-confess:stay'), 'message', '소개로 만난 사람에게 지안을 붙잡았었다고 말했다. 지안에게는 못 간다고 답했다.'),
  clip35('umbrella', { all: [JIAN, { any: ['returned-settle:take', 'returned-left:take'] }] }, 'message', '경비실에서 지안이 맡긴 우산과 쪽지를 찾아왔다.', 20),
  clip35('hold-haewon', both(HAEWON, 'returned-rain-partner:hold'), 'rain', '정류장에서 해원을 붙잡았다. 버스는 그냥 지나갔다.'),
  clip35('hold-blind', both(BLIND, 'returned-rain-partner:hold'), 'rain', '정류장에서 소개로 만난 사람을 붙잡았다. 버스는 그냥 지나갔다.'),
  clip35('bus-haewon', both(HAEWON, RETURNED_LET_PARTNER), 'separate', '해원이 탄 버스가 떠났다. 손에는 우산만 남았다.'),
  clip35('bus-blind', both(BLIND, RETURNED_LET_PARTNER), 'separate', '소개로 만난 사람이 탄 버스가 떠났다. 손에는 우산만 남았다.'),
  clip35('across-haewon', both(HAEWON, 'returned-rain-partner:missed', 'returned-after:seen'), 'rain', '지안에게 우산을 돌려받았다. 길 건너 정류장에 해원이 서 있었다.'),
  clip35('across-blind', both(BLIND, 'returned-rain-partner:missed', 'returned-after:seen'), 'rain', '지안에게 우산을 돌려받았다. 길 건너에 소개로 만난 사람이 서 있었다.'),
  clip35('again', both(NONE, 'returned-rain-ex:hold', RETURNED_AGAIN), 'rain', '우산은 지안에게 두고 왔다. 두 주 뒤 금요일에 지안을 다시 만났다.'),
  clip35('missed', both(NONE, 'returned-rain-ex:hold', 'returned-again:missed'), 'separate', '지안을 붙잡았다. 두 주 뒤 지안이 기다린 금요일에는 나가지 못했다.'),
  clip45('again', RETURNED_AGAIN, 'cafe', '4월에 헤어진 사람을 처음 만난 카페에서 다시 만났다. 열쇠는 그대로 맡겼다.'),
  clip45('missed', { all: ['returned-rain-ex:hold', 'returned-again:missed'] }, 'emptyCafe', '4월에 헤어진 사람이 기다린 금요일에 카페로 나가지 못했다.'),
  clip45('let', 'returned-rain-ex:let', 'emptyCafe', '4월에 헤어진 사람에게 열쇠를 돌려받았다. 그 사람은 먼저 나갔다.'),
  clip45('mailbox', 'returned-left:take', 'message', '4월에 헤어진 사람이 우편함에 넣어 둔 열쇠를 꺼냈다.', 20),
];

/** 9절 엔딩 문장(0편 9절의 여섯째 자리, 55세 인계 뒤). 찾아오지 않은 판, 장면을 보지 못한 판은 이 이야기의 문장이 없다. */
const ending = (when: StoryEnding['when'], text: string): StoryEnding => ({ story: RETURNED_STORY, slot: 'afterCareer', when, text });
export const RETURNED_ENDINGS: readonly StoryEnding[] = [
  ending({ all: [CAFE, RETURNED_AGAIN] }, '내 집 열쇠 하나는 지금도 소개로 만난 사람이 갖고 있다. 돌려 달라고 한 적은 없다.'),
  ending({ all: [CAFE, 'returned-rain-ex:hold', 'returned-again:missed'] }, '내 집 열쇠 하나는 아직 소개로 만난 사람에게 있다. 그 금요일에 받으러 가지 못했다.'),
  ending({ all: [CAFE, 'returned-rain-ex:let'] }, '서랍 속 열쇠는 한 번도 다시 쓰지 않았다. 그래도 버리지는 않았다.'),
  ending({ all: [CAFE, 'returned-left:take'] }, '우편함을 열 때면 열쇠가 든 봉투가 가끔 떠오른다. 요즘은 고지서만 온다.'),
  ending({ all: [JIAN, RETURNED_AGAIN] }, '비가 오면 지안이 우산을 들고 나온다. 원래는 내 우산이었다.'),
  ending({ all: [JIAN, { any: ['returned-rain-ex:let', { all: ['returned-rain-partner:missed', 'returned-after:seen'] }] }] },
    '비가 오면 그 우산을 쓴다. 살 하나가 휘었지만 아직 잘 펴진다.'),
  ending({ all: [JIAN, 'returned-rain-partner:hold'], none: ['blind-date-april-end'] }, '정류장을 지나면 그날 건넌 횡단보도가 떠오른다. 신호가 참 길었다.'),
  ending({ all: [JIAN, RETURNED_LET_PARTNER] }, '정류장에서 건너가지 않은 날이 가끔 떠오른다. 버스는 지금도 제시간에 온다.'),
  ending({ all: [JIAN, 'returned-confess:stay', 'returned-settle:take'] }, '비가 오면 경비실에서 찾아온 우산을 쓴다. 쪽지는 한 줄이었다.'),
  ending({ all: [JIAN, RETURNED_BREAK, 'returned-again:missed'] }, '공원 입구를 지나면 나가지 못한 금요일이 떠오른다. 우산은 끝내 못 받았다.'),
  ending({ all: [JIAN, NONE, 'returned-rain-ex:hold', 'returned-again:missed'] }, '공원 입구를 지나면 나가지 못한 금요일이 떠오른다. 두 번째 금요일이었다.'),
  ending({ all: [JIAN, { any: ['returned-settle:take', 'returned-left:take'] }], none: ['returned-confess:stay'] },
    '서랍에 지안의 쪽지가 있다. 우산은 어디 두었는지 모르겠다.'),
];
