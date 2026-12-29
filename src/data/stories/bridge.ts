/**
 * 「큰일 뒤의 빈자리를 잇는 장면」(다1~다9). 대본은 `docs/game-2.0/revamp/stories/8-bridge-scenes.md`이고 문구는 이 파일에만 둔다.
 *
 * - 모든 카드의 시작은 `{ bridge: <종류> }`다. 반대매매·파산·퇴사·재기·희망퇴직 공고처럼 계좌의 사건에서 날을 세므로
 *   여는 날과 닫는 판정은 `src/engine/bridgeStory.ts`가 정한다. 카드에는 `when`을 두지 않는다.
 * - 사람에 따라 바뀌는 글은 `@bridge:as:<사람>` 변형이다. 사람은 카드마다 엔진이 정해(`bridgePartner`) 그 카드의 조건에만 더한다.
 *   jian(지안), haewon(해원), blind(소개팅 상대), none(만나는 사람이 없다).
 * - 나이마다 다시 열리는 카드는 나이별 키를 쓴다. 기록 ID도 나이별이다(`bridge-tell-35:tell`).
 * - 열리지 못하고 닫힌 카드는 `<카드 키>:closed`를 숨은 기록으로 남긴다. 기록이 덜려 나간(70거래일) 뒤에도 다시 열리지 않게 한다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard, StoryVariant } from '../lifeStoryBundle.ts';

export const BRIDGE_STORY = 'bridge';
export const BRIDGE_PEOPLE = ['jian', 'haewon', 'blind', 'none'] as const;
export type BridgePerson = (typeof BRIDGE_PEOPLE)[number];
/** 카드마다 엔진이 정한 사람. 그 카드의 변형 조건에만 쓴다 */
export const bridgeAs = (person: BridgePerson) => `@bridge:as:${person}` as const;
/** 어느 나이든 파산한 적이 있다(재기 기록은 다음 나이로 넘어간다) */
export const BRIDGE_BANKRUPT = '@bridge:bankrupt';
/** 다4의 계산에서 남은 돈이 0원 이하다 */
export const BRIDGE_BROKE = '@bridge:broke';
/** 다4를 앞 나이에 이미 본 판 */
export const BRIDGE_TWO_MONTHS_AGAIN = '@bridge:two-months-again';
/** 다2를 그 사람에게 연 나이. 같은 사람에게는 생애 한 번만 연다 */
export const bridgeTellWith = (person: BridgePerson, age: number) => `bridge-tell-with-${person}:${age}`;
/** 다8을 연 사람. 다8 뒤와 05-01 해원 카드가 읽는다 */
export const bridgeNoticeWith = (person: BridgePerson) => `bridge-notice-with:${person}`;
export const BRIDGE_NOTICE_HEARD = ['bridge-notice-dinner:read', 'bridge-notice-dinner:meal'] as const;
export const BRIDGE_CLOSED = 'closed';

/** 다1을 여는 나이. 신용이 이 세 나이에만 있다(`CREDIT_AGES`) */
export const BRIDGE_MARGIN_AGES = [35, 45, 55] as const;
/** 다2·다3·다4를 여는 나이 */
export const BRIDGE_AGES = [29, 35, 45, 55] as const;
/** 다5를 여는 나이 */
export const BRIDGE_PAID_OFF_AGES = [29, 35, 45, 55, 67] as const;

const story = { story: BRIDGE_STORY } as const;
const minute = (hour: number, min: number) => hour * 60 + min;
const late = minute(23, 0);
const night = minute(23, 30);
const as = bridgeAs;

const JIAN = as('jian');
const HAEWON = as('haewon');
const BLIND = as('blind');

