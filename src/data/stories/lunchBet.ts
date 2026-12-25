/**
 * 이야기 1 「점심 내기」. 대본은 `docs/game-2.0/revamp/stories/1-lunch-bet.md`이고 문구는 이 파일에만 둔다.
 *
 * 기록(LifeFact) 대신 계좌의 `lunchBets`에 하루 한 줄씩 남는다. 일정과 순위는 시세와 계좌만으로 정해지므로
 * 클라이언트와 서버 재생이 같은 값을 얻는다. 장이 끝날 때 일대기 한 줄과 컷 판정용 기록 하나만 남긴다.
 *
 * 그림을 읽지 않는다. 서버 재생도 이 파일을 읽는다.
 */
import type { StoryClip } from './index.ts';

export const LUNCH_BET_STORY = 'lunch-bet';
/** 장부의 `card` 값. 결산과 기록 화면이 이 값으로 커피값을 알아본다. */
export const LUNCH_BET_CARD = 'lunch-bet';

export const LUNCH_BET_RULES = {
  ages: [29, 35, 45, 55] as const,
  /** 첫 회. 그날이 쉬는 날이면 쉬지 않는 다음 거래일이다(대본 1절, 0편 12절). */
  firstDates: { 29: '01-22', 35: '01-20', 45: '01-21', 55: '01-16' } as const,
  /** 옮긴 직장은 입사 뒤 이만큼의 거래일이 지나 첫 회를 연다. */
  transferDelay: 5,
  /** 첫 회 다음 날부터 이 거래일 묶음마다 많아야 한 번 연다. */
  blockDays: 5,
  chance: 0.5,
  maxPerChapter: 24,
  offerMinute: 12 * 60 + 10,
  pickUntil: 13 * 60,
  midMinute: 14 * 60,
  resultUntil: 23 * 60,
  cost: 9000,
} as const;

export type LunchBetAge = (typeof LUNCH_BET_RULES.ages)[number];
/** 제안 본문 줄. 0은 첫 회, 1~3은 시드로 돌려 쓰는 줄이다. */
export type LunchOfferLine = 0 | 1 | 2 | 3;
/** 별명·지난 일이 있을 때 먼저 쓰는 줄. `proofRoom`은 「인증방 뒤 한 번」(src/engine/lunchBet.ts `proofRoomLunch`) */
export type LunchOfferMood = 'streak5' | 'streak3' | 'lose3' | 'proofRoom';

/** 종목 이름 뒤의 조사. 받침이 없거나(영문·숫자로 끝나는 이름 포함) `으로` 앞의 ㄹ 받침이면 뒤 조사를 쓴다. */
function particle(name: string, withFinal: string, withoutFinal: string, rieulIsOpen = false) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const final = code >= 0 && code < 11172 ? code % 28 : 0;
  return name + (final === 0 || rieulIsOpen && final === 8 ? withoutFinal : withFinal);
}
const iGa = (name: string) => particle(name, '이', '가');
const eunNeun = (name: string) => particle(name, '은', '는');
const euro = (name: string) => particle(name, '으로', '로', true);

