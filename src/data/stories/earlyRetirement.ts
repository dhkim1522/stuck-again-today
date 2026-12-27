/**
 * 이야기 7 「55세 희망퇴직」. 대본은 `docs/game-2.0/revamp/stories/7-early-retirement.md`이고 문구는 이 파일에만 둔다.
 *
 * - 55세 02-26 소문 → 03-04 공고 → 03-11 면담 → 03-19 마감 전날 밤 → 04-30 마지막 출근 → 10-07 가을의 소식, 67세 04-08 그 회사의 소식.
 * - 판의 처지(`@retire-offer:*`)는 계좌의 직장 기록으로 정한다(`src/engine/earlyRetirement.ts`).
 *   `eligible` 55세를 그 직장에서 시작했다, `exited` 받고 나갔다, `stayed` 55세에 직장을 바꾸지 않았다,
 *   `leaving` 퇴사·이직이 잡혀 있거나 이미 옮겼다, `junior` 후배 기록이 이 직장의 것이다, `rebound`·`slump` 가을의 형편(판 시드).
 * - `{위로금}`은 화면과 결과 문장에서 그 판의 금액(월급 × 8, 선택지 금액 형식)으로 채운다(`src/ui/earlyRetirement.ts`).
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { BundleCard, StoryVariant } from '../lifeStoryBundle.ts';
import type { StoryClip, StoryEnding } from './index.ts';

export const RETIRE_OFFER_STORY = 'retire-offer';

/** 1절. 돈과 날짜 */
export const RETIRE_OFFER_RULES = {
  /** 위로금은 그때 월급의 여덟 배(04-30에 나가면 남는 월급날 05-24~12-25 여덟 번) */
  severanceMonths: 8,
  /** 남음·회복 판의 10월 월급날 특별 상여 */
  bonusMonths: 4,
  bonusMonth: '10',
  exitDate: '04-30',
  /** 그날 20:00 결산 전에 퇴사가 발효되고 위로금이 들어온다. E4 카드가 열리는 때와 같다. */
  exitMinute: 17 * 60 + 30,
  /** 판의 형편을 정하는 시드 이름. 이어하기에서는 같고 새 회차에서는 다시 정해진다. */
  kindSeed: 'retire-offer-kind-v1',
} as const;

export const RETIRE_OFFER = {
  eligible: '@retire-offer:eligible',
  exited: '@retire-offer:exited',
  stayed: '@retire-offer:stayed',
  leaving: '@retire-offer:leaving',
  junior: '@retire-offer:junior',
  rebound: '@retire-offer:rebound',
  slump: '@retire-offer:slump',
} as const;

/** 7절의 기록 */
export const RETIRE_OFFER_APPLY = 'retire-offer-decide:apply';
export const RETIRE_OFFER_EXIT = 'retire-offer-exit:paid';
export const RETIRE_OFFER_REBOUND = 'retire-offer-kind:rebound';
export const RETIRE_OFFER_SLUMP = 'retire-offer-kind:slump';
/** 55세 장 끝까지 그 직장에 다니고 남은 판. 장을 마칠 때 숨은 기록으로 남긴다(컷과 67세 카드의 조건). */
export const RETIRE_OFFER_STAY_END = 'retire-offer-stay:end';
/** 「마다하고」는 스스로 고른 판에만 쓴다(5절). */
const DECLINED = { any: ['retire-offer-meeting:leave', 'retire-offer-decide:drawer'] } as const;

const { exited: EXITED, junior: JUNIOR, slump: SLUMP, leaving: LEAVING } = RETIRE_OFFER;
export const RETIRE_OFFER_STAYED = { all: [RETIRE_OFFER.stayed, 'retire-offer-meeting:*'], none: [RETIRE_OFFER_APPLY] } as const;
const STAYED = RETIRE_OFFER_STAYED;

const story = { story: RETIRE_OFFER_STORY } as const;
const at = (age: number, date: string, minute: number, days: number, untilMinute?: number) =>
  ({ ...story, age, start: { date }, minute, days, ...(untilMinute !== undefined && { untilMinute }) }) as const;
const late = 23 * 60;
const talk = { kind: 'activity', minutes: 20 } as const;