/** 다1. 반대매매가 난 날 밤 */
function marginNight(age: number) {
  return {
    ...story, age, start: { bridge: 'margin-night' }, minute: minute(21, 30), days: 0, untilMinute: night,
    art: 'returned-night-message',
    title: '밤에 온 메시지',
    text: '밤에 엄마의 메시지가 왔다. “ㅇ” 조금 있다가 한 줄이 더 온다. “잘못 눌렀다. 온 김에 묻는다. 밥은 먹었니?”',
    missed: '밤에 온 메시지에 답하지 못했다.',
    choices: {
      plain: { label: '먹었다고 답한다', fact: '먹었다고 답했다. 엄마가 답했다. “그럼 됐다. 자라.”' },
      more: {
        label: '전화를 건다', fact: '전화를 걸었다. 엄마는 잘못 누른 얘기를 오 분 했다. 오늘 일은 말하지 않았다.',
        kind: 'activity', minutes: 10,
      },
    },
    variants: [
      {
        when: JIAN,
        text: '밤에 지안의 메시지가 왔다. 현관에 벗어 둔 운동화 사진이다. “끈을 새로 맸어. 너는 오늘 뭐 했어?”',
        choices: {
          plain: { label: '별일 없었다고 한다', fact: '별일 없었다고 답했다. 지안이 답했다. “별일 없는 날이 제일 좋은 날이야. 자.”' },
          more: {
            label: '끈 색을 묻는다', fact: '끈이 무슨 색이냐고 물었다. 지안이 답했다. “형광 주황. 어두워도 보이라고.”',
            kind: 'choice', minutes: 0,
          },
        },
      },
      {
        when: HAEWON,
        text: '밤에 해원의 메시지가 왔다. 삼각김밥 사진이다. “야근하다 이거 먹는다. 너는 오늘 어땠어?”',
        choices: {
          plain: { label: '별일 없었다고 한다', fact: '별일 없었다고 답했다. 해원이 답했다. “부럽다. 나는 별일이 세 개 있었어.”' },
          more: { fact: '전화를 걸었다. 해원은 삼각김밥 얘기를 했고 나는 들었다. 오늘 일은 말하지 않았다.' },
        },
      },
      {
        when: BLIND,
        text: '밤에 이 사람의 메시지가 왔다. “오늘 그 카페 메뉴판이 바뀌었어요. 세 번 읽어도 모르겠던데요. 오늘은 어떠셨어요?”',
        choices: {
          plain: { label: '별일 없었다고 한다', fact: '별일 없었다고 답했다. 이 사람이 답했다. “다행이에요. 메뉴판은 제가 찍어 둘게요.”' },
          more: { fact: '전화를 걸었다. 이 사람은 새 메뉴를 하나씩 읽어 줬다. 오늘 일은 말하지 않았다.' },
        },
      },
    ],
  } as const satisfies BundleCard;
}

/** 다2. 파산 며칠 뒤, 만나는 사람에게. 기본 글은 지안이다 */
function tell(age: number) {
  return {
    ...story, age, start: { bridge: 'tell' }, minute: minute(19, 30), days: 3, untilMinute: late,
    art: 'messages',
    title: '요즘 말이 없다는 메시지',
    text: '지안이다. “요즘 통 말이 없네. 무슨 일 있어? 없으면 없다고 해. 있으면 있다고만 해도 돼.”',
    missed: '요즘 말이 없다는 메시지에 답하지 못했다.',
    choices: {
      tell: { label: '파산했다고 말한다', fact: '파산했다고 답했다. 한참 뒤에 답이 왔다. “왜 이제 말해. 밥은 먹었어?”' },
      hide: { label: '바빴다고 한다', fact: '바빴다고 답했다. 지안이 답했다. “그래. 바쁜 게 낫지.”' },
    },
    variants: [
      {
        when: HAEWON,
        text: '해원이다. “요즘 전화하면 네가 먼저 끊더라. 무슨 일 있지. 말 안 해도 되는데, 있긴 있지?”',
        choices: {
          tell: { fact: '파산했다고 답했다. 해원이 바로 전화했다. “얼마인지는 안 물을게. 밥은 먹었어?”' },
          hide: { label: '별일 없다고 한다', fact: '별일 없다고 답했다. 해원이 답했다. “알았어. 있으면 말해. 없어도 말하고.”' },
        },
      },
      {
        when: BLIND,
        text: '이 사람의 메시지다. “요즘 답이 늦으셔서요. 제가 뭘 잘못했나 세 번 생각했어요. 무슨 일 있으세요?”',
        choices: {
          tell: { fact: '파산했다고 답했다. 답은 한참 뒤에 왔다. “말씀해 주셔서 고마워요. 식사는 하셨어요?”' },
          hide: { fact: '바빴다고 답했다. 이 사람이 답했다. “그럼 다행이에요. 제 잘못은 아니네요.”' },
        },
      },
    ],
  } as const satisfies BundleCard;
}