export const LUNCH_BET_COPY = {
  offer: {
    title: '오늘의 점심 내기',
    join: '한 종목 고른다',
    joined: '점심 내기에 끼었다.',
    pass: '오늘은 빠진다',
    passed: '오늘 점심 내기에서는 빠졌다.',
    /** 29세 첫 직장(동료와 동기) */
    first: [
      '국밥집에서 동료가 숟가락을 든 채 말한다. “한 종목씩 골라. 종가로 꼴찌가 커피 사기.” 동기는 벌써 휴대폰을 꺼냈다.',
      '줄을 서 있는데 동기가 묻는다. “오늘도 하나씩 고를 거지? 나는 내린 걸로 간다. 마트도 마감 세일 때만 가.”',
      '동료가 휴대폰을 엎어 놓는다. “나는 벌써 골랐어. 오늘 제일 센 놈으로. 너는 뭐 할래? 꼴찌가 커피다.”',
      '식당 화면에 시황이 나온다. 동료가 턱으로 가리킨다. “봤지? 한 종목씩 골라. 종가로 꼴찌가 커피.”',
    ],
    /** 35세부터, 또는 옮긴 직장(동료와 옆 팀 막내) */
    later: [
      '점심을 먹다 동료가 말한다. “한 종목씩 골라서 종가로 꼴찌가 커피 사자.” 같이 온 옆 팀 막내가 손을 든다. “저도 낄게요.”',
      '옆 팀 막내가 수저를 놓으며 묻는다. “오늘도 하시죠? 저는 내린 것 중에 고를게요. 오른 건 무서워서요.”',
      '동료가 젓가락으로 휴대폰을 가리킨다. “나는 오늘 제일 많이 오른 걸로 간다. 너는? 꼴찌가 커피다.”',
      '식당 화면에 시황이 나온다. 옆 팀 막내가 먼저 말한다. “오늘은 제가 이길 것 같아요. 한 종목씩 고르시죠.”',
    ],
    mood: {
      streak3: '동료가 의자를 빼 준다. “차트 선생 오셨다. 오늘은 뭘로 가르쳐 주시나. 꼴찌가 커피인 건 그대로다.”',
      streak5: '동료가 물컵을 밀어 준다. “점심의 신께서 고르실 때까지 다들 조용. 꼴찌가 커피인 건 그대로다.”',
      lose3: '동료가 웃으며 묻는다. “커피 담당, 오늘은 설욕해야지. 한 종목 골라 봐. 나는 벌써 골랐어.”',
      proofRoom: '동료가 오랜만에 내기를 꺼낸다. “오늘은 나도 내린 것 중에 고를게. 오른 건 당분간 안 봐.”',
    },
  },
  pick: {
    title: '어느 종목으로 낼까',
    text: (rival: string) => `동료와 ${rival}는 내가 고른 뒤에 낸다.`,
    result: (mine: string, up: string, rival: string, down: string) =>
      `나는 ${mine}, 동료는 ${up}, ${rival}는 ${euro(down)} 냈다.`,
  },
  mid: {
    title: '두 시의 순위',
    seen: '자리로 돌아간다',
    first: (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 동료가 메신저를 보냈다. “아직 장 안 끝났다. 얻어 마실 생각은 일러.”`,
    second: (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 위도 아래도 멀지 않다. 화장실 가는 길에 시세를 한 번 더 봤다.`,
    last: (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 동료가 메신저를 보냈다. “이대로면 네가 산다. 나는 아이스로.” 아직 장은 안 끝났다.`,
  },
  result: {
    title: '오늘의 꼴찌',
    seen: '휴대폰을 내려놓는다',
    firstUp: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “졌다. 내일 커피는 내가 산다. 종목 좀 알려 줘.”`,
    firstPeer: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 동기가 단체방에 썼다. “세일인 줄 알았는데 폐업 정리였네. 뭐 마실래?”`,
    firstJunior: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 옆 팀 막내가 단체방에 썼다. “할인인 줄 알았는데 더 내리네요. 뭐 드실래요?”`,
    second: (stock: string, rate: string, loser: string) =>
      `${eunNeun(stock)} ${rate}로 2등이다. 내일 커피는 ${loser}가 산다. 커피는 얻어 마시고 체면은 못 얻었다.`,
    last: (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 동료가 단체방에 썼다. “나는 아이스로. 샷 추가. 제일 큰 걸로.”`,
    broke: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 꼴찌다. 잔고를 본 동료가 단체방에 썼다. “커피는 월급날 사. 적어 둔다.”`,
    streakEnded: (stock: string, rate: string, rank: string) =>
      `${eunNeun(stock)} ${rate}로 ${rank}다. 동료가 단체방에 썼다. “차트 선생, 오늘은 휴강이네.”`,
    won: (loser: string) => `점심 내기에서 1등을 했다. 커피는 ${loser}가 산다.`,
    runnerUp: (loser: string) => `점심 내기에서 2등을 했다. 커피는 ${loser}가 산다.`,
    paid: '점심 내기에서 꼴찌를 해 두 사람의 커피값 9,000원을 냈다.',
    owed: '점심 내기에서 꼴찌를 했다. 커피는 다음으로 미뤘다.',
    ended: '점심 내기의 연승이 끊겼다.',
    /** 「{순위}다」 앞에 붙는 말 */
    rank: { 2: '2등이', 3: '꼴찌' } as const,
  },
  people: { up: '동료', peer: '동기', junior: '막내' },
  /** 장부의 커피값 줄. 결산 화면이 이 이름으로 보여 준다. */
  ledgerNote: '점심 내기 커피값',
  summary: (played: number, paid: number) => `점심 내기를 ${played}번 했다. 커피는 ${paid}번 샀다.`,
} as const;

/** 장 끝의 컷 판정 기록. 얻어 마신 날(played − last)과 산 날(paid)을 견준다(대본 6절). */
export type LunchClipOutcome = 'treated' | 'bought' | 'even';
export const lunchClipFact = (age: number, outcome: LunchClipOutcome) => `${LUNCH_BET_STORY}:${age}:clip:${outcome}`;
export const lunchSummaryFact = (age: number) => `${LUNCH_BET_STORY}:${age}:summary`;
/** 컷은 그 장에 세 번 이상 끝까지 간 판만 낸다. */
export const LUNCH_CLIP_MIN_PLAYED = 3;

const CLIP_TEXT: Record<LunchClipOutcome, string> = {
  treated: '점심마다 커피를 걸었다. 그해에는 내가 더 자주 얻어 마셨다.',
  bought: '점심마다 커피를 걸었다. 그해 커피는 주로 내가 샀다.',
  even: '점심마다 커피를 걸었다. 그해에는 산 날과 얻어 마신 날이 같았다.',
};

export const LUNCH_BET_CLIPS: readonly StoryClip[] = LUNCH_BET_RULES.ages.flatMap(age =>
  (Object.keys(CLIP_TEXT) as LunchClipOutcome[]).map((outcome): StoryClip => ({
    id: `lunch-bet-${age}-${outcome}`, age, story: 'lunch-bet', area: 'work', priority: 10,
    when: lunchClipFact(age, outcome), text: CLIP_TEXT[outcome], art: 'coworker',
  })));