/** E5 나간 판의 문자. 상자 장면을 봤는지와 후배 기록에 따라 첫 문장을 가른다. */
function exitedNews(sender: string, carried: boolean) {
  return `${carried ? `상자를 들어 준 ${sender}` : sender}의 문자다.`;
}
const exitedAfter = (sender: string, carried: boolean) => ({
  rebound: `${exitedNews(sender, carried)} “수주 됐어요. 특별 상여가 넉 달 치래요. …괜히 말씀드렸나요.” 봄에 받은 건 여덟 달 치였다.`,
  slump: `${exitedNews(sender, carried)} “2차 공고 떴어요. 이번엔 두 달 치래요. 사무실이 반은 비었어요.”`,
});
const afterResults = {
  stayRebound: '회사가 수주를 따내 넉 달 치 특별 상여를 받게 됐다.',
  staySlump: '회사가 2차 희망퇴직을 받았다. 위로금은 두 달 치로 줄었다.',
  exitRebound: '나온 회사가 남은 사람들에게 넉 달 치 특별 상여를 줬다고 들었다.',
  exitSlump: '나온 회사가 두 달 치 위로금으로 2차 희망퇴직을 받았다.',
};
const CARRIED = 'retire-offer-last-day:seen';
const exitedVariants: StoryVariant[] = [
  { when: EXITED, title: '막내에게서 온 문자', text: exitedAfter('옆 팀 막내', false).rebound,
    choices: { seen: { fact: afterResults.exitRebound } } },
  { when: { all: [EXITED, SLUMP] }, text: exitedAfter('옆 팀 막내', false).slump, choices: { seen: { fact: afterResults.exitSlump } } },
  { when: { all: [EXITED, CARRIED] }, text: exitedAfter('옆 팀 막내', true).rebound },
  { when: { all: [EXITED, CARRIED, SLUMP] }, text: exitedAfter('옆 팀 막내', true).slump },
  { when: { all: [EXITED, JUNIOR] }, title: '후배에게서 온 문자', text: exitedAfter('후배', false).rebound },
  { when: { all: [EXITED, JUNIOR, SLUMP] }, text: exitedAfter('후배', false).slump },
  { when: { all: [EXITED, JUNIOR, CARRIED] }, text: exitedAfter('후배', true).rebound },
  { when: { all: [EXITED, JUNIOR, CARRIED, SLUMP] }, text: exitedAfter('후배', true).slump },
];