/** 다2 뒤. 그 말을 기억하는 한 장. 기본 글은 지안에게 말한 판이다 */
function tellAfter(age: number) {
  const hid = `bridge-tell-${age}:hide`;
  return {
    ...story, age, start: { bridge: 'tell-after' }, minute: minute(19, 30), days: 0, untilMinute: late,
    art: 'messages',
    title: '묻지 않겠다는 메시지',
    text: '지안이다. “저녁 먹다가 네 생각 났어. 돈 얘기는 네가 꺼낼 때까지 안 물어. 밥 먹었는지는 매일 물을 거야.”',
    choices: { seen: { label: '먹었다고 답한다', fact: '파산을 안 뒤에도 연락은 평소처럼 왔다.' } },
    variants: [
      {
        when: HAEWON,
        text: '해원이다. “라면 한 상자 보냈다. 내일 도착한대. 갚으라는 말은 안 해. 대신 끓여 먹은 사진은 보내.”',
        choices: { seen: { label: '고맙다고 답한다' } },
      },
      {
        when: BLIND,
        text: '이 사람의 메시지다. “그 일은 더 묻지 않을게요. 대신 이번 달 찻값은 제가 낼게요. 세 번 생각하고 보냅니다.”',
        choices: { seen: { label: '고맙다고 답한다' } },
      },
      {
        when: hid,
        title: '말투를 아는 사람',
        text: '지안이다. “바쁜 건 좀 풀렸어? 너 바쁠 때랑 힘들 때 말투가 다른 거 알아? 요즘은 힘든 쪽이던데.”',
        choices: { seen: { label: '읽어 둔다', fact: '파산은 말하지 않았다. 상대는 무언가 있다는 것만 알았다.' } },
      },
      {
        when: { all: [hid, HAEWON] },
        text: '해원이다. “별일 없다던 사람이 전화를 세 번 안 받네. 나 그런 거 세는 사람이야. 네 번째는 받아.”',
      },
      {
        when: { all: [hid, BLIND] },
        text: '이 사람의 메시지다. “바쁘시다 해서 연락을 줄였어요. 너무 줄였나 싶어 다시 보냅니다. 식사는 하셨어요?”',
      },
    ],
  } as const satisfies BundleCard;
}

