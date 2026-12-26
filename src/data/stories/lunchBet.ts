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
  /** 첫 회 다음 날부터 이 거래일 묶음마다 많아야 한 번 연다(1회차 재주행 가3: 5 → 10, 한 나이에 열두 번 안팎). */
  blockDays: 10,
  chance: 0.5,
  maxPerChapter: 24,
  offerMinute: 12 * 60 + 10,
  pickUntil: 13 * 60,
  midMinute: 14 * 60,
  resultUntil: 23 * 60,
  cost: 9000,
} as const;

export type LunchBetAge = (typeof LUNCH_BET_RULES.ages)[number];
/** 제안 본문 줄. 0은 첫 회, 1~5는 두 번째부터 돌려 쓰는 줄이다(예전 저장의 1~3도 그대로 읽는다). */
export type LunchOfferLine = 0 | 1 | 2 | 3 | 4 | 5;
/** 두 번째부터 쓰는 줄. 한 나이에 가장 덜 쓴 줄부터 고른다(대본 9-copy-fixes 나4) */
export const LUNCH_LATER_LINES = [1, 2, 3, 4, 5] as const;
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
    /** 29세 첫 직장(동료와 동기). 0은 첫 회, 1~5는 두 번째부터 */
    first: [
      '국밥집에서 동료가 숟가락을 든 채 말한다. “한 종목씩 골라. 종가로 꼴찌가 커피 사기.” 동기는 벌써 휴대폰을 꺼냈다.',
      '줄을 서 있는데 동기가 묻는다. “오늘도 하나씩 고를 거지? 나는 떨이로 간다. 마트도 마감 세일 때만 가.”',
      '동료가 휴대폰을 엎어 놓는다. “네가 먼저 골라. 나는 남은 것 중에 제일 센 놈으로 간다. 꼴찌가 커피다.”',
      '식당 화면에 시황이 나온다. 동료가 턱으로 가리킨다. “봤지? 한 종목씩 골라. 종가로 꼴찌가 커피.”',
      '동기가 메뉴판 대신 시세를 본다. “메뉴는 네가 골라. 나는 떨이부터 본다. 꼴찌가 커피인 건 알지?”',
      '동료가 국밥에 밥을 말다 말고 묻는다. “골라 봐. 나는 볼 것도 없다. 오늘도 센 놈으로 간다.”',
    ],
    /** 35세, 29세의 옮긴 직장(동료와 옆 팀 막내). 0은 첫 회이고 45·55세의 옮긴 직장 첫 회에도 쓴다 */
    later: [
      '점심을 먹다 동료가 말한다. “한 종목씩 골라서 종가로 꼴찌가 커피 사자.” 같이 온 옆 팀 막내가 손을 든다. “저도 낄게요.”',
      '옆 팀 막내가 수저를 놓으며 묻는다. “오늘도 하시죠? 저는 덜 오른 것 중에 고를게요. 많이 오른 건 무서워서요.”',
      '동료가 젓가락으로 휴대폰을 가리킨다. “나는 오늘 센 걸로 간다. 너는? 꼴찌가 커피다.”',
      '식당 화면에 시황이 나온다. 옆 팀 막내가 먼저 말한다. “오늘은 제가 이길 것 같아요. 한 종목씩 고르시죠.”',
      '옆 팀 막내가 물을 따르며 말한다. “저는 고르는 게 제일 무서워요. 그래도 오늘도 덜 오른 걸로 볼게요.”',
      '동료가 수저통을 밀어 준다. “지난번은 지난번이다. 오늘은 오늘의 꼴찌가 산다. 하나 골라.”',
    ],
    /** 45세(새로 온 옆 팀 막내). 0은 이 장에 옮기지 않은 판의 첫 회 */
    age45: [
      '새로 온 옆 팀 막내가 조심스레 묻는다. “점심 내기 하신다면서요. 저는 덜 오른 것만 고르는데, 껴도 될까요?”',
      '동료가 돋보기를 꺼내 시세를 본다. “글씨는 안 보여도 색깔은 보인다. 나는 센 걸로. 너는?”',
      '동료가 국물을 식히며 말한다. “요새는 커피도 디카페인이다. 그래도 꼴찌가 사는 건 같다. 골라.”',
      '옆 팀 막내가 휴대폰을 두 손으로 든다. “저는 오늘도 덜 오른 쪽에서 고를게요. 많이 오른 건 겁이 나서요.”',
      '식당 화면에 시황이 나온다. 동료가 숟가락으로 가리킨다. “저기서 센 놈 하나가 오늘 내 종목이다. 너는?”',
      '동료가 영양제를 삼키고 말한다. “몸은 지켜도 계좌는 못 지킨다. 하나 골라. 꼴찌가 커피다.”',
    ],
    /** 55세(또 다른 옆 팀 막내). 0은 이 장에 옮기지 않은 판의 첫 회 */
    age55: [
      '옆 팀 막내가 묻는다. “두 분은 이걸 언제부터 하셨어요? 저도 껴도 될까요? 덜 오른 걸로 고를게요.”',
      '동료가 수저를 놓고 말한다. “정년까지 내기가 몇 번 남았나 세어 봤다. 세다 말았다. 골라.”',
      '동료가 메뉴를 고르다 말한다. “국밥값은 올랐는데 내기는 그대로 커피다. 물가 연동이 안 된다.”',
      '옆 팀 막내가 수첩을 편다. “고른 건 다 적어 둬요. 왜 골랐는지도요. 오늘 것도 한 줄 적을게요.”',
      '동료가 휴대폰을 멀리 들고 본다. “오늘은 뭐가 세냐. 글씨가 작다. 너부터 골라라.”',
      '식당 화면에 시황이 나온다. 동료가 말한다. “시황을 오래도 봤다. 맞힌 날은 기억이 안 난다. 골라.”',
    ],
    mood: {
      streak3: '동료가 의자를 빼 준다. “차트 선생 오셨다. 오늘은 뭘로 가르쳐 주시나. 꼴찌가 커피인 건 그대로다.”',
      streak5: '동료가 물컵을 밀어 준다. “점심의 신께서 고르실 때까지 다들 조용. 꼴찌가 커피인 건 그대로다.”',
      lose3: '동료가 웃으며 말한다. “커피 담당, 오늘은 설욕해야지. 네가 먼저 골라.”',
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
    /** 등수마다 돌려 쓰는 글. 나이와 상관없다 */
    first: [
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 동료가 메신저를 보냈다. “아직 장 안 끝났다. 얻어 마실 생각은 일러.”`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 동료가 메신저를 보냈다. “두 시 순위는 순위가 아니다. 종가가 순위다.”`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 탕비실에서 마주친 동료가 말한다. “커피 메뉴 고르지 마라. 아직 장 안 끝났다.”`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 단체방에는 아무도 말이 없다. 조용한 것이 더 불안하다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 동료가 메신저를 보냈다. “너 그거 알고 골랐냐, 찍었냐.” 답은 종가를 보고 하기로 했다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 1등이다. 회의 자료를 넘기다 시세를 한 번 더 봤다. 아직 1등이다.`,
    ],
    second: [
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 위도 아래도 멀지 않다. 화장실 가는 길에 시세를 한 번 더 봤다.`,
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 이대로면 얻어 마신다. 1등의 기쁨도 꼴찌의 지출도 없는 자리다.`,
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 동료가 메신저를 보냈다. “2등은 조용히 있어라. 1등과 꼴찌가 얘기 중이다.”`,
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 1등이 될 수도, 꼴찌가 될 수도 있다. 회의 내내 그 생각을 했다.`,
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 단체방에 동료가 썼다. “아직 아무도 안 정해졌다. 다들 일해라.”`,
      (stock: string) => `두 시 현재 ${eunNeun(stock)} 2등이다. 복사기 앞에서 시세를 봤다. 복사는 한 장 더 나왔다.`,
    ],
    last: [
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 동료가 메신저를 보냈다. “이대로면 네가 산다. 나는 아이스로.” 아직 장은 안 끝났다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 동료가 메신저를 보냈다. “메뉴 미리 보낸다. 제일 긴 이름으로.” 아직 장은 안 끝났다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 단체방이 조용하다. 다들 메뉴를 고르는 중인 것 같다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 자리에서 일어났다가 다시 앉았다. 아직 장은 안 끝났다.`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 동료가 지나가며 어깨를 두드린다. “괜찮아. 커피는 맛있을 거야.”`,
      (stock: string) => `두 시 현재 ${iGa(stock)} 꼴찌다. 시세를 새로 고쳤다. 그대로다. 한 번 더 고쳤다.`,
    ],
  },
  result: {
    /** 내 등수마다 */
    title: { 1: '오늘의 1등', 2: '오늘의 2등', 3: '오늘의 꼴찌' } as const,
    seen: '휴대폰을 내려놓는다',
    /** 내가 1등, 동료가 꼴찌 */
    firstUp: [
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “졌다. 커피는 내가 산다. 종목 좀 알려 줘.”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “골라 놓고 보니 내가 제일 뒤다. 뭐 마실래.”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “오늘 건 연습이었다. 커피는 산다.”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “인정한다. 큰 걸로 시켜라. 샷 추가는 네 돈.”`,
    ],
    /** 내가 1등, 동료가 꼴찌, 다음 날이 거래일이 아닌 날에 더 쓰는 글 */
    firstUpBeforeBreak: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 1등이다. 꼴찌는 동료다. 단체방에 글이 올라왔다. “졌다. 커피는 다음 출근 날 산다. 잊어 주면 고맙고.”`,
    /** 내가 1등, 동기가 꼴찌. 0은 동기의 종목이 고른 뒤 내린 날에만 */
    firstPeer: [
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 동기가 단체방에 썼다. “세일인 줄 알았는데 폐업 정리였네. 뭐 마실래?”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 동기가 단체방에 썼다. “아낀다고 골랐는데 커피값이 나가네. 뭐 마실래?”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 동기가 단체방에 썼다. “떨이를 집었는데 계산은 내가 하네. 커피는 산다.”`,
    ],
    /** 내가 1등, 막내가 꼴찌. 0은 막내의 종목이 고른 뒤 내린 날에만 */
    firstJunior: [
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 옆 팀 막내가 단체방에 썼다. “할인인 줄 알았는데 더 내리네요. 뭐 드실래요?”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 옆 팀 막내가 단체방에 썼다. “조심한 값이 커피 두 잔이네요. 뭐 드실래요?”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 옆 팀 막내가 단체방에 썼다. “오늘은 수업료로 칠게요. 커피 고르세요.”`,
      (stock: string, rate: string) =>
        `${iGa(stock)} ${rate}로 1등이다. 꼴찌인 옆 팀 막내가 단체방에 썼다. “덜 오른 데는 이유가 있었네요. 뭐 드실래요?”`,
    ],
    second: [
      (stock: string, rate: string, loser: string) =>
        `${eunNeun(stock)} ${rate}로 2등이다. 커피는 ${loser}가 산다. 커피는 얻어 마시고 체면은 못 얻었다.`,
      (stock: string, rate: string, loser: string) =>
        `${eunNeun(stock)} ${rate}로 2등이다. 커피는 ${loser}가 산다. 1등은 아니어도 커피 맛은 같다.`,
      (stock: string, rate: string, loser: string) =>
        `${eunNeun(stock)} ${rate}로 2등이다. 꼴찌는 ${loser}다. 얻어 마실 커피를 고르는 데 오 분이 걸렸다.`,
      (stock: string, rate: string, loser: string) =>
        `${eunNeun(stock)} ${rate}로 2등이다. 커피는 ${loser}가 산다. 이긴 것도 진 것도 아닌 채 장이 끝났다.`,
    ],
    /** 내가 꼴찌(커피를 산 날). 4는 상대가 옆 팀 막내인 판에만 */
    last: [
      (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 동료가 단체방에 썼다. “나는 아이스로. 샷 추가. 제일 큰 걸로.”`,
      (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 동료가 단체방에 썼다. “잘 마실게. 다음에는 내가 고른 걸 따라 사라.”`,
      (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 단체방에 주문이 두 줄 올라왔다. 둘 다 이름이 길다.`,
      (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 동료가 단체방에 썼다. “고맙다. 네 덕에 오늘은 좋은 장이었다.”`,
      (stock: string, rate: string) => `${iGa(stock)} ${rate}로 꼴찌다. 옆 팀 막내가 단체방에 썼다. “잘 마시겠습니다. 저는 제일 싼 걸로 할게요.”`,
    ],
    /** 내가 꼴찌, 다음 날이 거래일이 아닌 날에 더 쓰는 글 */
    lastBeforeBreak: (stock: string, rate: string) =>
      `${iGa(stock)} ${rate}로 꼴찌다. 동료가 단체방에 썼다. “쉬는 날 지나도 안 잊는다. 다음 출근 날 아이스로.”`,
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

/**
 * 그 판의 제안 본문 여섯 줄. 0은 첫 회 글이다(9-copy-fixes 나4 「첫 내기에 쓰는 글」).
 * 29세 첫 직장은 `first`, 35세와 29세의 옮긴 직장은 `later`, 45·55세는 그 나이의 글이고 이 장에 옮긴 직장의 첫 회만 `later[0]`이다.
 */
export function lunchOfferLines(age: number, rival: 'peer' | 'junior', transferred: boolean): readonly string[] {
  const offer = LUNCH_BET_COPY.offer;
  if (rival === 'peer') return offer.first;
  const own = age === 45 ? offer.age45 : age === 55 ? offer.age55 : undefined;
  if (!own) return offer.later;
  return transferred ? [offer.later[0], ...own.slice(1)] : own;
}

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