export const EARLY_RETIREMENT_CARDS = {
  // E0. 탕비실 그림이라 퇴근(18:00) 전까지만 연다. 못 들으면 `:missed`로 남고 공고(E1)부터 이어진다
  'retire-offer-rumor': {
    ...at(55, '02-26', 15 * 60 + 40, 0, 18 * 60), art: 'retire-offer-pantry',
    when: RETIRE_OFFER.eligible,
    title: '옆 부서의 빈자리',
    text: '옆 부서 부장이 오늘 짐을 쌌다고 한다. 옆 팀 막내가 탕비실에서 작게 묻는다. “올해 정년이면 대상이래요. 안 가실 거죠?”',
    // 후배 글은 장소가 없어(「탕비실에서」를 넣으면 본문 폭 66으로 64를 넘는다) 탕비실 그림 대신 휴대폰 그림을 둔다
    variants: [{
      when: JUNIOR, art: 'messages',
      text: '옆 부서 부장이 오늘 짐을 쌌다고 한다. 월말 일을 함께 맡았던 후배가 작게 묻는다. “올해 정년이면 대상이래요. 안 가실 거죠?”',
      choices: { seen: { fact: '옆 부서 부장이 짐을 쌌다는 얘기를 들었다. 후배가 안 갈 거냐고 물었다.' } },
    }],
    choices: { seen: { label: '자리로 돌아간다', fact: '옆 부서 부장이 짐을 쌌다는 얘기를 들었다. 옆 팀 막내가 안 갈 거냐고 물었다.' } },
  },
  // E1. 회사 모니터 그림이라 퇴근(18:00) 전까지만 연다. 그날 근무 중에 못 보면 놓침 문장 없이 `:missed`로 남고 면담(E2)이 그대로 이어진다
  'retire-offer-notice': {
    ...at(55, '03-04', 14 * 60, 0, 18 * 60), art: 'retire-offer-notice-monitor',
    when: { all: [RETIRE_OFFER.eligible, 'retire-offer-rumor:*'] },
    title: '희망퇴직 공고',
    text: '사내 게시판에 공고가 올라왔다. 위로금은 정년까지 남은 달 치 월급을 한 번에 준다. 내게는 여덟 달 치다. 신청은 3월 20일까지.',
    choices: { seen: { label: '창을 닫는다', fact: '회사에 희망퇴직 공고가 났다. 위로금은 남은 여덟 달 치 월급이다.' } },
  },
  // E2. 놓치면 두고 나온 판과 같은 갈래다. 놓침 문장은 숨긴다.
  // 회의실 그림이지만 23:00까지 연다. 면담을 놓치면 신청서를 받을 기회(희망퇴직 선택)가 통째로 사라지기 때문이다
  'retire-offer-meeting': {
    ...at(55, '03-11', 15 * 60, 0, late), art: 'retire-offer-meeting',
    when: { all: [RETIRE_OFFER.eligible, 'retire-offer-notice:*'] },
    title: '인사팀의 면담',
    text: '인사팀 담당자가 신청서를 탁자에 놓는다. “권고는 아닙니다. 수주가 잡히면 상여 얘기가 있고, 안 잡히면 다음 공고는 더 박합니다.”',
    choices: {
      take: { label: '신청서를 받는다', fact: '희망퇴직 신청서를 받아 왔다.', ...talk },
      leave: { label: '두고 나온다', fact: '희망퇴직 신청서를 탁자에 두고 면담실을 나왔다.', ...talk },
    },
  },
  // E3. 퇴사·이직이 잡힌 판은 신청 버튼을 숨긴다(신청해도 4월 30일 전에 회사를 떠난다).
  'retire-offer-decide': {
    ...at(55, '03-19', 21 * 60, 1, 18 * 60), art: 'retire-offer-night',
    when: { all: [RETIRE_OFFER.eligible, 'retire-offer-meeting:take'] },
    title: '마감 전날 밤',
    text: '신청서가 책상에 있다. 쓰면 여덟 달 치 {위로금}이 한 번에 들어온다. 남으면 같은 돈을 달마다 받는다. 마감은 내일 여섯 시다.',
    // 전날 밤에 못 보고 마감 날 아침·회사에서 처음 여는 판. 밤 책상 그림 대신 휴대폰 그림을 쓴다.
    nextDay: {
      title: '마감 날', art: 'messages',
      text: '신청서는 아직 빈칸이다. 쓰면 여덟 달 치 {위로금}이 한 번에 들어온다. 남으면 같은 돈을 달마다 받는다. 마감은 오늘 여섯 시다.',
    },
    missed: '희망퇴직 신청 마감이 지나갔다.',
    choices: {
      apply: {
        label: '신청한다', fact: '희망퇴직을 신청했다. 마지막 출근은 4월 30일이다.', when: { none: [LEAVING] },
        confirm: {
          title: '희망퇴직을 신청할까요?',
          text: '4월 30일까지 출근하고 위로금 {위로금}을 받아요. 그 뒤에는 월급이 없어요.',
          confirm: '신청하기', cancel: '더 생각하기',
        },
      },
      drawer: { label: '서랍에 넣는다', fact: '희망퇴직 신청서를 서랍에 넣고 회사에 남기로 했다.' },
    },
  },
  // E4. 카드가 열리는 17:30에 퇴사가 발효되고 위로금이 들어온다. 그때 나간 판의 기록을 남긴다. 놓침 문장은 숨긴다.
  'retire-offer-last-day': {
    ...at(55, RETIRE_OFFER_RULES.exitDate, RETIRE_OFFER_RULES.exitMinute, 0, late), art: 'retire-offer-box',
    when: { all: [RETIRE_OFFER_APPLY, EXITED] },
    marks: [{ fact: RETIRE_OFFER_EXIT }],
    title: '상자 하나',
    text: '마지막 출근이다. 짐은 상자 하나에 다 들어갔다. 옆 팀 막내가 엘리베이터까지 상자를 들어 준다. “소식 전할게요.”',
    variants: [{
      when: JUNIOR,
      text: '마지막 출근이다. 짐은 상자 하나에 다 들어갔다. 함께 월말 일을 맡았던 후배가 상자를 들어 준다. “소식 전할게요.”',
    }],
    choices: { seen: { label: '건물을 나선다', fact: '위로금 {위로금}을 받고 회사를 나왔다.' } },
  },
  // E5. 나간 판은 늘 뜬다. 남은 판은 그날도 그 직장에 다닐 때만 뜬다. 열릴 때 그해의 형편을 남긴다.
  'retire-offer-after': {
    ...at(55, '10-07', 16 * 60 + 10, 0, late), art: 'messages',
    when: { any: [RETIRE_OFFER_EXIT, STAYED] },
    marks: [{ fact: RETIRE_OFFER_REBOUND, when: RETIRE_OFFER.rebound }, { fact: RETIRE_OFFER_SLUMP }],
    title: '특별 상여 공지',
    text: '사내 게시판에 공지가 올라왔다. 하반기 수주가 잡혀 특별 상여를 준다. 넉 달 치 월급이다. 봄에 나간 자리들은 아직 비어 있다.',
    variants: [
      {
        when: SLUMP, title: '2차 공고',
        text: '2차 공고가 올라왔다. 이번 위로금은 두 달 치다. 옆 팀 막내가 묻는다. “봄에 받을 걸 그랬나요.” 정년까지 월급날은 세 번 남았다.',
        choices: { seen: { fact: afterResults.staySlump } },
      },
      {
        when: { all: [SLUMP, JUNIOR] },
        text: '2차 공고가 올라왔다. 이번 위로금은 두 달 치다. 후배가 묻는다. “봄에 받을 걸 그랬나요.” 정년까지 월급날은 세 번 남았다.',
      },
      ...exitedVariants,
    ],
    choices: { seen: { label: '화면을 끈다', fact: afterResults.stayRebound } },
  },
  // E6
  'retire-offer-later': {
    ...at(67, '04-08', 14 * 60 + 20, 4), art: 'bills',
    // 남은 판은 계좌의 직장 기록(@retire-offer:stayed)으로 가른다. 서버 재생도 같은 값을 계산한다.
    // 55세 장 끝의 숨은 기록(STAY_END)은 화면 컷 전용이라 서버가 모르므로 조건에 쓰지 않는다.
    when: { any: [RETIRE_OFFER_EXIT, STAYED] },
    title: '회사에서 온 우편',
    text: '정년까지 다닌 회사에서 퇴직자 모임 안내장이 왔다. 올해도 내 이름 뒤에 ‘님’ 자가 붙어 있다.',
    variants: [
      {
        when: RETIRE_OFFER_SLUMP,
        text: '끝까지 다닌 회사에서 퇴직자 모임 안내장이 왔다. 희망퇴직을 신청하지 않고 받는 우편물이다. 잘 펴서 읽었다.',
        choices: { seen: { fact: '끝까지 다닌 회사에서 퇴직자 모임 안내장을 받았다.' } },
      },
      {
        when: { all: [RETIRE_OFFER_SLUMP, DECLINED] },
        text: '끝까지 다닌 회사에서 퇴직자 모임 안내장이 왔다. 희망퇴직을 마다하고 받는 우편물이다. 잘 펴서 읽었다.',
      },
      {
        when: RETIRE_OFFER_EXIT, title: '그 회사의 기사',
        text: '그 회사 주가가 신고가라는 기사가 났다. 여덟 달 치를 받고 나온 회사다. 기사를 끝까지 읽었다.',
        choices: { seen: { fact: '여덟 달 치를 받고 나온 회사가 신고가라는 기사를 읽었다.' } },
      },
      {
        when: { all: [RETIRE_OFFER_EXIT, RETIRE_OFFER_SLUMP] },
        text: '그 회사가 또 사람을 줄인다는 기사가 났다. 이번에는 위로금 얘기가 없다. 나는 여덟 달 치를 받고 나왔다.',
        choices: { seen: { fact: '먼저 나온 회사가 또 사람을 줄인다는 기사를 읽었다.' } },
      },
    ],
    choices: { seen: { label: '접어 둔다', fact: '정년까지 다닌 회사에서 퇴직자 모임 안내장을 받았다.' } },
  },
} as const satisfies Record<string, BundleCard>;