/** 다3. 퇴사한 다음 날. 기본 글은 만나는 사람이 없는 판(인사팀의 문자)이다 */
function firstWeekday(age: number) {
  return {
    ...story, age, start: { bridge: 'first-weekday' }, minute: minute(18, 30), days: 0, untilMinute: night,
    art: 'messages',
    title: '퇴근 시간의 문자',
    text: '평소 퇴근하던 시각에 문자가 왔다. “퇴직 처리가 완료되었습니다. 사원증은 반납해 주세요.” 사원증은 아직 책상 위에 있다.',
    choices: {
      first: { label: '봉투에 넣는다', fact: '사원증을 봉투에 넣었다. 목줄은 봉투 밖으로 조금 나왔다.' },
      second: { label: '서랍에 넣는다', fact: '사원증을 서랍에 넣었다. 반납은 서두르지 않기로 했다.' },
    },
    variants: [
      {
        when: JIAN, title: '퇴근 시간의 메시지',
        text: '평소 퇴근하던 시각에 지안의 메시지가 왔다. “출근 안 한 첫날 어땠어? 나는 지금 나와. 너 대신 지하철 탄다.”',
        choices: {
          first: { label: '좋았다고 한다', fact: '좋았다고 답했다. 지안이 답했다. “거짓말. 너 좋으면 말이 길어지잖아.”' },
          second: { label: '이상했다고 한다', fact: '이상했다고 답했다. 지안이 답했다. “그럴 줄 알았어. 내일은 열 시 전에만 일어나.”' },
        },
      },
      {
        when: HAEWON, title: '퇴근 시간의 메시지',
        text: '평소 퇴근하던 시각에 해원의 메시지가 왔다. “첫날 축하한다. 나는 회의가 두 개 남았어. 낮에 뭐 했는지 자랑해 봐.”',
        choices: {
          first: { label: '낮잠을 자랑한다', fact: '낮잠을 잤다고 자랑했다. 해원이 답했다. “평일 낮잠. 그건 좀 부럽다.”' },
          second: { label: '할 게 없었다고 한다', fact: '할 게 없었다고 답했다. 해원이 답했다. “원래 첫날은 그래. 둘째 날은 더 없어.”' },
        },
      },
      {
        when: BLIND, title: '퇴근 시간의 메시지',
        text: '평소 퇴근하던 시각에 이 사람의 메시지가 왔다. “회사 안 나간 첫날이죠. 점심은 제때 드셨어요? 저는 그게 제일 걱정이에요.”',
        choices: {
          first: { label: '먹었다고 한다', fact: '먹었다고 답했다. 이 사람이 답했다. “다행이에요. 내일도 물어볼게요.”' },
          second: { label: '걸렀다고 한다', fact: '걸렀다고 답했다. 이 사람이 답했다. “그럴 줄 알았어요. 저녁은 지금 드세요.”' },
        },
      },
    ],
  } as const satisfies BundleCard;
}

/** 다4. 일도 돈도 없이 두 달 */
function twoMonths(age: number) {
  return {
    ...story, age, start: { bridge: 'two-months' }, minute: minute(21, 10), days: 0, untilMinute: late,
    art: 'bills',
    title: '계산기의 답',
    text: '고지서 두 장 옆에서 계산기를 두드렸다. 남은 돈을 한 달 쓰는 돈으로 나누면 셋이 안 된다. 한 번 더 눌러도 같다.',
    choices: {
      jobs: { label: '채용 공고를 연다', fact: '채용 공고를 열었다. 첫 줄부터 읽었다.' },
      close: { label: '계산기를 덮는다', fact: '계산기를 덮었다. 고지서는 책상에 그대로 뒀다.' },
    },
    // 뒤 변형의 글이 앞 변형을 덮는다. 돈도 없고 앞 장에서도 본 판은 마지막 변형이다
    variants: [{
      when: BRIDGE_BROKE,
      text: '고지서 두 장 옆에서 계산기를 두드렸다. 남은 돈이 없으니 나눌 것도 없다. 고지서 두 장만 더해 봤다.',
    }, {
      when: BRIDGE_TWO_MONTHS_AGAIN,
      text: '고지서 두 장 옆에서 계산기를 두드렸다. 지난번에도 이 자리에서 같은 셈을 했다. 남은 돈을 한 달 쓰는 돈으로 나누면 셋이 안 된다. 한 번 더 눌러도 같다.',
    }, {
      when: { all: [BRIDGE_TWO_MONTHS_AGAIN, BRIDGE_BROKE] },
      text: '고지서와 계산기를 나란히 놓았다. 지난번에도 이 자리에서 같은 셈을 했다. 이번에도 고지서만 더하다 말았다.',
    }],
  } as const satisfies BundleCard;
}

/** 다5. 밀린 돈을 다 갚고 한 달 치가 남은 날 */
function paidOff(age: number) {
  return {
    ...story, age, start: { bridge: 'paid-off' }, minute: minute(21, 10), days: 0, untilMinute: late,
    art: 'bills',
    title: '줄을 긋는 밤',
    text: '밀린 돈을 다 갚고도 다음 달 월세가 남았다. 이런 달은 파산하고 처음이다. 장부를 펴서 파산한 날 적어 둔 빚에 자를 대고 줄을 그었다.',
    choices: { seen: { label: '장부를 덮는다', fact: '밀린 돈을 다 갚고, 장부에 적어 둔 빚에 자를 대고 줄을 그었다.' } },
  } as const satisfies BundleCard;
}