/**
 * 4절. 나간 판에서는 55세 마지막 월급날(12-25)의 연애 카드를 마지막 출근 다음 날(05-01)로 당긴다.
 * 카드 ID와 버튼 키는 그대로라 12-25에는 다시 뜨지 않는다. 신청하고 4월 30일 전에 스스로 퇴사한 판은 기존 무직 개인판이다.
 */
const moved = { when: EXITED, start: { date: '05-01' } } as const;
export const EARLY_RETIREMENT_CARD_VARIANTS = {
  'running-retirement': [{
    ...moved, minute: 18 * 60 + 15, days: 3,
    title: '지안에게 전할 소식',
    // 3회차 검수 21번: 3월에 지안은 「정하면 말해 줘」라고 했다. 아직 말하지 않은 소식이다
    text: '4월 30일이 마지막 출근이었다. 지안에게는 아직 말하지 못했다. 이제 전할까.',
    choices: {
      send: { label: '퇴직 소식을 전한다', fact: '지안에게 회사를 나왔다고 전했다.' },
      defer: { label: '다음에 한다', fact: '지안에게 퇴직 소식을 전하는 일은 다음으로 미뤘다.' },
    },
  }],
  'reunion-retirement': [{
    ...moved, minute: 18 * 60 + 30, days: 3,
    title: '해원에게 전할 소식',
    text: '4월 30일이 마지막 출근이었다. 예전에 서로의 일 이야기를 나눴던 해원이 떠오른다.',
    choices: {
      send: { label: '퇴직 소식을 전한다', fact: '해원에게 회사를 나왔다고 전했다.' },
      defer: { label: '다음에 한다', fact: '해원에게 퇴직 소식을 전하는 일은 다음으로 미뤘다.' },
    },
  }],
} as const satisfies Record<string, readonly StoryVariant[]>;