const DINNER_PLACE = { label: '식당', street: true } as const;
const jianMissed = '지안의 저녁 메시지에 답하지 못했다.';

/** 다8의 글. 기본은 지안(식당)이다 */
const noticeDinner = {
  // 지금 식탁에 앉은 장면이라 그날 밤에만 연다. 다음 날 열면 「저녁을 먹다가」와 식당 자리가 거짓이 된다
  ...story, age: 55, start: { bridge: 'notice-dinner' }, minute: minute(19, 30), days: 0, untilMinute: late,
  art: 'dinner-story',
  title: '공고를 본 뒤의 저녁',
  text: '지안과 저녁을 먹다가 희망퇴직 공고 얘기를 꺼냈다. 지안이 젓가락을 내려놓는다. “그래서 너는 어떤데?”',
  missed: '공고를 본 뒤의 저녁은 그냥 지나갔다.',
  choices: {
    read: { label: '조건을 같이 본다', fact: '공고를 같이 읽었다. 지안이 말했다. “숫자는 봤어. 정하는 건 네가 해. 정하면 말해 줘.”' },
    meal: { label: '오늘은 밥만 먹는다', fact: '공고 얘기는 접고 밥을 먹었다. 지안이 말했다. “정하면 말해 줘. 그 전에는 안 물을게.”' },
  },
  // 식당 장면은 지안과 소개팅 상대만이다. 해원은 통화라 집이다(장소 없음)
  variants: [
    { when: JIAN, place: DINNER_PLACE },
    {
      when: BLIND, place: DINNER_PLACE,
      text: '이 사람과 저녁을 먹다가 희망퇴직 공고 얘기를 꺼냈다. 이 사람이 수저를 내려놓는다. “그래서, 어떠세요?”',
      choices: {
        read: { fact: '공고를 같이 읽었다. 이 사람이 말했다. “세 번 읽었어요. 정하시면 그때 말해 주세요.”' },
        meal: { fact: '공고 얘기는 접고 밥을 먹었다. 이 사람이 말했다. “정하시면 말해 주세요. 그 전에는 안 물을게요.”' },
      },
    },
    {
      // 통화 장면이라 휴대폰 그림이다. 연 시각·장소의 판(집 저녁·밤 식탁 등)을 phoneArtAt이 고른다
      when: HAEWON, art: 'messages',
      text: '해원과 통화하다가 희망퇴직 공고 얘기를 꺼냈다. 해원이 한참 듣다가 묻는다. “그래서 너는 어떤데?”',
      choices: {
        read: { label: '조건을 읽어 준다', fact: '공고를 읽어 줬다. 해원이 말했다. “나도 종이 한 장 놓고 오래 봤잖아. 정하면 말해.”' },
        meal: { label: '다른 얘기를 한다', fact: '공고 얘기는 접고 다른 얘기를 했다. 해원이 말했다. “정하면 말해. 그때까지는 딴 얘기만 하자.”' },
      },
    },
  ],
} as const satisfies BundleCard;

export const BRIDGE_CARDS = {
  ...Object.fromEntries(BRIDGE_MARGIN_AGES.map(age => [`bridge-margin-night-${age}`, marginNight(age)])) as
    Record<`bridge-margin-night-${(typeof BRIDGE_MARGIN_AGES)[number]}`, ReturnType<typeof marginNight>>,
  ...Object.fromEntries(BRIDGE_AGES.map(age => [`bridge-tell-${age}`, tell(age)])) as
    Record<`bridge-tell-${(typeof BRIDGE_AGES)[number]}`, ReturnType<typeof tell>>,
  ...Object.fromEntries(BRIDGE_AGES.map(age => [`bridge-tell-after-${age}`, tellAfter(age)])) as
    Record<`bridge-tell-after-${(typeof BRIDGE_AGES)[number]}`, ReturnType<typeof tellAfter>>,
  ...Object.fromEntries(BRIDGE_AGES.map(age => [`bridge-first-weekday-${age}`, firstWeekday(age)])) as
    Record<`bridge-first-weekday-${(typeof BRIDGE_AGES)[number]}`, ReturnType<typeof firstWeekday>>,
  ...Object.fromEntries(BRIDGE_AGES.map(age => [`bridge-two-months-${age}`, twoMonths(age)])) as
    Record<`bridge-two-months-${(typeof BRIDGE_AGES)[number]}`, ReturnType<typeof twoMonths>>,
  ...Object.fromEntries(BRIDGE_PAID_OFF_AGES.map(age => [`bridge-paid-off-${age}`, paidOff(age)])) as
    Record<`bridge-paid-off-${(typeof BRIDGE_PAID_OFF_AGES)[number]}`, ReturnType<typeof paidOff>>,
  // 다6. 35세 12월, 돌려받은 우산
  'bridge-umbrella': {
    // 비 날짜(12-10) 그날 밤의 카드라 「비는 아직 온다」가 참이다. 다음 날로 넘기지 않는다.
    // 그림은 비 오는 밤 창턱에 이름표 달린 우산이 기댄 판이다(「두고 간 우산」의 returned-umbrella-left와 다른 그림)
    ...story, age: 35, start: { bridge: 'umbrella' }, minute: minute(19, 30), days: 0, untilMinute: late,
    art: 'bridge-umbrella-sill',
    title: '창턱의 우산',
    text: '비는 아직 온다. 돌려받은 우산을 창턱에 기대 말린다. 손잡이에는 지안이 달아 둔 이름표가 그대로 있다. 내 이름이다.',
    choices: {
      off: { label: '이름표를 뗀다', fact: '이름표를 뗐다. 손잡이에 끈 자국이 남았다. 우산은 마를 때까지 뒀다.' },
      keep: { label: '그대로 둔다', fact: '이름표는 그대로 뒀다. 우산은 마를 때까지 창턱에 뒀다.' },
    },
  },
  // 다7. 지안과 사귀는 판의 평범한 날
  'bridge-jian-autumn-1': {
    ...story, age: 29, start: { bridge: 'jian', date: '09-15' }, minute: minute(19, 10), days: 0, untilMinute: late,
    art: 'messages', missed: jianMissed,
    title: '두 번 쓴 이름',
    text: '지안이다. “오늘 모임 공지 올리다가 네 이름을 두 번 썼어. 한 번은 지웠다. 저녁 뭐 먹었어?”',
    choices: {
      first: { label: '라면이라고 한다', fact: '라면이라고 답했다. 지안이 답했다. “뛰는 사람이 그러면 안 되지. 나도 라면이야.”' },
      second: { label: '너는 뭐 먹었냐고 한다', fact: '너는 뭐 먹었냐고 물었다. 지안이 답했다. “라면. 뛰는 사람한테도 라면은 죄가 아니야.”' },
    },
  },
  'bridge-jian-autumn-2': {
    ...story, age: 29, start: { bridge: 'jian', date: '10-20' }, minute: minute(19, 10), days: 3, untilMinute: late,
    art: 'messages', missed: jianMissed,
    title: '긴팔을 꺼낼 때',
    text: '지안이다. “아침에 나가는데 입김이 나왔어. 긴팔 꺼낼 때다. 모임에서 맞춘 긴팔이 하나 남았는데, 큰 치수야. 줄까?”',
    choices: {
      first: { label: '받는다고 한다', fact: '받겠다고 답했다. 지안이 답했다. “우편함에 넣어 둘게. 등에 모임 이름이 크게 있어.”' },
      second: { label: '있다고 한다', fact: '긴팔은 있다고 답했다. 지안이 답했다. “그럼 이건 내가 잠옷으로 입는다.”' },
    },
  },
  'bridge-jian-spring': {
    ...story, age: 35, start: { bridge: 'jian', date: '04-26', latest: '05-07' }, minute: minute(18, 20), days: 3, untilMinute: late,
    art: 'messages', missed: jianMissed,
    title: '두고 온 우산',
    text: '지안이다. “지난번에 우산 두고 갔더라. 현관에 걸어 둘게. 오월은 주말마다 대회 준비라 얼굴 보기 힘들겠다.”',
    choices: {
      first: { label: '괜찮다고 답한다', fact: '괜찮다고 답했다. 지안이 답했다. “괜찮다는 말이 제일 안 괜찮던데.”' },
      second: { label: '서운하다고 답한다', fact: '서운하다고 답했다. 지안이 답했다. “나도. 유월에 뛰자.”' },
    },
  },
  // 다8. 55세, 희망퇴직 공고를 본 다음 거래일의 저녁
  'bridge-notice-dinner': noticeDinner,
  // 다8 뒤. 남은 판의 한 장. 기본 글은 지안이다
  'bridge-notice-stay': {
    ...story, age: 55, start: { bridge: 'notice-stay', date: '03-21', latest: '03-27' }, minute: minute(19, 30), days: 3,
    untilMinute: late, art: 'messages',
    title: '남는다는 말',
    text: '희망퇴직 신청 마감이 지났고 나는 그대로 출근한다. 정하면 말해 달라던 지안에게는 아직 말하지 않았다.',
    missed: '회사에 남는다는 말은 전하지 못했다.',
    choices: {
      told: { label: '남는다고 보낸다', fact: '회사에 남는다고 보냈다. 지안이 답했다. “알았어. 말해 줬으니 됐어. 밥은 먹었어?”' },
    },
    variants: [
      {
        when: HAEWON,
        text: '희망퇴직 신청 마감이 지났고 나는 그대로 출근한다. 정하면 말하라던 해원에게는 아직 말하지 않았다.',
        choices: { told: { fact: '회사에 남는다고 보냈다. 해원이 답했다. “접수. 다음 통화는 네가 먼저 걸어.”' } },
      },
      {
        when: BLIND,
        text: '희망퇴직 신청 마감이 지났고 나는 그대로 출근한다. 정하면 말해 달라던 이 사람에게는 아직 말하지 않았다.',
        choices: { told: { fact: '회사에 남는다고 보냈다. 이 사람이 답했다. “말해 줘서 고마워요. 이번 주 저녁은 천천히 먹어요.”' } },
      },
    ],
  },
} as const satisfies Record<string, BundleCard>;