/**
 * 4절. 소개팅 상대 카드(`blindDateWindows.ts`)의 나간 판 문장.
 * 카드는 05-01 아침부터 05-03 09:00까지 열리고 산책은 05-03(55세 장은 늘 2052년이라 금요일) 오전이다. 그래서 제목과 결과에 「첫」·「다음 날」을 쓰지 않는다.
 */
export const EARLY_RETIREMENT_BLIND_DATE = {
  start: '05-01',
  walkDate: '05-03',
  retirement: {
    title: '출근 없는 아침',
    text: '4월 30일이 마지막 출근이었다. 평일 오전이 비었다. 함께 동네를 한 바퀴 걸어 볼까.',
    messageText: '4월 30일이 마지막 출근이었다. 오랜만에 연락해 볼까.',
    choices: {
      walk: { label: '산책을 제안한다', fact: '금요일 오전에 함께 산책하기로 했다.' },
      message: { label: '퇴직 소식을 전한다', fact: '퇴직 소식을 전하고 짧게 안부를 주고받았다.' },
      no: { label: '오늘은 쉰다', fact: '출근 없는 아침은 혼자 보내기로 했다.' },
    },
    missed: '출근이 없어진 뒤 새로운 일정을 잡지 않았다.',
  },
  walk: '회사를 나온 뒤 함께 동네를 걸었다.',
  walkMissed: '산책을 약속했지만 그날 함께 걷지 못했다.',
} as const;

/**
 * 4절 전환 컷. 나간 판에서 바뀐 결과 문장 → 컷 문장.
 * 지안·해원의 두 줄은 결과 문장이 컷과 같아도 남긴다. 기록의 기본 컷이 「마지막 월급을 받았다고 전했다」라서다.
 */
export const EARLY_RETIREMENT_CLIP_TEXTS = {
  '지안에게 회사를 나왔다고 전했다.': '지안에게 회사를 나왔다고 전했다.',
  '해원에게 회사를 나왔다고 전했다.': '해원에게 회사를 나왔다고 전했다.',
  [EARLY_RETIREMENT_BLIND_DATE.walk]: '회사를 나온 뒤 오랫동안 만난 사람과 평일 오전에 동네를 걸었다.',
  [EARLY_RETIREMENT_BLIND_DATE.retirement.choices.message.fact]: '퇴직 소식을 전한 뒤 짧게 안부를 주고받았다.',
} as const;

/** 결산·알림·확인 창·일대기 문구 */
export const EARLY_RETIREMENT_COPY = {
  severance: (amount: string) => `위로금 +${amount}`,
  bonus: (amount: string) => `특별 상여 +${amount}`,
  /** 10월 월급날 알림. 기본 월급 알림 대신 쓴다. */
  bonusNotice: (amount: string) => `월급과 함께 특별 상여 ${amount}원이 들어왔어요.`,
  /** 신청한 판이 4월 30일 전에 회사를 떠나는 선택 앞에 붙는다(6절). */
  forfeit: '지금 퇴사하면 위로금을 받지 못해요.',
  history: (employer: string) => `${employer}에서 희망퇴직했다.`,
  /** 수첩 가계부와 오늘 챙길 것의 들어올 돈 줄 이름 */
  severanceLabel: '희망퇴직 위로금',
  bonusLabel: '특별 상여',
} as const;

/**
 * 8절 나이 전환 컷(55→67, 영역 work). 앞 문장과 뒤 문장을 기록에 따라 따로 고른다.
 * 남은 판은 55세 장 끝까지 그 직장에 다닌 판(`retire-offer-stay:end`)이고, 인계를 한 판은 기존 인계 컷(40)을 쓴다.
 */
const HANDOVER = ['career-handover-accepted', 'career-handover-demonstrate', 'career-handover-share', 'career-handover-missed'];
const stayClip = (id: string, when: StoryClip['when'], text: string): StoryClip => ({
  id: `retire-offer-55-${id}`, age: 55, story: RETIRE_OFFER_STORY, area: 'work', priority: 24, art: 'office', text,
  when: { all: [RETIRE_OFFER_STAY_END, when], none: HANDOVER },
});
const exitClip = (id: string, when: StoryClip['when'], text: string): StoryClip => ({
  id: `retire-offer-55-${id}`, age: 55, story: RETIRE_OFFER_STORY, area: 'work', priority: 39, art: 'retire', text,
  when: { all: [RETIRE_OFFER_EXIT, when] }, supersedes: ['employment-history'],
});
const SEEN_AFTER = 'retire-offer-after:seen';
const stayBody = (front: string, frontWhen: string) => [
  stayClip(`${frontWhen}-rebound-seen`, { all: [frontWhen, RETIRE_OFFER_REBOUND, SEEN_AFTER] }, `${front} 가을에 넉 달 치 상여가 나왔다.`),
  stayClip(`${frontWhen}-rebound`, { all: [frontWhen, RETIRE_OFFER_REBOUND] }, `${front} 가을에 특별 상여가 나왔다.`),
  stayClip(`${frontWhen}-slump-seen`, { all: [frontWhen, RETIRE_OFFER_SLUMP, SEEN_AFTER] }, `${front} 가을 공고는 두 달 치였다.`),
  stayClip(`${frontWhen}`, frontWhen, `${front} 정년까지 다녔다.`),
];
export const EARLY_RETIREMENT_CLIPS: readonly StoryClip[] = [
  exitClip('exit-rebound', { all: [SEEN_AFTER, RETIRE_OFFER_REBOUND] }, '쉰다섯 봄에 여덟 달 치를 받고 나왔다. 가을에 회사는 살아났다.'),
  exitClip('exit-slump', { all: [SEEN_AFTER, RETIRE_OFFER_SLUMP] }, '쉰다섯 봄에 여덟 달 치를 받고 나왔다. 가을 공고는 두 달 치였다.'),
  exitClip('exit', RETIRE_OFFER_EXIT, '쉰다섯 봄에 여덟 달 치를 받고 회사를 나왔다.'),
  ...stayBody('희망퇴직 신청서를 서랍에 넣었다.', 'retire-offer-decide:drawer'),
  ...stayBody('희망퇴직 신청 마감을 넘겼다.', 'retire-offer-decide:missed'),
  stayClip('meeting-leave', 'retire-offer-meeting:leave', '희망퇴직 면담에서 신청서를 받지 않았다. 정년까지 다녔다.'),
  stayClip('meeting-missed', 'retire-offer-meeting:missed', '희망퇴직 면담에 가지 않았다. 정년까지 다녔다.'),
];

/** 8절 엔딩(0편 9절의 넷째 자리, 소개팅 카페 문장 뒤). 67세 카드를 확인한 판에만 쓴다. */
const ending = (when: StoryEnding['when'], text: string): StoryEnding =>
  ({ story: RETIRE_OFFER_STORY, slot: 'afterCafe', when: { all: ['retire-offer-later:seen', when] }, text });
export const EARLY_RETIREMENT_ENDINGS: readonly StoryEnding[] = [
  ending({ all: [RETIRE_OFFER_EXIT, RETIRE_OFFER_SLUMP] }, '여덟 달 치를 받고 먼저 나온 회사는 그 뒤로도 사람을 줄였다.'),
  ending(RETIRE_OFFER_EXIT, '여덟 달 치를 받고 나온 회사는 그 뒤로 잘됐다. 기사는 끝까지 읽었다.'),
  ending({ all: [DECLINED, RETIRE_OFFER_REBOUND] }, '희망퇴직을 마다하고 정년까지 다녔다. 회사는 아직 나를 ‘님’이라 부른다.'),
  ending({ all: [DECLINED, RETIRE_OFFER_SLUMP] }, '희망퇴직을 마다하고 정년까지 다녔다. 안내장은 해마다 온다.'),
  ending(RETIRE_OFFER_REBOUND, '희망퇴직을 신청하지 않고 정년까지 다녔다. 회사는 아직 나를 ‘님’이라 부른다.'),
  ending(RETIRE_OFFER_SLUMP, '희망퇴직을 신청하지 않고 정년까지 다녔다. 안내장은 해마다 온다.'),
];