export type BridgeStep = keyof typeof BRIDGE_CARDS;

/**
 * 다른 카드의 글을 바꾸는 변형. 다9(45세 「장부와 계좌」의 끝 문장)와 다8을 고른 판의 05-01 해원 카드.
 * 「장부와 계좌」는 앞에 가계 숫자 문장이 붙는다(`src/ui/lifeStoryBundle.ts`). 이 변형은 끝 문장(`text`)만 바꾼다.
 */
export const BRIDGE_CARD_VARIANTS = {
  'household-book-and-account': [
    { when: BRIDGE_BANKRUPT, text: '장부 앞쪽에는 파산한 날 적어 둔 빚이 있다. 주식 계좌를 열어 둔다.' },
    {
      when: { any: BRIDGE_AGES.filter(age => age <= 45).map(age => `bridge-paid-off-${age}:seen`) },
      text: '장부 앞쪽에는 줄을 그어 지운 빚이 있다. 주식 계좌를 열어 둔다.',
    },
  ],
  'reunion-retirement': [{
    when: { all: ['@retire-offer:exited', bridgeNoticeWith('haewon'), { any: BRIDGE_NOTICE_HEARD }] },
    text: '4월 30일이 마지막 출근이었다. 정하면 말하라던 해원에게 소식을 전할까.',
  }],
} as const satisfies Record<string, readonly StoryVariant[]>;

/** 다6의 하늘. 「비는 아직 온다」가 그날 하늘과 맞게 35세 12-10을 비 날짜로 둔다(대본 13절) */
export const BRIDGE_RAIN_DATES = ['2032-12-10'] as const;
